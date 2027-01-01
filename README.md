# slack-skill-vs-agent

[![One-page overview](docs/one-pager.png)](docs/one-pager.png)

A Slack Bolt bot for a fictional sales team that keeps lookup work on a skill path and escalates to an agent only when the request needs several steps.

![CI](https://github.com/saradhi0003/slack-skill-vs-agent/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg)
![Stub mode](https://img.shields.io/badge/demo-stub%20mode-0b6e4f.svg)

**Live preview:** _added after deploy_

## Problem

Sales reps ask Slack for the same two lookups all day: an account summary and the pipeline. Those requests have a fixed retrieval and formatting recipe. They do not need a model, a planner, or a tool loop. A smaller set of requests does: compare two accounts, rank stalled deals, draft a follow-up, or prepare a QBR. This project keeps the first kind as skills, routes the second kind to an agent, and logs why each request went where it did, including a rough cost per path.

## Architecture

```mermaid
flowchart LR
  Slack[Slack message or demo UI] --> Normalize[Normalize and cap input]
  Normalize --> Router[Rule router]
  Router -->|single lookup| Skill[Skill path]
  Router -->|several steps or tools| Agent[Agent path]
  Skill --> CRM[(SQLite synthetic CRM)]
  Agent --> Tools[CRM tools]
  Tools --> CRM
  Agent --> Model{STUB_MODE or no API key?}
  Model -->|yes| Stub[Deterministic stub agent]
  Model -->|no| Anthropic[Anthropic tool loop]
  Skill --> Log[Decision log: path, reason, cost]
  Agent --> Log
```

Key decisions:

1. **Skills are recipes, not prompts.** Account summary, pipeline, and the combined account brief read SQLite and fill a template. Cost is `$0.0000` because no model runs.
2. **The router is rules, not a classifier model.** Tests can lock the graduation line: lookups stay skills; comparison, drafting, investigation, planning, risk review, and multi-step work escalate.
3. **The agent path is optional and stubbed.** Without `ANTHROPIC_API_KEY`, or with `STUB_MODE=true`, a deterministic agent still calls the same tools so the demo and tests run offline. The web demo always stays on that stub path.
4. **Every request writes a decision log.** The log records path, skill name, reason, signals, estimated cost, and mode. The demo page shows that log next to the Slack-style thread.
5. **CRM data is synthetic.** Account names, contacts, and `@example.test` emails belong to the fictional company Lumen & Co.

### Graduation criteria

If something can be a skill, it stays a skill. A skill is the right shape when:

- the request is a lookup or a fixed combination of lookups
- retrieval and formatting do not change from one ask to the next
- a wrong answer is easy to debug by reading one recipe and one SQL query

It becomes an agent only when the work gets complex, hard to debug, or needs several agents. Escalate when:

- the request needs several steps or tools (compare, then recommend; rank risk, then draft)
- the answer depends on weighing records rather than printing them
- a fixed recipe would grow into a pile of special cases that nobody can debug
- the work would later split across several agents (research, drafting, review)

Do not graduate a skill just because a model could answer it. Graduate it when the recipe stops being a recipe.

## Quickstart (stub mode)

Requires Node.js 22.13 or newer.

```bash
git clone https://github.com/saradhi0003/slack-skill-vs-agent.git
cd slack-skill-vs-agent
cp .env.example .env
npm install
npm run demo
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Stub mode is the default. No Slack tokens and no Anthropic key are required.

Try:

- `Account summary for Brightwell Logistics` → skill
- `Show the pipeline` → skill
- `Compare Brightwell Logistics and Northstar Freight and recommend who to call first` → agent

### Slack Bolt (optional)

1. Create a Slack app from `manifest.json`.
2. Enable Socket Mode and add the tokens to `.env`.
3. Run `npm run slack`.

If the tokens are missing, `npm run slack` exits and points you at the demo.

### Live Anthropic agent (optional)

Set `ANTHROPIC_API_KEY` and `STUB_MODE=false` for the Slack bot. The skill path still does not call the model. Only escalated Slack requests enter the tool loop. The web demo never calls Anthropic. If the live call fails, the bot falls back to the stub agent and says so.

## Tests

```bash
npm test
npm run typecheck
```

The suite covers the routing rules, skill formatting, SQLite lookups, stub-agent tool use, and the demo handler. GitHub Actions runs the same commands. If Actions is billing-blocked, run them locally.

## Demo

The demo page simulates `#sales-desk` in stub mode. Sample buttons show the router decision and reason. Visitors can also type a message and watch the path, cost, and tool list update.

Screenshots and a short GIF live in [`docs/`](docs/).

![Demo walkthrough](docs/demo.gif)

![Skill path demo](docs/demo-skill.png)
![Agent path demo](docs/demo-agent.png)
![Typed agent request](docs/demo-typed.png)

## Security and guardrails

- Secrets stay in environment variables. `.env` is gitignored. `.env.example` holds empty placeholders only.
- Message text is normalized, mention-stripped, and capped at 500 characters.
- CRM queries use bound parameters.
- The demo API rate-limits by client IP.
- The agent can draft a follow-up. It does not send email.
- Stub mode never calls Anthropic. Live mode is opt-in.
- All CRM records are fictional. Contact emails use `@example.test`.

## License

MIT. See [LICENSE](LICENSE).
