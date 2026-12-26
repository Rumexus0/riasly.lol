import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

import { getVerifiedSessionUserId } from "@/lib/auth-session";
import { prisma } from "@/lib/db";
import {
  isAllowedAvatarMime,
  isAllowedBackgroundMime,
  isAllowedCursorMime,
  isAllowedSoundMime,
} from "@/lib/media-kind";
import {
  blobPathFor,
  isBlobStorageEnabled,
  overUploadQuota,
  safeExtFor,
  uploadDir,
} from "@/lib/storage";

export const runtime = "nodejs";

// Which mime types a declared upload slot accepts. The four profile slots reuse the
// allowlists in lib/media-kind.ts — the same predicates the apply-actions use — so
// the store step and the apply step cannot disagree about what an avatar is.
//
// A request with no `kind` (every current caller: the Files page and the four cards,
// which validate on the follow-up action) is the plain file-hosting flow and keeps
// arbitrary types, because "upload anything and share it" is the product promise.
// That is safe now for one specific reason: the bytes land outside public/
// (lib/storage.ts) and leave only through /api/files/[id] as an attachment, while
// /api/media refuses any mime off its inline list. Both of those gates, not this
// leniency, are what keep a stored .html from executing on our origin.
const SLOT_MIME: Record<string, (mime: string) => boolean> = {
  avatar: isAllowedAvatarMime,
  background: isAllowedBackgroundMime,
  cursor: isAllowedCursorMime,
  sound: isAllowedSoundMime,
};

const ENHANCEABLE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

/**
 * Gently upscale & sharpen low-resolution static avatars/backgrounds using sharp
 * (Lanczos3 + light unsharp mask). Never touches GIFs, videos, or general files,
 * and falls back silently to the original bytes on any error.
 */
async function maybeEnhanceImage(
  file: File,
  slot: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  if (slot !== "avatar" && slot !== "background") return null;
  const mime = file.type || "";
  if (!ENHANCEABLE_MIMES.has(mime)) return null;

  try {
    const sharp = (await import("sharp")).default;
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w <= 0 || h <= 0) return null;

    // Only upscale images clearly below target dimensions; cap at 2.5x to avoid
    // excessive blur or memory spikes on tiny icons.
    const targetMin = slot === "avatar" ? 512 : 1920;
    const maxEdge = Math.max(w, h);
    if (maxEdge >= targetMin) return null;

    const scale = Math.min(2.5, targetMin / maxEdge);
    const nextW = Math.round(w * scale);
    const nextH = Math.round(h * scale);

    let pipelineImg = sharp(input)
      .resize(nextW, nextH, { kernel: "lanczos3", fit: "inside" })
      .sharpen({ sigma: slot === "avatar" ? 0.9 : 0.8 });

    if (mime === "image/png") {
      pipelineImg = pipelineImg.png({ compressionLevel: 8 });
    } else if (mime === "image/jpeg") {
      pipelineImg = pipelineImg.jpeg({ quality: 90, mozjpeg: true });
    } else {
      pipelineImg = pipelineImg.webp({ quality: 90 });
    }

    const buffer = await pipelineImg.toBuffer();
    return { buffer, mime };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  // Existence-checked: inserting a FileAsset for a session whose user row was
  // deleted would die on the ownerId foreign key instead of answering 401.
  const userId = await getVerifiedSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const maxMb = Number(process.env.MAX_UPLOAD_MB ?? 25);
  const maxBytes = maxMb * 1024 * 1024;

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "no_file" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "empty" }, { status: 400 });
  }
  if (file.size > maxBytes) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  const slot = String(form.get("kind") ?? "file");
  const guard = SLOT_MIME[slot];
  if (guard && !guard(file.type || "")) {
    return NextResponse.json({ error: "unsupported" }, { status: 415 });
  }

  // Checked before the bytes are written, so a rejected upload cannot leave an
  // orphaned file on disk that no FileAsset row points at.
  if (await overUploadQuota(userId, file.size)) {
    return NextResponse.json({ error: "quota" }, { status: 507 });
  }

  // Never trust the client filename for the on-disk path: generate a random key and
  // take only a cleaned extension from the name (safeExtFor collapses anything a
  // browser would execute, .html or .svg, onto .bin).
  const storageKey = `${randomUUID()}${safeExtFor(file.name)}`;
  const enhanced = await maybeEnhanceImage(file, slot);
  const finalSize = enhanced ? enhanced.buffer.byteLength : file.size;
  const finalMime = enhanced ? enhanced.mime : file.type || "application/octet-stream";

  if (isBlobStorageEnabled()) {
    const { put } = await import("@vercel/blob");
    await put(blobPathFor(storageKey), enhanced ? enhanced.buffer : file, {
      access: "private",
      contentType: finalMime,
      addRandomSuffix: false,
      multipart: finalSize > 4 * 1024 * 1024,
    });
  } else {
    const dir = uploadDir();
    await fs.mkdir(dir, { recursive: true });
    if (enhanced) {
      await fs.writeFile(path.join(dir, storageKey), enhanced.buffer);
    } else {
      // Stream file chunks directly to disk instead of buffering the whole payload in memory
      const writeStream = createWriteStream(path.join(dir, storageKey));
      await pipeline(
        Readable.fromWeb(file.stream() as Parameters<typeof Readable.fromWeb>[0]),
        writeStream
      );
    }
  }

  const isPrivate = form.get("isPrivate") === "on" || form.get("isPrivate") === "true";

  const created = await prisma.fileAsset.create({
    data: {
      storageKey,
      name: file.name.slice(0, 200),
      size: finalSize,
      mime: finalMime,
      isPrivate,
      ownerId: userId,
    },
  });

  return NextResponse.json({ id: created.id });
}
