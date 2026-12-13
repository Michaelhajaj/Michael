import { clientIp, hashId, json, sameOrigin } from "@/lib/http";
import { createDonation } from "@/lib/donations";
import { log } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { donationSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!sameOrigin(req.headers)) return json({ error: "forbidden" }, 403);
  const ipKey = hashId(clientIp(req.headers));
  if (!(await rateLimit(`donate:${ipKey}`, 10, 600))) return json({ error: "rate_limited", message: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות." }, 429);

  const raw = await req.json().catch(() => null);
  if (raw && typeof raw === "object" && (raw as any).website) return json({ error: "invalid" }, 400); // honeypot
  const parsed = donationSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return json({ error: "validation", field: first.path[0], message: first.message }, 400);
  }
  try {
    const r = await createDonation(parsed.data);
    if (r.ok) return json({ redirectUrl: r.redirectUrl });
    const msg: Record<string, string> = {
      closed: "קבלת התרומות טרם נפתחה. נשמח שתחזרו בקרוב.",
      in_progress: "הבקשה כבר בטיפול, אנא המתינו מספר שניות.",
      key_reuse: "אירעה שגיאה. אנא רעננו את הדף ונסו שוב.",
      provider_error: "לא הצלחנו לפתוח את דף התשלום. לא בוצע חיוב. אנא נסו שוב.",
    };
    return json({ error: r.code, message: msg[r.code] }, r.status);
  } catch (e) {
    log.error("donation create failed", { err: String(e) });
    return json({ error: "server", message: "אירעה שגיאה. לא בוצע חיוב. אנא נסו שוב." }, 500);
  }
}
