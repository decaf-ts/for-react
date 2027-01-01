/**
 * @module tests/unit/components/searchbar.spec
 * @description Proves the `DecafSearchbar` contract: folder/theme parity/stories/
 * registration readiness/theme override, shell/input attributes/sizes/clear strip,
 * debounce/emission/clear/window event, translated and bound placeholder across language
 * changes, and cancel/clear/shortcut/visibility/controlled value behavior.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultQueryAttr, index, pk } from "@decaf-ts/core";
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
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafSearchbar,
  type DecafSearchbarHandle,
  type DecafSearchbarProps,
} from "../../../src/lib/components/searchbar/DecafSearchbar";
import {
  searchbarTheme,
  type ISearchbarTheme,
} from "../../../src/lib/components/searchbar/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const originalCache = I18nLoader.cache;

@model()
class SearchbarFixtureModel extends Model {
  @pk({ type: Number })
  id!: number;

  @defaultQueryAttr()
  @required()
  name!: string;

  @defaultQueryAttr()
  @required()
  email!: string;

  constructor(args: ModelArg<SearchbarFixtureModel> = {}) {
    super(args);
  }
}

@model()
class IndexedOnlyFixtureModel extends Model {
  @index()
  @required()
  name!: string;

  constructor(args: ModelArg<IndexedOnlyFixtureModel> = {}) {
    super(args);
  }
}

@model()
class NoIndexFixtureModel extends Model {
  @required()
  title!: string;

  constructor(args: ModelArg<NoIndexFixtureModel> = {}) {
    super(args);
  }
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

function catalogSearchbar(): Record<string, string> {
  return ((en as Record<string, unknown>)["component"] as Record<string, unknown>)[
    "searchbar"
  ] as Record<string, string>;
}

function renderSearchbar(
  props: DecafSearchbarProps = {},
  options: { translate?: RgxTranslateService } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafSearchbarProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafSearchbar {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafSearchbarProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function shell(container: HTMLElement): HTMLElement {
  const element = container.querySelector(".dcf-searchbar-shell") as HTMLElement | null;
  if (!element) throw new Error(".dcf-searchbar-shell is not rendered");
  return element;
}

function input(container: HTMLElement): HTMLInputElement {
  const element = container.querySelector("input") as HTMLInputElement | null;
  if (!element) throw new Error("visible input is not rendered");
  return element;
}

function type(inputEl: HTMLInputElement, value: string): void {
  fireEvent.change(inputEl, { target: { value } });
}

function trackWindowEvent(): {
  events: CustomEvent[];
  stop: () => void;
} {
  const events: CustomEvent[] = [];
  const listener = (event: Event): void => {
    events.push(event as CustomEvent);
  };
  window.addEventListener("searchbarEvent", listener);
  return {
    events,
    stop: () => window.removeEventListener("searchbarEvent", listener),
  };
}

describe("DecafSearchbar", () => {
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
      "src/lib/components/searchbar/DecafSearchbar.tsx",
      "src/lib/components/searchbar/theme.ts",
      "src/lib/components/searchbar/README.md",
      "src/lib/components/searchbar/DecafSearchbar.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/searchbar/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/searchbar/theme.ts");
    expect(searchbarTheme).toEqual(reference["searchbarTheme"]);
    expect(Object.keys(searchbarTheme)).toHaveLength(11);
    expect(themeSource).toContain("export interface ISearchbarTheme");
    expect(themeSource).toContain("export type DebounceReturnType");

    const story = read(
      "src/lib/components/searchbar/DecafSearchbar.stories.tsx"
    );
    for (const name of [
      "Default",
      "CancelModes",
      "ClearModes",
      "DisableClear",
      "States",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read(
      "src/lib/components/searchbar/DecafSearchbar.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    RgxComponentRegistry.registerStrict("ngx-decaf-searchbar", DecafSearchbar, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-searchbar")).toBe(DecafSearchbar);

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafSearchbar />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(strict.container.querySelectorAll(".dcf-searchbar-shell")).toHaveLength(1);
    strict.unmount();

    const markup = renderToStaticMarkup(<DecafSearchbar />);
    expect(markup).toContain("dcf-searchbar-shell");
    expect(markup).toContain("placeholder=");

    const view = render(
      <RgxServicesProvider>
        <DecafSearchbar
          value="term"
          showShortcutBadge
          showCancelButton="always"
        />
      </RgxServicesProvider>
    );
    expectThemeOverrideRendered<ISearchbarTheme>({
      theme: searchbarTheme,
      rerender: (theme) =>
        view.rerender(
          <RgxServicesProvider>
            <DecafSearchbar
              value="term"
              showShortcutBadge
              showCancelButton="always"
              theme={theme}
            />
          </RgxServicesProvider>
        ),
      container: view.container,
    });
    view.unmount();
  });

  it("renders the shell input attributes sizes and clear strip", () => {
    const view = renderSearchbar({
      disabled: true,
      type: "text",
      inputmode: "url",
      enterkeyhint: "go",
      spellcheck: true,
      autocomplete: "name",
    });
    expect(view.container.querySelectorAll(".dcf-searchbar-shell")).toHaveLength(1);
    expect(view.container.querySelectorAll("ion-searchbar")).toHaveLength(0);
    const field = input(view.container);
    expect(field.getAttribute("placeholder")).toBe(catalogSearchbar()["search"]);
    expect(field.disabled).toBe(true);
    expect(field.getAttribute("type")).toBe("text");
    expect(field.getAttribute("inputmode")).toBe("url");
    expect(field.getAttribute("enterkeyhint")).toBe("go");
    expect(field.getAttribute("spellcheck")).toBe("true");
    expect(field.getAttribute("autocomplete")).toBe("name");
    view.unmount();

    const plain = renderSearchbar();
    const field2 = input(plain.container);
    expect(field2.getAttribute("type")).toBe("search");
    expect(field2.getAttribute("autocomplete")).toBe("off");
    const shellEl = shell(plain.container);
    for (const token of searchbarTheme.shell.split(" ")) {
      expect([token, shellEl.classList.contains(token)]).toEqual([token, true]);
    }
    for (const token of searchbarTheme.input.split(" ")) {
      expect([token, field2.classList.contains(token)]).toEqual([token, true]);
    }
    const tokens = field2.className.split(/\s+/).filter(Boolean);
    expect(
      tokens.filter((token) =>
        /^(dark:)?focus(-visible)?:(border|ring|outline)/.test(token)
      )
    ).toEqual([]);
    expect(tokens).toContain("outline-none");
    expect(tokens).toContain("placeholder:text-gray-500");
    expect(tokens).toContain("dark:placeholder:text-white/50");
    const icon = plain.container.querySelector(
      ".dcf-searchbar-shell > span"
    ) as HTMLElement;
    expect(icon).toBeTruthy();
    for (const token of searchbarTheme.icon.split(" ")) {
      expect([token, icon.classList.contains(token)]).toEqual([token, true]);
    }
    expect((icon.querySelector("svg") as SVGElement).getAttribute("width")).toBe("18");
    expect(icon.querySelector("svg")?.classList.contains("tabler-icon-search")).toBe(true);
    plain.unmount();

    for (const size of ["small", "default", "large"] as const) {
      const sized = renderSearchbar({ size, searchIcon: "search-sharp" });
      for (const token of searchbarTheme.size[size].shell.split(" ")) {
        expect([size, token, shell(sized.container).classList.contains(token)]).toEqual([
          size,
          token,
          true,
        ]);
      }
      for (const token of searchbarTheme.size[size].input.split(" ")) {
        expect([size, token, input(sized.container).classList.contains(token)]).toEqual([
          size,
          token,
          true,
        ]);
      }
      expect(
        sized.container.querySelector("svg")?.classList.contains("tabler-icon-search")
      ).toBe(true);
      sized.unmount();
    }

    const withText = renderSearchbar({ value: "term" });
    const clear = withText.container.querySelector(
      "[aria-label='Clear search']"
    ) as HTMLButtonElement;
    expect(clear).toBeTruthy();
    for (const token of searchbarTheme.clearButton.split(" ")) {
      expect([token, clear.classList.contains(token)]).toEqual([token, true]);
    }
    const clearIcon = withText.container.querySelector(
      ".dcf-searchbar-shell > span"
    ) as HTMLElement;
    for (const token of searchbarTheme.iconClearable.split(" ")) {
      expect([token, clearIcon.classList.contains(token)]).toEqual([token, true]);
    }
    for (const token of searchbarTheme.inputClearable.split(" ")) {
      expect([token, input(withText.container).classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    withText.unmount();

    const always = renderSearchbar({ value: "term", showClearButton: "always" });
    expect(always.container.querySelector("[aria-label='Clear search']")).toBeTruthy();
    always.unmount();

    const never = renderSearchbar({ value: "term", showClearButton: "never" });
    expect(never.container.querySelector("[aria-label='Clear search']")).toBeNull();
    never.unmount();

    const disabledClear = renderSearchbar({ value: "term", disableClear: true });
    expect(
      disabledClear.container.querySelector("[aria-label='Clear search']")
    ).toBeNull();
    expect(
      input(disabledClear.container).className.split(/\s+/)
    ).not.toContain("pl-[calc(max(2rem,calc(var(--dcf-control-height)*8/9))+1.75rem)]");
    disabledClear.unmount();

    const badge = renderSearchbar({ showShortcutBadge: true });
    const badgeEl = badge.container.querySelector(
      ".dcf-searchbar-shell > div"
    ) as HTMLElement;
    expect(badgeEl).toBeTruthy();
    expect(badgeEl.textContent).toContain("⌘");
    expect(badgeEl.textContent).toContain("K");
    for (const token of searchbarTheme.shortcutBadge.split(" ")) {
      expect([token, badgeEl.classList.contains(token)]).toEqual([token, true]);
    }
    for (const token of searchbarTheme.inputBadge.split(" ")) {
      expect([token, input(badge.container).classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    badge.unmount();
  });

  it("debounces emissions clears and dispatches the window event", () => {
    jest.useFakeTimers();
    const onSearch = jest.fn();
    const view = renderSearchbar({ debounce: 300, onSearch });
    const field = input(view.container);

    type(field, "ab");
    expect(onSearch).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(299);
    });
    expect(onSearch).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenLastCalledWith("ab");

    type(field, "ab");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);

    type(field, "cd");
    type(field, "cd");
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(onSearch).toHaveBeenLastCalledWith("cd");

    type(field, "");
    expect(onSearch).toHaveBeenCalledTimes(2);
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenCalledTimes(3);
    expect(onSearch).toHaveBeenLastCalledWith(undefined);

    act(() => {
      jest.advanceTimersByTime(0);
    });
    view.unmount();

    const custom = renderSearchbar({ debounce: 250, onSearch });
    type(input(custom.container), "xy");
    act(() => {
      jest.advanceTimersByTime(249);
    });
    expect(onSearch).toHaveBeenCalledTimes(3);
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledTimes(4);
    expect(onSearch).toHaveBeenLastCalledWith("xy");
    custom.unmount();

    const defaults = renderSearchbar({ onSearch });
    type(input(defaults.container), "zz");
    act(() => {
      jest.advanceTimersByTime(499);
    });
    expect(onSearch).toHaveBeenCalledTimes(4);
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledTimes(5);
    expect(onSearch).toHaveBeenLastCalledWith("zz");
    defaults.unmount();

    onSearch.mockClear();
    const cleared = renderSearchbar({ debounce: 300, onSearch });
    const field3 = input(cleared.container);
    type(field3, "ab");
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    fireEvent.click(
      cleared.container.querySelector("[aria-label='Clear search']") as HTMLButtonElement
    );
    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(onSearch).toHaveBeenLastCalledWith(undefined);
    expect(field3.value).toBe("");
    type(field3, "cd");
    fireEvent.click(
      cleared.container.querySelector("[aria-label='Clear search']") as HTMLButtonElement
    );
    expect(onSearch).toHaveBeenCalledTimes(3);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onSearch).toHaveBeenCalledTimes(3);
    const notCancelled = fireEvent.keyUp(field3, { key: "Enter" });
    expect(notCancelled).toBe(false);
    cleared.unmount();

    onSearch.mockClear();
    const handle = React.createRef<DecafSearchbarHandle>();
    const programmatic = renderSearchbar({ debounce: 300, onSearch, ref: handle });
    type(input(programmatic.container), "term");
    act(() => {
      handle.current?.search();
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenLastCalledWith("term");
    act(() => {
      handle.current?.handleClear();
      handle.current?.search();
    });
    expect(onSearch.mock.calls.map((call) => call[0])).toEqual([
      "term",
      undefined,
      undefined,
    ]);
    programmatic.unmount();

    onSearch.mockClear();
    const broadcast = trackWindowEvent();
    try {
      const sending = renderSearchbar({ debounce: 100, onSearch });
      const f = input(sending.container);
      type(f, "ab");
      type(f, "ab");
      type(f, "cd");
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(broadcast.events).toHaveLength(1);
      expect(broadcast.events[0].detail).toEqual({ value: "cd" });
      sending.unmount();
    } finally {
      broadcast.stop();
    }

    const silent = trackWindowEvent();
    try {
      const quiet = renderSearchbar({
        debounce: 100,
        emitEventToWindow: false,
        onSearch,
      });
      type(input(quiet.container), "ab");
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(silent.events).toHaveLength(0);
      quiet.unmount();
    } finally {
      silent.stop();
    }
  });

  it("resolves the translated and bound placeholder across language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const fallback = renderSearchbar({}, { translate });
    expect(input(fallback.container).getAttribute("placeholder")).toBe("Search");
    expect(input(fallback.container).getAttribute("aria-label")).toBe("Search");
    act(() => {
      translate.use("pt");
    });
    expect(input(fallback.container).getAttribute("placeholder")).toBe("Buscar");
    expect(input(fallback.container).getAttribute("aria-label")).toBe("Buscar");
    act(() => {
      translate.use("en");
    });
    expect(input(fallback.container).getAttribute("placeholder")).toBe("Search");
    fallback.unmount();

    I18nLoader.cache["en"]["app.search.placeholder"] = "Translated placeholder";
    I18nLoader.cache["pt"]["app.search.placeholder"] = "Placeholder traduzido";
    const bound = renderSearchbar(
      { placeholder: "app.search.placeholder" },
      { translate }
    );
    expect(input(bound.container).getAttribute("placeholder")).toBe(
      "Translated placeholder"
    );
    expect(input(bound.container).getAttribute("aria-label")).toBe(
      "Translated placeholder"
    );
    act(() => {
      translate.use("pt");
    });
    expect(input(bound.container).getAttribute("placeholder")).toBe(
      "Placeholder traduzido"
    );
    expect(input(bound.container).getAttribute("aria-label")).toBe(
      "Placeholder traduzido"
    );
    bound.unmount();

    const literal = renderSearchbar({ placeholder: "Find records..." });
    expect(input(literal.container).getAttribute("placeholder")).toBe(
      "Find records..."
    );
    expect(input(literal.container).getAttribute("aria-label")).toBe(
      "Find records..."
    );
    literal.unmount();

    const raw = renderSearchbar({
      placeholder: "app.search.placeholder",
      translatable: false,
    });
    expect(input(raw.container).getAttribute("placeholder")).toBe(
      "app.search.placeholder"
    );
    expect(input(raw.container).getAttribute("aria-label")).toBe(
      "app.search.placeholder"
    );
    raw.unmount();

    I18nLoader.cache["en"]["component.searchbar.name.label"] = "Name";
    const modelView = renderSearchbar(
      {
        locale: "component.searchbar",
        model: new SearchbarFixtureModel({
          id: 1,
          name: "Ada",
          email: "ada@example.com",
        }),
      },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(input(modelView.container).getAttribute("placeholder")).toBe(
      "Search by: Name, email"
    );
    modelView.unmount();

    const noIndex = renderSearchbar(
      { model: new NoIndexFixtureModel({ title: "t" }) },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(input(noIndex.container).getAttribute("placeholder")).toBe("Search");
    noIndex.unmount();

    const indexedOnly = renderSearchbar(
      { model: new IndexedOnlyFixtureModel({ name: "a" }) },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(input(indexedOnly.container).getAttribute("placeholder")).toBe("Search");
    indexedOnly.unmount();

    const unregistered = renderSearchbar(
      { name: "NoSuchModelAnywhere" },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(input(unregistered.container).getAttribute("placeholder")).toBe("Search");
    unregistered.unmount();
  });

  it("handles cancel clear shortcut visibility toggle and bound value", () => {
    jest.useFakeTimers();
    const onSearch = jest.fn();
    const always = renderSearchbar({
      showCancelButton: "always",
      buttonCancelText: "Annuler",
      onSearch,
    });
    const cancel = Array.from(always.container.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "Annuler"
    ) as HTMLButtonElement;
    expect(cancel).toBeTruthy();
    for (const token of searchbarTheme.cancelRow.split(" ")) {
      expect([token, cancel.parentElement?.classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    for (const token of searchbarTheme.cancelButton.split(" ")) {
      expect([token, cancel.classList.contains(token)]).toEqual([token, true]);
    }
    type(input(always.container), "ab");
    fireEvent.click(cancel);
    expect(onSearch).toHaveBeenLastCalledWith(undefined);
    expect(input(always.container).value).toBe("");
    expect(document.activeElement).not.toBe(input(always.container));
    expect(
      Array.from(always.container.querySelectorAll("button")).some(
        (button) => button.textContent?.trim() === "Annuler"
      )
    ).toBe(true);
    always.unmount();

    const focusMode = renderSearchbar({ showCancelButton: "focus" });
    expect(focusMode.container.querySelector(".mt-1 button")).toBeNull();
    fireEvent.focus(input(focusMode.container));
    expect(
      focusMode.container.querySelector(".mt-1 button")?.textContent?.trim()
    ).toBe("Cancel");
    fireEvent.blur(input(focusMode.container));
    expect(focusMode.container.querySelector(".mt-1 button")).toBeNull();
    focusMode.unmount();

    const neverMode = renderSearchbar({ showCancelButton: "never" });
    fireEvent.focus(input(neverMode.container));
    expect(neverMode.container.querySelector(".mt-1 button")).toBeNull();
    neverMode.unmount();

    onSearch.mockClear();
    const shortcutTranslate = new RgxTranslateService("en", "en");
    const shortcut = renderSearchbar(
      { showShortcutBadge: true, onSearch },
      { translate: shortcutTranslate }
    );
    (document.activeElement as HTMLElement | null)?.blur();
    type(input(shortcut.container), "term");
    const shortcutEvent = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      window.dispatchEvent(shortcutEvent);
    });
    expect(shortcutEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input(shortcut.container));
    expect(input(shortcut.container).selectionStart).toBe(0);
    expect(input(shortcut.container).selectionEnd).toBe(4);
    expect(onSearch).not.toHaveBeenCalled();
    shortcut.unmount();

    (document.activeElement as HTMLElement | null)?.blur();
    const plain = renderSearchbar();
    const plainEvent = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      window.dispatchEvent(plainEvent);
    });
    expect(plainEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(input(plain.container));
    plain.unmount();

    const onIsVisibleChange = jest.fn();
    const visibility = renderSearchbar({ onIsVisibleChange });
    const visInput = input(visibility.container);
    const focusSpy = jest.spyOn(visInput, "focus");
    act(() => {
      window.dispatchEvent(new CustomEvent("toggleSearchbarVisibility"));
    });
    expect(onIsVisibleChange).toHaveBeenLastCalledWith(true);
    expect(focusSpy).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(125);
    });
    expect(focusSpy).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new CustomEvent("toggleSearchbarVisibility"));
    });
    expect(onIsVisibleChange).toHaveBeenLastCalledWith(false);
    act(() => {
      jest.advanceTimersByTime(125);
    });
    expect(focusSpy).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new CustomEvent("toggleSearchbarVisibility"));
    });
    expect(onIsVisibleChange).toHaveBeenLastCalledWith(true);
    visibility.unmount();
    act(() => {
      jest.advanceTimersByTime(125);
    });
    expect(focusSpy).toHaveBeenCalledTimes(1);

    const valueSearch = jest.fn();
    const controlled = renderSearchbar({ value: "init", onSearch: valueSearch });
    expect(input(controlled.container).value).toBe("init");
    type(input(controlled.container), "typed");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(valueSearch).toHaveBeenLastCalledWith("typed");
    type(input(controlled.container), "pending");
    controlled.rerender({ value: "restored", onSearch: valueSearch });
    expect(input(controlled.container).value).toBe("restored");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(valueSearch).toHaveBeenCalledTimes(1);
    controlled.unmount();
  });
  it("exposes the imperative handle on the engine node api for handler-driven hosts", () => {
    let exposed: Record<string, (...args: never[]) => unknown> = {};
    const dispose = jest.fn();
    const node = {
      emit: jest.fn(),
      expose: jest.fn((api: Record<string, (...args: never[]) => unknown>) => {
        exposed = api;
        return dispose;
      }),
    };
    const view = renderSearchbar({
      node: node as never,
      emitEventToWindow: false,
      debounce: 1000,
    });
    const field = input(view.container);
    expect(node.expose).toHaveBeenCalledTimes(1);
    expect(Object.keys(exposed).sort()).toEqual([
      "handleCancel",
      "handleClear",
      "search",
      "setFocus",
    ]);
    type(field, "term");
    expect(field.value).toBe("term");
    act(() => {
      exposed.handleClear();
    });
    expect(field.value).toBe("");
    expect(node.emit).toHaveBeenLastCalledWith("searchEvent", undefined);
    act(() => {
      exposed.search();
    });
    expect(node.emit).toHaveBeenLastCalledWith("searchEvent", undefined);
    view.unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
