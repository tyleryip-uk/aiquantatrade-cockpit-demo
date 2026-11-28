# Agent Q Cockpit

A read-only web cockpit for **Agent Q**, the monitoring agent of my automated trading system
(AIQuantaTrade@Tradeporter). It shows the health of each agent, open positions and recent
events, and includes **Ask Agent Q**: a panel that uses the Claude API to return a structured
health summary with prioritised issues and next actions.

![Agent Q Cockpit screenshot](docs/screenshot.png)

> The public demo runs on sample data. The real cockpit runs privately behind Cloudflare Access.
> Nothing in this interface can place or change orders.

## Why I built it

My trading system is a set of single-purpose agents (scanner, execution frameworks, research,
index DCA, shadow-mode forward tests) that share one paper brokerage account. Agent Q already sent
health checks and alerts to Telegram; this cockpit gives the same information at a glance on the
web, and adds an AI summary so I can see what needs attention first.

## Features

- **Agent status grid**: status (running, standby, shadow, error), version and heartbeat age,
  with stale heartbeats highlighted.
- **Positions**: market value and unrealised P&L per position, including the 100x contract
  multiplier for options. Each position is owned by exactly one agent.
- **Event timeline**: recent info, warning and error events from all agents.
- **Ask Agent Q**: a structured health summary from Claude, using **forced tool use** so the model
  must return JSON that matches a schema (`overallStatus`, `headline`, `issues[]`,
  `nextActions[]`). The output is validated at runtime before it reaches the UI.
- **Safe by default**: without an API key (or with `LIVE_AI` off) the summary comes from a
  deterministic rules engine, so the public demo costs nothing and never fails. If Claude is
  unavailable, the API falls back to the rules engine automatically.

## How it works

```
Browser ──► Next.js page (server) ──► getSnapshot()
                │                        ├─ demo: bundled sample data
                │                        └─ live: private read-only Tradeporter API
                │
                └─► POST /api/summary ──► rules engine (demo / fallback)
                                      └─► Claude API, tool_choice = report_health
                                            └─► parseHealthSummary() validates the output
```

Design decisions:

- **One snapshot contract** (`src/lib/types.ts`) keeps the UI independent of where data comes from.
- **Model output is untrusted**: it is schema-validated, and log text is passed as data inside
  `<snapshot>` tags with a system prompt that says not to follow instructions in it.
- **Cost and abuse control**: a simple per-IP rate limit on the summary endpoint, a 300-character
  question limit, and live AI switched off unless explicitly enabled.

## Built with Claude Code

I built this AI-first with Claude Code. [`CLAUDE.md`](./CLAUDE.md) holds the project context and
rules I gave it (security, validation, position ownership, testing). I reviewed and tested every
change before committing, and the unit tests cover the rules engine, output validation and P&L
calculations.

## Tech

Next.js (App Router) · React · TypeScript (strict) · plain CSS · Claude API · Node test runner

## Running locally

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY and set LIVE_AI=true
npm run dev                  # http://localhost:3000
npm test                     # unit tests
npm run build                # production build
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository (framework: Next.js).
3. Leave environment variables empty for the public demo (`DATA_SOURCE` defaults to `demo`).
4. Optional: to use Claude in the demo, add `ANTHROPIC_API_KEY` and `LIVE_AI=true`, and set a
   monthly spend limit in the Anthropic Console.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATA_SOURCE` | `demo` | `demo` for sample data, `live` for the private API |
| `LIVE_API_URL` | (empty) | Base URL of the private read-only snapshot API |
| `LIVE_API_TOKEN` | (empty) | Bearer token for the private API |
| `ANTHROPIC_API_KEY` | (empty) | Claude API key (server-side only) |
| `LIVE_AI` | `false` | Set to `true` to call Claude instead of the rules engine |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Claude model used for summaries |
