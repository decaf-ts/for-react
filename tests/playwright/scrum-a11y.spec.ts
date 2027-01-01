/**
 * SAA-2042 — `/scrum` accessibility contract: landmark names, select labels,
 * card roles and live-region wiring.
 */
import { expect, test } from "@playwright/test";
import {
  assignSelect,
  backlog,
  focusBacklogCard,
  lastEvent,
  openScrum,
  pressBacklogCard,
  resetScrum,
  sprintBoard,
  sprintSelector,
  sprintSelectorRoot,
  stateCheckbox,
} from "./scrum-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openScrum(page);
});

test.afterEach(async ({ page }) => {
  await resetScrum(page).catch(() => undefined);
});

test("names both boards and labels the sprint and assignment selects", async ({
  page,
}) => {
  await expect(
    page.getByRole("region", { name: "Backlog tasks" })
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Sprint board tasks" })
  ).toBeVisible();

  const selector = sprintSelector(page);
  await expect(selector).toHaveAccessibleName("Sprint");
  await expect(
    page.locator('label[for="' + (await selector.getAttribute("id")) + '"]')
  ).toHaveText("Sprint");
  await expect(sprintSelectorRoot(page)).not.toHaveAttribute(
    "aria-busy",
    "true"
  );

  const assignment = assignSelect(page, "task-1");
  await expect(assignment).toHaveAccessibleName(
    "Assign to sprint: Refine backlog ordering rules"
  );
  await expect(
    page.locator('label[for="' + (await assignment.getAttribute("id")) + '"]')
  ).toContainText("Assign to sprint");
});

test("renders cards as labelled groups inside listitems with the keyboard help wired", async ({
  page,
}) => {
  const card = backlog(page).locator('[data-kanban-task-id="task-1"]');
  await expect(
    backlog(page).locator(
      '[data-column-id="backlog"] li[role="listitem"] [data-kanban-task-id="task-1"]'
    )
  ).toHaveCount(1);
  await expect(card).toHaveAttribute("role", "group");
  await expect(card).toHaveAttribute(
    "aria-label",
    "Refine backlog ordering rules, Backlog, position 1 of 4"
  );
  await expect(card).not.toHaveAttribute("aria-grabbed");
  await expect(card).toHaveAttribute("tabindex", "0");

  const helpId = await card.getAttribute("aria-describedby");
  expect(helpId).toBeTruthy();
  await expect(page.locator(`#${helpId}`)).toContainText(
    "Space starts a move"
  );

  const boardCard = sprintBoard(page).locator(
    '[data-kanban-task-id="task-5"]'
  );
  await expect(boardCard).toHaveAttribute("role", "group");
  await expect(boardCard).not.toHaveAttribute("aria-grabbed");
});

test("announces keyboard pickup through each board live region", async ({
  page,
}) => {
  const live = backlog(page).locator(".dcf-kanban__live");
  const boardLive = sprintBoard(page).locator(".dcf-kanban__live");
  await expect(live).toHaveAttribute("aria-live", "polite");
  await expect(live).toHaveAttribute("aria-atomic", "true");
  await expect(live).toHaveClass(/sr-only/);
  await expect(boardLive).toHaveAttribute("aria-live", "polite");

  await focusBacklogCard(page, "task-1");
  await pressBacklogCard(page, "task-1", "Space");

  await expect(live).toContainText(
    "Refine backlog ordering rules picked up in Backlog"
  );
  await expect(
    backlog(page).locator('[data-kanban-task-id="task-1"]')
  ).toHaveClass(/dcf-kanban-card--grabbed/);
});

test("exports the loading status through role=status and aria-describedby", async ({
  page,
}) => {
  await stateCheckbox(page, "Loading").click();

  const selector = sprintSelector(page);
  await expect(sprintSelectorRoot(page)).toHaveAttribute("aria-busy", "true");
  await expect(selector).toHaveAttribute("aria-disabled", "true");

  const status = page.locator(".dcf-sprint-selector__status");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveText("Loading sprints...");
  await expect(selector).toHaveAttribute(
    "aria-describedby",
    (await status.getAttribute("id")) as string
  );

  await expect(
    page.getByRole("region", { name: "Backlog tasks" })
  ).toHaveAttribute("aria-busy", "true");
  await expect(
    page.getByRole("region", { name: "Sprint board tasks" })
  ).toHaveAttribute("aria-busy", "true");
});

test("read-only hides drag handles while keeping cards focusable", async ({
  page,
}) => {
  await stateCheckbox(page, "Read only").click();

  await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(0);
  await expect(
    page.locator(".dcf-kanban-card--readonly").first()
  ).toBeVisible();
  await expect(
    backlog(page).locator('[data-kanban-task-id="task-1"]')
  ).toHaveAttribute("tabindex", "0");

  await focusBacklogCard(page, "task-1");
  await pressBacklogCard(page, "task-1", "Space");
  await expect(lastEvent(page)).toContainText(
    "backlogReorderRejected: task-1 readonly"
  );
});
