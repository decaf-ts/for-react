/**
 * @description Public surface of the `@decaf-ts/for-react/code-editor` subpath.
 * @summary Re-exports the controlled {@link DecafCodeEditor} component, its props and handle
 * types, the theme contract and syntax tokens, and the explicit registration helper. CodeMirror
 * packages stay optional peers behind dynamic imports, so importing this entry does not load
 * them or register any component.
 * @memberOf module:for-react.code-editor
 */
export { DecafCodeEditor } from "./components/code-editor/DecafCodeEditor.js";
export type {
  DecafCodeEditorHandle,
  DecafCodeEditorProps,
} from "./components/code-editor/DecafCodeEditor.js";
export {
  codeEditorSyntaxTokens,
  codeEditorTheme,
} from "./components/code-editor/theme.js";
export type {
  CodeEditorMode,
  ICodeEditorSyntaxTokens,
  ICodeEditorTheme,
} from "./components/code-editor/theme.js";
export { registerCodeEditorComponents } from "./register-code-editor.js";
