import { App, LogLevel } from "@slack/bolt";
import { loadConfig } from "../config.js";
import { handleMessage } from "../router/handle.js";

export function createSlackApp(): App {
  const config = loadConfig();
  if (!config.slackBotToken || !config.slackAppToken) {
    throw new Error("SLACK_BOT_TOKEN and SLACK_APP_TOKEN are required to start the Slack bot.");
  }

  const app = new App({
    token: config.slackBotToken,
    appToken: config.slackAppToken,
    signingSecret: config.slackSigningSecret,
    socketMode: true,
    logLevel: LogLevel.INFO,
  });

  const respond = async (text: string, say: (message: string) => Promise<unknown>) => {
    const result = await handleMessage(text);
    const footer = `\n\n_route: ${result.decision.path}${result.decision.skill ? `/${result.decision.skill}` : ""} · ${result.decision.reason} · cost ${result.cost.estimatedCostUsd.toFixed(4)}_`;
    await say(`${result.reply}${footer}`);
  };

  app.message(async ({ message, say }) => {
    if (!("text" in message) || !message.text) return;
    if ("bot_id" in message && message.bot_id) return;
    if ("subtype" in message && message.subtype) return;
    await respond(message.text, say);
  });

  app.event("app_mention", async ({ event, say }) => {
    if (!event.text) return;
    await respond(event.text, say);
  });

  app.command("/lumen", async ({ command, ack, respond: reply }) => {
    await ack();
    const result = await handleMessage(command.text || "help");
    await reply({
      response_type: "ephemeral",
      text: `${result.reply}\n\n_route: ${result.decision.path} · ${result.decision.reason}_`,
    });
  });

  return app;
}
