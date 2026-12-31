/**
 * @module tests/unit/components/table.spec
 * @description Proves the `DecafTable` contract: folder/theme parity/stories/registration and
 * theme override, sequenced columns, row mapping through parsers and child events, actions
 * gating, query-param restore, filter select semantics, cell and row actions, update refresh,
 * infinite scroll, keyboard reachability, sanitizer boundary, truncation and empty states.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { index, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { uilistmodel, uitablecol, UIKeys } from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import type { DecafRepository, KeyValue } from "../../../src/lib/engine/types";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafTable,
  type DecafTableHandle,
  type DecafTableProps,
} from "../../../src/lib/components/table/DecafTable";
import { tableTheme } from "../../../src/lib/components/table/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";
const originalCache = I18nLoader.cache;

/** @description Fixture model with a numeric primary key and an indexed name. */
@model()
class TableFixtureModel extends Model {
  @pk({ type: Number })
  id!: number;

  @index()
  @required()
  name!: string;

  constructor(args: ModelArg<TableFixtureModel> = {}) {
    super(args);
  }
}

/** @description Fixture model exposing `@uitablecol` sequenced columns with parsers. */
@uilistmodel("ngx-decaf-list-item")
@model()
class ListRowMapperTableFixture extends Model {
  @uitablecol(UIKeys.LAST)
  last!: string;

  @uitablecol(
    2,
    (_component: unknown, _property: string, value: unknown): string =>
      `middle:${value}`
  )
  middle!: string;

  @uitablecol(
    UIKeys.FIRST,
    (_component: unknown, _property: string, value: unknown): string =>
      `first:${value}`
  )
  first!: string;

  constructor(args: ModelArg<ListRowMapperTableFixture> = {}) {
    super(args);
  }
}

/** @description Mapper ordering `FIRST`, numeric, `LAST` and dropping unsequenced entries. */
const SEQUENCED_MAPPER: KeyValue = {
  last: { sequence: UIKeys.LAST },
  zeta: { sequence: 2 },
  unsequenced: "plain-value",
  name: {
    sequence: UIKeys.FIRST,
    valueParserFn: (): string => "parsed-name",
  },
  id: { sequence: 1 },
};

/** @description Simple two-column mapper used by filtering and paging scenarios. */
const SIMPLE_MAPPER: KeyValue = {
  name: { sequence: 1 },
  id: { sequence: 2 },
};

/** @description Mapper for sanitizer and truncation scenarios. */
const NOTE_MAPPER: KeyValue = {
  name: { sequence: 1 },
  note: { sequence: 2 },
};

/**
 * @description Transpiles and evaluates a for-angular theme module at the pinned reference
 * commit so the pure class-string constants can be compared without loading the reference tree.
 * @param {string} relativePath - Repository-relative path of the reference theme module.
 * @return {Record<string, unknown>} The module exports.
 */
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

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderTable(
  props: DecafTableProps = {},
  services: { translate?: RgxTranslateService; router?: RgxRouterService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const router = services.router ?? new RgxRouterService();
  const wrap = (next: DecafTableProps) => (
    <RgxServicesProvider translateService={translate} routerService={router}>
      <DecafTable {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafTableProps) => result.rerender(wrap(next));
  return { ...result, rerender, translate, router };
}

function headers(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll("thead th")) as HTMLElement[];
}

function dataCells(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll("tbody td:not(.dcf-col-actions)")
  ) as HTMLElement[];
}

