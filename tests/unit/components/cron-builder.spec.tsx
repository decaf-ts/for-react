/**
 * @module tests/unit/components/cron-builder.spec
 * @description Proves the `DecafCronBuilder` contract: entry surface, folder/theme/README/
 * stories, theme override and every theme slot, StrictMode and server rendering without
 * `forwardRef`, props and defaults, dark palette, registration, presets, raw fields,
 * accumulation, lazy descriptions, copy, read-only and blank states.
 */
import React, { StrictMode } from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import type { KeyValue } from "../../../src/lib/engine/types";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as helpers from "../../../src/lib/utils/helpers";
import * as cronEntry from "../../../src/cron";
import {
  DecafCronBuilder,
  cronBuilderTheme,
  registerCronComponents,
  type DecafCronBuilderProps,
  type ICronBuilderTheme,
} from "../../../src/cron";
import { normalizeEveryMinutes } from "../../../src/cron/components/cron-builder/DecafCronBuilder";
import { resetCronstrueLoader } from "../../../src/cron/components/cron-builder/cronstrue-loader";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function renderBuilder(
  props: DecafCronBuilderProps = {},
  options: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafCronBuilderProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafCronBuilder {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCronBuilderProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate, wrap };
}

function normalizedClasses(classes: string): string {
  return classes.split(/\s+/).filter(Boolean).sort().join(" ");
}

function hasAllTokens(element: Element, classes: string): boolean {
  const tokens = classes.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  return normalizedClasses(element.getAttribute("class") ?? "") === normalizedClasses(classes);
}

function allWithClasses(root: HTMLElement, classes: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>("*")).filter((element) =>
    hasAllTokens(element, classes)
  );
}

function slot(root: HTMLElement, classes: string): HTMLElement | null {
  return allWithClasses(root, classes)[0] ?? null;
}

function slotText(root: HTMLElement, classes: string): string {
  return slot(root, classes)?.textContent?.trim() ?? "";
}

function rawInput(container: HTMLElement, field: string): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>(
    `input[id^="cron-builder-${field}-"]`
  );
  if (!input) throw new Error(`raw ${field} input not found`);
  return input;
}

function presetInput(container: HTMLElement, field: string): HTMLInputElement {
  const label =
    field === "hour"
      ? "Step value in hours"
      : field === "minute"
        ? "Step value in minutes"
        : "Step value in days";
  return within(container).getByLabelText(label) as HTMLInputElement;
}

function everyCard(container: HTMLElement, field: "hour" | "minute" | "day"): HTMLElement {
  const input = presetInput(container, field);
  return input.parentElement?.parentElement as HTMLElement;
}

function presetCardByHint(container: HTMLElement, hint: string): HTMLElement | null {
  const span = Array.from(container.querySelectorAll("span")).find(
    (element) => element.textContent?.trim() === hint
  );
  return (span?.parentElement as HTMLElement) ?? null;
}

async function selectHour(container: HTMLElement, hour: string): Promise<void> {
  const card =
    presetCardByHint(container, "Daily at") ?? presetCardByHint(container, "At");
  if (!card) throw new Error("daily-at card not found");
  fireEvent.click(within(card).getByRole("combobox"));
  const option = await within(card).findByRole("option", { name: hour });
  fireEvent.click(option);
  await waitFor(() => expect(within(card).queryByRole("listbox")).toBeNull());
}

function expressionText(container: HTMLElement): string {
  return slotText(container, cronBuilderTheme.expressionCode);
}

function descriptionText(container: HTMLElement): string {
  return slotText(container, cronBuilderTheme.description);
}

function expectSlotRendered(root: HTMLElement, classes: string): void {
  const element = slot(root, classes);
  expect([classes, Boolean(element)]).toEqual([classes, true]);
  for (const token of classes.split(/\s+/).filter(Boolean)) {
    expect([`${classes} -> ${token}`, element?.classList.contains(token)]).toEqual([
      `${classes} -> ${token}`,
      true,
    ]);
  }
}

