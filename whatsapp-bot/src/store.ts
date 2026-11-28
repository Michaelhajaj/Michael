/* Conversation memory and leads, stored in Cloudflare KV. */

export interface StoredTurn {
  role: "user" | "assistant";
  text: string;
}

export interface Conversation {
  turns: StoredTurn[];
  paused: boolean; // owner took over – the bot stays quiet
  leadSentAt: number; // last time a "new_lead" alert was sent (ms), 0 = never
}

export interface Lead {
  phone: string;
  profileName: string;
  reason: string;
  name: string;
  city: string;
  work_type: string;
  details: string;
  preferred_time: string;
  at: string; // ISO time
}

const CONV_TTL = 60 * 60 * 24 * 30; // forget a conversation 30 days after the last message
const MAX_TURNS = 40;

export async function loadConversation(kv: KVNamespace, phone: string): Promise<Conversation> {
  const c = await kv.get<Conversation>(`conv:${phone}`, "json");
  return c ?? { turns: [], paused: false, leadSentAt: 0 };
}

export async function saveConversation(kv: KVNamespace, phone: string, c: Conversation) {
  c.turns = c.turns.slice(-MAX_TURNS);
  await kv.put(`conv:${phone}`, JSON.stringify(c), { expirationTtl: CONV_TTL });
}

/** True the first time a message id is seen. Meta retries webhooks, so duplicates are normal. */
export async function firstTimeSeen(kv: KVNamespace, messageId: string): Promise<boolean> {
  const key = `seen:${messageId}`;
  if (await kv.get(key)) return false;
  await kv.put(key, "1", { expirationTtl: 60 * 60 * 48 });
  return true;
}

export async function saveLead(kv: KVNamespace, lead: Lead) {
  // Reverse timestamp so a prefix listing returns the newest leads first.
  const rev = String(9_999_999_999_999 - Date.now()).padStart(13, "0");
  await kv.put(`lead:${rev}:${lead.phone}`, JSON.stringify(lead));
}

export async function listLeads(kv: KVNamespace, limit = 50): Promise<Lead[]> {
  const { keys } = await kv.list({ prefix: "lead:", limit });
  const leads = await Promise.all(keys.map((k) => kv.get<Lead>(k.name, "json")));
  return leads.filter((l): l is Lead => !!l);
}
