/**
 * `/kanban` model route — keyboard-only flow: Tab to a card, Space grab, arrows
 * preview, Enter drop, Escape cancel and the live-region announcements. The
 * model route does not commit moves into its items (reference behaviour).
 */
import { expect, test, type Page } from "@playwright/test";
import {
  column,
  focusCard,
  live,
  openKanban,
  resetBoard,
  tabToFirstCard,
} from "./kanban-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openKanban(page);
});

test.afterEach(async ({ page }) => {
  await resetBoard(page).catch(() => undefined);
});

async function activeTaskId(page: Page): Promise<string | null> {
  return page.evaluate(
    () =>
      (document.activeElement as HTMLElement | null)?.dataset["kanbanTaskId"] ??
      null
  );
}

test("Tab reaches a card; Space, arrows and Enter reorder it in place", async ({
  page,
}) => {
  await tabToFirstCard(page);
  await expect(page.locator('[data-kanban-task-id="1"]')).toBeFocused();

  await page.keyboard.press("Space");
  await expect(live(page)).toContainText("picked up in To do");
  await expect(page.locator('[data-kanban-task-id="1"]')).toHaveClass(
    /dcf-kanban-card--grabbed/
  );

  await page.keyboard.press("ArrowDown");
  await expect(live(page)).toContainText("position 2");

  await page.keyboard.press("Enter");
  await expect(live(page)).toContainText("moved to To do, position 2");
  await expect.poll(() => activeTaskId(page)).toBe("1");
  await expect(page.locator('[data-kanban-task-id="1"]')).not.toHaveClass(
    /dcf-kanban-card--grabbed/
  );
});

test("Space, ArrowRight into the full column is rejected with a spoken reason", async ({
  page,
}) => {
  await focusCard(page, "1");
  await page.keyboard.press("Space");
  await expect(live(page)).toContainText("picked up in To do");

  await page.keyboard.press("ArrowRight");
  await expect(live(page)).toContainText("has reached its limit of 2");

  await page.keyboard.press("Escape");
  await expect(live(page)).toContainText("Move cancelled");
  await expect(page.locator('[data-kanban-task-id="1"]')).not.toHaveClass(
    /dcf-kanban-card--grabbed/
  );
  await expect(column(page, "todo").locator('[data-kanban-task-id="1"]')).toHaveCount(1);
});

test("Escape cancels a preview without moving the card", async ({ page }) => {
  await focusCard(page, "1");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");

  await expect(live(page)).toContainText("Move cancelled");
  await expect(page.locator('[data-kanban-task-id="1"]')).not.toHaveClass(
    /dcf-kanban-card--grabbed/
  );
  await expect(
    column(page, "todo").locator('[data-kanban-task-id="1"]')
  ).toHaveCount(1);
});
