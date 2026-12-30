/**
 * @module tests/unit/components/shell-contract.spec
 * @description Contract spec for the R15 routes/pages/shell row: component exports and the nine
 * tag registrations, folder README/story/spec layout, StrictMode and server rendering without
 * `window`, no `forwardRef`, and type-only theme modules with reference parity.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import {
  DecafHeader,
  DecafIMenu,
  DecafLangToggleButton,
  DecafMenu,
  DecafNotFound,
  DecafPage,
  DecafShell,
  DecafThemeToggleButton,
  ShellHeader,
  ShellLogo,
  ShellMenu,
  ShellModel,
  headerTheme,
  langToggleTheme,
  menuTheme,
  notFoundTheme,
  pageTheme,
  registerDefaultComponents,
  shellTheme,
  themeToggleTheme,
} from "../../../src/lib/components/index";
import { DecafMenuList } from "../../../src/lib/components/menu/DecafMenuList";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import {
  RouteActivationHandlerKeys,
  RouteKeys,
  DEFAULT_INHERIT_KEYS,
  absolutePath,
  renderReactRoutes,
  toReactRoutes,
  uiCanActivateChildOf,
  uiCanActivateOf,
  uiCanDeactivateOf,
  uiCanMatchOf,
  uiGuardOf,
  uiPageOf,
  uiPagesOf,
  uiRouteDecorationOf,
  uiRoutePropertiesOf,
  uiRoutesOf,
  uicanactivate,
  uicanactivatechild,
  uicandeactivate,
  uicanmatch,
  uiguard,
  uipage,
  uiroutes,
} from "../../../src/lib/engine/index";
import { RgxGuard } from "../../../src/lib/guards/index";
import { useRgxPage } from "../../../src/lib/hooks/index";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";

interface IShellContractEntry {
  folder: string;
  component: string;
  theme: string;
  themeConst: string;
  themeFile: string;
  componentFile: string;
  readme: string;
  story: string;
  spec: string;
  implementation: unknown;
  tag?: string;
}

const COMPONENTS: IShellContractEntry[] = [
  {
    folder: "page",
    component: "DecafPage",
    theme: "page",
    themeConst: "pageTheme",
    themeFile: "src/lib/components/page/theme.ts",
    componentFile: "src/lib/components/page/DecafPage.tsx",
    readme: "src/lib/components/page/README.md",
    story: "src/lib/components/page/DecafPage.stories.tsx",
    spec: "tests/unit/components/page.spec.tsx",
    implementation: DecafPage,
    tag: "ngx-decaf-page",
  },
  {
    folder: "structure/header",
    component: "DecafHeader",
    theme: "header",
    themeConst: "headerTheme",
    themeFile: "src/lib/components/structure/header/theme.ts",
    componentFile: "src/lib/components/structure/header/DecafHeader.tsx",
    readme: "src/lib/components/structure/header/README.md",
    story: "src/lib/components/structure/header/DecafHeader.stories.tsx",
    spec: "tests/unit/components/header.spec.tsx",
    implementation: DecafHeader,
    tag: "ngx-decaf-header",
  },
  {
    folder: "structure/shell",
    component: "DecafShell",
    theme: "shell",
    themeConst: "shellTheme",
    themeFile: "src/lib/components/structure/shell/theme.ts",
    componentFile: "src/lib/components/structure/shell/DecafShell.tsx",
    readme: "src/lib/components/structure/shell/README.md",
    story: "src/lib/components/structure/shell/DecafShell.stories.tsx",
    spec: "tests/unit/components/shell.spec.tsx",
    implementation: DecafShell,
    tag: "ngx-decaf-shell",
  },
  {
    folder: "menu",
    component: "DecafMenu",
    theme: "menu",
    themeConst: "menuTheme",
    themeFile: "src/lib/components/menu/theme.ts",
    componentFile: "src/lib/components/menu/DecafMenu.tsx",
    readme: "src/lib/components/menu/README.md",
    story: "src/lib/components/menu/DecafMenu.stories.tsx",
    spec: "tests/unit/components/menu.spec.tsx",
    implementation: DecafMenu,
    tag: "ngx-decaf-menu",
  },
  {
    folder: "imenu",
    component: "DecafIMenu",
    theme: "imenu",
    themeConst: "IMENU_HOVER_OPEN_DELAY",
    themeFile: "src/lib/components/imenu/theme.ts",
    componentFile: "src/lib/components/imenu/DecafIMenu.tsx",
    readme: "src/lib/components/imenu/README.md",
    story: "src/lib/components/imenu/DecafIMenu.stories.tsx",
    spec: "tests/unit/components/imenu.spec.tsx",
    implementation: DecafIMenu,
    tag: "ngx-decaf-imenu",
  },
  {
    folder: "utils/lang-toggle",
    component: "DecafLangToggleButton",
    theme: "langToggle",
    themeConst: "langToggleTheme",
    themeFile: "src/lib/components/utils/lang-toggle/theme.ts",
    componentFile:
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.tsx",
    readme: "src/lib/components/utils/lang-toggle/README.md",
    story:
      "src/lib/components/utils/lang-toggle/DecafLangToggleButton.stories.tsx",
    spec: "tests/unit/components/lang-toggle.spec.tsx",
    implementation: DecafLangToggleButton,
    tag: "ngx-decaf-lang-toggle-button",
  },
  {
    folder: "utils/theme-toggle",
    component: "DecafThemeToggleButton",
    theme: "themeToggle",
    themeConst: "themeToggleTheme",
    themeFile: "src/lib/components/utils/theme-toggle/theme.ts",
    componentFile:
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.tsx",
    readme: "src/lib/components/utils/theme-toggle/README.md",
    story:
      "src/lib/components/utils/theme-toggle/DecafThemeToggleButton.stories.tsx",
    spec: "tests/unit/components/theme-toggle.spec.tsx",
    implementation: DecafThemeToggleButton,
    tag: "ngx-decaf-theme-toggle-button",
  },
  {
    folder: "utils/not-found",
    component: "DecafNotFound",
    theme: "notFound",
    themeConst: "notFoundTheme",
    themeFile: "src/lib/components/utils/not-found/theme.ts",
    componentFile: "src/lib/components/utils/not-found/DecafNotFound.tsx",
    readme: "src/lib/components/utils/not-found/README.md",
    story:
      "src/lib/components/utils/not-found/DecafNotFound.stories.tsx",
    spec: "tests/unit/components/not-found.spec.tsx",
    implementation: DecafNotFound,
    tag: "ngx-decaf-not-found",
  },
];

const TAGS: Record<string, string> = {
  "ngx-decaf-page": "DecafPage",
  "ngx-decaf-header": "DecafHeader",
  "ngx-decaf-shell": "DecafShell",
  "ngx-decaf-menu": "DecafMenu",
  "ngx-decaf-menu-list": "DecafMenuList",
  "ngx-decaf-imenu": "DecafIMenu",
  "ngx-decaf-lang-toggle-button": "DecafLangToggleButton",
  "ngx-decaf-theme-toggle-button": "DecafThemeToggleButton",
  "ngx-decaf-not-found": "DecafNotFound",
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

function componentSources(entry: IShellContractEntry): string[] {
  const folder = path.join(ROOT, "src/lib/components", entry.folder);
  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith(".tsx") && !name.endsWith(".stories.tsx"))
    .map((name) => path.join(folder, name));
}

describe("R15 route shell contract", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  it("exports the shell surface and registers the nine tags", () => {
    const exported: Array<[string, unknown]> = [
      ["DecafPage", DecafPage],
      ["DecafHeader", DecafHeader],
      ["DecafShell", DecafShell],
      ["DecafMenu", DecafMenu],
      ["DecafIMenu", DecafIMenu],
      ["DecafLangToggleButton", DecafLangToggleButton],
      ["DecafThemeToggleButton", DecafThemeToggleButton],
      ["DecafNotFound", DecafNotFound],
      ["ShellModel", ShellModel],
      ["ShellMenu", ShellMenu],
      ["ShellHeader", ShellHeader],
      ["ShellLogo", ShellLogo],
      ["pageTheme", pageTheme],
      ["headerTheme", headerTheme],
      ["shellTheme", shellTheme],
      ["menuTheme", menuTheme],
      ["langToggleTheme", langToggleTheme],
      ["themeToggleTheme", themeToggleTheme],
      ["notFoundTheme", notFoundTheme],
      ["toReactRoutes", toReactRoutes],
      ["renderReactRoutes", renderReactRoutes],
      ["absolutePath", absolutePath],
      ["uiroutes", uiroutes],
      ["uipage", uipage],
      ["uiguard", uiguard],
      ["uicanactivate", uicanactivate],
      ["uicanactivatechild", uicanactivatechild],
      ["uicanmatch", uicanmatch],
      ["uicandeactivate", uicandeactivate],
      ["uiRoutesOf", uiRoutesOf],
      ["uiRoutePropertiesOf", uiRoutePropertiesOf],
      ["uiRouteDecorationOf", uiRouteDecorationOf],
      ["uiPageOf", uiPageOf],
      ["uiPagesOf", uiPagesOf],
      ["uiGuardOf", uiGuardOf],
      ["uiCanActivateOf", uiCanActivateOf],
      ["uiCanActivateChildOf", uiCanActivateChildOf],
      ["uiCanMatchOf", uiCanMatchOf],
      ["uiCanDeactivateOf", uiCanDeactivateOf],
      ["RouteKeys", RouteKeys],
      ["RouteActivationHandlerKeys", RouteActivationHandlerKeys],
      ["DEFAULT_INHERIT_KEYS", DEFAULT_INHERIT_KEYS],
      ["RgxGuard", RgxGuard],
      ["useRgxPage", useRgxPage],
    ];
    for (const [name, value] of exported) {
      expect([name, value !== undefined]).toEqual([name, true]);
    }
    expect(typeof toReactRoutes).toBe("function");
    expect(typeof renderReactRoutes).toBe("function");
    expect(typeof useRgxPage).toBe("function");
    expect(typeof RgxGuard).toBe("function");

    for (const entry of COMPONENTS) {
      expect([
        entry.component,
        typeof entry.implementation,
      ]).toEqual([entry.component, "function"]);
    }

    const registry = RgxComponentRegistry as unknown as {
      get(tag: string): unknown;
    };
    const implementations: Record<string, unknown> = {
      DecafPage,
      DecafHeader,
      DecafShell,
      DecafMenu,
      DecafMenuList,
      DecafIMenu,
      DecafLangToggleButton,
      DecafThemeToggleButton,
      DecafNotFound,
    };
    for (const [tag, component] of Object.entries(TAGS)) {
      expect([tag, registry.get(tag)]).toEqual([
        tag,
        implementations[component],
      ]);
    }
  });

  it("gives every route shell component its folder README story and spec", () => {
    for (const entry of COMPONENTS) {
      for (const file of [
        entry.componentFile,
        entry.themeFile,
        entry.readme,
        entry.story,
        entry.spec,
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
    }
    for (const file of [
      "src/lib/components/structure/shell/ShellModel.ts",
      "src/lib/components/menu/DecafMenuList.tsx",
      "src/lib/components/menu/menu.builder.ts",
      "tests/unit/components/menu-builder.spec.ts",
      "tests/unit/components/shell-contract.spec.tsx",
      "tests/unit/components/shell-theme-parity.spec.ts",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
  });

  it("renders the components under StrictMode and on the server without window and never uses forwardRef", () => {
    const all = (
      <RgxServicesProvider>
        <MemoryRouter initialEntries={["/"]}>
          <>
            <DecafPage />
            <DecafHeader />
            <DecafShell />
            <DecafMenu />
            <DecafIMenu contentId="contract-content" />
            <DecafLangToggleButton />
            <DecafThemeToggleButton />
            <DecafNotFound />
          </>
        </MemoryRouter>
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    for (const marker of [
      '[data-testid="decaf-page"]',
      ".dcf-header",
      ".dcf-shell",
      ".dcf-imenu",
    ]) {
      expect([marker, result.container.querySelector(marker) !== null]).toEqual([
        marker,
        true,
      ]);
    }
    expect(result.container.querySelector(".dcf-page")).toBeTruthy();
    expect(result.container.querySelector("nav")).toBeTruthy();
    expect(result.container.querySelector("svg")).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider>
          <>
            <DecafPage />
            <DecafHeader />
            <DecafShell />
            <DecafMenu />
            <DecafIMenu contentId="contract-content" />
            <DecafLangToggleButton />
            <DecafThemeToggleButton />
            <DecafNotFound />
          </>
        </RgxServicesProvider>
      );
      for (const marker of [
        'data-testid="decaf-page"',
        "dcf-header",
        "dcf-shell",
        "dcf-imenu",
        "ngx-decaf-menu",
        'aria-label="404"',
      ]) {
        expect([marker, markup.includes(marker)]).toEqual([marker, true]);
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

  it("keeps every route shell theme module type only and matches the for-angular reference", () => {
    const themes: Array<[string, string, unknown]> = [
      ["page", "pageTheme", pageTheme],
      ["structure/header", "headerTheme", headerTheme],
      ["structure/shell", "shellTheme", shellTheme],
      ["menu", "menuTheme", menuTheme],
      ["utils/lang-toggle", "langToggleTheme", langToggleTheme],
      ["utils/theme-toggle", "themeToggleTheme", themeToggleTheme],
      ["utils/not-found", "notFoundTheme", notFoundTheme],
    ];
    for (const [folder, name, actual] of themes) {
      const file = `src/lib/components/${folder}/theme.ts`;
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
      expect(actual).toEqual(loadReference(file)[name]);
    }
  });
});
