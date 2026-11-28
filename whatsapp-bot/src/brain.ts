/* Asks Claude what to answer the customer. */
import Anthropic from "@anthropic-ai/sdk";
import { BUSINESS } from "./business.ts";
import { buildSystemPrompt, DECISION_SCHEMA, type BotDecision } from "./prompt.ts";
import type { StoredTurn } from "./store.ts";

export interface BrainEnv {
  ANTHROPIC_API_KEY: string;
  CLAUDE_MODEL?: string;
  CLAUDE_EFFORT?: string;
  ANTHROPIC_BASE_URL?: string; // only for local testing
}

const SYSTEM_PROMPT = buildSystemPrompt(BUSINESS);

export const FALLBACK_REPLY =
  `תודה על ההודעה! ${BUSINESS.ownerName} יחזור אליך בהקדם.`;

export interface CurrentMessage {
  text: string;
  image?: { data: string; mimeType: string };
}

function toMessages(history: StoredTurn[], current: CurrentMessage): Anthropic.Beta.BetaMessageParam[] {
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((t) => ({ role: t.role, content: t.text }));
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (current.image) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: current.image.mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
        data: current.image.data,
      },
    });
  }
  content.push({ type: "text", text: current.text || "(הלקוח שלח תמונה בלי טקסט)" });
  messages.push({ role: "user", content });
  return messages;
}

export async function decide(env: BrainEnv, history: StoredTurn[], current: CurrentMessage): Promise<BotDecision | null> {
  // Meta gives a webhook a short time to finish, so keep retries and timeouts tight.
  const client = new Anthropic({
    apiKey: env.ANTHROPIC_API_KEY,
    baseURL: env.ANTHROPIC_BASE_URL || undefined,
    timeout: 25_000,
    maxRetries: 1,
  });

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model: env.CLAUDE_MODEL || "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: (env.CLAUDE_EFFORT as "low" | "medium" | "high") || "low",
        format: { type: "json_schema", schema: DECISION_SCHEMA as unknown as Record<string, unknown> },
      },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: toMessages(history, current),
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) console.error("Claude: invalid ANTHROPIC_API_KEY");
    else if (error instanceof Anthropic.RateLimitError) console.error("Claude: rate limited");
    else if (error instanceof Anthropic.APIError) console.error(`Claude API error ${error.status}:`, error.message);
    else console.error("Claude request failed:", error);
    return null;
  }

  if (response.stop_reason === "refusal") {
    console.warn("Claude declined:", response.stop_details?.category);
    return null;
  }
  if (response.stop_reason === "max_tokens") {
    console.warn("Claude hit max_tokens");
    return null;
  }

  const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text;
  if (!text) return null;
  try {
    const decision = JSON.parse(text) as BotDecision;
    if (!decision.reply?.trim()) return null;
    return decision;
  } catch {
    console.error("Claude returned invalid JSON:", text.slice(0, 200));
    return null;
  }
}
