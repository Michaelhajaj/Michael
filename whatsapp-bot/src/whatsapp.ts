/* WhatsApp Cloud API (Meta Graph API) helpers. */

export interface WaEnv {
  WHATSAPP_TOKEN: string;
  WHATSAPP_PHONE_NUMBER_ID: string;
  GRAPH_VERSION?: string;
  GRAPH_BASE?: string; // only for local testing
}

/** One incoming customer message, flattened from the webhook payload. */
export interface IncomingMessage {
  id: string;
  from: string; // international format without "+", e.g. 972501234567
  profileName: string;
  phoneNumberId: string;
  type: string;
  text: string; // text body, or image/document caption
  mediaId?: string;
  mimeType?: string;
}

const graph = (env: WaEnv) => `${env.GRAPH_BASE || "https://graph.facebook.com"}/${env.GRAPH_VERSION || "v23.0"}`;

/** Checks Meta's X-Hub-Signature-256 header (HMAC-SHA256 of the raw body with the app secret). */
export async function verifySignature(rawBody: string, header: string | null, appSecret: string): Promise<boolean> {
  if (!header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody)));
  const expected = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = header.slice("sha256=".length).toLowerCase();
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

/** Extracts customer messages from a webhook payload. Delivery/read statuses are ignored. */
export function parseWebhook(payload: any): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value;
      if (!value?.messages) continue;
      const names = new Map<string, string>();
      for (const c of value.contacts ?? []) names.set(c.wa_id, c.profile?.name ?? "");
      for (const m of value.messages) {
        const msg: IncomingMessage = {
          id: m.id,
          from: m.from,
          profileName: names.get(m.from) ?? "",
          phoneNumberId: value.metadata?.phone_number_id ?? "",
          type: m.type,
          text: "",
        };
        if (m.type === "text") msg.text = m.text?.body ?? "";
        else if (m.type === "image") {
          msg.mediaId = m.image?.id;
          msg.mimeType = m.image?.mime_type;
          msg.text = m.image?.caption ?? "";
        } else if (m.type === "button") msg.text = m.button?.text ?? "";
        else if (m.type === "interactive") {
          msg.text = m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "";
        }
        out.push(msg);
      }
    }
  }
  return out;
}

async function post(env: WaEnv, body: unknown): Promise<{ ok: boolean; status: number; data: any }> {
  const r = await fetch(`${graph(env)}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) console.error("WhatsApp send failed", r.status, JSON.stringify(data));
  return { ok: r.ok, status: r.status, data };
}

export function sendText(env: WaEnv, to: string, text: string) {
  return post(env, {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body: text.slice(0, 4096), preview_url: false },
  });
}

/** Sends an approved template with a single body parameter (used for owner alerts outside the 24h window). */
export function sendTemplate(env: WaEnv, to: string, name: string, lang: string, param: string) {
  // Template parameters may not contain newlines or tabs.
  const clean = param.replace(/[\n\t]+/g, " | ").replace(/ {4,}/g, "   ").slice(0, 1000);
  return post(env, {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: { name, language: { code: lang }, components: [{ type: "body", parameters: [{ type: "text", text: clean }] }] },
  });
}

export function markRead(env: WaEnv, messageId: string) {
  return post(env, { messaging_product: "whatsapp", status: "read", message_id: messageId });
}

/** Downloads an image the customer sent. Returns base64 data, or null if it is missing or too large. */
export async function downloadMedia(env: WaEnv, mediaId: string): Promise<{ data: string; mimeType: string } | null> {
  const auth = { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` };
  const meta = await fetch(`${graph(env)}/${mediaId}`, { headers: auth });
  if (!meta.ok) return null;
  const { url, mime_type } = (await meta.json()) as { url?: string; mime_type?: string };
  if (!url) return null;
  const file = await fetch(url, { headers: auth });
  if (!file.ok) return null;
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.byteLength > 4_500_000) return null; // stay well under the API's per-image limit
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { data: btoa(bin), mimeType: (mime_type || "image/jpeg").split(";")[0] };
}
