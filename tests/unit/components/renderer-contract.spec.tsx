/**
 * @module tests/unit/components/renderer-contract.spec
 * @description Proves the renderer folder contract, theme module type-only rule and parity,
 * public exports and registration, StrictMode and server rendering safety and the fixture
 * module registration boundary.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import type * as PublicApi from "../../../src/lib/public-apis";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../../src/lib/components/renderer/DecafRenderer";
import { rendererTheme } from "../../../src/lib/components/renderer/theme";
import { rendererTheme as referenceRendererTheme } from "../../../../for-angular/src/lib/components/renderer/theme";
import {
  FIXTURE_FIELD_TAG,
  FIXTURE_FORM_TAG,
  FIXTURE_LEAF_TAG,
  FIXTURE_NODE_TAG,
  FIXTURE_PLAIN_TAG,
  FIXTURE_READ_TAG,
  FixtureFieldComponent,
  FixtureFormComponent,
  FixtureLeafComponent,
  FixtureNodeComponent,
  FixturePlainComponent,
  FixtureReadComponent,
  RENDERER_FIXTURE_TAGS,
  RendererSpecItemComponent,
  SPEC_ITEM_TAG,
  registerRendererFixtures,
} from "../engine/support/renderer-fixtures";

const ROOT = path.join(__dirname, "../../..");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("DecafRenderer contract", () => {
  beforeAll(() => {
    registerRendererFixtures();
  });

  it("exports DecafRenderer useRgxRenderable and rendererTheme and registers ngx-decaf-renderer", async () => {
    registerDefaultComponents();
    const api = (await import(
      "../../../src/lib/public-apis"
    )) as unknown as typeof PublicApi;
    expect(typeof api.DecafRenderer).toBe("function");
    expect(typeof api.useRgxRenderable).toBe("function");
    expect(api.rendererTheme).toBe(rendererTheme);
    expect(RgxComponentRegistry.get("ngx-decaf-renderer")).toBe(
      api.DecafRenderer
    );
    expect(read("src/lib/components/index.ts")).toContain(
      'export * from "./renderer/DecafRenderer.js"'
    );
    expect(read("src/lib/components/index.ts")).toContain(
      'export * from "./renderer/theme.js"'
    );
    expect(read("src/lib/hooks/index.ts")).toContain(
      'export * from "./useRgxRenderable.js"'
    );
  });

  it("gives the renderer its folder README story and spec", () => {
    for (const file of [
      "src/lib/components/renderer/DecafRenderer.tsx",
      "src/lib/components/renderer/theme.ts",
      "src/lib/components/renderer/README.md",
      "src/lib/components/renderer/DecafRenderer.stories.tsx",
      "tests/unit/components/renderer.spec.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const story = read(
      "src/lib/components/renderer/DecafRenderer.stories.tsx"
    );
    for (const name of [
      "Default",
      "Component type source",
      "Projected content",
      "Model source",
      "Model source READ",
      "Model source UPDATE",
      "Model source DELETE",
      "Explicit tag override",
      "Event bubbling",
      "Dark mode",
    ]) {
      expect([name, story.includes(name)]).toEqual([name, true]);
    }
    const readme = read("src/lib/components/renderer/README.md");
    for (const section of [
      "## Inputs",
      "## Sources and selection",
      "## Refresh",
      "## Session ownership",
      "## Projection",
      "## Event bubbling",
      "## Theme override",
    ]) {
      expect([section, readme.includes(section)]).toEqual([section, true]);
    }
  });

  it("keeps the theme module type only and matches the for-angular reference", () => {
    expect(rendererTheme).toEqual(referenceRendererTheme);
    expect(rendererTheme).toEqual({ base: "" });
    const file = "src/lib/components/renderer/theme.ts";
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
    expect(source).toContain("export interface IRendererTheme");
    expect(source).toContain("readonly base: string");
    expect(source).toContain("as const satisfies IRendererTheme");
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", () => {
    let captured: IRgxNode | undefined;
    const { container, unmount } = render(
      <React.StrictMode>
        <DecafRenderer
          tag={FIXTURE_LEAF_TAG}
          props={{ title: "strict", onNode: (node: IRgxNode) => (captured = node) }}
        />
      </React.StrictMode>
    );
    expect(container.querySelector('[data-testid="leaf"]')).toBeTruthy();
    expect(container.textContent).toContain("strict");
    expect(captured?.session.destroyed).toBe(false);
    unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafRenderer
          tag={FIXTURE_LEAF_TAG}
          props={{ title: "server" }}
          content={<span data-testid="projected">projected</span>}
        />
      );
      expect(html).toContain('data-testid="leaf"');
      expect(html).toContain("server");
      expect(html).toContain('data-testid="projected"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const componentSource = read(
      "src/lib/components/renderer/DecafRenderer.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
  });

  it("registers fixture tags without overriding production selectors", () => {
    registerRendererFixtures();
    expect([...RENDERER_FIXTURE_TAGS].sort()).toEqual(
      [
        FIXTURE_PLAIN_TAG,
        FIXTURE_READ_TAG,
        FIXTURE_NODE_TAG,
        FIXTURE_LEAF_TAG,
        FIXTURE_FORM_TAG,
        FIXTURE_FIELD_TAG,
        SPEC_ITEM_TAG,
      ].sort()
    );
    expect(RENDERER_FIXTURE_TAGS).toHaveLength(7);
    expect(RgxComponentRegistry.get(FIXTURE_PLAIN_TAG)).toBe(
      FixturePlainComponent
    );
    expect(RgxComponentRegistry.get(FIXTURE_READ_TAG)).toBe(
      FixtureReadComponent
    );
    expect(RgxComponentRegistry.get(FIXTURE_NODE_TAG)).toBe(
      FixtureNodeComponent
    );
    expect(RgxComponentRegistry.get(FIXTURE_LEAF_TAG)).toBe(
      FixtureLeafComponent
    );
    expect(RgxComponentRegistry.get(FIXTURE_FORM_TAG)).toBe(
      FixtureFormComponent
    );
    expect(RgxComponentRegistry.get(FIXTURE_FIELD_TAG)).toBe(
      FixtureFieldComponent
    );
    expect(RgxComponentRegistry.get(SPEC_ITEM_TAG)).toBe(
      RendererSpecItemComponent
    );

    registerDefaultComponents();
    const fixtures = [
      FixturePlainComponent,
      FixtureReadComponent,
      FixtureNodeComponent,
      FixtureLeafComponent,
      FixtureFormComponent,
      FixtureFieldComponent,
      RendererSpecItemComponent,
    ];
    for (const selector of [
      "ngx-decaf-crud-form",
      "ngx-decaf-crud-field",
      "ngx-decaf-renderer",
    ]) {
      expect(RgxComponentRegistry.get(selector)).toBeDefined();
      expect(fixtures).not.toContain(RgxComponentRegistry.get(selector));
    }
  });
});
