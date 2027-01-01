/**
 * `/storyboard` model route — soft-spotlight whitelist blocking.
 *
 * Each feature-tour step whitelists its target and the tutorial controls. The
 * overlay swallows pointer events for everything else; the whitelisted
 * controls and target keep receiving them.
 */
import { expect, test } from "@playwright/test";
import {
  abortControl,
  activeStep,
  clickThroughOverlay,
  confirmButton,
  confirmedValue,
  nameField,
  nextControl,
  openStoryboard,
  startScenario,
  status,
  STATUS,
} from "./storyboard-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStoryboard(page);
});

test("blocks non-whitelisted controls while the tutorial controls stay clickable", async ({
  page,
}) => {
  await startScenario(page);

  // Step 1 whitelists only the tutorial controls; the confirm button is blocked.
  await clickThroughOverlay(page, confirmButton(page));
  await expect(confirmedValue(page)).toHaveCount(0);
  await expect(activeStep(page)).toHaveText("Welcome to the feature page");

  // The host next control sits in the whitelisted controls section.
  await clickThroughOverlay(page, nextControl(page));
  await expect(activeStep(page)).toHaveText("Type your name");
  await expect(activeStep(page)).not.toHaveText("Welcome to the feature page");
});

test("allows the name field on its step and keeps confirm blocked until its step", async ({
  page,
}) => {
  await startScenario(page);
  await nextControl(page).click();
  await expect(activeStep(page)).toHaveText("Type your name");

  // Step 2 whitelists the name field and the tutorial controls.
  const box = await nameField(page).boundingBox();
  await page.mouse.click(box!.x + 30, box!.y + box!.height / 2);
  await page.keyboard.type("Ada");
  await expect(nameField(page)).toHaveValue("Ada");

  await clickThroughOverlay(page, confirmButton(page));
  await expect(confirmedValue(page)).toHaveCount(0);
  await expect(activeStep(page)).toHaveText("Type your name");

  await clickThroughOverlay(page, nextControl(page));
  await expect(activeStep(page)).toHaveText("Confirm the value");

  // Step 3 whitelists the confirm button.
  await clickThroughOverlay(page, confirmButton(page));
  await expect(confirmedValue(page)).toContainText("Ada");

  await clickThroughOverlay(page, abortControl(page));
  await expect(status(page)).toHaveText(STATUS.aborted);
});
