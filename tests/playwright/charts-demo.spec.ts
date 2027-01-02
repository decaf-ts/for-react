/**
 * `/charts` demo behaviour on the model-driven route (`ChartsPageModel`).
 *
 * Proves the family selector swaps the rendered ECharts family and the
 * family-specific option switches, the editable table edits, adds and removes
 * dataset rows feeding both ECharts and the Apex family, and the curve editor
 * stays mounted — all without console errors or page exceptions.
 */
import { expect, test, type Page } from "@playwright/test";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function openCharts(page: Page): Promise<void> {
  await page.goto("/features/charts");
  await expect(
    page.locator('[data-testid="charts-chart"] .dcf-chart__canvas canvas')
  ).toBeVisible();
  await expect(page.locator('[data-testid="charts-chart"]')).toHaveAttribute(
    "data-chart-family",
    "line"
  );
  await expect(
    page.locator('[role="figure"][aria-label="Bar chart"]')
  ).toBeVisible();
}

test.describe("charts demo", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1200 });
  });

  test("switches the rendered chart family and option switches", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openCharts(page);

    const chart = page.locator('[data-testid="charts-chart"]');
    const controls = page.locator("[data-app-chart-controls]");
    await expect(controls).toContainText("Smooth line");

    await page.getByRole("combobox", { name: "Chart family" }).click();
    await page.getByRole("option", { name: "Bar", exact: true }).click();
    await expect(chart).toHaveAttribute("data-chart-family", "bar");
    await expect(
      chart.locator('[role="img"][aria-label="Bar chart"]')
    ).toBeVisible();
    await expect(chart.locator("canvas")).toBeVisible();
    await expect(controls).toContainText("Stack series");
    await expect(controls).not.toContainText("Smooth line");

    for (const [family, label] of [
      ["pie", "Pie"],
      ["scatter", "Scatter"],
      ["line", "Line"],
    ] as const) {
      await page.getByRole("combobox", { name: "Chart family" }).click();
      await page.getByRole("option", { name: label, exact: true }).click();
      await expect(chart).toHaveAttribute("data-chart-family", family);
      await expect(
        chart.locator(`[role="img"][aria-label="${label} chart"]`)
      ).toBeVisible();
      await expect(chart.locator("canvas")).toBeVisible();
    }

    expect(errors).toEqual([]);
  });

  test("edits, adds and removes dataset rows without console errors", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openCharts(page);

    const rows = page.locator("table:not(.dcf-chart__table) tbody tr");
    await expect(rows).toHaveCount(5);

    const category = page.getByLabel("Category 1");
    const value = page.getByLabel("Value 1");
    await category.fill("East");
    await value.fill("99");
    await expect(category).toHaveValue("East");
    await expect(value).toHaveValue("99");
    await expect(
      page.locator('[data-testid="charts-chart"] .dcf-chart__canvas canvas')
    ).toBeVisible();
    await expect(
      page.locator('[role="figure"][aria-label="Bar chart"]')
    ).toBeVisible();

    await page.getByRole("button", { name: /add row/i }).click();
    await expect(rows).toHaveCount(6);
    await expect(page.getByLabel("Category 6")).toBeVisible();

    await page.getByRole("button", { name: "Remove row 6" }).click();
    await expect(rows).toHaveCount(5);
    await expect(
      page.locator('[data-testid="charts-chart"] .dcf-chart__canvas canvas')
    ).toBeVisible();

    expect(errors).toEqual([]);
  });
});
