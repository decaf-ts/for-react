/**
 * @module tests/unit/components/crud-theme-parity.spec
 * @description Theme parity spec for the R13 CRUD components: every theme constant deep-equals
 * the for-angular entries at the pinned reference checkout (`../for-angular`).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { crudFieldTheme } from "../../../src/lib/components/crud-field/theme";
import {
  CrudFormComponentClass,
  crudFormTheme,
} from "../../../src/lib/components/crud-form/theme";
import { sectionTheme } from "../../../src/lib/components/section/theme";
import { crudWizardTheme } from "../../../src/lib/components/crud-wizard/theme";
import { fieldsetTheme } from "../../../src/lib/components/fieldset/theme";
import { addPropertiesTheme } from "../../../src/lib/components/add-properties/theme";
import { fileUploadTheme } from "../../../src/lib/components/file-upload/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "a78bb4da";

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
function loadReference(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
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

describe("R13 CRUD theme parity", () => {
  it("matches every CRUD theme constant to the for-angular reference", () => {
    expect(crudFieldTheme).toEqual(
      loadReference("src/lib/components/crud-field/theme.ts")[
        "crudFieldTheme"
      ]
    );
    const crudForm = loadReference("src/lib/components/crud-form/theme.ts");
    expect(crudFormTheme).toEqual(crudForm["crudFormTheme"]);
    expect(CrudFormComponentClass).toEqual(
      crudForm["CrudFormComponentClass"]
    );

    const section = loadReference("src/lib/components/section/theme.ts")[
      "sectionTheme"
    ] as Record<string, unknown>;
    const { padding: actualPadding, ...actualRest } = sectionTheme as unknown as {
      padding: (padding: string) => string;
      [key: string]: unknown;
    };
    const { padding: referencePadding, ...referenceRest } = section as {
      padding: (padding: string) => string;
      [key: string]: unknown;
    };
    expect(actualRest).toEqual(referenceRest);
    for (const preset of ["blank", "small", "default", "large"]) {
      expect(actualPadding(preset)).toBe(referencePadding(preset));
    }

    expect(crudWizardTheme).toEqual(
      loadReference("src/lib/components/crud-wizard/theme.ts")[
        "crudWizardTheme"
      ]
    );
    expect(fieldsetTheme).toEqual(
      loadReference("src/lib/components/fieldset/theme.ts")["fieldsetTheme"]
    );
    expect(addPropertiesTheme).toEqual(
      loadReference("src/lib/components/add-properties/theme.ts")[
        "addPropertiesTheme"
      ]
    );
    expect(fileUploadTheme).toEqual(
      loadReference("src/lib/components/file-upload/theme.ts")[
        "fileUploadTheme"
      ]
    );
  });
});
