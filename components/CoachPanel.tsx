"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, CardLabel, PrimaryButton } from "@/components/ui";
import { loadByok, type ByokConfig } from "@/lib/byok";
import type { Answers, Goal } from "@/lib/program";

interface CoachReply {
  reply: string;
  source: "live" | "mock" | "seeded";
}

const SOURCE_BADGE: Record<CoachReply["source"], string> = {
  live: "Live AI reply",
  mock: "Mock provider reply",
  seeded: "Seeded coaching (no API key used)",
};

export function CoachPanel({
  goal,
  answers,
  sectionTitle,
  focusHabit,
}: {
  goal: Goal;
  answers: Answers;
  sectionTitle?: string;
  focusHabit?: string;
}) {
  const [byok, setByok] = useState<ByokConfig | null>(null);
  const [reply, setReply] = useState<CoachReply | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setByok(loadByok());
  }, []);

  async function askCoach() {
    setLoading(true);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ byok, goal, answers, sectionTitle, focusHabit }),
      });
      const data = (await res.json()) as CoachReply;
      setReply(data);
    } catch {
      // The coach never errors out on the participant: seeded local fallback.
      setReply({
        reply: goal.text
          ? `I can see the goal you've set: "${goal.text}". Keep the daily action small and repeatable — consistency is what moves your numbers.`
          : "Set your personal goal in the Plan step of Section 1, and I'll coach you toward it.",
        source: "seeded",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card testid="coach-panel" className="border-rose-200 bg-rose-50/40">
      <CardLabel>AI Coach</CardLabel>
      <p className="text-sm text-stone-600">
        {goal.text
          ? "Your coach reads the goal and answers you've saved and replies with reflection-style encouragement — never medical advice."
          : "Once you set a goal in Section 1, your coach will reference it directly in its feedback."}
      </p>
      {!byok && (
        <p
          data-testid="coach-hint"
          className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          Choose a provider and paste your API key in{" "}
          <Link href="/settings" className="font-semibold underline">
            Settings
          </Link>{" "}
          to enable live AI. Until then you&apos;ll get seeded coaching copy.
        </p>
      )}
      <div className="mt-4">
        <PrimaryButton testid="coach-ask-btn" onClick={askCoach} disabled={loading}>
          {loading ? "Thinking…" : "Ask the coach for feedback"}
        </PrimaryButton>
      </div>
      {reply && (
        <div className="mt-4 rounded-xl border border-stone-200 bg-white p-4">
          <p className="mb-1 text-xs font-medium text-stone-400">
            {SOURCE_BADGE[reply.source] ?? "Coach"}
          </p>
          <p data-testid="coach-reply" className="text-sm leading-6 text-stone-800">
            {reply.reply}
          </p>
        </div>
      )}
    </Card>
  );
}
