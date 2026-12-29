/**
 * @module tests/unit/components/theme-contract.spec
 * @description Contract spec enforcing the R06 component pattern: shared union module, legacy
 * icon and SVG directive removal, pattern files and spec per primitive, type-only theme
 * modules, StrictMode and server rendering without `window`, no `forwardRef` and the
 * `decaf-react-component` repository skill.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { DecafButton } from "../../../src/lib/components/button/DecafButton";
import { DecafIcon } from "../../../src/lib/components/icon/DecafIcon";
import { DecafBadge } from "../../../src/lib/components/badge/DecafBadge";
import { DecafSpinner } from "../../../src/lib/components/spinner/DecafSpinner";
import { DecafLoading } from "../../../src/lib/components/loading/DecafLoading";
import { DecafProgress } from "../../../src/lib/components/progress/DecafProgress";
import { DecafText } from "../../../src/lib/text/DecafText";
import { DecafLink } from "../../../src/lib/link/DecafLink";
import { DecafLogo } from "../../../src/lib/components/utils/logo/DecafLogo";

const ROOT = path.join(__dirname, "../../..");

interface IPrimitive {
  name: string;
  folder: string;
  component: string;
  story: string;
  spec: string;
}

const PRIMITIVES: IPrimitive[] = [
  {
    name: "DecafButton",
    folder: "src/lib/components/button",
    component: "DecafButton.tsx",
    story: "DecafButton.stories.tsx",
    spec: "tests/unit/components/button.spec.tsx",
  },
  {
    name: "DecafIcon",
    folder: "src/lib/components/icon",
    component: "DecafIcon.tsx",
    story: "DecafIcon.stories.tsx",
    spec: "tests/unit/components/icon.spec.tsx",
  },
  {
    name: "DecafBadge",
    folder: "src/lib/components/badge",
    component: "DecafBadge.tsx",
    story: "DecafBadge.stories.tsx",
    spec: "tests/unit/components/badge.spec.tsx",
  },
  {
    name: "DecafSpinner",
    folder: "src/lib/components/spinner",
    component: "DecafSpinner.tsx",
    story: "DecafSpinner.stories.tsx",
    spec: "tests/unit/components/spinner.spec.tsx",
  },
  {
    name: "DecafLoading",
    folder: "src/lib/components/loading",
    component: "DecafLoading.tsx",
    story: "DecafLoading.stories.tsx",
    spec: "tests/unit/components/loading.spec.tsx",
  },
  {
    name: "DecafProgress",
    folder: "src/lib/components/progress",
    component: "DecafProgress.tsx",
    story: "DecafProgress.stories.tsx",
    spec: "tests/unit/components/progress.spec.tsx",
  },
  {
    name: "DecafText",
    folder: "src/lib/text",
    component: "DecafText.tsx",
    story: "DecafText.stories.tsx",
    spec: "tests/unit/components/text.spec.tsx",
  },
  {
    name: "DecafLink",
    folder: "src/lib/link",
    component: "DecafLink.tsx",
    story: "DecafLink.stories.tsx",
    spec: "tests/unit/components/link.spec.tsx",
  },
  {
    name: "DecafLogo",
    folder: "src/lib/components/utils/logo",
    component: "DecafLogo.tsx",
    story: "DecafLogo.stories.tsx",
    spec: "tests/unit/components/logo.spec.tsx",
  },
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R06 component pattern contract", () => {
  it("exports the shared component unions from src/lib/shared/types.ts", async () => {
    const source = read("src/lib/shared/types.ts");
    for (const name of [
      "ElementColor",
      "ElementFill",
      "ElementShape",
      "ElementSize",
      "HTMLFormTarget",
      "ILoadingEventDetail",
    ]) {
      expect(new RegExp(`export (type|interface) ${name}\\b`).test(source)).toBe(true);
    }
    const module = await import("../../../src/lib/shared/types");
    expect(module).toBeDefined();
    expect(read("src/lib/public-apis.ts")).toContain('export * from "./shared/types.js"');
  });

  it("renames RgxIcon to DecafIcon and removes its legacy CSS sheet", () => {
    expect(exists("src/lib/components/icon/DecafIcon.tsx")).toBe(true);
    expect(exists("src/lib/components/icon/RgxIcon.tsx")).toBe(false);
    expect(exists("src/lib/components/icon/icon.component.css")).toBe(false);
    for (const caller of [
      "src/lib/components/empty-state/DecafEmptyState.tsx",
      "src/lib/components/list-item/RgxListItem.tsx",
      "demo/components/ProductItem.tsx",
      "src/lib/components/index.ts",
      "src/lib/components/register-defaults.ts",
      "tests/unit/security-f3-url-allowlist.spec.tsx",
      "tests/unit/components-behavior.spec.tsx",
    ]) {
      const source = read(caller);
      expect([caller, source.includes("RgxIcon")]).toEqual([caller, false]);
    }
  });

  it("removes RgxSvgDirective and exports useRgxSvg", async () => {
    expect(exists("src/lib/directives/RgxSvgDirective.ts")).toBe(false);
    expect(read("src/lib/directives/index.ts")).not.toContain("RgxSvgDirective");
    expect(read("src/lib/hooks/index.ts")).toContain("useRgxSvg");
    expect(read("src/lib/public-apis.ts")).toContain('export * from "./hooks/index.js"');
    for (const file of [
      "tests/integration/fa2-svg-sanitizer.spec.tsx",
      "tests/unit/components-behavior.spec.tsx",
    ]) {
      expect([file, read(file).includes("RgxSvgDirective")]).toEqual([file, false]);
    }
    const { useRgxSvg } = await import("../../../src/lib/hooks/useRgxSvg");
    expect(typeof useRgxSvg).toBe("function");
    const root = (await import("../../../src/lib/public-apis")) as Record<string, unknown>;
    expect(root["useRgxSvg"]).toBe(useRgxSvg);
    expect(root["RgxSvgDirective"]).toBeUndefined();
  });

  it("gives every primitive its folder README story spec and theme module", () => {
    for (const primitive of PRIMITIVES) {
      for (const file of [
        `${primitive.folder}/${primitive.component}`,
        `${primitive.folder}/theme.ts`,
        `${primitive.folder}/README.md`,
        `${primitive.folder}/${primitive.story}`,
        primitive.spec,
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
    }
  });

  it("keeps every theme module free of runtime imports", () => {
    for (const primitive of PRIMITIVES) {
      const file = `${primitive.folder}/theme.ts`;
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
  });

  it("renders every primitive under StrictMode and on the server without window", () => {
    const all = (
      <>
        <DecafButton>Go</DecafButton>
        <DecafIcon name="home" ariaLabel="Home" />
        <DecafBadge>Badge</DecafBadge>
        <DecafSpinner />
        <DecafLoading isOpen message="Loading" />
        <DecafProgress value={40} label="Progress" />
        <DecafText>Text</DecafText>
        <DecafLink href="/docs">Docs</DecafLink>
        <DecafLogo title="Brand" />
      </>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector("button")).toBeTruthy();
    expect(result.container.querySelector("svg.tabler-icon")).toBeTruthy();
    expect(result.container.querySelector('[role="status"]')).toBeTruthy();
    expect(result.container.querySelector('[role="dialog"]')).toBeTruthy();
    expect(result.container.querySelector('[role="progressbar"]')).toBeTruthy();
    expect(result.container.querySelector('a[href="/docs"]')).toBeTruthy();
    expect(result.container.querySelector('img[alt="Brand"]')).toBeTruthy();
    expect(result.container.textContent).toContain("Badge");
    expect(result.container.textContent).toContain("Text");
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      expect(html).toContain('role="progressbar"');
      expect(html).toContain("tabler-icon");
      expect(html).toContain("decaf-logo");
      expect(html).toContain("Brand");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef in a component source", () => {
    for (const primitive of PRIMITIVES) {
      const file = `${primitive.folder}/${primitive.component}`;
      const source = read(file);
      expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
    }
  });

  it("ships the decaf-react-component repository skill", () => {
    const file = "workdocs/ai/skills/decaf-react-component/SKILL.md";
    expect(exists(file)).toBe(true);
    const source = read(file);
    for (const token of [
      "DecafButton",
      "theme.ts",
      "Decaf<Name>.tsx",
      "README.md",
      "stories",
      "spec",
      "ngx-decaf-",
      "npm run lint",
    ]) {
      expect([token, source.includes(token)]).toEqual([token, true]);
    }
  });
});
