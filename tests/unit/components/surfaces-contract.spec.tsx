/**
 * @module tests/unit/components/surfaces-contract.spec
 * @description Contract spec for the R07 surfaces: the thirteen component pattern files, the
 * type-only theme modules, StrictMode and SSR without `window`, no `forwardRef`, the shared
 * type vocabulary, the copied grid assets, the removed legacy files and the eight R07 engine
 * tags.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { DecafCard } from "../../../src/lib/components/card/DecafCard";
import { DecafCardTitle } from "../../../src/lib/components/card/DecafCardTitle";
import { DecafCardSubtitle } from "../../../src/lib/components/card/DecafCardSubtitle";
import { DecafCardDescription } from "../../../src/lib/components/card/DecafCardDescription";
import { DecafCardMeta } from "../../../src/lib/components/card/DecafCardMeta";
import { DecafContainer } from "../../../src/lib/components/container/DecafContainer";
import { DecafAlert } from "../../../src/lib/components/alert/DecafAlert";
import { DecafEmptyState } from "../../../src/lib/components/empty-state/DecafEmptyState";
import { DecafImage } from "../../../src/lib/components/image/DecafImage";
import { DecafImageGrid } from "../../../src/lib/components/image/DecafImageGrid";
import { DecafResponsiveImage } from "../../../src/lib/components/image/responsive-image/DecafResponsiveImage";
import { DecafTwoColumnImageGrid } from "../../../src/lib/components/image/two-column-image-grid/DecafTwoColumnImageGrid";
import { DecafThreeColumnImageGrid } from "../../../src/lib/components/image/three-column-image-grid/DecafThreeColumnImageGrid";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");

interface IR07Component {
  name: string;
  folder: string;
  component: string;
  spec: string;
}

const COMPONENTS: IR07Component[] = [
  {
    name: "DecafCard",
    folder: "src/lib/components/card",
    component: "DecafCard.tsx",
    spec: "card",
  },
  {
    name: "DecafCardTitle",
    folder: "src/lib/components/card",
    component: "DecafCardTitle.tsx",
    spec: "card-title",
  },
  {
    name: "DecafCardSubtitle",
    folder: "src/lib/components/card",
    component: "DecafCardSubtitle.tsx",
    spec: "card-subtitle",
  },
  {
    name: "DecafCardDescription",
    folder: "src/lib/components/card",
    component: "DecafCardDescription.tsx",
    spec: "card-description",
  },
  {
    name: "DecafCardMeta",
    folder: "src/lib/components/card",
    component: "DecafCardMeta.tsx",
    spec: "card-meta",
  },
  {
    name: "DecafContainer",
    folder: "src/lib/components/container",
    component: "DecafContainer.tsx",
    spec: "container",
  },
  {
    name: "DecafAlert",
    folder: "src/lib/components/alert",
    component: "DecafAlert.tsx",
    spec: "alert",
  },
  {
    name: "DecafEmptyState",
    folder: "src/lib/components/empty-state",
    component: "DecafEmptyState.tsx",
    spec: "empty-state",
  },
  {
    name: "DecafImage",
    folder: "src/lib/components/image",
    component: "DecafImage.tsx",
    spec: "image",
  },
  {
    name: "DecafImageGrid",
    folder: "src/lib/components/image",
    component: "DecafImageGrid.tsx",
    spec: "image-grid",
  },
  {
    name: "DecafResponsiveImage",
    folder: "src/lib/components/image/responsive-image",
    component: "DecafResponsiveImage.tsx",
    spec: "responsive-image",
  },
  {
    name: "DecafTwoColumnImageGrid",
    folder: "src/lib/components/image/two-column-image-grid",
    component: "DecafTwoColumnImageGrid.tsx",
    spec: "two-column-image-grid",
  },
  {
    name: "DecafThreeColumnImageGrid",
    folder: "src/lib/components/image/three-column-image-grid",
    component: "DecafThreeColumnImageGrid.tsx",
    spec: "three-column-image-grid",
  },
];

const THEME_FOLDERS = [
  "src/lib/components/card",
  "src/lib/components/container",
  "src/lib/components/alert",
  "src/lib/components/empty-state",
  "src/lib/components/image",
  "src/lib/components/image/responsive-image",
  "src/lib/components/image/two-column-image-grid",
  "src/lib/components/image/three-column-image-grid",
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R07 surfaces contract", () => {
  it("gives every R07 component its pattern files and non-empty spec", () => {
    for (const entry of COMPONENTS) {
      const files = [
        `${entry.folder}/${entry.component}`,
        `${entry.folder}/theme.ts`,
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

  it("keeps every R07 theme module free of runtime imports", () => {
    for (const folder of THEME_FOLDERS) {
      const file = `${folder}/theme.ts`;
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

  it("renders every R07 component under StrictMode and on the server without window", () => {
    const all = (
      <>
        <DecafCard title="Card" description="Description">
          Body
        </DecafCard>
        <DecafCardTitle content="Title" />
        <DecafCardSubtitle>Subtitle</DecafCardSubtitle>
        <DecafCardDescription content="Description" />
        <DecafCardMeta>Meta</DecafCardMeta>
        <DecafContainer>Container</DecafContainer>
        <DecafAlert message="Alert message" />
        <DecafEmptyState
          title="Empty"
          subtitle="component.list.search.subtitle"
          searchValue="x"
          buttonText="Create"
        />
        <DecafEmptyState refreshing />
        <DecafImage
          src="/assets/images/grid-image/image-01.svg"
          alt="Image"
          caption="Caption"
        />
        <DecafImageGrid
          images={[
            { src: "/assets/images/grid-image/image-02.svg", caption: "Caption" },
          ]}
        />
        <DecafResponsiveImage />
        <DecafTwoColumnImageGrid />
        <DecafThreeColumnImageGrid />
      </>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector(".dcf-card")).toBeTruthy();
    expect(result.container.querySelector(".dcf-container")).toBeTruthy();
    expect(result.container.querySelector(".dcf-alert")).toBeTruthy();
    expect(result.container.querySelector('[role="status"]')).toBeTruthy();
    expect(result.container.querySelector(".animate-pulse")).toBeTruthy();
    expect(
      result.container.querySelector('[role="status"][aria-hidden="true"]')
    ).toBeTruthy();
    expect(result.container.querySelectorAll("img").length).toBeGreaterThanOrEqual(8);
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      expect(html).toContain("dcf-card");
      expect(html).toContain("dcf-container");
      expect(html).toContain("dcf-alert");
      expect(html).toContain("animate-pulse");
      expect(html).toContain("assets/images/grid-image/image-01.svg");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef in a R07 component source", () => {
    for (const entry of COMPONENTS) {
      const file = `${entry.folder}/${entry.component}`;
      const source = read(file);
      expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
    }
  });

  it("exports the R07 shared type vocabulary from src/lib/shared/types.ts", async () => {
    const source = read("src/lib/shared/types.ts");
    for (const name of [
      "ElementBoxShadow",
      "FlexPosition",
      "ToastLayout",
      "ToastColor",
      "IToastButton",
      "IToastEventDetail",
    ]) {
      expect(new RegExp(`export (type|interface) ${name}\\b`).test(source)).toBe(
        true
      );
    }
    const module = await import("../../../src/lib/shared/types");
    expect(module).toBeDefined();
    expect(read("src/lib/public-apis.ts")).toContain(
      'export * from "./shared/types.js"'
    );
  });

  it("copies the six fixed grid images into src/assets/images/grid-image", () => {
    for (const index of [1, 2, 3, 4, 5, 6]) {
      const name = `image-0${index}.svg`;
      const relative = `src/assets/images/grid-image/${name}`;
      expect([relative, exists(relative)]).toEqual([relative, true]);
      const reference = path.join(
        REFERENCE,
        "src/assets/images/grid-image",
        name
      );
      expect([
        relative,
        fs.readFileSync(path.join(ROOT, relative)).equals(
          fs.readFileSync(reference)
        ),
      ]).toEqual([relative, true]);
    }
  });

  it("removes the legacy RgxCard RgxContainer and RgxEmptyState files", () => {
    for (const removed of [
      "src/lib/components/card/RgxCard.tsx",
      "src/lib/components/card/card.component.css",
      "src/lib/components/container/RgxContainer.tsx",
      "src/lib/components/empty-state/RgxEmptyState.tsx",
      "src/lib/components/empty-state/empty-state.component.css",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
  });

  it("registers the eight R07 engine tags and leaves the image components unregistered", () => {
    registerDefaultComponents();
    const tags = [
      "ngx-decaf-card",
      "ngx-decaf-card-title",
      "ngx-decaf-card-subtitle",
      "ngx-decaf-card-description",
      "ngx-decaf-card-meta",
      "ngx-decaf-container",
      "ngx-decaf-alert",
      "ngx-decaf-empty-state",
    ];
    for (const tag of tags) {
      expect([tag, RgxComponentRegistry.get(tag)]).toEqual([tag, expect.any(Function)]);
    }
    for (const tag of [
      "ngx-decaf-image",
      "ngx-decaf-image-grid",
      "ngx-decaf-responsive-image",
      "ngx-decaf-two-column-image-grid",
      "ngx-decaf-three-column-image-grid",
    ]) {
      expect([tag, RgxComponentRegistry.get(tag)]).toEqual([tag, undefined]);
    }
    const registrations = read("src/lib/components/register-defaults.ts");
    for (const name of COMPONENTS.filter((entry) =>
      entry.folder.startsWith("src/lib/components/image")
    )) {
      expect([name.name, registrations.includes(name.name)]).toEqual([
        name.name,
        false,
      ]);
    }
  });
});
