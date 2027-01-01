import Anthropic from "@anthropic-ai/sdk";
import type { CrmStore } from "../db/crm.js";
import type { RouteDecision, ToolCall } from "../types.js";
import type { AgentRun } from "./stub-agent.js";
import { AGENT_TOOLS, executeTool } from "./tools.js";

const SYSTEM = `You are Lumen Desk, a sales assistant for a fictional team.
Use only the provided tools and the synthetic CRM. Never invent accounts, emails, or amounts.
Do not send email. Drafts stay drafts.
Keep the reply concise Slack mrkdwn.`;

export async function runAnthropicAgent(
  crm: CrmStore,
  text: string,
  decision: RouteDecision,
  apiKey: string,
  model: string,
): Promise<AgentRun> {
  const client = new Anthropic({ apiKey });
  const toolCalls: ToolCall[] = [];
  let inputTokens = 0;
  let outputTokens = 0;

  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Router reason: ${decision.reason}\nRequest: ${text}`,
    },
  ];

  for (let step = 0; step < 6; step += 1) {
    const response = await client.messages.create({
      model,
      max_tokens: 800,
      system: SYSTEM,
      tools: AGENT_TOOLS as unknown as Anthropic.Tool[],
      messages,
    });

    inputTokens += response.usage.input_tokens;
    outputTokens += response.usage.output_tokens;

    const toolUses = response.content.filter((block) => block.type === "tool_use");
    if (toolUses.length === 0) {
      const reply = response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();
      return { reply: reply || "The agent returned an empty reply.", toolCalls, inputTokens, outputTokens };
    }

    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of toolUses) {
      if (block.type !== "tool_use") continue;
      const executed = executeTool(crm, block.name, (block.input ?? {}) as Record<string, unknown>);
      toolCalls.push(executed.call);
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: JSON.stringify(executed.result),
      });
    }
    messages.push({ role: "user", content: results });
  }

  return {
    reply: "The agent hit the step limit before finishing. Try a narrower request.",
    toolCalls,
    inputTokens,
    outputTokens,
  };
}
