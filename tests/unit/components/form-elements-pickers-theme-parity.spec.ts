/**
 * @module tests/unit/components/form-elements-pickers-theme-parity.spec
 * @description Theme parity spec for the R11 picker form elements: every theme constant deep-equals
 * the for-angular entries at the pinned reference checkout (`../for-angular`), with the reference
 * runtime imports expanded the same way the React type-only theme modules expand them.
 */
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import {
  SELECT_SEARCH_THRESHOLD,
  selectTheme,
} from "../../../src/lib/components/form-elements/select/theme";
import { multiSelectTheme } from "../../../src/lib/components/form-elements/multi-select/theme";
import { multiInputTheme } from "../../../src/lib/components/form-elements/multi-input/theme";
import { fileInputTheme } from "../../../src/lib/components/form-elements/file-input/theme";
import { datePickerTheme } from "../../../src/lib/components/form-elements/date-picker/theme";
import { timePickerTheme } from "../../../src/lib/components/form-elements/time-picker/theme";
import {
  FOLDER_INPUT_ICON_SIZE,
  folderInputTheme,
} from "../../../src/lib/components/form-elements/folder-input/theme";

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

describe("R11 pickers theme parity", () => {
  it("matches every R11 theme constant to the for-angular reference", () => {
    const constants = referenceConstants();
    const referenceSelect = loadReference(
      "src/lib/components/form-elements/select/theme.ts",
      constants
    );
    expect(selectTheme).toEqual(referenceSelect["selectTheme"]);

    const referenceMulti = loadReference(
      "src/lib/components/form-elements/multi-select/theme.ts",
      {
        ...constants,
        selectTheme: referenceSelect["selectTheme"],
      }
    );
    expect(multiSelectTheme).toEqual(referenceMulti["multiSelectTheme"]);

    const referenceMultiInput = loadReference(
      "src/lib/components/form-elements/multi-input/theme.ts",
      constants
    );
    expect(multiInputTheme).toEqual(
      referenceMultiInput["multiInputTheme"]
    );

    const referenceFileInput = loadReference(
      "src/lib/components/form-elements/file-input/theme.ts",
      constants
    );
    expect(fileInputTheme).toEqual(referenceFileInput["fileInputTheme"]);

    const referenceDatePicker = loadReference(
      "src/lib/components/form-elements/date-picker/theme.ts"
    );
    expect(datePickerTheme).toEqual(
      referenceDatePicker["datePickerTheme"]
    );

    const referenceTimePicker = loadReference(
      "src/lib/components/form-elements/time-picker/theme.ts"
    );
    expect(timePickerTheme).toEqual(
      referenceTimePicker["timePickerTheme"]
    );

    const referenceFolderInput = loadReference(
      "src/lib/components/form-elements/folder-input/theme.ts"
    );
    expect(folderInputTheme).toEqual(
      referenceFolderInput["folderInputTheme"]
    );
  });

  it("matches SELECT_SEARCH_THRESHOLD and FOLDER_INPUT_ICON_SIZE to the for-angular reference", () => {
    const constants = referenceConstants();
    const reference = loadReference(
      "src/lib/components/form-elements/select/theme.ts",
      constants
    );
    expect(SELECT_SEARCH_THRESHOLD).toEqual(
      reference["SELECT_SEARCH_THRESHOLD"]
    );
    const referenceFolder = loadReference(
      "src/lib/components/form-elements/folder-input/theme.ts"
    );
    expect(FOLDER_INPUT_ICON_SIZE).toEqual(
      referenceFolder["FOLDER_INPUT_ICON_SIZE"]
    );
  });
});
