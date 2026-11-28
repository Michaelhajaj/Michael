/**
 * WhatsApp AI bot for a small business – Cloudflare Worker.
 *
 *   GET  /webhook   Meta's one-time verification handshake
 *   POST /webhook   incoming WhatsApp messages (signed by Meta)
 *   GET  /leads?token=ADMIN_TOKEN   list of leads the bot collected
 *   GET  /          health check
 */
import { BUSINESS } from "./business.ts";
import { decide, FALLBACK_REPLY, type BrainEnv } from "./brain.ts";
import type { BotDecision } from "./prompt.ts";
import {
  firstTimeSeen, listLeads, loadConversation, saveConversation, saveLead,
  type Conversation, type Lead,
} from "./store.ts";
import {
  downloadMedia, markRead, parseWebhook, sendTemplate, sendText, verifySignature,
  type IncomingMessage, type WaEnv,
} from "./whatsapp.ts";

export interface Env extends WaEnv, BrainEnv {
  BOT: KVNamespace;
  WHATSAPP_APP_SECRET: string;
  WHATSAPP_VERIFY_TOKEN: string;
  OWNER_PHONE: string; // where lead alerts go, e.g. 972585766956
  ADMIN_TOKEN: string;
  OWNER_ALERT_TEMPLATE?: string; // optional approved template name for alerts
  OWNER_ALERT_TEMPLATE_LANG?: string; // default "he"
}

