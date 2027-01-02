# Lumen Desk

A Slack Bolt bot for a fictional sales team that answers lookup work with fixed skills and escalates to an agent only when a request needs several steps.

[![CI](https://github.com/saradhi0003/slack-skill-vs-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/saradhi0003/slack-skill-vs-agent/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/saradhi0003/slack-skill-vs-agent/blob/main/LICENSE)
[![Live demo](https://img.shields.io/badge/demo-stub%20mode-0b6e4f.svg)](https://lumen-desk-49bc.apps.grok.bot)

**Live demo:** [https://lumen-desk-49bc.apps.grok.bot](https://lumen-desk-49bc.apps.grok.bot) — stub mode, sample CRM data, no Slack or Anthropic keys.

![Demo walkthrough](docs/demo.gif)

## Walkthrough

[![Walkthrough poster](docs/demo/walkthrough-poster.png)](https://github.com/saradhi0003/slack-skill-vs-agent/blob/main/docs/demo/walkthrough.mp4)

Recorded from the public demo (synthetic data). It shows simple lookups such as account summary and pipeline staying on the skill path, and multi-step requests such as compare and recommend, stalled deals with a draft follow-up, and QBR prep escalating to the agent.

[One-page overview](docs/ONE-PAGER.md) · [visual one-pager](docs/one-pager.png)

## The idea / problem

Sales reps ask Slack for the same two lookups all day: an account summary and the pipeline. Those requests have a fixed retrieval and formatting recipe. They do not need a model, a planner, or a tool loop.

A smaller set of requests does need more than a lookup: compare two accounts, rank stalled deals, draft a follow-up, or prepare a QBR. This project keeps the first kind as skills, routes the second kind to an agent, and logs why each request went where it did, including a rough cost per path.

If something can be a skill, it stays a skill. A skill is the right shape when the request is a lookup or a fixed combination of lookups, retrieval and formatting do not change from one ask to the next, and a wrong answer is easy to debug by reading one recipe and one SQL query. Escalate when the request needs several steps or tools, the answer depends on weighing records rather than printing them, or a fixed recipe would grow into special cases that nobody can debug.

## Architecture

```mermaid
flowchart LR
  Slack[Slack message] --> Normalize[Normalize and cap input]
  Demo[Demo UI] --> DemoGuard[Process-wide cap and body size check]
  DemoGuard --> Normalize
  Normalize --> Router[Rule router]
  Router -->|single lookup| Skill[Skill path]
  Router -->|several steps or tools| Agent[Agent path]
  Skill --> CRM[(SQLite synthetic CRM)]
  Agent --> Tools[CRM tools]
  Tools --> CRM
  Agent --> Path{Web demo, STUB_MODE, or no API key?}
  Path -->|yes| Stub[Deterministic stub agent]
  Path -->|Slack with live key| Anthropic[Anthropic tool loop]
  Skill --> Log[Decision log: path, reason, cost]
  Agent --> Log
```

Key decisions:

1. **Skills are recipes, not prompts.** Account summary, pipeline, the combined account brief, and help read SQLite or return a fixed reply. Cost is `$0.0000` because no model runs.
2. **The router is rules, not a classifier model.** Tests lock the graduation line: lookups stay skills; comparison, drafting, investigation, planning, risk review, multi-step work, two named accounts, and open-ended asks escalate.
3. **The agent path is optional and stubbed.** Without `ANTHROPIC_API_KEY`, or with `STUB_MODE=true`, a deterministic agent still calls the same tools so local runs and tests stay offline. The web demo always stays on that stub path, even if a live key is present.
4. **Every request writes a decision log.** The log records path, skill name, reason, signals, estimated cost, and mode. The demo page shows that log next to the Slack-style thread.
5. **CRM data is synthetic.** Account names, contacts, and `@example.test` emails belong to the fictional company Lumen & Co.

## Features

- Skill path for help, account summary, pipeline, and a combined account brief
- Rule router that escalates comparison, recommendation, drafting, investigation, planning, risk review, multi-step, multi-account, and open-ended requests
- Stub agent that uses the same CRM tools as the optional live Anthropic loop
- Slack Bolt Socket Mode bot with message, mention, and `/lumen` handlers
- Next.js demo page that simulates `#sales-desk` and shows path, reason, cost, and tools
- Decision log line for every routed request
- Synthetic SQLite CRM with bound-parameter queries
- Tests for routing, skills, CRM lookups, stub-agent tools, and the demo handler

## Demo

Open the hosted stub demo: [https://lumen-desk-49bc.apps.grok.bot](https://lumen-desk-49bc.apps.grok.bot)

The page uses sample CRM data only. Sample buttons and typed messages show the router decision and reason. The web demo never calls Anthropic.

![Skill path demo](docs/demo-skill.png)
![Agent path demo](docs/demo-agent.png)
![Typed agent request](docs/demo-typed.png)

## Quickstart

Requires Node.js 22.13 or newer.

```bash
git clone https://github.com/saradhi0003/slack-skill-vs-agent.git
cd slack-skill-vs-agent
cp .env.example .env
npm install
npm run demo
```

Open the local demo at port 3000. Stub mode is the default. No Slack tokens and no Anthropic key are required.

Try:

- `Account summary for Brightwell Logistics` → skill
- `Show the pipeline` → skill
- `Compare Brightwell Logistics and Northstar Freight and recommend who to call first` → agent

### Slack Bolt (optional)

1. Create a Slack app from [`manifest.json`](manifest.json).
2. Enable Socket Mode and add the tokens to `.env`.
3. Run `npm run slack`.

If the tokens are missing, `npm run slack` exits and points you at the demo.

### Live Anthropic agent (optional)

Set `ANTHROPIC_API_KEY` and `STUB_MODE=false` for the Slack bot. The skill path still does not call the model. Only escalated Slack requests enter the tool loop. The web demo never calls Anthropic. If the live call fails, the bot falls back to the stub agent and says so.

## Tech stack

- TypeScript
- Node.js 22.13+ with built-in SQLite
- Slack Bolt (Socket Mode)
- Next.js and React for the hosted demo
- Anthropic SDK (optional, Slack bot only)
- Vitest

## Testing

```bash
npm test
npm run typecheck
npm run build
```

The suite covers the routing rules, skill formatting, SQLite lookups, stub-agent tool use, and the demo handler, including the rule that the web demo stays on the stub path. GitHub Actions runs typecheck, tests, and the Next.js build on push and pull request.

## Security & privacy

This repository uses sample and synthetic data only. Account names, contacts, deal amounts, and `@example.test` emails are fictional Lumen & Co. records. Do not load real customer, employer, or production CRM data into this project.

- Secrets stay in environment variables. `.env` is gitignored. `.env.example` holds empty placeholders only.
- Message text is normalized, mention-stripped, and capped at 500 characters.
- CRM queries use bound parameters.
- The demo API applies a process-wide request cap and rejects oversized bodies. It does not trust a client-supplied address header.
- The agent can draft a follow-up. It does not send email.
- Stub mode never calls Anthropic. Live mode is opt-in for the Slack bot only.
- See [SECURITY.md](SECURITY.md) for reporting.

## Roadmap

- Record a real-app walkthrough of the hosted demo
- Keep the public demo on stub mode and sample CRM data
- Optional: run the Slack bot in a personal workspace with Socket Mode tokens

## One-pager

- Markdown: [docs/ONE-PAGER.md](docs/ONE-PAGER.md)
- Visual: [docs/one-pager.png](docs/one-pager.png)
- HTML source: [docs/one-pager.html](docs/one-pager.html)

## License

MIT. See [LICENSE](LICENSE).
