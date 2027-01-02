/**
 * End-to-end tests for the dashboard-builder model route
 * (`/dashboard-builder`, `BuilderDashboardModel`).
 *
 * Ported from `for-angular/tests/playwright/dashboard-builder.spec.ts`. The
 * for-react demo has no login gate and does not talk to a backend, so the spec
 * navigates straight to `/dashboard-builder`. Covers the palette catalog,
 * click-to-add composition, save persistence to localStorage through
 * `BuilderDashboardHandler`, restore on route re-entry in view mode, per-tile
 * delete confirmation through the confirm modal, keyboard move and the view
 * surface with the floating edit button.
 */
import { expect, test } from "@playwright/test";

const STORAGE_KEY = "dashboard-builder:composition";

test.use({ viewport: { width: 1280, height: 1000 } });

test.describe("dashboard builder", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/builders/dashboard");
    await page.evaluate((key) => window.localStorage.removeItem(key), STORAGE_KEY);
    await page.reload();
    await expect(page.locator(".dcf-builder-dashboard-palette")).toBeVisible();
  });

  test("composes from the palette and persists it (create -> view)", async ({
    page,
  }) => {
    const paletteItems = page.locator(".dcf-builder-dashboard-palette-item");
    await expect(paletteItems).toHaveCount(2);
    await expect(paletteItems.nth(0)).toContainText("Card");
    await expect(paletteItems.nth(1)).toContainText("Empty state");

    await paletteItems.first().click();
    await expect(page.locator(".dcf-builder-dashboard-tile")).toHaveCount(1);
    await expect(
      page.locator(".dcf-builder-dashboard-palette-item", { hasText: "Card" })
    ).toBeDisabled();

    await page.getByRole("button", { name: /save dashboard/i }).click();

    await expect(page.locator(".dcf-builder-dashboard-palette")).toHaveCount(0);
    await expect(page.locator(".dcf-builder-dashboard-read")).toBeVisible();
    await expect(page.locator(".dcf-builder-dashboard-tile-delete")).toHaveCount(0);

    const stored = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      STORAGE_KEY
    );
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored || "{}");
    expect(parsed.placements).toHaveLength(1);
    expect(parsed.placements[0].tag).toBe("ngx-decaf-card");

    // Re-entering the route restores the saved composition in view mode.
    await page.reload();
    await expect(page.locator(".dcf-builder-dashboard-read")).toBeVisible();
    await expect(page.locator(".dcf-builder-dashboard-palette")).toHaveCount(0);
    await expect(page.locator(".dcf-builder-dashboard-edit-button")).toBeVisible();
    await expect(
      page.locator(".dcf-builder-dashboard-read .dcf-card")
    ).toHaveCount(1);
  });

  test("delete confirmation removes a placed component", async ({ page }) => {
    await page.locator(".dcf-builder-dashboard-palette-item").first().click();
    await expect(page.locator(".dcf-builder-dashboard-tile")).toHaveCount(1);

    await page.locator(".dcf-builder-dashboard-tile-delete").first().click();
    const body = page.locator(".dcf-modal-confirm-body");
    await expect(body).toContainText(
      "Are you sure you want to remove this component?"
    );
    await body.getByRole("button", { name: /confirm/i }).click();
    await expect(page.locator(".dcf-builder-dashboard-tile")).toHaveCount(0);
    await expect(
      page.locator(".dcf-builder-dashboard-palette-item").first()
    ).toBeEnabled();
  });

  test("view mode renders the saved composition with the floating edit button", async ({
    page,
  }) => {
    await page.locator(".dcf-builder-dashboard-palette-item").first().click();
    await expect(page.locator(".dcf-builder-dashboard-tile")).toHaveCount(1);
    await page.getByRole("button", { name: /close/i }).click();

    await expect(page.locator(".dcf-builder-dashboard-read")).toBeVisible();
    await expect(page.locator(".dcf-builder-dashboard-palette")).toHaveCount(0);
    await expect(page.locator(".dcf-builder-dashboard-tile-delete")).toHaveCount(0);
    await expect(page.locator(".dcf-builder-dashboard-canvas")).toHaveCount(0);
    const editButton = page.locator(".dcf-builder-dashboard-edit-button");
    await expect(editButton).toBeVisible();

    await editButton.click();
    await expect(page.locator(".dcf-builder-dashboard-palette")).toBeVisible();
    await expect(page.locator(".dcf-builder-dashboard-tile")).toHaveCount(1);
  });

  test("moves the focused tile with the keyboard", async ({ page }) => {
    await page.locator(".dcf-builder-dashboard-palette-item").first().click();
    const tile = page.locator(".dcf-builder-dashboard-tile").first();
    await expect(tile).toHaveAttribute("role", "group");
    await expect(tile).toHaveAttribute("tabindex", "0");

    await tile.focus();
    await tile.press("ArrowRight");
    await page.getByRole("button", { name: /save dashboard/i }).click();

    const stored = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      STORAGE_KEY
    );
    const parsed = JSON.parse(stored || "{}");
    expect(parsed.placements).toHaveLength(1);
    expect(parsed.placements[0].col).toBe(2);
  });

  test("renders the builder in Portuguese from the real assets", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: /Change language|Alterar idioma/ })
      .click();
    await page.getByRole("menuitem", { name: "Português" }).click();

    await expect(page.locator(".dcf-builder-dashboard-palette-heading")).toContainText(
      "Componentes"
    );
    await expect(page.locator(".dcf-builder-dashboard-canvas")).toHaveAttribute(
      "aria-label",
      "Grelha de disposição do painel"
    );
    await page.locator(".dcf-builder-dashboard-palette-item").first().click();
    await expect(page.locator(".dcf-builder-dashboard-tile-delete")).toHaveAttribute(
      "aria-label",
      "Apagar"
    );
    await page.getByRole("button", { name: "Guardar Dashboard" }).click();
    await expect(page.locator(".dcf-builder-dashboard-read")).toBeVisible();
    await expect(page.locator(".dcf-builder-dashboard-edit-button")).toContainText(
      "Editar Dashboard"
    );

    const stored = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      STORAGE_KEY
    );
    const parsed = JSON.parse(stored || "{}");
    expect(parsed.placements).toHaveLength(1);
  });
});
