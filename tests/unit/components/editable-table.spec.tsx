/**
 * @module tests/unit/components/editable-table.spec
 * @description Proves the `DecafEditableTable` contract: folder/theme parity/stories/
 * registration and theme override, column resolution precedence, paired labels and ids,
 * readonly/disabled/add/remove gating, cell edits with numeric coercion, row add/remove events,
 * `@uionrender` hook execution and repository hydration.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uielement,
  uilayout,
  uilayoutprop,
  uilistmodel,
  uionrender,
  uitablecol,
  UIKeys,
} from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../src/lib/engine/RgxNodeView";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { useRenderTree } from "../../../src/lib/hooks/useRenderTree";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafEditableTable,
  type DecafEditableTableHandle,
  type DecafEditableTableProps,
} from "../../../src/lib/components/editable-table/DecafEditableTable";
import {
  editableTableTheme,
  type IEditableTableCellEditEvent,
  type IEditableTableColumn,
  type IEditableTableRowEvent,
} from "../../../src/lib/components/editable-table/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";
const originalCache = I18nLoader.cache;

const CHART_COLUMNS: IEditableTableColumn[] = [
  { key: "category", labelKey: "component.list.name.label", type: "text" },
  { key: "value", labelKey: "component.table.id.label", type: "number" },
  { key: "weight", labelKey: "component.table.name.label", type: "number" },
  {
    key: "series",
    labelKey: "component.table.description.label",
    type: "text",
  },
];

const INITIAL_ROWS: Record<string, unknown>[] = [
  { category: "Week 1", value: 18, weight: 4, series: "Revenue" },
  { category: "Week 2", value: 26, weight: 6, series: "Revenue" },
];

/** @description Captures the materialized editable table node for `@uionrender` proof. */
const hookNodes: IRgxNode[] = [];

/** @description Handler seeding rows through the engine node `setInput` door. */
class EditableTableHookHandler {
  /**
   * @description Captures the rendered node and sets the initial rows input.
   * @param {IRgxNode} node - Materialized editable table node.
   * @return {void}
   */
  render(node: IRgxNode): void {
    hookNodes.push(node);
    node.setInput("rows", [
      { category: "Hook 1", value: 42, weight: 9, series: "Forecast" },
    ]);
  }
}

/** @description Layout fixture hosting the editable table field node. */
function HookLayout(props: Record<string, unknown>): React.ReactElement {
  const { children, ref } = props;
  return (
    <div data-layout="" ref={ref as React.Ref<HTMLDivElement>}>
      {children as React.ReactNode}
    </div>
  );
}

/** @description Decorated model driving the editable table through a render hook. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class EditableTableHookModel extends Model {
  /** @description Editable table field touched by the render hook. */
  @uielement("ngx-decaf-editable-table", { columns: CHART_COLUMNS })
  @uionrender(() => EditableTableHookHandler)
  @uilayoutprop(1)
  dataset!: Record<string, unknown>[];

  constructor(args: ModelArg<EditableTableHookModel> = {}) {
    super(args);
  }
}

/** @description Decorated model exposing `@uitablecol` derived columns. */
@uilistmodel("ngx-decaf-list-item")
@model()
class EditableTableMapperModel extends Model {
  /** @description First mapped column. */
  @uitablecol(UIKeys.FIRST)
  name!: string;

  /** @description Last mapped column. */
  @uitablecol(UIKeys.LAST)
  description!: string;

  constructor(args: ModelArg<EditableTableMapperModel> = {}) {
    super(args);
  }
}

/**
 * @description Transpiles and evaluates a for-angular theme module at the pinned reference
 * commit so the pure class-string constants can be compared without loading the reference tree.
 * @param {string} relativePath - Repository-relative path of the reference theme module.
 * @return {Record<string, unknown>} The module exports.
 */
