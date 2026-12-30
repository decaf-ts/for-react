/**
 * @module tests/unit/hooks/useRgxList.spec
 * @description useRgxList hook specs (S5): defaults, metadata derivation, mapping, paging,
 * preloaded data, search, observation, live source and event outputs.
 */
import { act, renderHook } from "@testing-library/react";
import { Condition, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uilistmodel,
  uilistprop,
  uimodel,
} from "@decaf-ts/ui-decorators";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import { getModelAndRepository, getLogger } from "../../../src/lib/engine/helpers";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository, KeyValue } from "../../../src/lib/engine/types";
import { useRgxList, type IRgxList } from "../../../src/lib/hooks/useRgxList";
import type { IFilterQuery } from "../../../src/lib/engine/interfaces";
import { CrudOperationRoles } from "../../../src/lib/utils/constants";

@model()
class ListHookFixtureModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ListHookFixtureModel> = {}) {
    super(args);
  }
}

@uilistmodel("test-list-item")
@uimodel("rgx-decaf-crud-form")
@model()
class DecoratedListHookFixture extends Model {
  @uilistprop("title")
  title!: string;

  @uilistprop("description")
  description!: string;

  constructor(args: ModelArg<DecoratedListHookFixture> = {}) {
    super(args);
  }
}

@uilistmodel("second-list-item")
@model()
class SecondDecoratedListHookFixture extends Model {
  @uilistprop("name")
  name!: string;

  constructor(args: ModelArg<SecondDecoratedListHookFixture> = {}) {
    super(args);
  }
}

@uilistmodel("list-only-item")
@model()
class ListOnlyHookFixture extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ListOnlyHookFixture> = {}) {
    super(args);
  }
}

const derivedParser = jest.fn(
  (_component: unknown, _property: string, value: unknown): string =>
    `derived:${value}`
);

@uilistmodel("test-list-item")
@uimodel("rgx-decaf-crud-form")
@model()
class ParserDecoratedListHookFixture extends Model {
  @uilistprop("title", { valueParserFn: derivedParser })
  title!: string;

  constructor(args: ModelArg<ParserDecoratedListHookFixture> = {}) {
    super(args);
  }
}

const firstFetchParser = jest.fn(
  (_component: unknown, _property: string, value: unknown): string =>
    `formatted:${value}`
);

@uilistmodel("test-list-item")
@model()
class FirstFetchListHookFixture extends Model {
  @pk({ type: Number })
  id!: number;

  @uilistprop("info", { valueParserFn: firstFetchParser })
  createdAt!: string;

  constructor(args: ModelArg<FirstFetchListHookFixture> = {}) {
    super(args);
  }
}

function fakeNode(): IRgxNode & { emit: jest.Mock; setInput: jest.Mock } {
  return {
    id: "test-node",
    tag: "test-node",
    kind: "display",
    session: {} as never,
    children: [],
    props: {},
    events: {} as never,
    handlers: {} as never,
    element: null,
    ref: () => undefined,
    setInput: jest.fn(),
    subscribe: () => () => undefined,
    getSnapshot: () => ({}),
    emit: jest.fn(),
    expose: () => () => undefined,
    api: {},
    findElement: () => undefined,
    findComponent: () => undefined,
  } as unknown as IRgxNode & { emit: jest.Mock; setInput: jest.Mock };
}

