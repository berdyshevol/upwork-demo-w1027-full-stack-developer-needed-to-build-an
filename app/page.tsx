"use client";

import Link from "next/link";
import { CoachPanel } from "@/components/CoachPanel";
import { Card, CardLabel } from "@/components/ui";
import {
  allSteps,
  extractGoal,
  findStep,
  program,
  stepKey,
} from "@/lib/program";
import {
  completedInSection,
  percentComplete,
  useProgress,
} from "@/lib/state";

export default function Dashboard() {
  const { state } = useProgress();

  if (!state) {
    return <p className="py-16 text-center text-stone-400">Loading your journey…</p>;
  }

  const totalSteps = allSteps().length;
  const pct = percentComplete(state);
  const doneCount = state.completed.length;
  const current =
    findStep(state.currentSection, state.currentStep) ??
    { section: program.sections[0], step: program.sections[0].steps[0] };
  const goal = extractGoal(state.answers);
  const focusHabit =
    typeof state.answers["s1_focus_habit"] === "string"
      ? (state.answers["s1_focus_habit"] as string)
      : undefined;
  const started = doneCount > 0 || Object.keys(state.answers).length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Your guided journey
        </h1>
        <p data-testid="program-tagline" className="mt-1 text-stone-600">
          {program.tagline}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardLabel>Progress</CardLabel>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="percent-complete"
              className="text-4xl font-bold text-rose-600"
            >
              {pct}%
            </span>
            <span className="text-sm text-stone-500">
              {doneCount} of {totalSteps} steps
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-rose-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </Card>

        <Card testid="current-section">
          <CardLabel>Current section</CardLabel>
          <p className="font-semibold">{current.section.title}</p>
          <p className="mt-1 text-sm text-stone-600">
            {current.section.goalStatement}
          </p>
        </Card>

        <Card testid="next-step">
          <CardLabel>Next required step</CardLabel>
          <p className="font-semibold">
            {current.step.title} · {current.section.title}
          </p>
          <div className="mt-3">
            <Link
              data-testid="resume-link"
              href={`/program/${current.section.id}/${current.step.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
            >
              {started ? "Resume where you left off" : "Start the journey"}
              <span aria-hidden>&rarr;</span>
            </Link>
          </div>
        </Card>

        <Card testid="current-goal" className="md:col-span-2">
          <CardLabel>Current goal</CardLabel>
          {goal.text ? (
            <div>
              <p className="font-semibold">{goal.text}</p>
              <dl className="mt-2 grid gap-2 text-sm text-stone-600 sm:grid-cols-2">
                {goal.quarterly && (
                  <div>
                    <dt className="font-medium text-stone-500">
                      Quarterly milestone
                    </dt>
                    <dd>{goal.quarterly}</dd>
                  </div>
                )}
                {goal.monthly && (
                  <div>
                    <dt className="font-medium text-stone-500">
                      This month
                    </dt>
                    <dd>{goal.monthly}</dd>
                  </div>
                )}
              </dl>
            </div>
          ) : (
            <p className="text-sm text-stone-600">
              Not set yet — you&apos;ll define it in the Plan step of Section 1,
              then break it into a quarterly and a monthly milestone.
            </p>
          )}
        </Card>

        <Card testid="weekly-action">
          <CardLabel>This week&apos;s action</CardLabel>
          <p className="text-sm text-stone-700">
            {current.section.weeklyAction}
          </p>
        </Card>
      </div>

      <CoachPanel
        goal={goal}
        answers={state.answers}
        sectionTitle={current.section.title}
        focusHabit={focusHabit}
      />

      <Card testid="journey-map">
        <CardLabel>Journey map</CardLabel>
        <ol className="divide-y divide-stone-100">
          {program.sections.map((section, i) => {
            const done = completedInSection(state, section.id);
            const total = section.steps.length;
            return (
              <li
                key={section.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      done === total
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-stone-100 text-stone-500"
                    }`}
                  >
                    {done === total ? "✓" : i + 1}
                  </span>
                  <div>
                    <Link
                      href={`/program/${section.id}/${section.steps[0].id}`}
                      className="font-semibold hover:text-rose-700"
                    >
                      {section.title}
                    </Link>
                    <p className="text-sm text-stone-500">
                      {section.goalStatement}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {section.steps.map((step) => (
                    <span
                      key={step.id}
                      title={step.title}
                      className={`h-2 w-2 rounded-full ${
                        state.completed.includes(stepKey(section.id, step.id))
                          ? "bg-emerald-500"
                          : "bg-stone-200"
                      }`}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
