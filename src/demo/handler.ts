import { handleMessage } from "../router/handle.js";
import { normalizeMessage } from "../text.js";

const WINDOW_MS = 60_000;
const MAX_HITS = 40;
const hits = new Map<string, number[]>();

export function allowRequest(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export async function handleChatBody(body: unknown): Promise<{ status: number; payload: unknown }> {
  const message = typeof body === "object" && body && "message" in body ? String((body as { message: unknown }).message ?? "") : "";
  const text = normalizeMessage(message);
  if (!text) {
    return { status: 400, payload: { error: "Type a message to route." } };
  }
  const result = await handleMessage(text);
  return { status: 200, payload: result };
}
