/**
 * @module tests/unit/components/layout-contract.spec
 * @description Contract spec for the R08 layout family: the nine component pattern files, the
 * type-only theme modules, StrictMode and SSR without `window`, no `forwardRef`, the shared
 * type vocabulary, the removed legacy files and callers, the five R08 engine tags and the
 * package root exports.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { DecafLayout } from "../../../src/lib/components/layout/DecafLayout";
import { DecafGrid } from "../../../src/lib/components/layout/grid/DecafGrid";
import { DecafFlex } from "../../../src/lib/components/layout/flex/DecafFlex";
import { DecafCol } from "../../../src/lib/components/layout/col/DecafCol";
import { DecafDropdown } from "../../../src/lib/components/dropdown/DecafDropdown";
import { DecafDropdownItem } from "../../../src/lib/components/dropdown/item/DecafDropdownItem";
import { DecafTab } from "../../../src/lib/components/tab/DecafTab";
import { DecafTooltip } from "../../../src/lib/directives/tooltip/DecafTooltip";
import { DecafVisibleWhen } from "../../../src/lib/directives/visible-when/DecafVisibleWhen";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import * as api from "../../../src/lib/public-apis";

const ROOT = path.join(__dirname, "../../..");

interface IR08Component {
  name: string;
  folder: string;
  component: string;
  module: string;
  spec: string;
}

const COMPONENTS: IR08Component[] = [
  {
    name: "DecafLayout",
    folder: "src/lib/components/layout",
    component: "DecafLayout.tsx",
    module: "theme.ts",
    spec: "layout",
  },
  {
    name: "DecafGrid",
    folder: "src/lib/components/layout/grid",
    component: "DecafGrid.tsx",
    module: "theme.ts",
    spec: "grid",
  },
  {
    name: "DecafFlex",
    folder: "src/lib/components/layout/flex",
    component: "DecafFlex.tsx",
    module: "theme.ts",
    spec: "flex",
  },
  {
    name: "DecafCol",
    folder: "src/lib/components/layout/col",
    component: "DecafCol.tsx",
    module: "theme.ts",
    spec: "col",
  },
  {
    name: "DecafDropdown",
    folder: "src/lib/components/dropdown",
    component: "DecafDropdown.tsx",
    module: "theme.ts",
    spec: "dropdown",
  },
  {
    name: "DecafDropdownItem",
    folder: "src/lib/components/dropdown/item",
    component: "DecafDropdownItem.tsx",
    module: "theme.ts",
    spec: "dropdown-item",
  },
  {
    name: "DecafTab",
    folder: "src/lib/components/tab",
    component: "DecafTab.tsx",
    module: "theme.ts",
    spec: "tab",
  },
  {
    name: "DecafTooltip",
    folder: "src/lib/directives/tooltip",
    component: "DecafTooltip.tsx",
    module: "config.ts",
    spec: "tooltip",
  },
  {
    name: "DecafVisibleWhen",
    folder: "src/lib/directives/visible-when",
    component: "DecafVisibleWhen.tsx",
    module: "config.ts",
    spec: "visible-when",
  },
];

const TYPE_ONLY_THEME_MODULES = [
  "src/lib/components/layout/theme.ts",
  "src/lib/components/layout/grid/theme.ts",
  "src/lib/components/layout/flex/theme.ts",
  "src/lib/components/layout/col/theme.ts",
  "src/lib/components/dropdown/theme.ts",
  "src/lib/components/dropdown/item/theme.ts",
  "src/lib/components/tab/theme.ts",
  "src/lib/directives/tooltip/config.ts",
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function allComponents(): React.ReactElement {
  return (
    <>
      <DecafLayout rows={1} cols={2}>
        <span>Layout cell</span>
      </DecafLayout>
      <DecafGrid>
        <DecafCol width="1-2">Grid cell</DecafCol>
      </DecafGrid>
      <DecafFlex justify="between">
        <span>Flex cell</span>
      </DecafFlex>
      <DecafCol width="1-2">Column cell</DecafCol>
      <DecafDropdown isOpen ariaLabel="Account">
        <DecafDropdownItem>Profile</DecafDropdownItem>
      </DecafDropdown>
      <DecafTab items={[{ title: "Overview" }]}>
        <span>Tab panel</span>
      </DecafTab>
      <DecafTooltip options={{ text: "Configured long tooltip exceeding thirty characters" }}>
        <span tabIndex={0}>?</span>
      </DecafTooltip>
      <DecafVisibleWhen requires="items.read">
        <span>Visible child</span>
      </DecafVisibleWhen>
    </>
  );
}

describe("R08 layout contract", () => {
  it("gives every R08 component its pattern files and non-empty spec", () => {
    for (const entry of COMPONENTS) {
      const files = [
        `${entry.folder}/${entry.component}`,
        `${entry.folder}/${entry.module}`,
        `${entry.folder}/README.md`,
        `${entry.folder}/${entry.name}.stories.tsx`,
        `tests/unit/components/${entry.spec}.spec.tsx`,
      ];
      for (const file of files) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
    }
  });

  it("keeps every R08 theme module free of runtime imports", () => {
    for (const file of TYPE_ONLY_THEME_MODULES) {
      const source = read(file);
      const imports = source.split("\n").filter((line) => /^\s*import\s/.test(line));
      for (const line of imports) {
        expect([file, line, /^\s*import\s+type\s/.test(line)]).toEqual([file, line, true]);
      }
      expect([file, source.includes("require(")]).toEqual([file, false]);
    }
  });

  it("renders every R08 component under StrictMode and on the server without window", () => {
    const tree = allComponents();
    const result = render(<React.StrictMode>{tree}</React.StrictMode>);
    expect(result.container.querySelector("section")).toBeTruthy();
    expect(result.container.querySelector(".dcf-grid")).toBeTruthy();
    expect(result.container.querySelector(".dcf-flex")).toBeTruthy();
    expect(
      Array.from(result.container.querySelectorAll("*")).some((element) =>
        element.classList.contains("dcf-width-1-2@m")
      )
    ).toBe(true);
    expect(result.container.querySelector('[role="menu"]')).toBeTruthy();
    expect(result.container.querySelector('[role="tablist"]')).toBeTruthy();
    expect(result.container.textContent).toContain("Visible child");
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(tree);
      expect(html).toContain("dcf-grid");
      expect(html).toContain("dcf-flex");
      expect(html).toContain("dcf-width-1-2@m");
      expect(html).toContain('role="menu"');
      expect(html).toContain('role="tablist"');
      expect(html).toContain("Visible child");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef in a R08 component source", () => {
    for (const entry of COMPONENTS) {
      const file = `${entry.folder}/${entry.component}`;
      expect([file, /\bforwardRef\b/.test(read(file))]).toEqual([file, false]);
    }
  });

  it("exports the R08 shared type vocabulary from src/lib/shared/types.ts", () => {
    const source = read("src/lib/shared/types.ts");
    for (const name of ["TooltipColor", "LayoutGridGap"]) {
      expect(new RegExp(`export (type|interface) ${name}\\b`).test(source)).toBe(true);
    }
    expect(read("src/lib/public-apis.ts")).toContain('export * from "./shared/types.js"');
  });

  it("removes the legacy RgxLayout RgxTooltip and layout stylesheet", () => {
    for (const removed of [
      "src/lib/components/layout/RgxLayout.tsx",
      "src/lib/components/layout/layout.component.css",
      "src/lib/directives/RgxTooltip.tsx",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    for (const name of [
      "RgxLayout",
      "RgxTooltip",
      "resolveTooltip",
      "RgxTooltipOptions",
      "ResolvedTooltip",
    ]) {
      expect([name, (api as unknown as Record<string, unknown>)[name]]).toEqual([
        name,
        undefined,
      ]);
    }
    const table = read("src/lib/components/table/DecafTable.tsx");
    expect(table).toContain("DecafTooltip");
    expect(table).not.toContain("RgxTooltip");
    const demo = read("demo/main.tsx");
    expect(demo).not.toContain("layout.component.css");
  });

  it("registers the five R08 engine tags and leaves the four components unregistered", () => {
    registerDefaultComponents();
    for (const tag of [
      "ngx-decaf-layout",
      "ngx-decaf-grid",
      "ngx-decaf-flex",
      "ngx-decaf-col",
      "ngx-decaf-tab",
    ]) {
      expect([tag, RgxComponentRegistry.get(tag)]).toEqual([
        tag,
        expect.any(Function),
      ]);
    }
    for (const tag of [
      "ngx-decaf-dropdown",
      "ngx-decaf-dropdown-item",
      "ngx-decaf-tooltip",
      "ngx-decaf-visible-when",
    ]) {
      expect([tag, RgxComponentRegistry.get(tag)]).toEqual([tag, undefined]);
    }
    const registrations = read("src/lib/components/register-defaults.ts");
    for (const name of [
      "DecafDropdown",
      "DecafDropdownItem",
      "DecafTooltip",
      "DecafVisibleWhen",
    ]) {
      expect([name, registrations.includes(name)]).toEqual([name, false]);
    }
  });

  it("exports the R08 components hooks helpers and access rules from the package root", () => {
    const surface = api as unknown as Record<string, unknown>;
    for (const name of [
      "DecafLayout",
      "DecafGrid",
      "DecafFlex",
      "DecafCol",
      "DecafDropdown",
      "DecafDropdownItem",
      "DecafTab",
      "DecafTooltip",
      "DecafVisibleWhen",
      "useRgxGrid",
      "useRgxOverlayPanel",
      "resolveGridWidth",
      "resolveFlexWidth",
      "getRows",
      "openOverlayPanel",
      "GRID_CLASS",
      "GRID_MARGIN_CLASS",
      "FIRST_COLUMN_CLASS",
      "GRID_SKIP_SELECTORS",
      "RgxAccessRulesProvider",
      "useRgxAccessRules",
      "DEFAULT_ACCESS_RULE",
      "tooltipTheme",
    ]) {
      expect([name, surface[name] !== undefined]).toEqual([name, true]);
    }
  });
});
