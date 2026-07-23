import programJson from "@/data/program.json";

export type FieldType = "text" | "textarea" | "choice" | "checkbox";
export type StepType =
  | "learn"
  | "reflect"
  | "choose"
  | "plan"
  | "act"
  | "review"
  | "continue";
export type FieldRole = "goal" | "quarterly" | "monthly";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  role?: FieldRole;
}

export interface StepDef {
  id: string;
  type: StepType;
  title: string;
  intro?: string;
  body?: string[];
  fields: FieldDef[];
}

export interface SectionDef {
  id: string;
  title: string;
  goalStatement: string;
  weeklyAction: string;
  steps: StepDef[];
}

export interface ProgramDef {
  id: string;
  title: string;
  tagline: string;
  sections: SectionDef[];
}

export const program = programJson as unknown as ProgramDef;

export type AnswerValue = string | boolean;
export type Answers = Record<string, AnswerValue>;

export interface Goal {
  text?: string;
  quarterly?: string;
  monthly?: string;
}

export function stepKey(sectionId: string, stepId: string): string {
  return `${sectionId}/${stepId}`;
}

/** Every step of the program, flattened in journey order. */
export function allSteps(): { section: SectionDef; step: StepDef }[] {
  return program.sections.flatMap((section) =>
    section.steps.map((step) => ({ section, step })),
  );
}

export function findSection(sectionId: string): SectionDef | undefined {
  return program.sections.find((s) => s.id === sectionId);
}

export function findStep(
  sectionId: string,
  stepId: string,
): { section: SectionDef; step: StepDef } | undefined {
  const section = findSection(sectionId);
  const step = section?.steps.find((s) => s.id === stepId);
  return section && step ? { section, step } : undefined;
}

/** The step that follows the given one, or null when the program is finished. */
export function findNextStep(
  sectionId: string,
  stepId: string,
): { section: SectionDef; step: StepDef } | null {
  const flat = allSteps();
  const idx = flat.findIndex(
    (e) => e.section.id === sectionId && e.step.id === stepId,
  );
  if (idx === -1 || idx + 1 >= flat.length) return null;
  return flat[idx + 1];
}

/** The participant's goal, derived from answers to fields carrying a role. */
export function extractGoal(answers: Answers): Goal {
  const goal: Goal = {};
  for (const { step } of allSteps()) {
    for (const field of step.fields) {
      if (!field.role) continue;
      const value = answers[field.key];
      if (typeof value !== "string" || !value.trim()) continue;
      if (field.role === "goal") goal.text = value.trim();
      if (field.role === "quarterly") goal.quarterly = value.trim();
      if (field.role === "monthly") goal.monthly = value.trim();
    }
  }
  return goal;
}

export function isAnswered(value: AnswerValue | undefined): boolean {
  if (typeof value === "boolean") return value;
  return typeof value === "string" && value.trim().length > 0;
}

export function missingFields(step: StepDef, answers: Answers): FieldDef[] {
  return step.fields.filter((f) => f.required && !isAnswered(answers[f.key]));
}
