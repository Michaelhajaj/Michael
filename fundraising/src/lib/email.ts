import { SITE_NAME } from "./config";
import { log } from "./logger";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendMail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Dev fallback: never log the recipient or body.
    log.info("email skipped (no RESEND_API_KEY)", { subject });
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) log.error("email provider rejected", { status: res.status });
    return res.ok;
  } catch (e) {
    log.error("email send failed", { err: String(e) });
    return false;
  }
}

export async function sendDonationReceipt(to: string, amountText: string, ref: string, date: Date) {
  const d = date.toLocaleDateString("he-IL");
  const subject = `${SITE_NAME} — אישור קבלת תרומה`;
  const text = `תודה רבה על תרומתך!\n\nסכום: ${amountText}\nתאריך: ${d}\nאסמכתא: ${ref.slice(0, 8).toUpperCase()}\n\nהודעה זו מאשרת קבלת התשלום. היא אינה קבלה לצורכי מס ואינה אישור לפי סעיף 46 לפקודת מס הכנסה.`;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0a1a35">
<h2 style="color:#0e2447">תודה רבה על תרומתך!</h2>
<p>קיבלנו את התרומה שלך ואנחנו מודים לך מכל הלב.</p>
<table style="border-collapse:collapse"><tr><td style="padding:4px 12px 4px 0">סכום:</td><td><b>${esc(amountText)}</b></td></tr>
<tr><td style="padding:4px 12px 4px 0">תאריך:</td><td>${esc(d)}</td></tr>
<tr><td style="padding:4px 12px 4px 0">אסמכתא:</td><td>${esc(ref.slice(0, 8).toUpperCase())}</td></tr></table>
<p style="font-size:13px;color:#555">הודעה זו מאשרת קבלת התשלום. היא אינה קבלה לצורכי מס ואינה אישור לפי סעיף 46 לפקודת מס הכנסה.</p></div>`;
  return sendMail(to, subject, html, text);
}
