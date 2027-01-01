import type { CrmStore } from "../db/crm.js";
import { isHelpOrGreeting } from "../text.js";
import type { AgentSignal, RouteDecision, SkillName } from "../types.js";
import { costForPath } from "./costs.js";

interface SignalRule {
  signal: AgentSignal;
  pattern: RegExp;
  reason: string;
}

const AGENT_RULES: SignalRule[] = [
  {
    signal: "comparison",
    pattern: /\b(compare|versus|vs\.?|difference between|which (account|one) )\b/i,
    reason: "The request compares accounts or options, which needs more than one lookup.",
  },
  {
    signal: "recommendation",
    pattern: /\b(recommend|prioriti[sz]e|what should i|who should i|next best|focus on|call first)\b/i,
    reason: "The request asks for a recommendation, so the bot has to weigh several records.",
  },
  {
    signal: "drafting",
    pattern: /\b(draft|compose|write (an? )?(email|follow[- ]?up|note)|follow[- ]?up email)\b/i,
    reason: "Drafting outreach is a second step after retrieval.",
  },
  {
    signal: "investigation",
    pattern: /\b(why did|why is|investigate|root cause|what happened|lost)\b/i,
    reason: "The request asks for an explanation, which a fixed lookup recipe cannot produce.",
  },
  {
    signal: "planning",
    pattern: /\b(forecast|qbr|quarterly review|prepare for|plan for|brief me for)\b/i,
    reason: "Meeting prep and forecasting need several tools and a plan.",
  },
  {
    signal: "multi_step",
    pattern: /\b(and then|after that|then draft|then recommend|first .+ then)\b/i,
    reason: "The request sequences several actions.",
  },
  {
    signal: "risk_analysis",
    pattern: /\b(at risk|stalled|slipping|likely to lose|riskiest)\b/i,
    reason: "Risk review needs filtering, ranking, and a next step, not a single formatted list.",
  },
];

const SUMMARY_PATTERN =
  /\b(account summary|summari[sz]e( the)? account|tell me about|status of|what(?:'s| is) going on with|account health)\b/i;
const PIPELINE_PATTERN = /\b(pipeline|open deals|deal board|funnel)\b/i;
const BRIEF_PATTERN = /\b(account brief|full brief|summary and pipeline|pipeline and summary)\b/i;

function skillDecision(skill: SkillName, reason: string, signals: string[]): RouteDecision {
  return {
    path: "skill",
    skill,
    reason,
    signals,
    estimatedCostUsd: costForPath("skill").estimatedCostUsd,
  };
}

function agentDecision(reason: string, signals: string[]): RouteDecision {
  return {
    path: "agent",
    reason,
    signals,
    estimatedCostUsd: costForPath("agent", Math.max(signals.length, 2), 600).estimatedCostUsd,
  };
}

export function classifyRequest(crm: CrmStore, text: string): RouteDecision {
  if (!text) {
    return skillDecision("help", "Empty message. The help skill lists supported lookups.", ["empty"]);
  }

  if (isHelpOrGreeting(text)) {
    return skillDecision("help", "Greeting or help request. The help skill is a fixed reply.", ["help"]);
  }

  const accounts = crm.findAccountsInText(text);
  const agentHits = AGENT_RULES.filter((rule) => rule.pattern.test(text));
  const wantsSummary = SUMMARY_PATTERN.test(text);
  const wantsPipeline = PIPELINE_PATTERN.test(text);
  const wantsBrief = BRIEF_PATTERN.test(text);
  const skillIntents = [wantsSummary, wantsPipeline, wantsBrief].filter(Boolean).length;

  if (agentHits.length > 0) {
    const signals = agentHits.map((rule) => rule.signal);
    const extra = skillIntents > 0 ? " Lookup language is present, but the extra work is not a fixed recipe." : "";
    return agentDecision(`${agentHits[0].reason}${extra}`, signals);
  }

  if (skillIntents >= 2 || wantsBrief) {
    return skillDecision(
      "account_brief",
      "Summary plus pipeline for one account is still a fixed recipe, so it stays a skill.",
      ["account_brief"],
    );
  }

  if (wantsPipeline) {
    return skillDecision(
      "pipeline",
      "Pipeline lookup uses one retrieval and a fixed stage grouping.",
      ["pipeline"],
    );
  }

  if (wantsSummary) {
    return skillDecision(
      "account_summary",
      "Account summary is a single lookup with a fixed formatting recipe.",
      ["account_summary"],
    );
  }

  if (accounts.length === 1 && /^(what about|show|open|lookup|look up)?\s*.+$/i.test(text) && text.split(" ").length <= 8) {
    return skillDecision(
      "account_summary",
      "A short request that names one known account is treated as an account summary skill.",
      ["named_account"],
    );
  }

  if (accounts.length >= 2) {
    return agentDecision(
      "The request names more than one account, so the agent path gathers and compares them.",
      ["multi_account"],
    );
  }

  return agentDecision(
    "The request is open-ended. A skill recipe does not cover it, so the router escalates.",
    ["open_ended"],
  );
}
