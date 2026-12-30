/**
 * @module tests/unit/components/math-input.spec
 * @description Proves the `DecafMathInput` contract: the component folder/theme/story and
 * registration, rendered attributes/ARIA/theme override, dark palette, event callbacks and
 * `node.emit`, forced initial value sync and no-op writes, placeholder/accessible-name/hint
 * translation across language changes, lazy MathLive loading with inert fallback, read-only and
 * error states, the virtual keyboard helpers, close button, Escape dismissal, unmount teardown,
 * router location close and the math stylesheets.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxCrudFieldHostContext } from "../../../src/lib/engine/form-context";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafMathInput,
  type DecafMathInputProps,
} from "../../../src/math/components/math-input/DecafMathInput";
import {
  mathInputTheme,
  type IMathInputTheme,
} from "../../../src/math/components/math-input/theme";
import {
  MATH_KEYBOARD_CLOSE_CLASS,
  forgetMathKeyboardFocus,
  getMathVirtualKeyboard,
  hideMathVirtualKeyboard,
  rememberMathFieldFocus,
  removeMathKeyboardCloseButton,
  syncMathKeyboardCloseButton,
  type IMathVirtualKeyboard,
} from "../../../src/math/components/math-input/virtual-keyboard";
import { registerMathComponents } from "../../../src/math";
import { inputFieldTheme, type IInputFieldTheme } from "../../../src/lib/components/form-elements/input-field/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const ROOT = path.join(__dirname, "../../..");
const FOLDER = "src/math/components/math-input";

const mockMathlive = {
  loads: 0,
  mode: "ok" as "ok" | "throw",
};

jest.mock("mathlive", () => ({
  __esModule: true,
  then(
    resolve: (value: unknown) => void,
    reject: (error: unknown) => void
  ): void {
    mockMathlive.loads += 1;
    if (mockMathlive.mode === "throw") {
      reject(new Error("mathlive unavailable in this environment"));
    } else {
      resolve({ default: {} });
    }
  },
}));

type MathFieldElement = HTMLElement & {
  value: string;
  placeholder: string;
  readOnly: boolean;
  mathVirtualKeyboardPolicy?: string;
  executeCommand?: (command: string | [string, ...string[]]) => unknown;
};

class FakeVirtualKeyboard implements IMathVirtualKeyboard {
  visible = false;
  boundingRect = { x: 0, y: 500, width: 1024, height: 250 };
  element?: HTMLElement;
  readonly listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
  readonly hide = jest.fn((): void => {
    this.visible = false;
    this.element?.remove();
    this.element = undefined;
    this.dispatch("virtual-keyboard-toggle");
  });

  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    const listeners = this.listeners.get(type) ?? new Set<EventListenerOrEventListenerObject>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    this.listeners.get(type)?.delete(listener);
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  dispatch(type: string, detail?: unknown): void {
    const event = detail === undefined ? new Event(type) : new CustomEvent(type, { detail });
    for (const listener of [...(this.listeners.get(type) ?? [])]) {
      if (typeof listener === "function") {
        listener(event);
      } else {
        listener.handleEvent(event);
      }
    }
  }

  open(): void {
    this.dispatch("before-virtual-keyboard-toggle", { visible: true });
    const element = document.createElement("div");
    element.className = "ML__keyboard is-visible";
    const backdrop = document.createElement("div");
    backdrop.className = "MLK__backdrop";
    const toolbar = document.createElement("div");
    toolbar.className = "MLK__toolbar";
    backdrop.appendChild(toolbar);
    element.appendChild(backdrop);
    document.body.appendChild(element);
    this.element = element;
    this.visible = true;
    this.dispatch("virtual-keyboard-toggle");
  }
}

function installVirtualKeyboard(keyboard: FakeVirtualKeyboard | undefined): void {
  const target = window as unknown as { mathVirtualKeyboard?: FakeVirtualKeyboard };
  if (keyboard) {
    target.mathVirtualKeyboard = keyboard;
  } else {
    delete target.mathVirtualKeyboard;
  }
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

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function fieldOf(container: HTMLElement): MathFieldElement {
  const field = container.querySelector("math-field");
  expect(field).not.toBeNull();
  return field as MathFieldElement;
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

const originalCache = I18nLoader.cache;

beforeEach(() => {
  mockMathlive.loads = 0;
  mockMathlive.mode = "ok";
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    ...originalCache,
    en: {
      ...(originalCache.en ?? {}),
      ...en,
      errors: { required: "Required field" },
      "mathPage.placeholder": "Type a formula",
      "mathPage.hint": "Equation help",
    },
    pt: {
      ...(originalCache.pt ?? {}),
      ...pt,
      errors: { required: "Campo obrigatório" },
      "mathPage.placeholder": "Escreva uma fórmula",
      "mathPage.hint": "Ajuda da equação",
    },
  };
});

afterEach(() => {
  installVirtualKeyboard(undefined);
  document.querySelectorAll(".ML__keyboard").forEach((element) => element.remove());
  document.querySelectorAll(`.${MATH_KEYBOARD_CLOSE_CLASS}`).forEach((element) => element.remove());
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

function renderMathInput(
  props: DecafMathInputProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafMathInputProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafMathInput {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafMathInputProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

describe("DecafMathInput", () => {
  it("ships its folder theme parity stories registration and overrides every slot", async () => {
    for (const file of [
      "DecafMathInput.tsx",
      "theme.ts",
      "virtual-keyboard.ts",
      "math-input.css",
      "math-keyboard.css",
      "README.md",
      "DecafMathInput.stories.tsx",
    ]) {
      expect([file, fs.existsSync(path.join(ROOT, FOLDER, file))]).toEqual([file, true]);
    }
    expect(fs.existsSync(path.join(ROOT, FOLDER, "MathInput.tsx"))).toBe(false);

    const themeSource = read(`${FOLDER}/theme.ts`);
    for (const name of ["IMathInputTheme", "mathInputTheme", "IMathfieldElementLike"]) {
      expect(themeSource).toContain(name);
    }
    for (const line of themeSource.split("\n").filter((line) => /^\s*import\s/.test(line))) {
      expect(/^\s*import\s+type\s/.test(line)).toBe(true);
    }

    const storySource = read(`${FOLDER}/DecafMathInput.stories.tsx`);
    for (const story of [
      "Default",
      "Empty",
      "Disabled",
      "Sizes",
      "States",
      "CallerClasses",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect(storySource).toContain(`export const ${story}`);
    }
    expect(storySource).toContain('name: "Caller classes"');

    registerMathComponents();
    registerMathComponents();
    expect(RgxRenderingEngine.components("ngx-decaf-math-input")).toMatchObject({
      tag: "ngx-decaf-math-input",
      component: DecafMathInput,
      kind: "field",
    });

    const baseTheme = { ...inputFieldTheme, ...mathInputTheme } as IInputFieldTheme &
      IMathInputTheme;
    const result = render(
      <RgxServicesProvider>
        <DecafMathInput
          name="formula"
          label="Formula"
          hint="Hint"
          placeholder="Type a formula"
          value="x^{2}"
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<typeof baseTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafMathInput
            name="formula"
            label="Formula"
            hint="Hint"
            placeholder="Type a formula"
            value="x^{2}"
            theme={theme as DecafMathInputProps["theme"]}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<typeof baseTheme>({
      theme: baseTheme,
      rerender: (theme) => rerender(theme as Partial<typeof baseTheme>),
      container: result.container,
    });
    await waitFor(() => expect(fieldOf(result.container).placeholder).toBe("Type a formula"));
  });

  it("renders the label math-field attributes sizes focus classes and theme override", async () => {
    const { container, rerender } = renderMathInput({
      name: "formula",
      for: "formula-field",
      label: "Formula",
      placeholder: "Type here",
      required: true,
      hint: "Some hint",
      className: "my-extra-class",
      ariaDescribedBy: "help",
      value: "x^{2}",
    });
    const field = () => fieldOf(container);
    expect(field().id).toBe("formula-field");
    expect(field().getAttribute("data-size")).toBe("large");
    expect(field().getAttribute("aria-label")).toBeNull();
    expect(field().getAttribute("aria-invalid")).toBeNull();
    expect(field().getAttribute("aria-describedby")).toBe("help formula-field-helper");
    for (const attribute of ["name", "placeholder", "required", "disabled", "hint"]) {
      expect([attribute, field().hasAttribute(attribute)]).toEqual([attribute, false]);
    }
    const label = container.querySelector("label") as HTMLElement;
    expect(label.getAttribute("for")).toBe("formula-field");
    expect(label.textContent).toContain("Formula");
    expect(label.querySelector("span[aria-hidden='true']")?.textContent).toBe("*");
    expect(container.querySelector("#formula-field-helper")?.textContent).toBe("Some hint");

    for (const token of [
      ...mathInputTheme.size.large.split(" "),
      mathInputTheme.field,
      "my-extra-class",
      "focus:outline-hidden",
      "focus:ring-3",
      "focus:ring-primary-500/20",
      "focus:border-primary-500",
      "dark:focus:border-primary-300",
    ]) {
      expect(field().classList.contains(token)).toBe(true);
    }

    const floors: Record<"small" | "default" | "large", string> = {
      small: "min-h-[calc(var(--dcf-control-height)-0.25rem)]",
      default: "min-h-[calc(var(--dcf-control-height)+0.25rem)]",
      large: "min-h-[calc(var(--dcf-control-height)+0.75rem)]",
    };
    for (const [size, floor] of Object.entries(floors)) {
      rerender({
        name: "formula",
        for: "formula-field",
        label: "Formula",
        size: size as "small" | "default" | "large",
      });
      expect(field().getAttribute("data-size")).toBe(size);
      const tokens = Array.from(field().classList).filter(Boolean);
      for (const token of floor.split(" ")) {
        expect([token, tokens.includes(token)]).toEqual([token, true]);
      }
      for (const token of tokens) {
        expect(token).not.toMatch(
          /^h-(?:\(--dcf-control-height\)|\[calc\(var\(--dcf-control-height\))/
        );
      }
    }

    rerender({
      name: "formula",
      for: "formula-field",
      label: "Formula",
      size: "small",
      theme: { size: { small: "custom-size-override" } },
    });
    expect(field().classList.contains("custom-size-override")).toBe(true);
    expect(field().classList.contains(floors.small)).toBe(false);
    rerender({ name: "formula", for: "formula-field", label: "Formula", size: "small" });
    expect(field().classList.contains("custom-size-override")).toBe(false);
    expect(field().classList.contains(floors.small)).toBe(true);
    await waitFor(() => expect(field().mathVirtualKeyboardPolicy).toBe("manual"));
  });

  it("follows the dark palette and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderMathInput({ name: "formula" }, { media });
      const field = () => fieldOf(container);
      expect(field().classList.contains("dcf-palette-dark")).toBe(false);

      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(field().classList.contains("dcf-palette-dark")).toBe(true);

      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(field().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ name: "formula", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(field().classList.contains("dcf-palette-dark")).toBe(false);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("emits LaTeX through value input change blur and focus callbacks and node", async () => {
    const control = new RgxFormControl("");
    const onValueChange = jest.fn();
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const onListenEvent = jest.fn();
    const nodeEmit = jest.fn();
    const node = { emit: nodeEmit } as unknown as IRgxNode;
    const { container } = renderMathInput({
      name: "formula",
      formControl: control,
      node,
      onValueChange,
      onInput,
      onChange,
      onBlur,
      onFocus,
      onListenEvent,
    });
    const field = fieldOf(container);

    field.value = "\\frac{1}{2}";
    fireEvent.input(field);
    expect(control.value).toBe("\\frac{1}{2}");
    expect(onValueChange).toHaveBeenCalledWith("\\frac{1}{2}");
    expect(onInput.mock.calls[0][0].value).toBe("\\frac{1}{2}");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();
    expect(nodeEmit).toHaveBeenCalledWith(
      "inputEvent",
      expect.objectContaining({ value: "\\frac{1}{2}" })
    );
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "inputEvent",
        component: "DecafMathInput",
        value: "\\frac{1}{2}",
      })
    );

    onValueChange.mockClear();
    field.value = "x^{2}";
    fireEvent.change(field);
    expect(control.value).toBe("x^{2}");
    expect(onValueChange).toHaveBeenCalledWith("x^{2}");
    expect(onChange.mock.calls[0][0].value).toBe("x^{2}");
    expect(nodeEmit).toHaveBeenCalledWith(
      "changeEvent",
      expect.objectContaining({ value: "x^{2}" })
    );

    fireEvent.blur(field);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(nodeEmit).toHaveBeenCalledWith("blurEvent", expect.anything());
    fireEvent.focus(field);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(nodeEmit).toHaveBeenCalledWith("focusEvent", expect.anything());

    onValueChange.mockClear();
    (field as unknown as { value: unknown }).value = null;
    fireEvent.input(field);
    expect(onValueChange).toHaveBeenCalledWith("");

    const bare = renderMathInput({ name: "bare" });
    const bareField = fieldOf(bare.container);
    for (const type of ["input", "change", "blur", "focus"]) {
      expect(() => fireEvent[type](bareField)).not.toThrow();
    }
    await waitFor(() => expect(bareField.mathVirtualKeyboardPolicy).toBe("manual"));
  });

  it("syncs the controlled value with the forced initial command path and skips no-op writes", async () => {
    const initial = "\\frac{1}{2} x^{2} + 3";
    const first = renderMathInput({ name: "formula", value: initial });
    const field = fieldOf(first.container);
    const executeCommand = jest.fn();
    field.executeCommand = executeCommand;
    field.value = initial;

    await waitFor(() => expect(executeCommand).toHaveBeenCalled());
    expect(executeCommand).toHaveBeenNthCalledWith(1, "selectAll");
    expect(executeCommand).toHaveBeenNthCalledWith(2, ["insert", initial]);
    expect(field.value).toBe(initial);

    executeCommand.mockClear();
    first.rerender({ name: "formula", value: "x+1" });
    await waitFor(() => expect(field.value).toBe("x+1"));
    expect(executeCommand).toHaveBeenNthCalledWith(1, "selectAll");
    expect(executeCommand).toHaveBeenNthCalledWith(2, ["insert", "x+1"]);

    executeCommand.mockClear();
    first.rerender({ name: "formula", value: "x+1" });
    await act(async () => {
      await Promise.resolve();
    });
    expect(executeCommand).not.toHaveBeenCalled();

    executeCommand.mockClear();
    first.rerender({ name: "formula", value: 42 as unknown as string });
    await waitFor(() => expect(field.value).toBe(""));
    expect(executeCommand).toHaveBeenNthCalledWith(1, "selectAll");
    expect(executeCommand).toHaveBeenNthCalledWith(2, "deleteAll");
    first.unmount();

    const fallback = renderMathInput({ name: "fallback", value: "y^{2}" });
    await waitFor(() => expect(fieldOf(fallback.container).value).toBe("y^{2}"));
    fallback.unmount();

    const control = new RgxFormControl("c^{2}");
    const bound = renderMathInput({ name: "bound", formControl: control });
    await waitFor(() => expect(fieldOf(bound.container).value).toBe("c^{2}"));
    bound.unmount();

    const noop = renderMathInput({ name: "noop", value: "same" });
    const noopField = fieldOf(noop.container);
    await waitFor(() => expect(noopField.value).toBe("same"));
    let stored = "same";
    let writes = 0;
    Object.defineProperty(noopField, "value", {
      configurable: true,
      get: () => stored,
      set: (next: string) => {
        writes += 1;
        stored = next;
      },
    });
    noop.rerender({ name: "noop", value: "different" });
    await waitFor(() => expect(stored).toBe("different"));
    expect(writes).toBe(1);
    stored = "same";
    noop.rerender({ name: "noop", value: "same" });
    expect(writes).toBe(1);
  });

  it("translates the placeholder accessible name and hint across language changes", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, rerender } = renderMathInput(
      {
        name: "formula",
        placeholder: "mathPage.placeholder",
        hint: "mathPage.hint",
      },
      { translate }
    );
    const field = () => fieldOf(container);
    await waitFor(() => expect(field().placeholder).toBe("Type a formula"));
    expect(field().getAttribute("aria-label")).toBe("Formula input");
    expect(field().mathVirtualKeyboardPolicy).toBe("manual");
    expect(field().readOnly).toBe(false);
    expect(container.textContent).toContain("Equation help");

    act(() => {
      translate.use("pt");
    });
    await waitFor(() => expect(field().placeholder).toBe("Escreva uma fórmula"));
    expect(field().getAttribute("aria-label")).toBe("Campo de fórmula");
    expect(container.textContent).toContain("Ajuda da equação");

    rerender({ name: "formula", placeholder: "Plain hint" });
    await waitFor(() => expect(field().placeholder).toBe("Plain hint"));
    rerender({
      name: "formula",
      placeholder: "mathPage.placeholder",
      translatable: false,
    });
    await waitFor(() => expect(field().placeholder).toBe("mathPage.placeholder"));

    rerender({ name: "formula", disabled: true });
    await waitFor(() => expect(field().readOnly).toBe(true));
    rerender({ name: "formula", readonly: true });
    await waitFor(() => expect(field().readOnly).toBe(true));
    expect(field().mathVirtualKeyboardPolicy).toBe("manual");
    rerender({ name: "formula", disabled: false, readonly: false });
    await waitFor(() => expect(field().readOnly).toBe(false));

    rerender({ name: "formula", label: "Formula" });
    expect(field().getAttribute("aria-label")).toBeNull();
    expect(container.querySelector("label")?.textContent).toContain("Formula");
  });

  it("loads mathlive lazily once per lifetime and stays inert when the import rejects", async () => {
    expect(mockMathlive.loads).toBe(0);
    const { container, rerender, unmount } = renderMathInput({
      name: "formula",
      value: "x^{2}",
    });
    const field = fieldOf(container);
    await waitFor(() => expect(mockMathlive.loads).toBe(1));
    await waitFor(() => expect(field.value).toBe("x^{2}"));
    rerender({ name: "formula", value: "y" });
    await waitFor(() => expect(field.value).toBe("y"));
    expect(mockMathlive.loads).toBe(1);
    unmount();

    mockMathlive.mode = "throw";
    const loadsBefore = mockMathlive.loads;
    const inert = renderMathInput({
      name: "inert",
      placeholder: "still here",
      disabled: true,
    });
    const inertField = fieldOf(inert.container);
    await waitFor(() => expect(inertField.placeholder).toBe("still here"));
    expect(inertField.readOnly).toBe(true);
    expect(inertField.mathVirtualKeyboardPolicy).toBe("manual");
    expect(mockMathlive.loads).toBe(loadsBefore + 1);
    inert.unmount();
  });

  it("renders the readonly and error states with described-by ids and standalone field error", async () => {
    for (const props of [
      { name: "formula", operation: "read" },
      { name: "formula", operation: "delete" },
      { name: "formula", readonly: true },
    ]) {
      const rendered = renderMathInput(props);
      const field = fieldOf(rendered.container);
      await waitFor(() => expect(field.readOnly).toBe(true));
      expect(rendered.container.querySelector("math-field")).toBeTruthy();
      rendered.unmount();
    }

    const control = new RgxFormControl("", { validators: [requiredValidator] });
    control.markAsTouched();
    const standalone = renderMathInput({
      name: "formula",
      for: "formula-field",
      formControl: control,
      hint: "Some hint",
      ariaDescribedBy: "caller",
    });
    const field = fieldOf(standalone.container);
    await waitFor(() => expect(field.getAttribute("aria-invalid")).toBe("true"));
    expect(field.getAttribute("aria-describedby")).toBe(
      "caller formula-field-error formula-field-helper"
    );
    expect(field.classList.contains("border-error-500")).toBe(true);
    const alerts = standalone.container.querySelectorAll("[role='alert']");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].getAttribute("id")).toBe("formula-field-error");
    expect(alerts[0].textContent).toContain("Required field");
    expect(standalone.container.querySelector("#formula-field-helper")?.textContent).toBe(
      "Some hint"
    );

    const hosted = render(
      <RgxServicesProvider>
        <RgxCrudFieldHostContext.Provider value={{ inputId: () => "host-base" }}>
          <DecafMathInput
            name="formula"
            formControl={control}
            ariaDescribedBy="host-base-helper extra"
          />
        </RgxCrudFieldHostContext.Provider>
      </RgxServicesProvider>
    );
    const hostedField = fieldOf(hosted.container);
    await waitFor(() => expect(hostedField.getAttribute("aria-invalid")).toBe("true"));
    expect(hostedField.getAttribute("aria-describedby")).toBe(
      "extra host-base-error host-base-helper"
    );
    expect(hostedField.id).toBeTruthy();
    expect(hosted.container.querySelector("[role='alert']")).toBeNull();

    const first = renderMathInput({ name: "unique" });
    const second = renderMathInput({ name: "unique" });
    expect(fieldOf(first.container).id).not.toBe(fieldOf(second.container).id);
    await waitFor(() => expect(fieldOf(second.container).mathVirtualKeyboardPolicy).toBe("manual"));
  });

  it("guards the virtual keyboard helpers against missing browser globals", () => {
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    try {
      (globalThis as unknown as { window?: unknown }).window = undefined;
      (globalThis as unknown as { document?: unknown }).document = undefined;
      expect(getMathVirtualKeyboard()).toBeUndefined();
      expect(() => rememberMathFieldFocus()).not.toThrow();
      expect(() => forgetMathKeyboardFocus()).not.toThrow();
      expect(() => removeMathKeyboardCloseButton()).not.toThrow();
      expect(() => hideMathVirtualKeyboard(undefined)).not.toThrow();
      expect(syncMathKeyboardCloseButton("Close")).toBeNull();
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document = originalDocument;
    }

    const target = window as unknown as { mathVirtualKeyboard?: unknown };
    target.mathVirtualKeyboard = { visible: true };
    expect(getMathVirtualKeyboard()).toBeUndefined();
    target.mathVirtualKeyboard = {
      visible: false,
      hide: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    expect(getMathVirtualKeyboard()).toBeDefined();
    delete target.mathVirtualKeyboard;

    expect(document.querySelector(".ML__keyboard")).toBeNull();
    expect(syncMathKeyboardCloseButton("Close")).toBeNull();
  });

  it("injects a translated keyboard-accessible close button and returns focus to the field", async () => {
    const translate = new RgxTranslateService("en", "en");
    const keyboard = new FakeVirtualKeyboard();
    installVirtualKeyboard(keyboard);
    const { container } = renderMathInput({ name: "formula" }, { translate });
    const field = fieldOf(container);
    await waitFor(() => expect(keyboard.listenerCount("virtual-keyboard-toggle")).toBe(1));
    expect(keyboard.listenerCount("before-virtual-keyboard-toggle")).toBe(1);
    expect(keyboard.listenerCount("geometrychange")).toBe(1);

    field.tabIndex = 0;
    field.focus();
    keyboard.open();
    await waitFor(() =>
      expect(document.querySelectorAll(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toHaveLength(1)
    );
    const button = document.querySelector<HTMLButtonElement>(`.${MATH_KEYBOARD_CLOSE_CLASS}`)!;
    expect(button.parentElement).toBe(document.body);
    expect(button.tagName).toBe("BUTTON");
    expect(button.type).toBe("button");
    expect(button.getAttribute("aria-label")).toBe("Close virtual keyboard");
    expect(button.title).toBe("Close virtual keyboard");
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Escape");
    expect(button.textContent?.trim().length).toBeGreaterThan(0);
    expect(button.style.getPropertyValue("--_dcf-math-keyboard-close-top")).toBe("500px");
    expect(button.style.getPropertyValue("--_dcf-math-keyboard-close-right")).toBe("22px");

    keyboard.boundingRect = { x: 0, y: 400, width: 800, height: 250 };
    keyboard.dispatch("geometrychange");
    expect(button.style.getPropertyValue("--_dcf-math-keyboard-close-top")).toBe("400px");
    expect(button.style.getPropertyValue("--_dcf-math-keyboard-close-right")).toBe("232px");
    expect(document.querySelectorAll(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toHaveLength(1);

    act(() => {
      translate.use("pt");
    });
    await waitFor(() =>
      expect(button.getAttribute("aria-label")).toBe("Fechar teclado virtual")
    );
    expect(button.title).toBe("Fechar teclado virtual");

    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(keyboard.hide).toHaveBeenCalledTimes(1);
    expect(keyboard.visible).toBe(false);
    expect(document.activeElement).toBe(field);
    expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toBeNull();
  });

  it("closes the virtual keyboard on Escape and returns focus to the field", async () => {
    const keyboard = new FakeVirtualKeyboard();
    installVirtualKeyboard(keyboard);
    const { container } = renderMathInput({ name: "formula" });
    const field = fieldOf(container);
    await waitFor(() => expect(keyboard.listenerCount("virtual-keyboard-toggle")).toBe(1));
    field.tabIndex = 0;
    field.focus();

    const hiddenEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    field.dispatchEvent(hiddenEscape);
    expect(hiddenEscape.defaultPrevented).toBe(false);
    expect(keyboard.hide).not.toHaveBeenCalled();

    keyboard.open();
    await waitFor(() =>
      expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).not.toBeNull()
    );
    const escape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    field.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(keyboard.hide).toHaveBeenCalledTimes(1);
    expect(keyboard.visible).toBe(false);
    expect(document.activeElement).toBe(field);
    expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toBeNull();

    keyboard.open();
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true })
    );
    expect(keyboard.visible).toBe(true);
    expect(keyboard.hide).toHaveBeenCalledTimes(1);
  });

  it("closes the virtual keyboard and detaches listeners on unmount", async () => {
    const keyboard = new FakeVirtualKeyboard();
    installVirtualKeyboard(keyboard);
    const { container, unmount } = renderMathInput({ name: "formula" });
    const field = fieldOf(container);
    await waitFor(() => expect(keyboard.listenerCount("virtual-keyboard-toggle")).toBe(1));
    field.tabIndex = 0;
    field.focus();
    keyboard.open();
    await waitFor(() =>
      expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).not.toBeNull()
    );

    unmount();
    expect(keyboard.hide).toHaveBeenCalledTimes(1);
    expect(keyboard.visible).toBe(false);
    expect(keyboard.listenerCount("virtual-keyboard-toggle")).toBe(0);
    expect(keyboard.listenerCount("before-virtual-keyboard-toggle")).toBe(0);
    expect(keyboard.listenerCount("geometrychange")).toBe(0);
    expect(document.querySelector(".ML__keyboard")).toBeNull();
    expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toBeNull();
    expect(() =>
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    ).not.toThrow();
    expect(keyboard.hide).toHaveBeenCalledTimes(1);
  });

  it("closes the global virtual keyboard when the router location changes", async () => {
    const keyboard = new FakeVirtualKeyboard();
    installVirtualKeyboard(keyboard);
    const navigateRef: { current?: (to: string) => void } = {};
    function NavProbe(): null {
      const navigate = useNavigate();
      navigateRef.current = navigate;
      return null;
    }
    const { container } = render(
      <MemoryRouter initialEntries={["/math"]}>
        <RgxServicesProvider>
          <DecafMathInput name="formula" />
          <NavProbe />
        </RgxServicesProvider>
      </MemoryRouter>
    );
    const field = fieldOf(container);
    await waitFor(() => expect(keyboard.listenerCount("virtual-keyboard-toggle")).toBe(1));
    field.tabIndex = 0;
    field.focus();
    keyboard.open();
    await waitFor(() =>
      expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).not.toBeNull()
    );
    expect(keyboard.visible).toBe(true);

    act(() => {
      navigateRef.current?.("/leaving-math-page");
    });
    await waitFor(() => expect(keyboard.hide).toHaveBeenCalledTimes(1));
    expect(keyboard.visible).toBe(false);
    expect(document.querySelector(`.${MATH_KEYBOARD_CLOSE_CLASS}`)).toBeNull();
    expect(container.querySelector("math-field")).toBeTruthy();

    const standalone = renderMathInput({ name: "standalone" });
    const standaloneField = fieldOf(standalone.container);
    await waitFor(() => expect(standaloneField.mathVirtualKeyboardPolicy).toBe("manual"));
  });

  it("keeps the math stylesheet parts custom properties and palette tokens", () => {
    const inputCss = read(`${FOLDER}/math-input.css`);
    expect(inputCss).toContain('@import "mathlive/fonts.css";');
    expect(inputCss).toContain("--ML__static-fonts: true");
    expect(inputCss).toMatch(
      /--_dcf-math-font-size:\s*var\(--dcf-math-font-size-default,\s*var\(--text-base\)\);/
    );
    expect(inputCss).toMatch(/font-size:\s*var\(--_dcf-math-font-size\);/);
    expect(inputCss).toMatch(
      /math-field\[data-size="small"\]\s*\{\s*--_dcf-math-font-size:\s*var\(--dcf-math-font-size-small,\s*var\(--text-sm\)\);\s*\}/
    );
    expect(inputCss).toMatch(
      /math-field\[data-size="large"\]\s*\{\s*--_dcf-math-font-size:\s*var\(--dcf-math-font-size-large,\s*calc\(var\(--text-lg\) \+ 0\.125rem\)\);\s*\}/
    );
    expect(inputCss).toMatch(
      /padding:\s*var\(--dcf-math-padding-block,\s*calc\(var\(--dcf-control-height\) \* 0\.125\)\)\s+var\(--dcf-math-padding-inline,\s*calc\(var\(--dcf-font-size\) \+ 0\.125rem\)\);/
    );
    expect(inputCss).toMatch(
      /math-field::part\(container\)\s*\{[^}]*position:\s*relative;[^}]*padding:\s*0 calc\(2 \* var\(--_dcf-math-toggle\) \+ 2 \* var\(--_dcf-math-toggle-gap\)\) 0 0;[^}]*min-height:\s*0;[^}]*\}/
    );
    expect(inputCss).toMatch(
      /--_dcf-math-toggle:\s*var\(\s*--dcf-math-toggle-size,\s*max\(1\.5rem,\s*calc\(var\(--_dcf-math-font-size\) \* 1\.75\)\)\s*\);/
    );
    expect(inputCss).toMatch(
      /math-field::part\(virtual-keyboard-toggle\),\s*math-field::part\(menu-toggle\)\s*\{[^}]*position:\s*absolute;[^}]*top:\s*50%;[^}]*transform:\s*translateY\(-50%\);[^}]*width:\s*var\(--_dcf-math-toggle\);[^}]*height:\s*var\(--_dcf-math-toggle\);[^}]*min-width:\s*var\(--_dcf-math-toggle\);[^}]*min-height:\s*var\(--_dcf-math-toggle\);[^}]*margin-right:\s*var\(--_dcf-math-toggle-gap\);/
    );
    expect(inputCss).toMatch(/math-field::part\(menu-toggle\)\s*\{\s*right:\s*0;\s*\}/);
    expect(inputCss).toMatch(
      /math-field::part\(virtual-keyboard-toggle\)\s*\{\s*right:\s*calc\(var\(--_dcf-math-toggle\) \+ var\(--_dcf-math-toggle-gap\)\);\s*\}/
    );
    expect(inputCss).toMatch(
      /math-field\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*justify-content:\s*center;/
    );
    for (const property of [
      "--dcf-math-font-size-small",
      "--dcf-math-font-size-default",
      "--dcf-math-font-size-large",
      "--dcf-math-padding-block",
      "--dcf-math-padding-inline",
      "--dcf-math-toggle-size",
      "--dcf-math-toggle-gap",
    ]) {
      expect(inputCss).toMatch(new RegExp(`var\\(\\s*${property},`));
    }
    expect(inputCss).toContain("math-field.dcf-palette-dark");
    expect(inputCss).toContain("var(--dcf-color-gray-4)");
    expect(inputCss).toContain("var(--dcf-color-gray-5)");
    expect(inputCss).toContain("var(--dcf-color-primary)");
    expect(inputCss).not.toMatch(/:focus-within/);
    expect(inputCss).not.toMatch(/(?:^|[^-])outline\s*:/);
    expect(inputCss).not.toMatch(/box-shadow\s*:/);
    expect(inputCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);

    const keyboardCss = read(`${FOLDER}/math-keyboard.css`);
    expect(keyboardCss).toContain(".ML__keyboard .MLK__toolbar");
    expect(keyboardCss).toContain(
      "padding-right: calc(var(--_dcf-math-keyboard-close-size) + 0.75rem);"
    );
    expect(keyboardCss).toMatch(
      /\.dcf-math-keyboard-close\s*\{[^}]*position:\s*fixed;[^}]*width:\s*var\(--_dcf-math-keyboard-close-size\);[^}]*height:\s*var\(--_dcf-math-keyboard-close-size\);/
    );
    expect(keyboardCss).toContain("max(2rem,");
    expect(keyboardCss).toContain("var(--dcf-color-primary)");
    expect(keyboardCss).toMatch(/\.dcf-math-keyboard-close:focus-visible\s*\{[^}]*outline:/);
    expect(keyboardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
});
