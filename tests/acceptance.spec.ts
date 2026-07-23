import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// Read the seeded program so assertions compare rendered UI against the JSON
// source of truth (FR8: content-driven engine).
const program = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "program.json"), "utf-8"),
);
const S1 = program.sections[0];
const GOAL = "Bring my morning average below 130/80";

async function setGoalViaPlanStep(page: Page) {
  await page.goto(`/program/${S1.id}/plan`);
  await page.getByTestId("field-goal_text").fill(GOAL);
  await page
    .getByTestId("field-goal_quarterly")
    .fill("60 logged morning readings and a steady walking habit");
  await page
    .getByTestId("field-goal_monthly")
    .fill("Measure every morning for 30 days straight");
  await expect(page.getByTestId("save-indicator")).toContainText("Saved");
}

test("AC1 (FR3): Continue is blocked until required fields are filled, naming the missing ones", async ({
  page,
}) => {
  await page.goto(`/program/${S1.id}/reflect`);
  await page.getByTestId("continue-btn").click();

  // Still on the Reflect step, with both missing fields named.
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/reflect`));
  const missing = page.getByTestId("missing-list");
  await expect(missing).toBeVisible();
  await expect(missing).toContainText(
    "What did you notice or feel the last time you had your blood pressure measured?",
  );
  await expect(missing).toContainText(
    "Why is getting your blood pressure under control important to you right now?",
  );

  // Fill one field: it disappears from the missing list, but Continue stays blocked.
  await page
    .getByTestId("field-s1_reading_feelings")
    .fill("I felt a bit anxious watching the numbers climb.");
  await expect(missing).not.toContainText("What did you notice or feel");
  await page.getByTestId("continue-btn").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/reflect`));

  // Fill the second field: Continue now advances to the Choose step.
  await page
    .getByTestId("field-s1_why_now")
    .fill("I want energy for my family and fewer scares at checkups.");
  await page.getByTestId("continue-btn").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/choose`));
});

test("AC2 (FR4, FR7): answers auto-save as typed and the participant resumes on the same step with text intact", async ({
  page,
}) => {
  await page.goto(`/program/${S1.id}/reflect`);
  const answer = "My reading was 142/90 and I had no idea what that meant.";
  await page.getByTestId("field-s1_reading_feelings").fill(answer);

  // Visible save confirmation (FR4).
  await expect(page.getByTestId("save-indicator")).toContainText("Saved");

  // Refresh: same step, text preserved (FR4 + FR7).
  await page.reload();
  await expect(page.getByTestId("field-s1_reading_feelings")).toHaveValue(
    answer,
  );

  // Leave to the dashboard and resume: lands back on Reflect with the answer intact.
  await page.goto("/");
  await expect(page.getByTestId("next-step")).toContainText("Reflect");
  await page.getByTestId("resume-link").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/reflect`));
  await expect(page.getByTestId("field-s1_reading_feelings")).toHaveValue(
    answer,
  );
});

test("AC3 (FR6): with no API key the coach shows the BYOK hint and still returns goal-aware seeded coaching text, never an error", async ({
  page,
}) => {
  await setGoalViaPlanStep(page);
  await page.goto("/");

  // BYOK gate: no key saved, so the inline hint is visible.
  await expect(page.getByTestId("coach-hint")).toContainText(
    "paste your API key in Settings",
  );

  // Asking still works: seeded coaching copy that references the saved goal.
  await page.getByTestId("coach-ask-btn").click();
  const reply = page.getByTestId("coach-reply");
  await expect(reply).toBeVisible();
  await expect(reply).toContainText(GOAL);
});

test("BYOK happy path (FR6): with a key configured the coach is enabled and replies referencing the saved goal (mock provider)", async ({
  page,
}) => {
  // Sentinel mock provider: tests never require a real API key.
  await page.addInitScript(() => {
    localStorage.setItem(
      "byok",
      JSON.stringify({ provider: "mock", apiKey: "test", model: "mock" }),
    );
  });
  await setGoalViaPlanStep(page);
  await page.goto("/");

  // Gate is open: the hint is gone.
  await expect(page.getByTestId("coach-hint")).toHaveCount(0);

  await page.getByTestId("coach-ask-btn").click();
  const reply = page.getByTestId("coach-reply");
  await expect(reply).toContainText("mock coaching mode");
  await expect(reply).toContainText(GOAL);
});