function loadReference(relativePath: string): Record<string, unknown> {
  let source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
  if (relativePath.includes("editable-table")) {
    const tableReference = loadReference(
      "src/lib/components/table/theme.ts"
    )["tableTheme"];
    source = `const tableTheme = ${JSON.stringify(tableReference)};\n${source}`;
  }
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

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderEditable(
  props: DecafEditableTableProps = {},
  services: { translate?: RgxTranslateService; router?: RgxRouterService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const router = services.router ?? new RgxRouterService();
  const wrap = (next: DecafEditableTableProps) => (
    <RgxServicesProvider translateService={translate} routerService={router}>
      <DecafEditableTable {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafEditableTableProps) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate, router };
}

function bodyRows(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll("tbody tr")) as HTMLElement[];
}

function cellInputs(container: HTMLElement): HTMLInputElement[] {
  return Array.from(
    container.querySelectorAll("tbody td input")
  ) as HTMLInputElement[];
}

function removeButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    container.querySelectorAll('tbody td button[aria-label^="Remove row"]')
  ) as HTMLButtonElement[];
}

function addButton(container: HTMLElement): HTMLButtonElement | null {
  const buttons = Array.from(container.querySelectorAll("button"));
  return (
    (buttons.find((button) =>
      (button.textContent ?? "").includes("Add row")
    ) as HTMLButtonElement | undefined) ?? null
  );
}

