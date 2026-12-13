import { getDonationStatus } from "@/lib/donations";
import { clientIp, hashId, json } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  if (!(await rateLimit(`dstatus:${hashId(clientIp(req.headers))}`, 90, 60))) return json({ error: "rate_limited" }, 429);
  const ref = new URL(req.url).searchParams.get("ref") ?? "";
  const d = await getDonationStatus(ref);
  if (!d) return json({ error: "not_found" }, 404);
  // Only what the donor already knows. No names, e-mails or messages.
  return json({ status: d.status === "partially_refunded" ? "paid" : d.status, amountAgorot: d.amount_agorot });
}
