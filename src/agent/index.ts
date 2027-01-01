import { loadConfig } from "../config";
import type { CrmStore } from "../db/crm";
import type { RouteDecision } from "../types";
import { runAnthropicAgent } from "./anthropic-agent";
import { runStubAgent, type AgentRun } from "./stub-agent";

export async function runAgent(
  crm: CrmStore,
  text: string,
  decision: RouteDecision,
  options?: { stubOnly?: boolean },
): Promise<AgentRun & { mode: "stub" | "live" }> {
  const config = loadConfig();
  if (options?.stubOnly || config.stubMode || !config.anthropicApiKey) {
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
