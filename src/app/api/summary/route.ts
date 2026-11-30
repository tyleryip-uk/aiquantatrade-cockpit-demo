import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/data";
import { clientIdFromHeaders, createRateLimiter } from "@/lib/rate-limit";
import { BodyTooLargeError, parseQuestion, readBodyWithLimit } from "@/lib/request";
import {
  AdviceBlockedError,
  summariseWithClaude,
  summariseWithRules,
} from "@/lib/summary";
import type { SummaryResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
// Leaves room for the Claude call (55s timeout) on hosts that cap function duration.
export const maxDuration = 60;

const MAX_QUESTION_LENGTH = 300;
// The question is at most 300 characters, so a few KB is plenty for the JSON body.
const MAX_BODY_BYTES = 4_096;

// Best-effort, per-instance limit so a public deployment with a real API key cannot be used to
// run up a large bill. See src/lib/rate-limit.ts for how the client address is chosen.
const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, maxClients: 10_000 });

function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

export async function POST(request: Request) {
  if (!limiter.allow(clientIdFromHeaders(request.headers), Date.now())) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }

  let question: string | undefined;
  try {
    question = parseQuestion(await readBodyWithLimit(request, MAX_BODY_BYTES), MAX_QUESTION_LENGTH);
  } catch (err) {
    if (err instanceof BodyTooLargeError) {
      return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
    }
    // An unreadable body simply means "default summary".
  }

  const snapshot = await getSnapshot();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const liveAi = process.env.LIVE_AI === "true";

  if (!apiKey || !liveAi) {
    const response: SummaryResponse = {
      source: "rules",
      generatedAt: new Date().toISOString(),
      summary: summariseWithRules(snapshot),
      note: "Demo mode: summary produced by the built-in rules engine. Set ANTHROPIC_API_KEY and LIVE_AI=true to use Claude.",
    };
    return NextResponse.json(response);
  }

  try {
    const summary = await summariseWithClaude(snapshot, {
      apiKey,
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
      question,
    });
    const response: SummaryResponse = {
      source: "claude",
      generatedAt: new Date().toISOString(),
      summary,
    };
    return NextResponse.json(response);
  } catch (err) {
    const blocked = err instanceof AdviceBlockedError;
    // One line, no stack or request data: the error says why Claude's answer was not used.
    console.error("[agent-q] Claude summary not used, falling back to rules:", describeError(err));
    const response: SummaryResponse = {
      source: "rules-fallback",
      generatedAt: new Date().toISOString(),
      summary: summariseWithRules(snapshot),
      note: blocked
        ? "Claude's answer included trading or parameter advice, which this cockpit never shows, so the rules engine was used instead."
        : "Claude was unavailable, so this summary comes from the rules engine.",
    };
    return NextResponse.json(response);
  }
}
