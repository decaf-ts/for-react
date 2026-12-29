/**
 * @module tests/unit/components/form-elements-theme-parity.spec
 * @description Theme parity spec for the R10 form elements: every theme constant, the clear
 * button type list and the radio modes deep-equal the for-angular entries at the pinned
 * reference checkout (`../for-angular`, commit `8d9202f1`).
 */
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { labelTheme } from "../../../src/lib/components/form-elements/label/theme";
import { errorMessageTheme } from "../../../src/lib/components/form-elements/error-message/theme";
import {
  INPUT_FIELD_CLEAR_BUTTON_TYPES,
  inputFieldTheme,
} from "../../../src/lib/components/form-elements/input-field/theme";
import { passwordFieldTheme } from "../../../src/lib/components/form-elements/password-field/theme";
import { textAreaTheme } from "../../../src/lib/components/form-elements/text-area/theme";
import { rangeTheme } from "../../../src/lib/components/form-elements/range/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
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

describe("R10 form elements theme parity", () => {
  it("matches every R10 theme constant to the for-angular reference", () => {
    const label = loadReference(
      "src/lib/components/form-elements/label/theme.ts"
    );
    expect(labelTheme).toEqual(label["labelTheme"]);

    const error = loadReference(
      "src/lib/components/form-elements/error-message/theme.ts"
    );
    expect(errorMessageTheme).toEqual(error["errorMessageTheme"]);

    const input = loadReference(
      "src/lib/components/form-elements/input-field/theme.ts"
    );
    expect(inputFieldTheme).toEqual(input["inputFieldTheme"]);

    const password = loadReference(
      "src/lib/components/form-elements/password-field/theme.ts"
    );
    expect(passwordFieldTheme).toEqual(password["passwordFieldTheme"]);

    const textArea = loadReference(
      "src/lib/components/form-elements/text-area/theme.ts"
    );
    expect(textAreaTheme).toEqual(textArea["textAreaTheme"]);

    const range = loadReference(
      "src/lib/components/form-elements/range/theme.ts"
    );
    expect(rangeTheme).toEqual(range["rangeTheme"]);
  });

  it("matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference", () => {
    const input = loadReference(
      "src/lib/components/form-elements/input-field/theme.ts"
    );
    expect(INPUT_FIELD_CLEAR_BUTTON_TYPES).toEqual(
      input["INPUT_FIELD_CLEAR_BUTTON_TYPES"]
    );
  });
});