/** @description Host rendering the hook model through the real render tree. */
function HookHost({ source }: { source: Model }): React.ReactElement | null {
  const result = useRenderTree({
    id: "editable-table-hook",
    source: { kind: "model", model: source },
    operation: OperationKeys.CREATE,
  });
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

describe("DecafEditableTable", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
    hookNodes.length = 0;
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", async () => {
    for (const file of [
      "src/lib/components/editable-table/DecafEditableTable.tsx",
      "src/lib/components/editable-table/theme.ts",
      "src/lib/components/editable-table/README.md",
      "src/lib/components/editable-table/DecafEditableTable.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/editable-table/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    for (const declaration of [
      "export interface IEditableTableColumn",
      "export interface IEditableTableCellEditEvent",
      "export interface IEditableTableRowEvent",
      "export interface IEditableTableTheme",
      "as const satisfies IEditableTableTheme",
    ]) {
      expect([declaration, themeSource.includes(declaration)]).toEqual([
        declaration,
        true,
      ]);
    }
    const reference = loadReference(
      "src/lib/components/editable-table/theme.ts"
    );
    expect(editableTableTheme).toEqual(reference["editableTableTheme"]);
    expect(Object.keys(editableTableTheme)).toHaveLength(18);

    const story = read(
      "src/lib/components/editable-table/DecafEditableTable.stories.tsx"
    );
    for (const name of [
      "Default",
      "Empty",
      "Readonly",
      "Disabled",
      "WithoutAddRemove",
      "WithSearchAndPagination",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }

    const componentSource = read(
      "src/lib/components/editable-table/DecafEditableTable.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-editable-table");

    RgxComponentRegistry.registerStrict(
      "ngx-decaf-editable-table",
      DecafEditableTable,
      { override: true, kind: "field" }
    );
    expect(RgxComponentRegistry.get("ngx-decaf-editable-table")).toBe(
      DecafEditableTable
    );

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafEditableTable columns={CHART_COLUMNS} rows={INITIAL_ROWS} />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() => expect(bodyRows(strict.container).length).toBe(2));
    expect(cellInputs(strict.container).length).toBe(8);
    expect(cellInputs(strict.container)[0].value).toBe("Week 1");
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider>
          <DecafEditableTable columns={CHART_COLUMNS} rows={INITIAL_ROWS} />
        </RgxServicesProvider>
      );
      expect(markup).toContain("dcf-table-container");
      expect(markup).toContain("Add row");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const view = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
    });
    await waitFor(() => expect(bodyRows(view.container).length).toBe(2));
    expectThemeOverrideRendered<typeof editableTableTheme>({
      theme: editableTableTheme,
      rerender: (theme) =>
        view.rerender({
          columns: CHART_COLUMNS,
          rows: INITIAL_ROWS,
          theme,
        }),
      container: view.container,
    });
    view.unmount();
  });

  it("renders inline editable cells with paired labels and gates add remove readonly and disabled", async () => {
    const view = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
      uid: "editable-one",
    });
    await waitFor(() => expect(bodyRows(view.container).length).toBe(2));

    const headers = Array.from(
      view.container.querySelectorAll("thead th")
    ) as HTMLElement[];
    expect(headers.length).toBe(5);
    expect(headers[0].textContent?.trim()).toBe("Name");
    expect(headers[1].textContent?.trim()).toBe("ID");
    expect(headers[2].textContent?.trim()).toBe("Name");
    expect(headers[3].textContent?.trim()).toBe("Description");
    expect(headers[4].textContent?.trim()).toBe("Remove");

    const inputs = cellInputs(view.container);
    expect(inputs.length).toBe(8);
    expect(inputs[0].type).toBe("text");
    expect(inputs[0].value).toBe("Week 1");
    expect(inputs[1].type).toBe("number");
    expect(inputs[1].value).toBe("18");
    expect(inputs[2].type).toBe("number");
    expect(inputs[2].value).toBe("4");
    expect(inputs[3].type).toBe("text");
    expect(inputs[3].value).toBe("Revenue");
    expect(inputs[0].id).toBe("editable-one-category-0");
    expect(inputs[4].id).toBe("editable-one-category-1");

    const labels = Array.from(
      view.container.querySelectorAll("tbody label")
    ) as HTMLLabelElement[];
    expect(labels.length).toBe(8);
    const inputIds = new Set(inputs.map((input) => input.id));
    expect(inputIds.size).toBe(8);
    for (const label of labels) {
      const target = label.getAttribute("for");
      expect(target).toBeTruthy();
      expect(inputIds.has(target!)).toBe(true);
    }
    expect(labels[0].textContent?.trim()).toBe("Name 1");
    expect(labels[4].textContent?.trim()).toBe("Name 2");

    const removes = removeButtons(view.container);
    expect(removes.length).toBe(2);
    expect(removes[0].getAttribute("aria-label")).toBe("Remove row 1");
    expect(removes[1].getAttribute("aria-label")).toBe("Remove row 2");
    expect(addButton(view.container)?.textContent?.trim()).toBe("Add row");
    view.unmount();

    const second = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
    });
    await waitFor(() => expect(cellInputs(second.container).length).toBe(8));
    const secondIds = cellInputs(second.container).map((input) => input.id);
    expect(secondIds.some((id) => inputIds.has(id))).toBe(false);
    second.unmount();

    const firstRowColumns = renderEditable({
      rows: [{ foo: "x", bar: "y" }],
    });
    await waitFor(() =>
      expect(
        firstRowColumns.container.querySelectorAll("thead th").length
      ).toBe(3)
    );
    expect(
      Array.from(firstRowColumns.container.querySelectorAll("thead th")).map(
        (header) => header.className
      )
    ).toEqual([
      "px-2 py-2 font-medium whitespace-nowrap dcf-th-foo",
      "px-2 py-2 font-medium whitespace-nowrap dcf-th-bar",
      "px-2 py-2",
    ]);
    expect(
      cellInputs(firstRowColumns.container).map((input) => input.value)
    ).toEqual(["x", "y"]);
    firstRowColumns.unmount();

    const readonlyRef = React.createRef<DecafEditableTableHandle>();
    const readonlyView = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
      readonly: true,
      ref: readonlyRef,
    });
    await waitFor(() =>
      expect(bodyRows(readonlyView.container).length).toBe(2)
    );
    expect(cellInputs(readonlyView.container).length).toBe(0);
    expect(removeButtons(readonlyView.container).length).toBe(0);
    expect(addButton(readonlyView.container)).toBeNull();
    readonlyRef.current?.handleAddRow();
    readonlyRef.current?.handleRemoveRow(0);
    readonlyRef.current?.handleCellInput(0, CHART_COLUMNS[0], {
      value: "Blocked",
    });
    expect(bodyRows(readonlyView.container).length).toBe(2);
    readonlyView.unmount();

    const disabledRef = React.createRef<DecafEditableTableHandle>();
    const disabledView = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
      disabled: true,
      ref: disabledRef,
    });
    await waitFor(() =>
      expect(cellInputs(disabledView.container).length).toBe(8)
    );
    expect(
      cellInputs(disabledView.container).every((input) => input.disabled)
    ).toBe(true);
    expect(
      removeButtons(disabledView.container).every((button) => button.disabled)
    ).toBe(true);
    expect(addButton(disabledView.container)?.disabled).toBe(true);
    disabledRef.current?.handleAddRow();
    disabledRef.current?.handleRemoveRow(0);
    disabledRef.current?.handleCellInput(0, CHART_COLUMNS[0], {
      value: "Blocked",
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(bodyRows(disabledView.container).length).toBe(2);
    expect(cellInputs(disabledView.container)[0].value).toBe("Week 1");
    disabledView.unmount();

    const gated = renderEditable({
      columns: [
        { key: "category", labelKey: "component.list.name.label" },
        {
          key: "value",
          labelKey: "component.table.id.label",
          type: "number",
          readonly: true,
        },
        {
          key: "weight",
          labelKey: "component.table.name.label",
          type: "number",
          disabled: true,
        },
        {
          key: "series",
          labelKey: "component.table.description.label",
        },
      ],
      rows: INITIAL_ROWS,
      allowAdd: false,
      allowRemove: false,
    });
    await waitFor(() => expect(bodyRows(gated.container).length).toBe(2));
    expect(gated.container.querySelectorAll("thead th").length).toBe(4);
    expect(removeButtons(gated.container).length).toBe(0);
    expect(addButton(gated.container)).toBeNull();
    expect(cellInputs(gated.container).length).toBe(6);
    expect(cellInputs(gated.container)[1].disabled).toBe(true);
    gated.unmount();
  });

  it("edits coerces adds and removes rows emits events runs render hooks and hydrates model rows", async () => {
    const edited: IEditableTableCellEditEvent[] = [];
    const added: IEditableTableRowEvent[] = [];
    const removed: IEditableTableRowEvent[] = [];
    const rowsChanges: Record<string, unknown>[][] = [];
    const ref = React.createRef<DecafEditableTableHandle>();
    const view = renderEditable({
      columns: CHART_COLUMNS,
      rows: [{ category: "Week 1", value: 18, weight: 4, series: "Revenue" }],
      onCellEdit: (event) => edited.push(event),
      onRowAdded: (event) => added.push(event),
      onRowRemoved: (event) => removed.push(event),
      onRowsChange: (rows) => rowsChanges.push(rows),
      ref,
    });
    await waitFor(() => expect(cellInputs(view.container).length).toBe(4));

    const inputs = cellInputs(view.container);
    fireEvent.input(inputs[0], { target: { value: "Sprint 1" } });
    await waitFor(() => expect(edited.length).toBe(1));
    expect(edited[0]).toEqual({
      rowIndex: 0,
      column: CHART_COLUMNS[0],
      rawValue: "Sprint 1",
      value: "Sprint 1",
      row: { category: "Sprint 1", value: 18, weight: 4, series: "Revenue" },
    });
    expect(rowsChanges[0]).toEqual([
      { category: "Sprint 1", value: 18, weight: 4, series: "Revenue" },
    ]);

    fireEvent.input(cellInputs(view.container)[1], {
      target: { value: "42.5" },
    });
    await waitFor(() => expect(edited.length).toBe(2));
    expect(edited[1].value).toBe(42.5);
    expect(edited[1].rawValue).toBe("42.5");
    expect(edited[1].row.value).toBe(42.5);

    fireEvent.input(cellInputs(view.container)[1], { target: { value: "" } });
    await waitFor(() => expect(edited.length).toBe(3));
    expect(edited[2].value).toBe(0);
    expect(edited[2].rawValue).toBe("");

    ref.current?.handleCellInput(0, CHART_COLUMNS[2], {
      value: "not-a-number",
    });
    await waitFor(() => expect(edited.length).toBe(4));
    expect(edited[3].value).toBe(0);
    expect(edited[3].rawValue).toBe("not-a-number");
    expect(edited[3].row.weight).toBe(0);

    fireEvent.click(addButton(view.container)!);
    await waitFor(() => expect(added.length).toBe(1));
    expect(added[0].rowIndex).toBe(1);
    expect(added[0].row).toEqual({
      category: "",
      value: 0,
      weight: 0,
      series: "",
    });
    expect(bodyRows(view.container).length).toBe(2);
    expect(added[0].rows).toHaveLength(2);

    ref.current?.handleRemoveRow(0);
    await waitFor(() => expect(removed.length).toBe(1));
    expect(removed[0].rowIndex).toBe(0);
    expect(removed[0].rows).toHaveLength(1);
    expect(bodyRows(view.container).length).toBe(1);

    ref.current?.handleRemoveRow(0);
    await waitFor(() => expect(bodyRows(view.container).length).toBe(0));
    expect(view.container.querySelector("thead")).toBeTruthy();
    expect(addButton(view.container)).toBeTruthy();
    ref.current?.handleRemoveRow(9);
    expect(bodyRows(view.container).length).toBe(0);
    view.unmount();

    const factoryRef = React.createRef<DecafEditableTableHandle>();
    const factoryView = renderEditable({
      columns: CHART_COLUMNS,
      rows: [{ category: "Week 1", value: 18, weight: 4, series: "Revenue" }],
      newRowFactory: (
        rows: Record<string, unknown>[]
      ): Record<string, unknown> => ({
        category: `Week ${rows.length + 1}`,
        value: 0,
        weight: 0,
        series: "Revenue",
      }),
      onRowAdded: (event) => added.push(event),
      ref: factoryRef,
    });
    await waitFor(() =>
      expect(cellInputs(factoryView.container).length).toBe(4)
    );
    fireEvent.click(addButton(factoryView.container)!);
    await waitFor(() => expect(bodyRows(factoryView.container).length).toBe(2));
    expect(added[added.length - 1].row).toEqual({
      category: "Week 2",
      value: 0,
      weight: 0,
      series: "Revenue",
    });
    expect(added[added.length - 1].rowIndex).toBe(1);
    factoryView.unmount();

    RgxRenderingEngine.registerComponent("ngx-decaf-layout", HookLayout);
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-editable-table",
      DecafEditableTable,
      { override: true, kind: "field" }
    );
    const hookView = render(
      <RgxServicesProvider>
        <HookHost source={new EditableTableHookModel()} />
      </RgxServicesProvider>
    );
    await waitFor(() => expect(hookNodes.length).toBe(1));
    await waitFor(() => expect(cellInputs(hookView.container).length).toBe(4));
    const hookInputs = cellInputs(hookView.container);
    expect(hookInputs.map((input) => input.value)).toEqual([
      "Hook 1",
      "42",
      "9",
      "Forecast",
    ]);
    const hookNode = hookNodes[0];
    const emitSpy = jest.spyOn(hookNode, "emit");
    fireEvent.input(hookInputs[0], { target: { value: "Hook edited" } });
    await waitFor(() =>
      expect(emitSpy).toHaveBeenCalledWith(
        "cellEditEvent",
        expect.objectContaining({
          rowIndex: 0,
          rawValue: "Hook edited",
          value: "Hook edited",
        })
      )
    );
    expect(cellInputs(hookView.container)[0].value).toBe("Hook edited");
    hookView.unmount();

    const hydrationRef = React.createRef<DecafEditableTableHandle>();
    const hydrationView = renderEditable({
      model: new EditableTableMapperModel(),
      customSource: true,
      data: [
        { name: "Alpha", description: "First" },
        { name: "Beta", description: "Second" },
      ],
      ref: hydrationRef,
    });
    await waitFor(() =>
      expect(cellInputs(hydrationView.container).length).toBe(4)
    );
    expect(
      Array.from(
        hydrationView.container.querySelectorAll("thead th")
      ).map((header) => header.className)
    ).toEqual([
      "px-2 py-2 font-medium whitespace-nowrap dcf-th-name",
      "px-2 py-2 font-medium whitespace-nowrap dcf-th-description",
      "px-2 py-2",
    ]);
    expect(
      cellInputs(hydrationView.container).map((input) => input.value)
    ).toEqual(["Alpha", "First", "Beta", "Second"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    hydrationRef.current?.handleRemoveRow(0);
    await waitFor(() =>
      expect(
        cellInputs(hydrationView.container).map((input) => input.value)
      ).toEqual(["Beta", "Second"])
    );
    hydrationView.unmount();
  });

  it("applies the cell input class on a wrapper host and leaves the table sheet scoped to DecafTable", async () => {
    const view = renderEditable({
      columns: CHART_COLUMNS,
      rows: INITIAL_ROWS,
    });
    await waitFor(() => expect(cellInputs(view.container).length).toBe(8));
    const input = cellInputs(view.container)[0];
    expect(input.className).not.toContain("w-32");
    const host = input.closest("div.block.w-32");
    expect(host).toBeTruthy();
    expect(host?.tagName).toBe("DIV");

    const css = read("src/lib/components/table/table.css")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .trim();
    const selectors = css
      .split("}")
      .map((rule) => rule.split("{")[0].trim())
      .filter(Boolean);
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      for (const part of selector.split(",")) {
        expect(part.trim().startsWith(".dcf-table-component")).toBe(true);
      }
    }
    view.unmount();
  });
});