describe("useRgxList", () => {
  let repository: DecafRepository<ListHookFixtureModel>;
  let seeded = false;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "list-hook-spec",
    });
    repository = getModelAndRepository("ListHookFixtureModel")!
      .repository as DecafRepository<ListHookFixtureModel>;
    if (!seeded) {
      for (let i = 1; i <= 15; i++) {
        await repository.create(
          new ListHookFixtureModel({ id: i, name: `item-${i}` })
        );
      }
      seeded = true;
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const fixture = (): KeyValue[] =>
    Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      name: `item-${i + 1}`,
    }));

  it("applies the list option defaults", () => {
    const { result } = renderHook(() => useRgxList({}));
    expect(result.current.item).toEqual({ tag: "" });
    expect(result.current.data).toEqual([]);
    expect(result.current.items).toEqual([]);
    expect(result.current.pages).toBe(0);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.lastPage).toBe(1);
    expect(result.current.searching).toBe(false);
    expect(result.current.loadMoreData).toBe(true);
    expect(result.current.bookMarkPagination).toBe(false);
    expect(result.current.nextBookmark).toBe("");
    expect(result.current.hasSearch).toBe(false);
    expect(result.current.refreshing).toBe(false);
    expect(result.current.effectiveMapper).toBeUndefined();
    expect(result.current.effectiveOperations).toEqual(CrudOperationRoles);
  });

  it("starts with default list state", () => {
    const { result } = renderHook(() => useRgxList({}));
    expect(result.current.currentPage).toBe(1);
    expect(result.current.pages).toBe(0);
    expect(result.current.items).toEqual([]);
    expect(result.current.loadMoreData).toBe(true);
    expect(result.current.refreshing).toBe(false);
    expect(result.current.searching).toBe(false);
    expect(result.current.hasSearch).toBe(false);
    expect(result.current.bookMarkPagination).toBe(false);
    expect(result.current.nextBookmark).toBe("");
  });

  it("initialize loads filtered data into the exposed data and refreshes items", async () => {
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ListHookFixtureModel",
        filter: Condition.attribute<ListHookFixtureModel>(
          "id" as keyof ListHookFixtureModel
        ) as never,
        modelId: 3,
      })
    );
    await act(async () => result.current.initialize());
    expect(result.current.data).toMatchObject([{ id: 3, name: "item-3" }]);
    expect(result.current.items.length).toBeGreaterThan(0);
  });

  it("derives list item metadata from decorations", () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: DecoratedListHookFixture.name })
    );
    expect(result.current.item["tag"]).toBe("test-list-item");
    expect(result.current.item["mapper"]).toEqual({
      title: "title",
      description: "description",
    });
    expect(result.current.effectiveMapper).toEqual({
      title: "title",
      description: "description",
    });

    act(() => {
      result.current.setModel(new SecondDecoratedListHookFixture());
    });
    expect(result.current.item["tag"]).toBe("second-list-item");
  });

  it("keeps explicit mapper and item authoritative", () => {
    const explicitMapper = { title: "explicit" };
    const { result } = renderHook(() =>
      useRgxList({
        mapper: explicitMapper,
        modelName: DecoratedListHookFixture.name,
      })
    );
    expect(result.current.item["mapper"]).toBe(explicitMapper);
    expect(result.current.effectiveMapper).toBe(explicitMapper);

    const itemMapper = { description: "item" };
    const { result: explicitItem } = renderHook(() =>
      useRgxList({
        item: { tag: "preset-tag", mapper: itemMapper },
        modelName: DecoratedListHookFixture.name,
      })
    );
    expect(explicitItem.current.item).toEqual({
      tag: "preset-tag",
      mapper: itemMapper,
    });
  });

  it("ignores unregistered models without throwing", () => {
    expect(() =>
      renderHook(() =>
        useRgxList({ modelName: "UnregisteredListHookFixture" })
      )
    ).not.toThrow();
    const { result } = renderHook(() =>
      useRgxList({ modelName: "UnregisteredListHookFixture" })
    );
    expect(result.current.item).toEqual({ tag: "" });
  });

  it("narrows effective operations for models without form support", () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: ListOnlyHookFixture.name })
    );
    expect(result.current.effectiveOperations).toEqual([OperationKeys.READ]);

    const { result: withForm } = renderHook(() =>
      useRgxList({ modelName: DecoratedListHookFixture.name })
    );
    expect(withForm.current.effectiveOperations).toEqual(CrudOperationRoles);
  });

  it("awaits a value parser with the hook property raw value and record", async () => {
    const record = { createdAt: "2026-10-14", id: 1 };
    const valueParserFn = jest.fn(
      async (...args: unknown[]) => `day:${args[2]}`
    );
    const { result } = renderHook(() =>
      useRgxList({
        mapper: { info: { property: "createdAt", valueParserFn } },
      })
    );
    const [mapped] = await result.current.mapResults([record]);
    expect(mapped["info"]).toBe("day:2026-10-14");
    expect(valueParserFn).toHaveBeenCalledTimes(1);
    expect(valueParserFn).toHaveBeenCalledWith(
      result.current,
      "createdAt",
      record.createdAt,
      record
    );
  });

  it("falls back to raw parser values and warns once for throws and rejections", async () => {
    const proto = Object.getPrototypeOf(
      getLogger("useRgxList").for("mapResults")
    ) as { warn: (...args: unknown[]) => void };
    const warn = jest.spyOn(proto, "warn").mockImplementation(() => undefined);
    const throwRecord = { createdAt: "throw-date", name: "Throw name", id: 2 };
    const rejectRecord = { createdAt: "reject-date", name: "Reject name", id: 3 };
    const valueParserFn = jest.fn(
      (_component: unknown, _property: string, value: unknown): unknown => {
        if (value === "throw-date") throw new Error("parser throw");
        return Promise.reject(new Error("parser reject"));
      }
    );
    const { result } = renderHook(() =>
      useRgxList({
        mapper: {
          info: { property: "createdAt", valueParserFn },
          title: "name",
        },
      })
    );
    const mapped = await result.current.mapResults([throwRecord, rejectRecord]);
    expect(mapped.map((entry) => entry["info"])).toEqual([
      "throw-date",
      "reject-date",
    ]);
    expect(mapped.map((entry) => entry["title"])).toEqual([
      "Throw name",
      "Reject name",
    ]);
    expect(valueParserFn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("keeps raw decoration-only records and the existing explicit mapper shape", async () => {
    const record = { title: "A title", description: "A description", id: 4 };
    const { result: decorated } = renderHook(() =>
      useRgxList({ modelName: DecoratedListHookFixture.name })
    );
    expect(await decorated.current.mapResults([record])).toEqual([record]);

    const explicit = { title: "title", description: "description" };
    const { result } = renderHook(() =>
      useRgxList({
        mapper: explicit,
        modelName: DecoratedListHookFixture.name,
      })
    );
    const [mapped] = await result.current.mapResults([record]);
    expect(mapped).toEqual({
      operations: CrudOperationRoles,
      tag: "test-list-item",
      mapper: explicit,
      title: "A title",
      description: "A description",
      pk: "",
      model: record,
      isModalChild: false,
    });
  });

  it("prefers explicit parser over engine-derived parser for the same slot", async () => {
    const explicitParser = jest.fn(
      (_component: unknown, _property: string, value: unknown): string =>
        `explicit:${value}`
    );
    derivedParser.mockClear();
    const { result } = renderHook(() =>
      useRgxList({
        mapper: { title: { property: "title", valueParserFn: explicitParser } },
        modelName: ParserDecoratedListHookFixture.name,
      })
    );
    const record = { title: "same-slot" };
    const [mapped] = await result.current.mapResults([record]);
    expect(mapped["title"]).toBe("explicit:same-slot");
    expect(explicitParser).toHaveBeenCalledTimes(1);
    expect(explicitParser).toHaveBeenCalledWith(
      result.current,
      "title",
      record.title,
      record
    );
    expect(derivedParser).not.toHaveBeenCalled();
  });

  it("runs each parser once per record and slot without rerunning on re-render", async () => {
    const firstParser = jest.fn(async (...args: unknown[]) => `a:${args[2]}`);
    const secondParser = jest.fn(async (...args: unknown[]) => `b:${args[2]}`);
    const mapper = {
      first: { property: "a", valueParserFn: firstParser },
      second: { property: "b", valueParserFn: secondParser },
    };
    const records = [
      { a: 1, b: 2 },
      { a: 3, b: 4 },
      { a: 5, b: 6 },
    ];
    const { result, rerender } = renderHook(() => useRgxList({ mapper }));
    await result.current.mapResults(records);
    rerender();
    expect(firstParser).toHaveBeenCalledTimes(3);
    expect(secondParser).toHaveBeenCalledTimes(3);
  });

  it("parses decoration-only rows on the first refresh fetch", async () => {
    firstFetchParser.mockClear();
    const record = { id: 44, createdAt: "raw-first-fetch" };
    const { result } = renderHook(() =>
      useRgxList({ modelName: FirstFetchListHookFixture.name })
    );
    jest
      .spyOn(result.current, "page")
      .mockResolvedValue({ records: [record], total: 1 } as never);
    await act(async () => result.current.refresh(true));
    expect(result.current.items.map((item) => item["info"])).toEqual([
      "formatted:raw-first-fetch",
    ]);
    expect(firstFetchParser).toHaveBeenCalledTimes(1);
    expect(firstFetchParser).toHaveBeenCalledWith(
      expect.anything(),
      "createdAt",
      record.createdAt,
      record
    );
  });

  it("refresh toggles refreshing emits the refresh event and advances the infinite cursor", async () => {
    const toggling = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    let resolveFetch!: (value: KeyValue[]) => void;
    const pending = new Promise<KeyValue[]>((resolve) => {
      resolveFetch = resolve;
    });
    jest
      .spyOn(toggling.result.current, "getFromModel")
      .mockReturnValue(pending);
    let refreshPromise!: Promise<void>;
    act(() => {
      refreshPromise = toggling.result.current.refresh(true);
    });
    expect(toggling.result.current.refreshing).toBe(true);
    await act(async () => {
      resolveFetch([]);
      await refreshPromise;
    });
    expect(toggling.result.current.refreshing).toBe(false);
    jest.restoreAllMocks();

    const emitted: unknown[] = [];
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ListHookFixtureModel",
        type: "infinite",
        onRefresh: (event) => emitted.push(event),
      })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.refreshing).toBe(false);
    expect(result.current.items).toHaveLength(10);
    expect(result.current.currentPage).toBe(2);
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual(
      expect.objectContaining({
        name: ComponentEventNames.REFRESH,
        data: result.current.items,
      })
    );
  });

  it("fetches the first repository page and computes pagination", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.pages).toBe(2);
    expect(result.current.loadMoreData).toBe(true);
    expect(result.current.refreshing).toBe(false);
    expect(result.current.pk).toBe("id");
  });

  it("accumulates pages in INFINITE mode and stops at the last one", async () => {
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ListHookFixtureModel",
        type: "infinite",
      })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.currentPage).toBe(2);
    expect(result.current.loadMoreData).toBe(true);

    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(15);
    expect(result.current.loadMoreData).toBe(false);
  });

  it("keeps INFINITE loading enabled while a filtered search still has pages left", async () => {
    const source = fixture();
    const { result } = renderHook(() =>
      useRgxList({
        type: "infinite",
        customSource: true,
        data: source,
      })
    );
    const filter: IFilterQuery = {
      query: [{ index: "name", condition: "Contains", value: "item-" }],
      sort: { value: "name", direction: "asc" as never },
    };
    await act(async () => result.current.handleFilter(filter));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.loadMoreData).toBe(true);

    await act(async () => result.current.handlePaginate(2));
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items.map((item) => item["id"])).toEqual([
      11, 12, 13, 14, 15,
    ]);
    expect(result.current.loadMoreData).toBe(false);
  });

  it("paginates and searches preloaded data without a repository", async () => {
    const source = fixture();
    const { result } = renderHook(() =>
      useRgxList({ customSource: true, data: source })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.pages).toBe(2);

    await act(async () => result.current.handleSearch("item-1"));
    expect(result.current.items).toHaveLength(7);
  });

  it("narrows preloaded rows through a structured filter query", async () => {
    const source = fixture();
    const { result } = renderHook(() =>
      useRgxList({ customSource: true, data: source })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(10);

    const filter: IFilterQuery = {
      query: [{ index: "name", condition: "Contains", value: "item-1" }],
      sort: { value: "name", direction: "asc" as never },
    };
    await act(async () => result.current.handleFilter(filter));
    expect(result.current.searching).toBe(true);
    expect(result.current.items).toHaveLength(7);
    expect(
      result.current.items.every((item) =>
        `${item["name"]}`.includes("item-1")
      )
    ).toBe(true);

    await act(async () => result.current.clearSearch());
    expect(result.current.items).toHaveLength(10);
    expect(result.current.currentPage).toBe(1);
  });

  it("matches structured filters on preloaded rows tolerating type and case differences", async () => {
    const source: KeyValue[] = [
      { id: 1, name: "Alice", age: 30, active: true },
      { id: 2, name: "alice", age: 18, active: false },
      { id: 3, name: "Bob", age: 45, active: true },
    ];
    const { result } = renderHook(() =>
      useRgxList({ customSource: true, data: source })
    );
    await act(async () => result.current.refresh(true));

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "age", condition: "Equal", value: "30" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([1]);

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "age", condition: "Not Equal", value: "30" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([2, 3]);

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "name", condition: "Contains", value: "ALI" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([1, 2]);

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "name", condition: "Not Contains", value: "ALI" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([3]);

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "age", condition: "Greater Than", value: "25" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([1, 3]);

    await act(async () =>
      result.current.handleFilter({
        query: [{ index: "age", condition: "Less Than", value: "44" }],
      })
    );
    expect(result.current.items.map((item) => item["id"])).toEqual([1, 2]);
  });

  it("slices preloaded search results to the current page window", async () => {
    const source = fixture();
    const { result } = renderHook(() =>
      useRgxList({ customSource: true, data: source })
    );
    const filter: IFilterQuery = {
      query: [{ index: "name", condition: "Contains", value: "item-" }],
      sort: { value: "name", direction: "asc" as never },
    };
    await act(async () => result.current.handleFilter(filter));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.pages).toBe(2);
    expect(result.current.loadMoreData).toBe(true);

    await act(async () => result.current.handlePaginate(2));
    expect(result.current.items).toHaveLength(5);
    expect(result.current.loadMoreData).toBe(false);
  });

  it("pages preloaded data by limit in INFINITE mode without overlapping windows", async () => {
    const source = fixture();
    const { result } = renderHook(() =>
      useRgxList({ type: "infinite", customSource: true, data: source })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.loadMoreData).toBe(true);

    await act(async () => result.current.refresh(true));
    expect(result.current.items).toHaveLength(15);
    const ids = result.current.items.map((item) => item["id"]);
    expect(new Set(ids).size).toBe(15);
    expect(result.current.loadMoreData).toBe(false);
  });

  it("latches bookmark pagination and follows the live cursor afterwards", () => {
    const { result } = renderHook(() => useRgxList({}));
    act(() => result.current.getMoreData(undefined, "cursor-1"));
    expect(result.current.loadMoreData).toBe(true);

    act(() => result.current.getMoreData(999, "cursor-2"));
    expect(result.current.loadMoreData).toBe(true);

    act(() => result.current.getMoreData(999, ""));
    expect(result.current.loadMoreData).toBe(false);
  });

  it("parses a raw term into an or-chain condition across pk and indexes", () => {
    const { result } = renderHook(() =>
      useRgxList({ model: new ListHookFixtureModel({ name: "context" }) })
    );
    expect(result.current.pk).toBe("id");
    expect(result.current.pkType).toBe("Number");
    const condition = result.current.parseConditions("item-3");
    expect(condition).toBeInstanceOf(Condition);
    expect(condition).toBeDefined();
  });

  it("parses structured filter conditions with value coercion", () => {
    const { result } = renderHook(() =>
      useRgxList({ model: new ListHookFixtureModel({ name: "context" }) })
    );
    const condition = result.current.parseConditions({
      query: [
        { index: "id", condition: "Equal", value: "42" },
        { index: "name", condition: "Contains", value: "item" },
      ],
      sort: { value: "name", direction: "asc" as never },
    });
    expect(condition).toBeInstanceOf(Condition);
    expect(JSON.stringify(condition)).toContain("42");
    expect(JSON.stringify(condition)).toContain("item");
  });

  it("prepends created records to the rendered items", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    const created = new ListHookFixtureModel({ id: 99, name: "item-99" });
    await act(async () => result.current.handleCreate(created, 99));
    expect(result.current.items[0]).toEqual(
      expect.objectContaining({ id: 99, name: "item-99" })
    );
  });

  it("patches updated records in place", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    const updated = new ListHookFixtureModel({
      id: 15,
      name: "item-15-updated",
    });
    await act(async () => result.current.handleUpdate(updated, 15));
    const found = result.current.items.find((item) => item["id"] === 15);
    expect(found?.["name"]).toBe("item-15-updated");
    expect(result.current.items).toHaveLength(10);
  });

  it("removes deleted records and resets the search when the list empties", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    act(() => result.current.handleDelete(15));
    expect(result.current.items.some((item) => item["id"] === 15)).toBe(false);
    expect(result.current.items).toHaveLength(9);

    act(() => {
      [...result.current.items].forEach((item) =>
        result.current.handleDelete(item["id"] as number)
      );
    });
    expect(result.current.items).toEqual([]);
    expect(result.current.parseSearchValue()).toBe("");
    expect(result.current.currentPage).toBe(1);
    expect(result.current.lastPage).toBe(1);
    expect(result.current.searching).toBe(false);
  });

  it("routes repository observation events to the in-memory handlers", async () => {
    const { result } = renderHook(() => useRgxList({}));
    const createSpy = jest
      .spyOn(result.current, "handleCreate")
      .mockResolvedValue(undefined);
    const updateSpy = jest
      .spyOn(result.current, "handleUpdate")
      .mockResolvedValue(undefined);
    const deleteSpy = jest
      .spyOn(result.current, "handleDelete")
      .mockReturnValue(undefined);
    await result.current.handleObserveEvent({}, undefined, OperationKeys.CREATE, 1);
    await result.current.handleObserveEvent({}, undefined, OperationKeys.UPDATE, 1);
    await result.current.handleObserveEvent({}, undefined, OperationKeys.DELETE, 1);
    expect(createSpy).toHaveBeenCalled();
    expect(updateSpy).toHaveBeenCalled();
    expect(deleteSpy).toHaveBeenCalled();
  });

  it("registers its observer after the first fetch and routes observer payloads", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    const observeSpy = jest.spyOn(result.current.repository, "observe");
    await act(async () => result.current.refresh(true));
    expect(observeSpy).toHaveBeenCalledTimes(1);
    const observer = observeSpy.mock.calls[0][0] as {
      refresh: (...args: unknown[]) => Promise<void>;
    };
    const created = new ListHookFixtureModel({ id: 77, name: "item-77" });
    await act(async () =>
      observer.refresh(created, OperationKeys.CREATE, 77, created)
    );
    expect(result.current.items[0]).toEqual(
      expect.objectContaining({ id: 77, name: "item-77" })
    );
    await act(async () =>
      observer.refresh(created, OperationKeys.DELETE, 77, undefined)
    );
    expect(result.current.items.some((item) => item["id"] === 77)).toBe(false);
  });

  it("uses the live source over custom data, refreshes rendered rows, and unsubscribes on unmount", async () => {
    let records: KeyValue[] = [{ id: 1, name: "seeded" }];
    let notify = (): void => undefined;
    const unsubscribe = jest.fn();
    const source = {
      data: (): KeyValue[] => records,
      refresh: jest.fn((listener: () => void): (() => void) => {
        notify = listener;
        return unsubscribe;
      }),
    };
    const { result, unmount } = renderHook(() =>
      useRgxList({
        customSource: true,
        data: [{ id: 99, name: "custom" }],
        source,
      })
    );
    await act(async () => result.current.refresh(true));
    expect(source.refresh).toHaveBeenCalledTimes(1);
    expect(result.current.items.map((item) => item["name"])).toEqual([
      "seeded",
    ]);

    records = [{ id: 2, name: "updated" }];
    await act(async () => {
      notify();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.items.map((item) => item["name"])).toEqual([
      "updated",
    ]);

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("resets list state on destruction", async () => {
    const { result, unmount } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    expect(result.current.items.length).toBeGreaterThan(0);

    unmount();
    expect(result.current.items).toEqual([]);
    expect(result.current.pages).toBe(0);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.hasSearch).toBe(false);
  });

  it("filters through structured filter queries and restores the page on clear", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    await act(async () => result.current.handlePaginate(2));

    const filter: IFilterQuery = {
      query: [{ index: "name", condition: "Equal", value: "item-3" }],
      sort: { value: "name", direction: "asc" as never },
    };
    await act(async () => result.current.handleFilter(filter));
    expect(result.current.searching).toBe(true);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.items).toHaveLength(1);

    await act(async () => result.current.clearSearch());
    expect(result.current.searching).toBe(false);
    expect(result.current.currentPage).toBe(2);
    expect(result.current.items).toHaveLength(5);
  });

  it("loads the requested page through handlePaginate", async () => {
    const { result } = renderHook(() =>
      useRgxList({ modelName: "ListHookFixtureModel" })
    );
    await act(async () => result.current.refresh(true));
    await act(async () => result.current.handlePaginate(2));
    expect(result.current.currentPage).toBe(2);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.loadMoreData).toBe(false);
  });

  it("routes handleFilter and clearSearch through handleSearch", async () => {
    const { result } = renderHook(() => useRgxList({}));
    const searchSpy = jest
      .spyOn(result.current, "handleSearch")
      .mockResolvedValue(undefined);
    const filter: IFilterQuery = {
      query: [{ index: "name", condition: "Equal", value: "item-3" }],
      sort: { value: "name", direction: "asc" as never },
    };
    await result.current.handleFilter(filter);
    await result.current.clearSearch();
    expect(searchSpy).toHaveBeenCalledTimes(2);
    expect(searchSpy).toHaveBeenNthCalledWith(1, filter);
    expect(searchSpy).toHaveBeenNthCalledWith(2, undefined);
  });

  it("emits debounced item clicks", () => {
    jest.useFakeTimers();
    try {
      const node = fakeNode();
      const onClick = jest.fn();
      const { result } = renderHook(() =>
        useRgxList({ node, onClick })
      );
      void result.current.handleClick({ action: "select" });
      void result.current.handleClick({ action: "select" });
      expect(node.emit).not.toHaveBeenCalled();
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(node.emit).toHaveBeenCalledTimes(1);
      expect(node.emit).toHaveBeenCalledWith("clickEvent", {
        action: "select",
      });
      expect(onClick).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("emits refresh events with the rendered items", async () => {
    const node = fakeNode();
    const onRefresh = jest.fn();
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ListHookFixtureModel",
        node,
        onRefresh,
      })
    );
    await act(async () => result.current.refresh(true));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(onRefresh).toHaveBeenCalledWith(
      expect.objectContaining({
        name: ComponentEventNames.REFRESH,
        data: result.current.items,
      })
    );
    expect(node.emit).toHaveBeenCalledWith(
      "refreshEvent",
      expect.objectContaining({
        name: ComponentEventNames.REFRESH,
        data: result.current.items,
      })
    );
  });

  it("suppresses refresh events for modal children", async () => {
    const node = fakeNode();
    const onRefresh = jest.fn();
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ListHookFixtureModel",
        node,
        onRefresh,
        isModalChild: true,
      })
    );
    await act(async () => result.current.refresh(true));
    expect(onRefresh).not.toHaveBeenCalled();
    expect(node.emit).not.toHaveBeenCalledWith(
      "refreshEvent",
      expect.anything()
    );
  });

  it("tracks items by uid or primary key", () => {
    const { result } = renderHook(() => useRgxList({}));
    expect(result.current.trackItemFn(0, "primitive")).toBe("primitive-0");
    expect(result.current.trackItemFn(2, { uid: 7 })).toBe("7-2");

    const { result: withPk } = renderHook(() =>
      useRgxList({ model: new ListHookFixtureModel({ name: "context" }) })
    );
    expect(withPk.current.pk).toBe("id");
    expect(withPk.current.trackItemFn(1, { id: 42 })).toBe("42-1");
  });

  it("renders structured search values for display", () => {
    const { result: plain } = renderHook(() =>
      useRgxList({ searchValue: "term" })
    );
    expect(plain.current.parseSearchValue()).toBe("term");

    const { result } = renderHook(() =>
      useRgxList({
        searchValue: {
          query: [{ index: "name", condition: "Equal", value: "item-3" }],
          sort: { value: "name", direction: "asc" as never },
        },
      })
    );
    expect(result.current.parseSearchValue()).toBe("name Equal item-3");
  });

  const tableTransform = jest.fn(
    async (records: KeyValue[], api: IRgxList<ListHookFixtureModel>) => {
      void api;
      return records.map((record) => ({
        _data: record,
        "0": { prop: "name", value: record["name"], index: 0 },
        uid: { prop: "id", value: record["id"] },
      }));
    }
  );

  it("routes parseResult through transformResults and keeps the empty and default paths", async () => {
    tableTransform.mockClear();
    const records = [
      { id: 1, name: "a" },
      { id: 2, name: "b" },
    ];
    const { result } = renderHook(() =>
      useRgxList({
        transformResults: tableTransform,
        modelName: "ListHookFixtureModel",
      })
    );
    const parsed = await result.current.parseResult(records);
    expect(parsed).toEqual(
      records.map((record) => ({
        _data: record,
        "0": { prop: "name", value: record.name, index: 0 },
        uid: { prop: "id", value: record.id },
      }))
    );
    expect(tableTransform).toHaveBeenCalledTimes(1);
    expect(tableTransform.mock.calls[0][1]).toBe(result.current);
    expect(await result.current.parseResult([])).toEqual([]);
    expect(tableTransform).toHaveBeenCalledTimes(1);

    const { result: fallback } = renderHook(() =>
      useRgxList({ mapper: { title: "name" } })
    );
    const [mapped] = await fallback.current.parseResult([records[0]]);
    expect(mapped["title"]).toBe("a");
  });

  it("uses transformResults for fetched rows, created rows and updated rows", async () => {
    tableTransform.mockClear();
    const { result } = renderHook(() =>
      useRgxList({
        transformResults: tableTransform,
        modelName: "ListHookFixtureModel",
      })
    );
    const mapSpy = jest.spyOn(result.current, "mapResults");
    jest.spyOn(result.current, "page").mockResolvedValue({
      records: [
        { id: 1, name: "item-1" },
        { id: 2, name: "item-2" },
      ],
      total: 2,
    } as never);
    await act(async () => result.current.refresh(true));
    expect(result.current.items.map((item) => item["0"]["value"])).toEqual([
      "item-1",
      "item-2",
    ]);
    expect(tableTransform).toHaveBeenCalledTimes(1);

    const created = new ListHookFixtureModel({ id: 9, name: "item-9" });
    await act(async () => result.current.handleCreate(created, 9));
    expect(result.current.items[0]).toEqual({
      _data: created,
      "0": { prop: "name", value: "item-9", index: 0 },
      uid: { prop: "id", value: 9 },
    });

    const updated = new ListHookFixtureModel({ id: 2, name: "item-2-updated" });
    await act(async () => result.current.handleUpdate(updated, 2));
    const row = result.current.items.find(
      (item) => item["uid"]["value"] === 2
    );
    expect(row?.["0"]["value"]).toBe("item-2-updated");
    expect(tableTransform).toHaveBeenCalledTimes(3);
    expect(mapSpy).not.toHaveBeenCalled();
  });
});
