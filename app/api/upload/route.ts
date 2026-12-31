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
const MAX_ENHANCE_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_ENHANCE_INPUT_PIXELS = 25_000_000;
const ENHANCE_TIMEOUT_SECONDS = 5;

/**
 * Gently upscale & sharpen low-resolution static avatars/backgrounds using sharp
 * (Lanczos3 + light unsharp mask). Never touches GIFs, videos, or general files,
 * and falls back silently to the original bytes on any error.
 *
 * Bounded by input byte/pixel caps, single-thread concurrency, disabled libvips
 * cache, and a 5s timeout so malformed or huge images cannot spike CPU/RAM.
 */
async function maybeEnhanceImage(
  file: File,
  slot: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  if (slot !== "avatar" && slot !== "background") return null;
  if (file.size > MAX_ENHANCE_INPUT_BYTES) return null;
  const mime = file.type || "";
  if (!ENHANCEABLE_MIMES.has(mime)) return null;

  try {
    const sharp = (await import("sharp")).default;
    sharp.concurrency(1);
    sharp.cache(false);

    const sharpOpts = { limitInputPixels: MAX_ENHANCE_INPUT_PIXELS, failOn: "error" as const };
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input, sharpOpts).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w <= 0 || h <= 0 || w * h > MAX_ENHANCE_INPUT_PIXELS) return null;

    // Only upscale images clearly below target dimensions; cap at 2.5x to avoid
    // excessive blur or memory spikes on tiny icons.
    const targetMin = slot === "avatar" ? 512 : 1920;
    const maxEdge = Math.max(w, h);
    if (maxEdge >= targetMin) return null;

    const scale = Math.min(2.5, targetMin / maxEdge);
    const nextW = Math.round(w * scale);
    const nextH = Math.round(h * scale);

    let pipelineImg = sharp(input, sharpOpts)
      .timeout({ seconds: ENHANCE_TIMEOUT_SECONDS })
      .resize(nextW, nextH, { kernel: "lanczos3", fit: "inside" })
      .sharpen({ sigma: slot === "avatar" ? 0.9 : 0.8 });

    if (mime === "image/png") {
      pipelineImg = pipelineImg.png({ compressionLevel: 6 });
    } else if (mime === "image/jpeg") {
      pipelineImg = pipelineImg.jpeg({ quality: 88, mozjpeg: false });
    } else {
      pipelineImg = pipelineImg.webp({ quality: 88, effort: 4 });
    }

    const buffer = await pipelineImg.toBuffer();
    return { buffer, mime };
  } catch {
    return null;
  }
}

const UPLOAD_WINDOW_MS = 5 * 60 * 1000;
const MAX_UPLOAD_PER_WINDOW = 20;
const uploadHits = new Map<string, number[]>();

function isUploadRateLimited(userId: string): boolean {
  const now = Date.now();
  const hits = (uploadHits.get(userId) ?? []).filter((t) => now - t < UPLOAD_WINDOW_MS);
  hits.push(now);
  uploadHits.set(userId, hits);
  if (uploadHits.size > 1000) {
    for (const [k, arr] of uploadHits) {
      const alive = arr.filter((t) => now - t < UPLOAD_WINDOW_MS);
      if (alive.length) uploadHits.set(k, alive);
      else uploadHits.delete(k);
    }
  }
  return hits.length > MAX_UPLOAD_PER_WINDOW;
}

/**
 * Inspect the leading file bytes to reject spoofed Content-Type uploads on
 * inline profile media slots (e.g. HTML/JS disguised as image/png).
 */
async function matchesDeclaredMagicBytes(file: File): Promise<boolean> {
  const mime = (file.type || "").toLowerCase();
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (head.length < 4) return false;
  const is = (...bytes: number[]) => bytes.every((b, i) => head[i] === b);
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...head.slice(start, end));

  if (mime === "image/png") return is(0x89, 0x50, 0x4e, 0x47);
  if (mime === "image/jpeg") return is(0xff, 0xd8, 0xff);
  if (mime === "image/gif") return ascii(0, 4) === "GIF8";
  if (mime === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  if (mime === "video/mp4" || mime === "video/quicktime") return ascii(4, 8) === "ftyp";
  if (mime === "video/webm" || mime === "audio/webm") return is(0x1a, 0x45, 0xdf, 0xa3);
  if (mime === "audio/mpeg" || mime === "audio/mp3") {
    return ascii(0, 3) === "ID3" || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  }
  if (mime === "audio/wav" || mime === "audio/x-wav") {
    return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE";
  }
  if (mime === "audio/ogg") return ascii(0, 4) === "OggS";
  if (mime === "audio/flac") return ascii(0, 4) === "fLaC";
  if (mime === "audio/mp4" || mime === "audio/x-m4a") return ascii(4, 8) === "ftyp";
  return true;
}

export async function POST(request: Request) {
  // Existence-checked: inserting a FileAsset for a session whose user row was
  // deleted would die on the ownerId foreign key instead of answering 401.
  const userId = await getVerifiedSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isUploadRateLimited(userId)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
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
  if (guard && (!guard(file.type || "") || !(await matchesDeclaredMagicBytes(file)))) {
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
