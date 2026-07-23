import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import type { ByokConfig } from "@/lib/byok";
import type { Answers, Goal } from "@/lib/program";

/**
 * BYOK model resolution. The visitor's key travels from their browser's
 * localStorage in the request body and is used for exactly one call —
 * never logged, never persisted server-side.
 */
export function resolveModel(config: ByokConfig): LanguageModel {
  switch (config.provider) {
    case "anthropic":
      return createAnthropic({ apiKey: config.apiKey })(config.model);
    case "openai":
      return createOpenAI({ apiKey: config.apiKey })(config.model);
    case "google":
      return createGoogleGenerativeAI({ apiKey: config.apiKey })(config.model);
    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}

export function isLiveProvider(provider: string | undefined): boolean {
  return (
    provider === "anthropic" || provider === "openai" || provider === "google"
  );
}

export function coachSystemPrompt(programTitle: string): string {
  return [
    `You are the encouraging, strictly non-medical AI coach inside "${programTitle}", a guided lifestyle program.`,
    "Reply in 3-5 warm, specific sentences.",
    "Always reference the participant's own goal, milestones and answers when they are provided.",
    "Coach only on habits, consistency and reflection. Never diagnose, never discuss medication, and remind the participant to review their numbers with their own clinician when relevant.",
  ].join(" ");
}

export function coachUserPrompt(input: {
  goal: Goal;
  sectionTitle?: string;
  answers?: Answers;
}): string {
  const lines: string[] = [];
  if (input.goal.text) lines.push(`Personal health goal: ${input.goal.text}`);
  if (input.goal.quarterly)
    lines.push(`Quarterly milestone: ${input.goal.quarterly}`);
  if (input.goal.monthly)
    lines.push(`This month's milestone: ${input.goal.monthly}`);
  if (input.sectionTitle)
    lines.push(`Current section: ${input.sectionTitle}`);
  const answerEntries = Object.entries(input.answers ?? {}).filter(
    ([, v]) => typeof v === "string" && v.trim(),
  );
  if (answerEntries.length) {
    lines.push("Recent answers from their journey:");
    for (const [key, value] of answerEntries.slice(0, 6)) {
      lines.push(`- ${key}: ${value}`);
    }
  }
  if (!lines.length) lines.push("The participant has not set a goal yet.");
  lines.push(
    "Give one piece of encouraging, reflection-style coaching feedback.",
  );
  return lines.join("\n");
}

/** Deterministic reply for the "mock" test/demo provider. No API is called. */
export function mockReply(goal: Goal): string {
  const parts = [
    "You're in mock coaching mode — this is a canned practice reply, and no API key was used.",
  ];
  if (goal.text) {
    parts.push(
      `Your goal — "${goal.text}" — is exactly the kind of specific, personal target this program is built around.`,
    );
  } else {
    parts.push(
      "Once you set your personal goal in the Plan step, I can speak to it directly.",
    );
  }
  parts.push(
    "Keep the daily action small enough to repeat on your worst day, and let the streak do the heavy lifting.",
  );
  return parts.join(" ");
}

/** Seeded coaching copy used when no key is configured or a live call fails. */
export function seededReply(goal: Goal, focusHabit?: string): string {
  if (!goal.text) {
    return [
      "Welcome to your journey. Head into Section 1 and set one personal health goal in the Plan step — once it's saved, I can coach you toward it.",
      "Small, repeatable actions beat heroic bursts every time, so pick something you could still be doing three months from now.",
    ].join(" ");
  }
  const parts = [
    `I can see the goal you've set: "${goal.text}". That's specific enough to act on — well done.`,
  ];
  if (goal.monthly) {
    parts.push(
      `This month's milestone ("${goal.monthly}") is the one to protect: put it somewhere you'll see it every morning.`,
    );
  }
  if (focusHabit) {
    parts.push(
      `Leading with "${focusHabit}" is a smart first habit — repeat it until it feels boring, because boring is what lasting change feels like.`,
    );
  } else {
    parts.push(
      "Pick one action small enough to repeat on your busiest day, and let consistency do the work.",
    );
  }
  parts.push(
    "Remember: this is coaching, not medical advice — keep your clinician in the loop on your numbers.",
  );
  return parts.join(" ");
}
