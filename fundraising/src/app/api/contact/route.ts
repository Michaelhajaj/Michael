import { query } from "@/lib/db";
import { esc, sendMail } from "@/lib/email";
import { clientIp, hashId, json, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!sameOrigin(req.headers)) return json({ error: "forbidden" }, 403);
  if (!(await rateLimit(`contact:${hashId(clientIp(req.headers))}`, 5, 3600))) return json({ error: "rate_limited", message: "שלחתם מספר הודעות. נסו שוב מאוחר יותר." }, 429);
  const raw = await req.json().catch(() => null);
  if (raw && (raw as any).website) return json({ ok: true }); // honeypot: pretend success
  const p = contactSchema.safeParse(raw);
  if (!p.success) return json({ error: "validation", message: p.error.issues[0].message }, 400);
  await query("insert into contact_messages (name, email, message) values ($1,$2,$3)", [p.data.name || null, p.data.email, p.data.message]);
  const to = process.env.CONTACT_NOTIFY_EMAIL;
  if (to) void sendMail(to, "הודעה חדשה מטופס יצירת קשר", `<div dir="rtl">התקבלה הודעה חדשה. ניתן לצפות בה באזור הניהול.<hr><p>${esc(p.data.message).slice(0, 300)}</p></div>`, "התקבלה הודעה חדשה באזור הניהול.");
  return json({ ok: true });
}
