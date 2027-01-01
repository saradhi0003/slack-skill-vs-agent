import { getCrm } from "../db/crm";
import { loadConfig } from "../config";
import { handleMessage } from "../router/handle";
import { normalizeMessage } from "../text";

const WINDOW_MS = 60_000;
const MAX_GLOBAL_HITS = 60;
const MAX_BODY_CHARS = 2_000;
let globalHits: number[] = [];

export function allowDemoRequest(): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((stamp) => now - stamp < WINDOW_MS);
  if (globalHits.length >= MAX_GLOBAL_HITS) {
    return false;
  }
  globalHits.push(now);
  return true;
}

export function resetDemoLimitForTests(): void {
  globalHits = [];
}

export function bodyTooLarge(raw: string): boolean {
  return raw.length > MAX_BODY_CHARS;
}

export async function handleChatBody(body: unknown): Promise<{ status: number; payload: unknown }> {
  const message = typeof body === "object" && body && "message" in body ? String((body as { message: unknown }).message ?? "") : "";
  const text = normalizeMessage(message);
  if (!text) {
    return { status: 400, payload: { error: "Type a message to route." } };
  }
  const result = await handleMessage(text, getCrm(loadConfig().crmDbPath), { stubOnly: true });
  return { status: 200, payload: result };
}
