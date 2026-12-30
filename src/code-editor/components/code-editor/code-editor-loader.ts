/**
 * @module code-editor/components/code-editor/code-editor-loader
 * @description Lazy loader and typed module record for the optional CodeMirror packages.
 * @summary Dynamic imports keep the CodeMirror family out of the entry import path; a failed
 * or empty load resolves to `null` so {@link DecafCodeEditor} can render its native textarea
 * fallback instead of throwing.
 */
import {
  codeEditorSyntaxTokens,
} from "./theme.js";

/**
 * @description Typed record of the CodeMirror 6 symbols used by the editor.
 * @summary Aggregates the eight optional `@codemirror/*` packages into one object with the
 * recoloured One Dark highlight style so the component never imports the packages statically.
 * @interface CodeMirrorModules
 * @memberOf module:code-editor/components/code-editor/code-editor-loader
 */
export interface CodeMirrorModules {
  readonly EditorState: (typeof import("@codemirror/state"))["EditorState"];
  readonly EditorView: (typeof import("@codemirror/view"))["EditorView"];
  readonly Compartment: (typeof import("@codemirror/state"))["Compartment"];
  readonly keymap: (typeof import("@codemirror/view"))["keymap"];
  readonly lineNumbers: (typeof import("@codemirror/view"))["lineNumbers"];
  readonly highlightActiveLine: (typeof import("@codemirror/view"))["highlightActiveLine"];
  readonly drawSelection: (typeof import("@codemirror/view"))["drawSelection"];
  readonly defaultKeymap: (typeof import("@codemirror/commands"))["defaultKeymap"];
  readonly history: (typeof import("@codemirror/commands"))["history"];
  readonly historyKeymap: (typeof import("@codemirror/commands"))["historyKeymap"];
  readonly javascript: (typeof import("@codemirror/lang-javascript"))["javascript"];
  readonly indentOnInput: (typeof import("@codemirror/language"))["indentOnInput"];
  readonly bracketMatching: (typeof import("@codemirror/language"))["bracketMatching"];
  readonly foldGutter: (typeof import("@codemirror/language"))["foldGutter"];
  readonly foldKeymap: (typeof import("@codemirror/language"))["foldKeymap"];
  readonly autocompletion: (typeof import("@codemirror/autocomplete"))["autocompletion"];
  readonly completionKeymap: (typeof import("@codemirror/autocomplete"))["completionKeymap"];
  readonly closeBrackets: (typeof import("@codemirror/autocomplete"))["closeBrackets"];
  readonly closeBracketsKeymap: (typeof import("@codemirror/autocomplete"))["closeBracketsKeymap"];
  readonly HighlightStyle: (typeof import("@codemirror/language"))["HighlightStyle"];
  readonly syntaxHighlighting: (typeof import("@codemirror/language"))["syntaxHighlighting"];
  readonly color: (typeof import("@codemirror/theme-one-dark"))["color"];
  readonly oneDarkTheme: (typeof import("@codemirror/theme-one-dark"))["oneDarkTheme"];
  readonly oneDarkHighlightStyle: (typeof import("@codemirror/theme-one-dark"))["oneDarkHighlightStyle"];
  readonly linter: (typeof import("@codemirror/lint"))["linter"];
  readonly lintGutter: (typeof import("@codemirror/lint"))["lintGutter"];
}

/**
 * @description Loads the optional CodeMirror packages without adding them to the root bundle.
 * @summary Dynamically imports the eight `@codemirror/*` packages in parallel, remaps the One
 * Dark highlight style colours (`color.violet`, `color.coral`, `color.stone`) to the palette
 * classes in {@link codeEditorSyntaxTokens} and resolves to the typed module record. Any
 * rejection resolves to `null` so the caller can fall back to the native textarea.
 * @returns {Promise<CodeMirrorModules | null>} The module record, or `null` when a package cannot load.
 * @function loadCodeMirror
 * @memberOf module:code-editor/components/code-editor/code-editor-loader
 */
export async function loadCodeMirror(): Promise<CodeMirrorModules | null> {
  try {
    const [
      stateMod,
      viewMod,
      commandsMod,
      langJsMod,
      langMod,
      autocompleteMod,
      themeMod,
      lintMod,
    ] = await Promise.all([
      import("@codemirror/state"),
      import("@codemirror/view"),
      import("@codemirror/commands"),
      import("@codemirror/lang-javascript"),
      import("@codemirror/language"),
      import("@codemirror/autocomplete"),
      import("@codemirror/theme-one-dark"),
      import("@codemirror/lint"),
    ]);
    const syntaxClasses: Record<string, string> = {
      [themeMod.color.violet]: codeEditorSyntaxTokens.violet,
      [themeMod.color.coral]: codeEditorSyntaxTokens.coral,
      [themeMod.color.stone]: codeEditorSyntaxTokens.stone,
    };
    const oneDarkHighlightStyle = langMod.HighlightStyle.define(
      themeMod.oneDarkHighlightStyle.specs.map((spec) => {
        const paletteClass = spec.color
          ? syntaxClasses[spec.color]
          : undefined;
        if (!paletteClass) return spec;
        return { ...spec, color: undefined, class: paletteClass };
      })
    );
    return {
      EditorState: stateMod.EditorState,
      EditorView: viewMod.EditorView,
      Compartment: stateMod.Compartment,
      keymap: viewMod.keymap,
      lineNumbers: viewMod.lineNumbers,
      highlightActiveLine: viewMod.highlightActiveLine,
      drawSelection: viewMod.drawSelection,
      defaultKeymap: commandsMod.defaultKeymap,
      history: commandsMod.history,
      historyKeymap: commandsMod.historyKeymap,
      javascript: langJsMod.javascript,
      indentOnInput: langMod.indentOnInput,
      bracketMatching: langMod.bracketMatching,
      foldGutter: langMod.foldGutter,
      foldKeymap: langMod.foldKeymap,
      autocompletion: autocompleteMod.autocompletion,
      completionKeymap: autocompleteMod.completionKeymap,
      closeBrackets: autocompleteMod.closeBrackets,
      closeBracketsKeymap: autocompleteMod.closeBracketsKeymap,
      HighlightStyle: langMod.HighlightStyle,
      syntaxHighlighting: langMod.syntaxHighlighting,
      color: themeMod.color,
      oneDarkTheme: themeMod.oneDarkTheme,
      oneDarkHighlightStyle,
      linter: lintMod.linter,
      lintGutter: lintMod.lintGutter,
    };
  } catch {
    return null;
  }
}
