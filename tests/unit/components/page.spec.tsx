/**
 * @module tests/unit/components/page.spec
 * @description Proves the `DecafPage` contract: folder/theme parity/stories/registration and
 * theme override, StrictMode and server rendering without `window`, no `forwardRef`, the
 * themed page root without a nested main landmark, renderer forwarding for the list and form
 * branches, fullscreen mode, bound model and raw views handling, the resolved title and the
 * translatable title with blocked operations.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { CrudOperationRoles } from "../../../src/lib/utils/constants";
import { DecafPage, type DecafPageProps } from "../../../src/lib/components/page/DecafPage";
import type { DecafRendererProps } from "../../../src/lib/components/renderer/DecafRenderer";
import {
  pageTheme,
  type IPageTheme,
} from "../../../src/lib/components/page/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "ab55080e";
const originalCache = I18nLoader.cache;

@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class PageSpecModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<PageSpecModel> = {}) {
    super(args);
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
class PageFormOnlySpecModel extends Model {
  constructor(args: ModelArg<PageFormOnlySpecModel> = {}) {
    super(args);
  }
}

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

function spyRenderer() {
  const rendererModule = jest.requireActual(
    "../../../src/lib/components/renderer/DecafRenderer"
  ) as typeof import("../../../src/lib/components/renderer/DecafRenderer");
  return jest.spyOn(rendererModule, "DecafRenderer");
}

function rendererProps(
  spy: ReturnType<typeof spyRenderer>,
  callIndex?: number
): DecafRendererProps {
  const calls = spy.mock.calls;
  const index = callIndex ?? calls.length - 1;
  return calls[index][0] as DecafRendererProps;
}

function renderPage(
  props: DecafPageProps = {},
  services?: { translate?: RgxTranslateService; menu?: RgxMenuService }
) {
  const translate = services?.translate ?? new RgxTranslateService("en", "en");
  const menu = services?.menu ?? new RgxMenuService();
  const wrap = (next: DecafPageProps) => (
    <RgxServicesProvider translateService={translate} menuService={menu}>
      <DecafPage {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafPageProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate, menu };
}

describe("DecafPage", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        ...en,
        "page.spec.title": "Translated title",
      },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/page/DecafPage.tsx",
      "src/lib/components/page/theme.ts",
      "src/lib/components/page/page.css",
      "src/lib/components/page/README.md",
      "src/lib/components/page/DecafPage.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/page/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface IPageTheme");
    expect(themeSource).toContain("as const satisfies IPageTheme");
    const reference = loadReference("src/lib/components/page/theme.ts");
    expect(pageTheme).toEqual(reference["pageTheme"]);
    expect(Object.keys(pageTheme)).toHaveLength(1);

    const story = read("src/lib/components/page/DecafPage.stories.tsx");
    for (const name of [
      "Default",
      "ExplicitListComponent",
      "Fullscreen",
      "CreateOperation",
      "PropsForwarding",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }
    const componentSource = read("src/lib/components/page/DecafPage.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    RgxComponentRegistry.registerStrict("ngx-decaf-page", DecafPage, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-page")).toBe(DecafPage);

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafPage />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(
      strict.container.querySelector('[data-testid="decaf-page"]')
    ).toBeTruthy();
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider>
          <DecafPage />
        </RgxServicesProvider>
      );
      expect(markup).toContain('data-testid="decaf-page"');
      expect(markup).toContain("dcf-page");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const view = renderPage();
    expectThemeOverrideRendered<IPageTheme>({
      theme: pageTheme,
      rerender: (theme) => view.rerender({ theme }),
      container: view.container,
    });
    view.unmount();
  });

  it("renders one renderer inside the themed page root without a nested main landmark", () => {
    const rendererSpy = spyRenderer();
    const view = renderPage();
    const root = view.container.querySelector(
      '[data-testid="decaf-page"]'
    ) as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.tagName).toBe("DIV");
    for (const token of pageTheme.root.split(" ")) {
      expect([token, root.classList.contains(token)]).toEqual([token, true]);
    }
    const ionContent = view.container.querySelector("ion-content") as HTMLElement;
    expect(ionContent).toBeTruthy();
    expect(ionContent.querySelector("main")).toBeNull();
    expect(view.container.querySelectorAll("main")).toHaveLength(0);
    expect(ionContent.querySelector('[data-testid="decaf-page"]')).toBe(root);
    expect(rendererSpy).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it("switches the container to fullscreen and hides the card title while keeping className", async () => {
    const view = renderPage({
      title: "First title",
      translatable: false,
      className: "lc-page",
    });
    const containerClasses = () =>
      (
        view.container.querySelector(".dcf-container") as HTMLElement
      ).classList;
    const heading = () =>
      view.container.querySelector('[role="heading"]') as HTMLElement | null;
    expect(view.container.querySelector(".dcf-card")).toBeTruthy();
    expect(containerClasses().contains("min-h-screen")).toBe(false);
    expect(containerClasses().contains("lc-page")).toBe(true);
    await waitFor(() =>
      expect(heading()?.textContent?.trim()).toBe("First title")
    );

    view.rerender({
      title: "First title",
      translatable: false,
      className: "lc-page",
      fullscreen: true,
    });
    expect(containerClasses().contains("min-h-screen")).toBe(true);
    expect(containerClasses().contains("lc-page")).toBe(true);
    expect(view.container.querySelector(".dcf-card")).toBeTruthy();
    expect(heading()).toBeNull();
    view.unmount();
  });

  it("passes page inputs and list globals into the renderer", () => {
    const rendererSpy = spyRenderer();
    const view = renderPage({
      modelName: PageSpecModel.name,
      route: "/Categories",
      views: { list: { tag: "ngx-decaf-list" } },
    });
    const received = rendererProps(rendererSpy);
    expect(received.tag).toBe("ngx-decaf-list");
    expect(received.model).toBe(PageSpecModel.name);
    expect(received.globals).toEqual(
      expect.objectContaining({
        model: PageSpecModel.name,
        route: "/Categories",
        type: "infinite",
        createButton: true,
      })
    );
    expect(received.globals).not.toHaveProperty("operation");
    view.unmount();
  });

  it("passes the model name and active operation for the form renderer branch", () => {
    const rendererSpy = spyRenderer();
    const view = renderPage({
      modelName: PageSpecModel.name,
      views: { crud: { tag: "ngx-decaf-crud-form" } },
      operation: "read",
      modelId: "42",
    });
    const received = rendererProps(rendererSpy);
    expect(received.model).toBe(PageSpecModel.name);
    expect(received.tag).toBe("ngx-decaf-crud-form");
    expect(received.operation).toBe("read");
    expect(received.modelId).toBe("42");
    expect(received.globals).toEqual(
      expect.objectContaining({ operation: "read", modelId: "42" })
    );
    view.unmount();
  });

  it("renders a form-only model without a pinned component and a raw views object", () => {
    const rendererSpy = spyRenderer();
    const view = renderPage({ modelName: PageFormOnlySpecModel.name });
    let received = rendererProps(rendererSpy);
    expect(received.model).toBe(PageFormOnlySpecModel.name);
    expect(received.tag).toBeUndefined();
    expect(received.globals).toEqual(
      expect.objectContaining({ operation: OperationKeys.CREATE })
    );
    expect(received.globals).not.toHaveProperty("type");
    expect(received.globals).not.toHaveProperty("createButton");

    view.rerender({
      modelName: PageSpecModel.name,
      views: {
        list: {
          tag: "raw-list-tag",
          props: { className: "view-tag" },
        },
      },
      props: { searchbarPlaceholder: "props demo" },
    });
    received = rendererProps(rendererSpy);
    expect(received.tag).toBe("raw-list-tag");
    expect(received.model).toBe(PageSpecModel.name);
    expect(received.props).toEqual({ searchbarPlaceholder: "props demo" });

    const bound = new PageSpecModel({ id: 1, name: "one" });
    view.rerender({ model: bound });
    received = rendererProps(rendererSpy);
    expect(received.model).toBe(bound);
    expect(received.tag).toBeUndefined();
    view.unmount();
  });

  it("renders the resolved title after the async resolution and follows title changes", async () => {
    const view = renderPage({ translatable: false, title: "First title" });
    const heading = () =>
      view.container.querySelector('[role="heading"]') as HTMLElement | null;
    await waitFor(() =>
      expect(heading()?.textContent?.trim()).toBe("First title")
    );

    view.rerender({ translatable: false, title: "Second title" });
    await waitFor(() =>
      expect(heading()?.textContent?.trim()).toBe("Second title")
    );

    view.rerender({ translatable: false, title: "" });
    await waitFor(() => expect(heading()).toBeNull());
    view.unmount();
  });

  it("translates the title only while translatable is true and filters blocked operations", async () => {
    const rendererSpy = spyRenderer();
    const view = renderPage({
      locale: "page.spec",
      title: "page.spec.title",
      translatable: true,
    });
    const heading = () =>
      view.container.querySelector('[role="heading"]') as HTMLElement | null;
    await waitFor(() =>
      expect(heading()?.textContent?.trim()).toBe("Translated title")
    );

    view.rerender({
      locale: "page.spec",
      title: "page.spec.title",
      translatable: false,
    });
    await waitFor(() =>
      expect(heading()?.textContent?.trim()).toBe("page.spec.title")
    );

    view.rerender({
      locale: "page.spec",
      title: "page.spec.title",
      translatable: false,
      modelName: PageSpecModel.name,
      blockOperations: [OperationKeys.DELETE],
    });
    const expectedOperations = CrudOperationRoles.filter(
      (operation) => operation !== OperationKeys.DELETE
    );
    expect(
      (rendererProps(rendererSpy).globals as Record<string, unknown>)[
        "operations"
      ]
    ).toEqual(expectedOperations);
    view.unmount();
  });
});
