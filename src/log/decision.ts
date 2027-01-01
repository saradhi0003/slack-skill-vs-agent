import type { CostBreakdown, RouteDecision } from "../types.js";

export interface DecisionLog {
  ts: string;
  path: RouteDecision["path"];
  skill?: RouteDecision["skill"];
  reason: string;
  signals: string[];
  estimatedCostUsd: number;
  mode: "stub" | "live";
  messagePreview: string;
}

export function buildDecisionLog(
  message: string,
  decision: RouteDecision,
  cost: CostBreakdown,
  mode: "stub" | "live",
): DecisionLog {
  return {
    ts: new Date().toISOString(),
    path: decision.path,
    skill: decision.skill,
    reason: decision.reason,
    signals: decision.signals,
    estimatedCostUsd: cost.estimatedCostUsd,
    mode,
    messagePreview: message.slice(0, 120),
  };
}

export function formatLogLine(entry: DecisionLog): string {
  return JSON.stringify({ type: "route_decision", ...entry });
}

export function logDecision(entry: DecisionLog): string {
  const line = formatLogLine(entry);
  console.log(line);
  return line;
}
