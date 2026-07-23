"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  allSteps,
  program,
  stepKey,
  type Answers,
  type AnswerValue,
} from "@/lib/program";

export interface ProgressState {
  answers: Answers;
  completed: string[]; // `${sectionId}/${stepId}` entries
  currentSection: string;
  currentStep: string;
}

export type SaveStatus = "idle" | "saving" | "saved";

const STORAGE_KEY = `progress:${program.id}`;
const SAVE_DEBOUNCE_MS = 400;

function initialState(): ProgressState {
  const first = allSteps()[0];
  return {
    answers: {},
    completed: [],
    currentSection: first.section.id,
    currentStep: first.step.id,
  };
}

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return { ...initialState(), ...parsed };
  } catch {
    return initialState();
  }
}

function writeState(state: ProgressState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: the in-memory session still works.
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  // Every mutation chains off latestRef, so a debounce flush can never write
  // a stale snapshot over changes committed after it was scheduled.
  const latestRef = useRef<ProgressState | null>(null);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loaded = loadState();
    latestRef.current = loaded;
    setState(loaded);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (dirtyRef.current && latestRef.current) {
        writeState(latestRef.current);
        dirtyRef.current = false;
      }
    };
  }, []);

  /** Debounced persistence for typed answers (FR4). */
  const setAnswer = useCallback((key: string, value: AnswerValue) => {
    const base = latestRef.current;
    if (!base) return;
    const next: ProgressState = {
      ...base,
      answers: { ...base.answers, [key]: value },
    };
    latestRef.current = next;
    dirtyRef.current = true;
    setState(next);
    setSaveStatus("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (latestRef.current) writeState(latestRef.current);
      dirtyRef.current = false;
      setSaveStatus("saved");
    }, SAVE_DEBOUNCE_MS);
  }, []);

  /** Immediate persistence for structural changes (completion, resume pointer). */
  const commit = useCallback(
    (updater: (prev: ProgressState) => ProgressState) => {
      const base = latestRef.current;
      if (!base) return;
      const next = updater(base);
      if (next === base) return;
      latestRef.current = next;
      dirtyRef.current = false;
      setState(next);
      writeState(next);
    },
    [],
  );

  const markVisited = useCallback(
    (sectionId: string, stepId: string) => {
      commit((prev) =>
        prev.currentSection === sectionId && prev.currentStep === stepId
          ? prev
          : { ...prev, currentSection: sectionId, currentStep: stepId },
      );
    },
    [commit],
  );

  const completeStep = useCallback(
    (
      sectionId: string,
      stepId: string,
      pointer: { sectionId: string; stepId: string },
    ) => {
      const key = stepKey(sectionId, stepId);
      commit((prev) => ({
        ...prev,
        completed: prev.completed.includes(key)
          ? prev.completed
          : [...prev.completed, key],
        currentSection: pointer.sectionId,
        currentStep: pointer.stepId,
      }));
    },
    [commit],
  );

  return { state, saveStatus, setAnswer, markVisited, completeStep };
}

/** Percent complete over the whole program, ignoring stale keys after JSON edits. */
export function percentComplete(state: ProgressState): number {
  const valid = new Set(
    allSteps().map((e) => stepKey(e.section.id, e.step.id)),
  );
  const done = state.completed.filter((k) => valid.has(k)).length;
  return Math.round((done / valid.size) * 100);
}

export function completedInSection(
  state: ProgressState,
  sectionId: string,
): number {
  return state.completed.filter((k) => k.startsWith(`${sectionId}/`)).length;
}