const UNSUPPORTED_REPLY = "כרגע אני יכול לקרוא רק הודעות כתובות ותמונות 🙏 אפשר לכתוב לי במילים?";
const LEAD_ALERT_COOLDOWN = 12 * 60 * 60 * 1000;

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/webhook" && req.method === "GET") {
      const ok = url.searchParams.get("hub.mode") === "subscribe" &&
        url.searchParams.get("hub.verify_token") === env.WHATSAPP_VERIFY_TOKEN;
      return ok ? new Response(url.searchParams.get("hub.challenge") ?? "") : new Response("forbidden", { status: 403 });
    }

    if (url.pathname === "/webhook" && req.method === "POST") {
      const raw = await req.text();
      if (!(await verifySignature(raw, req.headers.get("x-hub-signature-256"), env.WHATSAPP_APP_SECRET))) {
        return new Response("bad signature", { status: 401 });
      }
      let payload: unknown;
      try { payload = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
      // Answer Meta right away; the reply is produced in the background.
      ctx.waitUntil(handleAll(env, parseWebhook(payload)));
      return new Response("ok");
    }

    if (url.pathname === "/leads" && req.method === "GET") {
      if (!env.ADMIN_TOKEN || url.searchParams.get("token") !== env.ADMIN_TOKEN) {
        return new Response("forbidden", { status: 403 });
      }
      return new Response(leadsPage(await listLeads(env.BOT)), { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    if (url.pathname === "/") return new Response("WhatsApp bot is running");
    return new Response("not found", { status: 404 });
  },
};

async function handleAll(env: Env, messages: IncomingMessage[]) {
  for (const msg of messages) {
    try {
      if (msg.phoneNumberId && msg.phoneNumberId !== env.WHATSAPP_PHONE_NUMBER_ID) continue;
      if (!(await firstTimeSeen(env.BOT, msg.id))) continue;
      if (msg.from === env.OWNER_PHONE) await handleOwner(env, msg);
      else await handleCustomer(env, msg);
    } catch (e) {
      console.error("Failed to handle message", msg.id, e);
    }
  }
}

async function handleCustomer(env: Env, msg: IncomingMessage) {
  await markRead(env, msg.id);
  const conv = await loadConversation(env.BOT, msg.from);
  const supported = msg.type === "text" || msg.type === "image" || msg.type === "button" || msg.type === "interactive";

  if (conv.paused) {
    conv.turns.push({ role: "user", text: describe(msg) });
    await saveConversation(env.BOT, msg.from, conv);
    return;
  }

  if (!supported) {
    await sendText(env, msg.from, UNSUPPORTED_REPLY);
    conv.turns.push({ role: "user", text: describe(msg) }, { role: "assistant", text: UNSUPPORTED_REPLY });
    await saveConversation(env.BOT, msg.from, conv);
    return;
  }

  const image = msg.type === "image" && msg.mediaId ? await downloadMedia(env, msg.mediaId) : null;
  const decision = await decide(env, conv.turns, { text: msg.text, image: image ?? undefined });
  const reply = decision?.reply ?? FALLBACK_REPLY;
  await sendText(env, msg.from, reply);

  conv.turns.push({ role: "user", text: describe(msg) }, { role: "assistant", text: reply });

  if (!decision) {
    // Claude was unavailable: make sure a person sees this customer.
    await alertOwner(env, msg, "bot_error", null);
  } else if (decision.notify_owner && decision.notify_reason !== "none") {
    const isLead = decision.notify_reason === "new_lead";
    if (!isLead || Date.now() - conv.leadSentAt > LEAD_ALERT_COOLDOWN) {
      await alertOwner(env, msg, decision.notify_reason, decision);
      if (isLead) conv.leadSentAt = Date.now();
    }
  }
  await saveConversation(env.BOT, msg.from, conv);
}

/** How a customer message is remembered in the conversation history. */
function describe(msg: IncomingMessage): string {
  if (msg.type === "image") return `[הלקוח שלח תמונה]${msg.text ? ` ${msg.text}` : ""}`;
  if (msg.text) return msg.text;
  return `[הלקוח שלח הודעה מסוג ${msg.type}]`;
}

const REASONS: Record<string, string> = {
  new_lead: "🔔 ליד חדש מהבוט",
  human_requested: "🙋 לקוח מבקש לדבר איתך",
  complaint: "⚠️ לקוח לא מרוצה",
  bot_error: "❗ הבוט לא הצליח לענות – כדאי לחזור ללקוח",
};

async function alertOwner(env: Env, msg: IncomingMessage, reason: string, d: BotDecision | null) {
  const lead: Lead = {
    phone: msg.from,
    profileName: msg.profileName,
    reason,
    name: d?.lead.name ?? "",
    city: d?.lead.city ?? "",
    work_type: d?.lead.work_type ?? "",
    details: d?.lead.details || msg.text,
    preferred_time: d?.lead.preferred_time ?? "",
    at: new Date().toISOString(),
  };
  await saveLead(env.BOT, lead);
  if (!env.OWNER_PHONE) return;

  const text = [
    REASONS[reason] ?? reason,
    `שם: ${lead.name || lead.profileName || "לא ידוע"}`,
    `טלפון: ${localPhone(lead.phone)}  https://wa.me/${lead.phone}`,
    lead.city && `עיר: ${lead.city}`,
    lead.work_type && `עבודה: ${lead.work_type}`,
    lead.details && `פרטים: ${lead.details}`,
    lead.preferred_time && `מועד נוח: ${lead.preferred_time}`,
  ].filter(Boolean).join("\n");

  // Free-form messages only reach the owner inside WhatsApp's 24-hour window.
  // Outside it, an approved template is the only way through.
  const sent = await sendText(env, env.OWNER_PHONE, text);
  if (!sent.ok && env.OWNER_ALERT_TEMPLATE) {
    await sendTemplate(env, env.OWNER_PHONE, env.OWNER_ALERT_TEMPLATE, env.OWNER_ALERT_TEMPLATE_LANG || "he", text);
  }
}

/* ---------- Owner commands (messages from OWNER_PHONE) ---------- */

async function handleOwner(env: Env, msg: IncomingMessage) {
  const text = msg.text.trim();
  const [cmd, arg] = text.split(/\s+/, 2);
  let answer: string;

  if (cmd === "לידים") {
    const leads = (await listLeads(env.BOT, 5));
    answer = leads.length
      ? leads.map((l) => `• ${l.name || l.profileName || localPhone(l.phone)} – ${l.work_type || REASONS[l.reason] || l.reason}${l.city ? `, ${l.city}` : ""}\n  https://wa.me/${l.phone}`).join("\n")
      : "עדיין אין לידים.";
  } else if ((cmd === "עצור" || cmd === "המשך") && arg) {
    const phone = intlPhone(arg);
    const conv: Conversation = await loadConversation(env.BOT, phone);
    conv.paused = cmd === "עצור";
    await saveConversation(env.BOT, phone, conv);
    answer = conv.paused
      ? `הבוט הפסיק לענות ל-${localPhone(phone)}. לחידוש: המשך ${localPhone(phone)}`
      : `הבוט חזר לענות ל-${localPhone(phone)}.`;
  } else {
    answer = [
      `שלום ${BUSINESS.ownerName} 👋 הבוט פעיל.`,
      "פקודות:",
      "לידים – 5 הלידים האחרונים",
      "עצור 05XXXXXXXX – הבוט מפסיק לענות ללקוח הזה",
      "המשך 05XXXXXXXX – הבוט חוזר לענות לו",
    ].join("\n");
  }
  await sendText(env, msg.from, answer);
}

export function intlPhone(p: string): string {
  const digits = p.replace(/\D/g, "");
  return digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
}

export function localPhone(p: string): string {
  return p.startsWith("972") ? `0${p.slice(3)}` : p;
}

/* ---------- Leads page ---------- */

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function leadsPage(leads: Lead[]): string {
  const rows = leads.map((l) => `<tr>
<td>${esc(new Date(l.at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }))}</td>
<td>${esc(REASONS[l.reason] ?? l.reason)}</td>
<td>${esc(l.name || l.profileName)}</td>
<td><a href="https://wa.me/${esc(l.phone)}">${esc(localPhone(l.phone))}</a></td>
<td>${esc(l.city)}</td><td>${esc(l.work_type)}</td><td>${esc(l.details)}</td><td>${esc(l.preferred_time)}</td>
</tr>`).join("");
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>לידים מהבוט</title>
<style>body{font-family:system-ui,sans-serif;margin:16px;background:#fafafa;color:#222}
table{border-collapse:collapse;width:100%;background:#fff;font-size:14px}
td,th{border:1px solid #ddd;padding:8px;text-align:right;vertical-align:top}th{background:#f0f0f0}
.wrap{overflow-x:auto}</style></head><body>
<h1>לידים מהבוט (${leads.length})</h1><div class="wrap"><table>
<tr><th>מתי</th><th>סוג</th><th>שם</th><th>טלפון</th><th>עיר</th><th>עבודה</th><th>פרטים</th><th>מועד נוח</th></tr>
${rows || `<tr><td colspan="8">עדיין אין לידים</td></tr>`}
</table></div></body></html>`;
}
