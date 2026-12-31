/**
 * @module app/handlers/CodeEditorHandler
 * @description State handler for the model-driven code editor demo.
 * @summary Ported from `../for-angular/src/app/handlers/CodeEditorHandler.ts`. The React engine
 * calls handler members bound to the node handle (AD-004): the render hook captures the editor,
 * the mode selector and the status badges by property name, the editor `codeChange` and the
 * selector `changeEvent` update the node inputs, and the counts, syntax status and emitted code
 * follow the editor document.
 */
import { defaultTranslateService, RgxEventHandler } from "../../src/lib";
import type { CodeEditorMode } from "../../src/code-editor";

/** @description Source snippets used by the controls and handler. */
export const CODE_EDITOR_SNIPPETS: Record<
  string,
  { mode: CodeEditorMode; code: string }
> = {
  snippetTransform: {
    mode: "code",
    code: "const value = Number($input.value ?? 0);\nreturn value * 2 + 1;",
  },
  snippetFilter: {
    mode: "code",
    code: "const items = Array.isArray($input.items) ? $input.items : [];\nreturn items.filter((item) => item.active);",
  },
  snippetFormula: {
    mode: "formula",
    code: "$input.value > 0 && $input.value < 100",
  },
};

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/**
 * @description Drives editor code and statistics for the code editor model route.
 * @class CodeEditorHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/CodeEditorHandler
 */
export class CodeEditorHandler extends RgxEventHandler {
  /** @description Captured editor node. */
  static editor?: IRgxNodeHandle;
  /** @description Captured mode selector node. */
  static modeSelect?: IRgxNodeHandle;
  /** @description Captured line-count badge node. */
  static lines?: IRgxNodeHandle;
  /** @description Captured character-count badge node. */
  static characters?: IRgxNodeHandle;
  /** @description Captured syntax-status badge node. */
  static status?: IRgxNodeHandle;
  /** @description Captured latest-emission badge node. */
  static emitted?: IRgxNodeHandle;
  /** @description Latest document emitted by a user edit; loaded examples and reset do not count. */
  private static lastEmitted = "";
  /** @description Language-change subscription, kept for the whole app. */
  private static unsubscribeLang?: () => void;

  /**
   * @description Recomputes counts, syntax status and emitted code from the editor node.
   * @return {void}
   */
  static sync(): void {
    const editor = CodeEditorHandler.editor;
    if (!editor) return;
    const code =
      typeof editor.props["code"] === "string"
        ? (editor.props["code"] as string)
        : "";
    const mode: CodeEditorMode =
      editor.props["mode"] === "formula" ? "formula" : "code";
    CodeEditorHandler.lines?.setInput(
      "content",
      String(code ? code.split("\n").length : 0)
    );
    CodeEditorHandler.characters?.setInput("content", String(code.length));
    CodeEditorHandler.status?.setInput(
      "content",
      CodeEditorHandler.syntaxStatus(code, mode)
    );
    CodeEditorHandler.emitted?.setInput(
      "content",
      CodeEditorHandler.lastEmitted ||
        defaultTranslateService.instant("codeEditorPage.emitted_empty")
    );
  }

  /**
   * @description Resolves the translated syntax status of a document.
   * @param {string} code - Editor document.
   * @param {CodeEditorMode} mode - Editor mode.
   * @return {string} Translated status sentence.
   */
  private static syntaxStatus(code: string, mode: CodeEditorMode): string {
    const translate = (key: string, params?: Record<string, unknown>): string =>
      String(defaultTranslateService.instant(key, params));
    if (mode === "formula") return translate("codeEditorPage.syntax_formula");
    if (!code.trim()) return translate("codeEditorPage.syntax_empty");
    try {
      new Function(code);
      return translate("codeEditorPage.syntax_ok");
    } catch (error) {
      return translate("codeEditorPage.syntax_error", {
        message: (error as Error).message,
      });
    }
  }

  /**
   * @description Subscribes once to the active language changes.
   * @return {void}
   */
  private static wireLanguage(): void {
    if (CodeEditorHandler.unsubscribeLang) return;
    CodeEditorHandler.unsubscribeLang = defaultTranslateService.subscribe(() =>
      CodeEditorHandler.sync()
    );
  }

  /**
   * @description Captures the editor, mode selector and status badges.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    if (name === "editor") {
      CodeEditorHandler.editor = node;
      CodeEditorHandler.lastEmitted = "";
      CodeEditorHandler.wireLanguage();
    } else if (name === "mode") {
      CodeEditorHandler.modeSelect = node;
    } else if (name === "lines") {
      CodeEditorHandler.lines = node;
    } else if (name === "characters") {
      CodeEditorHandler.characters = node;
    } else if (name === "status") {
      CodeEditorHandler.status = node;
    } else if (name === "emitted") {
      CodeEditorHandler.emitted = node;
    }
    CodeEditorHandler.sync();
  }

  /**
   * @description Handles the editor `codeChange` output of a user edit.
   * @param {unknown} component - Emitting editor node handle.
   * @param {unknown} [value] - Full document.
   * @return {void}
   */
  codeChange(component: unknown, value?: unknown): void {
    const node = component as IRgxNodeHandle;
    const code = typeof value === "string" ? value : "";
    CodeEditorHandler.lastEmitted = code;
    node.setInput("code", code);
    CodeEditorHandler.sync();
  }

  /**
   * @description Handles the mode selector `changeEvent`.
   * @param {unknown} component - Emitting select node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @return {void}
   */
  changeEvent(
    component: unknown,
    detail?: { value?: unknown }
  ): void {
    const node = component as IRgxNodeHandle;
    if (node.name !== "mode") return;
    const value = typeof detail?.value === "string" ? detail.value : "";
    if (value !== "code" && value !== "formula") return;
    node.setInput("value", value);
    CodeEditorHandler.editor?.setInput("mode", value);
    CodeEditorHandler.sync();
  }

  /**
   * @description Applies one of the examples or clears the editor.
   * @summary Depends on the pending Lane A button click wiring (`node.handleClick`).
   * @param {unknown} _component - Node handle that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} name - Model property that owns the click.
   * @return {Promise<void>} Resolves after the action.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    name?: unknown
  ): Promise<void> {
    const editor = CodeEditorHandler.editor;
    if (!editor) return;
    if (name === "reset") {
      editor.setInput("mode", "code");
      editor.setInput("code", "");
      CodeEditorHandler.lastEmitted = "";
      CodeEditorHandler.modeSelect?.setInput("value", "code");
      CodeEditorHandler.sync();
      return;
    }
    const snippet = CODE_EDITOR_SNIPPETS[String(name)];
    if (!snippet) return;
    editor.setInput("mode", snippet.mode);
    editor.setInput("code", snippet.code);
    CodeEditorHandler.modeSelect?.setInput("value", snippet.mode);
    CodeEditorHandler.sync();
  }
}
