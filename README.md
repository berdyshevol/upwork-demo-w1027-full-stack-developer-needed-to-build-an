# Blood Pressure Mastery — Guided Section Demo

A working slice of a 12-month guided health journey: a content-driven section
engine with required-field gating, debounced autosave, resume, a progress
dashboard and a BYOK AI Coach. Built with Next.js (App Router), TypeScript,
Tailwind and the Vercel AI SDK.

## What it demonstrates

- **7-step section engine** — every section runs the fixed
  Learn → Reflect → Choose → Plan → Act → Review → Continue format, rendered
  entirely from `data/program.json`. Rename the program to "Sleep Mastery" or
  add a section and the UI follows with zero code changes.
- **Required-field gating** — Continue is blocked until the step's required
  fields are complete, and the participant is told exactly which items are
  missing.
- **Autosave + resume** — every answer auto-saves as you type (debounced, with
  a visible "Saved ✓" confirmation). Close the tab mid-step and the dashboard
  resumes you at the exact step with your text intact.
- **Goal + milestones** — one personal health goal broken into a quarterly and
  a monthly milestone, surfaced on the dashboard.
- **Progress dashboard** — current section, percent complete, current goal,
  this week's action, next required step, journey map.
- **AI Coach (BYOK)** — a server route (`/api/coach`) calls the participant's
  own provider (Anthropic / OpenAI / Google via the Vercel AI SDK) using a key
  they paste in Settings. The key lives only in their browser's localStorage
  and travels only inside their own requests. Without a key the coach returns
  seeded, goal-aware coaching copy — it never errors and nothing else in the
  app needs a key.

The coach is deliberately non-medical: it coaches on habits, consistency and
reflection, and points participants to their own clinician for anything
clinical.

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Tests

Behavioral Playwright tests cover every acceptance criterion (gating, autosave,
resume, BYOK gate + mock-provider happy path, percent-complete, content-driven
rendering):

```bash
pnpm exec playwright install chromium   # once
pnpm test
```

Tests never call a real LLM — a `mock` provider sentinel in `localStorage.byok`
returns deterministic coaching output.

## Structure

- `data/program.json` — the entire program content (sections, steps, fields,
  required keys). The single source the UI renders from.
- `app/page.tsx` — participant dashboard.
- `app/program/[sectionId]/[step]/page.tsx` — the 7-step section player.
- `app/settings/page.tsx` — BYOK provider / key / model settings.
- `app/api/coach/route.ts` — AI Coach endpoint with seeded fallback.
- `lib/` — program engine, progress state (localStorage), BYOK, LLM adapters.
