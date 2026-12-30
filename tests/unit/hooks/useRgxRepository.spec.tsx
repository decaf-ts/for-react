/**
 * @module tests/unit/hooks/useRgxRepository.spec
 * @description useRgxRepository hook repository resolution, paging, query, observation and
 * initialization specs (S3).
 */
import { act, renderHook } from "@testing-library/react";
import { Condition, OrderDirection, pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository, KeyValue } from "../../../src/lib/engine/types";
import { CrudOperationRoles } from "../../../src/lib/utils/constants";
import { useRgxRepository } from "../../../src/lib/hooks/useRgxRepository";

@model()
class RepositoryHookRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<RepositoryHookRecord> = {}) {
    super(args);
  }
}

@model()
class RepositoryHookSecondRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<RepositoryHookSecondRecord> = {}) {
    super(args);
  }
}

describe("useRgxRepository", () => {
  let repository: DecafRepository<RepositoryHookRecord>;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "repository-hook-spec",
    });
    repository = getModelAndRepository("RepositoryHookRecord")!
      .repository as DecafRepository<RepositoryHookRecord>;
    for (let i = 1; i <= 15; i++) {
      await repository.create(
        new RepositoryHookRecord({ id: i, name: `item-${i}` })
      );
    }
  });

  it("applies the repository option defaults", () => {
    const { result } = renderHook(() => useRgxRepository({}));
    expect(result.current.repository).toBeUndefined();
    expect(result.current.model).toBeUndefined();
    expect(result.current.modelName).toBeUndefined();
    expect(result.current.data).toBeUndefined();
    expect(result.current.queryResult).toEqual([]);
    expect(result.current.modelId).toBe("");
    expect(result.current.pk).toBe("");
    expect(result.current.pkType).toBe("");
    expect(result.current.indexes).toEqual([]);
    expect(result.current.operations).toEqual(CrudOperationRoles);
    expect(result.current.isModalChild).toBe(false);
  });

  it("resolves the repository context and model metadata from the model", () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "context" }) })
    );
    expect(result.current.repository).toBeDefined();
    expect(result.current.repository.class).toBe(RepositoryHookRecord);
    expect(result.current.pk).toBe("id");
    expect(result.current.pkType).toBe("Number");
    expect(result.current.indexes).toEqual(["id"]);
  });

  it("keeps the explicitly assigned repository context untouched", () => {
    const { result } = renderHook(() =>
      useRgxRepository({ repository })
    );
    expect(result.current.repository).toBe(repository);
  });

  it("does not overwrite an explicit context when a model is set afterwards", () => {
    const { result } = renderHook(() =>
      useRgxRepository({ repository })
    );
    act(() => {
      result.current.setModel(
        new RepositoryHookRecord({ id: 1, name: "explicit" })
      );
    });
    expect(result.current.repository).toBe(repository);
    expect(result.current.pk).toBe("");
  });

  it("resolves a new repository when the model identity changes", () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ id: 1 }) })
    );
    const first = result.current.repository;
    expect(first.class).toBe(RepositoryHookRecord);
    act(() => {
      result.current.setModel(new RepositoryHookSecondRecord({ id: 2 }));
    });
    const second = result.current.repository;
    expect(second.class).toBe(RepositoryHookSecondRecord);
    expect(second).not.toBe(first);
  });

  it("returns the requested page with normalized pagination markers", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "page" }) })
    );
    const first = await act(async () => result.current.page(1));
    expect(first.records).toHaveLength(10);
    expect(first.total).toBe(15);

    const second = await act(async () => result.current.page(2));
    expect(second.records).toHaveLength(5);
    expect(second.total).toBe(15);
  });

  it("reuses the paginator across pages so cursors keep their position", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "reuse" }) })
    );
    const paginateSpy = jest.spyOn(result.current, "paginate");
    const first = await act(async () => result.current.page(1));
    const second = await act(async () => result.current.page(2));

    expect(paginateSpy).toHaveBeenCalledTimes(1);
    const firstIds = first.records.map((record) => record.id);
    const secondIds = second.records.map((record) => record.id);
    expect(
      secondIds.some((id) => firstIds.includes(id))
    ).toBe(false);
  });

  it("rebuilds the paginator when limit or sort direction changes", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "rebuild" }) })
    );
    const spy = jest.spyOn(result.current, "paginate");
    await act(async () => result.current.page(1));
    await act(async () => result.current.page(2));
    expect(spy).toHaveBeenCalledTimes(1);

    const smaller = await act(async () => result.current.page(1, 5));
    expect(smaller.records).toHaveLength(5);
    expect(spy).toHaveBeenCalledTimes(2);

    await act(async () =>
      result.current.page(1, 5, OrderDirection.ASC)
    );
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith(5, OrderDirection.ASC);
  });

  it("reads a filtered page through the query API without touching the cached paginator", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "filtered" }) })
    );
    const unfiltered = await act(async () => result.current.page(1));
    expect(unfiltered.records).toHaveLength(10);

    const filtered = await act(async () =>
      result.current.page(
        1,
        10,
        OrderDirection.ASC,
        Condition.attribute<RepositoryHookRecord>(
          "name" as keyof RepositoryHookRecord
        ).eq("item-3") as never,
        "name" as keyof RepositoryHookRecord
      )
    );
    expect(filtered.records).toHaveLength(1);
    expect(filtered.total).toBe(1);
    expect(filtered.bookmark).toBeUndefined();

    const restored = await act(async () => result.current.page(1));
    expect(restored.records).toHaveLength(10);
  });

  it("builds conditions from filter filterBy pk and numeric model ids", () => {
    const filter = Condition.attribute<RepositoryHookRecord>(
      "name" as keyof RepositoryHookRecord
    );
    const eqSpy = jest.spyOn(filter, "eq");
    const { result: filterResult } = renderHook(() =>
      useRgxRepository({
        repository,
        filter: filter as never,
        modelId: "named",
      })
    );
    const filtered = filterResult.current.buildCondition() as unknown as KeyValue;
    expect(eqSpy).toHaveBeenCalledWith("named");
    expect(filtered["attr1"]).toBe("name");
    expect(filtered["comparison"]).toBe("named");

    const { result: byName } = renderHook(() =>
      useRgxRepository({ repository, filterBy: "name", modelId: "A" })
    );
    expect(byName.current.buildCondition() as unknown as KeyValue).toMatchObject({
      attr1: "name",
      comparison: "A",
    });

    const { result: numeric } = renderHook(() =>
      useRgxRepository({
        model: new RepositoryHookRecord({ name: "numeric" }),
        modelId: "42",
      })
    );
    expect(numeric.current.pk).toBe("id");
    expect(numeric.current.pkType).toBe("Number");
    expect(numeric.current.buildCondition() as unknown as KeyValue).toMatchObject({
      attr1: "id",
      comparison: 42,
    });

    const { result: noRepo } = renderHook(() =>
      useRgxRepository({ filterBy: "name", modelId: "42" })
    );
    expect(noRepo.current.buildCondition() as unknown as KeyValue).toMatchObject({
      attr1: "name",
      comparison: null,
    });
  });

  it("reads deletes and queries with error-tolerant fallbacks", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({ model: new RepositoryHookRecord({ name: "ops" }) })
    );
    const hookRepository = result.current.repository;
    const read = await act(async () => result.current.read(1));
    expect(read).toMatchObject({ id: 1, name: "item-1" });

    const querySpy = jest
      .spyOn(hookRepository, "query")
      .mockRejectedValueOnce(new Error("query failed"));
    const empty = await act(async () => result.current.query());
    expect(empty).toEqual([]);
    querySpy.mockRestore();

    await hookRepository.create(
      new RepositoryHookRecord({ id: 901, name: "delete single" })
    );
    await hookRepository.create(
      new RepositoryHookRecord({ id: 902, name: "delete model one" })
    );
    await hookRepository.create(
      new RepositoryHookRecord({ id: 903, name: "delete model two" })
    );
    await act(async () => result.current.delete(901, "id"));
    await expect(hookRepository.read(901)).rejects.toThrow();

    await act(async () =>
      result.current.delete(
        [
          new RepositoryHookRecord({ id: 902, name: "delete model one" }),
          new RepositoryHookRecord({ id: 903, name: "delete model two" }),
        ],
        "id"
      )
    );
    await expect(hookRepository.read(902)).rejects.toThrow();
    await expect(hookRepository.read(903)).rejects.toThrow();

    await hookRepository.create(
      new RepositoryHookRecord({ id: 904, name: "delete key one" })
    );
    await hookRepository.create(
      new RepositoryHookRecord({ id: 905, name: "delete key two" })
    );
    await act(async () => result.current.delete([904, 905], "id"));
    await expect(hookRepository.read(904)).rejects.toThrow();
    await expect(hookRepository.read(905)).rejects.toThrow();
  });

  it("paginates with the ordered paginator chain", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({
        model: new RepositoryHookRecord({ name: "paginate" }),
        sortBy: "id",
        sortDirection: OrderDirection.ASC,
      })
    );
    const selectSpy = jest.spyOn(result.current.repository, "select");
    const paginator = await result.current.paginate(5);
    expect(selectSpy).toHaveBeenCalled();
    const page = await paginator.page(1);
    expect(page).toHaveLength(5);
    expect((page[0] as RepositoryHookRecord).id).toBe(1);
    expect((page[4] as RepositoryHookRecord).id).toBe(5);
  });

  it("coerces numeric and bigint primary key values", () => {
    const { result } = renderHook(() => useRgxRepository({}));
    expect(result.current.parsePkValue("42", "Number")).toBe(42);
    expect(result.current.parsePkValue("42", "BigInt")).toBe(42);
    expect(result.current.parsePkValue("abc", "String")).toBe("abc");
  });

  it("starts observation after a repository exists and debounces non-create events", async () => {
    const { result } = renderHook(() => useRgxRepository({}));
    result.current.observe();

    act(() => {
      result.current.setModel(
        new RepositoryHookRecord({ id: 1, name: "observe" })
      );
    });
    const observeSpy = jest.spyOn(result.current.repository, "observe");
    result.current.observe();
    expect(observeSpy).toHaveBeenCalledTimes(1);

    const observeEventSpy = jest
      .spyOn(result.current, "handleObserveEvent")
      .mockResolvedValue(undefined);
    jest.useFakeTimers();
    try {
      await act(async () => {
        await result.current.handleRepositoryRefresh(
          undefined,
          OperationKeys.UPDATE,
          1,
          { id: 1 }
        );
      });
      expect(observeEventSpy).not.toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(100);
      });
      expect(observeEventSpy).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current.handleRepositoryRefresh(
          undefined,
          OperationKeys.CREATE,
          2,
          { id: 2 }
        );
      });
      expect(observeEventSpy).toHaveBeenCalledTimes(2);

      await act(async () => {
        await result.current.handleRepositoryRefresh(
          undefined,
          OperationKeys.DELETE,
          3,
          { id: 3 }
        );
      });
      expect(observeEventSpy).toHaveBeenCalledTimes(3);
    } finally {
      jest.useRealTimers();
      observeEventSpy.mockRestore();
      observeSpy.mockRestore();
    }
  });

  it("registers its observer once and detaches it on unmount", () => {
    const { result, unmount } = renderHook(() =>
      useRgxRepository({ repository })
    );
    const observeSpy = jest.spyOn(result.current.repository, "observe");
    const unObserveSpy = jest.spyOn(result.current.repository, "unObserve");
    act(() => result.current.observe());
    act(() => result.current.observe());
    expect(observeSpy).toHaveBeenCalledTimes(1);
    const observer = observeSpy.mock.calls[0][0];

    unmount();
    expect(unObserveSpy).toHaveBeenCalledWith(observer);
    observeSpy.mockRestore();
    unObserveSpy.mockRestore();
  });

  it("initializes from the filter and refreshes with a built model", async () => {
    const filter = Condition.attribute<RepositoryHookRecord>(
      "id" as keyof RepositoryHookRecord
    );
    const { result } = renderHook(() =>
      useRgxRepository({
        model: new RepositoryHookRecord({ name: "filter-empty" }),
        filter: filter as never,
        modelId: "",
      })
    );
    await act(async () => result.current.initialize());
    expect(result.current.data).toEqual([]);

    const { result: filtered } = renderHook(() =>
      useRgxRepository({
        model: new RepositoryHookRecord({ name: "filter-value" }),
        filter: Condition.attribute<RepositoryHookRecord>(
          "id" as keyof RepositoryHookRecord
        ) as never,
        modelId: 3,
      })
    );
    await act(async () => filtered.current.initialize());
    const data = filtered.current.data as RepositoryHookRecord[];
    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ id: 3, name: "item-3" });

    const { result: refreshed } = renderHook(() =>
      useRgxRepository({
        model: new RepositoryHookRecord({ id: 1, name: "refresh-base" }),
        modelName: "RepositoryHookRecord",
      })
    );
    const observeSpy = jest.spyOn(refreshed.current.repository, "observe");
    await act(async () =>
      refreshed.current.refresh(
        new RepositoryHookRecord({ id: 5, name: "refreshed" })
      )
    );
    expect(refreshed.current.model).toBeInstanceOf(RepositoryHookRecord);
    expect(refreshed.current.data).toMatchObject({ id: 5, name: "refreshed" });
    expect(observeSpy).toHaveBeenCalled();
    observeSpy.mockRestore();
  });

  it("re-resolves the repository when the model option changes after mount", () => {
    const { result, rerender } = renderHook(
      ({ model }: { model?: string }) => useRgxRepository({ model }),
      { initialProps: { model: undefined as string | undefined } }
    );
    expect(result.current.repository).toBeUndefined();
    rerender({ model: "RepositoryHookSecondRecord" });
    expect(result.current.repository).toBeDefined();
    expect(result.current.repository.class).toBe(RepositoryHookSecondRecord);
    rerender({ model: undefined });
    expect(result.current.repository).toBeUndefined();
  });
});