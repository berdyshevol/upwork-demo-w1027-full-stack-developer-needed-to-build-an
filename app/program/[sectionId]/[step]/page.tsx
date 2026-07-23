"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, PrimaryButton } from "@/components/ui";
import {
  findNextStep,
  findStep,
  missingFields,
  stepKey,
  type AnswerValue,
  type FieldDef,
} from "@/lib/program";
import { useProgress, type SaveStatus } from "@/lib/state";

const STEP_BADGE: Record<string, string> = {
  learn: "Read and absorb",
  reflect: "Write it down",
  choose: "Pick one",
  plan: "Set your goal",
  act: "Do the first rep",
  review: "Close the loop",
  continue: "Section wrap-up",
};

function SaveIndicator({ status }: { status: SaveStatus }) {
  return (
    <span
      data-testid="save-indicator"
      className={`text-sm ${
        status === "saved"
          ? "text-emerald-600"
          : status === "saving"
            ? "text-stone-400"
            : "text-stone-400"
      }`}
    >
      {status === "saving"
        ? "Saving…"
        : status === "saved"
          ? "Saved ✓"
          : "Autosave on"}
    </span>
  );
}

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
}) {
  const inputClasses =
    "w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100";

  if (field.type === "checkbox") {
    return (
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm font-medium">
        <input
          type="checkbox"
          data-testid={`field-${field.key}`}
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-rose-600"
        />
        <span>
          {field.label}
          {field.required && <span className="text-rose-500"> *</span>}
        </span>
      </label>
    );
  }

  if (field.type === "choice") {
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          {field.label}
          {field.required && <span className="text-rose-500"> *</span>}
        </legend>
        <div className="space-y-2">
          {(field.options ?? []).map((option) => (
            <label
              key={option}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                value === option
                  ? "border-rose-400 bg-rose-50"
                  : "border-stone-200 bg-white hover:border-stone-300"
              }`}
            >
              <input
                type="radio"
                name={field.key}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                className="h-4 w-4 accent-rose-600"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {field.label}
        {field.required && <span className="text-rose-500"> *</span>}
      </span>
      {field.type === "textarea" ? (
        <textarea
          data-testid={`field-${field.key}`}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={4}
          className={inputClasses}
        />
      ) : (
        <input
          type="text"
          data-testid={`field-${field.key}`}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={inputClasses}
        />
      )}
    </label>
  );
}

export default function StepPage() {
  const params = useParams<{ sectionId: string; step: string }>();
  const router = useRouter();
  const { state, saveStatus, setAnswer, markVisited, completeStep } =
    useProgress();
  const [attempted, setAttempted] = useState(false);

  const entry = findStep(params.sectionId, params.step);
  const loaded = state !== null;

  // Resume pointer (FR7): remember the step being viewed.
  useEffect(() => {
    if (loaded && entry) markVisited(entry.section.id, entry.step.id);
    setAttempted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, params.sectionId, params.step]);

  if (!entry) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">This step doesn&apos;t exist.</p>
        <Link href="/" className="mt-2 inline-block text-rose-600 underline">
          Back to your dashboard
        </Link>
      </div>
    );
  }

  if (!state) {
    return <p className="py-16 text-center text-stone-400">Loading your journey…</p>;
  }

  const { section, step } = entry;
  const missing = missingFields(step, state.answers);
  const isWrapUp = step.type === "continue";

  function handleContinue() {
    if (!state || !entry) return;
    if (missing.length > 0) {
      setAttempted(true);
      return;
    }
    const next = findNextStep(entry.section.id, entry.step.id);
    const pointer = next
      ? { sectionId: next.section.id, stepId: next.step.id }
      : { sectionId: entry.section.id, stepId: entry.step.id };
    completeStep(entry.section.id, entry.step.id, pointer);
    if (isWrapUp || !next) {
      router.push("/");
    } else {
      router.push(`/program/${next.section.id}/${next.step.id}`);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/" className="text-sm text-stone-500 hover:text-stone-800">
          &larr; Dashboard
        </Link>
        <h1
          data-testid="section-title"
          className="mt-1 text-2xl font-bold tracking-tight"
        >
          {section.title}
        </h1>
        <p className="mt-1 text-sm text-stone-600">{section.goalStatement}</p>
      </div>

      {/* 7-step stepper (FR2) */}
      <ol className="flex flex-wrap items-center gap-1.5">
        {section.steps.map((s, i) => {
          const done = state.completed.includes(stepKey(section.id, s.id));
          const active = s.id === step.id;
          return (
            <li key={s.id} className="flex items-center gap-1.5">
              {i > 0 && <span className="h-px w-3 bg-stone-300" aria-hidden />}
              <Link
                href={`/program/${section.id}/${s.id}`}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-rose-600 text-white"
                    : done
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                }`}
              >
                {done && !active ? "✓ " : ""}
                {s.title}
              </Link>
            </li>
          );
        })}
      </ol>

      <Card>
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
          {STEP_BADGE[step.type] ?? step.type}
        </p>
        <h2 data-testid="step-title" className="mt-1 text-xl font-bold">
          {step.title}
        </h2>
        {step.intro && <p className="mt-1 text-stone-600">{step.intro}</p>}

        {step.body && step.body.length > 0 && (
          <div data-testid="step-body" className="mt-4 space-y-3">
            {step.body.map((paragraph, i) => (
              <p key={i} className="text-sm leading-7 text-stone-700">
                {paragraph}
              </p>
            ))}
          </div>
        )}

        {step.fields.length > 0 && (
          <div className="mt-5 space-y-5">
            {step.fields.map((field) => (
              <FieldControl
                key={field.key}
                field={field}
                value={state.answers[field.key]}
                onChange={(value) => setAnswer(field.key, value)}
              />
            ))}
          </div>
        )}

        {attempted && missing.length > 0 && (
          <div
            data-testid="missing-list"
            role="alert"
            className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4"
          >
            <p className="text-sm font-semibold text-amber-800">
              Before you continue, complete:
            </p>
            <ul className="mt-1 list-inside list-disc text-sm text-amber-800">
              {missing.map((f) => (
                <li key={f.key}>{f.label}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
          <SaveIndicator status={saveStatus} />
          <div className="flex items-center gap-3">
            {missing.length > 0 && !attempted && (
              <span className="text-sm text-stone-400">
                {missing.length} required item{missing.length > 1 ? "s" : ""}{" "}
                left
              </span>
            )}
            <PrimaryButton testid="continue-btn" onClick={handleContinue}>
              {isWrapUp ? "Finish section" : "Continue"}
              <span aria-hidden>&rarr;</span>
            </PrimaryButton>
          </div>
        </div>
      </Card>
    </div>
  );
}
