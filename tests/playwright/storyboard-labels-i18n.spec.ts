/**
 * `/storyboard` model route — built-in bubble labels and status copy under the
 * en/pt localization toggle.
 */
import { expect, test } from "@playwright/test";
import {
  activeStep,
  bubbleAbort,
  bubblePrimary,
  bubbleProgress,
  clickBubbleNext,
  openStoryboard,
  setLanguage,
  startControl,
  status,
  STATUS_PT,
} from "./storyboard-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStoryboard(page);
});

test("localizes the built-in bubble labels and status copy into pt", async ({
  page,
}) => {
  await setLanguage(page, "pt");
  // The scenario is localized when the tutorial node renders, so reload with the
  // stored pt language before starting the tour.
  await page.reload({ waitUntil: "networkidle" });
  await expect(startControl(page)).toBeVisible({ timeout: 30_000 });
  await expect(status(page)).toHaveText(STATUS_PT.idle);

  await startControl(page).click();
  await expect(status(page)).toHaveText(STATUS_PT.running);

  await expect(activeStep(page)).toHaveText(
    "Bem-vindo à página de funcionalidades"
  );
  await expect(bubblePrimary(page)).toHaveText("Passo seguinte");
  await expect(bubbleAbort(page)).toHaveText("Cancelar");
  await expect(bubbleProgress(page)).toHaveText("1 / 4");

  await clickBubbleNext(page);
  await expect(activeStep(page)).toHaveText("Escreva o seu nome");
  await expect(bubblePrimary(page)).toHaveText("Passo seguinte");
});