test("BYOK settings: provider/model/key persist to localStorage.byok as one JSON blob and can be cleared", async ({
  page,
}) => {
  await page.goto("/settings");

  // Key label follows the selected provider; model options follow too.
  await expect(page.getByTestId("apikey-label")).toHaveText(
    "Anthropic API key",
  );
  await page.getByTestId("provider-select").selectOption("openai");
  await expect(page.getByTestId("apikey-label")).toHaveText("OpenAI API key");
  await expect(page.getByTestId("model-select")).toHaveValue("gpt-4o-mini");

  await page.getByTestId("apikey-input").fill("sk-demo-not-a-real-key");
  await page.getByTestId("byok-save-btn").click();
  await expect(page.getByTestId("settings-saved")).toBeVisible();

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("byok") || "null"),
  );
  expect(stored).toEqual({
    provider: "openai",
    apiKey: "sk-demo-not-a-real-key",
    model: "gpt-4o-mini",
  });

  await page.getByTestId("byok-clear-btn").click();
  const cleared = await page.evaluate(() => localStorage.getItem("byok"));
  expect(cleared).toBeNull();
});

test("AC4 (FR1, FR2): dashboard percent-complete increases after finishing a section through its Review step", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("percent-complete")).toHaveText("0%");

  // Start the journey from the dashboard (7-step format, in order).
  await page.getByTestId("resume-link").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/learn`));
  await page.getByTestId("continue-btn").click();

  // Reflect
  await page
    .getByTestId("field-s1_reading_feelings")
    .fill("Surprised how high it was after a stressful week.");
  await page
    .getByTestId("field-s1_why_now")
    .fill("I want the next checkup to go differently.");
  await page.getByTestId("continue-btn").click();

  // Choose
  await page
    .getByRole("radio", { name: "A 20-minute walk after one meal each day" })
    .check();
  await page.getByTestId("continue-btn").click();

  // Plan (goal + milestones, FR5)
  await page.getByTestId("field-goal_text").fill(GOAL);
  await page
    .getByTestId("field-goal_quarterly")
    .fill("60 logged morning readings and a steady walking habit");
  await page
    .getByTestId("field-goal_monthly")
    .fill("Measure every morning for 30 days straight");
  await page.getByTestId("continue-btn").click();

  // Act
  await page
    .getByRole("checkbox", {
      name: "I took (or scheduled) my first morning measurement",
    })
    .check();
  await page
    .getByTestId("field-s1_act_where")
    .fill("Kitchen table, right after I wake up.");
  await page.getByTestId("continue-btn").click();

  // Review
  await page
    .getByTestId("field-s1_review_learned")
    .fill("Trends matter more than any single reading.");
  await page.getByTestId("continue-btn").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/continue`));

  // Continue step closes the section and returns to the dashboard.
  await page.getByTestId("continue-btn").click();
  await expect(page).toHaveURL("/");

  // 7 of 21 steps done -> 33%, and the pointer moved to Section 2.
  await expect(page.getByTestId("percent-complete")).toHaveText("33%");
  await expect(page.getByTestId("next-step")).toContainText(
    program.sections[1].title,
  );
});

test("AC5 (FR8): dashboard and section player render titles and copy straight from data/program.json", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("site-header")).toContainText(program.title);
  await expect(page.getByTestId("program-tagline")).toHaveText(program.tagline);
  for (const section of program.sections) {
    await expect(page.getByTestId("journey-map")).toContainText(section.title);
  }

  const learn = S1.steps.find((s: { type: string }) => s.type === "learn");
  await page.goto(`/program/${S1.id}/learn`);
  await expect(page.getByTestId("section-title")).toContainText(S1.title);
  await expect(page.getByTestId("step-title")).toContainText(learn.title);
  await expect(page.getByTestId("step-body")).toContainText(learn.body[0]);
});

test("Edge (FR3): a Choose step blocks Continue until an option is selected", async ({
  page,
}) => {
  await page.goto(`/program/${S1.id}/choose`);
  await page.getByTestId("continue-btn").click();
  await expect(page.getByTestId("missing-list")).toContainText(
    "Choose the single habit you want to lead with this quarter",
  );
  await page
    .getByRole("radio", { name: "A consistent wind-down and bedtime routine" })
    .check();
  await page.getByTestId("continue-btn").click();
  await expect(page).toHaveURL(new RegExp(`/program/${S1.id}/plan`));
});
