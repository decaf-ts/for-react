/**
 * `/storyboard` model route — feature tour instruction placement.
 *
 * Proves the bubble is positioned on the requested side of its anchor for the
 * bottom, top and center placements of the feature tour.
 */
import { expect, test } from "@playwright/test";
import {
  activeStep,
  bubble,
  bubbleProgress,
  bubbleTransform,
  clickBubbleNext,
  confirmButton,
  nameField,
  openStoryboard,
  playground,
  startScenario,
} from "./storyboard-helpers";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStoryboard(page);
});

test("positions the bubble below, above and centered on the tour targets", async ({
  page,
}) => {
  await startScenario(page);

  await expect(activeStep(page)).toHaveText("Welcome to the feature page");
  await expect(bubbleProgress(page)).toHaveText("1 / 4");
  {
    const anchor = await playground(page).boundingBox();
    const box = await bubble(page).boundingBox();
    expect(anchor).not.toBeNull();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(anchor!.y + anchor!.height);
  }

  await clickBubbleNext(page);
  await expect(activeStep(page)).toHaveText("Type your name");
  await expect(bubbleProgress(page)).toHaveText("2 / 4");
  {
    const anchor = await nameField(page).boundingBox();
    const box = await bubble(page).boundingBox();
    expect(anchor).not.toBeNull();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(anchor!.y + anchor!.height);
  }

  await clickBubbleNext(page);
  await expect(activeStep(page)).toHaveText("Confirm the value");
  await expect(bubbleProgress(page)).toHaveText("3 / 4");
  expect(await bubbleTransform(page)).toBe("translateY(-100%)");
  {
    const anchor = await confirmButton(page).boundingBox();
    const box = await bubble(page).boundingBox();
    expect(anchor).not.toBeNull();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(anchor!.y);
  }

  await clickBubbleNext(page);
  await expect(activeStep(page)).toHaveText("Tour complete");
  await expect(bubbleProgress(page)).toHaveText("4 / 4");
  expect(await bubbleTransform(page)).toBe("translate(-50%, -50%)");
  const inline = await bubble(page).evaluate((element) => {
    const style = (element as HTMLElement).style;
    return { top: style.top, left: style.left };
  });
  expect(inline).toEqual({ top: "50%", left: "50%" });
});
