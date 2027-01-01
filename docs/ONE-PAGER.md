# Slack Skill vs Agent: use the cheap path first

A Slack bot that answers simple lookups with fixed skills and sends only multi-step requests to an agent.

Built by Raghu Ramaraju · [github.com/saradhi0003](https://github.com/saradhi0003)

Fictional data · personal project

Visual one-pager: [one-pager.png](one-pager.png) · [one-pager.html](one-pager.html)

## What it is

A Slack bot for a fictional sales team at Lumen & Co. Everyday lookups like an account summary run as simple skills with no model. Only requests that need several steps go to an agent. Every decision is logged.

## The idea

Most sales-desk questions are lookups with a fixed recipe. Those should stay cheap, readable, and testable. A model loop is reserved for work that has to compare, weigh, draft, or plan. The router records the path, the reason, and a rough cost so the graduation line stays visible.

## How it works

1. **Message.** A rep asks in Slack or on the demo page.
2. **Route.** Rules decide: simple skill or agent.
3. **Answer.** Skills fill a template from the synthetic CRM. The agent uses CRM tools.
4. **Log.** Path, reason, and rough cost are recorded.

## Key features

- **Skills for lookups.** Fast answers with no model cost.
- **Agent for multi-step.** Used only when the request needs it.
- **Rule router.** Clear, testable routing rules.
- **Decision log.** See where each request went and why.
- **Stub mode.** Runs without an API key. The hosted demo always stays on this path.
- **Synthetic CRM.** Local SQLite demo data for Lumen & Co.

## Tech stack

- TypeScript
- Slack Bolt
- SQLite
- Next.js demo UI
- Anthropic (optional, Slack bot only)
- Vitest

## Demo

Live stub-mode demo with sample CRM data: [https://lumen-desk-49bc.apps.grok.bot](https://lumen-desk-49bc.apps.grok.bot)

No Slack tokens and no Anthropic key are required.

## Live vs next

**Live today**

- Bot with tests
- Stub-mode demo, including the hosted page
- Rule router, decision log, and synthetic CRM

**Next**

- Real-app walkthrough recording
- Optional Slack workspace run with Socket Mode tokens
