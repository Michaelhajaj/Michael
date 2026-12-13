export const shekelsToAgorot = (s: number) => Math.round(s * 100);

export function formatILS(agorot: number): string {
  const whole = agorot % 100 === 0;
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(agorot / 100);
}

export const formatShekels = (s: number) => formatILS(s * 100);

/** Percentage 0–100 with one decimal, clamped. */
export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((part / total) * 1000) / 10));
}