describe("DecafTable", () => {
  let repository: DecafRepository<TableFixtureModel>;

  beforeAll(() => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "table-spec",
    });
    repository = getModelAndRepository("TableFixtureModel")!
      .repository as DecafRepository<TableFixtureModel>;
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
    window.history.replaceState({}, "", "/");
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", async () => {
    for (const file of [
      "src/lib/components/table/DecafTable.tsx",
      "src/lib/components/table/theme.ts",
      "src/lib/components/table/README.md",
      "src/lib/components/table/DecafTable.stories.tsx",
      "src/lib/components/table/useTable.ts",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/table/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface ITableTheme");
    expect(themeSource).toContain("as const satisfies ITableTheme");
    const reference = loadReference("src/lib/components/table/theme.ts");
    expect(tableTheme).toEqual(reference["tableTheme"]);
    expect(Object.keys(tableTheme)).toHaveLength(8);

    const story = read("src/lib/components/table/DecafTable.stories.tsx");
    for (const name of [
      "Default",
      "Empty",
      "ReadOnly",
      "ReadOnlyActions",
      "TruncatedContent",
      "WithFilter",
      "Infinite",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }
    const componentSource = read("src/lib/components/table/DecafTable.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-table");
    expect(componentSource).toContain("sanitizeHtmlContent");
    expect(componentSource).toContain("DecafTooltip");
    expect(componentSource).not.toContain("RgxTooltip");

    RgxComponentRegistry.registerStrict("ngx-decaf-table", DecafTable, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-table")).toBe(DecafTable);

    const data = [{ id: 1, name: "Strict item" }];
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafTable
            data={data}
            customSource
            mapper={SIMPLE_MAPPER}
            pk="id"
            allowOperations={false}
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() =>
      expect(strict.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(strict.container.textContent).toContain("Strict item");
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider>
          <DecafTable
            data={data}
            customSource
            mapper={SIMPLE_MAPPER}
            pk="id"
            allowOperations={false}
          />
        </RgxServicesProvider>
      );
      expect(markup).toContain("dcf-table-container");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const emptyView = renderTable({
      data: [],
      customSource: true,
      mapper: SIMPLE_MAPPER,
      pk: "id",
      operations: [OperationKeys.READ],
      showSearchbar: true,
      filterModel: (): Promise<{ value: string; text: string }[]> =>
        Promise.resolve([{ value: "a", text: "A" }]),
    });
    expectThemeOverrideRendered<typeof tableTheme>({
      theme: tableTheme,
      rerender: (theme) =>
        emptyView.rerender({
          data: [],
          customSource: true,
          mapper: SIMPLE_MAPPER,
          pk: "id",
          operations: [OperationKeys.READ],
          showSearchbar: true,
          filterModel: (): Promise<{ value: string; text: string }[]> =>
            Promise.resolve([{ value: "a", text: "A" }]),
          theme,
        }),
      container: emptyView.container,
    });
    emptyView.unmount();

    const rowsView = renderTable({
      data: [{ id: 1, name: "Row" }],
      customSource: true,
      mapper: SIMPLE_MAPPER,
      pk: "id",
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
    });
    await waitFor(() =>
      expect(rowsView.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expectThemeOverrideRendered<typeof tableTheme>({
      theme: tableTheme,
      rerender: (theme) =>
        rowsView.rerender({
          data: [{ id: 1, name: "Row" }],
          customSource: true,
          mapper: SIMPLE_MAPPER,
          pk: "id",
          operations: [
            OperationKeys.READ,
            OperationKeys.UPDATE,
            OperationKeys.DELETE,
          ],
          theme,
        }),
      container: rowsView.container,
    });
    rowsView.unmount();
  });

  it("resolves the caption from tableCaption before the locale title", async () => {
    const baseProps: DecafTableProps = {
      customSource: true,
      data: [{ id: 1, name: "Caption row" }],
      mapper: SIMPLE_MAPPER,
      pk: "id",
      allowOperations: false,
    };
    const defaultView = renderTable(baseProps);
    await waitFor(() =>
      expect(defaultView.container.querySelector("tbody tr")).toBeTruthy()
    );
    expect(
      defaultView.container.querySelector("caption")?.textContent
    ).toBe("Data table");
    defaultView.unmount();

    const customView = renderTable({
      ...baseProps,
      tableCaption: "component.table.filter.label",
    });
    await waitFor(() =>
      expect(customView.container.querySelector("tbody tr")).toBeTruthy()
    );
    expect(
      customView.container.querySelector("caption")?.textContent
    ).toBe("Filter");
    customView.unmount();
  });

  it("derives sequenced columns maps rows through parsers and child events and gates actions", async () => {
    const record = { id: 7, name: "item-7", zeta: "z", last: "l" };
    const clickCalls: unknown[][] = [];
    const clickHandler = (...args: unknown[]): void => {
      clickCalls.push(args);
    };
    const view = renderTable({
      data: [record],
      customSource: true,
      pk: "id",
      mapper: SEQUENCED_MAPPER,
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      children: [
        {
          props: {
            name: "name",
            events: {
              render: (): UIFunctionLike => (): string => "rendered-name",
              handleClick: (): UIFunctionLike => clickHandler,
            },
          },
        },
      ],
    });
    await waitFor(() =>
      expect(view.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(headers(view.container).map((header) => header.className)).toEqual([
      "dcf-th-name",
      "dcf-th-id",
      "dcf-th-zeta",
      "dcf-th-last",
      "dcf-th-actions",
    ]);
    expect(headers(view.container)[0].textContent?.trim()).toBe("Name");
    const cells = dataCells(view.container);
    expect(cells.length).toBe(4);
    expect(cells[0].textContent).toContain("rendered-name");
    expect(cells[1].textContent).toContain("7");
    expect(cells[0].getAttribute("tabindex")).toBe("0");
    expect(cells[0].getAttribute("role")).toBe("button");
    fireEvent.click(cells[0]);
    await waitFor(() => expect(clickCalls.length).toBe(1));
    expect(clickCalls[0][2]).toBe("name");
    expect(clickCalls[0][3]).toBe("7");
    expect(clickCalls[0][4]).toEqual(record);
    view.unmount();

    const parsed = renderTable({
      data: [record],
      customSource: true,
      pk: "id",
      mapper: SEQUENCED_MAPPER,
      operations: [OperationKeys.READ],
      allowOperations: false,
    });
    await waitFor(() =>
      expect(parsed.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(parsed.container.querySelector(".dcf-th-actions")).toBeNull();
    expect(parsed.container.querySelector(".dcf-col-actions")).toBeNull();
    expect(dataCells(parsed.container)[0].textContent).toContain("parsed-name");
    parsed.unmount();

    const denied = renderTable({
      data: [record],
      customSource: true,
      pk: "id",
      mapper: SEQUENCED_MAPPER,
      operations: [OperationKeys.CREATE],
    });
    await waitFor(() =>
      expect(denied.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(denied.container.querySelector(".dcf-th-actions")).toBeNull();
    denied.unmount();

    const hiddenRender = jest.fn(() => "should-not-replace");
    const hiddenClick = jest.fn();
    const hidden = renderTable({
      data: [record],
      customSource: true,
      pk: "id",
      mapper: SEQUENCED_MAPPER,
      operations: [OperationKeys.READ],
      children: [
        {
          props: {
            name: "name",
            visibility: { hidden: true },
            events: {
              render: (): UIFunctionLike => (...args) => hiddenRender(...args),
              handleClick: (): UIFunctionLike => (...args) => hiddenClick(...args),
            },
          },
        },
      ],
    });
    await waitFor(() =>
      expect(hidden.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(hiddenRender).not.toHaveBeenCalled();
    expect(hidden.container.querySelector('td[role="button"]')).toBeNull();
    expect(dataCells(hidden.container)[0].textContent).toContain("parsed-name");
    hidden.unmount();

    const includeHiddenClick = jest.fn();
    const includeHidden = renderTable({
      data: [record],
      customSource: true,
      pk: "id",
      mapper: SEQUENCED_MAPPER,
      operations: [OperationKeys.READ],
      children: [
        {
          props: {
            name: "name",
            visibility: { hidden: true },
            includeHidden: true,
            events: {
              render: (): UIFunctionLike => (...args) => hiddenRender(...args),
              handleClick: (): UIFunctionLike => (...args) =>
                includeHiddenClick(...args),
            },
          },
        },
      ],
    });
    await waitFor(() =>
      expect(includeHidden.container.querySelectorAll("tbody tr").length).toBe(
        1
      )
    );
    expect(hiddenRender).not.toHaveBeenCalled();
    const interactive = includeHidden.container.querySelector(
      'td[role="button"]'
    ) as HTMLElement;
    expect(interactive).toBeTruthy();
    fireEvent.click(interactive);
    await waitFor(() => expect(includeHiddenClick).toHaveBeenCalledTimes(1));
    includeHidden.unmount();

    const derived = renderTable({
      model: new ListRowMapperTableFixture(),
      customSource: true,
      data: [{ first: "A", middle: "B", last: "C", id: 9 }],
      allowOperations: false,
    });
    await waitFor(() =>
      expect(derived.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(headers(derived.container).map((header) => header.className)).toEqual([
      "dcf-th-first",
      "dcf-th-middle",
      "dcf-th-last",
    ]);
    const derivedCells = dataCells(derived.container);
    expect(derivedCells[0].textContent).toContain("first:A");
    expect(derivedCells[1].textContent).toContain("middle:B");
    expect(derivedCells[2].textContent).toContain("C");
    derived.unmount();
  });

  it("initializes query param searches resolves filter models and applies or clears the filter", async () => {
    window.history.replaceState({}, "", "/?filter=name&value=item-2");
    const restored = renderTable({
      data: [
        { id: 1, name: "item-1" },
        { id: 2, name: "item-2" },
      ],
      customSource: true,
      pk: "id",
      mapper: SIMPLE_MAPPER,
      allowOperations: false,
    });
    await waitFor(() =>
      expect(restored.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(restored.container.textContent).toContain("item-2");
    expect(restored.container.textContent).not.toContain("item-1");
    restored.unmount();
    window.history.replaceState({}, "", "/");

    const source = jest.fn().mockResolvedValue([
      { value: "admin", text: "Admin" },
      { value: "user", text: "User" },
    ]);
    const filtered = renderTable({
      data: [
        { id: 1, name: "admin" },
        { id: 2, name: "user" },
      ],
      customSource: true,
      pk: "id",
      mapper: SIMPLE_MAPPER,
      filterBy: "name",
      filterModel: source,
      allowOperations: false,
    });
    await waitFor(() => expect(source).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(filtered.container.querySelectorAll("tbody tr").length).toBe(2)
    );
    const trigger = filtered.container.querySelector(
      '[role="combobox"]'
    ) as HTMLElement;
    expect(trigger).toBeTruthy();
    expect(trigger.textContent).toContain("All");
    fireEvent.click(trigger);
    const options = Array.from(
      filtered.container.querySelectorAll('[role="option"]')
    ) as HTMLElement[];
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      "All",
      "Admin",
      "User",
    ]);
    const adminOption = options.find(
      (option) => option.textContent?.trim() === "Admin"
    ) as HTMLElement;
    fireEvent.click(adminOption);
    await waitFor(() =>
      expect(filtered.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(filtered.container.textContent).toContain("admin");
    const clearButton = filtered.container.querySelector(
      'button[aria-label="Clear filter"]'
    ) as HTMLButtonElement;
    expect(clearButton).toBeTruthy();

    fireEvent.click(trigger);
    const resetOption = Array.from(
      filtered.container.querySelectorAll('[role="option"]')
    ).find(
      (option) => option.textContent?.trim() === "All"
    ) as HTMLElement;
    fireEvent.click(resetOption);
    await waitFor(() =>
      expect(filtered.container.querySelectorAll("tbody tr").length).toBe(2)
    );
    expect(
      filtered.container.querySelector('button[aria-label="Clear filter"]')
    ).toBeNull();

    fireEvent.click(trigger);
    const adminAgain = Array.from(
      filtered.container.querySelectorAll('[role="option"]')
    ).find(
      (option) => option.textContent?.trim() === "Admin"
    ) as HTMLElement;
    fireEvent.click(adminAgain);
    await waitFor(() =>
      expect(filtered.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    fireEvent.click(
      filtered.container.querySelector(
        'button[aria-label="Clear filter"]'
      ) as HTMLButtonElement
    );
    await waitFor(() =>
      expect(filtered.container.querySelectorAll("tbody tr").length).toBe(2)
    );
    expect(
      filtered.container.querySelector('button[aria-label="Clear filter"]')
    ).toBeNull();
    filtered.unmount();
  });

  it("handles cell and row actions refreshes on update and completes infinite scroll", async () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const rowActions = renderTable(
      {
        data: [{ id: 7, name: "item-7" }],
        customSource: true,
        pk: "id",
        mapper: SIMPLE_MAPPER,
        operations: [
          OperationKeys.READ,
          OperationKeys.UPDATE,
          OperationKeys.DELETE,
        ],
        route: "records",
      },
      { router }
    );
    await waitFor(() =>
      expect(rowActions.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(
      rowActions.container.querySelector('button[aria-label="Read"]')
    ).toBeNull();
    fireEvent.click(
      rowActions.container.querySelector(
        'button[aria-label="Update"]'
      ) as HTMLButtonElement
    );
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/records/update/7")
    );
    fireEvent.click(
      rowActions.container.querySelector(
        'button[aria-label="Delete"]'
      ) as HTMLButtonElement
    );
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/records/delete/7")
    );
    rowActions.unmount();
    navigate.mockRestore();

    const readOnly = renderTable({
      data: [{ id: 7, name: "item-7" }],
      customSource: true,
      pk: "id",
      mapper: SIMPLE_MAPPER,
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(readOnly.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(
      readOnly.container.querySelector('button[aria-label="Read"]')
    ).toBeTruthy();
    expect(
      readOnly.container.querySelector('button[aria-label="Update"]')
    ).toBeNull();
    readOnly.unmount();

    await repository.create(
      new TableFixtureModel({ id: 501, name: "initial-record" })
    );
    const handleRef = React.createRef<DecafTableHandle>();
    const refreshing = renderTable({
      model: new TableFixtureModel(),
      mapper: SIMPLE_MAPPER,
      pk: "id",
      operations: [OperationKeys.READ],
      ref: handleRef,
    });
    await waitFor(() =>
      expect(refreshing.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    expect(refreshing.container.textContent).toContain("initial-record");
    await repository.create(
      new TableFixtureModel({ id: 502, name: "second-record" })
    );
    await handleRef.current?.handleUpdate();
    await waitFor(() =>
      expect(refreshing.container.querySelectorAll("tbody tr").length).toBe(2)
    );
    refreshing.unmount();

    const pagedData = [
      { id: 1, name: "one" },
      { id: 2, name: "two" },
      { id: 3, name: "three" },
      { id: 4, name: "four" },
      { id: 5, name: "five" },
    ];
    const infinite = renderTable({
      data: pagedData,
      customSource: true,
      pk: "id",
      mapper: SIMPLE_MAPPER,
      allowOperations: false,
      type: "infinite",
      limit: 2,
    });
    await waitFor(() =>
      expect(infinite.container.querySelectorAll("tbody tr").length).toBe(2)
    );
    const scroll = infinite.container.querySelector(
      "ion-infinite-scroll"
    ) as HTMLElement & { complete?: () => void };
    expect(scroll).toBeTruthy();
    const complete = jest.fn();
    scroll.complete = complete;
    fireEvent(scroll, new CustomEvent("ionInfinite"));
    await waitFor(() =>
      expect(infinite.container.querySelectorAll("tbody tr").length).toBe(4)
    );
    expect(complete).toHaveBeenCalledTimes(1);
    infinite.unmount();
  });

  it("keeps cells keyboard reachable names action cells and passes cell markup through the sanitizer", async () => {
    (window as unknown as { __tablePwned?: boolean }).__tablePwned = false;
    const hostile =
      '<b>Safe</b><img src=x onerror="window.__tablePwned=true">';
    const handler = jest.fn();
    const view = renderTable({
      data: [{ id: 7, name: hostile, note: "<b>Bold</b>" }],
      customSource: true,
      pk: "id",
      mapper: NOTE_MAPPER,
      allowOperations: false,
      children: [
        {
          props: {
            name: "name",
            events: {
              handleClick: (): UIFunctionLike =>
                (...args: unknown[]) =>
                  handler(...args),
            },
          },
        },
      ],
    });
    await waitFor(() =>
      expect(view.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    const cells = dataCells(view.container);
    const nameCell = cells[0];
    const noteCell = cells[1];
    expect(nameCell.querySelector("b")?.textContent).toBe("Safe");
    expect(nameCell.querySelector("script")).toBeNull();
    expect(nameCell.querySelector("[onerror]")).toBeNull();
    expect(nameCell.innerHTML).not.toContain("onerror");
    expect(
      (window as unknown as { __tablePwned?: boolean }).__tablePwned
    ).toBeFalsy();
    expect(noteCell.innerHTML).toContain("<b>Bold</b>");
    expect(noteCell.querySelector("b")?.textContent).toBe("Bold");

    expect(nameCell.getAttribute("role")).toBe("button");
    expect(nameCell.getAttribute("tabindex")).toBe("0");
    const ariaLabel = nameCell.getAttribute("aria-label") ?? "";
    expect(ariaLabel.length).toBeGreaterThan(0);
    expect(ariaLabel).not.toContain("<");
    expect(noteCell.getAttribute("role")).toBeNull();
    expect(noteCell.getAttribute("tabindex")).toBeNull();

    fireEvent.click(nameCell);
    await waitFor(() => expect(handler).toHaveBeenCalledTimes(1));
    fireEvent.keyDown(nameCell, { key: "Enter" });
    await waitFor(() => expect(handler).toHaveBeenCalledTimes(2));
    fireEvent.keyDown(nameCell, { key: " " });
    await waitFor(() => expect(handler).toHaveBeenCalledTimes(3));
    view.unmount();

    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const selectionSpy = jest
      .spyOn(window, "getSelection")
      .mockReturnValue({ toString: () => "selected" } as unknown as Selection);
    const selectable = renderTable(
      {
        data: [{ id: 8, name: "plain", note: "n" }],
        customSource: true,
        pk: "id",
        mapper: NOTE_MAPPER,
        operations: [OperationKeys.READ],
        route: "records",
      },
      { router }
    );
    await waitFor(() =>
      expect(selectable.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    fireEvent.click(dataCells(selectable.container)[0]);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(navigate).not.toHaveBeenCalled();
    selectionSpy.mockRestore();
    fireEvent.click(dataCells(selectable.container)[0]);
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/records/read/8")
    );
    selectable.unmount();
    navigate.mockRestore();

    const truncated = renderTable({
      data: [
        { id: 1, name: "longvalue", note: "ab" },
      ],
      customSource: true,
      pk: "id",
      mapper: NOTE_MAPPER,
      allowOperations: false,
      maxContentLength: 3,
    });
    await waitFor(() =>
      expect(truncated.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    const truncatedCells = dataCells(truncated.container);
    const shortCell = truncatedCells[1];
    const longCell = truncatedCells[0];
    expect(shortCell.classList.contains("dcf-tooltip-parent")).toBe(false);
    expect(shortCell.getAttribute("role")).toBeNull();
    expect(shortCell.getAttribute("aria-label")).toBeNull();
    expect(shortCell.getAttribute("aria-describedby")).toBeNull();
    expect(shortCell.querySelector(".dcf-tooltip")).toBeNull();
    expect(longCell.classList.contains("dcf-tooltip-parent")).toBe(true);
    expect(longCell.querySelector(".dcf-tooltip")).toBeNull();
    expect(longCell.getAttribute("role")).toBeNull();
    expect(longCell.getAttribute("aria-label")).toBeNull();
    expect(longCell.getAttribute("aria-describedby")).toBeNull();
    longCell.dispatchEvent(new MouseEvent("mouseenter"));
    await waitFor(() =>
      expect(
        longCell.querySelector(".dcf-tooltip")?.getAttribute("aria-hidden")
      ).toBe("true")
    );
    expect(
      longCell.querySelector(".dcf-tooltip")?.textContent
    ).toContain("longvalue");
    expect(longCell.getAttribute("aria-describedby")).toBeNull();
    longCell.dispatchEvent(new MouseEvent("mouseleave"));
    await waitFor(() =>
      expect(longCell.querySelector(".dcf-tooltip")).toBeNull()
    );
    truncated.unmount();

    const truncatedAction = renderTable({
      data: [{ id: 1, name: "longvalue", note: "ab" }],
      customSource: true,
      pk: "id",
      mapper: NOTE_MAPPER,
      allowOperations: false,
      maxContentLength: 3,
      children: [
        {
          props: {
            name: "name",
            events: {
              handleClick: ():
                | UIFunctionLike
                | (() => void) =>
                (): void => undefined,
            },
          },
        },
      ],
    });
    await waitFor(() =>
      expect(
        truncatedAction.container.querySelectorAll("tbody tr").length
      ).toBe(1)
    );
    const actionCell = truncatedAction.container.querySelector(
      'td[role="button"]'
    ) as HTMLElement;
    expect(actionCell).toBeTruthy();
    expect(actionCell.getAttribute("aria-label")).toBeTruthy();
    actionCell.dispatchEvent(new MouseEvent("mouseenter"));
    await waitFor(() =>
      expect(
        actionCell.querySelector(".dcf-tooltip")?.getAttribute("aria-hidden")
      ).toBe("true")
    );
    truncatedAction.unmount();

    const emptyRef = React.createRef<DecafTableHandle>();
    const emptyView = renderTable({
      data: [],
      customSource: true,
      pk: "id",
      mapper: NOTE_MAPPER,
      allowOperations: false,
      ref: emptyRef,
    });
    await waitFor(() =>
      expect(
        emptyView.container.querySelector('[role="status"]')?.getAttribute("aria-busy")
      ).toBe("false")
    );
    expect(emptyView.container.textContent).toContain("No data");
    const hostileTerm = '<img src=x onerror=alert(1)>';
    await emptyRef.current?.handleSearch(hostileTerm);
    await waitFor(() =>
      expect(emptyView.container.textContent).toContain(
        "No results for"
      )
    );
    expect(emptyView.container.textContent).toContain(hostileTerm);
    expect(emptyView.container.querySelector("tbody table")).toBeNull();
    expect(emptyView.container.querySelector("img")).toBeNull();
    expect(emptyView.container.querySelector("[onerror]")).toBeNull();
    emptyView.unmount();
  });

  it("marks the table root so the ported sheet stays scoped to DecafTable", async () => {
    const view = renderTable({
      data: [{ id: 1, name: "Strict item" }],
      customSource: true,
      mapper: SIMPLE_MAPPER,
      pk: "id",
      allowOperations: false,
    });
    await waitFor(() =>
      expect(view.container.querySelectorAll("tbody tr").length).toBe(1)
    );
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.classList.contains("dcf-table-component")).toBe(true);
    expect(
      read("src/lib/components/table/table.css").includes(
        ".dcf-table-component .dcf-table td"
      )
    ).toBe(true);
    view.unmount();
  });
});
