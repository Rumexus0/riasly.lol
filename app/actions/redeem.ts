"use server";

import { z } from "zod";

import { getVerifiedSessionUserId } from "@/lib/auth-session";
import { queueBadgeSync } from "@/lib/badge-sync";
import { prisma } from "@/lib/db";
import { revalidateDashboard } from "@/lib/revalidate";

export type RedeemResult = {
  ok: boolean;
  error?: "invalid" | "used" | "needLogin";
};

// Anti-bruteforce: limit redemption attempts per user
const REDEEM_WINDOW_MS = 60 * 1000;
const MAX_REDEEM_PER_WINDOW = 5;
const redeemAttempts = new Map<string, number[]>();

function isRedeemRateLimited(userId: string): boolean {
  const now = Date.now();
  const timestamps = (redeemAttempts.get(userId) ?? []).filter((t) => now - t < REDEEM_WINDOW_MS);
  timestamps.push(now);
  redeemAttempts.set(userId, timestamps);
  if (redeemAttempts.size > 1000) {
    for (const [k, arr] of redeemAttempts) {
      const alive = arr.filter((t) => now - t < REDEEM_WINDOW_MS);
      if (alive.length) redeemAttempts.set(k, alive);
      else redeemAttempts.delete(k);
    }
  }
  return timestamps.length > MAX_REDEEM_PER_WINDOW;
}

export async function redeemCode(
  _prev: RedeemResult | null,
  formData: FormData
): Promise<RedeemResult> {
  const userId = await getVerifiedSessionUserId();
  if (!userId) return { ok: false, error: "needLogin" };

  if (isRedeemRateLimited(userId)) {
    return { ok: false, error: "invalid" };
  }

  const parsed = z
    .object({ code: z.string().trim().min(3).max(64) })
    .safeParse({ code: formData.get("code") });
  if (!parsed.success) return { ok: false, error: "invalid" };

  const code = parsed.data.code.toUpperCase();
  const record = await prisma.redeemCode
    .findUnique({ where: { code } })
    .catch(() => null);

  if (!record) return { ok: false, error: "invalid" };
  if (record.usedById) return { ok: false, error: "used" };
  if (record.expiresAt && record.expiresAt < new Date())
    return { ok: false, error: "invalid" };

  try {
    await prisma.$transaction(async (tx) => {
      // Atomic compare-and-swap: only redeem if still unused and not expired.
      const res = await tx.redeemCode.updateMany({
        where: {
          id: record.id,
          usedById: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        data: { usedById: userId },
      });
      if (res.count === 0) {
        throw new Error("ALREADY_USED");
      }
      await tx.user.update({
        where: { id: userId },
        data: { plan: "PREMIUM" },
      });
    });
  } catch {
    return { ok: false, error: "used" };
  }

  // The plan flipped, so the badge rules must be re-read (Insider + Premium-era
  // effects). Fire-and-forget: a badge never blocks a redemption.
  queueBadgeSync(userId);
  await revalidateDashboard();
  return { ok: true };
}
