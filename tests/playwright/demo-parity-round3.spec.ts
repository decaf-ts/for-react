/**
 * @module tests/playwright/demo-parity-round3.spec
 * @description Regression proofs for the Round 3 parity review findings: the CRUD create
 * auto-select radio, the Scrum SPA re-entry state, the DemoModel 404, every menu entry
 * rendering a real route, the Calendar autofocus and the Gantt header/scale parity.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  boardCardIds,
  lastEvent,
  openScrum,
  stateCheckbox,
} from "./scrum-helpers";

const MENU_PATHS = [
  "features/scrum",
  "features/kanban",
  "features/math",
  "features/storyboard",
  "features/barcode-model",
  "features/gantt",
  "features/calendar",
  "features/charts",
  "features/code-editor",
  "features/cron-selector",
  "features/medication-schedule",
  "features/steps-form",
  "features/user-request",
  "features/feature-flags",
  "features/form-elements",
  "features/ascii",
  "builders/dashboard",
  "builders/model",
  "demos/categories",
  "demos/categoriesLazy",
  "demos/listOnly",
  "demos/fieldset",
  "demos/overrides",
  "demos/fieldsetCrud",
  "demos/noOperation",
  "demos/handlerForms",
  "layouts/grid",
  "layouts/flex",
  "handlers/classes",
  "handlers/property",
  "handlers/route",
  "handlers/children",
  "handlers/visibility",
];

async function headerCells(
  page: Page
): Promise<Array<Array<{ text: string; width: number }>>> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll(".gantt_scale_line")).map((line) =>
      Array.from(line.querySelectorAll(".gantt_scale_cell")).map((cell) => ({
        text: (cell.textContent ?? "").trim(),
        width: Math.round(cell.getBoundingClientRect().width),
      }))
    )
  );
}

test.describe("demo parity round 3", () => {
  test("every demo menu entry renders a route instead of the not-found page", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    for (const route of MENU_PATHS) {
      await page.goto(`/${route}`, { waitUntil: "networkidle" });
      await expect(page.locator("ion-content").first()).toBeVisible({
        timeout: 20_000,
      });
      await page.waitForTimeout(250);
      const text = await page.locator("body").innerText();
      expect([route, text.includes("We can’t seem to find the page")]).toEqual([
        route,
        false,
      ]);
      expect([route, text.trim().length > 20]).toEqual([route, true]);
    }
    expect(errors).toEqual([]);
  });

  test("Category create auto-selects the required radio and submits without errors", async ({
    page,
  }) => {
    await page.goto("/model/Category", { waitUntil: "networkidle" });
    await page.goto("/model/Category/create", { waitUntil: "networkidle" });
    await expect(
      page.locator('input[type="radio"][name="sets"][value="all"]')
    ).toBeChecked();
    await page.locator('input[name="name"]').fill("Round 3 parity");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page).toHaveURL(/\/model\/Category$/);
    await expect(page.locator("text=This field is required")).toHaveCount(0);
  });

  test("Scrum keeps the read-only checkbox, badge and board in sync after SPA re-entry", async ({
    page,
  }) => {
    await openScrum(page);
    const readOnly = stateCheckbox(page, "Read only");
    await readOnly.click();
    await expect(lastEvent(page)).toHaveText("readOnly: true");
    await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(0);

    await page.locator('a[href="/dashboard"]').click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.locator('a[href="/features/scrum"]').click();
    await expect(page).toHaveURL(/\/features\/scrum$/);
    await expect(page.locator(".dcf-scrum-backlog")).toBeVisible({
      timeout: 20_000,
    });
    await expect(stateCheckbox(page, "Read only")).toBeChecked();
    await expect(lastEvent(page)).toHaveText("readOnly: true");
    await expect(boardCardIds(page)).toHaveCount(4);
    await expect(page.locator(".dcf-kanban-card__handle")).toHaveCount(0);
  });

  test("DemoModel route returns the same 404 as the Angular demo", async ({
    page,
  }) => {
    await page.goto("/model/DemoModel/create", { waitUntil: "networkidle" });
    await expect(page.getByText("404 - Not Found")).toBeVisible({
      timeout: 20_000,
    });
  });

  test("Calendar autofocuses the Event color field", async ({ page }) => {
    await page.goto("/features/calendar", { waitUntil: "networkidle" });
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const active = document.activeElement as HTMLElement | null;
          return {
            id: active?.id ?? "",
            text: active?.textContent?.trim() ?? "",
          };
        })
      )
      .toEqual({ id: expect.stringMatching(/^eventColor-/), text: "Blue" });
  });

  test("Gantt header rows and column widths match the Angular scales", async ({
    page,
  }) => {
    await page.goto("/features/gantt", { waitUntil: "networkidle" });
    await expect(page.locator(".gantt_scale_line").first()).toBeVisible({
      timeout: 20_000,
    });
    await expect
      .poll(async () => (await headerCells(page)).map((line) => line.slice(0, 3)))
      .toEqual([
        [
          { text: "2026", width: 280 },
          { text: "2026", width: 280 },
          { text: "2026", width: 280 },
        ],
        [
          { text: "40th", width: 280 },
          { text: "41st", width: 280 },
          { text: "42nd", width: 280 },
        ],
      ]);

    const scales: Array<{
      scale: string;
      top: Array<{ text: string; width: number }>;
      bottom?: Array<{ text: string; width: number }>;
    }> = [
      {
        scale: "day",
        top: [{ text: "Sep 2026", width: 245 }],
        bottom: [
          { text: "28", width: 35 },
          { text: "29", width: 35 },
        ],
      },
      {
        scale: "month",
        top: [{ text: "2026 Q4", width: 840 }],
        bottom: [
          { text: "Oct", width: 280 },
          { text: "Nov", width: 280 },
        ],
      },
      {
        scale: "quarter",
        top: [{ text: "2026", width: 2000 }],
        bottom: [
          { text: "2026 Q1", width: 500 },
          { text: "2026 Q2", width: 500 },
        ],
      },
      {
        scale: "year",
        top: [{ text: "2026", width: 480 }],
      },
      {
        scale: "hour",
        top: [{ text: "Sep 28", width: 1920 }],
        bottom: [
          { text: "00:00", width: 80 },
          { text: "01:00", width: 80 },
        ],
      },
    ];
    for (const entry of scales) {
      await page.locator(`[data-gantt-view="${entry.scale}"] button`).click();
      await expect
        .poll(async () => {
          const lines = await headerCells(page);
          return {
            top: lines[0]?.slice(0, entry.top.length),
            bottom: entry.bottom
              ? lines[1]?.slice(0, entry.bottom.length)
              : undefined,
          };
        })
        .toEqual({ top: entry.top, bottom: entry.bottom });
    }
  });
});
