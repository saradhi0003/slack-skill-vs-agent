import type { CostBreakdown, Path } from "../types.js";

/** Rough published-style rates used only for path comparison, not billing. */
export const RATE_CARD = {
  inputUsdPerMTok: 3,
  outputUsdPerMTok: 15,
};

export function estimateTokenCost(inputTokens: number, outputTokens: number): number {
  return (inputTokens / 1_000_000) * RATE_CARD.inputUsdPerMTok
    + (outputTokens / 1_000_000) * RATE_CARD.outputUsdPerMTok;
}

export function skillCost(): CostBreakdown {
  return {
    path: "skill",
    estimatedCostUsd: 0,
    inputTokens: 0,
    outputTokens: 0,
    notes: "Skill path uses SQLite retrieval and a fixed template. No model tokens.",
  };
}

export function stubAgentCost(toolCount: number, replyChars: number): CostBreakdown {
  const inputTokens = 900 + toolCount * 220;
  const outputTokens = Math.max(180, Math.round(replyChars / 4));
  return {
    path: "agent",
    estimatedCostUsd: estimateTokenCost(inputTokens, outputTokens),
    inputTokens,
    outputTokens,
    notes: "Stub agent cost is a token estimate for the same tool loop a live model would run.",
  };
}

export function liveAgentCost(inputTokens: number, outputTokens: number): CostBreakdown {
  return {
    path: "agent",
    estimatedCostUsd: estimateTokenCost(inputTokens, outputTokens),
    inputTokens,
    outputTokens,
    notes: "Live agent cost uses Anthropic usage tokens and the local rate card.",
  };
}

export function costForPath(path: Path, toolCount = 0, replyChars = 0): CostBreakdown {
  return path === "skill" ? skillCost() : stubAgentCost(toolCount, replyChars);
}
