/**
 * @module tests/unit/components/filter.spec
 * @description Proves the `DecafFilter` contract: folder/theme parity/stories/registration
 * readiness/theme override, the three-step builder and single mode, committed and draft
 * chips with positional removal and resets, suggestion narrowing and the combobox keyboard
 * model, and the submit/sort envelopes with the searchbar-only fallback.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { OrderDirection, index, pk } from "@decaf-ts/core";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafFilter,
  type DecafFilterHandle,
  type DecafFilterProps,
} from "../../../src/lib/components/filter/DecafFilter";
import {
  filterTheme,
  type IFilterTheme,
} from "../../../src/lib/components/filter/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const originalCache = I18nLoader.cache;

@model()
class FilterFixtureModel extends Model {
  @pk({ type: String })
  @required()
  uuid!: string;

  @index()
  @required()
  name!: string;

  @index()
  @required()
  email!: string;

  @index()
  @required()
  contact!: string;

  constructor(args: ModelArg<FilterFixtureModel> = {}) {
    super(args);
  }
}

function fixtureModel(): FilterFixtureModel {
  return new FilterFixtureModel({
    uuid: "u-1",
    name: "Ada",
    email: "a@b.c",
    contact: "x",
  });
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function loadReference(relativePath: string): Record<string, unknown> {
  const source = fs
    .readFileSync(path.join(REFERENCE, relativePath), "utf8")
    .replace(/^import\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

function renderFilter(
  props: DecafFilterProps = {},
  options: { translate?: RgxTranslateService } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafFilterProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafFilter {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafFilterProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function inputEl(container: HTMLElement): HTMLInputElement {
  const element = container.querySelector(
    ".dcf-input input"
  ) as HTMLInputElement | null;
  if (!element) throw new Error("the builder input is not rendered");
  return element;
}

function dropdownEl(container: HTMLElement): HTMLElement {
  const element = container.querySelector(".dcf-dropdown") as HTMLElement | null;
  if (!element) throw new Error(".dcf-dropdown is not rendered");
  return element;
}

function itemTexts(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll(".dcf-dropdown .dcf-item")
  ).map((el) => (el.textContent ?? "").trim());
}

function itemEl(container: HTMLElement, text: string): HTMLElement {
  const element = Array.from(
    container.querySelectorAll(".dcf-dropdown .dcf-item")
  ).find((el) => (el.textContent ?? "").trim() === text) as HTMLElement | undefined;
  if (!element) throw new Error(`dropdown item "${text}" is not rendered`);
  return element;
}

function draftTexts(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll(".dcf-filter-draft")).map((el) =>
    (el.textContent ?? "").trim()
  );
}

function valueChips(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll(".dcf-filter-value")
  ) as HTMLElement[];
}

function commitFilter(
  container: HTMLElement,
  indexValue: string,
  condition: string,
  value: string
): void {
  fireEvent.focus(inputEl(container));
  fireEvent.click(itemEl(container, indexValue));
  fireEvent.click(itemEl(container, condition));
  fireEvent.change(inputEl(container), { target: { value } });
  fireEvent.keyDown(inputEl(container), { key: "Enter" });
}

describe("DecafFilter", () => {
  beforeAll(() => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "filter-spec",
    });
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(en)),
      pt: JSON.parse(JSON.stringify(pt)),
    };
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/filter/DecafFilter.tsx",
      "src/lib/components/filter/theme.ts",
      "src/lib/components/filter/README.md",
      "src/lib/components/filter/DecafFilter.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/filter/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/filter/theme.ts");
    expect(filterTheme).toEqual(reference["filterTheme"]);
    expect(Object.keys(filterTheme)).toHaveLength(17);
    expect(themeSource).toContain("export interface IFilterTheme");

    const story = read("src/lib/components/filter/DecafFilter.stories.tsx");
    for (const name of [
      "Default",
      "States",
      "WithoutModel",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read("src/lib/components/filter/DecafFilter.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    RgxComponentRegistry.registerStrict("ngx-decaf-filter", DecafFilter, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-filter")).toBe(DecafFilter);

    const model = fixtureModel();
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafFilter model={model} />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(strict.container.querySelectorAll(".dcf-filter-component")).toHaveLength(1);
    strict.unmount();

    const markup = renderToStaticMarkup(<DecafFilter />);
    expect(markup).toContain("dcf-filter-component");
    expect(markup).toContain("dcf-searchbar-shell");

    const view = renderFilter({ model });
    fireEvent.focus(inputEl(view.container));
    fireEvent.click(itemEl(view.container, "name"));
    fireEvent.click(itemEl(view.container, "Contains"));
    fireEvent.change(inputEl(view.container), { target: { value: "ab" } });
    fireEvent.keyDown(inputEl(view.container), { key: "Enter" });
    fireEvent.click(itemEl(view.container, "email"));
    expect(draftTexts(view.container)).toEqual(["email"]);
    expect(valueChips(view.container)).toHaveLength(1);
    expect(dropdownEl(view.container).classList.contains("dcf-active")).toBe(true);
    expectThemeOverrideRendered<IFilterTheme>({
      theme: filterTheme,
      rerender: (theme) => view.rerender({ model, theme }),
      container: view.container,
    });
    view.unmount();

    const emptyView = renderFilter({ model });
    fireEvent.focus(inputEl(emptyView.container));
    fireEvent.change(inputEl(emptyView.container), { target: { value: "zzz" } });
    expect(emptyView.container.querySelector(".dcf-dropdown .dcf-empty")).toBeTruthy();
    expectThemeOverrideRendered<IFilterTheme>({
      theme: filterTheme,
      rerender: (theme) => emptyView.rerender({ model, theme }),
      container: emptyView.container,
    });
    emptyView.unmount();
  });

  it("runs the three step builder commits and enforces single mode", () => {
    const onFilter = jest.fn();
    const view = renderFilter({ model: fixtureModel(), onFilter });
    const input = inputEl(view.container);

    fireEvent.focus(input);
    expect(view.container.querySelector(".dcf-dropdown.dcf-active")).toBeTruthy();
    expect(itemTexts(view.container)).toEqual(["uuid", "name", "email", "contact"]);
    expect(input.placeholder).toBe("Filter selection");

    fireEvent.click(itemEl(view.container, "name"));
    expect(draftTexts(view.container)).toEqual(["name"]);
    expect(itemTexts(view.container)).toEqual([
      "Equal",
      "Contains",
      "Not Contains",
      "Greater Than",
      "Less Than",
      "Not Equal",
    ]);
    expect(inputEl(view.container).placeholder).toBe("Filter selection");

    fireEvent.click(itemEl(view.container, "Contains"));
    expect(draftTexts(view.container)).toEqual(["name", "Contains"]);
    expect(dropdownEl(view.container).classList.contains("dcf-active")).toBe(false);
    expect(inputEl(view.container).placeholder).toBe("Type value");
    fireEvent.focus(inputEl(view.container));
    expect(itemTexts(view.container)).toEqual([]);

    fireEvent.change(inputEl(view.container), { target: { value: "ab" } });
    expect(onFilter).not.toHaveBeenCalled();
    fireEvent.keyDown(inputEl(view.container), { key: "Enter" });
    expect(draftTexts(view.container)).toEqual([]);
    const chips = valueChips(view.container);
    expect(chips).toHaveLength(1);
    expect(chips[0].textContent).toContain("ab");
    expect(inputEl(view.container).value).toBe("");
    expect(inputEl(view.container).placeholder).toBe("Filter selection");
    expect(document.activeElement).toBe(inputEl(view.container));

    fireEvent.keyDown(inputEl(view.container), { key: "Enter" });
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0]).toEqual({
      query: [{ index: "name", condition: "Contains", value: "ab" }],
      sort: { value: "uuid", direction: "asc" },
    });
    expect(document.activeElement).not.toBe(inputEl(view.container));
    view.unmount();

    const singleHandle = React.createRef<DecafFilterHandle>();
    const single = renderFilter({
      model: fixtureModel(),
      multiple: false,
      onFilter,
      ref: singleHandle,
    });
    onFilter.mockClear();
    commitFilter(single.container, "name", "Contains", "ab");
    expect(valueChips(single.container)).toHaveLength(1);
    expect(inputEl(single.container).disabled).toBe(true);
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toEqual([
      { index: "name", condition: "Contains", value: "ab" },
    ]);

    act(() => {
      singleHandle.current?.selectOption("email");
    });
    expect(valueChips(single.container)).toHaveLength(1);
    expect(draftTexts(single.container)).toEqual([]);
    expect(itemTexts(single.container)).toEqual([]);

    act(() => {
      singleHandle.current?.selectOption("name");
    });
    expect(valueChips(single.container)).toHaveLength(1);
    expect(draftTexts(single.container)).toEqual([]);
    expect(itemTexts(single.container)).toEqual([]);

    act(() => {
      singleHandle.current?.reset(false);
    });
    expect(inputEl(single.container).disabled).toBe(false);
    expect(valueChips(single.container)).toHaveLength(0);
    single.unmount();
  });

  it("renders committed and draft chips removes positionally and resets", () => {
    jest.useFakeTimers();
    const onFilter = jest.fn();
    const handle = React.createRef<DecafFilterHandle>();
    const view = renderFilter({ model: fixtureModel(), onFilter, ref: handle });

    commitFilter(view.container, "name", "Contains", "x");
    commitFilter(view.container, "email", "Equal", "x");
    expect(view.container.querySelectorAll("ion-chip").length).toBe(6);
    expect(valueChips(view.container)).toHaveLength(2);

    const firstChip = valueChips(view.container)[0];
    const removeFirst = firstChip.querySelector(
      "[aria-label='Remove filter']"
    ) as HTMLElement;
    expect(removeFirst).toBeTruthy();
    fireEvent.click(removeFirst);
    expect(valueChips(view.container)).toHaveLength(1);
    expect(valueChips(view.container)[0].textContent).toContain("x");
    expect(view.container.querySelectorAll("ion-chip").length).toBe(3);
    expect(inputEl(view.container).disabled).toBe(false);
    expect(draftTexts(view.container)).toEqual([]);

    const closeSecond = valueChips(view.container)[0].querySelector(
      "[aria-label='Remove filter']"
    ) as HTMLElement;
    fireEvent.click(closeSecond);
    expect(valueChips(view.container)).toHaveLength(0);
    expect(view.container.querySelectorAll("ion-chip").length).toBe(0);

    commitFilter(view.container, "name", "Contains", "ab");
    commitFilter(view.container, "email", "Equal", "cd");
    act(() => {
      handle.current?.selectOption("name");
    });
    expect(draftTexts(view.container)).toEqual(["name"]);
    expect(
      view.container.querySelector(".dcf-filter-draft [aria-label='Remove filter']")
    ).toBeNull();
    act(() => {
      handle.current?.selectOption("Contains");
    });
    expect(draftTexts(view.container)).toEqual(["name", "Contains"]);
    expect(valueChips(view.container)).toHaveLength(2);
    expect(onFilter).not.toHaveBeenCalled();

    const input = inputEl(view.container);
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(draftTexts(view.container)).toEqual([]);
    expect(valueChips(view.container)).toHaveLength(2);
    expect(onFilter).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "te" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(valueChips(view.container)).toHaveLength(2);
    expect(draftTexts(view.container)).toEqual([]);
    expect(onFilter).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(valueChips(view.container)).toHaveLength(0);
    expect(onFilter).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(99);
    });
    expect(onFilter).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toBeUndefined();

    commitFilter(view.container, "name", "Contains", "one");
    act(() => {
      handle.current?.reset(false);
    });
    expect(valueChips(view.container)).toHaveLength(0);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onFilter).toHaveBeenCalledTimes(1);

    commitFilter(view.container, "name", "Contains", "two");
    act(() => {
      handle.current?.reset();
    });
    expect(valueChips(view.container)).toHaveLength(0);
    expect(onFilter).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onFilter).toHaveBeenCalledTimes(2);

    commitFilter(view.container, "name", "Contains", "three");
    onFilter.mockClear();
    fireEvent.click(
      view.container.querySelector("[aria-label='Apply filter']") as HTMLElement
    );
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toEqual([
      { index: "name", condition: "Contains", value: "three" },
    ]);

    commitFilter(view.container, "email", "Equal", "cd");
    act(() => {
      jest.advanceTimersByTime(0);
    });
    onFilter.mockClear();
    fireEvent.click(
      view.container.querySelector("[aria-label='Clear all filters']") as HTMLElement
    );
    expect(valueChips(view.container)).toHaveLength(0);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toBeUndefined();
    expect(onFilter.mock.calls[0][0].sort).toEqual({
      value: "uuid",
      direction: "asc",
    });
    view.unmount();
  });

  it("narrows suggestions restores no-suggestions and runs the combobox keyboard model", () => {
    const view = renderFilter({ model: fixtureModel() });
    const input = inputEl(view.container);
    expect(input.id.startsWith("dcf-filter-field-")).toBe(true);
    expect(input.getAttribute("role")).toBe("combobox");
    expect(input.getAttribute("aria-label")).toBe("Search suggestions");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    const status = view.container.querySelector(
      "[role='status']"
    ) as HTMLElement;
    expect(status.classList.contains("sr-only")).toBe(true);
    expect(status.textContent?.trim()).toBe("");

    fireEvent.focus(input);
    const listboxId = input.getAttribute("aria-controls") as string;
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(
      view.container.querySelector(`[id="${listboxId}"][role="listbox"]`)
    ).toBeTruthy();
    expect(dropdownEl(view.container).classList.contains("dcf-active")).toBe(true);
    expect(itemTexts(view.container)).toEqual(["uuid", "name", "email", "contact"]);

    fireEvent.change(input, { target: { value: "CON" } });
    expect(itemTexts(view.container)).toEqual(["contact"]);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);

    fireEvent.change(input, { target: { value: "c" } });
    expect(itemTexts(view.container)).toEqual(["uuid", "name", "email", "contact"]);

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(itemTexts(view.container)).toEqual([]);
    const empty = view.container.querySelector(
      ".dcf-dropdown .dcf-empty"
    ) as HTMLElement;
    expect(empty).toBeTruthy();
    expect((empty.textContent ?? "").trim()).toBe("No suggestions");
    expect(status.textContent?.trim()).toBe("No suggestions");
    fireEvent.click(empty);
    expect(itemTexts(view.container)).toEqual(["uuid", "name", "email", "contact"]);
    expect(input.value).toBe("");
    expect(status.textContent?.trim()).toBe("");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    const uid = input.id.replace("dcf-filter-field-", "");
    expect(input.getAttribute("aria-activedescendant")).toBe(`${uid}-option-0`);
    expect(
      view.container.querySelector(
        `[id="${uid}-option-0"][aria-selected="true"]`
      )
    ).toBeTruthy();
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.getAttribute("aria-activedescendant")).toBe(`${uid}-option-3`);
    fireEvent.keyDown(input, { key: "Home" });
    expect(input.getAttribute("aria-activedescendant")).toBe(`${uid}-option-0`);
    fireEvent.keyDown(input, { key: "End" });
    expect(input.getAttribute("aria-activedescendant")).toBe(`${uid}-option-3`);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(dropdownEl(view.container).classList.contains("dcf-active")).toBe(false);

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "CON" } });
    expect(itemTexts(view.container)).toEqual(["contact"]);
    const notCancelled = fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(notCancelled).toBe(false);
    expect(input.getAttribute("aria-activedescendant")).toBe(`${uid}-option-0`);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(draftTexts(view.container)).toEqual(["contact"]);
    expect(itemTexts(view.container)).toEqual([
      "Equal",
      "Contains",
      "Not Contains",
      "Greater Than",
      "Less Than",
      "Not Equal",
    ]);
    view.unmount();

    const spaceView = renderFilter({ model: fixtureModel() });
    const spaceInput = inputEl(spaceView.container);
    fireEvent.focus(spaceInput);
    fireEvent.change(spaceInput, { target: { value: "CON" } });
    expect(itemTexts(spaceView.container)).toEqual(["contact"]);
    const option = itemEl(spaceView.container, "contact");
    fireEvent.keyDown(option, { key: " " });
    expect(draftTexts(spaceView.container)).toEqual(["contact"]);
    expect(itemTexts(spaceView.container)).toEqual([
      "Equal",
      "Contains",
      "Not Contains",
      "Greater Than",
      "Less Than",
      "Not Equal",
    ]);
    spaceView.unmount();

    jest.useFakeTimers();
    const blurView = renderFilter({ model: fixtureModel() });
    const blurInput = inputEl(blurView.container);
    fireEvent.focus(blurInput);
    expect(dropdownEl(blurView.container).classList.contains("dcf-active")).toBe(true);
    fireEvent.change(blurInput, { target: { value: "zzz" } });
    expect(
      blurView.container.querySelector("[role='status']")?.textContent?.trim()
    ).toBe("No suggestions");
    fireEvent.blur(blurInput);
    expect(blurInput.getAttribute("aria-expanded")).toBe("false");
    expect(
      blurView.container.querySelector(".dcf-dropdown")?.classList.contains("dcf-active")
    ).toBe(false);
    expect(
      blurView.container.querySelector("[role='status']")?.textContent?.trim()
    ).toBe("");

    fireEvent.focus(blurInput);
    expect(blurInput.getAttribute("aria-expanded")).toBe("true");
    expect(itemTexts(blurView.container)).toEqual(["uuid", "name", "email", "contact"]);
    fireEvent.blur(blurInput);
    fireEvent.click(itemEl(blurView.container, "name"));
    expect(draftTexts(blurView.container)).toEqual(["name"]);
    expect(itemTexts(blurView.container)).toEqual([
      "Equal",
      "Contains",
      "Not Contains",
      "Greater Than",
      "Less Than",
      "Not Equal",
    ]);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(itemTexts(blurView.container)).toEqual([
      "Equal",
      "Contains",
      "Not Contains",
      "Greater Than",
      "Less Than",
      "Not Equal",
    ]);
    expect(blurInput.getAttribute("aria-expanded")).toBe("true");
    blurView.unmount();
  });

  it("submits complete filter copies and sort envelopes from select and direction toggle", () => {
    jest.useFakeTimers();
    const onFilter = jest.fn();
    const onSortDirectionChange = jest.fn();
    const handle = React.createRef<DecafFilterHandle>();
    const view = renderFilter({
      model: fixtureModel(),
      onFilter,
      onSortDirectionChange,
      ref: handle,
    });

    commitFilter(view.container, "name", "Contains", "ab");
    commitFilter(view.container, "email", "Equal", "cd");
    expect(onFilter).not.toHaveBeenCalled();
    act(() => {
      handle.current?.submit();
    });
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toEqual([
      { index: "name", condition: "Contains", value: "ab" },
      { index: "email", condition: "Equal", value: "cd" },
    ]);
    expect(onFilter.mock.calls[0][0].sort).toEqual({ value: "uuid", direction: "asc" });
    onFilter.mock.calls[0][0].query.push({
      index: "contact",
      condition: "Contains",
      value: "z",
    });
    expect(view.container.querySelectorAll(".dcf-filter-value")).toHaveLength(2);
    act(() => {
      handle.current?.submit();
    });
    expect(onFilter.mock.calls[1][0].query).toHaveLength(2);
    view.unmount();

    onFilter.mockClear();
    const partial = renderFilter({
      model: fixtureModel(),
      onFilter,
      ref: handle,
    });
    commitFilter(partial.container, "name", "Contains", "ab");
    act(() => {
      handle.current?.selectOption("email");
    });
    act(() => {
      handle.current?.submit();
    });
    expect(onFilter.mock.calls[0][0].query).toEqual([
      { index: "name", condition: "Contains", value: "ab" },
    ]);
    expect(onFilter.mock.calls[0][0].query).toHaveLength(1);
    partial.unmount();

    onFilter.mockClear();
    const empty = renderFilter({
      model: fixtureModel(),
      onFilter,
      ref: handle,
    });
    act(() => {
      handle.current?.submit();
    });
    expect(onFilter.mock.calls[0][0].query).toBeUndefined();
    expect(onFilter.mock.calls[0][0].sort).toEqual({
      value: "uuid",
      direction: OrderDirection.ASC,
    });
    empty.unmount();

    const searchOnly = renderFilter({ onSearch: jest.fn() });
    const builder = searchOnly.container.querySelector(
      ".dcf-filter-component"
    ) as HTMLElement;
    expect(builder).toBeTruthy();
    expect(builder.classList.contains("dcf-hidden")).toBe(true);
    expect(searchOnly.container.querySelectorAll(".dcf-searchbar-shell")).toHaveLength(1);
    const onSearch = jest.fn();
    searchOnly.unmount();

    const fallback = renderFilter({ onSearch });
    const searchInput = fallback.container.querySelector(
      ".dcf-searchbar-shell input"
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "term" } });
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenLastCalledWith("term");
    fallback.unmount();

    const withModel = renderFilter({ model: fixtureModel() });
    expect(withModel.container.querySelector(".dcf-searchbar-shell")).toBeNull();
    expect(
      withModel.container.querySelector(".dcf-filter-component")?.classList.contains("dcf-hidden")
    ).toBe(false);
    withModel.unmount();

    I18nLoader.cache["en"]["FilterFixtureModel.createdAt"] = "Created at";
    I18nLoader.cache["en"]["FilterFixtureModel.name"] = "Full name";
    onFilter.mockClear();
    const sorted = renderFilter({
      model: fixtureModel(),
      sortOptions: [{ label: "ignored", value: "createdAt" }],
      onFilter,
      onSortDirectionChange,
    });
    const sortSelect = sorted.container.querySelector(
      ".dcf-sort-select [role='combobox']"
    ) as HTMLElement;
    expect(sortSelect).toBeTruthy();
    expect(sortSelect.textContent).toContain("uuid");
    fireEvent.click(sortSelect);
    const optionTexts = Array.from(
      sorted.container.querySelectorAll(".dcf-sort-select [role='option']")
    ).map((el) => (el.textContent ?? "").trim());
    expect(optionTexts).toEqual([
      "Created at",
      "uuid",
      "Full name",
      "email",
      "contact",
    ]);
    const emailOption = Array.from(
      sorted.container.querySelectorAll(".dcf-sort-select [role='option']")
    ).find((el) => (el.textContent ?? "").trim() === "email") as HTMLElement;
    fireEvent.click(emailOption);
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].sort).toEqual({ value: "email", direction: "asc" });
    expect(
      sorted.container.querySelector(".dcf-sort-container svg.tabler-icon-arrow-up")
    ).toBeTruthy();

    const directionButton = sorted.container.querySelector(
      "button[aria-label='Sort by']"
    ) as HTMLElement;
    expect(directionButton).toBeTruthy();
    fireEvent.click(directionButton);
    expect(onSortDirectionChange).toHaveBeenLastCalledWith(OrderDirection.DSC);
    expect(onFilter).toHaveBeenCalledTimes(2);
    expect(onFilter.mock.calls[1][0].sort).toEqual({ value: "email", direction: "desc" });
    expect(
      sorted.container.querySelector(".dcf-sort-container svg.tabler-icon-arrow-down")
    ).toBeTruthy();
    fireEvent.click(directionButton);
    expect(onSortDirectionChange).toHaveBeenLastCalledWith(OrderDirection.ASC);
    expect(onFilter).toHaveBeenCalledTimes(3);
    expect(onFilter.mock.calls[2][0].sort).toEqual({ value: "email", direction: "asc" });
    expect(
      sorted.container.querySelector(".dcf-sort-container svg.tabler-icon-arrow-up")
    ).toBeTruthy();

    onFilter.mockClear();
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(sorted.container.querySelectorAll(".dcf-filter-value")).toHaveLength(0);
    expect(onFilter).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter.mock.calls[0][0].query).toBeUndefined();
    sorted.unmount();

    const noSort = renderFilter({ model: fixtureModel(), disableSort: true });
    expect(noSort.container.querySelector(".dcf-sort-container")).toBeNull();
    noSort.unmount();
  });
});
