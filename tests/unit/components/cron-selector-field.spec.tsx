/**
 * @module tests/unit/components/cron-selector-field.spec
 * @description Proves the `DecafCronSelectorField` contract: entry surface, folder/theme/
 * README/stories, theme override and every theme slot, StrictMode and server rendering without
 * `forwardRef`, registration, wrapper classes, toggle/clear rules, showSelector, forwarding to
 * the builder, form control binding and validation, and read-only/update behavior.
 */
import React, { StrictMode } from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import type { KeyValue } from "../../../src/lib/engine/types";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxFormControl, RgxFormGroup } from "../../../src/lib/engine/form-controls";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafCrudForm } from "../../../src/lib/components/crud-form/DecafCrudForm";
import { cronBuilderTheme } from "../../../src/cron/components/cron-builder/theme";
import * as cronEntry from "../../../src/cron";
import {
  DecafCronSelectorField,
  cronSelectorFieldTheme,
  registerCronComponents,
  type DecafCronSelectorFieldProps,
  type ICronSelectorFieldTheme,
} from "../../../src/cron";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function normalizedClasses(classes: string): string {
  return classes.split(/\s+/).filter(Boolean).sort().join(" ");
}

function slot(root: HTMLElement, classes: string): HTMLElement | null {
  const target = normalizedClasses(classes);
  return (
    Array.from(root.querySelectorAll<HTMLElement>("*")).find(
      (element) => normalizedClasses(element.getAttribute("class") ?? "") === target
    ) ?? null
  );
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

function rawInput(container: HTMLElement, field: string): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>(
    `input[id^="cron-builder-${field}-"]`
  );
  if (!input) throw new Error(`raw ${field} input not found`);
  return input;
}

function expressionText(container: HTMLElement): string {
  return slot(container, cronBuilderTheme.expressionCode)?.textContent?.trim() ?? "";
}

function builderRoot(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[role="group"]');
}

function toggleButton(container: HTMLElement): HTMLButtonElement | null {
  return container.querySelector<HTMLButtonElement>(
    "button.dcf-cron-selector-toggle"
  );
}

function clearButton(container: HTMLElement): HTMLButtonElement | null {
  return container.querySelector<HTMLButtonElement>(
    "button.dcf-cron-selector-clear"
  );
}