describe("DecafCronBuilder", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(en)) as KeyValue,
      pt: JSON.parse(JSON.stringify(pt)) as KeyValue,
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("exports the entry surface without the removed cron aliases", () => {
    expect(Object.keys(cronEntry).sort()).toEqual(
      [
        "CRON_FIELD_KEYS",
        "DEFAULT_CRON",
        "DEFAULT_FIELD_VALUES",
        "parseIntervalValue",
        "DecafCronBuilder",
        "cronBuilderTheme",
        "DecafCronSelectorField",
        "cronSelectorFieldTheme",
        "registerCronComponents",
      ].sort()
    );
    const removed = [
      "CronSelector",
      "CronSelectorComponent",
      "RgxCronSelector",
      "CronBuilder",
      "CronBuilderComponent",
      "RgxCronBuilder",
      "CronSelectorField",
      "CronSelectorFieldComponent",
      "RgxCronSelectorField",
      "DEFAULT_SCHEDULE",
      "HOUR_INTERVALS",
      "WEEKDAY_OPTIONS",
      "buildCronFromFields",
      "createTimedCron",
      "describeCronValue",
      "extractTime",
      "fieldsFromCron",
      "isModeHidden",
      "resolveCronLocale",
      "scheduleToCron",
      "splitTime",
      "visibleModes",
    ];
    for (const name of removed) {
      expect([name, (cronEntry as Record<string, unknown>)[name]]).toEqual([name, undefined]);
    }
  });

  it("ships the component folder with a type-only theme, README and stories", () => {
    const folder = path.resolve(
      __dirname,
      "../../../src/cron/components/cron-builder"
    );
    for (const file of [
      "DecafCronBuilder.tsx",
      "theme.ts",
      "README.md",
      "DecafCronBuilder.stories.tsx",
      "cronstrue-loader.ts",
      "half-hour-step.ts",
    ]) {
      expect([file, fs.existsSync(path.join(folder, file))]).toEqual([file, true]);
    }
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(themeSource).not.toMatch(/^\s*import\s+(?!type)/m);
    expect(Object.keys(cronBuilderTheme)).toHaveLength(28);
    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafCronBuilder.stories.tsx"),
      "utf8"
    );
    for (const story of [
      "Default",
      "MultipleExpressions",
      "LimitedPresets",
      "Disabled",
      "ReadOnly",
      "ThemeOverride",
      "DarkMode",
    ]) {
      expect([story, new RegExp(`export const ${story}\\b`).test(storiesSource)]).toEqual([
        story,
        true,
      ]);
    }
    expect(fs.readFileSync(path.join(folder, "README.md"), "utf8")).toContain(
      "Gotchas (do not regress)"
    );
    for (const removed of [
      "src/cron/CronBuilder.tsx",
      "src/cron/CronSelector.tsx",
      "src/cron/CronSelectorField.tsx",
      "src/cron/cron-utils.ts",
      "src/cron/CronBuilder.css",
      "src/cron/CronSelector.css",
      "src/cron/CronSelectorField.css",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
  });

  it("merges the theme override into every active slot", () => {
    const run = (base: DecafCronBuilderProps) => {
      const { container, rerender } = renderBuilder(base);
      expectThemeOverrideRendered<ICronBuilderTheme>({
        theme: cronBuilderTheme,
        rerender: (theme) => rerender({ ...base, theme }),
        container,
      });
    };
    run({ describeCron: true });
    run({ compact: true, describeCron: false });
    run({ isReadOnlyOperation: true, value: "0 9 * * *", label: "Schedule", describeCron: true });
    run({ multiple: true, value: "0 14 * * *;0 9 * * *", describeCron: false });
    run({ value: "*/5 * * * *", describeCron: false });
    run({ disabled: true, describeCron: false });
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", () => {
    const source = read("src/cron/components/cron-builder/DecafCronBuilder.tsx");
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");

    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafCronBuilder value="0 9 * * *" describeCron={false} />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strict.container.querySelector('[role="group"]')).toBeTruthy();
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafCronBuilder value="0 9 * * *" describeCron={false} />
      );
      expect(html).toContain('role="group"');
      expect(html).toContain("dcf-cron-builder-");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("exposes the for-angular props with their defaults and unions", () => {
    const props: DecafCronBuilderProps = {
      cron: "0 9 * * *",
      value: "0 9 * * *",
      label: "",
      isReadOnlyOperation: false,
      fields: ["minute", "hour", "day", "month", "weekday"],
      describeCron: true,
      disabled: false,
      hideDaily: false,
      hideInterval: false,
      hideWeekly: false,
      multiple: false,
      hideFields: false,
      compact: false,
      displayedSchedule: "",
      className: "",
      locale: "",
      refreshing: false,
      enableDarkMode: true,
      formControl: undefined,
      handlers: {},
      events: {},
      onChange: undefined,
      onValueChange: undefined,
      onDisplayedScheduleChange: undefined,
      onLocaleChange: undefined,
      onRefreshingChange: undefined,
      onListen: undefined,
    };
    const { container, rerender } = renderBuilder(props);
    expect(rawInput(container, "minute").value).toBe("0");
    expect(rawInput(container, "hour").value).toBe("9");
    expect(rawInput(container, "day").value).toBe("*");
    expect(expressionText(container)).toBe("0 9 * * *");
    const inputId = rawInput(container, "minute").id;
    expect(inputId).toMatch(/^cron-builder-minute-dcf-cron-builder-/);
    rerender(props);
    expect(rawInput(container, "minute").id).toBe(inputId);
    const root = container.querySelector('[role="group"]') as HTMLElement;
    for (const token of cronBuilderTheme.root.split(" ")) {
      expect(root.classList.contains(token)).toBe(true);
    }
    rerender({ ...props, fields: ["minute", "hour"], className: "caller-class" });
    expect(container.querySelector('input[id^="cron-builder-day-"]')).toBeNull();
    expect((container.querySelector('[role="group"]') as HTMLElement).classList.contains("caller-class")).toBe(true);
  });

  it("toggles the dark palette class through the media service and honours enableDarkMode", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderBuilder(
        { describeCron: false },
        { media }
      );
      const root = () => container.querySelector('[role="group"]') as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ describeCron: false, enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ describeCron: false, enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("registers ngx-decaf-cron-builder as field idempotently without import side effects", () => {
    expect(() => RgxRenderingEngine.components("ngx-decaf-cron-builder")).toThrow();
    expect(() => registerCronComponents()).not.toThrow();
    const entry = RgxRenderingEngine.components("ngx-decaf-cron-builder");
    expect(entry.component).toBe(DecafCronBuilder);
    expect(entry.kind).toBe("field");
    expect(() => registerCronComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-cron-builder").component).toBe(
      DecafCronBuilder
    );
  });

  it("limits the step fields through the native maxlength (4 for hour, 2 for the others)", () => {
    const { container } = renderBuilder({ describeCron: false });
    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[aria-label^="Step value"]')
    );
    expect(inputs.length).toBeGreaterThan(1);
    for (const input of inputs) {
      const label = input.getAttribute("aria-label") ?? "";
      expect([label, input.maxLength]).toEqual([label, label.includes("hours") ? 4 : 2]);
    }
    expect(inputs.some((input) => input.maxLength === 4)).toBe(true);
    expect(inputs.some((input) => input.maxLength === 2)).toBe(true);
  });

  it("labels the every-step inputs and the increment and decrement buttons", () => {
    const { container } = renderBuilder({ describeCron: false });
    const cards = allWithClasses(container, cronBuilderTheme.presetCard);
    const stepInputs = cards.flatMap((card) =>
      Array.from(card.querySelectorAll<HTMLInputElement>("input")).filter(
        (input) => hasAllTokens(input, cronBuilderTheme.presetInput)
      )
    );
    const steppers = allWithClasses(container, cronBuilderTheme.stepper);
    const stepperButtons = steppers.flatMap((stepper) =>
      Array.from(stepper.querySelectorAll<HTMLButtonElement>("button"))
    );
    expect(stepInputs.length).toBeGreaterThan(0);
    expect(stepperButtons).toHaveLength(stepInputs.length * 2);
    expect(stepInputs.every((input) => input.getAttribute("aria-label")?.trim())).toBe(true);
    expect(stepperButtons.every((button) => button.getAttribute("aria-label")?.trim())).toBe(true);
  });

  it("names the daily-at clear button and exposes no unnamed focusable controls inside aria-hidden content", async () => {
    const { container } = renderBuilder({ multiple: true, describeCron: false });
    const clearButton = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Clear time"]'
    );
    expect(clearButton).toBeTruthy();

    const addAnother = within(container).getByRole("button", { name: "Add another" });
    fireEvent.click(addAnother);

    const hidden = Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"]'));
    expect(hidden.length).toBeGreaterThan(0);
    for (const element of hidden) {
      expect(element.querySelector('button, [role="button"], [tabindex]')).toBeNull();
    }
    for (const button of Array.from(container.querySelectorAll<HTMLButtonElement>("button"))) {
      const name =
        button.getAttribute("aria-label")?.trim() || button.textContent?.trim() || "";
      expect([button.outerHTML.slice(0, 80), name.length > 0]).toEqual([
        button.outerHTML.slice(0, 80),
        true,
      ]);
    }
  });

  it("applies role group and button activation on the every toggle", () => {
    const { container } = renderBuilder({ describeCron: false });
    const root = container.querySelector('[role="group"]') as HTMLElement;
    const card = everyCard(container, "hour");
    const everyButton = within(card).getByRole("button", { name: "Every" }) as HTMLButtonElement;
    expect(root.getAttribute("role")).toBe("group");
    expect(everyButton.tagName).toBe("BUTTON");
    expect(everyButton.type).toBe("button");
    expect(everyButton.getAttribute("aria-pressed")).toBe("false");
    expect(hasAllTokens(everyButton, cronBuilderTheme.everyToggle)).toBe(true);

    fireEvent.click(everyButton);
    expect(expressionText(container)).toBe("0 */9 * * *");
    expect(everyButton.getAttribute("aria-pressed")).toBe("true");
    expect(hasAllTokens(everyButton, cronBuilderTheme.everyToggleActive)).toBe(true);

    const pressedBefore = everyButton.getAttribute("aria-pressed");
    for (const key of ["Enter", " "]) {
      fireEvent.keyDown(everyButton, { key, bubbles: true });
      expect(everyButton.getAttribute("aria-pressed")).toBe(pressedBefore);
    }
    fireEvent.keyDown(everyButton, { key: "a", bubbles: true });
    expect(everyButton.getAttribute("aria-pressed")).toBe(pressedBefore);
    expect(root.querySelector('[role="button"]')).toBeNull();
  });

  it("parses the initial value into the five raw cron fields", () => {
    const { container } = renderBuilder({ describeCron: false });
    expect(rawInput(container, "minute").value).toBe("0");
    expect(rawInput(container, "hour").value).toBe("9");
    expect(rawInput(container, "day").value).toBe("*");
    expect(rawInput(container, "month").value).toBe("*");
    expect(rawInput(container, "weekday").value).toBe("*");
    expect(expressionText(container)).toBe("0 9 * * *");
  });

  it("reacts to direct edits on the raw fields and normalizes blanks back to star", () => {
    const { container } = renderBuilder({ describeCron: false });
    fireEvent.change(rawInput(container, "minute"), { target: { value: "15" } });
    fireEvent.change(rawInput(container, "hour"), { target: { value: "3" } });
    expect(expressionText(container)).toBe("15 3 * * *");

    fireEvent.change(rawInput(container, "day"), { target: { value: "" } });
    expect(rawInput(container, "day").value).toBe("*");
    expect(expressionText(container)).toBe("15 3 * * *");
  });

  it("applies the every-minutes preset overwriting all fields including zero", () => {
    const { container } = renderBuilder({ describeCron: false });
    expect(normalizeEveryMinutes(0)).toBe(0);
    expect(normalizeEveryMinutes(Number.NaN)).toBe(0);

    fireEvent.click(within(container).getByRole("button", { name: "Monthly" }));
    expect(expressionText(container)).toBe("0 0 1 * *");

    fireEvent.change(presetInput(container, "minute"), { target: { value: "5" } });
    expect(expressionText(container)).toBe("*/5 * * * *");
    expect(rawInput(container, "minute").value).toBe("*/5");
    expect(rawInput(container, "hour").value).toBe("*");
    expect(rawInput(container, "day").value).toBe("*");
    expect(rawInput(container, "month").value).toBe("*");
    expect(rawInput(container, "weekday").value).toBe("*");
  });

  it("applies the every-hour preset and refuses to enable the step on zero", () => {
    const { container } = renderBuilder({ describeCron: false });
    fireEvent.change(rawInput(container, "hour"), { target: { value: "2" } });
    const card = everyCard(container, "hour");
    const toggle = within(card).getByRole("button", { name: "Every" }) as HTMLButtonElement;
    fireEvent.click(toggle);
    expect(expressionText(container)).toBe("0 */2 * * *");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    fireEvent.change(rawInput(container, "hour"), { target: { value: "0" } });
    const zeroToggle = within(everyCard(container, "hour")).getByRole("button", {
      name: "Every",
    }) as HTMLButtonElement;
    fireEvent.click(zeroToggle);
    expect(zeroToggle.getAttribute("aria-pressed")).toBe("false");
    expect(expressionText(container)).toBe("0 0 * * *");
  });

  it("defaults the every-minutes and daily-at preset inputs from the default cron", () => {
    const { container } = renderBuilder({ describeCron: false });
    const dailyCard = presetCardByHint(container, "Daily at") as HTMLElement;
    expect(within(dailyCard).getByRole("combobox").textContent).toContain("09:00");
    expect(rawInput(container, "minute").value).toBe("0");
    expect(rawInput(container, "hour").value).toBe("9");
    expect(presetInput(container, "minute").value).toBe("");
    expect(presetInput(container, "hour").value).toBe("");
  });

  it("applies the daily-at preset and the clear-at flow in compact mode", async () => {
    const { container } = renderBuilder({ compact: true, describeCron: false });
    fireEvent.change(presetInput(container, "day"), { target: { value: "3" } });
    expect(expressionText(container)).toBe("0 9 */3 * *");

    await selectHour(container, "14:00");
    expect(expressionText(container)).toBe("0 14 */3 * *");

    fireEvent.click(
      container.querySelector<HTMLButtonElement>('button[aria-label="Clear time"]') as HTMLButtonElement
    );
    expect(expressionText(container)).toBe("-");
    expect(presetInput(container, "day").value).toBe("3");
    expect(container.textContent).not.toContain("Quick presets");
  });

  it("steps the minute preset and half-hour steps with the chevrons without losing the decimal", () => {
    const { container } = renderBuilder({ describeCron: false });
    const minuteCard = everyCard(container, "minute");
    fireEvent.click(within(minuteCard).getByRole("button", { name: "Next value" }));
    expect(rawInput(container, "minute").value).toBe("1");
    fireEvent.click(within(minuteCard).getByRole("button", { name: "Previous value" }));
    fireEvent.click(within(minuteCard).getByRole("button", { name: "Previous value" }));
    expect(rawInput(container, "minute").value).toBe("*");

    fireEvent.change(presetInput(container, "hour"), { target: { value: "2.5" } });
    expect(expressionText(container)).toBe(
      "0 0,5,10,15,20 * * *;30 2,7,12,17,22 * * *"
    );
    expect(presetInput(container, "hour").value).toBe("2.5");

    const hourCard = everyCard(container, "hour");
    fireEvent.click(within(hourCard).getByRole("button", { name: "Next value" }));
    expect(presetInput(container, "hour").value).toBe("3.5");
    fireEvent.click(within(hourCard).getByRole("button", { name: "Previous value" }));
    fireEvent.click(within(hourCard).getByRole("button", { name: "Previous value" }));
    expect(presetInput(container, "hour").value).toBe("1.5");
  });

  it("applies the weekdays preset treats the all marker as star and applies monthly", async () => {
    const { container } = renderBuilder({ describeCron: false });
    const weekdaysCard = presetCardByHint(container, "Weekdays") as HTMLElement;
    const trigger = within(weekdaysCard).getByRole("combobox");
    fireEvent.click(trigger);
    fireEvent.click(await within(weekdaysCard).findByRole("option", { name: "Monday" }));
    expect(expressionText(container)).toBe("0 9 * * 1");
    fireEvent.click(await within(weekdaysCard).findByRole("option", { name: "Wednesday" }));
    expect(expressionText(container)).toBe("0 9 * * 1,3");

    fireEvent.click(within(weekdaysCard).getByRole("button", { name: "All" }));
    expect(expressionText(container)).toBe("0 9 * * *");
    fireEvent.click(within(container).getByRole("button", { name: "Monthly" }));
    expect(expressionText(container)).toBe("0 0 1 * *");
  });

  it("hides interval daily and weekly presets independently and hides the raw fields", () => {
    const base: DecafCronBuilderProps = {
      describeCron: false,
      hideDaily: false,
      hideInterval: false,
      hideWeekly: false,
      hideFields: false,
    };
    const { container, rerender } = renderBuilder({ ...base, hideInterval: true });
    expect(within(container).queryByRole("button", { name: "Every" })).toBeNull();
    expect(presetCardByHint(container, "Daily at")).toBeTruthy();
    expect(presetCardByHint(container, "Weekdays")).toBeTruthy();
    expect(within(container).getByRole("button", { name: "Monthly" })).toBeTruthy();

    rerender({ ...base, hideDaily: true });
    expect(within(container).getAllByRole("button", { name: "Every" }).length).toBeGreaterThan(0);
    expect(presetCardByHint(container, "Daily at")).toBeNull();
    expect(presetCardByHint(container, "Weekdays")).toBeTruthy();

    rerender({ ...base, hideWeekly: true });
    expect(presetCardByHint(container, "Weekdays")).toBeNull();
    expect(presetCardByHint(container, "Daily at")).toBeTruthy();

    rerender({ ...base, hideFields: true });
    expect(allWithClasses(container, cronBuilderTheme.fieldInput)).toHaveLength(0);
  });

  it("does not change the value while disabled", () => {
    const onChange = jest.fn();
    const { container } = renderBuilder({
      describeCron: false,
      disabled: true,
      onChange,
    });
    expect(within(container).getByRole("button", { name: "Monthly" })).toBeDisabled();
    fireEvent.click(within(container).getByRole("button", { name: "Monthly" }));
    fireEvent.change(rawInput(container, "hour"), { target: { value: "14" } });
    expect(expressionText(container)).toBe("0 9 * * *");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("propagates changes to a bound formControl and emits onChange on every change", async () => {
    const formControl = { setValue: jest.fn() };
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const { container } = renderBuilder({
      describeCron: false,
      formControl,
      onValueChange,
      onChange,
      node,
    });
    fireEvent.click(within(container).getByRole("button", { name: "Monthly" }));
    expect(formControl.setValue).toHaveBeenCalledWith("0 0 1 * *", { emitEvent: true });
    expect(onValueChange).toHaveBeenCalledWith("0 0 1 * *");
    expect(onChange).toHaveBeenCalledWith("0 0 1 * *");
    expect(emit).toHaveBeenCalledWith("changeEvent", "0 0 1 * *");

    fireEvent.change(presetInput(container, "minute"), { target: { value: "5" } });
    expect(formControl.setValue).toHaveBeenLastCalledWith("*/5 * * * *", { emitEvent: true });
    expect(onChange).toHaveBeenLastCalledWith("*/5 * * * *");
    expect(emit).toHaveBeenLastCalledWith("changeEvent", "*/5 * * * *");
  });

  it("renders a human readable schedule in the active language when describeCron is enabled", async () => {
    const { container } = renderBuilder({ describeCron: true });
    await waitFor(() => expect(descriptionText(container)).toBe("At 09:00"));
    expect(expressionText(container)).toBe("0 9 * * *");
  });

  it("updates the description when the active language changes", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderBuilder({ describeCron: true }, { translate });
    await waitFor(() => expect(descriptionText(container)).toBe("At 09:00"));
    act(() => {
      translate.use("pt");
    });
    await waitFor(() => expect(descriptionText(container)).toBe("Às 09:00"));
  });

  it("accumulates crons joins semicolon values suppresses duplicates and resets the grid", async () => {
    const onChange = jest.fn();
    const { container } = renderBuilder({
      multiple: true,
      describeCron: false,
      onChange,
    });
    await selectHour(container, "14:00");
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *");
    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *;0 9 * * *");
    expect(allWithClasses(container, cronBuilderTheme.accumulatedRow)).toHaveLength(1);
    expect(rawInput(container, "hour").value).toBe("9");

    await selectHour(container, "14:00");
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *");
    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    expect(allWithClasses(container, cronBuilderTheme.accumulatedRow)).toHaveLength(1);

    fireEvent.change(presetInput(container, "minute"), { target: { value: "5" } });
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *;*/5 * * * *");
    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    expect(allWithClasses(container, cronBuilderTheme.accumulatedRow)).toHaveLength(2);
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *;*/5 * * * *;0 9 * * *");
  });

  it("keeps the current cron display separate from the accumulated form value and removes an accumulated cron", async () => {
    const onChange = jest.fn();
    const { container } = renderBuilder({
      multiple: true,
      describeCron: false,
      onChange,
    });
    await selectHour(container, "14:00");
    expect(expressionText(container)).toBe("0 14 * * *");
    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    expect(expressionText(container)).toBe("0 9 * * *");
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *;0 9 * * *");

    fireEvent.change(presetInput(container, "minute"), { target: { value: "5" } });
    expect(expressionText(container)).toBe("*/5 * * * *");
    expect(onChange).toHaveBeenLastCalledWith("0 14 * * *;*/5 * * * *");

    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    const rows = allWithClasses(container, cronBuilderTheme.accumulatedRow);
    expect(rows).toHaveLength(2);
    fireEvent.click(within(rows[0]).getByRole("button", { name: "Remove" }));
    expect(onChange).toHaveBeenLastCalledWith("*/5 * * * *;0 9 * * *");
    expect(allWithClasses(container, cronBuilderTheme.accumulatedRow)).toHaveLength(1);
  });

  it("describes each accumulated cron after the lazy locale module loads", async () => {
    resetCronstrueLoader();
    const { container } = renderBuilder({ multiple: true, describeCron: false });
    await selectHour(container, "14:00");
    fireEvent.click(within(container).getByRole("button", { name: "Add another" }));
    const row = () => allWithClasses(container, cronBuilderTheme.accumulatedRow)[0];
    expect(slotText(row(), cronBuilderTheme.accumulatedReadable)).toBe("0 14 * * *");
    await waitFor(() =>
      expect(slotText(row(), cronBuilderTheme.accumulatedReadable)).toBe("At 14:00")
    );
  });

  it("parses a semicolon separated value into accumulated crons on init", () => {
    const { container } = renderBuilder({
      multiple: true,
      describeCron: false,
      value: "0 14 * * *;*/5 * * * *",
    });
    const rows = allWithClasses(container, cronBuilderTheme.accumulatedRow);
    expect(rows).toHaveLength(1);
    expect(slotText(rows[0], cronBuilderTheme.readonlyCode)).toBe("0 14 * * *");
    expect(rawInput(container, "minute").value).toBe("*/5");
    expect(rawInput(container, "hour").value).toBe("*");
  });

  it("updates the cron while typing in a preset input and stores a half-hour step as two expressions", () => {
    const onChange = jest.fn();
    const { container } = renderBuilder({ describeCron: false, onChange });
    fireEvent.change(presetInput(container, "minute"), { target: { value: "15" } });
    expect(onChange).toHaveBeenLastCalledWith("*/15 * * * *");

    const expected = "0 0,5,10,15,20 * * *;30 2,7,12,17,22 * * *";
    const { container: compactContainer } = renderBuilder({
      compact: true,
      describeCron: false,
      onChange,
    });
    fireEvent.change(presetInput(compactContainer, "hour"), { target: { value: "2,5" } });
    expect(onChange).toHaveBeenLastCalledWith(expected);

    const loaded = renderBuilder({
      value: expected,
      describeCron: false,
    });
    expect(presetInput(loaded.container, "hour").value).toBe("2.5");
    expect(expressionText(loaded.container)).toBe(expected);
  });

  it("renders the read-only branch and describes a stored multi-expression value", async () => {
    const { container } = renderBuilder({
      isReadOnlyOperation: true,
      label: "Schedule",
      value: "0 8 * * *;0 20 * * *",
      describeCron: true,
    });
    expect(slot(container, cronBuilderTheme.readonlyGroup)).toBeTruthy();
    expect(slotText(container, cronBuilderTheme.readonlyLabel)).toBe("Schedule");
    expect(slotText(container, cronBuilderTheme.readonlyCode)).toBe(
      "0 8 * * *;0 20 * * *"
    );
    await waitFor(() =>
      expect(slotText(container, cronBuilderTheme.readonlyDescription)).toBe(
        "At 08:00; At 20:00"
      )
    );
  });

  it("starts blank on an explicit empty value and completes untouched fields on the first edit", () => {
    const onChange = jest.fn();
    const { container } = renderBuilder({ value: "", describeCron: false, onChange });
    expect(expressionText(container)).toBe("-");
    expect(within(container).getByRole("button", { name: "Copy" })).toBeDisabled();
    for (const field of ["minute", "hour", "day", "month", "weekday"]) {
      expect([field, rawInput(container, field).value]).toEqual([field, ""]);
    }

    fireEvent.change(rawInput(container, "hour"), { target: { value: "8" } });
    expect(expressionText(container)).toBe("0 8 * * *");
    expect(onChange).toHaveBeenLastCalledWith("0 8 * * *");
    expect(rawInput(container, "minute").value).toBe("0");
    expect(rawInput(container, "day").value).toBe("*");
  });

  it("hides the add-another action when multiple is disabled and ignores an empty expression", () => {
    const single = renderBuilder({ describeCron: false });
    expect(within(single.container).queryByRole("button", { name: "Add another" })).toBeNull();

    const onChange = jest.fn();
    const blank = renderBuilder({ multiple: true, value: "", describeCron: false, onChange });
    const add = within(blank.container).getByRole("button", { name: "Add another" });
    fireEvent.click(add);
    expect(allWithClasses(blank.container, cronBuilderTheme.accumulatedRow)).toHaveLength(0);
    expect(expressionText(blank.container)).toBe("-");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("renders every builder theme slot across the default compact description active disabled read-only and accumulated states", () => {
    const base = renderBuilder({ describeCron: true });
    expectSlotRendered(base.container, cronBuilderTheme.root);
    expectSlotRendered(base.container, cronBuilderTheme.presetsTitle);
    expectSlotRendered(base.container, cronBuilderTheme.presetsGrid);
    expectSlotRendered(base.container, cronBuilderTheme.presetCard);
    expectSlotRendered(base.container, cronBuilderTheme.everyToggle);
    expectSlotRendered(base.container, cronBuilderTheme.presetInput);
    expectSlotRendered(base.container, cronBuilderTheme.stepper);
    expectSlotRendered(base.container, cronBuilderTheme.stepperButton);
    expectSlotRendered(base.container, cronBuilderTheme.presetHint);
    expectSlotRendered(base.container, cronBuilderTheme.fieldsGrid);
    expectSlotRendered(base.container, cronBuilderTheme.fieldLabel);
    expectSlotRendered(base.container, cronBuilderTheme.fieldInput);
    expectSlotRendered(base.container, cronBuilderTheme.resultBlock);
    expectSlotRendered(base.container, cronBuilderTheme.expressionRow);
    expectSlotRendered(base.container, cronBuilderTheme.expressionCode);
    expectSlotRendered(base.container, cronBuilderTheme.description);

    const compact = renderBuilder({ compact: true, describeCron: false });
    expectSlotRendered(compact.container, cronBuilderTheme.presetCardCompact);

    const active = renderBuilder({ value: "*/5 * * * *", describeCron: false });
    expectSlotRendered(active.container, cronBuilderTheme.everyToggleActive);

    const disabled = renderBuilder({ disabled: true, describeCron: false });
    expectSlotRendered(
      disabled.container,
      `${cronBuilderTheme.root} ${cronBuilderTheme.rootDisabled}`
    );

    const readOnly = renderBuilder({
      isReadOnlyOperation: true,
      label: "Schedule",
      value: "0 9 * * *",
      describeCron: true,
    });
    expectSlotRendered(readOnly.container, cronBuilderTheme.readonlyGroup);
    expectSlotRendered(readOnly.container, cronBuilderTheme.readonlyLabel);
    expectSlotRendered(readOnly.container, cronBuilderTheme.readonlyCode);
    expectSlotRendered(readOnly.container, cronBuilderTheme.readonlyDescription);

    const accumulated = renderBuilder({
      multiple: true,
      value: "0 14 * * *;0 9 * * *",
      describeCron: false,
    });
    expectSlotRendered(accumulated.container, cronBuilderTheme.accumulatedList);
    expectSlotRendered(accumulated.container, cronBuilderTheme.accumulatedRow);
    expectSlotRendered(accumulated.container, cronBuilderTheme.accumulatedIconWrap);
    expectSlotRendered(accumulated.container, cronBuilderTheme.accumulatedReadable);
    expectSlotRendered(accumulated.container, cronBuilderTheme.accumulatedControls);
  });

  it("documents the entry and component contracts in the READMEs and stories", () => {
    const entryReadme = read("src/cron/README.md");
    for (const token of [
      "DecafCronBuilder",
      "DecafCronSelectorField",
      "registerCronComponents",
      "optional peer",
      "cronstrue/i18n",
      "Gotchas",
    ]) {
      expect([token, entryReadme.includes(token)]).toEqual([token, true]);
    }
    for (const [readme, extra] of [
      ["src/cron/components/cron-builder/README.md", "half-hour-step.ts"],
      ["src/cron/components/cron-selector-field/README.md", "showSelector"],
    ] as const) {
      const content = read(readme);
      for (const token of ["Consumer API", "Behavior contracts", "Gotchas (do not regress)", "Testing"]) {
        expect([readme, token, content.includes(token)]).toEqual([readme, token, true]);
      }
      expect([readme, extra, content.includes(extra)]).toEqual([readme, extra, true]);
    }
    const selectorStories = read(
      "src/cron/components/cron-selector-field/DecafCronSelectorField.stories.tsx"
    );
    for (const story of [
      "Default",
      "WithValue",
      "DescribeCronEnabled",
      "Optional",
      "ReadOnly",
      "LimitedOptions",
      "States",
      "AlwaysOpen",
      "ThemeOverride",
      "DarkMode",
    ]) {
      expect([story, new RegExp(`export const ${story}\\b`).test(selectorStories)]).toEqual([
        story,
        true,
      ]);
    }
  });

  it("copies the current expression flashes the copied label and logs a copy failure", async () => {
    const copySpy = jest.spyOn(helpers, "copyToClipboard").mockResolvedValue(undefined);
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    jest.useFakeTimers();
    try {
      const { container } = renderBuilder({ describeCron: false });
      const copyButton = within(container).getByRole("button", { name: "Copy" });
      fireEvent.click(copyButton);
      await act(async () => {
        await Promise.resolve();
      });
      expect(copySpy).toHaveBeenCalledWith("0 9 * * *");
      expect(within(container).getByRole("button", { name: "Copied!" })).toBeInTheDocument();

      await act(async () => {
        jest.advanceTimersByTime(1500);
      });
      expect(within(container).getByRole("button", { name: "Copy" })).toBeInTheDocument();

      copySpy.mockRejectedValueOnce(new Error("copy failed"));
      fireEvent.click(within(container).getByRole("button", { name: "Copy" }));
      await act(async () => {
        await Promise.resolve();
      });
      expect(errorSpy).toHaveBeenCalledWith("copy failed");
    } finally {
      jest.useRealTimers();
    }
  });
});
