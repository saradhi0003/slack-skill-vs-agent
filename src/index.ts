import { loadConfig, slackReady } from "./config";
import { createSlackApp } from "./slack/app";

const config = loadConfig();

if (!slackReady(config)) {
  console.log("Slack tokens are not set. Starting is skipped.");
  console.log("Run the stub demo with: npm run demo");
  console.log("Start the Slack bot with: npm run slack");
  console.log("Copy .env.example to .env and add Socket Mode tokens to run the Bolt bot.");
  process.exit(0);
}

const app = createSlackApp();
await app.start();
console.log("Lumen Desk is running in Socket Mode.");