function renderField(
  props: DecafCronSelectorFieldProps,
  translate: RgxTranslateService = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafCronSelectorFieldProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafCronSelectorField {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCronSelectorFieldProps) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function buildField(
  overrides: {
    allowEmpty?: boolean;
    required?: boolean;
    value?: string;
    operation?: string;
    collapsable?: boolean;
    describeCron?: boolean;
    label?: string;
    className?: string;
    multiple?: boolean;
    extra?: Partial<DecafCronSelectorFieldProps>;
  } = {}
) {
  const control = new RgxFormControl(overrides.value, {
    validators: [requiredValidator],
  });
  const group = new RgxFormGroup({ cronExpression: control });
  const props: DecafCronSelectorFieldProps = {
    operation: overrides.operation ?? OperationKeys.CREATE,
    name: "cronExpression",
    path: "cronExpression",
    label: overrides.label ?? "Schedule",
    required: overrides.required ?? true,
    allowEmpty: overrides.allowEmpty ?? true,
    collapsable: overrides.collapsable ?? true,
    describeCron: overrides.describeCron ?? false,
    formGroup: group,
    formControl: control,
    ...(overrides.className !== undefined ? { className: overrides.className } : {}),
    ...(overrides.multiple !== undefined ? { multiple: overrides.multiple } : {}),
    ...(overrides.extra ?? {}),
  };
  return { control, group, props };
}

describe("DecafCronSelectorField", () => {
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

  it("exports DecafCronSelectorField without the removed selector field aliases", () => {
    expect(typeof cronEntry.DecafCronSelectorField).toBe("function");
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
    ];
    for (const name of removed) {
      expect([name, (cronEntry as Record<string, unknown>)[name]]).toEqual([name, undefined]);
    }
  });

  it("ships the component folder with a type-only theme, README and stories", () => {
    const folder = path.resolve(
      __dirname,
      "../../../src/cron/components/cron-selector-field"
    );
    for (const file of [
      "DecafCronSelectorField.tsx",
      "theme.ts",
      "README.md",
      "DecafCronSelectorField.stories.tsx",
    ]) {
      expect([file, fs.existsSync(path.join(folder, file))]).toEqual([file, true]);
    }
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(themeSource).not.toMatch(/^\s*import\s+(?!type)/m);
    expect(Object.keys(cronSelectorFieldTheme)).toHaveLength(6);
    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafCronSelectorField.stories.tsx"),
      "utf8"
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
      expect([story, new RegExp(`export const ${story}\\b`).test(storiesSource)]).toEqual([
        story,
        true,
      ]);
    }
    expect(fs.readFileSync(path.join(folder, "README.md"), "utf8")).toContain(
      "Gotchas (do not regress)"
    );
  });

  it("merges the theme override into every active slot", () => {
    const run = (overrides: Parameters<typeof buildField>[0]) => {
      const { control, group, props } = buildField(overrides);
      const translate = new RgxTranslateService("en", "en");
      const wrap = (next: DecafCronSelectorFieldProps) => (
        <RgxServicesProvider translateService={translate}>
          <DecafCronSelectorField {...next} />
        </RgxServicesProvider>
      );
      const rendered = render(wrap(props));
      expectThemeOverrideRendered<ICronSelectorFieldTheme>({
        theme: cronSelectorFieldTheme,
        rerender: (theme) =>
          rendered.rerender(
            wrap({ ...props, formGroup: group, formControl: control, theme })
          ),
        container: rendered.container,
      });
    };
    run({ allowEmpty: false, required: true });
    run({ collapsable: false, required: false });
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", () => {
    const source = read(
      "src/cron/components/cron-selector-field/DecafCronSelectorField.tsx"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");

    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafCronSelectorField
            name="schedule"
            label="Schedule"
            required
            allowEmpty={false}
            describeCron={false}
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strict.container.querySelector(".dcf-cron-selector-field")).toBeTruthy();
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafCronSelectorField
          name="schedule"
          label="Schedule"
          required
          allowEmpty={false}
          describeCron={false}
        />
      );
      expect(html).toContain("dcf-cron-selector-field");
      expect(html).toContain("Schedule");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("registers ngx-decaf-cron-selector-field as field idempotently without import side effects", () => {
    expect(() =>
      RgxRenderingEngine.components("ngx-decaf-cron-selector-field")
    ).toThrow();
    expect(() => registerCronComponents()).not.toThrow();
    const entry = RgxRenderingEngine.components("ngx-decaf-cron-selector-field");
    expect(entry.component).toBe(DecafCronSelectorField);
    expect(entry.kind).toBe("field");
    expect(() => registerCronComponents()).not.toThrow();
    expect(
      RgxRenderingEngine.components("ngx-decaf-cron-selector-field").component
    ).toBe(DecafCronSelectorField);
  });

  it("renders the field wrapper with the operation and caller classes from the common props", () => {
    const { group, control } = buildField({
      className: "caller-class",
      operation: OperationKeys.CREATE,
      extra: { uid: "cron-uid", locale: "en", enableDarkMode: true },
    });
    const { container } = renderField({
      operation: OperationKeys.CREATE,
      name: "cronExpression",
      path: "cronExpression",
      label: "Schedule",
      required: true,
      allowEmpty: false,
      formGroup: group,
      formControl: control,
      className: "caller-class",
      uid: "cron-uid",
      locale: "en",
      enableDarkMode: true,
    });
    const root = container.querySelector(".dcf-cron-selector-field") as HTMLElement;
    expect(root).toBeTruthy();
    for (const token of cronSelectorFieldTheme.field.split(" ")) {
      expect([token, root.classList.contains(token)]).toEqual([token, true]);
    }
    expect(root.classList.contains(OperationKeys.CREATE)).toBe(true);
    expect(root.classList.contains("caller-class")).toBe(true);
  });

  it("shows the eye button and hides the builder when no value is set", () => {
    const { control, group, props } = buildField({ allowEmpty: true, required: true });
    const { container } = renderField(props);
    expect(toggleButton(container)?.getAttribute("aria-label")).toContain("Enable schedule");
    expect(builderRoot(container)).toBeNull();
    expect(control.value).toBe("0 9 * * *");
    expect(group.get("cronExpression")?.value).toBe("0 9 * * *");
  });

  it("forces the builder open and hides the toggle when required and not allowEmpty", () => {
    const { group, control } = buildField({ allowEmpty: false, required: true });
    const { container } = renderField({
      ...buildField({ allowEmpty: false, required: true }).props,
      formGroup: group,
      formControl: control,
    });
    expect(toggleButton(container)).toBeNull();
    expect(builderRoot(container)).toBeTruthy();
  });

  it("opens the builder and keeps a saved value on a non-required field", () => {
    const { control, props } = buildField({
      allowEmpty: false,
      required: false,
      value: "0 7 * * *",
    });
    const { container } = renderField(props);
    expect(builderRoot(container)).toBeTruthy();
    expect(control.value).toBe("0 7 * * *");
    expect(clearButton(container)).toBeTruthy();
    expect(
      (container.querySelector(".dcf-cron-selector-field") as HTMLElement).getAttribute(
        "data-show-selector"
      )
    ).toBe("true");
  });

  it("reveals the builder and seeds the default cron on toggle and keeps a required value when closed", () => {
    const { control, props } = buildField({ allowEmpty: true, required: true });
    const { container } = renderField(props);
    expect(builderRoot(container)).toBeNull();

    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    expect(builderRoot(container)).toBeTruthy();
    expect(toggleButton(container)?.getAttribute("aria-label")).toContain(
      "Close schedule"
    );
    expect(control.value).toBe("0 9 * * *");

    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    expect(builderRoot(container)).toBeNull();
    expect(control.value).toBe("0 9 * * *");
  });

  it("names the toggle after what it does", () => {
    const { props } = buildField({ allowEmpty: true, required: false });
    const { container } = renderField(props);
    expect(toggleButton(container)?.getAttribute("aria-label")).toBe(
      "Enable schedule"
    );
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    expect(toggleButton(container)?.getAttribute("aria-label")).toBe(
      "Close schedule"
    );
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    expect(toggleButton(container)?.getAttribute("aria-label")).toBe(
      "Enable schedule"
    );
  });

  it("clears the value when toggled off on a non-required field", () => {
    const { control, props } = buildField({ allowEmpty: true, required: false });
    const { container } = renderField(props);
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    fireEvent.change(rawInput(container, "hour"), { target: { value: "8" } });
    expect(control.value).toBe("0 8 * * *");
    expect(toggleButton(container)).toBeNull();
    expect(clearButton(container)).toBeTruthy();

    fireEvent.click(clearButton(container) as HTMLButtonElement);
    expect(control.value).toBe("");
    expect(expressionText(container)).toBe("-");
    expect(toggleButton(container)?.getAttribute("aria-label")).toBe(
      "Close schedule"
    );
  });

  it("forwards describeCron hide flags compact hideFields and multiple to the child builder", () => {
    const { group, control, props } = buildField({
      allowEmpty: false,
      required: true,
      describeCron: true,
      extra: {
        hideDaily: true,
        hideInterval: true,
        hideWeekly: true,
        hideFields: true,
        compact: true,
        multiple: false,
      },
    });
    const { container, rerender } = renderField(props);
    expect(container.textContent).not.toContain("Quick presets");
    expect(within(container).queryByRole("button", { name: "Every" })).toBeNull();
    expect(container.textContent).not.toContain("Daily at");
    expect(container.textContent).not.toContain("Weekdays");
    expect(container.querySelector('input[id^="cron-builder-"]')).toBeNull();
    expect(within(container).queryByRole("button", { name: "Add another" })).toBeNull();
    expect(slot(container, cronBuilderTheme.description)).toBeTruthy();

    rerender({ ...props, formGroup: group, formControl: control, multiple: true });
    expect(within(container).getByRole("button", { name: "Add another" })).toBeTruthy();
  });

  it("updates the bound form control through the builder and ignores changes when read-only", () => {
    const onValueChange = jest.fn();
    const { control, props } = buildField({
      allowEmpty: false,
      required: true,
      extra: { onValueChange },
    });
    const { container, rerender } = renderField(props);
    fireEvent.change(rawInput(container, "hour"), { target: { value: "8" } });
    expect(control.value).toBe("0 8 * * *");
    expect(onValueChange).toHaveBeenLastCalledWith("0 8 * * *");

    act(() => {
      control.setValue("0 7 * * *");
    });
    onValueChange.mockClear();
    rerender({ ...props, operation: OperationKeys.READ });
    expect(container.querySelector('input[id^="cron-builder-"]')).toBeNull();
    expect(control.value).toBe("0 7 * * *");
    expect(container.textContent).toContain("0 7 * * *");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps an optional collapsed field empty instead of falling back to default cron", () => {
    const { control, props } = buildField({ allowEmpty: true, required: false });
    const { container } = renderField(props);
    expect(builderRoot(container)).toBeNull();
    expect(control.value).toBeFalsy();
    expect(control.value).not.toBe("0 9 * * *");
    expect(container.textContent).not.toContain("0 9 * * *");
  });

  it("opens the builder blank on create when not required", () => {
    const { control, props } = buildField({
      required: false,
      collapsable: false,
    });
    const { container } = renderField(props);
    expect(builderRoot(container)).toBeTruthy();
    expect(control.value).toBeFalsy();
    expect(control.value).not.toBe("0 9 * * *");
    expect(container.textContent).not.toContain("0 9 * * *");
    expect(expressionText(container)).toBe("-");
  });

  it("computes showSelector from allowEmpty and the current value", () => {
    const requiredField = buildField({ allowEmpty: false, required: true });
    const requiredRender = renderField(requiredField.props);
    const requiredRoot = requiredRender.container.querySelector(
      ".dcf-cron-selector-field"
    ) as HTMLElement;
    expect(requiredRoot.getAttribute("data-show-selector")).toBe("true");

    const optionalField = buildField({ allowEmpty: true, required: false });
    const { container } = renderField(optionalField.props);
    const root = () => container.querySelector(".dcf-cron-selector-field") as HTMLElement;
    expect(root().getAttribute("data-show-selector")).toBe("false");
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    fireEvent.change(rawInput(container, "hour"), { target: { value: "5" } });
    expect(root().getAttribute("data-show-selector")).toBe("true");

    const optionalNotAllow = buildField({ allowEmpty: false, required: false });
    const notAllow = renderField(optionalNotAllow.props);
    expect(
      (notAllow.container.querySelector(".dcf-cron-selector-field") as HTMLElement).getAttribute(
        "data-show-selector"
      )
    ).toBe("false");
  });

  it("keeps required validation visible when the closed field is empty and blocks submit", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { control, group, props } = buildField({
      allowEmpty: true,
      required: false,
    });
    const { container } = renderField(props, translate);
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    act(() => {
      control.markAsTouched();
    });

    expect(control.errors).toHaveProperty("required");
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.textContent ?? "").toMatch(/required/i);

    const onSubmit = jest.fn();
    const onSubmitInvalid = jest.fn();
    const formRender = render(
      <RgxServicesProvider translateService={translate}>
        <DecafCrudForm
          formGroup={group}
          operation={OperationKeys.CREATE}
          onSubmit={onSubmit}
          onSubmitInvalid={onSubmitInvalid}
        />
      </RgxServicesProvider>
    );
    fireEvent.submit(formRender.getByTestId("crud-form"));
    await waitFor(() => expect(onSubmitInvalid).toHaveBeenCalled());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(control.errors).toHaveProperty("required");
  });

  it("sets a default cron when opened and lets the form submit", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { control, group, props } = buildField({
      allowEmpty: true,
      required: true,
    });
    const { container } = renderField(props, translate);
    fireEvent.click(toggleButton(container) as HTMLButtonElement);
    expect(control.value).toBe("0 9 * * *");
    expect(builderRoot(container)).toBeTruthy();

    fireEvent.change(rawInput(container, "hour"), { target: { value: "8" } });
    expect(control.value).toBe("0 8 * * *");

    const onSubmit = jest.fn();
    const formRender = render(
      <RgxServicesProvider translateService={translate}>
        <DecafCrudForm
          formGroup={group}
          operation={OperationKeys.CREATE}
          onSubmit={onSubmit}
        />
      </RgxServicesProvider>
    );
    fireEvent.submit(formRender.getByTestId("crud-form"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as { data: { cronExpression: string } };
    expect(payload.data.cronExpression).toBe("0 8 * * *");
  });

  it("opens read-only fields blank and does not seed the default cron on update", () => {
    const readField = buildField({
      operation: OperationKeys.READ,
      collapsable: false,
      describeCron: true,
      required: true,
    });
    const readRender = renderField(readField.props);
    expect(readField.control.value).toBeFalsy();
    expect(builderRoot(readRender.container)).toBeTruthy();
    expect(readRender.container.textContent).not.toContain("0 9 * * *");
    expect(readRender.container.querySelector(".dcf-cron-selector-toggle")).toBeNull();
    expect(readRender.container.querySelector(".dcf-cron-selector-clear")).toBeNull();
    expect(readRender.container.querySelector('[role="alert"]')).toBeNull();

    const updateField = buildField({
      operation: OperationKeys.UPDATE,
      required: true,
      allowEmpty: false,
    });
    const updateRender = renderField(updateField.props);
    expect(updateField.control.value).toBeFalsy();
    expect(builderRoot(updateRender.container)).toBeTruthy();
    expect(updateRender.container.textContent).not.toContain("0 9 * * *");
  });

  it("clears an optional value and recreates the builder when not collapsable", () => {
    const { control, props } = buildField({
      required: false,
      collapsable: false,
      value: "0 7 * * *",
    });
    const { container } = renderField(props);
    expect(container.querySelector(".dcf-cron-selector-toggle")).toBeNull();
    expect(clearButton(container)?.getAttribute("aria-label")).toBe(
      "Clear schedule"
    );
    const beforeInput = rawInput(container, "hour");
    expect(beforeInput.value).toBe("7");

    fireEvent.click(clearButton(container) as HTMLButtonElement);
    expect(control.value).toBe("");
    const afterInput = rawInput(container, "hour");
    expect(afterInput).not.toBe(beforeInput);
    expect(afterInput.value).toBe("");
    expect(expressionText(container)).toBe("-");

    const ptField = buildField({
      required: false,
      collapsable: false,
      value: "0 7 * * *",
    });
    const ptRender = renderField(
      ptField.props,
      new RgxTranslateService("pt", "pt")
    );
    expect(clearButton(ptRender.container)?.getAttribute("aria-label")).toBe(
      "Limpar agendamento"
    );
  });

  it("applies labelFixed to the label only when not collapsable", () => {
    const fixedField = buildField({ collapsable: false, required: false });
    const fixedRender = renderField(fixedField.props);
    const fixedLabel = fixedRender.container.querySelector("span") as HTMLElement;
    for (const token of `${cronSelectorFieldTheme.label} ${cronSelectorFieldTheme.labelFixed}`.split(
      " "
    )) {
      expect([token, fixedLabel.classList.contains(token)]).toEqual([token, true]);
    }

    const collapsableField = buildField({ collapsable: true, required: false });
    const collapsableRender = renderField(collapsableField.props);
    const label = collapsableRender.container.querySelector("span") as HTMLElement;
    for (const token of cronSelectorFieldTheme.label.split(" ")) {
      expect([token, label.classList.contains(token)]).toEqual([token, true]);
    }
    for (const token of cronSelectorFieldTheme.labelFixed.split(" ")) {
      expect([token, label.classList.contains(token)]).toEqual([token, false]);
    }
  });

  it("renders the field wrapper header label required-mark and body theme slots", () => {
    const { props } = buildField({ allowEmpty: false, required: true });
    const { container } = renderField(props);
    expectSlotRendered(
      container,
      `${cronSelectorFieldTheme.field} ${OperationKeys.CREATE}`
    );
    expectSlotRendered(container, cronSelectorFieldTheme.header);
    expectSlotRendered(container, cronSelectorFieldTheme.label);
    expectSlotRendered(container, cronSelectorFieldTheme.requiredMark);
    expectSlotRendered(container, cronSelectorFieldTheme.body);
  });
});
