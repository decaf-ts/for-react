/**
 * @module tests/unit/components/code-editor.spec
 * @description Proves the `DecafCodeEditor` contract: entry surface and registration, component
 * folder/theme parity/README/stories, theme override, StrictMode and server rendering, props and
 * React 19 ref handle, lazy CodeMirror mount and native fallback, mode reconfiguration, controlled
 * document synchronization and echo suppression, theme slots and geometry, One Dark and palette
 * syntax classes, dark palette class toggle, accessible naming, focus indicator and caller updates.
 */
import React, { StrictMode, createRef } from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditorView } from "@codemirror/view";
import { forEachDiagnostic, forceLinting } from "@codemirror/lint";
import { highlightingFor } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as codeEditorEntry from "../../../src/code-editor";
import * as codeEditorLoader from "../../../src/code-editor/components/code-editor/code-editor-loader";
import type { CodeMirrorModules } from "../../../src/code-editor/components/code-editor/code-editor-loader";
import {
  DecafCodeEditor,
  codeEditorSyntaxTokens,
  codeEditorTheme,
  registerCodeEditorComponents,
  type DecafCodeEditorHandle,
  type DecafCodeEditorProps,
} from "../../../src/code-editor";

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

function mockLoaderNull(): jest.SpyInstance {
  return jest.spyOn(codeEditorLoader, "loadCodeMirror").mockResolvedValue(null);
}

function renderEditor(
  props: DecafCodeEditorProps = {},
  options: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const ref = createRef<DecafCodeEditorHandle>();
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafCodeEditorProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafCodeEditor ref={ref} {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCodeEditorProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, ref, translate };
}

async function waitForView(
  ref: React.RefObject<DecafCodeEditorHandle | null>
): Promise<EditorView> {
  await waitFor(() => expect(ref.current?.view).toBeDefined());
  const view = ref.current?.view;
  if (!view) throw new Error("CodeMirror view was not mounted");
  return view;
}

async function waitForEditorDom(container: HTMLElement): Promise<void> {
  await waitFor(() =>
    expect(container.querySelector(".cm-content")).not.toBeNull()
  );
}

function hostOf(container: HTMLElement): HTMLElement {
  return container.querySelector(".dcf-code-editor-host") as HTMLElement;
}

function expectSlotRendered(classes: string, root: HTMLElement): void {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const rendered = Array.from(root.querySelectorAll<HTMLElement>("*")).find(
    (element) => tokens.every((token) => element.classList.contains(token))
  );
  expect([classes, Boolean(rendered)]).toEqual([classes, true]);
  for (const token of tokens)
    expect([`${classes} -> ${token}`, rendered?.classList.contains(token)]).toEqual(
      [`${classes} -> ${token}`, true]
    );
}

