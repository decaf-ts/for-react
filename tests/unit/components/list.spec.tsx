/**
 * @module tests/unit/components/list.spec
 * @description Proves the `DecafList` contract: folder, type-only parity theme, stories, door 7
 * props, registration readiness and theme override; first fetch, skeletons, empty and
 * search-empty states with escaped search text and create gating; paginated and infinite
 * controls, refresher reset, searchbar wiring, observation reactions, renderer-backed items and
 * projected content; metadata derivation with explicit precedence, bookmark pagination latching
 * and out-of-bounds guards.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { index, pk, Repository } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uilistprop, uimodel } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { DefaultListEmptyOptions } from "../../../src/lib/engine/constants";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository, KeyValue } from "../../../src/lib/engine/types";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafList,
  type DecafListProps,
} from "../../../src/lib/components/list/DecafList";
import {
  ListComponentClass,
  listTheme,
  type IListTheme,
} from "../../../src/lib/components/list/theme";
import { DecafListItem } from "../../../src/lib/components/list-item/DecafListItem";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";
const originalCache = I18nLoader.cache;

/** @description List fixture model: numeric pk, indexed searchable name. */
@model()
class ListSpecModel extends Model {
  @pk({ type: Number })
  id!: number;

  @index()
  @required()
  name!: string;

  constructor(args: ModelArg<ListSpecModel> = {}) {
    super(args);
  }
}

/** @description Form-capable fixture model keeping caller operations. */
@uimodel("ngx-decaf-crud-form")
@model()
class ListFormSpecModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ListFormSpecModel> = {}) {
    super(args);
  }
}

/** @description List-only fixture model narrowing effective operations to READ. */
@uilistmodel("ngx-decaf-list-item")
@model()
class ListOnlySpecModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ListOnlySpecModel> = {}) {
    super(args);
  }
}

/** @description Decorated fixture model deriving a list tag and mapper from decorations. */
@uilistmodel("spec-derived-item")
@model()
class DecoratedListSpecModel extends Model {
  @pk({ type: Number })
  @uilistprop("uid")
  id!: number;

  @required()
  @uilistprop("title")
  name!: string;

  @uilistprop("description")
  label!: string;

  constructor(args: ModelArg<DecoratedListSpecModel> = {}) {
    super(args);
  }
}

/** @description Second decorated fixture model proving tag re-derivation on model switch. */
@uilistmodel("spec-alt-item")
@model()
class AltDecoratedSpecModel extends Model {
  @pk({ type: Number })
  @uilistprop("uid")
  id!: number;

  @required()
  @uilistprop("title")
  name!: string;

  constructor(args: ModelArg<AltDecoratedSpecModel> = {}) {
    super(args);
  }
}

/** @description Props captured by the {@link CaptureItem} fixture on every render. */
const captured: KeyValue[] = [];

/**
 * @description Fixture item component reporting the props delivered through `DecafRenderer`.
 * @param {KeyValue} props - Engine props plus the item props bag.
 * @return {React.ReactElement} A probe element exposing the received props.
 */
function CaptureItem(props: KeyValue): React.ReactElement {
  captured.push(props);
  const item = (props["item"] ?? {}) as KeyValue;
  const modelValue = (props["model"] ?? {}) as KeyValue;
  const mapperValue = props["mapper"];
  let rawTitle = item["title"];
  if (
    rawTitle === undefined &&
    mapperValue &&
    typeof mapperValue === "object" &&
    typeof (mapperValue as KeyValue)["title"] === "string"
  ) {
    const mapped = (mapperValue as KeyValue)["title"] as string;
    rawTitle = item[mapped] ?? modelValue[mapped];
  }
  const title = `${rawTitle ?? ""}`;
  return (
    <div
      data-testid="capture-item"
      data-node-tag={props["node"]?.tag ?? ""}
      data-title={title}
      data-route={props["route"] ?? ""}
      data-locale={props["locale"] ?? ""}
      data-lines={props["lines"] ?? ""}
      data-pk={props["pk"] ?? ""}
      data-operations={(props["operations"] ?? []).join(",")}
      data-modal={String(props["isModalChild"])}
      data-emit={String(props["emitEvent"])}
      data-mapper={JSON.stringify(props["mapper"] ?? null)}
    >
      {title}
    </div>
  );
}

/** @description Paginator mock recording requested pages and exposing optional total/bookmark. */
class MockPaginator {
  total: number | undefined;
  _bookmark: string | undefined;
  calls: number[] = [];

