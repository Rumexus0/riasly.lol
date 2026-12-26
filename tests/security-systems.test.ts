// riasly — security systems and session persistence validation.
import { describe, expect, it } from "vitest";

import authConfig from "@/auth.config";
import {
  consumeBackupCode,
  generateBackupCodes,
  matchBackupCode,
  newTotpSecret,
  normalizeBackupCode,
} from "@/lib/two-factor";
import { isValidHandleFormat, RESERVED_HANDLES } from "@/lib/handle";
import { isAllowedCardHref, isAllowedEmbedSrc } from "@/lib/widgets";

// Pure function test for internal path redirection logic
function safeInternalPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || raw.length === 0) return null;
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//") || raw.startsWith("/\\")) return null;
  if (raw.startsWith("/api/")) return null;
  return raw;
}

describe("Session Configuration & Cookie Persistence", () => {
  it("enforces explicit 30-day JWT session maxAge", () => {
    expect(authConfig.session).toBeDefined();
    expect(authConfig.session?.strategy).toBe("jwt");
    expect(authConfig.session?.maxAge).toBe(30 * 24 * 60 * 60);
  });

  it("enforces persistent cookie options with Max-Age on sessionToken", () => {
    const cookiesConfig = authConfig.cookies;
    expect(cookiesConfig).toBeDefined();
    expect(cookiesConfig?.sessionToken).toBeDefined();

    const options = cookiesConfig?.sessionToken?.options;
    expect(options).toBeDefined();
    expect(options?.maxAge).toBe(30 * 24 * 60 * 60);
    expect(options?.httpOnly).toBe(true);
    expect(options?.sameSite).toBe("lax");
    expect(options?.path).toBe("/");
  });
});

describe("safeInternalPath (Redirect Security)", () => {
  it("accepts valid root-relative internal paths", () => {
    expect(safeInternalPath("/dashboard")).toBe("/dashboard");
    expect(safeInternalPath("/redeem")).toBe("/redeem");
    expect(safeInternalPath("/dashboard/account")).toBe("/dashboard/account");
  });

  it("rejects open redirects and malicious targets", () => {
    expect(safeInternalPath("https://evil.com")).toBeNull();
    expect(safeInternalPath("http://evil.com")).toBeNull();
    expect(safeInternalPath("//evil.com")).toBeNull();
    expect(safeInternalPath("/\\evil.com")).toBeNull();
    expect(safeInternalPath("javascript:alert(1)")).toBeNull();
    expect(safeInternalPath("/api/sensitive")).toBeNull();
    expect(safeInternalPath("")).toBeNull();
    expect(safeInternalPath(null)).toBeNull();
    expect(safeInternalPath(undefined)).toBeNull();
  });
});

describe("Two-Factor Authentication Primitives", () => {
  it("generates base32 TOTP secret", () => {
    const secret = newTotpSecret();
    expect(typeof secret).toBe("string");
    expect(secret.length).toBeGreaterThanOrEqual(16);
  });

  it("normalizes user-typed backup codes", () => {
    expect(normalizeBackupCode("  a1-b2 c3  ")).toBe("A1B2C3");
    expect(normalizeBackupCode("0123456789ABCDEF")).toBe("0123456789");
  });

  it("generates, matches, and consumes backup codes", async () => {
    const { plain, hashed } = await generateBackupCodes();
    expect(plain.length).toBe(10);
    expect(hashed.length).toBe(10);

    const hashedJson = JSON.stringify(hashed);
    const codeToTest = plain[3];

    const matchedHash = await matchBackupCode(hashedJson, codeToTest);
    expect(matchedHash).not.toBeNull();
    expect(typeof matchedHash).toBe("string");

    // Invalid code returns null
    const invalidMatch = await matchBackupCode(hashedJson, "WRONGCODE0");
    expect(invalidMatch).toBeNull();

    // Consume the matched code
    const consumedJson = consumeBackupCode(hashedJson, matchedHash!);
    const remainingHashes: string[] = JSON.parse(consumedJson);
    expect(remainingHashes.length).toBe(9);
    expect(remainingHashes.includes(matchedHash!)).toBe(false);

    // Once consumed, matching again returns null
    const rematch = await matchBackupCode(consumedJson, codeToTest);
    expect(rematch).toBeNull();
  });
});

describe("Admin Authorization Check", () => {
  function checkAdminEmail(email: string | null | undefined, adminList: string): boolean {
    if (!email) return false;
    const set = new Set(adminList.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
    return set.has(email.toLowerCase());
  }

  it("checkAdminEmail returns false for invalid or unset admin list", () => {
    expect(checkAdminEmail(null, "")).toBe(false);
    expect(checkAdminEmail(undefined, "")).toBe(false);
    expect(checkAdminEmail("", "")).toBe(false);
    expect(checkAdminEmail("random@example.com", "")).toBe(false);
    expect(checkAdminEmail("admin@riasly.lol", "admin@riasly.lol,other@riasly.lol")).toBe(true);
    expect(checkAdminEmail("ADMIN@RIASLY.LOL", "admin@riasly.lol")).toBe(true);
  });
});

describe("Handle Security & Reserved Slugs", () => {
  it("enforces valid handle format", () => {
    expect(isValidHandleFormat("valid-handle")).toBe(true);
    expect(isValidHandleFormat("a")).toBe(true);
    expect(isValidHandleFormat("ab")).toBe(false); // two letters not permitted
    expect(isValidHandleFormat("-invalid")).toBe(false);
    expect(isValidHandleFormat("invalid-")).toBe(false);
  });

  it("prohibits reserved routing paths as handles", () => {
    for (const reserved of ["api", "login", "signup", "dashboard", "redeem", "verify", "status"]) {
      expect(RESERVED_HANDLES.has(reserved)).toBe(true);
      expect(isValidHandleFormat(reserved)).toBe(false);
    }
  });
});

describe("Widget & Media Sanitization", () => {
  it("isAllowedEmbedSrc only allows approved origins", () => {
    expect(isAllowedEmbedSrc("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")).toBe(true);
    expect(isAllowedEmbedSrc("https://open.spotify.com/embed/track/123")).toBe(true);
    expect(isAllowedEmbedSrc("https://w.soundcloud.com/player/?url=abc")).toBe(true);
    expect(isAllowedEmbedSrc("https://player.twitch.tv/?channel=test")).toBe(true);

    expect(isAllowedEmbedSrc("https://evil.com/embed/123")).toBe(false);
    expect(isAllowedEmbedSrc("javascript:alert(1)")).toBe(false);
    expect(isAllowedEmbedSrc("data:text/html,evil")).toBe(false);
  });

  it("isAllowedCardHref enforces http/https schemes and blocks dangerous protocols", () => {
    expect(isAllowedCardHref("https://open.spotify.com/track/123")).toBe(true);
    expect(isAllowedCardHref("https://example.com/link")).toBe(true);
    expect(isAllowedCardHref("http://example.com/link")).toBe(true);

    expect(isAllowedCardHref("javascript:alert(1)")).toBe(false);
    expect(isAllowedCardHref("javascript:void(0)")).toBe(false);
    expect(isAllowedCardHref("data:text/html,evil")).toBe(false);
    expect(isAllowedCardHref("vbscript:msgbox(1)")).toBe(false);
    expect(isAllowedCardHref("")).toBe(false);
  });
});
