# Contributing

Thanks for looking at Lumen Desk. This is a personal demo that keeps sales lookups on a skill path and escalates only multi-step work.

## Setup

Requires Node.js 22.13 or newer.

```bash
git clone https://github.com/saradhi0003/slack-skill-vs-agent.git
cd slack-skill-vs-agent
cp .env.example .env
npm install
npm test
npm run typecheck
npm run demo
```

Stub mode is the default. Slack tokens and an Anthropic key are optional.

## Pull requests

1. Keep changes focused.
2. Use synthetic Lumen & Co. data only. Do not add real customer, employer, or production CRM records.
3. Do not commit `.env`, tokens, or API keys.
4. Run `npm test`, `npm run typecheck`, and `npm run build` before opening a pull request.
5. If you change routing, skills, or the demo handler, update or add tests that lock the behavior.
6. Fill in the pull request template.

## Routing changes

If a request can stay a skill, keep it a skill. Escalate only when the work needs several steps or tools. Document the reason in the router and cover it with a test.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).
