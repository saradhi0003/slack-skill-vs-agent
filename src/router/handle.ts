import { runAgent } from "../agent/index.js";
import { loadConfig } from "../config.js";
import { getCrm, type CrmStore } from "../db/crm.js";
import { buildDecisionLog, logDecision } from "../log/decision.js";
import { runSkill } from "../skills/index.js";
import { normalizeMessage } from "../text.js";
import type { HandleResult } from "../types.js";
import { classifyRequest } from "./classify.js";
import { liveAgentCost, skillCost, stubAgentCost } from "./costs.js";

export async function handleMessage(raw: string, crm: CrmStore = getCrm(loadConfig().crmDbPath)): Promise<HandleResult> {
  const text = normalizeMessage(raw);
  const decision = classifyRequest(crm, text);
  const config = loadConfig();

  if (decision.path === "skill") {
    const reply = runSkill(crm, decision.skill ?? "help", text);
    const cost = skillCost();
    const logLine = logDecision(buildDecisionLog(text, decision, cost, "stub"));
    return { reply, decision, cost, toolCalls: [], mode: "stub", logLine };
  }

  const agent = await runAgent(crm, text, decision);
  const cost = agent.mode === "live"
    ? liveAgentCost(agent.inputTokens, agent.outputTokens)
    : stubAgentCost(agent.toolCalls.length, agent.reply.length);
  const logLine = logDecision(buildDecisionLog(text, { ...decision, estimatedCostUsd: cost.estimatedCostUsd }, cost, agent.mode));
  return {
    reply: agent.reply,
    decision: { ...decision, estimatedCostUsd: cost.estimatedCostUsd },
    cost,
    toolCalls: agent.toolCalls,
    mode: agent.mode,
    logLine,
  };
}
