# AIQuantaTrade Cockpit Demo

A public **React and TypeScript demo** of the monitoring cockpit for my automated trading system
(AIQuantaTrade@Tradeporter). It shows the health of each agent, open positions and recent
events, and includes **Ask Agent Q**: a panel that uses the Claude API to return a structured
health summary with prioritised issues and next actions.

![AIQuantaTrade Cockpit Demo screenshot](docs/screenshot.png)

> This demo runs on sample data and is not connected to the real system. The real Agent Q is a
> private Python service on my home server (Telegram plus a private web page). Nothing in this
> interface can place or change orders.

## Why I built it

My trading system is a set of single-purpose agents (pre-market logging, stock and options
execution frameworks, index DCA, event ledgers, crypto paper trading and shadow-mode forward tests)
that share one paper brokerage account. Agent Q, the monitoring agent, is a Python service that
sends health checks and alerts to Telegram and serves a private web page. I built this demo to
explore a modern React and TypeScript front end for the same idea, with an AI summary that shows
what needs attention first, and to share it publicly without exposing the real system.

## Features

- **Agent status grid**: status (running, standby, shadow, error), version and heartbeat age,
  with stale heartbeats highlighted.
- **Positions**: market value and unrealised P&L per position, including the 100x contract
  multiplier for options. Each position is owned by exactly one agent.
- **Event timeline**: recent info, warning and error events from all agents.
- **Ask Agent Q**: a structured health summary from Claude through a **strict tool**
  (`report_health`, `strict: true`), so the tool input always matches the schema
  (`overallStatus`, `headline`, `issues[]`, `nextActions[]`). Current Claude models do not
  allow forcing a tool call, so the prompt asks for it and the API falls back to the rules
  engine if Claude answers without it. The output is validated at runtime, including length
  limits and known agent ids, before it reaches the UI.
- **Operational checks only**: Agent Q is read-only and descriptive. The system prompt forbids
  trade, strategy and parameter advice, and an output guard rejects any summary that contains it
  and falls back to the rules engine. Strategy changes in the real system go through a separate
  validation process, never through the cockpit.
- **Safe by default**: without an API key (or with `LIVE_AI` off) the summary comes from a
  deterministic rules engine, so the public demo costs nothing and never fails. If Claude is
  unavailable, the API falls back to the rules engine automatically.

## How it works

```
Browser ──► Next.js page (server) ──► getSnapshot()
                │                        ├─ demo: bundled sample data
                │                        └─ live: optional extension point (not connected)
                │
                └─► POST /api/summary ──► rules engine (demo / fallback)
                                      └─► Claude API, strict report_health tool (tool_choice = auto)
                                            └─► parseHealthSummary() validates the shape
                                            └─► findTradingAdvice() blocks advice
```

Design decisions:

- **One snapshot contract** (`src/lib/types.ts`) keeps the UI independent of where data comes from.
- **Model output is untrusted**: it is schema-validated and checked for trading advice. The
  question and log text are passed as data inside `<operator_question>` and `<snapshot>` tags,
  with `<` and `>` escaped so they cannot close a tag, and the system prompt says not to follow
  instructions in them.
- **Cost and abuse control**: a per-client rate limit on the summary endpoint (5 a minute), a
  4 KB request body limit, a 300-character question limit, and live AI switched off unless
  explicitly enabled. The rate limit is in memory, so it is per server instance; that is enough
  for a demo, and a dedicated API key with its own spending limit is the real cap on cost.
- **Security headers**: a Content Security Policy, `X-Frame-Options: DENY`, `nosniff`, a strict
  referrer policy and a locked-down permissions policy, set in `next.config.mjs`.
- **Known dependency advisory**: `npm audit` reports PostCSS advisories (an XSS and a source-map
  file read) through the PostCSS version that Next.js 15 pins. They are acceptable for this demo
  because PostCSS only runs at build time on this repository's own `globals.css`; no visitor or
  user input is ever processed as CSS, so neither issue can be reached. The only automatic fix is
  a major upgrade to Next.js 16, which is planned separately.

## Built with Claude Code

I built this AI-first with Claude Code. [`CLAUDE.md`](./CLAUDE.md) holds the project context and
rules I gave it (security, validation, position ownership, testing). I reviewed and tested every
change before committing. What that looked like in practice:

- **Event filter**: severity filter buttons for Recent events, with the filtering logic in pure,
  unit-tested helpers and accessible toggle buttons (`aria-pressed`, text labels and counts).
- **Auto-refresh**: an opt-in 60-second refresh of the server snapshot that pauses while the tab
  is hidden, keeps client state and never calls Claude. The timer logic is unit-tested.
- **Live Claude testing**: running Ask Agent Q against the real API showed that current models
  reject forced tool use with a 400, so the call now uses `tool_choice: auto` with a strict tool
  and falls back to the rules engine if the tool is not called. It also showed the advice guard
  blocking harmless descriptions such as "Agent B has an open position", so blocked answers now
  log the sentence that matched, and those cases became tests.
- **Code review**: a review of the whole codebase found that my first fix for those false
  positives let real advice through ("Agent C should close the position"). I had the guard
  rewritten and added regression tests. The same review led to escaping prompt input,
  stricter output validation, a hardened rate limit, request size limits, security headers and
  accessibility fixes. I accepted one finding rather than fixing it: the PostCSS advisory
  explained under Design decisions.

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
4. Optional: to use Claude in the demo, add `ANTHROPIC_API_KEY` and `LIVE_AI=true`. Use a
   dedicated key with its own monthly spend limit in the Anthropic Console.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATA_SOURCE` | `demo` | Keep `demo` for public deployments; `live` is an unconnected extension point |
| `LIVE_API_URL` | (empty) | Base URL of a read-only snapshot API (not used by the demo) |
| `LIVE_API_TOKEN` | (empty) | Bearer token for that API (not used by the demo) |
| `ANTHROPIC_API_KEY` | (empty) | Claude API key (server-side only) |
| `LIVE_AI` | `false` | Set to `true` to call Claude instead of the rules engine |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Claude model used for summaries |
