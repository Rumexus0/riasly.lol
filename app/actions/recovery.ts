"use server";

import crypto from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { appOrigin } from "@/lib/widgets";
import { resetEmailHtml, sendMail } from "@/lib/mailer";

export type RequestResetResult = {
  ok: boolean;
  error?: "invalidEmail" | "tooMany";
};

// Anti-abuse: limit password reset requests per IP in a 15-minute sliding window
const RESET_WINDOW_MS = 15 * 60 * 1000;
const MAX_RESET_PER_WINDOW = 5;
const resetIpRequests = new Map<string, number[]>();

function isResetRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (resetIpRequests.get(ip) ?? []).filter((t) => now - t < RESET_WINDOW_MS);
  timestamps.push(now);
  resetIpRequests.set(ip, timestamps);
  if (resetIpRequests.size > 1000) {
    for (const [k, arr] of resetIpRequests) {
      const alive = arr.filter((t) => now - t < RESET_WINDOW_MS);
      if (alive.length) resetIpRequests.set(k, alive);
      else resetIpRequests.delete(k);
    }
  }
  return timestamps.length > MAX_RESET_PER_WINDOW;
}

export async function requestPasswordReset(
  _prev: RequestResetResult | null,
  formData: FormData
): Promise<RequestResetResult> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
  if (isResetRateLimited(ip)) {
    return { ok: false, error: "tooMany" };
  }

  const parsed = z
    .object({ email: z.string().trim().toLowerCase().email() })
    .safeParse({ email: formData.get("email") });
  if (!parsed.success) return { ok: false, error: "invalidEmail" };

  const email = parsed.data.email;
  const user = await prisma.user
    .findUnique({ where: { email } })
    .catch(() => null);

  // Always return ok without leaking whether the account exists
  if (!user) return { ok: true };

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  try {
    // Delete older reset tokens for this user so only the newest token is active
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    });

    const resetUrl = `${appOrigin()}/recovery?token=${token}`;
    await sendMail({
      to: email,
      subject: "Reset your riasly password",
      text: `You requested a password reset. Use the link below to set a new password:\n\n${resetUrl}\n\nThis link expires in 1 hour. If you did not request this, please ignore this email.`,
      html: resetEmailHtml(resetUrl),
    });
  } catch {
    // Fail gracefully without leaking internal error to visitor
  }

  // Never return the token to the client!
  return { ok: true };
}

export type ResetResult = { ok: boolean; error?: "invalidToken" | "invalid" };

export async function completePasswordReset(
  token: string,
  _prev: ResetResult | null,
  formData: FormData
): Promise<ResetResult> {
  const parsed = z
    .object({ password: z.string().min(8).max(100) })
    .safeParse({ password: formData.get("password") });
  if (!parsed.success) return { ok: false, error: "invalid" };

  const record = await prisma.passwordResetToken
    .findUnique({ where: { token } })
    .catch(() => null);

  if (!record || record.expiresAt < new Date())
    return { ok: false, error: "invalidToken" };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.delete({ where: { id: record.id } }),
    // Revoke all existing device sessions on password reset so a compromised
    // session cannot persist after the owner recovers the account.
    prisma.deviceSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { ok: true };
}
