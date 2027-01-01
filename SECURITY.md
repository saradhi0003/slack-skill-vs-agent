# Security policy

## Scope

Lumen Desk is a personal demo. It uses sample and synthetic CRM data for the fictional company Lumen & Co. Do not submit real customer records, employer data, Slack tokens, or API keys in issues or pull requests.

## Supported versions

Security fixes land on the default branch.

## Reporting a vulnerability

Report suspected vulnerabilities privately through GitHub Security Advisories for this repository:

[https://github.com/saradhi0003/slack-skill-vs-agent/security/advisories/new](https://github.com/saradhi0003/slack-skill-vs-agent/security/advisories/new)

Include:

- a short description of the issue
- steps to reproduce with synthetic data only
- the affected path (demo API, Slack bot, router, or CRM)

Please do not open a public issue for an unfixed vulnerability.

## Demo and secrets

- `.env` is gitignored. `.env.example` contains empty placeholders only.
- The hosted demo runs in stub mode and does not call Anthropic.
- The demo API caps request volume and body size.
- Follow-up drafts are not sent as email.
