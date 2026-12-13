export const SITE_NAME = "בית מתחיל בתקווה";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const PRESET_AMOUNTS = [36, 72, 100, 180, 360, 500, 1000] as const;
export const MIN_DONATION_SHEKELS = 10;
export const MAX_DONATION_SHEKELS = 50_000;

/** Banners about draft legal text show until this is "true" (set only after a lawyer's sign-off). */
export const LEGAL_REVIEWED = process.env.NEXT_PUBLIC_LEGAL_REVIEWED === "true";
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable ${name}`);
  return v;
}
