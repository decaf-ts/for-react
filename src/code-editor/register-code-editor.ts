/**
 * @module code-editor/register-code-editor
 * @description Explicit registration of the code editor component in the React registry.
 * @summary Registers {@link DecafCodeEditor} under the `ngx-decaf-code-editor` tag as a
 * display component. Importing the entry performs no registration side effect.
 */
import { RgxRenderingEngine } from "../lib/engine/RgxRenderingEngine.js";
import { DecafCodeEditor } from "./components/code-editor/DecafCodeEditor.js";

/**
 * @description Registers the code editor under the `ngx-decaf-code-editor` tag.
 * @summary Idempotent: repeated calls are no-ops because the engine accepts the same component
 * under the same tag. The component is registered with `kind: "display"`, matching the
 * reference component that has no form control.
 * @returns {void}
 * @function registerCodeEditorComponents
 * @memberOf module:for-react.code-editor
 */
export function registerCodeEditorComponents(): void {
  RgxRenderingEngine.registerComponent(
    "ngx-decaf-code-editor",
    DecafCodeEditor,
    { kind: "display" }
  );
}
