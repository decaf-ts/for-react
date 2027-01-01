/**
 * `/kanban` model route — board states driven by the host controls: the state
 * radio (read/error/loading), the search filter, the reset button, the status
 * badge and the narrow-viewport layout. Mirrors the for-angular kanban model
 * route tests.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  badge,
  cardIds,
  column,
  openKanban,
  resetBoard,
  searchbar,
  stateOption,
} from "./kanban-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openKanban(page);
});

test.afterEach(async ({ page }) => {
  await resetBoard(page).catch(() => undefined);
});

function countOf(page: Page, columnId: string) {
  return column(page, columnId).locator(
    ".dcf-kanban-column-count [aria-hidden='true']"
  );
}

test("default board renders four columns and seven cards", async ({ page }) => {
  await expect(page.locator(".dcf-kanban-column")).toHaveCount(4);
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(7);
  await expect(page.locator(".dcf-kanban-column-title")).toHaveText([
    "To do",
    "In progress",
    "Review",
    "Done",
  ]);
  await expect(cardIds(page, "todo")).toHaveCount(2);
  await expect(cardIds(page, "doing")).toHaveCount(2);
  await expect(cardIds(page, "review")).toHaveCount(2);
  await expect(cardIds(page, "done")).toHaveCount(1);
  await expect(badge(page)).toHaveText("Read-only Off");
  await expect(page.locator(".dcf-kanban")).toHaveAttribute(
    "aria-label",
    "Kanban board"
  );
});

test("host-controlled loading, error, retry, and read-only states", async ({
  page,
}) => {
  await stateOption(page, "loading").click();
  await expect(page.locator('input[value="loading"]')).toBeChecked();
  await expect(badge(page)).toHaveText("Loading");
  await expect(
    page.locator('[role="status"]').filter({ hasText: "Loading tasks" })
  ).toBeVisible();
  await expect(page.locator(".dcf-kanban-board")).toHaveCount(0);

  await resetBoard(page);
  await expect(badge(page)).toHaveText("Read-only Off");
  await expect(page.locator('input[value="loading"]')).not.toBeChecked();
  await expect(page.locator(".dcf-kanban-board")).toBeVisible();

  await stateOption(page, "error").click();
  await expect(page.locator('input[value="error"]')).toBeChecked();
  const alert = page.locator('[role="alert"]');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(/error/i);
  await expect(alert.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect(badge(page)).toHaveText("Error");

  await stateOption(page, "read").click();
  await expect(page.locator('input[value="read"]')).toBeChecked();
  await expect(badge(page)).toHaveText("Read-only On");
  await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(0);
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(7);
});

test("reset restores the search filter, the state radio and the items", async ({
  page,
}) => {
  const search = searchbar(page);
  await search.fill("brief");
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(1);
  await expect(cardIds(page, "todo")).toHaveCount(1);
  await stateOption(page, "read").click();
  await expect(badge(page)).toHaveText("Read-only On");

  await resetBoard(page);
  await expect(badge(page)).toHaveText("Read-only Off");
  await expect(search).toHaveValue("");
  await expect(page.locator('input[type="radio"]:checked')).toHaveCount(0);
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(7);
  await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(7);
});

test("search filters cards by title and clears back to the full board", async ({
  page,
}) => {
  const search = searchbar(page);
  await search.fill("Documentation");
  await expect(page.locator(".dcf-kanban-column")).toHaveCount(4);
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(1);
  await expect(page.locator('[data-kanban-task-id="6"]')).toBeVisible();
  await expect(countOf(page, "todo")).toHaveText("0");
  await expect(countOf(page, "review")).toHaveText("1");

  await search.fill("");
  await expect(page.locator("[data-kanban-task-id]")).toHaveCount(7);
});

test("narrow viewport stacks the four columns without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 800 });
  await expect(page.locator(".dcf-kanban-column")).toHaveCount(4);
  const layout = await page.locator(".dcf-kanban-board").evaluate((element) => {
    const columns = Array.from(
      element.querySelectorAll(".dcf-kanban-column")
    ).map((item) => item.getBoundingClientRect().top);
    return {
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      tops: columns,
    };
  });
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth + 1);
  expect(layout.tops).toEqual([...layout.tops].sort((a, b) => a - b));
  expect(new Set(layout.tops).size).toBe(4);
  await expect(page.locator('[data-kanban-task-id="1"]')).toBeVisible();
});
