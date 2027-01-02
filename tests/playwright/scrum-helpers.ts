/**
 * Shared helpers for the `/scrum` browser verification.
 * The route renders the Angular-style model page (`demo/models/ScrumPageModel.ts`): framed
 * sections, the outline reset button, searchbar, state checkboxes, last-event badge, sprint
 * selector, backlog and sprint board. The for-react demo has no login gate; Playwright's
 * `webServer` serves Vite.
 */
import { expect, type Locator, type Page } from "@playwright/test";

export const SCRUM_ROUTE = "/features/scrum";

export async function openScrum(page: Page): Promise<void> {
  await page.goto(SCRUM_ROUTE);
  await expect(backlog(page)).toBeVisible({ timeout: 30_000 });
  await expect(sprintSelector(page)).toBeVisible();
  await expect(backlogCardIds(page)).toHaveCount(4);
  await expect(boardCardIds(page)).toHaveCount(4);
}

export function lastEvent(page: Page): Locator {
  return page
    .locator(
      'section[data-testid="section"] > section > div.dcf-grid > div:last-child span.rounded-full'
    )
    .first();
}

export function searchbar(page: Page): Locator {
  return page.locator(".dcf-page .dcf-searchbar-shell input");
}

export function stateCheckbox(
  page: Page,
  name: "Read only" | "Loading" | "Error"
): Locator {
  return page.getByRole("checkbox", { name });
}

export function sprintSelectorRoot(page: Page): Locator {
  return page.locator(".dcf-sprint-selector");
}

export function sprintSelector(page: Page): Locator {
  return sprintSelectorRoot(page).locator('[role="combobox"]');
}

export function backlog(page: Page): Locator {
  return page.locator(".dcf-scrum-backlog");
}

export function sprintBoard(page: Page): Locator {
  return page.locator(".dcf-scrum-sprint-board");
}

export function sprintBoardRoot(page: Page): Locator {
  return sprintBoard(page);
}

export function backlogCardIds(page: Page): Locator {
  return backlog(page).locator("[data-scrum-backlog-task-id]");
}

export function boardCardIds(page: Page): Locator {
  return sprintBoard(page).locator("[data-kanban-task-id]");
}

export async function backlogCardSequence(page: Page): Promise<string[]> {
  return backlogCardIds(page).evaluateAll((nodes) =>
    nodes.map(
      (node) => (node as HTMLElement).dataset["scrumBacklogTaskId"] ?? ""
    )
  );
}

export async function boardCardSequence(page: Page): Promise<string[]> {
  return boardCardIds(page).evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLElement).dataset["kanbanTaskId"] ?? "")
  );
}

export function assignSelect(page: Page, taskId: string): Locator {
  return page
    .locator(`[data-scrum-backlog-task-id="${taskId}"]`)
    .locator('[role="combobox"]');
}

export async function chooseOption(
  page: Page,
  control: Locator,
  optionName: string | RegExp
): Promise<void> {
  await control.click();
  await page.getByRole("option", { name: optionName }).click();
}

export async function clearSprintSelector(page: Page): Promise<void> {
  await sprintSelectorRoot(page)
    .getByRole("button", { name: "Clear field" })
    .click();
}

export function boardColumn(page: Page, columnId: string): Locator {
  return sprintBoard(page).locator(`[data-column-id="${columnId}"]`);
}

export function boardColumnCardIds(
  page: Page,
  columnId: string
): Locator {
  return boardColumn(page, columnId).locator("[data-kanban-task-id]");
}

export async function resetScrum(page: Page): Promise<void> {
  await page.locator('button[aria-label="Reset"]').click();
  await expect(backlogCardIds(page)).toHaveCount(4);
  await expect(boardCardIds(page)).toHaveCount(4);
}

export async function focusBacklogCard(
  page: Page,
  cardId: string
): Promise<void> {
  const card = backlog(page).locator(`[data-kanban-task-id="${cardId}"]`);
  await card.focus();
  await expect(card).toBeFocused();
}

export async function focusBoardCard(
  page: Page,
  cardId: string
): Promise<void> {
  const card = sprintBoard(page).locator(
    `[data-kanban-task-id="${cardId}"]`
  );
  await card.focus();
  await expect(card).toBeFocused();
}

/**
 * Presses a keyboard key against a freshly resolved card. Cards can be
 * re-rendered (and occasionally replaced) between preview and commit, so the
 * locator is re-evaluated for every step.
 */
export async function pressBacklogCard(
  page: Page,
  cardId: string,
  key: string
): Promise<void> {
  await backlog(page)
    .locator(`[data-kanban-task-id="${cardId}"]`)
    .press(key);
}

export async function pressBoardCard(
  page: Page,
  cardId: string,
  key: string
): Promise<void> {
  await sprintBoard(page)
    .locator(`[data-kanban-task-id="${cardId}"]`)
    .press(key);
}
