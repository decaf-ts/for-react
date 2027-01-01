/**
 * @module tests/playwright/demo-parity-round4.spec
 * @description Regression proofs for the Round 4 parity review findings: the user-request
 * modal presents and completes its wizard under StrictMode, the required checkbox groups on
 * the grid layout auto-select their first option, the graph create route renders inside the
 * menu shell with the back arrow, the handler-forms third submit label, the feature-flags
 * demo copy and the handler toast contents.
 */
import { expect, test } from "@playwright/test";

test.describe("demo parity round 4", () => {
  test("user-request modal really opens, mounts its wizard and completes the flow", async ({
    page,
  }) => {
    await page.goto("/features/user-request", { waitUntil: "networkidle" });
    const trigger = page.getByRole("button", { name: /Request User Data/i });
    await trigger.click();

    const modal = page.locator("ion-modal");
    await expect(modal).toBeVisible({ timeout: 10_000 });
    await expect(modal.locator(".dcf-modal-panel")).toBeVisible();
    await expect(modal).toContainText("User Request");
    await expect(modal).toContainText(/1\s*Name/);
    await expect(modal).toContainText(/2\s*Email/);
    const name = modal.locator('input[name="name"]');
    await expect(name).toBeVisible();
    await expect(modal.getByRole("button", { name: "Previous", exact: true })).toBeDisabled();
    await expect(modal.getByRole("button", { name: "Next", exact: true })).toBeEnabled();

    await name.fill("Ada Lovelace");
    await modal.getByRole("button", { name: "Next", exact: true }).click();
    const email = modal.locator('input[name="email"]');
    await expect(email).toBeVisible();
    await expect(modal).toContainText("Email");
    await email.fill("ada@example.com");
    await modal.getByRole("button", { name: "Submit", exact: true }).click();

    await expect(modal).not.toBeVisible({ timeout: 10_000 });
    await expect(page.locator(".dcf-ur-output")).toHaveText(
      '{"name":"Ada Lovelace","email":"ada@example.com"}'
    );
  });

  test("grid layout required checkbox groups auto-select the first option", async ({
    page,
  }) => {
    await page.goto("/layouts/grid", { waitUntil: "networkidle" });
    const focus = page.locator('[data-name="focus"] input[type="checkbox"]');
    const features = page.locator('[data-name="features"] input[type="checkbox"]');
    await expect(focus.first()).toBeVisible({ timeout: 20_000 });
    await expect(features.first()).toBeVisible();

    await expect(focus.first()).toBeChecked();
    await expect(focus.nth(1)).not.toBeChecked();
    await expect(features.first()).toBeChecked();
    await expect(features.nth(1)).not.toBeChecked();
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(3);
  });

  test("graph create route renders inside the shell with the menu and back arrow", async ({
    page,
  }) => {
    await page.goto("/features/graph/create", { waitUntil: "networkidle" });
    await expect(page.locator("header .dcf-header-back-button")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.locator(".dcf-menu-leaf-link").first()).toBeVisible();
    await expect(page.locator(".dcf-menu-leaf-link").first()).toHaveText("Dashboard");
    await expect(page.locator('[data-testid="graph-page"]')).toBeVisible();
  });

  test("handler forms third form submits with the Submit label", async ({
    page,
  }) => {
    await page.goto("/demos/handlerForms", { waitUntil: "networkidle" });
    const overrides = page.locator("section").filter({ hasText: "Submit/clear overrides" });
    await expect(overrides.getByRole("button", { name: "Submit", exact: true })).toBeVisible({
      timeout: 20_000,
    });
    await expect(overrides.getByRole("button", { name: "Create", exact: true })).toHaveCount(0);
  });

  test("feature-flags page does not claim a live provider and still toggles and resets", async ({
    page,
  }) => {
    await page.goto("/features/feature-flags", { waitUntil: "networkidle" });
    const body = page.locator('[data-testid="feature-flags-page"]');
    await expect(body).toContainText("Demo-only controls", { timeout: 20_000 });
    await expect(body).not.toContainText("Toggle the builtin in-memory provider");
    await expect(body).not.toContainText("Every change calls the provider setFlag");
    await expect(body).not.toContainText("Live getBooleanDetails readouts");

    const classBadge = page.locator(".dcf-ff-badge-class");
    await expect(classBadge).toContainText("allowed · fields: classField");
    await page.locator(".dcf-ff-controls label").first().click();
    await expect(classBadge).toContainText("denied · fields: none");
    await page.getByRole("button", { name: "Reset defaults" }).click();
    await expect(classBadge).toContainText("allowed · fields: classField");
  });

  test("handler property route shows the three hook toast messages", async ({ page }) => {
    await page.goto("/handlers/property", { waitUntil: "networkidle" });
    await expect
      .poll(async () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll(".toast-message"))
            .map((element) => element.textContent?.trim() ?? "")
            .sort()
        )
      )
      .toEqual(
        [
          "Async hook: asyncHook",
          "Async hook: undefined",
          "Render hook fired: syncHook",
        ].sort()
      );
  });
});
