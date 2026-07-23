import { generateText } from "ai";
import { NextResponse } from "next/server";
import type { ByokConfig } from "@/lib/byok";
import {
  coachSystemPrompt,
  coachUserPrompt,
  isLiveProvider,
  mockReply,
  resolveModel,
  seededReply,
} from "@/lib/llm";
import { program, type Answers, type Goal } from "@/lib/program";

export const runtime = "nodejs";

interface CoachRequest {
  byok?: ByokConfig | null;
  goal?: Goal;
  answers?: Answers;
  sectionTitle?: string;
  focusHabit?: string;
}

/**
 * The AI Coach endpoint. BYOK: the visitor's own key arrives in the request
 * body, is used for a single provider call, and is never logged or stored.
 * With no key (or on any provider error) it falls back to seeded coaching
 * copy — this route never returns an error to the participant.
 */
export async function POST(req: Request) {
  let body: CoachRequest = {};
  try {
    body = (await req.json()) as CoachRequest;
  } catch {
    // Malformed body: fall through to the seeded reply.
  }
  const goal: Goal = body.goal ?? {};
  const byok = body.byok;

  if (byok?.provider === "mock") {
    return NextResponse.json({ reply: mockReply(goal), source: "mock" });
  }

  if (byok && isLiveProvider(byok.provider) && byok.apiKey && byok.model) {
    try {
      const { text } = await generateText({
        model: resolveModel(byok),
        system: coachSystemPrompt(program.title),
        prompt: coachUserPrompt({
          goal,
          sectionTitle: body.sectionTitle,
          answers: body.answers,
        }),
      });
      return NextResponse.json({ reply: text, source: "live" });
    } catch {
      return NextResponse.json({
        reply: seededReply(goal, body.focusHabit),
        source: "seeded",
      });
    }
  }

  return NextResponse.json({
    reply: seededReply(goal, body.focusHabit),
    source: "seeded",
  });
}
