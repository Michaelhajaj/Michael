import { z } from "zod";
import { MAX_DONATION_SHEKELS, MIN_DONATION_SHEKELS } from "./config";

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f‎‏‪-‮]/g, (c) => (c === "\n" ? "\n" : "")).trim();

export const donationSchema = z.object({
  amountShekels: z.number().int().min(MIN_DONATION_SHEKELS, `סכום מינימלי לתרומה הוא ${MIN_DONATION_SHEKELS} ₪`).max(MAX_DONATION_SHEKELS, "הסכום גבוה מהמותר באתר. לתרומה גדולה יותר נא ליצור קשר."),
  idempotencyKey: z.string().uuid(),
  name: z.string().max(60, "השם ארוך מדי").transform(clean).optional().default(""),
  showName: z.boolean().default(false),
  email: z.string().trim().toLowerCase().email("כתובת הדוא״ל אינה תקינה").max(200),
  message: z.string().max(500, "ההודעה ארוכה מדי (עד 500 תווים)").transform(clean).optional().default(""),
  showMessage: z.boolean().default(false),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "יש לאשר את תנאי השימוש ומדיניות הפרטיות" }) }),
  website: z.string().max(0).optional().default(""), // honeypot: real users never fill it
});
export type DonationInput = z.infer<typeof donationSchema>;

export const contactSchema = z.object({
  name: z.string().max(80).transform(clean).optional().default(""),
  email: z.string().trim().toLowerCase().email("כתובת הדוא״ל אינה תקינה").max(200),
  message: z.string().min(5, "ההודעה קצרה מדי").max(2000, "ההודעה ארוכה מדי").transform(clean),
  website: z.string().max(0).optional().default(""),
});

export const passwordSchema = z.string().min(12, "הסיסמה חייבת להכיל לפחות 12 תווים").max(200);
