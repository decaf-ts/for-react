/**
 * @module tests/unit/components/section.spec
 * @description Proves the `DecafSection` contract: folder/theme story/registration, the
 * framed root classes and knobs, the layout prop forwarding and flex slot gating, the host
 * only uid and the theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafSection,
  type DecafSectionProps,
} from "../../../src/lib/components/section/DecafSection";
import {
  sectionFlexReact,
  sectionTheme,
} from "../../../src/lib/components/section/theme";

const ROOT = path.join(__dirname, "../../..");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function Leaf(props: Record<string, unknown>): React.ReactElement {
  return <div data-testid="leaf" data-name={String(props["name"] ?? "")} />;
}

function buildNode(withChild = true) {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const child = new RgxRenderNode({
    id: "child",
    tag: "leaf",
    kind: "field",
    session,
    props: { name: "child" },
    componentType: Leaf as unknown as React.ComponentType,
  });
  const node = new RgxRenderNode({
    id: "section",
    tag: "ngx-decaf-section",
    kind: "display",
    session,
    props: { name: "section" },
    componentType: DecafSection as unknown as React.ComponentType,
  });
  if (withChild) node.children.push(child);
  return { session, node, child };
}

function renderSection(props: DecafSectionProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafSectionProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafSection {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafSectionProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function root(container: HTMLElement): HTMLElement {
  return container.querySelector("[data-testid='section']") as HTMLElement;
}

function has(el: HTMLElement, classes: string): boolean {
  return classes
    .split(" ")
    .filter(Boolean)
    .every((token) => el.classList.contains(token));
}

describe("DecafSection", () => {
  it("ships its folder theme story and registration", () => {
    for (const file of [
      "src/lib/components/section/DecafSection.tsx",
      "src/lib/components/section/theme.ts",
      "src/lib/components/section/README.md",
      "src/lib/components/section/DecafSection.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/section/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(sectionTheme.root).toBe("dcf-section block w-full");
    expect(sectionTheme.outline).toBe("border border-gray-200 dark:border-gray-700");
    expect(sectionTheme.rounded).toBe("rounded-md");
    expect(sectionTheme.padding("blank")).toBe("");
    expect(sectionTheme.padding("small")).toBe("p-2");
    expect(sectionTheme.padding("default")).toBe("p-3");
    expect(sectionTheme.padding("large")).toBe("p-6");
    expect(sectionTheme.centered).toBe("dcf-flex dcf-flex-midlle items-center");
    expect(sectionTheme.match).toBe("dcf-grid-match-item");
    const story = read("src/lib/components/section/DecafSection.stories.tsx");
    for (const name of [
      "Default",
      "Framed",
      "Padding",
      "FlexMode",
      "ThemeOverride",
      "DarkMode",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    expect(/\bforwardRef\b/.test(read("src/lib/components/section/DecafSection.tsx"))).toBe(
      false
    );
  });

  it("frames the root from framed and the individual knobs", () => {
    const plain = renderSection({ children: <p>content</p> });
    const plainRoot = root(plain.container);
    expect(has(plainRoot, sectionTheme.root)).toBe(true);
    expect(plainRoot.classList.contains("border")).toBe(false);
    expect(plainRoot.classList.contains("rounded-md")).toBe(false);
    expect(plainRoot.classList.contains("p-3")).toBe(false);

    const framed = renderSection({ framed: true, children: <p>content</p> });
    const framedRoot = root(framed.container);
    expect(has(framedRoot, sectionTheme.outline)).toBe(true);
    expect(has(framedRoot, sectionTheme.rounded)).toBe(true);
    expect(has(framedRoot, sectionTheme.padding("default"))).toBe(true);

    const off = renderSection({
      framed: true,
      outline: false,
      rounded: false,
      padding: "blank",
      children: <p>content</p>,
    });
    const offRoot = root(off.container);
    expect(offRoot.classList.contains("border")).toBe(false);
    expect(offRoot.classList.contains("rounded-md")).toBe(false);
    expect(offRoot.classList.contains("p-3")).toBe(false);

    const outlineOnly = renderSection({ outline: true, children: <p>content</p> });
    expect(has(root(outlineOnly.container), sectionTheme.outline)).toBe(true);
    expect(root(outlineOnly.container).classList.contains("rounded-md")).toBe(false);

    const padded = renderSection({
      padding: "large",
      className: "custom-section mt-4",
      children: <p>content</p>,
    });
    const paddedRoot = root(padded.container);
    expect(has(paddedRoot, "p-6")).toBe(true);
    expect(paddedRoot.classList.contains("custom-section")).toBe(true);
    expect(paddedRoot.classList.contains("mt-4")).toBe(true);
    expect(paddedRoot.classList.contains("dcf-section")).toBe(true);
  });

  it("forwards layout props and emits the flex slot only in flex mode", () => {
    const { node } = buildNode();
    const rendered = renderSection({
      node,
      match: true,
      borders: true,
      gap: "large",
    });
    const grid = rendered.container.querySelector(".dcf-grid") as HTMLElement;
    expect(has(grid, sectionTheme.layout)).toBe(true);
    expect(has(grid, sectionTheme.match)).toBe(true);
    expect(has(grid, sectionTheme.centered)).toBe(false);
    expect(grid.className).toContain("dcf-grid-large");
    expect(grid.className).toContain("dcf-grid-bordered");
    expect(grid.className).toContain("dcf-grid-match");
    expect(rendered.container.querySelector("[data-testid='leaf']")).toBeTruthy();

    const centered = renderSection({ node });
    const centeredGrid = centered.container.querySelector(".dcf-grid") as HTMLElement;
    expect(has(centeredGrid, sectionTheme.centered)).toBe(true);
    expect(centeredGrid.className).not.toContain("dcf-flex-mode");

    const dropped = renderSection({ node, centered: false });
    expect(
      has(dropped.container.querySelector(".dcf-grid") as HTMLElement, sectionTheme.layout)
    ).toBe(true);
    expect(
      (dropped.container.querySelector(".dcf-grid") as HTMLElement).className
    ).not.toContain(sectionTheme.centered);

    const flex = renderSection({ node, flexMode: true });
    const flexGrid = flex.container.querySelector(".dcf-grid") as HTMLElement;
    expect(has(flexGrid, sectionTheme.flex)).toBe(true);
    expect(flexGrid.className).toContain("dcf-flex-mode");
    expect(flexGrid.className).toContain(sectionFlexReact);
    expect(has(centeredGrid, sectionTheme.flex)).toBe(false);
    expect(centeredGrid.className).not.toContain(sectionFlexReact);

    const gridMode = renderSection({ node, flexMode: false });
    expect(
      has(gridMode.container.querySelector(".dcf-grid") as HTMLElement, sectionTheme.flex)
    ).toBe(false);
    expect(
      (gridMode.container.querySelector(".dcf-grid") as HTMLElement).className
    ).not.toContain(sectionFlexReact);

    const overridden = renderSection({
      node,
      flexMode: true,
      theme: { flex: "flex-slot-a flex-slot-b" },
    });
    const overriddenGrid = overridden.container.querySelector(".dcf-grid") as HTMLElement;
    expect(overriddenGrid.classList.contains("flex-slot-a")).toBe(true);
    expect(overriddenGrid.classList.contains("flex-slot-b")).toBe(true);
    expect(has(overriddenGrid, sectionTheme.flex)).toBe(false);
    expect(overriddenGrid.className).not.toContain(sectionFlexReact);

    const layoutModule = jest.requireActual(
      "../../../src/lib/components/layout/DecafLayout"
    ) as typeof import("../../../src/lib/components/layout/DecafLayout");
    const layoutSpy = jest.spyOn(layoutModule, "DecafLayout");
    try {
      renderSection({ node, isModalChild: true });
      expect(
        layoutSpy.mock.calls.some(
          ([received]) => (received as DecafSectionProps)["isModalChild"] === true
        )
      ).toBe(true);
    } finally {
      layoutSpy.mockRestore();
    }
  });

  it("keeps the uid on the host only and overrides every theme slot", () => {
    const uidRender = renderSection({ uid: "S1", node: buildNode().node });
    const uidRoot = root(uidRender.container);
    expect(uidRoot.id).toBe("S1");
    expect(uidRender.container.querySelectorAll("#S1")).toHaveLength(1);
    expect(uidRoot.querySelectorAll("[id]")).toHaveLength(0);

    const paddedOverride = renderSection({
      node: buildNode().node,
      framed: true,
      padding: "small",
      theme: { padding: () => "custom-padding" },
    });
    expect(root(paddedOverride.container).classList.contains("custom-padding")).toBe(true);

    const base: DecafSectionProps = {
      node: buildNode().node,
      framed: true,
      flexMode: true,
    };
    const themed = renderSection(base);
    expectThemeOverrideRendered({
      theme: sectionTheme,
      container: themed.container,
      rerender: (theme) => themed.rerender({ ...base, theme }),
    });

    const matchBase: DecafSectionProps = {
      node: buildNode().node,
      match: true,
    };
    const matchThemed = renderSection(matchBase);
    expectThemeOverrideRendered({
      theme: sectionTheme,
      container: matchThemed.container,
      rerender: (theme) => matchThemed.rerender({ ...matchBase, theme }),
    });
  });
});
