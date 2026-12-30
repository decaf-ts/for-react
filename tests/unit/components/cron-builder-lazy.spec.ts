/**
 * @module tests/unit/components/cron-builder-lazy.spec
 * @description Proves the lazy `cronstrue/i18n` loading contract of `DecafCronBuilder`:
 * no import when descriptions are off and no chip needs one, raw fallback after import
 * failure with retry on the next description, accumulated-chip updates after their raw
 * fallback, and stale or post-unmount description results being dropped.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import type { KeyValue } from "../../../src/lib/engine/types";
import {
  DecafCronBuilder,
  cronBuilderTheme,
  type DecafCronBuilderProps,
} from "../../../src/cron";
import { cronstrueLoader } from "../../../src/cron/components/cron-builder/cronstrue-loader";

const originalCache = I18nLoader.cache;

function normalizedClasses(classes: string): string {
  return classes.split(/\s+/).filter(Boolean).sort().join(" ");
}

function allWithClasses(root: HTMLElement, classes: string): HTMLElement[] {
  const target = normalizedClasses(classes);
  return Array.from(root.querySelectorAll<HTMLElement>("*")).filter(
    (element) => normalizedClasses(element.getAttribute("class") ?? "") === target
  );
}

function slotText(root: HTMLElement, classes: string): string {
  return allWithClasses(root, classes)[0]?.textContent?.trim() ?? "";
}

function renderBuilder(props: DecafCronBuilderProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafCronBuilderProps) =>
    React.createElement(
      RgxServicesProvider,
      { translateService: translate },
      React.createElement(DecafCronBuilder, next)
    );
  const result = render(wrap(props));
  const rerender = (next: DecafCronBuilderProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender };
}

function rawInput(container: HTMLElement, field: string): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>(
    `input[id^="cron-builder-${field}-"]`
  );
  if (!input) throw new Error(`raw ${field} input not found`);
  return input;
}

describe("DecafCronBuilder lazy cronstrue loading", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(en)) as KeyValue,
    };
    cronstrueLoader.resetCronstrueLoader();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("does not import cronstrue when descriptions are off and no chip needs one", () => {
    const importSpy = jest.spyOn(cronstrueLoader, "importCronstrue");
    const onDisplayed = jest.fn();
    const { container } = renderBuilder({
      describeCron: false,
      onDisplayedScheduleChange: onDisplayed,
    });
    expect(importSpy).not.toHaveBeenCalled();
    expect(onDisplayed).toHaveBeenLastCalledWith("0 9 * * *");
    expect(slotText(container, cronBuilderTheme.description)).toBe("");
  });

  it("falls back to the raw expression after import failure and retries on the next description", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const importSpy = jest
      .spyOn(cronstrueLoader, "importCronstrue")
      .mockRejectedValueOnce(new Error("cronstrue import failed"))
      .mockImplementation(() => import("cronstrue/i18n"));
    const onDisplayed = jest.fn();
    const { container } = renderBuilder({
      describeCron: true,
      onDisplayedScheduleChange: onDisplayed,
    });

    await waitFor(() => expect(importSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onDisplayed).toHaveBeenLastCalledWith("0 9 * * *"));
    expect(errorSpy).toHaveBeenCalledWith("cronstrue import failed");

    fireEvent.change(rawInput(container, "hour"), { target: { value: "10" } });
    await waitFor(() => expect(onDisplayed).toHaveBeenLastCalledWith("At 10:00"));
    expect(importSpy).toHaveBeenCalledTimes(2);
  });

  it("updates accumulated chips after their synchronous raw fallback", async () => {
    const importSpy = jest.spyOn(cronstrueLoader, "importCronstrue");
    const { container } = renderBuilder({ multiple: true, describeCron: false });
    fireEvent.change(rawInput(container, "hour"), { target: { value: "14" } });
    const addButton = Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
      (button) => button.textContent?.trim() === "Add another"
    ) as HTMLButtonElement;
    fireEvent.click(addButton);

    const row = () => allWithClasses(container, cronBuilderTheme.accumulatedRow)[0];
    expect(slotText(row(), cronBuilderTheme.accumulatedReadable)).toBe("0 14 * * *");
    await waitFor(() =>
      expect(slotText(row(), cronBuilderTheme.accumulatedReadable)).toBe("At 14:00")
    );
    expect(importSpy).toHaveBeenCalledTimes(1);
  });

  it("drops stale refresh results and ignores a result after unmount", async () => {
    const pending = new Map<string, (description: string) => void>();
    jest
      .spyOn(cronstrueLoader, "describeCronExpressions")
      .mockImplementation(
        (cron: string) =>
          new Promise<string>((resolve) => {
            pending.set(cron, resolve);
          })
      );
    const onDisplayed = jest.fn();
    const { container, unmount } = renderBuilder({
      describeCron: true,
      onDisplayedScheduleChange: onDisplayed,
    });

    fireEvent.change(rawInput(container, "hour"), { target: { value: "10" } });
    expect(pending.has("0 10 * * *")).toBe(true);
    await act(async () => {
      pending.get("0 10 * * *")?.("newest description");
      await Promise.resolve();
    });
    await waitFor(() => expect(onDisplayed).toHaveBeenLastCalledWith("newest description"));

    await act(async () => {
      pending.get("0 9 * * *")?.("stale description");
      await Promise.resolve();
    });
    expect(onDisplayed).toHaveBeenLastCalledWith("newest description");
    expect(onDisplayed).not.toHaveBeenCalledWith("stale description");

    fireEvent.change(rawInput(container, "hour"), { target: { value: "11" } });
    expect(pending.has("0 11 * * *")).toBe(true);
    unmount();
    await act(async () => {
      pending.get("0 11 * * *")?.("after unmount");
      await Promise.resolve();
    });
    expect(onDisplayed).not.toHaveBeenCalledWith("after unmount");
    expect(onDisplayed).toHaveBeenLastCalledWith("newest description");
  });
});
