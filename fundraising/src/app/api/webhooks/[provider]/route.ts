import { applyPaymentEvent } from "@/lib/donations";
import { query } from "@/lib/db";
import { clientIp, hashId, json } from "@/lib/http";
import { log } from "@/lib/logger";
import { getProvider } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";

const MAX_BODY = 100_000;

export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider: name } = await ctx.params;
  let provider;
  try { provider = getProvider(); } catch { return json({ error: "unavailable" }, 503); }
  if (provider.name !== name) return json({ error: "not_found" }, 404);

  const ipKey = hashId(clientIp(req.headers));
  if (!(await rateLimit(`webhook:${ipKey}`, 300, 60))) return json({ error: "rate_limited" }, 429);

  const rawBody = await req.text();
  if (rawBody.length > MAX_BODY) return json({ error: "too_large" }, 413);

  let event = null;
  try {
    event = await provider.verifyWebhook({ rawBody, headers: req.headers, url: new URL(req.url) });
  } catch (e) {
    log.error("webhook verification error", { provider: name, err: String(e) });
    return json({ error: "verification_error" }, 500); // provider will retry
  }
  if (!event) {
    await query("insert into webhook_rejections (provider, reason, ip_hash) values ($1,'bad_signature',$2)", [name, ipKey]);
    return json({ error: "invalid_signature" }, 401);
  }
  const result = await applyPaymentEvent(name, event);
  log.info("webhook processed", { provider: name, ref: event.publicRef, result });
  return json({ ok: true, result });
}
