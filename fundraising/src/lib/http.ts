import { createHash } from "node:crypto";
import { SITE_URL } from "./config";

export function clientIp(h: Headers): string {
  // Behind Vercel / a reverse proxy the left-most x-forwarded-for entry is the client. Make sure your proxy overwrites this header.
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Hash identifiers so raw IPs are never stored. */
export function hashId(value: string): string {
  const salt = process.env.IP_HASH_SALT ?? "dev-salt";
  return createHash("sha256").update(salt + value).digest("hex").slice(0, 32);
}

/** Defence-in-depth CSRF check for JSON endpoints: Origin (when present) must match our site. */
export function sameOrigin(h: Headers): boolean {
  const origin = h.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production" ? true : h.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === new URL(SITE_URL).host;
  } catch {
    return false;
  }
}

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
