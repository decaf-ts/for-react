/**
 * `/charts` curve editor behaviour on the model-driven route (`ChartsPageModel`).
 *
 * Proves the curve editor renders a labelled ECharts host and canvas with its
 * controls row, and that typing a formula in the controls samples it into 21
 * control points reflected by the point-count badge.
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

test.describe("charts curve editor", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1200 });
    await page.goto("/features/charts");
  });

  test("renders the labelled chart host, controls and canvas", async ({ page }) => {
    const errors = trackErrors(page);

    const host = page.getByRole("img", { name: "Curve editor chart" });
    await expect(host).toBeVisible();
    await expect(host.locator("canvas")).toBeVisible();
    const controls = page.locator("[data-app-chart-curve-controls]");
    await expect(controls).toBeVisible();
    await expect(controls.locator(".dcf-charts-model-points-count")).toHaveText(
      "5 control points"
    );
    await expect(page.getByLabel("Formula")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Interpolation" })).toContainText(
      "Monotonic cubic"
    );

    expect(errors).toEqual([]);
  });

  test("switches the editor to 21 sampled points for a formula", async ({
    page,
  }) => {
    const errors = trackErrors(page);

    const formula = page.locator("#charts-model-formula");
    await formula.fill("x^2");
    await expect(
      page.locator("[data-app-chart-curve-controls] .dcf-charts-model-points-count")
    ).toHaveText("21 control points");
    await expect(page.getByRole("img", { name: "Curve editor chart" })).toBeVisible();
    await expect(page.locator("#charts-model-formula")).toHaveValue(/x\^2|\\cdot 2 x|\\ln/);

    expect(errors).toEqual([]);
  });
});
