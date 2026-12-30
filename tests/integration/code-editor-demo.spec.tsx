import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { CodeEditorPage } from "../../demo/pages/CodeEditorPage";
import { I18nLoader } from "../../src/lib/i18n/Loader";

const CODE_EDITOR_TRANSLATIONS = {
  title: "Code editor",
  intro:
    "Code and formula editing surface backed by CodeMirror 6. Switch modes, load a snippet, and watch the emitted document update.",
  mode_label: "Mode",
  mode_code: "Code",
  mode_formula: "Formula",
  reset: "Reset",
  snippets_label: "Snippets",
  snippet_transform: "Transform",
  snippet_filter: "Filter",
  snippet_formula: "Formula",
  status_title: "Status",
  lines_label: "Lines",
  characters_label: "Characters",
  syntax_ok: "Syntax looks valid",
  syntax_error: "Syntax error: {message}",
  syntax_formula: "Formula mode (no JavaScript check)",
  syntax_empty: "Start typing to see validation",
  emitted_title: "Last emission",
  emitted_empty: "No edits emitted yet",
  placeholder_code: "return value * 2;",
  placeholder_formula: "$input.value > 0",
};

beforeAll(() => {
  const current = I18nLoader.cache["en"] || {};
  I18nLoader.cache["en"] = {
    ...current,
    code_editor: CODE_EDITOR_TRANSLATIONS,
  };
});

function host(): HTMLElement {
  return document.querySelector(".dcf-code-editor-host") as HTMLElement;
}

function view(): EditorView {
  const cm = host()?.querySelector(".cm-editor") as HTMLElement | null;
  const found = cm ? EditorView.findFromDOM(cm) : null;
  if (!found) throw new Error("CodeMirror view was not mounted");
  return found;
}

async function waitForEditor(): Promise<void> {
  await waitFor(() => expect(host()).not.toBeNull());
  await waitFor(() =>
    expect(host().querySelector(".cm-editor")).not.toBeNull()
  );
}

function replaceDocument(value: string): void {
  const editor = view();
  act(() => {
    editor.dispatch({
      changes: {
        from: 0,
        to: editor.state.doc.length,
        insert: value,
      },
    });
  });
}

function stats(): { lines: string; characters: string } {
  return {
    lines: screen.getByTestId("code-editor-lines").textContent || "",
    characters: screen.getByTestId("code-editor-characters").textContent || "",
  };
}

describe("CodeEditor demo page — end to end", () => {
  it("renders the seeded transform snippet in code mode", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    expect(host().classList.contains("dcf-code-editor-host")).toBe(true);
    expect(host().classList.contains("dcf-code-editor-host--formula")).toBe(
      false
    );
    expect(document.querySelector(".cm-content")?.textContent).toContain(
      "const value = Number($input.value ?? 0);"
    );
    expect(screen.getByText("Syntax looks valid")).toBeInTheDocument();
    expect(stats()).toEqual({ lines: "2", characters: "62" });
    expect(screen.getByText("No edits emitted yet")).toBeInTheDocument();
  });

  it("updates the counters and last-emission panel after an edit", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    replaceDocument("// note\nconst value = Number($input.value ?? 0);");

    expect(stats()).toEqual({ lines: "2", characters: "48" });
    expect(screen.getByTestId("code-editor-emitted").textContent).toBe(
      "// note\nconst value = Number($input.value ?? 0);"
    );
    expect(screen.getByText("Syntax looks valid")).toBeInTheDocument();
  });

  it("switches to formula mode from the mode selector", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    fireEvent.change(screen.getByTestId("code-editor-mode"), {
      target: { value: "formula" },
    });

    await waitFor(() =>
      expect(
        host().classList.contains("dcf-code-editor-host--formula")
      ).toBe(true)
    );
    expect(
      screen.getByText("Formula mode (no JavaScript check)")
    ).toBeInTheDocument();
  });

  it("loads the Formula snippet and switches mode and code", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    fireEvent.click(screen.getByTestId("code-editor-snippet-formula"));

    await waitFor(() =>
      expect(
        host().classList.contains("dcf-code-editor-host--formula")
      ).toBe(true)
    );
    expect(
      (screen.getByTestId("code-editor-mode") as HTMLSelectElement).value
    ).toBe("formula");
    await waitFor(() =>
      expect(document.querySelector(".cm-content")?.textContent).toContain(
        "$input.value > 0 && $input.value < 100"
      )
    );
    expect(
      screen.getByText("Formula mode (no JavaScript check)")
    ).toBeInTheDocument();
  });

  it("loads the Filter snippet in code mode with a valid status", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    fireEvent.click(screen.getByTestId("code-editor-snippet-filter"));

    await waitFor(() =>
      expect(host().classList.contains("dcf-code-editor-host")).toBe(true)
    );
    expect(host().classList.contains("dcf-code-editor-host--formula")).toBe(
      false
    );
    await waitFor(() =>
      expect(document.querySelector(".cm-content")?.textContent).toContain(
        "return items.filter((item) => item.active);"
      )
    );
    expect(screen.getByText("Syntax looks valid")).toBeInTheDocument();
    expect(document.querySelector(".cm-lineNumbers")).not.toBeNull();
  });

  it("reports a syntax error for malformed code without throwing", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();

    expect(() => replaceDocument("const = ;")).not.toThrow();

    await waitFor(() =>
      expect(screen.getByTestId("code-editor-syntax").textContent).toContain(
        "Syntax error:"
      )
    );
  });

  it("resets mode, document, counters, and last emission", async () => {
    render(<CodeEditorPage />);
    await waitForEditor();
    replaceDocument("const a = 1;");

    fireEvent.click(screen.getByTestId("code-editor-reset"));

    await waitFor(() => expect(view().state.doc.toString()).toBe(""));
    expect(
      (screen.getByTestId("code-editor-mode") as HTMLSelectElement).value
    ).toBe("code");
    expect(host().classList.contains("dcf-code-editor-host")).toBe(true);
    expect(host().classList.contains("dcf-code-editor-host--formula")).toBe(
      false
    );
    expect(stats()).toEqual({ lines: "0", characters: "0" });
    expect(screen.getByText("No edits emitted yet")).toBeInTheDocument();
    expect(
      screen.getByText("Start typing to see validation")
    ).toBeInTheDocument();
  });
});