describe("DecafCodeEditor", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        component: { code_editor: { aria_label: "Code editor" } },
      },
      pt: {
        ...(originalCache.pt ?? {}),
        component: { code_editor: { aria_label: "Editor de código" } },
      },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("exports the DecafCodeEditor entry surface without the old aliases", () => {
    const runtime = codeEditorEntry as Record<string, unknown>;
    expect(runtime["DecafCodeEditor"]).toBe(DecafCodeEditor);
    expect(runtime["codeEditorTheme"]).toBe(codeEditorTheme);
    expect(runtime["codeEditorSyntaxTokens"]).toBe(codeEditorSyntaxTokens);
    expect(typeof runtime["registerCodeEditorComponents"]).toBe("function");
    expect(Object.keys(runtime).sort()).toEqual([
      "DecafCodeEditor",
      "codeEditorSyntaxTokens",
      "codeEditorTheme",
      "registerCodeEditorComponents",
    ]);
    expect(runtime["CodeEditor"]).toBeUndefined();
    expect(runtime["CodeEditorComponent"]).toBeUndefined();
    expect(runtime["RgxCodeEditor"]).toBeUndefined();

    const source = read("src/code-editor/public-api.ts");
    for (const name of [
      "DecafCodeEditor",
      "DecafCodeEditorProps",
      "DecafCodeEditorHandle",
      "CodeEditorMode",
      "ICodeEditorTheme",
      "codeEditorTheme",
      "ICodeEditorSyntaxTokens",
      "codeEditorSyntaxTokens",
      "registerCodeEditorComponents",
    ]) {
      expect([name, new RegExp(`\\b${name}\\b`).test(source)]).toEqual([
        name,
        true,
      ]);
    }
    expect(source).not.toMatch(/\bCodeEditorComponent\b/);
    expect(source).not.toMatch(/\bRgxCodeEditor\b/);
  });

  it("registers the ngx-decaf-code-editor tag as display without import side effects", () => {
    expect(RgxComponentRegistry.get("ngx-decaf-code-editor")).toBeUndefined();

    registerCodeEditorComponents();
    const entry = RgxComponentRegistry.entry("ngx-decaf-code-editor");
    expect(entry.component).toBe(DecafCodeEditor);
    expect(entry.kind).toBe("display");

    expect(() => registerCodeEditorComponents()).not.toThrow();
    expect(RgxComponentRegistry.get("ngx-decaf-code-editor")).toBe(
      DecafCodeEditor
    );
  });

  it("ships the component folder with a type-only theme, README and stories", () => {
    for (const file of [
      "src/code-editor/components/code-editor/DecafCodeEditor.tsx",
      "src/code-editor/components/code-editor/code-editor-loader.ts",
      "src/code-editor/components/code-editor/theme.ts",
      "src/code-editor/components/code-editor/README.md",
      "src/code-editor/components/code-editor/DecafCodeEditor.stories.tsx",
      "src/code-editor/register-code-editor.ts",
      "src/code-editor/public-api.ts",
      "src/code-editor/index.ts",
      "src/code-editor/README.md",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }

    const themeSource = read("src/code-editor/components/code-editor/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface ICodeEditorTheme");
    expect(themeSource).toContain("export interface ICodeEditorSyntaxTokens");
    expect(themeSource).toContain("as const satisfies ICodeEditorTheme");
    expect(themeSource).toContain("as const satisfies ICodeEditorSyntaxTokens");

    const componentSource = read(
      "src/code-editor/components/code-editor/DecafCodeEditor.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    const storySource = read(
      "src/code-editor/components/code-editor/DecafCodeEditor.stories.tsx"
    );
    for (const name of [
      "Default",
      "CodeWithSyntaxError",
      "Formula",
      "Empty",
      "CallerClasses",
      "CustomHeight",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, storySource.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }

    const entryReadme = read("src/code-editor/README.md");
    for (const section of [
      "Controlled-view contract",
      "Fallback",
      "Theme override",
      "Testing",
    ]) {
      expect([section, entryReadme.includes(section)]).toEqual([section, true]);
    }
    const componentReadme = read(
      "src/code-editor/components/code-editor/README.md"
    );
    for (const section of ["Consumer API", "Gotchas", "Testing"]) {
      expect([section, componentReadme.includes(section)]).toEqual([
        section,
        true,
      ]);
    }
  });

  it("merges the theme override into every active slot", async () => {
    const code = renderEditor({ mode: "code", code: "const a = 1;" });
    await waitForEditorDom(code.container);
    expectThemeOverrideRendered({
      theme: codeEditorTheme,
      rerender: (theme) =>
        code.rerender({ mode: "code", code: "const a = 1;", theme }),
      container: code.container,
    });

    code.rerender({ mode: "formula", code: "a + b" });
    await waitFor(() =>
      expect(
        hostOf(code.container).classList.contains(
          "dcf-code-editor-host--formula"
        )
      ).toBe(true)
    );
    expectThemeOverrideRendered({
      theme: codeEditorTheme,
      rerender: (theme) =>
        code.rerender({ mode: "formula", code: "a + b", theme }),
      container: code.container,
    });
    code.unmount();

    mockLoaderNull();
    const fallback = renderEditor({ mode: "formula", code: "a + b" });
    await waitFor(() =>
      expect(
        fallback.container.querySelector("textarea.dcf-code-editor-fallback")
      ).not.toBeNull()
    );
    expectThemeOverrideRendered({
      theme: codeEditorTheme,
      rerender: (theme) =>
        fallback.rerender({ mode: "formula", code: "a + b", theme }),
      container: fallback.container,
    });
    fallback.unmount();
  });

  it("renders under StrictMode and on the server without window or CodeMirror import", async () => {
    const loaderSpy = jest.spyOn(codeEditorLoader, "loadCodeMirror");
    const strict = render(
      <StrictMode>
        <DecafCodeEditor code="const a = 1;" />
      </StrictMode>
    );
    await waitForEditorDom(strict.container);
    expect(loaderSpy).toHaveBeenCalled();
    strict.unmount();
    loaderSpy.mockRestore();

    const serverSpy = jest.spyOn(codeEditorLoader, "loadCodeMirror");
    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    let markup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      markup = renderToStaticMarkup(<DecafCodeEditor code="const a = 1;" />);
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
    }
    expect(markup).toContain("dcf-code-editor-host");
    expect(markup).not.toContain("cm-editor");
    expect(serverSpy).not.toHaveBeenCalled();
    serverSpy.mockRestore();

    const sources =
      read("src/code-editor/components/code-editor/DecafCodeEditor.tsx") +
      read("src/code-editor/components/code-editor/code-editor-loader.ts");
    for (const line of sources
      .split("\n")
      .filter((candidate) => /^\s*import\s.*@codemirror/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
  });

  it("declares the for-angular props with their defaults and unions", async () => {
    const defaults = renderEditor();
    await waitForEditorDom(defaults.container);
    const defaultHost = hostOf(defaults.container);
    expect(defaultHost.classList.contains("dcf-code-editor-host")).toBe(true);
    for (const token of codeEditorTheme.hostSized.split(/\s+/)) {
      expect(defaultHost.classList.contains(token)).toBe(true);
    }
    expect(defaults.ref.current?.view?.state.doc.toString()).toBe("");
    expect(defaultHost.style.height).toBe("");
    expect(defaultHost.style.minHeight).toBe("");
    expect(defaults.container.querySelector("textarea")).toBeNull();
    defaults.unmount();

    const props: DecafCodeEditorProps = {
      mode: "formula",
      code: "a + b",
      placeholder: "expr",
      ariaLabel: "Named editor",
      className: "caller-class",
      height: "240px",
      minHeight: "120px",
      enableDarkMode: false,
      uid: "editor-instance",
      locale: "pt",
      refreshing: false,
      handlers: {},
      events: {},
      onCodeChange: () => undefined,
      onModeChange: () => undefined,
      onLocaleChange: () => undefined,
      onRefreshingChange: () => undefined,
      onListen: () => undefined,
    };
    const configured = renderEditor(props);
    const host = hostOf(configured.container);
    expect(host.id).toBe("editor-instance");
    expect(host.classList.contains("caller-class")).toBe(true);
    for (const token of codeEditorTheme.hostFormula.split(/\s+/)) {
      expect(host.classList.contains(token)).toBe(true);
    }
    expect(host.style.height).toBe("");
    expect(host.style.minHeight).toBe("");
    for (const attribute of [
      "locale",
      "refreshing",
      "handlers",
      "events",
      "uid",
      "enableDarkMode",
      "placeholder",
      "ariaLabel",
    ]) {
      expect([attribute, host.hasAttribute(attribute)]).toEqual([
        attribute,
        false,
      ]);
    }
    await waitForEditorDom(configured.container);
    expect(
      configured.container.querySelector(".cm-content")?.textContent
    ).toContain("a + b");
    configured.unmount();

    const codeMode: DecafCodeEditorProps = { mode: "code" };
    const formulaMode: DecafCodeEditorProps = { mode: "formula" };
    expect(codeMode.mode).toBe("code");
    expect(formulaMode.mode).toBe("formula");
  });

  it("exposes the React 19 ref handle with view, state, editor and focus", async () => {
    const ref = createRef<DecafCodeEditorHandle>();
    const { unmount } = render(
      <DecafCodeEditor ref={ref} code="const a = 1;" />
    );
    expect(ref.current).toBeTruthy();
    expect(ref.current?.view).toBeUndefined();
    expect(ref.current?.state).toBeUndefined();
    expect(ref.current?.editor).toBeUndefined();
    expect(() => ref.current?.focus()).not.toThrow();

    const view = await waitForView(ref);
    expect(ref.current?.state).toBe(view.state);
    expect(ref.current?.editor).toBe(view.dom);
    const focusSpy = jest.spyOn(view, "focus");
    ref.current?.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);

    unmount();
    expect(ref.current?.view).toBeUndefined();
  });

  it("mounts a real CodeMirror editor lazily inside the host element", async () => {
    const loaderSpy = jest.spyOn(codeEditorLoader, "loadCodeMirror");
    const { container, unmount } = renderEditor({ code: "const a = 1;" });
    expect(loaderSpy).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        container.querySelector(".dcf-code-editor-host .cm-editor")
      ).not.toBeNull()
    );
    expect(container.querySelector("textarea")).toBeNull();
    unmount();
  });

  it("falls back to the textarea when a CodeMirror module fails to load", async () => {
    mockLoaderNull();
    const { container, unmount } = renderEditor({ code: "return $input;" });
    await waitFor(() =>
      expect(
        container.querySelector("textarea.dcf-code-editor-fallback")
      ).not.toBeNull()
    );
    expect(container.querySelector(".cm-editor")).toBeNull();
    unmount();
  });

  it("sizes the fallback textarea by mode and auto-grows only in formula mode", async () => {
    mockLoaderNull();
    const code = renderEditor({ mode: "code" });
    await waitFor(() =>
      expect(code.container.querySelector("textarea")).not.toBeNull()
    );
    const codeArea = code.container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(codeArea.rows).toBe(8);
    expect(codeArea.classList.contains("field-sizing-content")).toBe(false);
    code.unmount();

    const formula = renderEditor({ mode: "formula" });
    await waitFor(() =>
      expect(formula.container.querySelector("textarea")).not.toBeNull()
    );
    const formulaArea = formula.container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(formulaArea.rows).toBe(1);
    expect(formulaArea.classList.contains("field-sizing-content")).toBe(true);
    formula.unmount();
  });

  it("binds code, placeholder and resolved aria label on the fallback textarea", async () => {
    mockLoaderNull();
    const { container, rerender } = renderEditor({
      code: "return $input;",
      placeholder: "Enter code",
      ariaLabel: "Code input",
    });
    await waitFor(() =>
      expect(container.querySelector("textarea")).not.toBeNull()
    );
    const textarea = container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    expect(textarea.value).toBe("return $input;");
    expect(textarea.placeholder).toBe("Enter code");
    expect(textarea.getAttribute("aria-label")).toBe("Code input");

    rerender({ code: "return $input;", placeholder: "Enter code", ariaLabel: "" });
    expect(textarea.getAttribute("aria-label")).toBe("Code editor");
  });

  it("emits onCodeChange and node.emit codeChange from the fallback textarea", async () => {
    mockLoaderNull();
    const onCodeChange = jest.fn();
    const node = { emit: jest.fn() } as unknown as IRgxNode;
    const { container } = renderEditor({ node, onCodeChange });
    await waitFor(() =>
      expect(container.querySelector("textarea")).not.toBeNull()
    );
    const textarea = container.querySelector(
      "textarea"
    ) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "return $input.text;" } });
    expect(onCodeChange).toHaveBeenCalledWith("return $input.text;");
    expect(node.emit).toHaveBeenCalledWith("codeChange", "return $input.text;");
  });

  it("destroys the mounted view once on unmount and ignores load after unmount", async () => {
    const mounted = renderEditor({ code: "const a = 1;" });
    const view = await waitForView(mounted.ref);
    const destroySpy = jest.spyOn(view, "destroy");
    mounted.unmount();
    expect(destroySpy).toHaveBeenCalledTimes(1);

    let resolveLoad: (value: CodeMirrorModules | null) => void = () => undefined;
    const pending = new Promise<CodeMirrorModules | null>((resolve) => {
      resolveLoad = resolve;
    });
    const loaderSpy = jest
      .spyOn(codeEditorLoader, "loadCodeMirror")
      .mockReturnValue(pending);
    const late = renderEditor();
    expect(loaderSpy).toHaveBeenCalled();
    late.unmount();
    await act(async () => {
      resolveLoad(null);
      await pending;
    });
    expect(late.container.querySelector("textarea")).toBeNull();
    expect(late.container.querySelector(".cm-editor")).toBeNull();
  });

  it("enables line numbers, fold gutter, lint gutter and only the compile-only Syntax diagnostic in code mode", async () => {
    const { container, ref } = renderEditor({
      mode: "code",
      code: "return $input.value * ;",
    });
    const view = await waitForView(ref);
    expect(container.querySelector(".cm-lineNumbers")).not.toBeNull();
    expect(container.querySelector(".cm-foldGutter")).not.toBeNull();
    expect(container.querySelector(".cm-gutter-lint")).not.toBeNull();

    forceLinting(view);
    await waitFor(() => {
      const messages: string[] = [];
      forEachDiagnostic(view.state, (diagnostic) =>
        messages.push(diagnostic.message)
      );
      expect(messages).toHaveLength(1);
      expect(messages[0]).toMatch(/^Syntax: /);
    });
  });

  it("reports no diagnostic for empty or whitespace-only code in code mode", async () => {
    const empty = renderEditor({ mode: "code", code: "" });
    const emptyView = await waitForView(empty.ref);
    forceLinting(emptyView);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    let emptyCount = 0;
    forEachDiagnostic(emptyView.state, () => (emptyCount += 1));
    expect(emptyCount).toBe(0);
    empty.unmount();

    const whitespace = renderEditor({ mode: "code", code: "   \n  " });
    const whitespaceView = await waitForView(whitespace.ref);
    forceLinting(whitespaceView);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    let whitespaceCount = 0;
    forEachDiagnostic(whitespaceView.state, () => (whitespaceCount += 1));
    expect(whitespaceCount).toBe(0);
  });

  it("omits line numbers, fold gutter and diagnostics in formula mode with the formula host slot", async () => {
    const { container, ref } = renderEditor({
      mode: "formula",
      code: "const = ;",
    });
    const view = await waitForView(ref);
    expect(container.querySelector(".cm-lineNumbers")).toBeNull();
    expect(container.querySelector(".cm-foldGutter")).toBeNull();
    expect(container.querySelector(".cm-gutter-lint")).toBeNull();

    forceLinting(view);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    let count = 0;
    forEachDiagnostic(view.state, () => (count += 1));
    expect(count).toBe(0);

    const host = hostOf(container);
    for (const token of codeEditorTheme.hostFormula.split(/\s+/)) {
      expect(host.classList.contains(token)).toBe(true);
    }
    for (const token of codeEditorTheme.hostSized.split(/\s+/)) {
      expect(host.classList.contains(token)).toBe(false);
    }
  });

  it("reconfigures the live view when the mode prop changes keeping the same view instance", async () => {
    const { container, ref, rerender } = renderEditor({
      mode: "code",
      code: "const a = 1;",
    });
    const view = await waitForView(ref);
    expect(container.querySelector(".cm-lineNumbers")).not.toBeNull();

    rerender({ mode: "formula", code: "const a = 1;" });
    await waitFor(() =>
      expect(container.querySelector(".cm-lineNumbers")).toBeNull()
    );
    expect(container.querySelector(".cm-gutter-lint")).toBeNull();
    expect(
      hostOf(container).classList.contains("dcf-code-editor-host--formula")
    ).toBe(true);

    rerender({ mode: "code", code: "const a = 1;" });
    await waitFor(() =>
      expect(container.querySelector(".cm-lineNumbers")).not.toBeNull()
    );
    expect(container.querySelector(".cm-gutter-lint")).not.toBeNull();
    expect(ref.current?.view).toBe(view);
  });

  it("seeds the editor with the initial code value", async () => {
    const { container } = renderEditor({ code: "const a = 1;" });
    await waitForEditorDom(container);
    expect(container.querySelector(".cm-content")?.textContent).toContain(
      "const a = 1;"
    );
  });

  it("emits onCodeChange and node.emit codeChange on document edits", async () => {
    const onCodeChange = jest.fn();
    const node = { emit: jest.fn() } as unknown as IRgxNode;
    const { ref } = renderEditor({
      code: "const a = 1;",
      onCodeChange,
      node,
    });
    const view = await waitForView(ref);
    act(() => {
      view.dispatch({ changes: { from: 0, to: 0, insert: "// edited\n" } });
    });
    expect(onCodeChange).toHaveBeenCalledWith("// edited\nconst a = 1;");
    expect(node.emit).toHaveBeenCalledWith(
      "codeChange",
      "// edited\nconst a = 1;"
    );
  });

  it("syncs a changed code prop into the existing view without dispatching equal values", async () => {
    const { ref, rerender } = renderEditor({ code: "const a = 1;" });
    const view = await waitForView(ref);
    const dispatchSpy = jest.spyOn(view, "dispatch");

    rerender({ code: "const a = 1;" });
    expect(dispatchSpy).not.toHaveBeenCalled();

    rerender({ code: "const b = 2;" });
    await waitFor(() =>
      expect(view.state.doc.toString()).toBe("const b = 2;")
    );
    expect(dispatchSpy).toHaveBeenCalled();
  });

  it("suppresses echo updates and preserves selection after emitting", async () => {
    const onCodeChange = jest.fn();
    const { ref, rerender } = renderEditor({
      code: "const a = 1;",
      onCodeChange,
    });
    const view = await waitForView(ref);
    act(() => {
      view.dispatch({ changes: { from: 0, to: 0, insert: "// edited\n" } });
    });
    const emitted = view.state.doc.toString();
    expect(onCodeChange).toHaveBeenLastCalledWith(emitted);

    act(() => {
      view.dispatch({ selection: { anchor: 2 } });
    });
    expect(view.state.selection.main.head).toBe(2);

    const dispatchSpy = jest.spyOn(view, "dispatch");
    rerender({ code: emitted, onCodeChange });
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(view.state.selection.main.head).toBe(2);
    expect(view.state.doc.toString()).toBe(emitted);
  });

  it("renders every theme slot in code mode, formula mode and the fallback", async () => {
    const code = renderEditor({ mode: "code", code: "const a = 1;" });
    await waitForEditorDom(code.container);
    expectSlotRendered(codeEditorTheme.host, code.container);
    expectSlotRendered(codeEditorTheme.hostSized, code.container);

    code.rerender({ mode: "formula", code: "a + b" });
    await waitFor(() =>
      expect(
        hostOf(code.container).classList.contains(
          "dcf-code-editor-host--formula"
        )
      ).toBe(true)
    );
    expectSlotRendered(codeEditorTheme.hostFormula, code.container);
    code.unmount();

    mockLoaderNull();
    const fallback = renderEditor({ mode: "formula", code: "a + b" });
    await waitFor(() =>
      expect(
        fallback.container.querySelector("textarea.dcf-code-editor-fallback")
      ).not.toBeNull()
    );
    expectSlotRendered(codeEditorTheme.fallback, fallback.container);
    expectSlotRendered(codeEditorTheme.fallbackFormula, fallback.container);
    fallback.unmount();
  });

  it("sets the inline height and minHeight from the inputs", async () => {
    const { container } = renderEditor({ height: "240px", minHeight: "120px" });
    await waitForEditorDom(container);
    const host = hostOf(container);
    expect(host.style.height).toBe("240px");
    expect(host.style.minHeight).toBe("120px");
  });

  it("carries the var-based default classes and ignores height and minHeight in formula mode", async () => {
    const { container, rerender } = renderEditor({ code: "const a = 1;" });
    await waitForEditorDom(container);
    let host = hostOf(container);
    for (const token of codeEditorTheme.hostSized.split(/\s+/)) {
      expect(host.classList.contains(token)).toBe(true);
    }
    expect(codeEditorTheme.hostSized).toContain(
      "var(--code-editor-height,160px)"
    );
    expect(codeEditorTheme.hostSized).toContain(
      "var(--code-editor-min-height,160px)"
    );
    expect(codeEditorTheme.hostFormula).toContain(
      "min-h-[calc(var(--dcf-control-height)-0.5rem)]"
    );
    expect(codeEditorTheme.hostFormula).not.toContain("min-h-7");
    expect(host.style.height).toBe("");
    expect(host.style.minHeight).toBe("");

    rerender({
      mode: "formula",
      code: "const a = 1;",
      height: "240px",
      minHeight: "120px",
    });
    await waitFor(() =>
      expect(
        hostOf(container).classList.contains("dcf-code-editor-host--formula")
      ).toBe(true)
    );
    host = hostOf(container);
    for (const token of codeEditorTheme.hostSized.split(/\s+/)) {
      expect(host.classList.contains(token)).toBe(false);
    }
    expect(host.style.height).toBe("");
    expect(host.style.minHeight).toBe("");
  });

  it("keeps One Dark in light, dark and enableDarkMode false and recolours the syntax tokens", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { ref } = renderEditor({ code: "const a = 1;" }, { media });
      const view = await waitForView(ref);
      expect(view.state.facet(EditorView.darkTheme)).toBe(true);
      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(view.state.facet(EditorView.darkTheme)).toBe(true);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(view.state.facet(EditorView.darkTheme)).toBe(true);
      expect(highlightingFor(view.state, [tags.keyword])).toContain(
        codeEditorSyntaxTokens.violet
      );
      expect(highlightingFor(view.state, [tags.name])).toContain(
        codeEditorSyntaxTokens.coral
      );
      expect(highlightingFor(view.state, [tags.comment])).toContain(
        codeEditorSyntaxTokens.stone
      );
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }

    const disabled = renderEditor({
      enableDarkMode: false,
      code: "const a = 1;",
    });
    const disabledView = await waitForView(disabled.ref);
    expect(disabledView.state.facet(EditorView.darkTheme)).toBe(true);
    disabled.unmount();
  });

  it("applies the three palette syntax classes to rendered keyword, name and comment spans", async () => {
    const { container } = renderEditor({
      mode: "code",
      code: "const answer = { value: 42 };\n// note\n",
    });
    await waitForEditorDom(container);
    await waitFor(() => {
      const keyword = container.querySelector(
        ".cm-content .text-primary-300"
      ) as HTMLElement | null;
      expect(keyword).not.toBeNull();
      expect(keyword?.textContent).toBe("const");
      const comment = container.querySelector(
        ".cm-content .text-gray-400"
      ) as HTMLElement | null;
      expect(comment).not.toBeNull();
      expect(comment?.textContent).toContain("// note");
    });
    const nameSpans = Array.from(
      container.querySelectorAll(".cm-content .text-error-300")
    ).map((element) => element.textContent);
    expect(nameSpans).toContain("value");
  });

  it("toggles dcf-palette-dark on the host with the media service and enableDarkMode", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, ref, rerender } = renderEditor(
        { code: "const a = 1;" },
        { media }
      );
      const view = await waitForView(ref);
      const host = hostOf(container);
      expect(host.classList.contains("dcf-palette-dark")).toBe(false);

      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(hostOf(container).classList.contains("dcf-palette-dark")).toBe(
        true
      );
      expect(ref.current?.view).toBe(view);

      await act(async () => {
        await media.setColorScheme("light");
      });
      expect(hostOf(container).classList.contains("dcf-palette-dark")).toBe(
        false
      );
      expect(ref.current?.view).toBe(view);

      rerender({ code: "const a = 1;", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(hostOf(container).classList.contains("dcf-palette-dark")).toBe(
        false
      );
      expect(ref.current?.view).toBe(view);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("resolves the accessible name from ariaLabel or the translated catalog key and updates on language change", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, ref, rerender } = renderEditor(
      { code: "const a = 1;" },
      { translate }
    );
    const view = await waitForView(ref);
    expect(
      container.querySelector(".cm-content")?.getAttribute("aria-label")
    ).toBe("Code editor");

    await act(async () => {
      translate.use("pt");
    });
    await waitFor(() =>
      expect(
        container.querySelector(".cm-content")?.getAttribute("aria-label")
      ).toBe("Editor de código")
    );

    rerender({ code: "const a = 1;", ariaLabel: "Transform expression" });
    await waitFor(() =>
      expect(
        container.querySelector(".cm-content")?.getAttribute("aria-label")
      ).toBe("Transform expression")
    );

    rerender({ code: "const a = 1;", ariaLabel: "" });
    await waitFor(() =>
      expect(
        container.querySelector(".cm-content")?.getAttribute("aria-label")
      ).toBe("Editor de código")
    );
    expect(ref.current?.view).toBe(view);
  });

  it("uses one focus indicator on the host and fallback and installs the transparent CodeMirror focus outline", async () => {
    const hostTokens = codeEditorTheme.host.split(/\s+/).filter(Boolean);
    for (const token of [
      "focus-within:border-primary-500",
      "focus-within:ring-3",
      "focus-within:ring-primary-500/20",
      "dark:focus-within:border-primary-300",
    ]) {
      expect([token, hostTokens.includes(token)]).toEqual([token, true]);
    }
    const fallbackTokens = codeEditorTheme.fallback
      .split(/\s+/)
      .filter(Boolean);
    for (const token of [
      "focus:outline-hidden",
      "focus:ring-3",
      "focus:border-primary-500",
      "focus:ring-primary-500/20",
      "dark:focus:border-primary-300",
    ]) {
      expect([token, fallbackTokens.includes(token)]).toEqual([token, true]);
    }
    expect(
      fallbackTokens.filter((token) => token.startsWith("focus-visible:outline-"))
    ).toEqual([]);
    expect(fallbackTokens.filter((token) => /outline-/.test(token))).toEqual([
      "focus:outline-hidden",
    ]);

    const { ref } = renderEditor({ code: "const a = 1;" });
    await waitForView(ref);
    const styles = Array.from(document.querySelectorAll("style"))
      .map((style) => style.textContent ?? "")
      .join("\n");
    const focusedRules = Array.from(
      styles.matchAll(/[^{}]*cm-focused[^{}]*\{[^}]*\}/g)
    ).map((match) => match[0]);
    const transparentOutline = focusedRules.find(
      (rule) =>
        /outline:\s*2px solid transparent/.test(rule) &&
        /outline-offset:\s*-2px/.test(rule)
    );
    expect(transparentOutline).toBeTruthy();
  });

  it("updates the demo caller to DecafCodeEditor", () => {
    for (const file of ["demo/models/CodeEditorPageModel.ts"]) {
      const source = read(file);
      expect([file, source.includes("ngx-decaf-code-editor")]).toEqual([file, true]);
      const stripped = source.replace(/ngx-decaf-code-editor/g, "");
      expect([file, /\bCodeEditor\b/.test(stripped)]).toEqual([file, false]);
      expect([
        file,
        /\bRgxCodeEditor\b|\bCodeEditorComponent\b/.test(source),
      ]).toEqual([file, false]);
    }
  });

  it("ships the component spec and theme parity spec without the legacy spec", () => {
    expect(exists("tests/unit/code-editor.spec.tsx")).toBe(false);
    for (const file of [
      "tests/unit/components/code-editor.spec.tsx",
      "tests/unit/components/code-editor-theme-parity.spec.ts",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
  });

  it("keeps CodeMirror as optional peers and scans the entry in the Tailwind source", () => {
    const pkg = JSON.parse(read("package.json")) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
      devDependencies?: Record<string, string>;
    };
    const packages = [
      "@codemirror/state",
      "@codemirror/view",
      "@codemirror/commands",
      "@codemirror/language",
      "@codemirror/autocomplete",
      "@codemirror/lang-javascript",
      "@codemirror/theme-one-dark",
      "@codemirror/lint",
    ];
    for (const name of packages) {
      expect([name, pkg.peerDependencies?.[name]]).not.toEqual([
        name,
        undefined,
      ]);
      expect([name, pkg.peerDependenciesMeta?.[name]?.optional]).toEqual([
        name,
        true,
      ]);
      expect([name, pkg.devDependencies?.[name]]).not.toEqual([
        name,
        undefined,
      ]);
      expect([name, pkg.dependencies?.[name]]).toEqual([name, undefined]);
    }
    expect(pkg.dependencies?.["@uiw/react-codemirror"]).toBeUndefined();

    expect(read("src/tailwind.lib.css")).toContain(
      './code-editor/**/*.{ts,tsx}'
    );
    const coreCss = read("src/assets/core.css").replace(/\\(.)/g, "$1");
    for (const utility of [
      "h-[var(--code-editor-height,160px)]",
      "min-h-[var(--code-editor-min-height,160px)]",
      "resize-y",
      "max-h-30",
      "field-sizing-content",
    ]) {
      expect([utility, coreCss.includes(utility)]).toEqual([utility, true]);
    }
  });
});
