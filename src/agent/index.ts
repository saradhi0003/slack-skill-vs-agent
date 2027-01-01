import { loadConfig } from "../config.js";
import type { CrmStore } from "../db/crm.js";
import type { RouteDecision } from "../types.js";
import { runAnthropicAgent } from "./anthropic-agent.js";
import { runStubAgent, type AgentRun } from "./stub-agent.js";

export async function runAgent(
  crm: CrmStore,
  text: string,
  decision: RouteDecision,
): Promise<AgentRun & { mode: "stub" | "live" }> {
  const config = loadConfig();
  if (config.stubMode || !config.anthropicApiKey) {
    return { ...runStubAgent(crm, text, decision), mode: "stub" };
  }

  try {
    const live = await runAnthropicAgent(crm, text, decision, config.anthropicApiKey, config.anthropicModel);
    return { ...live, mode: "live" };
  } catch (error) {
    const fallback = runStubAgent(crm, text, decision);
    const message = error instanceof Error ? error.message : "unknown error";
    return {
      ...fallback,
      reply: `${fallback.reply}\n\n_Live model call failed (${message}). Showing the stub agent result._`,
      mode: "stub",
    };
  }
}
