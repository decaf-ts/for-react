/**
 * `/storyboard` model route — tour completion and the host-driven demo state.
 *
 * Covers the host completion path (the bubble's End tutorial action on the
 * final step), the name confirmation on the confirm step, keyboard activation
 * of the host controls and the status panel updates.
 */
import { expect, test } from "@playwright/test";
import {
  activeStep,
  bubblePrimary,
  bubbleProgress,
  clickBubbleNext,
  confirmButton,
  confirmedValue,
  lastEvent,
  nameField,
  nextControl,
  openStoryboard,
  startControl,
  startScenario,
  status,
  STATUS,
} from "./storyboard-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStoryboard(page);
});

test("completes the feature tour from the final step bubble", async ({
  page,
}) => {
  await startScenario(page);
  await expect(bubbleProgress(page)).toHaveText("1 / 4");

  for (const expected of ["2 / 4", "3 / 4", "4 / 4"]) {
    await clickBubbleNext(page);
    await expect(bubbleProgress(page)).toHaveText(expected, { timeout: 5_000 });
  }

  await expect(bubblePrimary(page)).toHaveText("End tutorial");
  await bubblePrimary(page).click();

  await expect(status(page)).toHaveText(STATUS.completed);
  await expect(activeStep(page)).toHaveCount(0);
  await expect(lastEvent(page)).toContainText("Tutorial finished: Completed");
});

test("confirms the typed name on the confirm step and keeps it after the tour", async ({
  page,
}) => {
  await startScenario(page);
  await nextControl(page).click();
  await expect(activeStep(page)).toHaveText("Type your name");
  const box = await nameField(page).boundingBox();
  await page.mouse.click(box!.x + 30, box!.y + box!.height / 2);
  await page.keyboard.type("Demo user");
  await expect(nameField(page)).toHaveValue("Demo user");

  await nextControl(page).click();
  await expect(activeStep(page)).toHaveText("Confirm the value");
  await confirmButton(page).click();
  await expect(confirmedValue(page)).toContainText("Demo user");

  await clickBubbleNext(page);
  await expect(activeStep(page)).toHaveText("Tour complete");
  await bubblePrimary(page).click();
  await expect(status(page)).toHaveText(STATUS.completed);
  await expect(confirmedValue(page)).toContainText("Demo user");
});

test("host controls activate from the keyboard", async ({ page }) => {
  const start = startControl(page);
  await start.focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText(STATUS.running);
  await expect(activeStep(page)).toHaveText("Welcome to the feature page");

  const next = nextControl(page);
  await next.focus();
  await page.keyboard.press("Space");
  await expect(activeStep(page)).toHaveText("Type your name");

  await expect(start).toBeDisabled();
  await expect(next).toBeEnabled();
});
