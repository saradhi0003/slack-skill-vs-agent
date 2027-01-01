export function runHelpSkill(): string {
  return [
    "*Lumen Desk* answers sales lookups from the synthetic CRM.",
    "",
    "Skill lookups (fixed recipe, no model call):",
    "• `account summary for Brightwell Logistics`",
    "• `pipeline` or `pipeline for Meridian Health Partners`",
    "• `account brief for Cedar & Oak Retail` (summary + pipeline)",
    "",
    "The router escalates to the agent path when the work needs several steps or tools, for example:",
    "• `Compare Brightwell Logistics and Northstar Freight and recommend who to call first`",
    "• `Which deals are stalled, and draft a follow-up for the riskiest one`",
    "",
    "Ask `help` any time to see this list.",
  ].join("\n");
}
