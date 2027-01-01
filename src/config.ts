export interface AppConfig {
  stubMode: boolean;
  anthropicApiKey: string | undefined;
  anthropicModel: string;
  slackBotToken: string | undefined;
  slackAppToken: string | undefined;
  slackSigningSecret: string | undefined;
  port: number;
  crmDbPath: string;
}

function envFlag(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  return !["0", "false", "no", "off"].includes(raw.toLowerCase());
}

export function loadConfig(): AppConfig {
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY?.trim() || undefined;
  const stubRequested = envFlag("STUB_MODE", true);
  const stubMode = stubRequested || !anthropicApiKey;

  return {
    stubMode,
    anthropicApiKey,
    anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-5",
    slackBotToken: process.env.SLACK_BOT_TOKEN?.trim() || undefined,
    slackAppToken: process.env.SLACK_APP_TOKEN?.trim() || undefined,
    slackSigningSecret: process.env.SLACK_SIGNING_SECRET?.trim() || undefined,
    port: Number(process.env.PORT || 3000),
    crmDbPath: process.env.CRM_DB_PATH?.trim() || ":memory:",
  };
}

export function slackReady(config: AppConfig): boolean {
  return Boolean(config.slackBotToken && config.slackAppToken);
}