  constructor(
    private pages: KeyValue[][],
    total: number | undefined,
    private bookmarks: (string | undefined)[] = []
  ) {
    this.total = total;
  }

  async page(n: number): Promise<KeyValue[]> {
    this.calls.push(n);
    this._bookmark = this.bookmarks[n - 1];
    return this.pages[n - 1] ?? [];
  }
}

/**
 * @description Routes `ListSpecModel`'s repository paginator reads to the supplied mock.
 * @param {unknown} paginator - The paginator the repository `select().paginate()` resolves.
 */
function mockSelect(paginator: unknown): void {
  jest
    .spyOn(
      Repository.prototype as unknown as {
        select: (...args: unknown[]) => unknown;
      },
      "select"
    )
    .mockReturnValue({
      orderBy: () => ({ paginate: () => Promise.resolve(paginator) }),
    } as never);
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

function renderList(
  props: DecafListProps = {},
  services: {
    translate?: RgxTranslateService;
    router?: RgxRouterService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const router = services.router ?? new RgxRouterService();
  const current: DecafListProps = { ...props };
  const wrap = (next: DecafListProps) => (
    <RgxServicesProvider translateService={translate} routerService={router}>
      <DecafList {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: Partial<DecafListProps> = {}) => {
    Object.assign(current, next);
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate, router };
}

describe("DecafList", () => {
  let seeded = false;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "decaf-list-spec",
    });
    const repository = getModelAndRepository("ListSpecModel")!
      .repository as DecafRepository<ListSpecModel>;
    if (!seeded) {
      for (let i = 1; i <= 15; i++) {
        await repository.create(new ListSpecModel({ id: i, name: `item-${i}` }));
      }
      seeded = true;
    }
    RgxComponentRegistry.registerStrict(
      "ngx-decaf-list-item",
      DecafListItem,
      { override: true, kind: "display" }
    );
    for (const tag of ["spec-derived-item", "spec-alt-item", "spec-explicit-item"]) {
      RgxComponentRegistry.registerStrict(tag, CaptureItem, {
        override: true,
        kind: "display",
      });
    }
  });

  beforeEach(() => {
    captured.length = 0;
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", async () => {
    for (const file of [
      "src/lib/components/list/DecafList.tsx",
      "src/lib/components/list/theme.ts",
      "src/lib/components/list/README.md",
      "src/lib/components/list/DecafList.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/list/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface IListTheme");
    expect(themeSource).toContain("export const ListComponentClass");
    expect(themeSource).toMatch(/as const satisfies IListTheme/);
    expect(ListComponentClass).toBe("dcf-list-component");
    expect(listTheme.base).toBe("dcf-list-component");
    expect(listTheme).toEqual(
      loadReference("src/lib/components/list/theme.ts")["listTheme"]
    );

    const story = read("src/lib/components/list/DecafList.stories.tsx");
    for (const name of [
      "Default",
      "WithActions",
      "Infinite",
      "Paginated",
      "WithoutSearchbar",
      "WithoutRefresher",
      "InsetStyle",
      "PaginationWithoutTruncate",
      "Empty",
      "ListOnlyModelRead",
      "ProjectedContent",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }

    const componentSource = read("src/lib/components/list/DecafList.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-list");

    RgxComponentRegistry.registerStrict("ngx-decaf-list", DecafList, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-list")).toBe(DecafList);
    expect(RgxComponentRegistry.entry("ngx-decaf-list").kind).toBe("display");

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafList
            modelName="ListSpecModel"
            limit={10}
            mapper={{ uid: "id", title: "name" }}
            operations={[OperationKeys.READ]}
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() =>
      expect(
        strict.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    expect(
      strict.container.querySelectorAll(".dcf-list-component").length
    ).toBe(1);
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider>
          <DecafList customSource data={[{ id: 1, name: "Server row" }]} />
        </RgxServicesProvider>
      );
      expect(markup).toContain("dcf-list-component");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const hostUid = renderList({
      customSource: true,
      data: [{ id: 1, name: "Host uid row" }],
      uid: "list-host-uid",
    });
    await waitFor(() =>
      expect(hostUid.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    const root = hostUid.container.querySelector(
      ".dcf-list-component"
    ) as HTMLElement;
    expect(root.id).toBe("list-host-uid");
    expect(hostUid.container.querySelectorAll('[id="list-host-uid"]')).toHaveLength(1);
    expect(hostUid.container.querySelector("ion-list")?.id).toBeFalsy();
    hostUid.unmount();

    const themed = renderList({
      customSource: true,
      data: [{ id: 1, name: "Themed row" }],
    });
    await waitFor(() =>
      expect(themed.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    expectThemeOverrideRendered<IListTheme>({
      theme: listTheme,
      rerender: (theme) => themed.rerender({ theme }),
      container: themed.container,
    });
    themed.unmount();
  });

  it("fetches renders skeletons empty and search empty states with escaped search text", async () => {
    const fetched = renderList({
      modelName: "ListSpecModel",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(
        fetched.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    expect(fetched.container.querySelector(".dcf-list-rows")).toBeTruthy();
    const pager = fetched.container.querySelector(".dcf-list-pager");
    expect(pager).toBeTruthy();
    expect(pager?.textContent).toContain("01");
    expect(pager?.textContent).toContain("02");
    expect(
      fetched.container.querySelector(".dcf-list-component")?.classList.contains(
        "dcf-list-component"
      )
    ).toBe(true);
    fetched.unmount();

    let resolvePage!: (rows: KeyValue[]) => void;
    const pending = new Promise<KeyValue[]>((resolve) => {
      resolvePage = resolve;
    });
    mockSelect({ total: 1, page: () => pending });
    const loading = renderList({
      modelName: "ListSpecModel",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(
        loading.container.querySelectorAll(".animate-pulse").length
      ).toBeGreaterThan(0)
    );
    const status = loading.container.querySelector(
      '[role="status"][aria-live="polite"][aria-busy="true"]'
    ) as HTMLElement;
    expect(status).toBeTruthy();
    expect(status.querySelector(".sr-only")?.textContent?.trim()).toBeTruthy();
    expect(status.querySelectorAll(':scope > [aria-hidden="true"]')).toHaveLength(2);
    expect(status.querySelectorAll(".dcf-list-skeleton-meta")).toHaveLength(2);
    expect(status.querySelectorAll(".animate-pulse")).toHaveLength(6);
    const exposedStatuses = Array.from(
      loading.container.querySelectorAll('[role="status"]')
    ).filter((element) => element.closest('[aria-hidden="true"]') === null);
    expect(exposedStatuses).toEqual([status]);
    await act(async () => {
      resolvePage([{ id: 1, name: "Skeleton resolved row" }]);
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(loading.container.querySelectorAll(".animate-pulse").length).toBe(
        0
      )
    );
    expect(loading.container.textContent).toContain("Skeleton resolved row");
    loading.unmount();
    jest.restoreAllMocks();

    const emptyView = renderList({
      customSource: true,
      data: [],
      empty: { icon: "ti-inbox" },
    });
    await waitFor(() =>
      expect(emptyView.container.querySelector('[data-testid="list-empty"]')).toBeTruthy()
    );
    const emptyBlock = emptyView.container.querySelector(
      '[data-testid="list-empty"]'
    ) as HTMLElement;
    expect(emptyBlock.textContent).toContain("No data");
    expect(emptyBlock.textContent).toContain("Nothing to show");
    expect(emptyBlock.querySelector("svg.tabler-icon-inbox")).toBeTruthy();
    expect(emptyBlock.querySelector("button")).toBeNull();
    expect(
      emptyView.container.querySelector("[data-testid='list-empty']")?.closest(
        ".dcf-list-component"
      )
    ).toBeTruthy();
    emptyView.unmount();

    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const creatable = renderList(
      {
        modelName: ListFormSpecModel.name,
        customSource: true,
        data: [],
        route: "items",
        operations: [OperationKeys.READ, OperationKeys.CREATE],
        empty: { showButton: true, buttonText: "component.list.empty.create" },
      },
      { router }
    );
    await waitFor(() =>
      expect(
        creatable.container.querySelector(
          '[data-testid="list-empty"] button'
        )
      ).toBeTruthy()
    );
    const createEmptyButton = creatable.container.querySelector(
      '[data-testid="list-empty"] button'
    ) as HTMLButtonElement;
    expect(createEmptyButton.textContent).toContain("Create");
    fireEvent.click(createEmptyButton);
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/items/create")
    );
    creatable.unmount();

    navigate.mockClear();
    const routeless = renderList(
      {
        modelName: ListFormSpecModel.name,
        customSource: true,
        data: [],
        operations: [OperationKeys.READ, OperationKeys.CREATE],
        empty: { showButton: true },
      },
      { router }
    );
    await waitFor(() =>
      expect(routeless.container.querySelector('[data-testid="list-empty"]')).toBeTruthy()
    );
    expect(
      routeless.container.querySelector('[data-testid="list-empty"] button')
    ).toBeNull();
    routeless.unmount();

    const listOnly = renderList(
      {
        modelName: ListOnlySpecModel.name,
        customSource: true,
        data: [],
        route: "items",
        operations: [OperationKeys.READ, OperationKeys.CREATE],
        createButton: true,
        empty: { showButton: true },
      },
      { router }
    );
    await waitFor(() =>
      expect(listOnly.container.querySelector('[data-testid="list-empty"]')).toBeTruthy()
    );
    expect(
      listOnly.container.querySelector('[data-testid="list-empty"] button')
    ).toBeNull();
    expect(listOnly.container.querySelector(".dcf-list-create")).toBeNull();
    listOnly.unmount();

    navigate.mockClear();
    const withCreate = renderList(
      {
        modelName: ListFormSpecModel.name,
        customSource: true,
        data: [{ id: 1, name: "Row" }],
        route: "items",
        operations: [OperationKeys.READ, OperationKeys.CREATE],
        createButton: true,
      },
      { router }
    );
    await waitFor(() =>
      expect(withCreate.container.querySelector(".dcf-list-create")).toBeTruthy()
    );
    const createButton = withCreate.container.querySelector(
      ".dcf-list-create"
    ) as HTMLElement;
    expect(createButton.className).not.toMatch(/\bw-full\b/);
    const searchWrapper = withCreate.container.querySelector(
      ".dcf-searchbar.dcf-list-search"
    ) as HTMLElement;
    expect(searchWrapper).toBeTruthy();
    expect(searchWrapper.querySelector("input")).toBeTruthy();
    fireEvent.click(createButton);
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/items/create")
    );
    withCreate.unmount();

    navigate.mockClear();
    const noCreate = renderList(
      {
        modelName: ListFormSpecModel.name,
        customSource: true,
        data: [{ id: 1, name: "Row" }],
        route: "items",
        operations: [OperationKeys.READ],
        createButton: true,
      },
      { router }
    );
    await waitFor(() =>
      expect(noCreate.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    expect(noCreate.container.querySelector(".dcf-list-create")).toBeNull();
    noCreate.unmount();

    const hostileTerm = '<img src=x onerror="window.__decafListPwned=true">';
    (window as unknown as { __decafListPwned?: boolean }).__decafListPwned =
      false;
    const search = renderList({
      customSource: true,
      data: [
        { id: 1, name: "Alpha" },
        { id: 2, name: "Beta" },
      ],
      mapper: { uid: "id", title: "name" },
    });
    await waitFor(() =>
      expect(search.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    const input = search.container.querySelector(
      ".dcf-searchbar input"
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    fireEvent.change(input, { target: { value: hostileTerm } });
    await waitFor(
      () =>
        expect(
          search.container.querySelector('[data-testid="list-search-empty"]')
        ).toBeTruthy(),
      { timeout: 2500 }
    );
    const searchEmpty = search.container.querySelector(
      '[data-testid="list-search-empty"]'
    ) as HTMLElement;
    expect(searchEmpty.textContent).toContain("No results found");
    const subtitle = searchEmpty.querySelector(
      ".dcf-list-empty-subtitle"
    ) as HTMLElement;
    expect(subtitle.textContent).toContain(hostileTerm);
    expect(subtitle.querySelector("img")).toBeNull();
    expect(subtitle.querySelector("[onerror]")).toBeNull();
    expect(
      (window as unknown as { __decafListPwned?: boolean }).__decafListPwned
    ).toBeFalsy();
    const clearSearchButton = searchEmpty.querySelector(
      "button"
    ) as HTMLButtonElement;
    expect(clearSearchButton).toBeTruthy();
    fireEvent.click(clearSearchButton);
    await waitFor(() =>
      expect(search.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    expect(
      search.container.querySelector('[data-testid="list-search-empty"]')
    ).toBeNull();
    search.unmount();
  });

  it("lets an onCreate callback own create navigation without also changing the operation", async () => {
    const router = new RgxRouterService();
    const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
    const onCreate = jest.fn();
    const view = renderList(
      {
        modelName: ListFormSpecModel.name,
        customSource: true,
        data: [{ id: 1, name: "Row" }],
        route: "items",
        operations: [OperationKeys.READ, OperationKeys.CREATE],
        createButton: true,
        onCreate,
      },
      { router }
    );
    await waitFor(() =>
      expect(view.container.querySelector(".dcf-list-create")).toBeTruthy()
    );
    fireEvent.click(view.container.querySelector(".dcf-list-create") as HTMLElement);
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate.mock.calls[0][0]).toMatchObject({
      name: "createEvent",
      component: "ngx-decaf-list",
    });
    expect(navigate).not.toHaveBeenCalled();
    view.unmount();
  });

  it("paginates infinite scrolls refreshes searches observes rows and renders tagged items", async () => {
    const paginated = renderList({
      modelName: "ListSpecModel",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(
        paginated.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    const pager = paginated.container.querySelector(
      ".dcf-list-pager"
    ) as HTMLElement;
    const pageEntry = Array.from(
      pager.querySelectorAll('[role="button"]')
    ).find((el) => el.textContent?.trim() === "02") as HTMLElement;
    expect(pageEntry).toBeTruthy();
    fireEvent.click(pageEntry);
    await waitFor(() =>
      expect(
        paginated.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(5)
    );
    expect(
      paginated.container
        .querySelector('[aria-label="Previous"]')
        ?.classList.contains("dcf-disabled")
    ).toBe(false);
    paginated.unmount();

    const hiddenWhileSearching = renderList({
      customSource: true,
      limit: 10,
      data: Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        name: `item-${i + 1}`,
      })),
      mapper: { uid: "id", title: "name" },
    });
    await waitFor(() =>
      expect(hiddenWhileSearching.container.querySelector(".dcf-list-pager")).toBeTruthy()
    );
    fireEvent.change(
      hiddenWhileSearching.container.querySelector(
        ".dcf-searchbar input"
      ) as HTMLInputElement,
      { target: { value: "item-1" } }
    );
    await waitFor(
      () => expect(hiddenWhileSearching.container.querySelector(".dcf-list-pager")).toBeNull(),
      { timeout: 2500 }
    );
    hiddenWhileSearching.unmount();

    const infinite = renderList({
      modelName: "ListSpecModel",
      type: "infinite",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(
        infinite.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    const infiniteScroll = infinite.container.querySelector(
      "ion-infinite-scroll"
    ) as HTMLElement & { complete: jest.Mock };
    expect(infiniteScroll).toBeTruthy();
    expect(infiniteScroll.textContent).toContain("Loading data");
    const infiniteComplete = jest.fn();
    infiniteScroll.complete = infiniteComplete;
    await act(async () => {
      fireEvent(infiniteScroll, new CustomEvent("ionInfinite"));
    });
    await waitFor(() =>
      expect(
        infinite.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(15)
    );
    expect(infiniteComplete).toHaveBeenCalledTimes(1);
    expect(infinite.container.querySelector("ion-infinite-scroll")).toBeNull();

    const refresher = infinite.container.querySelector(
      "ion-refresher"
    ) as HTMLElement & { complete: jest.Mock };
    expect(refresher).toBeTruthy();
    const refreshComplete = jest.fn();
    refresher.complete = refreshComplete;
    await act(async () => {
      fireEvent(refresher, new CustomEvent("ionRefresh"));
    });
    expect(refreshComplete).not.toHaveBeenCalled();
    await waitFor(() => expect(refreshComplete).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
    await waitFor(() =>
      expect(
        infinite.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    infinite.unmount();

    const searchInfinite = renderList({
      customSource: true,
      type: "infinite",
      limit: 10,
      data: Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        name: `item-${i + 1}`,
      })),
      mapper: { uid: "id", title: "name" },
    });
    await waitFor(() =>
      expect(searchInfinite.container.querySelector("ion-infinite-scroll")).toBeTruthy()
    );
    fireEvent.change(
      searchInfinite.container.querySelector(
        ".dcf-searchbar input"
      ) as HTMLInputElement,
      { target: { value: "item-1" } }
    );
    await waitFor(
      () => expect(searchInfinite.container.querySelector("ion-infinite-scroll")).toBeNull(),
      { timeout: 2500 }
    );
    searchInfinite.unmount();

    const modal = renderList({
      customSource: true,
      data: [{ id: 1, name: "Modal row" }],
      mapper: { uid: "id", title: "name" },
      isModalChild: true,
    });
    await waitFor(() =>
      expect(modal.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    const timeoutSpy = jest
      .spyOn(window, "setTimeout")
      .mockImplementation((() => 0) as unknown as typeof window.setTimeout);
    fireEvent.change(
      modal.container.querySelector(".dcf-searchbar input") as HTMLInputElement,
      { target: { value: "Modal" } }
    );
    expect(timeoutSpy).toHaveBeenCalledWith(expect.any(Function), 800);
    timeoutSpy.mockRestore();
    modal.unmount();

    const nonModal = renderList({
      customSource: true,
      data: [{ id: 1, name: "Regular row" }],
      mapper: { uid: "id", title: "name" },
    });
    await waitFor(() =>
      expect(nonModal.container.querySelector(".dcf-list-rows")).toBeTruthy()
    );
    const regularTimeoutSpy = jest
      .spyOn(window, "setTimeout")
      .mockImplementation((() => 0) as unknown as typeof window.setTimeout);
    fireEvent.change(
      nonModal.container.querySelector(
        ".dcf-searchbar input"
      ) as HTMLInputElement,
      { target: { value: "Regular" } }
    );
    expect(regularTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 500);
    regularTimeoutSpy.mockRestore();
    nonModal.unmount();

    const observeSpy = jest.spyOn(
      Repository.prototype as unknown as {
        observe: (observer: unknown) => () => void;
      },
      "observe"
    );
    const observed = renderList({
      modelName: "ListSpecModel",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(
        observed.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    expect(observeSpy).toHaveBeenCalled();
    const observer = observeSpy.mock.calls[0][0] as {
      refresh: (...args: unknown[]) => Promise<void>;
    };
    const created = new ListSpecModel({ id: 99, name: "item-99" });
    await act(async () => {
      await observer.refresh(created, OperationKeys.CREATE, 99, created);
    });
    await waitFor(() =>
      expect(
        observed.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(11)
    );
    expect(observed.container.textContent).toContain("item-99");
    await act(async () => {
      await observer.refresh(created, OperationKeys.DELETE, 99, undefined);
    });
    await waitFor(() =>
      expect(
        observed.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    expect(observed.container.textContent).not.toContain("item-99");
    observed.unmount();
    jest.restoreAllMocks();

    const listened = jest.fn();
    const clicked = jest.fn();
    const tagged = renderList({
      modelName: "ListSpecModel",
      limit: 10,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
      onListen: listened,
      onClick: clicked,
    });
    await waitFor(() =>
      expect(
        tagged.container.querySelectorAll("ion-item.dcf-list-item").length
      ).toBe(10)
    );
    fireEvent.click(
      tagged.container.querySelector("ion-item.dcf-list-item") as HTMLElement
    );
    await waitFor(() => expect(listened).toHaveBeenCalledTimes(1));
    expect(listened.mock.calls[0][0]).toMatchObject({
      action: OperationKeys.READ,
      name: "ClickEvent",
    });
    await waitFor(() => expect(clicked).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
    tagged.unmount();

    const projected = renderList({
      customSource: true,
      data: [{ id: 1 }, { id: 2 }],
    });
    await waitFor(() =>
      expect(
        projected.container.querySelector(".dcf-list-rows ion-list")
      ).toBeTruthy()
    );
    projected.rerender({
      children: <span className="projected-row">Projected row</span>,
    });
    await waitFor(() =>
      expect(
        projected.container.querySelector(
          ".dcf-list-rows ion-list .projected-row"
        )
      ).toBeTruthy()
    );
    projected.unmount();

    const propsView = renderList({
      customSource: true,
      data: [{ id: 7, name: "Props row" }],
      item: { tag: "spec-explicit-item" },
      mapper: { uid: "id", title: "name" },
      pk: "id",
      route: "products",
      lines: "inset",
      locale: "component.list",
      operations: [OperationKeys.READ, OperationKeys.UPDATE],
    });
    await waitFor(() =>
      expect(
        propsView.container.querySelector('[data-testid="capture-item"]')
      ).toBeTruthy()
    );
    const probe = () =>
      propsView.container.querySelector(
        '[data-testid="capture-item"]'
      ) as HTMLElement;
    expect(probe().getAttribute("data-node-tag")).toBe("spec-explicit-item");
    expect(probe().getAttribute("data-route")).toBe("products");
    expect(probe().getAttribute("data-locale")).toBe("component.list");
    expect(probe().getAttribute("data-lines")).toBe("inset");
    expect(probe().getAttribute("data-pk")).toBe("id");
    expect(probe().getAttribute("data-operations")).toBe("read,update");
    expect(probe().getAttribute("data-modal")).toBe("false");
    expect(probe().getAttribute("data-title")).toBe("Props row");
    const firstNode = probe();
    propsView.rerender({ className: "stable-check" });
    expect(
      propsView.container
        .querySelector(".dcf-list-component")
        ?.classList.contains("stable-check")
    ).toBe(true);
    expect(probe()).toBe(firstNode);
    propsView.rerender({ isModalChild: true });
    await waitFor(() => expect(probe().getAttribute("data-route")).toBe(""));
    expect(probe().getAttribute("data-modal")).toBe("true");
    propsView.unmount();
  });

  it("derives and preserves metadata latches bookmark pagination and guards out of bounds", async () => {
    const record = [{ id: 7, name: "Decorated row", label: "Decorated label" }];
    const derived = renderList({
      modelName: DecoratedListSpecModel.name,
      customSource: true,
      data: record,
    });
    await waitFor(() =>
      expect(
        derived.container.querySelector('[data-testid="capture-item"]')
      ).toBeTruthy()
    );
    const node = () =>
      derived.container.querySelector(
        '[data-testid="capture-item"]'
      ) as HTMLElement;
    expect(node().getAttribute("data-node-tag")).toBe("spec-derived-item");
    expect(node().getAttribute("data-title")).toBe("Decorated row");
    expect(JSON.parse(node().getAttribute("data-mapper") ?? "{}")).toEqual({
      uid: "id",
      title: "name",
      description: "label",
    });
    derived.rerender({ modelName: AltDecoratedSpecModel.name });
    await waitFor(() =>
      expect(node().getAttribute("data-node-tag")).toBe("spec-alt-item")
    );
    derived.unmount();

    const explicitTag = renderList({
      modelName: DecoratedListSpecModel.name,
      customSource: true,
      data: record,
      item: { tag: "spec-explicit-item" },
    });
    await waitFor(() =>
      expect(
        explicitTag.container.querySelector('[data-testid="capture-item"]')
      ).toBeTruthy()
    );
    expect(
      explicitTag.container
        .querySelector('[data-testid="capture-item"]')
        ?.getAttribute("data-node-tag")
    ).toBe("spec-explicit-item");
    expect(
      explicitTag.container
        .querySelector('[data-testid="capture-item"]')
        ?.getAttribute("data-title")
    ).toBe("Decorated row");
    explicitTag.rerender({ modelName: AltDecoratedSpecModel.name });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(
      explicitTag.container
        .querySelector('[data-testid="capture-item"]')
        ?.getAttribute("data-node-tag")
    ).toBe("spec-explicit-item");
    explicitTag.unmount();

    const explicitMapper = renderList({
      modelName: DecoratedListSpecModel.name,
      customSource: true,
      data: record,
      mapper: { title: "label" },
    });
    await waitFor(() =>
      expect(
        explicitMapper.container.querySelector('[data-testid="capture-item"]')
      ).toBeTruthy()
    );
    expect(
      explicitMapper.container
        .querySelector('[data-testid="capture-item"]')
        ?.getAttribute("data-title")
    ).toBe("Decorated label");
    explicitMapper.unmount();

    const functionMapper = renderList({
      modelName: DecoratedListSpecModel.name,
      customSource: true,
      data: record,
      mapper: (entry: KeyValue) => ({ title: `fn-${entry["label"]}` }),
    });
    await waitFor(() =>
      expect(
        functionMapper.container.querySelector('[data-testid="capture-item"]')
      ).toBeTruthy()
    );
    expect(
      functionMapper.container
        .querySelector('[data-testid="capture-item"]')
        ?.getAttribute("data-title")
    ).toBe("fn-Decorated label");
    functionMapper.unmount();

    const bookmarkPages = Array.from({ length: 6 }, (_, pageIndex) => [
      { id: (pageIndex + 1) * 10 + 1, name: `page-${pageIndex + 1}-a` },
      { id: (pageIndex + 1) * 10 + 2, name: `page-${pageIndex + 1}-b` },
    ]);
    const bookmarkBookmarks = ["b2", "b3", "b4", "b5", "b6", undefined];
    const bookmarkPaginator = new MockPaginator(
      bookmarkPages,
      undefined,
      bookmarkBookmarks
    );
    mockSelect(bookmarkPaginator);
    const bookmarked = renderList({
      modelName: "ListSpecModel",
      limit: 2,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(bookmarked.container.textContent).toContain("page-1-a")
    );
    const bookmarkPager = () =>
      bookmarked.container.querySelector(".dcf-list-pager") as HTMLElement;
    expect(
      bookmarkPager().querySelector(".dcf-bookmark-pagination")
    ).toBeTruthy();
    expect(bookmarkPager().textContent).not.toContain("01");
    for (let page = 2; page <= 6; page++) {
      const next = bookmarkPager().querySelector(
        '[aria-label="Next"]'
      ) as HTMLElement;
      expect(next.classList.contains("dcf-disabled")).toBe(false);
      fireEvent.click(next);
      await waitFor(() =>
        expect(bookmarked.container.textContent).toContain(`page-${page}-a`)
      );
    }
    expect(bookmarkPaginator.calls).toEqual([1, 2, 3, 4, 5, 6]);
    const exhaustedNext = bookmarkPager().querySelector(
      '[aria-label="Next"]'
    ) as HTMLElement;
    expect(exhaustedNext.classList.contains("dcf-disabled")).toBe(true);
    expect(exhaustedNext.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(exhaustedNext);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(bookmarkPaginator.calls).toEqual([1, 2, 3, 4, 5, 6]);
    expect(
      bookmarkPager()
        .querySelector('[aria-label="Previous"]')
        ?.classList.contains("dcf-hidden")
    ).toBe(true);
    bookmarked.unmount();
    jest.restoreAllMocks();

    const normalPages = Array.from({ length: 10 }, (_, pageIndex) => [
      { id: (pageIndex + 1) * 10 + 1, name: `normal-${pageIndex + 1}-a` },
      { id: (pageIndex + 1) * 10 + 2, name: `normal-${pageIndex + 1}-b` },
    ]);
    const normalPaginator = new MockPaginator(normalPages, 20);
    mockSelect(normalPaginator);
    const bounded = renderList({
      modelName: "ListSpecModel",
      limit: 2,
      mapper: { uid: "id", title: "name" },
      operations: [OperationKeys.READ],
    });
    await waitFor(() =>
      expect(bounded.container.textContent).toContain("normal-1-a")
    );
    const boundedPager = () =>
      bounded.container.querySelector(".dcf-list-pager") as HTMLElement;
    const lastEntry = Array.from(
      boundedPager().querySelectorAll('[role="button"]')
    ).find((el) => el.textContent?.trim() === "10") as HTMLElement;
    expect(lastEntry).toBeTruthy();
    fireEvent.click(lastEntry);
    await waitFor(() =>
      expect(bounded.container.textContent).toContain("normal-10-a")
    );
    normalPaginator.calls.length = 0;
    const boundedNext = boundedPager().querySelector(
      '[aria-label="Next"]'
    ) as HTMLElement;
    expect(boundedNext.classList.contains("dcf-disabled")).toBe(true);
    fireEvent.click(boundedNext);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(normalPaginator.calls).toEqual([]);
    const firstEntry = Array.from(
      boundedPager().querySelectorAll('[role="button"]')
    ).find((el) => el.textContent?.trim() === "01") as HTMLElement;
    expect(firstEntry).toBeTruthy();
    fireEvent.click(firstEntry);
    await waitFor(() =>
      expect(bounded.container.textContent).toContain("normal-1-a")
    );
    normalPaginator.calls.length = 0;
    const boundedPrevious = boundedPager().querySelector(
      '[aria-label="Previous"]'
    ) as HTMLElement;
    expect(boundedPrevious.classList.contains("dcf-disabled")).toBe(true);
    fireEvent.click(boundedPrevious);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(normalPaginator.calls).toEqual([]);
    bounded.unmount();
  });

  it("ships the Angular default empty state options", () => {
    expect(DefaultListEmptyOptions).toEqual({
      title: "empty.title",
      subtitle: "empty.subtitle",
      showButton: true,
      icon: "ti-folder-open",
      buttonText: "component.list.empty.create",
      link: "",
    });
  });

  it("keeps customSource preloaded rows under StrictMode", async () => {
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafList
            customSource
            data={[{ id: 1, name: "StrictMode row" }]}
            item={{ tag: "ngx-decaf-list-item" }}
            mapper={{ uid: "id", title: "name" }}
            operations={[OperationKeys.READ]}
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() =>
      expect(strict.container.querySelectorAll("ion-item.dcf-list-item").length).toBe(1)
    );
    expect(strict.container.textContent).toContain("StrictMode row");
    expect(
      strict.container.querySelectorAll("ion-item.dcf-list-item").length
    ).toBe(1);
    strict.unmount();
  });
});
