import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/data";
import { AdviceBlockedError, summariseWithClaude, summariseWithRules } from "@/lib/summary";
import type { SummaryResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_QUESTION_LENGTH = 300;
const RATE_LIMIT_PER_MINUTE = 5;

// Best-effort, per-instance rate limit so a public deployment with a real API
// key cannot be used to run up a large bill. Use a dedicated API key with its
// own spending limit for any public deployment.
const recentRequests = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const windowStart = now - 60_000;
  const timestamps = (recentRequests.get(ip) ?? []).filter((t) => t > windowStart);
  timestamps.push(now);
  recentRequests.set(ip, timestamps);
  return timestamps.length > RATE_LIMIT_PER_MINUTE;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip, Date.now())) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }

  let question: string | undefined;
  try {
    const body = (await request.json()) as { question?: unknown };
    if (typeof body.question === "string") {
      question = body.question.slice(0, MAX_QUESTION_LENGTH);
    }
  } catch {
    // An empty or invalid body simply means "default summary".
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
    console.error("[agent-q] Claude summary not used, falling back to rules:", err);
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
