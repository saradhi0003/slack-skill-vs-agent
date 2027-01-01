export type Path = "skill" | "agent";

export type SkillName = "help" | "account_summary" | "pipeline" | "account_brief";

export type AgentSignal =
  | "comparison"
  | "recommendation"
  | "drafting"
  | "investigation"
  | "planning"
  | "multi_step"
  | "risk_analysis"
  | "open_ended";

export interface RouteDecision {
  path: Path;
  skill?: SkillName;
  reason: string;
  signals: string[];
  estimatedCostUsd: number;
}

export interface CostBreakdown {
  path: Path;
  estimatedCostUsd: number;
  inputTokens: number;
  outputTokens: number;
  notes: string;
}

export interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  outputSummary: string;
}

export interface HandleResult {
  reply: string;
  decision: RouteDecision;
  cost: CostBreakdown;
  toolCalls: ToolCall[];
  mode: "stub" | "live";
  logLine: string;
}

export interface Account {
  id: string;
  name: string;
  industry: string;
  owner: string;
  health: "healthy" | "watch" | "at_risk";
  arrUsd: number;
  renewalDate: string;
  lastActivity: string;
  notes: string;
}

export interface Contact {
  id: string;
  accountId: string;
  name: string;
  title: string;
  email: string;
}

export interface Deal {
  id: string;
  accountId: string;
  name: string;
  stage: "Discovery" | "Proposal" | "Negotiation" | "Closed Won" | "Closed Lost";
  amountUsd: number;
  closeDate: string;
  owner: string;
  stalled: boolean;
  nextStep: string;
}
