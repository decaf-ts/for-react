/**
 * @module tests/unit/components/layout.spec
 * @description Proves the `DecafLayout` contract: root section and dark palette class, row
 * normalization (LAST placement, flex growth, grid clamping, declared cols), grid and flex
 * denominators, row containers, translated titles, legacy definitions with visibility filtering
 * and crud-form card wrapping, wrapItems, theme override, the engine node path and the
 * `@uilayout` decorator contract.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  UIKeys,
  uielement,
  uilayout,
  uilayoutprop,
} from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafLayout,
  type DecafLayoutProps,
} from "../../../src/lib/components/layout/DecafLayout";
import {
  layoutTheme,
  type ILayoutTheme,
} from "../../../src/lib/components/layout/theme";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../src/lib/engine/RgxNodeView";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { useRenderTree } from "../../../src/lib/hooks/useRenderTree";
import type { IRgxRenderResult } from "../../../src/lib/engine/interfaces";

const originalCache = I18nLoader.cache;

/** @description Probe component registered for layout tests; forwards the React 19 ref. */
function LayoutProbe(props: Record<string, unknown>): React.ReactElement {
  const { title, ref } = props;
  return (
    <div data-probe={String(title ?? "")} ref={ref as React.Ref<HTMLDivElement>}>
      {String(title ?? "")}
    </div>
  );
}

function definition(title: string, props: Record<string, unknown> = {}) {
  return { tag: "ngx-decaf-probe", props: { title, ...props } };
}

function child(row: number, col?: number | string, extra: Record<string, unknown> = {}) {
  return definition(`row-${row}`, { row, col, ...extra });
}

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

type LayoutTestProps = Omit<DecafLayoutProps, "node"> & {
  childrenDefinitions?: Array<{
    tag?: string;
    renderSatisfied?: boolean;
    props?: Record<string, unknown>;
  }>;
};

function nodesFromDefinitions(
  definitions: LayoutTestProps["childrenDefinitions"] = [],
  includeHidden = false
) {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "layout-test",
    tag: "ngx-decaf-layout",
    kind: "display",
    session,
    props: {},
    componentType: DecafLayout as unknown as React.ComponentType,
  });
  definitions.forEach((definition, index) => {
    if (definition.renderSatisfied === false) return;
    const props = (definition.props ?? {}) as Record<string, unknown>;
    const visibility = props["visibility"] as { hidden?: boolean } | undefined;
    if (visibility?.hidden === true && !includeHidden) return;
    node.children.push(
      new RgxRenderNode({
        id: `layout-test-${index}`,
        tag: definition.tag ?? "ngx-decaf-probe",
        kind: "display",
        session,
        props: { ...props },
        componentType: LayoutProbe as unknown as React.ComponentType,
      })
    );
  });
  return node;
}

