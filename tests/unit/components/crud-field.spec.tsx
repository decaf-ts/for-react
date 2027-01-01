/**
 * @module tests/unit/components/crud-field.spec
 * @description Proves the `DecafCrudField` contract: folder/theme/story/callbacks, type
 * dispatch with shared props, control resolution and value/dirty sync, options pipeline and
 * resolver handling, option row normalization and string sources, error/helper linking and
 * visibility/checkbox seeding/theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader, getLocaleContextByKey } from "../../../src/lib/i18n/Loader";
import {
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository } from "../../../src/lib/engine/types";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { FixtureModel } from "../engine/support/renderer-fixtures";
import {
  DecafCrudField,
  type DecafCrudFieldProps,
} from "../../../src/lib/components/crud-field/DecafCrudField";
import { crudFieldTheme } from "../../../src/lib/components/crud-field/theme";
import { createRgxFieldOptionsStore } from "../../../src/lib/components/crud-form/field-options-store";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function minLengthValidator(control: { value: unknown }) {
  return String(control.value ?? "").length >= 5 ? null : { minlength: true };
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderField(
  props: DecafCrudFieldProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafCrudFieldProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafCrudField {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCrudFieldProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function optionTexts(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("[role='option']")).map(
    (row) => row.textContent?.trim() ?? ""
  );
}

const SELECT_OPTIONS = [
  { value: "1", text: "Option 1" },
  { value: "2", text: "Option 2" },
];

describe("DecafCrudField", () => {
  let repository: DecafRepository<FixtureModel>;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "crud-field-spec",
    });
    repository = getModelAndRepository("FixtureModel")!
      .repository as DecafRepository<FixtureModel>;
    await repository.create(new FixtureModel({ id: 101, name: "seeded-101" }));
    await repository.create(new FixtureModel({ id: 102, name: "seeded-102" }));
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        errors: {
          required: "Required field",
          minlength: "Too short",
          email: "Invalid email",
        },
        "component.crud_field.helper": "Helpful hint",
        "component.select.no_selection": "No selection",
        "employee.occupation.options.plain": "Translated option",
        "custom.options.all": "All options",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme story and registration with the door props and callbacks", () => {
    for (const file of [
      "src/lib/components/crud-field/DecafCrudField.tsx",
      "src/lib/components/crud-field/theme.ts",
      "src/lib/components/crud-field/README.md",
      "src/lib/components/crud-field/DecafCrudField.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/crud-field/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(crudFieldTheme.field).toBe("dcf-crud-field");
    expect(crudFieldTheme.helper).toContain("dcf-input-helper");
    expect(read("src/lib/components/crud-field/theme.ts")).toContain("ICrudFieldTheme");
    const story = read("src/lib/components/crud-field/DecafCrudField.stories.tsx");
    for (const name of [
      "Default",
      "Types",
      "States",
      "TextField",
      "NumberField",
      "PasswordField",
      "TextareaField",
      "RadioField",
      "SelectField",
      "MultiSelectField",
      "FileField",
      "FileUploadField",
      "Disabled",
      "ValidationError",
      "ValidationMessage",
      "ErrorPrefix",
      "OptionSources",
      "OptionsMapper",
      "ThemeOverride",
      "DarkMode",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read("src/lib/components/crud-field/DecafCrudField.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const control = new RgxFormControl("");
    const group = new RgxFormGroup({ name: control });
    const { container } = renderField({
      name: "name",
      formGroup: group,
      formControl: control,
      onInput,
      onChange,
      onBlur,
      onFocus,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "a" } });
    fireEvent.change(input, { target: { value: "b" } });
    fireEvent.blur(input);
    fireEvent.focus(input);
    expect(onInput).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
  });

  it("dispatches every type to its element and forwards the shared props", () => {
    const base = { label: "Shared label", required: true, name: "shared" };
    const text = renderField({ ...base, type: "text", className: "custom-input" });
    const input = text.container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("text");
    expect(input.name).toBe("shared");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.className).toContain("custom-input");
    expect(text.container.textContent).toContain("Shared label");

    const pin = renderField({ ...base, type: "pin", length: 4 });
    expect(pin.container.querySelectorAll("input")).toHaveLength(4);

    const password = renderField({ ...base, type: "password" });
    expect(password.container.querySelector("input[type='password']")).toBeTruthy();

    const textarea = renderField({ ...base, type: "textarea" });
    expect(textarea.container.querySelector("textarea")).toBeTruthy();

    const radio = renderField({
      ...base,
      type: "radio",
      options: SELECT_OPTIONS,
      translatable: false,
    });
    expect(radio.container.querySelectorAll("input[type='radio']")).toHaveLength(2);

    const select = renderField({
      ...base,
      type: "select",
      options: SELECT_OPTIONS,
      translatable: false,
    });
    const selectTrigger = select.container.querySelector("[role='combobox']") as HTMLElement;
    expect(selectTrigger).toBeTruthy();
    fireEvent.click(selectTrigger);
    expect(
      select.container.querySelector("[role='listbox']")?.getAttribute("aria-multiselectable")
    ).toBeNull();

    const multi = renderField({
      ...base,
      type: "select",
      multiple: true,
      options: SELECT_OPTIONS,
      translatable: false,
    });
    const multiTrigger = multi.container.querySelector("[role='combobox']") as HTMLElement;
    fireEvent.click(multiTrigger);
    expect(
      multi.container.querySelector("[role='listbox']")?.getAttribute("aria-multiselectable")
    ).toBe("true");

    const fileSingle = renderField({ ...base, type: "file", accept: ["application/pdf"] });
    const singleInput = fileSingle.container.querySelector("input[type='file']") as HTMLInputElement;
    expect(singleInput.multiple).toBe(false);
    expect(singleInput.getAttribute("accept")).toContain("application/pdf");

    const fileMulti = renderField({ ...base, type: "file", multiple: true });
    const multiFile = fileMulti.container.querySelector("input[type='file']") as HTMLInputElement;
    expect(multiFile.multiple).toBe(true);
    expect(multiFile.getAttribute("accept")).toContain("image/*");

    const checkbox = renderField({ ...base, type: "checkbox", switcher: true });
    expect(checkbox.container.querySelector("input[type='checkbox']")).toBeTruthy();
    expect(
      checkbox.container.querySelector("input[type='checkbox']")?.closest("label")
    ).toBeTruthy();
  });

  it("resolves the control from the session group or parent form and syncs value and dirty state", () => {
    const control = new RgxFormControl("Initial");
    const group = new RgxFormGroup({ username: control });
    const emit = jest.fn();
    const node = {
      emit,
      session: { formGroup: group },
    } as unknown as IRgxNode;
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const { container } = renderField({
      name: "username",
      node,
      onInput,
      onChange,
      onBlur,
    });
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("Initial");
    fireEvent.input(input, { target: { value: "Changed" } });
    expect(control.value).toBe("Changed");
    expect(control.dirty).toBe(true);
    expect(onInput).toHaveBeenCalledWith(
      expect.objectContaining({ value: "Changed" })
    );
    expect(emit).toHaveBeenCalledWith("inputEvent", expect.objectContaining({ value: "Changed" }));
    fireEvent.blur(input);
    expect(control.touched).toBe(true);
    expect(onBlur).toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith("blurEvent", expect.anything());

    const parentControl = new RgxFormControl("Parent");
    const parentGroup = new RgxFormGroup({ username: parentControl });
    const fromParent = renderField({
      name: "username",
      parentForm: parentGroup,
    });
    expect((fromParent.container.querySelector("input") as HTMLInputElement).value).toBe(
      "Parent"
    );
  });

  it("runs the options pipeline once per new source and falls back on rejection", async () => {
    const translate = new RgxTranslateService("en", "en");
    const resolver = jest.fn(async () => [{ value: "x", text: "X" }]);
    const control = new RgxFormControl("");
    const group = new RgxFormGroup({ category: control });
    const first = renderField(
      {
        name: "category",
        type: "select",
        formGroup: group,
        formControl: control,
        options: resolver,
        translatable: false,
      },
      translate
    );
    await waitFor(() => {
      const listbox = first.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(first.container.querySelector("[role='combobox']")!);
      expect(optionTexts(first.container)).toEqual(["No selection", "X"]);
    });
    expect(resolver).toHaveBeenCalledTimes(1);
    const baseSelect: DecafCrudFieldProps = {
      name: "category",
      type: "select",
      formGroup: group,
      formControl: control,
      translatable: false,
    };
    first.rerender({ ...baseSelect, options: resolver });
    expect(resolver).toHaveBeenCalledTimes(1);
    const secondResolver = jest.fn(async () => [{ value: "y", text: "Y" }]);
    first.rerender({ ...baseSelect, options: secondResolver });
    await waitFor(() => expect(secondResolver).toHaveBeenCalledTimes(1));

    const store = createRgxFieldOptionsStore();
    store.set("category", () => Promise.reject(new Error("no options")));
    const rejected = renderField(
      {
        name: "category",
        type: "select",
        options: [
          { value: "f", text: "Fallback" },
        ],
        fieldOptionsRegistry: store,
        translatable: false,
      },
      translate
    );
    await waitFor(() => {
      const listbox = rejected.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(rejected.container.querySelector("[role='combobox']")!);
      expect(optionTexts(rejected.container)).toEqual(["Fallback"]);
    });

    const syncThrow = createRgxFieldOptionsStore();
    syncThrow.set("category", () => {
      throw new Error("sync failure");
    });
    const thrown = renderField(
      {
        name: "category",
        type: "select",
        options: [{ value: "f", text: "Fallback" }],
        fieldOptionsRegistry: syncThrow,
        translatable: false,
      },
      translate
    );
    await waitFor(() => {
      expect(thrown.container.querySelector("[role='combobox']")).toBeTruthy();
    });

    const nonArray = renderField(
      {
        name: "category",
        type: "select",
        options: (() => "not-array") as never,
        fieldOptionsRegistry: createRgxFieldOptionsStore(),
        translatable: false,
      },
      translate
    );
    expect(nonArray.container.querySelector("[role='combobox']")).toBeTruthy();

    const repoField = renderField(
      {
        name: "category",
        type: "select",
        options: (() => FixtureModel) as never,
        translatable: false,
      },
      translate
    );
    await waitFor(() => {
      const listbox = repoField.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(repoField.container.querySelector("[role='combobox']")!);
      expect(optionTexts(repoField.container)).toEqual(["No selection", "102", "101"]);
    });
  });

  it("maps translates strips and normalizes option rows and handles string sources", async () => {
    const derivedKey = getLocaleContextByKey(
      "employee.occupation.options",
      "Plain"
    );
    expect(derivedKey).toBe("employee.occupation.options.plain");
    const mapped = renderField({
      name: "role",
      type: "radio",
      label: "employee.occupation.label",
      optionsMapper: (option) => ({
        value: option["id"] as string,
        text: option["name"] as string,
        disabled: Boolean(option["disabled"]),
      }),
      options: [
        { id: "1", name: "<b>Plain</b>", disabled: true },
        { id: "2", name: "custom.options.all" },
      ],
      translatable: true,
    });
    await waitFor(() => {
      const labels = Array.from(mapped.container.querySelectorAll("label")).map(
        (label) => label.textContent?.trim()
      );
      expect(labels.join(" ")).toContain("Translated option");
    });
    expect(mapped.container.textContent).toContain("All options");
    expect(mapped.container.textContent).not.toContain("<b>");
    expect(
      (mapped.container.querySelectorAll("input[type='radio']")[0] as HTMLInputElement).disabled
    ).toBe(true);

    const keyMap = renderField({
      name: "role",
      type: "radio",
      options: [{ id: "1", name: "Mapped" }],
      optionsMapper: { value: "id", text: "name" },
      translatable: false,
    });
    await waitFor(() =>
      expect(keyMap.container.textContent).toContain("Mapped")
    );

    const selectControl = new RgxFormControl("stale");
    const select = renderField({
      name: "role",
      type: "select",
      formControl: selectControl,
      options: SELECT_OPTIONS,
      translatable: false,
    });
    await waitFor(() => {
      const listbox = select.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(select.container.querySelector("[role='combobox']")!);
      const rows = Array.from(select.container.querySelectorAll("[role='option']"));
      expect(rows.length).toBe(3);
    });
    const rows = Array.from(select.container.querySelectorAll("[role='option']"));
    expect(rows[0].textContent?.trim()).toBe("No selection");

    const emptyControl = new RgxFormControl("value");
    renderField({
      name: "empty",
      type: "select",
      formControl: emptyControl,
      options: [],
      translatable: false,
    });
    await waitFor(() => expect(emptyControl.value).toBe(""));

    // string source renders no options and hides the closest .dcf-grid-col column
    const column = document.createElement("div");
    column.className = "dcf-grid-col";
    document.body.appendChild(column);
    const stringField = render(
      <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
        <div className="dcf-grid-col">
          <DecafCrudField
            name="config"
            type="radio"
            options={"some-config-key" as never}
            translatable={false}
          />
        </div>
      </RgxServicesProvider>
    );
    await waitFor(() =>
      expect(
        stringField.container.querySelector(".dcf-grid-col")?.classList.contains("dcf-hidden")
      ).toBe(true)
    );
    const stringInputs = stringField.container.querySelectorAll("input[type='radio']");
    expect(stringInputs).toHaveLength(1);
    expect(stringInputs[0].getAttribute("value")).toBe("");
    column.remove();
  });

  it("renders error and helper together with unique ids and accessible linking", () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator, minLengthValidator],
    });
    control.markAsTouched();
    const group = new RgxFormGroup({ email: control });
    const { container } = renderField({
      name: "email",
      for: "email-field",
      formGroup: group,
      formControl: control,
      helperText: "component.crud_field.helper",
    });
    const input = container.querySelector("input") as HTMLInputElement;
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    const helper = container.querySelector(
      "p[id='email-field-helper']"
    ) as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.id).toBe("email-field-error");
    expect(alert.textContent).toContain("Required field");
    expect(helper.id).toBe("email-field-helper");
    expect(helper.textContent).toBe("Helpful hint");
    expect(input.getAttribute("aria-describedby")).toBe(
      "email-field-error email-field-helper"
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");

    act(() => {
      control.setValue("abc");
    });
    expect(container.querySelector("[role='alert']")?.textContent).toContain("Too short");

    act(() => {
      control.setValue("abcdef");
    });
    expect(container.querySelector("[role='alert']")).toBeNull();
    expect(
      container.querySelector("p[id='email-field-helper']")?.textContent
    ).toBe("Helpful hint");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("keeps the required CREATE checkbox group auto-selection when the field effect runs", () => {
    const control = new RgxFormControl(undefined);
    const group = new RgxFormGroup({ features: control });
    const requiredCheckbox = renderField({
      name: "features",
      type: "checkbox",
      operation: "create",
      required: true,
      formGroup: group,
      formControl: control,
      options: [
        { value: "a", text: "A" },
        { value: "b", text: "B" },
      ],
      translatable: false,
    });
    const boxes = requiredCheckbox.container.querySelectorAll(
      "input[type='checkbox']"
    ) as NodeListOf<HTMLInputElement>;
    expect(boxes[0].checked).toBe(true);
    expect(boxes[1].checked).toBe(false);
    expect(control.value).toEqual(["a"]);
  });

  it("hides from resolved visibility seeds checkbox groups and overrides every theme slot", () => {
    const hidden = renderField({
      name: "secret",
      type: "text",
      visibility: { hidden: true },
    });
    const hiddenWrapper = hidden.container.querySelector(
      "[data-testid='field']"
    ) as HTMLElement;
    expect(hiddenWrapper.hidden).toBe(true);
    expect(hiddenWrapper.classList.contains("dcf-hidden")).toBe(true);
    expect(hiddenWrapper.getAttribute("data-name")).toBe("secret");
    expect(hiddenWrapper.getAttribute("data-type")).toBe("text");

    const authored = renderField({
      name: "authored",
      type: "text",
      hidden: true,
    });
    const authoredWrapper = authored.container.querySelector(
      "[data-testid='field']"
    ) as HTMLElement;
    expect(authoredWrapper.hidden).toBe(false);
    expect(authoredWrapper.classList.contains("dcf-hidden")).toBe(false);

    const control = new RgxFormControl("");
    const group = new RgxFormGroup({ tags: control });
    const checkbox = renderField({
      name: "tags",
      type: "checkbox",
      formGroup: group,
      formControl: control,
      options: [
        { value: "a", text: "A", checked: true },
        { value: "b", text: "B" },
      ],
      translatable: false,
    });
    expect(control.value).toEqual(["a"]);
    const boxes = checkbox.container.querySelectorAll(
      "input[type='checkbox']"
    ) as NodeListOf<HTMLInputElement>;
    expect(boxes[0].checked).toBe(true);
    expect(boxes[1].checked).toBe(false);

    const base: DecafCrudFieldProps = {
      name: "theme-field",
      helperText: "component.crud_field.helper",
    };
    const themed = renderField(base);
    expectThemeOverrideRendered({
      theme: crudFieldTheme,
      container: themed.container,
      rerender: (theme) => themed.rerender({ ...base, theme }),
    });
  });
});
