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
import { pinTheme } from "../../../src/lib/components/form-elements/pin/theme";
import { checkboxTheme } from "../../../src/lib/components/form-elements/checkbox/theme";
import {
  radioModes,
  radioTheme,
} from "../../../src/lib/components/form-elements/radio/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");

/**
 * Reads the shared disabled class constants from the for-angular constants module.
 * @description Evaluates the two constant declarations so the reference theme values can be
 * compared after the React themes expand the shared constants inline.
 */
function referenceConstants(): Record<string, string> {
  const source = fs.readFileSync(
    path.join(REFERENCE, "src/lib/shared/constants.ts"),
    "utf8"
  );
  const textMatch = /export const DISABLED_TEXT_CLASSES\s*=\s*'([^']*)'/.exec(
    source
  );
  const fieldMatch =
    /export const DISABLED_FIELD_CLASSES\s*=\s*`([^`]*)`/.exec(source);
  if (!textMatch || !fieldMatch) {
    throw new Error("reference disabled class constants not found");
  }
  const text = textMatch[1];
  const field = fieldMatch[1].replace("${DISABLED_TEXT_CLASSES}", text);
  return {
    DISABLED_TEXT_CLASSES: text,
    DISABLED_FIELD_CLASSES: field,
  };
}

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements and
 * injecting the referenced identifiers through function parameters so the pure class-string
 * constants can be compared without loading the Angular reference tree.
 */
function loadReference(
  relativePath: string,
  deps: Record<string, unknown> = {}
): Record<string, unknown> {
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
  const depNames = Object.keys(deps);
  new Function(...depNames, "exports", "require", "module", js)(
    ...depNames.map((name) => deps[name]),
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

    const constants = referenceConstants();
    const pin = loadReference(
      "src/lib/components/form-elements/pin/theme.ts",
      constants
    );
    expect(pinTheme).toEqual(pin["pinTheme"]);

    const checkbox = loadReference(
      "src/lib/components/form-elements/checkbox/theme.ts",
      constants
    );
    expect(checkboxTheme).toEqual(checkbox["checkboxTheme"]);

    const radio = loadReference(
      "src/lib/components/form-elements/radio/theme.ts",
      { checkboxTheme: checkbox["checkboxTheme"] }
    );
    expect(radioTheme).toEqual(radio["radioTheme"]);
  });

  it("matches INPUT_FIELD_CLEAR_BUTTON_TYPES and radioModes to the for-angular reference", () => {
    const input = loadReference(
      "src/lib/components/form-elements/input-field/theme.ts"
    );
    expect(INPUT_FIELD_CLEAR_BUTTON_TYPES).toEqual(
      input["INPUT_FIELD_CLEAR_BUTTON_TYPES"]
    );
    const constants = referenceConstants();
    const checkbox = loadReference(
      "src/lib/components/form-elements/checkbox/theme.ts",
      constants
    );
    const radio = loadReference(
      "src/lib/components/form-elements/radio/theme.ts",
      { checkboxTheme: checkbox["checkboxTheme"] }
    );
    expect(radioModes).toEqual(radio["radioModes"]);
  });
});
