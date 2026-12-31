/**
 * @module tests/integration/code-editor-demo.spec
 * @description End-to-end coverage of the code editor demo route model
 * (`demo/models/CodeEditorPageModel.ts`) rendered through the library renderer over the real
 * CodeMirror editor under jsdom: the initial document and counters, the editor `codeChange`
 * updating the counts, the syntax status and the latest emitted code, and formula mode status.
 * Mirrors the for-angular code editor model route.
 */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerCodeEditorComponents } from "../../src/code-editor";
import { CodeEditorPageModel } from "../../demo/models/CodeEditorPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerCodeEditorComponents();
});

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: {
      ...(JSON.parse(JSON.stringify(en)) as Record<string, unknown>),
      ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
      component: {
        ...((JSON.parse(JSON.stringify(en)) as { component?: Record<string, unknown> }).component ?? {}),
        ...((JSON.parse(JSON.stringify(enDemo)) as { component?: Record<string, unknown> }).component ?? {}),
      },
    },
  };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function host(): HTMLElement {
  const element = document.querySelector(".dcf-code-editor-host");
  if (!element) throw new Error("CodeMirror host was not mounted");
  return element as HTMLElement;
}

function view(): EditorView {
  const cm = host().querySelector(".cm-editor");
  const found = cm ? EditorView.findFromDOM(cm as HTMLElement) : null;
  if (!found) throw new Error("CodeMirror view was not mounted");
  return found;
}

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new CodeEditorPageModel()} />);
  await waitFor(() => expect(host().querySelector(".cm-editor")).not.toBeNull());
}

function replaceDocument(value: string): void {
  const editor = view();
  act(() => {
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: value },
    });
  });
}

function badge(className: string): string {
  return (
    document.querySelector(`.${className}`)?.textContent?.trim() ?? ""
  );
}

describe("Code editor demo route model — end to end", () => {
  it("renders the controls, the default snippet and the initial status", async () => {
    await renderPage();

    expect(screen.getByText("Editor mode")).toBeDefined();
    expect(view().state.doc.toString()).toBe(
      "const value = Number($input.value ?? 0);\nreturn value * 2 + 1;"
    );
    expect(badge("dcf-code-editor-model-lines")).toBe("2");
    expect(badge("dcf-code-editor-model-characters")).toBe("62");
    expect(badge("dcf-code-editor-model-status")).toBe("Syntax is valid.");
    expect(badge("dcf-code-editor-model-emitted")).toBe(
      "Edit the document to see its latest emitted value."
    );
  });

  it("updates the counters, status and emitted code on a user edit", async () => {
    await renderPage();

    replaceDocument("const a = 1;");

    await waitFor(() => expect(badge("dcf-code-editor-model-emitted")).toBe("const a = 1;"));
    expect(badge("dcf-code-editor-model-lines")).toBe("1");
    expect(badge("dcf-code-editor-model-characters")).toBe("12");
    expect(badge("dcf-code-editor-model-status")).toBe("Syntax is valid.");
  });

  it("reports a syntax error for malformed code without throwing", async () => {
    await renderPage();

    expect(() => replaceDocument("const = ;")).not.toThrow();

    await waitFor(() =>
      expect(badge("dcf-code-editor-model-status")).toContain("Syntax error:")
    );
    expect(badge("dcf-code-editor-model-emitted")).toBe("const = ;");
  });

  it("switches to Formula and Clear editor restores Code mode, the document and the emitted placeholder", async () => {
    await renderPage();
    const modeSelect = screen.getByRole("combobox", { name: "Editor mode" });

    fireEvent.click(modeSelect);
    fireEvent.click(screen.getByRole("option", { name: "Formula" }));
    await waitFor(() =>
      expect(badge("dcf-code-editor-model-status")).toBe(
        "Formula mode is active."
      )
    );

    fireEvent.click(screen.getByRole("button", { name: /clear editor/i }));

    await waitFor(() => expect(view().state.doc.toString()).toBe(""));
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Editor mode" }).textContent).toContain(
        "Code"
      )
    );
    expect(badge("dcf-code-editor-model-status")).toBe(
      "Enter code to check its syntax."
    );
    expect(badge("dcf-code-editor-model-emitted")).toBe(
      "Edit the document to see its latest emitted value."
    );
  });

  it("loads a snippet without reporting it as the latest emitted code", async () => {
    await renderPage();

    fireEvent.click(screen.getByRole("button", { name: /range formula/i }));

    await waitFor(() =>
      expect(view().state.doc.toString()).toBe(
        "$input.value > 0 && $input.value < 100"
      )
    );
    expect(
      screen.getByRole("combobox", { name: "Editor mode" }).textContent
    ).toContain("Formula");
    expect(badge("dcf-code-editor-model-status")).toBe(
      "Formula mode is active."
    );
    expect(badge("dcf-code-editor-model-emitted")).toBe(
      "Edit the document to see its latest emitted value."
    );
  });
});
