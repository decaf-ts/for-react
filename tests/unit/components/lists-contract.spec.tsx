/**
 * @module tests/unit/components/lists-contract.spec
 * @description Contract spec for the R14 lists row: barrel exports and registrations, folder
 * pattern, StrictMode and server rendering without `window`, no `forwardRef`, and the type-only
 * theme modules matching the for-angular reference.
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
  DecafEditableTable,
  DecafFilter,
  DecafList,
  DecafListItem,
  DecafPagination,
  DecafSearchbar,
  DecafTable,
  editableTableTheme,
  filterTheme,
  listItemTheme,
  listTheme,
  paginationTheme,
  registerDefaultComponents,
  searchbarTheme,
  tableTheme,
} from "../../../src/lib/components/index";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";

interface IListEntry {
  folder: string;
  component: string;
  themeConst: string;
  referenceTheme: string;
  theme: Record<string, unknown>;
  readme: string;
  story: string;
  spec: string;
  tag: string;
  implementation: unknown;
}

const COMPONENTS: IListEntry[] = [
  {
    folder: "pagination",
    component: "DecafPagination",
    themeConst: "paginationTheme",
    referenceTheme: "src/lib/components/pagination/theme.ts",
    theme: paginationTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/pagination/README.md",
    story: "src/lib/components/pagination/DecafPagination.stories.tsx",
    spec: "tests/unit/components/pagination.spec.tsx",
    tag: "ngx-decaf-pagination",
    implementation: DecafPagination,
  },
  {
    folder: "searchbar",
    component: "DecafSearchbar",
    themeConst: "searchbarTheme",
    referenceTheme: "src/lib/components/searchbar/theme.ts",
    theme: searchbarTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/searchbar/README.md",
    story: "src/lib/components/searchbar/DecafSearchbar.stories.tsx",
    spec: "tests/unit/components/searchbar.spec.tsx",
    tag: "ngx-decaf-searchbar",
    implementation: DecafSearchbar,
  },
  {
    folder: "filter",
    component: "DecafFilter",
    themeConst: "filterTheme",
    referenceTheme: "src/lib/components/filter/theme.ts",
    theme: filterTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/filter/README.md",
    story: "src/lib/components/filter/DecafFilter.stories.tsx",
    spec: "tests/unit/components/filter.spec.tsx",
    tag: "ngx-decaf-filter",
    implementation: DecafFilter,
  },
  {
    folder: "list-item",
    component: "DecafListItem",
    themeConst: "listItemTheme",
    referenceTheme: "src/lib/components/list/list-item/theme.ts",
    theme: listItemTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/list-item/README.md",
    story: "src/lib/components/list-item/DecafListItem.stories.tsx",
    spec: "tests/unit/components/list-item.spec.tsx",
    tag: "ngx-decaf-list-item",
    implementation: DecafListItem,
  },
  {
    folder: "list",
    component: "DecafList",
    themeConst: "listTheme",
    referenceTheme: "src/lib/components/list/theme.ts",
    theme: listTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/list/README.md",
    story: "src/lib/components/list/DecafList.stories.tsx",
    spec: "tests/unit/components/list.spec.tsx",
    tag: "ngx-decaf-list",
    implementation: DecafList,
  },
  {
    folder: "table",
    component: "DecafTable",
    themeConst: "tableTheme",
    referenceTheme: "src/lib/components/table/theme.ts",
    theme: tableTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/table/README.md",
    story: "src/lib/components/table/DecafTable.stories.tsx",
    spec: "tests/unit/components/table.spec.tsx",
    tag: "ngx-decaf-table",
    implementation: DecafTable,
  },
  {
    folder: "editable-table",
    component: "DecafEditableTable",
    themeConst: "editableTableTheme",
    referenceTheme: "src/lib/components/editable-table/theme.ts",
    theme: editableTableTheme as unknown as Record<string, unknown>,
    readme: "src/lib/components/editable-table/README.md",
    story: "src/lib/components/editable-table/DecafEditableTable.stories.tsx",
    spec: "tests/unit/components/editable-table.spec.tsx",
    tag: "ngx-decaf-editable-table",
    implementation: DecafEditableTable,
  },
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function loadReference(
  relativePath: string,
  cache: Record<string, Record<string, unknown>> = {}
): Record<string, unknown> {
  if (cache[relativePath]) return cache[relativePath];
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+type\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  cache[relativePath] = exportsObj;
  const moduleObj = { exports: exportsObj };
  const resolveImport = (specifier: string): Record<string, unknown> => {
    if (!specifier.startsWith(".")) return {};
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(relativePath), `${specifier}.ts`)
    );
    return loadReference(resolved, cache);
  };
  new Function("exports", "require", "module", js)(
    exportsObj,
    resolveImport,
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

function componentSources(entry: IListEntry): string[] {
  const folder = path.join(ROOT, "src/lib/components", entry.folder);
  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith(".tsx") && !name.endsWith(".stories.tsx"))
    .map((name) => path.join(folder, name));
}

const snapshot = {
  data: () => [{ id: 1, name: "Contract row" }],
  refresh: () => () => undefined,
};

const SIMPLE_MAPPER = { id: 1, name: 2 };

describe("R14 lists contract", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("exports the lists surface and registers the seven tags", () => {
    for (const entry of COMPONENTS) {
      expect([entry.component, typeof entry.implementation]).toEqual([
        entry.component,
        "function",
      ]);
      expect([entry.themeConst, typeof entry.theme]).toEqual([
        entry.themeConst,
        "object",
      ]);
      expect([entry.tag, typeof RgxComponentRegistry.get(entry.tag)]).toEqual([
        entry.tag,
        "function",
      ]);
      expect(RgxComponentRegistry.get(entry.tag)).toBe(entry.implementation);
    }
  });

  it("gives every list component its folder README story and spec", () => {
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
    }
  });

  it("renders the components under StrictMode and on the server without window and never uses forwardRef", () => {
    const all = (
      <RgxServicesProvider>
        <>
          <DecafPagination totalPages={2} current={1} />
          <DecafSearchbar />
          <DecafFilter />
          <DecafListItem item={{ uid: "c1", title: "Contract row" }} />
          <DecafList customSource source={snapshot} />
          <DecafTable
            customSource
            source={snapshot}
            mapper={SIMPLE_MAPPER}
            allowOperations={false}
          />
          <DecafEditableTable
            columns={[{ key: "name", labelKey: "component.table.name.label" }]}
            rows={[{ name: "Contract row" }]}
          />
        </>
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector(".dcf-pagination")).toBeTruthy();
    expect(result.container.querySelector(".dcf-searchbar-shell")).toBeTruthy();
    expect(result.container.querySelector(".dcf-filter-component")).toBeTruthy();
    expect(result.container.querySelector(".dcf-list-item")).toBeTruthy();
    expect(result.container.querySelector(".dcf-list-component")).toBeTruthy();
    expect(result.container.querySelector(".dcf-table-container")).toBeTruthy();
    expect(
      result.container.querySelector("table.dcf-table.w-full")
    ).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      for (const marker of [
        "dcf-pagination",
        "dcf-searchbar-shell",
        "dcf-filter-component",
        "dcf-item-row",
        "dcf-list-component",
        "dcf-table-container",
        "table class=\"dcf-table w-full text-sm\"",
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

  it("keeps every list theme module type only and matches the for-angular reference", () => {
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
      expect([file, source.includes("require(")]).toEqual([file, false]);
    }
    for (const entry of COMPONENTS) {
      const reference = loadReference(entry.referenceTheme)[entry.themeConst];
      expect([entry.themeConst, entry.theme]).toEqual([
        entry.themeConst,
        reference,
      ]);
    }
  });
});
