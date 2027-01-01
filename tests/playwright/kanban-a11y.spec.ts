/**
 * `/kanban` model route — accessibility semantics and real pointer drag.
 *
 * Covers the region/list/listitem contract, the keyboard-help reference, the
 * polite live region, the `:focus-visible` ring and a pointer drag into the
 * full WIP column.
 */
import { expect, test } from "@playwright/test";
import {
  cardIds,
  column,
  dragHandleTo,
  dropzone,
  live,
  openKanban,
  resetBoard,
  stateOption,
  tabToFirstCard,
} from "./kanban-helpers";

const KEYBOARD_HELP =
  "Tab to a task. Enter selects; press Enter again to edit. Space starts a move; arrows move; Enter drops; Escape cancels.";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openKanban(page);
});

test.afterEach(async ({ page }) => {
  await resetBoard(page).catch(() => undefined);
});

test("exposes a named board region and labelled column lists", async ({
  page,
}) => {
  const board = page.getByRole("region", { name: "Kanban board" });
  await expect(board).toBeVisible();

  const expected: Array<[string, string]> = [
    ["todo", "To do"],
    ["doing", "In progress"],
    ["review", "Review"],
    ["done", "Done"],
  ];
  for (const [columnId, title] of expected) {
    const section = column(page, columnId);
    await expect(section).toHaveAttribute("role", "group");
    const heading = section.locator(".dcf-kanban-column-title");
    await expect(heading).toHaveText(title);
    const headingId = await heading.getAttribute("id");
    const list = section.locator(".dcf-kanban-column-dropzone");
    await expect(list).toHaveAttribute("role", "list");
    await expect(list).toHaveAttribute("aria-labelledby", headingId as string);
    await expect(page.getByRole("list", { name: title })).toBeVisible();
  }
});

test("labels every card group inside a listitem with title, column and position", async ({
  page,
}) => {
  await expect(
    page.getByRole("group", {
      name: "Write project brief, To do, position 1 of 2",
    })
  ).toBeVisible();
  await expect(
    page.getByRole("group", {
      name: "Add keyboard support, In progress, position 2 of 2",
    })
  ).toBeVisible();
  await expect(
    page.getByRole("group", {
      name: "Publish release, Done, position 1 of 1",
    })
  ).toBeVisible();
  await expect(
    page.locator(
      '[data-column-id="todo"] li[role="listitem"] [data-kanban-task-id="1"]'
    )
  ).toHaveCount(1);
});

test("references the keyboard help through aria-describedby", async ({
  page,
}) => {
  const first = page.locator('[data-kanban-task-id="1"]');
  const describedBy = await first.getAttribute("aria-describedby");
  expect(describedBy).toBeTruthy();

  const help = page.locator(`#${describedBy}`);
  await expect(help).toHaveText(KEYBOARD_HELP);
});

test("exposes the polite live region", async ({ page }) => {
  const region = live(page);
  await expect(region).toHaveAttribute("aria-live", "polite");
  await expect(region).toHaveAttribute("aria-atomic", "true");
  await expect(region).toHaveClass(/sr-only/);
});

test("shows a visible focus ring after keyboard navigation", async ({
  page,
}) => {
  await tabToFirstCard(page);

  const styles = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const computed = getComputedStyle(element);
    return {
      id: element.dataset["kanbanTaskId"],
      focusVisible: element.matches(":focus-visible"),
      outlineStyle: computed.outlineStyle,
      outlineWidth: computed.outlineWidth,
    };
  });

  expect(styles.id).toBeTruthy();
  expect(styles.focusVisible).toBe(true);
  expect(styles.outlineStyle).not.toBe("none");
  expect(styles.outlineWidth).not.toBe("0px");
});

test("pointer drag announces the committed move without mutating host items", async ({
  page,
}) => {
  await dragHandleTo(page, "1", dropzone(page, "done"), {
    targetY: "middle",
  });

  await expect(live(page)).toContainText("moved to Done");
  // The model route does not commit moves into its items (reference behaviour).
  await expect(cardIds(page, "todo")).toHaveCount(2);
  await expect(cardIds(page, "done")).toHaveCount(1);
  await expect(
    page.locator('[data-column-id="todo"] [data-kanban-task-id="1"]')
  ).toBeVisible();
});

test("read-only hides drag handles while keeping cards focusable", async ({
  page,
}) => {
  await stateOption(page, "read").click();

  await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(0);
  await expect(page.locator(".dcf-kanban-card--readonly").first()).toBeVisible();
  await expect(page.locator('[data-kanban-task-id="1"]')).toHaveAttribute(
    "tabindex",
    "0"
  );
});