function renderLayout(
  props: LayoutTestProps = {},
  services: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const { childrenDefinitions, ...rest } = props;
  const withNode = (next: LayoutTestProps = {}): DecafLayoutProps => {
    const { childrenDefinitions: nextDefinitions, ...nextRest } = next;
    const definitions = nextDefinitions ?? childrenDefinitions;
    return {
      ...nextRest,
      includeHidden:
        (nextRest.includeHidden ?? rest.includeHidden) === true,
      node: definitions
        ? nodesFromDefinitions(
            definitions,
            (nextRest.includeHidden ?? rest.includeHidden) === true
          )
        : undefined,
    };
  };
  const wrap = (next: LayoutTestProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafLayout {...withNode(next)} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: LayoutTestProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function gridRows(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll(".dcf-grid")) as HTMLElement[];
}

function probeTexts(row: Element): string[] {
  return Array.from(row.querySelectorAll("[data-probe]")).map(
    (probe) => probe.textContent?.trim() ?? ""
  );
}

/** @description Title helper for titled layout children. */
function titledChild(title: string, props: Record<string, unknown> = {}) {
  return definition(title, props);
}

/** @description Engine contract host rendering a model through the real render tree. */
function LayoutContractHost({
  source,
  onTree,
}: {
  source: Model;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree({
    id: "layout-contract",
    source: { kind: "model", model: source },
    operation: "create",
  });
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

@uilayout("ngx-decaf-layout", 2, 2, { breakpoint: "medium" })
@model()
class GridLayoutModel extends Model {
  @uielement("ngx-decaf-probe", { title: "a" })
  @uilayoutprop(1, 1)
  a!: string;

  @uielement("ngx-decaf-probe", { title: "b" })
  @uilayoutprop(2, 1)
  b!: string;

  @uielement("ngx-decaf-probe", { title: "c" })
  @uilayoutprop(1, 2)
  c!: string;

  constructor(args: ModelArg<GridLayoutModel> = {}) {
    super(args);
  }
}

@uilayout("ngx-decaf-layout", true, 1, { breakpoint: "medium" })
@model()
class FlexLayoutModel extends Model {
  @uielement("ngx-decaf-probe", { title: "f1" })
  @uilayoutprop(1, 1)
  f1!: string;

  @uielement("ngx-decaf-probe", { title: "f2" })
  @uilayoutprop(2, 1)
  f2!: string;

  @uielement("ngx-decaf-probe", { title: "f3" })
  @uilayoutprop(3, 1)
  f3!: string;

  constructor(args: ModelArg<FlexLayoutModel> = {}) {
    super(args);
  }
}

@uilayout("ngx-decaf-layout", true, 1, { breakpoint: "medium" })
@model()
class FlexGrowthModel extends Model {
  @uielement("ngx-decaf-probe", { title: "g1" })
  @uilayoutprop(1, 1)
  g1!: string;

  @uielement("ngx-decaf-probe", { title: "g2" })
  @uilayoutprop(1, 2)
  g2!: string;

  @uielement("ngx-decaf-probe", { title: "g3" })
  @uilayoutprop(1, 3)
  g3!: string;

  constructor(args: ModelArg<FlexGrowthModel> = {}) {
    super(args);
  }
}

@uilayout("ngx-decaf-layout", 2, 1)
@model()
class SessionLookupModel extends Model {
  @uielement("ngx-decaf-probe", { title: "alpha" })
  @uilayoutprop(1, 1)
  alpha!: string;

  @uielement("ngx-decaf-probe", { title: "beta" })
  @uilayoutprop(2, 1)
  beta!: string;

  constructor(args: ModelArg<SessionLookupModel> = {}) {
    super(args);
  }
}

describe("DecafLayout", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-layout", DecafLayout, {
      kind: "display",
      override: true,
    });
    RgxRenderingEngine.registerComponent("ngx-decaf-probe", LayoutProbe, {
      kind: "display",
      override: true,
    });
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "layout.title": "Personal" },
      pt: { "layout.title": "Pessoal" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderLayout({}, { media });
      const root = () => container.querySelector("section") as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders the layout section root and forwards the ref", () => {
    const ref = React.createRef<HTMLElement>();
    const { container } = renderLayout({
      ref,
      rows: 1,
      cols: 1,
      childrenDefinitions: [child(1, 1)],
    });
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(ref.current).toBe(root);
  });

  it("places a LAST child without a row on the last declared row in grid and flex mode", () => {
    const children = [
      titledChild("row one", { row: 1 }),
      titledChild("row two", { row: 2 }),
      titledChild("row three", { row: 3 }),
      titledChild("last", { order: UIKeys.LAST }),
    ];
    const grid = renderLayout({ rows: 3, childrenDefinitions: children });
    const gridRows = gridRowsOf(grid.container);
    expect(probeTexts(gridRows[0])).toEqual(["row one"]);
    expect(probeTexts(gridRows[1])).toEqual(["row two"]);
    expect(probeTexts(gridRows[2])).toEqual(["row three", "last"]);

    const flex = renderLayout({
      rows: 3,
      flexMode: true,
      childrenDefinitions: children,
    });
    const flexRows = Array.from(
      flex.container.querySelectorAll(".dcf-grid.dcf-flex-mode")
    ) as HTMLElement[];
    expect(flexRows).toHaveLength(3);
    expect(probeTexts(flexRows[0])).toEqual(["row one"]);
    expect(probeTexts(flexRows[1])).toEqual(["row two"]);
    expect(probeTexts(flexRows[2])).toEqual(["row three", "last"]);
  });

  it("keeps an explicit row on a LAST child", () => {
    const { container } = renderLayout({
      rows: 3,
      childrenDefinitions: [
        titledChild("row one", { row: 1 }),
        titledChild("last row two", { row: 2, order: UIKeys.LAST }),
      ],
    });
    const rows = gridRowsOf(container);
    expect(probeTexts(rows[0])).toEqual(["row one"]);
    expect(probeTexts(rows[1])).toEqual(["last row two"]);
  });

  it("places an unordered child without a row on row one", () => {
    const { container } = renderLayout({
      rows: 3,
      childrenDefinitions: [
        titledChild("implicit row one"),
        titledChild("row three", { row: 3 }),
      ],
    });
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(2);
    expect(probeTexts(rows[0])).toEqual(["implicit row one"]);
    expect(probeTexts(rows[1])).toEqual(["row three"]);
  });

  it("groups multiple LAST children without rows on the last row", () => {
    const { container } = renderLayout({
      rows: 3,
      childrenDefinitions: [
        titledChild("row one", { row: 1 }),
        titledChild("row two", { row: 2 }),
        titledChild("row three", { row: 3 }),
        titledChild("last A", { order: UIKeys.LAST }),
        titledChild("last B", { order: UIKeys.LAST }),
      ],
    });
    const rows = gridRowsOf(container);
    expect(probeTexts(rows[2])).toEqual(["row three", "last A", "last B"]);
  });

  it("clamps children whose row exceeds the declared rows into the last row", () => {
    const { container } = renderLayout({
      rows: 1,
      childrenDefinitions: [child(1, 1), child(2, 1)],
    });
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(1);
    expect(rows[0].children).toHaveLength(2);
  });

  it("flex mode grows the declared row from the children row props", () => {
    const { container } = renderLayout({
      flexMode: true,
      childrenDefinitions: [child(1, 1), child(1, 2), child(2, 1), child(3, 1)],
    });
    const rows = Array.from(
      container.querySelectorAll(".dcf-grid.dcf-flex-mode")
    ) as HTMLElement[];
    expect(rows).toHaveLength(3);
    expect(rows[0].children).toHaveLength(2);
    expect(rows[1].children).toHaveLength(1);
    expect(rows[2].children).toHaveLength(1);
  });

  it("omits row containers without children", () => {
    const { container } = renderLayout({
      rows: 3,
      childrenDefinitions: [child(1, 1), child(3, 1)],
    });
    expect(gridRowsOf(container)).toHaveLength(2);
  });

  it("derives grid widths from the declared column count", () => {
    const { container } = renderLayout({
      rows: 2,
      cols: 3,
      childrenDefinitions: [
        child(1, 1),
        child(1, 1),
        child(1, 1),
        child(2, 1),
        child(2, 1),
      ],
    });
    const cols = Array.from(container.querySelectorAll(".dcf-grid > div")) as HTMLElement[];
    expect(cols).toHaveLength(5);
    for (const col of cols) {
      expect(col.classList.contains("dcf-width-1-3@m")).toBe(true);
    }

    const single = renderLayout({
      rows: 1,
      childrenDefinitions: [child(1, 1), child(1, 1)],
    });
    for (const col of Array.from(
      single.container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[]) {
      expect(col.classList.contains("dcf-width-1-1@m")).toBe(true);
    }

    const raw = renderLayout({
      rows: 1,
      cols: 4,
      childrenDefinitions: [child(1, 2), child(1, 2)],
    });
    for (const col of Array.from(
      raw.container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[]) {
      expect(col.classList.contains("dcf-width-2-4@m")).toBe(true);
    }
  });

  it("resolves flex weights for mixed columns and single-row full columns", () => {
    const mixed = renderLayout({
      rows: 2,
      flexMode: true,
      childrenDefinitions: [child(1, 2), child(1, 1)],
    });
    const mixedCols = Array.from(
      mixed.container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[];
    expect(mixedCols[0].classList.contains("dcf-width-2-3@m")).toBe(true);
    expect(mixedCols[1].classList.contains("dcf-width-1-3@m")).toBe(true);

    const full = renderLayout({
      rows: 1,
      flexMode: true,
      childrenDefinitions: [child(1, "full"), child(1, 1)],
    });
    const fullCols = Array.from(
      full.container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[];
    expect(fullCols[0].classList.contains("dcf-width-1-1@m")).toBe(true);
    expect(fullCols[1].classList.contains("dcf-width-1-1@m")).toBe(true);
  });

  it("uses full width when a child column is at least the row length", () => {
    const { container } = renderLayout({
      rows: 1,
      childrenDefinitions: [child(1, 3), child(1, 1)],
    });
    expect(
      (container.querySelector(".dcf-grid > div") as HTMLElement).classList.contains(
        "dcf-width-1-1@m"
      )
    ).toBe(true);
  });

  it("renders rows with the caller className and flex marker on the grid host", () => {
    const { container } = renderLayout({
      rows: 1,
      cols: 3,
      gap: "small",
      className: "custom-row",
      borders: true,
      childrenDefinitions: [child(1, 1), child(1, 2), child(1)],
    });
    const grid = container.querySelector(".dcf-grid") as HTMLElement;
    expect(grid.className).toContain("dcf-grid-small");
    expect(grid.className).toContain("custom-row");
    expect(grid.className).toContain("dcf-grid-bordered");
    expect(grid.className).not.toContain("dcf-flex-mode");
    const cols = Array.from(grid.children) as HTMLElement[];
    expect(cols[0].classList.contains("dcf-width-1-3@m")).toBe(true);
    expect(cols[0].classList.contains("dcf-first-column")).toBe(true);
    expect(cols[1].classList.contains("dcf-width-2-3@m")).toBe(true);
    expect(cols[2].classList.contains("dcf-width-1-1@m")).toBe(true);

    const flex = renderLayout({
      rows: 1,
      flexMode: true,
      className: "custom-row",
      childrenDefinitions: [child(1, 1), child(1, 2), child(1, 3)],
    });
    const flexGrid = flex.container.querySelector(".dcf-grid") as HTMLElement;
    expect(flexGrid.classList.contains("dcf-flex-mode")).toBe(true);
    expect(flexGrid.classList.contains("custom-row")).toBe(true);
    const flexCols = Array.from(flexGrid.children) as HTMLElement[];
    expect(flexCols[0].classList.contains("dcf-width-1-6@m")).toBe(true);
    expect(flexCols[1].classList.contains("dcf-width-2-6@m")).toBe(true);
    expect(flexCols[2].classList.contains("dcf-width-1-2@m")).toBe(true);
  });

  it("renders translated row titles as the first full-width column", () => {
    const { container } = renderLayout({
      rows: ["layout.title"],
      childrenDefinitions: [child(1)],
    });
    const first = container.querySelector(".dcf-grid > div") as HTMLElement;
    expect(first.className).toContain("dcf-grid-title");
    expect(first.className).toContain("dcf-width-1-1@m");
    expect(first.className).toContain("dcf-first-column");
    expect(first.querySelector("h3")?.textContent).toBe("Personal");
  });

  it("translates the row title and follows language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderLayout(
      { rows: ["layout.title"], childrenDefinitions: [child(1)] },
      { translate }
    );
    expect(container.querySelector("h3")?.textContent).toBe("Personal");
    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("h3")?.textContent).toBe("Pessoal");
  });

  it("passes breakpoint first and resolved visibility to cols", () => {
    const hiddenWithOptIn = renderLayout({
      rows: 1,
      breakpoint: "large",
      operation: "read",
      includeHidden: true,
      childrenDefinitions: [
        titledChild("r", { row: 1, col: 1, visibility: { hidden: true } }),
      ],
    });
    const col = hiddenWithOptIn.container.querySelector(
      ".dcf-grid > div"
    ) as HTMLElement;
    expect(col.className).toContain("dcf-width-1-1@l");
    expect(col.className).toContain("dcf-first-column");
    expect(col.className).toContain("dcf-hidden");

    const create = renderLayout({
      rows: 1,
      operation: "create",
      childrenDefinitions: [
        titledChild("r", { row: 1, col: 1, visibility: { hidden: false } }),
      ],
    });
    expect(
      (create.container.querySelector(".dcf-grid > div") as HTMLElement).className
    ).not.toContain("dcf-hidden");
  });

  it("renders plain row blocks when grid is disabled", () => {
    const { container } = renderLayout({
      rows: 2,
      grid: false,
      childrenDefinitions: [child(1), child(2)],
    });
    expect(container.querySelectorAll("div.dcf-layout-row")).toHaveLength(2);
    expect(container.querySelector(".dcf-grid")).toBeNull();
  });

  it("keeps the flex-mode marker on a plain row when the grid is disabled", () => {
    const { container } = renderLayout({
      rows: 1,
      grid: false,
      flexMode: true,
      childrenDefinitions: [child(1)],
    });
    const row = container.querySelector("div.dcf-layout-row") as HTMLElement;
    expect(row.classList.contains("dcf-flex-mode")).toBe(true);
    expect(container.querySelector(".dcf-grid")).toBeNull();
  });

  it("renders engine-materialized layout rows from the node children with session lookup", () => {
    let latest: IRgxRenderResult | undefined;
    const { container } = render(
      <LayoutContractHost
        source={new SessionLookupModel()}
        onTree={(result) => {
          latest = result;
        }}
      />
    );
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(1);
    expect(rows[0].children).toHaveLength(2);
    expect(probeTexts(rows[0])).toEqual(["alpha", "beta"]);

    const node = latest!.root!.findComponent("alpha")!;
    expect(node).toBeDefined();
    const element = latest!.root!.findElement(node)!;
    expect(element).toBeTruthy();
    expect(element.textContent).toBe("alpha");
    expect(latest!.root!.findElement("alpha")).toBe(element);

    const direct = render(
      <RgxServicesProvider>
        <DecafLayout node={latest!.root} />
      </RgxServicesProvider>
    );
    expect(direct.container.textContent).not.toContain("ignored");
    expect(probeTexts(direct.container)).toEqual(["alpha", "beta"]);
  });

  it("reproduces the uilayout decorator grid contract through the engine", () => {
    let latest: IRgxRenderResult | undefined;
    const { container } = render(
      <LayoutContractHost
        source={new GridLayoutModel()}
        onTree={(result) => {
          latest = result;
        }}
      />
    );
    expect(latest!.root!.tag).toBe("ngx-decaf-layout");
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(2);
    const cols = Array.from(container.querySelectorAll(".dcf-grid > div")) as HTMLElement[];
    expect(cols).toHaveLength(3);
    expect(cols[0].classList.contains("dcf-width-1-2@m")).toBe(true);
    expect(cols[0].classList.contains("dcf-first-column")).toBe(true);
    expect(cols[1].classList.contains("dcf-width-1-1@m")).toBe(true);
    expect(cols[2].classList.contains("dcf-width-1-2@m")).toBe(true);
  });

  it("reproduces the uilayout decorator flex contract and row growth through the engine", () => {
    const weights = render(
      <LayoutContractHost
        source={new FlexLayoutModel()}
        onTree={() => undefined}
      />
    );
    const weightRows = Array.from(
      weights.container.querySelectorAll(".dcf-grid.dcf-flex-mode")
    ) as HTMLElement[];
    expect(weightRows).toHaveLength(1);
    const weightCols = Array.from(weightRows[0].children) as HTMLElement[];
    expect(weightCols).toHaveLength(3);
    expect(weightCols[0].classList.contains("dcf-width-1-6@m")).toBe(true);
    expect(weightCols[0].classList.contains("dcf-first-column")).toBe(true);
    expect(weightCols[1].classList.contains("dcf-width-2-6@m")).toBe(true);
    expect(weightCols[2].classList.contains("dcf-width-1-2@m")).toBe(true);

    const growth = render(
      <LayoutContractHost
        source={new FlexGrowthModel()}
        onTree={() => undefined}
      />
    );
    const growthRows = Array.from(
      growth.container.querySelectorAll(".dcf-grid.dcf-flex-mode")
    ) as HTMLElement[];
    expect(growthRows).toHaveLength(3);
    expect(growthRows.map((row) => row.children.length)).toEqual([1, 1, 1]);
  });

  it("groups children definitions into ordered rows and renderer columns", () => {
    const { container } = renderLayout({
      rows: 2,
      cols: 2,
      childrenDefinitions: [
        definition("A", { row: 1, col: 1 }),
        definition("B", { row: 2, col: 1 }),
        definition("C", { row: 1, col: 2 }),
      ],
    });
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(2);
    expect(rows[0].children).toHaveLength(2);
    expect(rows[1].children).toHaveLength(1);
    expect(probeTexts(rows[0])).toEqual(["A", "C"]);
    expect(probeTexts(rows[1])).toEqual(["B"]);
  });

  it("omits skipped definitions and keeps explicit visibility hidden false", () => {
    const { container } = renderLayout({
      rows: 2,
      cols: 2,
      operation: "create",
      childrenDefinitions: [
        titledChild("hidden-col", {
          row: 1,
          col: 1,
          visibility: { hidden: true },
        }),
        {
          tag: "ngx-decaf-probe",
          renderSatisfied: false,
          props: { row: 1, col: 1, title: "denied" },
        },
        titledChild("visible-col", {
          row: 1,
          col: 1,
          hidden: true,
          visibility: { hidden: false },
        }),
        titledChild("hidden-only-row-2", {
          row: 2,
          col: 1,
          visibility: { hidden: true },
        }),
      ],
    });
    const rows = gridRowsOf(container);
    expect(rows).toHaveLength(1);
    const cols = Array.from(rows[0].children) as HTMLElement[];
    expect(cols).toHaveLength(1);
    expect(cols[0].classList.contains("dcf-first-column")).toBe(true);
    expect(cols[0].classList.contains("dcf-hidden")).toBe(false);
    expect(probeTexts(rows[0])).toEqual(["visible-col"]);
  });

  it("widens children definitions into dcf-hidden columns when includeHidden is set", () => {
    const { container } = renderLayout({
      rows: 1,
      cols: 2,
      operation: "create",
      includeHidden: true,
      childrenDefinitions: [
        titledChild("hidden-included", {
          row: 1,
          col: 1,
          visibility: { hidden: true },
        }),
        titledChild("explicit-false", {
          row: 1,
          col: 1,
          visibility: { hidden: false },
        }),
      ],
    });
    const cols = Array.from(
      container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[];
    expect(cols).toHaveLength(2);
    expect(cols[0].classList.contains("dcf-hidden")).toBe(true);
    expect(cols[1].classList.contains("dcf-hidden")).toBe(false);
  });

  it("accepts a deep-frozen children definitions array without mutation", () => {
    const children = [
      definition("A", { row: 1, col: 1 }),
      definition("B", { row: 1, col: 2 }),
    ];
    const original = JSON.parse(JSON.stringify(children));
    children.forEach((entry) => {
      Object.freeze(entry.props);
      Object.freeze(entry);
    });
    Object.freeze(children);
    const { container } = renderLayout({ rows: 1, childrenDefinitions: children });
    expect(probeTexts(container)).toEqual(["A", "B"]);
    expect(children).toEqual(original);
  });

  it("wraps cell content in a dcf-list-item element when wrapItems is true", () => {
    const { container } = renderLayout({
      rows: 1,
      wrapItems: true,
      childrenDefinitions: [child(1), child(1, 2)],
    });
    expect(container.querySelectorAll(".dcf-grid > div")).toHaveLength(2);
    expect(container.querySelectorAll(".dcf-list-item")).toHaveLength(2);
    expect(probeTexts(container)).toEqual(["row-1", "row-1"]);
  });

  it("renders no Ionic elements", () => {
    const { container } = renderLayout({
      rows: 1,
      childrenDefinitions: [child(1)],
    });
    expect(
      Array.from(container.querySelectorAll("*")).some((element) =>
        element.tagName.startsWith("ION-")
      )
    ).toBe(false);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafLayout
          rows={["Title"]}
          grid={false}
          flexMode
          node={nodesFromDefinitions([child(1)])}
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: ILayoutTheme) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafLayout
            rows={["Title"]}
            grid={false}
            flexMode
            theme={theme}
            node={nodesFromDefinitions([child(1)])}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<ILayoutTheme>({
      theme: layoutTheme,
      rerender,
      container: result.container,
    });
  });

  it("ships the ported layout utilities without a palette declaration", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/layout/layout.css"),
      "utf8"
    );
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toContain("$dcf-");
    expect(css).toContain(".dcf-grid-bordered");
    expect(css).toContain(".dcf-grid-title");
    expect(css).toContain(".dcf-grid-match");
    expect(css).toContain("border-radius: var(--radius-lg)");
    expect(css).toContain("padding: var(--dcf-padding-small) var(--dcf-padding)");
    const story = fs.readFileSync(
      path.join(
        process.cwd(),
        "src/lib/components/layout/DecafLayout.stories.tsx"
      ),
      "utf8"
    );
    expect(story).toContain('import "./layout.css"');
  });
});

function gridRowsOf(container: HTMLElement): HTMLElement[] {
  return gridRows(container);
}
