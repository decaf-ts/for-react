/**
 * @module tests/unit/components/crud-contract.spec
 * @description Contract spec for the R13 CRUD row: barrel exports and registrations, folder
 * pattern, type-only themes with reference parity, StrictMode and server rendering without
 * `window`, no `forwardRef`, and the legacy surface removed.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import {
  CrudFormComponentClass,
  DecafAddProperties,
  DecafCrudField,
  DecafCrudForm,
  DecafCrudWizard,
  DecafFieldset,
  DecafFileUpload,
  DecafSection,
  addPropertiesTheme,
  crudFieldTheme,
  crudFormTheme,
  crudWizardTheme,
  fieldsetTheme,
  fileUploadTheme,
  registerDefaultComponents,
  sectionTheme,
} from "../../../src/lib/components/index";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { RgxFormService } from "../../../src/lib/engine/RgxFormService";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "a78bb4da";

interface ICrudEntry {
  folder: string;
  component: string;
  theme: string;
  themeConst: string;
  readme: string;
  story: string;
  spec: string;
  implementation: unknown;
}

const COMPONENTS: ICrudEntry[] = [
  {
    folder: "crud-field",
    component: "DecafCrudField",
    theme: "crud-field",
    themeConst: "crudFieldTheme",
    readme: "src/lib/components/crud-field/README.md",
    story: "src/lib/components/crud-field/DecafCrudField.stories.tsx",
    spec: "tests/unit/components/crud-field.spec.tsx",
    implementation: DecafCrudField,
  },
  {
    folder: "crud-form",
    component: "DecafCrudForm",
    theme: "crud-form",
    themeConst: "crudFormTheme",
    readme: "src/lib/components/crud-form/README.md",
    story: "src/lib/components/crud-form/DecafCrudForm.stories.tsx",
    spec: "tests/unit/components/crud-form.spec.tsx",
    implementation: DecafCrudForm,
  },
  {
    folder: "section",
    component: "DecafSection",
    theme: "section",
    themeConst: "sectionTheme",
    readme: "src/lib/components/section/README.md",
    story: "src/lib/components/section/DecafSection.stories.tsx",
    spec: "tests/unit/components/section.spec.tsx",
    implementation: DecafSection,
  },
  {
    folder: "crud-wizard",
    component: "DecafCrudWizard",
    theme: "crud-wizard",
    themeConst: "crudWizardTheme",
    readme: "src/lib/components/crud-wizard/README.md",
    story: "src/lib/components/crud-wizard/DecafCrudWizard.stories.tsx",
    spec: "tests/unit/components/crud-wizard.spec.tsx",
    implementation: DecafCrudWizard,
  },
  {
    folder: "fieldset",
    component: "DecafFieldset",
    theme: "fieldset",
    themeConst: "fieldsetTheme",
    readme: "src/lib/components/fieldset/README.md",
    story: "src/lib/components/fieldset/DecafFieldset.stories.tsx",
    spec: "tests/unit/components/fieldset.spec.tsx",
    implementation: DecafFieldset,
  },
  {
    folder: "add-properties",
    component: "DecafAddProperties",
    theme: "add-properties",
    themeConst: "addPropertiesTheme",
    readme: "src/lib/components/add-properties/README.md",
    story: "src/lib/components/add-properties/DecafAddProperties.stories.tsx",
    spec: "tests/unit/components/add-properties.spec.tsx",
    implementation: DecafAddProperties,
  },
  {
    folder: "file-upload",
    component: "DecafFileUpload",
    theme: "file-upload",
    themeConst: "fileUploadTheme",
    readme: "src/lib/components/file-upload/README.md",
    story: "src/lib/components/file-upload/DecafFileUpload.stories.tsx",
    spec: "tests/unit/components/file-upload.spec.tsx",
    implementation: DecafFileUpload,
  },
];

const THEMES = [
  crudFieldTheme,
  crudFormTheme,
  sectionTheme,
  crudWizardTheme,
  fieldsetTheme,
  addPropertiesTheme,
  fileUploadTheme,
];

const TAGS: Record<string, string> = {
  "crud-field": "ngx-decaf-crud-field",
  "crud-form": "ngx-decaf-crud-form",
  section: "ngx-decaf-section",
  "crud-wizard": "ngx-decaf-crud-wizard",
  fieldset: "ngx-decaf-fieldset",
  "add-properties": "ngx-decaf-add-properties",
  "file-upload": "ngx-decaf-file-upload",
};

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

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

function expectThemeMatches(
  entry: ICrudEntry,
  actual: Record<string, unknown>
): void {
  const reference = loadReference(
    `src/lib/components/${entry.folder}/theme.ts`
  )[entry.themeConst];
  if (entry.folder === "section") {
    const { padding: actualPadding, ...actualRest } = actual as {
      padding: (padding: string) => string;
    };
    const { padding: referencePadding, ...referenceRest } = reference as {
      padding: (padding: string) => string;
    };
    expect(actualRest).toEqual(referenceRest);
    for (const preset of ["blank", "small", "default", "large"]) {
      expect(actualPadding(preset)).toBe(referencePadding(preset));
    }
    return;
  }
  expect(actual).toEqual(reference);
}

function componentSources(entry: ICrudEntry): string[] {
  const folder = path.join(ROOT, "src/lib/components", entry.folder);
  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith(".tsx") && !name.endsWith(".stories.tsx"))
    .map((name) => path.join(folder, name));
}

describe("R13 CRUD contract", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("exports the CRUD surface and registers the seven tags", () => {
    for (const entry of COMPONENTS) {
      expect([
        entry.component,
        typeof entry.implementation,
      ]).toEqual([entry.component, "function"]);
    }
    expect(CrudFormComponentClass).toBe("dcf-crud-form-component");
    expect(THEMES.every((theme) => theme && typeof theme === "object")).toBe(
      true
    );
    for (const entry of COMPONENTS) {
      expect([
        TAGS[entry.folder],
        typeof RgxComponentRegistry.get(TAGS[entry.folder]),
      ]).toEqual([TAGS[entry.folder], "function"]);
      expect(RgxComponentRegistry.get(TAGS[entry.folder])).toBe(
        entry.implementation
      );
    }

    for (const removed of [
      "src/lib/components/stepped-form",
      "src/lib/components/component-renderer",
      "src/lib/components/model-renderer",
      "src/lib/engine/RgxFormDirective.ts",
      "src/lib/components/crud-field/RgxCrudField.tsx",
      "src/lib/components/crud-field/crud-field.component.css",
      "src/lib/components/crud-form/RgxCrudForm.tsx",
      "src/lib/components/crud-form/crud-form.component.css",
      "src/lib/components/fieldset/RgxFieldset.tsx",
      "src/lib/components/file-upload/RgxFileUpload.tsx",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }

    const engine = new RgxRenderingEngine() as unknown as Record<
      string,
      unknown
    >;
    for (const method of [
      "render",
      "fromFieldDefinition",
      "renderFieldDefinition",
      "renderChildren",
    ]) {
      expect([method, typeof engine[method]]).toEqual([method, "undefined"]);
    }
    const service = RgxFormService as unknown as Record<string, unknown>;
    for (const removed of ["get", "remove", "mountFormIdPath"]) {
      expect([removed, service[removed]]).toEqual([removed, undefined]);
    }
    for (const kept of [
      "markAsField",
      "hasEmptyDisplay",
      "addGroupToParent",
      "isUniqueOnGroup",
      "enableAllGroupControls",
      "addControlFromProps",
      "getFormData",
      "validateFields",
      "register",
      "unregister",
      "getPropsFromControl",
      "reset",
    ]) {
      expect([kept, typeof service[kept]]).toEqual([kept, "function"]);
    }
    expect(Object.getOwnPropertyNames(RgxFormService.prototype)).toEqual([
      "constructor",
    ]);
    const layoutSource = read("src/lib/components/layout/DecafLayout.tsx");
    expect(layoutSource).not.toContain("childrenDefinitions");
    expect(layoutSource).not.toContain("formProvider");
  });

  it("gives every CRUD component its folder README story and spec", () => {
    for (const entry of COMPONENTS) {
      const folder = `src/lib/components/${entry.folder}`;
      for (const file of [
        `${folder}/${entry.component}.tsx`,
        `${folder}/theme.ts`,
        entry.readme,
        entry.story,
        entry.spec,
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
      const themeSource = read(`${folder}/theme.ts`);
      expect(themeSource).toContain(`export interface I`);
      expect(themeSource).not.toContain("require(");
      expect(themeSource).toMatch(/as const satisfies/);
    }
  });

  it("renders the components under StrictMode and on the server without window and never uses forwardRef", () => {
    const all = (
      <RgxServicesProvider>
        <>
          <DecafCrudField name="contract-field" label="Contract field" />
          <DecafCrudForm />
          <DecafSection>
            <p>Contract section</p>
          </DecafSection>
          <DecafCrudWizard />
          <DecafFieldset name="contract-fieldset" />
          <DecafAddProperties />
          <DecafFileUpload name="contract-upload" />
        </>
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector('[data-testid="field"]')).toBeTruthy();
    expect(
      result.container.querySelector(".dcf-crud-form-component")
    ).toBeTruthy();
    expect(result.container.querySelector(".dcf-section")).toBeTruthy();
    expect(result.container.querySelector(".dcf-crud-wizard")).toBeTruthy();
    expect(
      result.container.querySelector(".dcf-fieldset-component")
    ).toBeTruthy();
    expect(result.container.querySelector(".dcf-add-properties")).toBeTruthy();
    expect(result.container.querySelector(".dcf-drop-area")).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      for (const marker of [
        "dcf-crud-field",
        "dcf-crud-form-component",
        "dcf-section",
        "dcf-crud-wizard",
        "dcf-fieldset-component",
        "dcf-add-properties",
        "dcf-drop-area",
      ]) {
        expect([marker, html.includes(marker)]).toEqual([marker, true]);
      }
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    for (const entry of COMPONENTS) {
      for (const file of componentSources(entry)) {
        const source = fs.readFileSync(file, "utf8");
        expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
      }
    }
  });

  it("keeps every CRUD theme module type only and matches the for-angular reference", () => {
    for (const entry of COMPONENTS) {
      const file = `src/lib/components/${entry.folder}/theme.ts`;
      const source = read(file);
      const imports = source
        .split("\n")
        .filter((line) => /^\s*import\s/.test(line));
      for (const line of imports) {
        expect([file, line, /^\s*import\s+type\s/.test(line)]).toEqual([
          file,
          line,
          true,
        ]);
      }
    }
    expectThemeMatches(
      COMPONENTS[0],
      crudFieldTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[1],
      crudFormTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[2],
      sectionTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[3],
      crudWizardTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[4],
      fieldsetTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[5],
      addPropertiesTheme as unknown as Record<string, unknown>
    );
    expectThemeMatches(
      COMPONENTS[6],
      fileUploadTheme as unknown as Record<string, unknown>
    );
  });
});
