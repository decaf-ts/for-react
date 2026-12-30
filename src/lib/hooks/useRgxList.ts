/**
 * @module lib/hooks/useRgxList
 * @description List-aware React hook for Decaf model-backed components.
 * @summary Ports the reference headless list directive over React state and node events. Composes
 * {@link useRgxRepository} and adds paged and infinite fetching from a repository, preloaded data
 * or a live snapshot source, search and structured filter handling, result mapping, pagination
 * bookkeeping (including bookmark/cursor paginators) and in-memory create/update/delete reactions
 * to repository observation events.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Condition, type AttributeOption, type OrderDirection } from "@decaf-ts/core";
import {
  OperationKeys,
  type CrudOperations,
  type PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import { Metadata, type Constructor } from "@decaf-ts/decoration";
import { Model, Primitives } from "@decaf-ts/decorator-validation";
import { escapeRegExp } from "@decaf-ts/logging";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { ComponentEventNames, ListComponentsTypes } from "../engine/constants.js";
import { getLogger } from "../for-react-common.js";
import type {
  IFilterQuery,
  IPaginationCustomEvent,
} from "../engine/interfaces.js";
import { RgxRenderingEngine } from "../engine/RgxRenderingEngine.js";
import type { KeyValue, MapperEntry } from "../engine/types.js";
import { CrudOperationRoles } from "../utils/constants.js";
import { getByPath, itemMapper, mapperProperty } from "../utils/helpers.js";
import {
  useRgxRepository,
  type IRgxRepository,
  type IRgxRepositoryOptions,
  type RepositoryObserverPayload,
} from "./useRgxRepository.js";

const listLogger = getLogger("useRgxList");
const mapResultsLogger = listLogger.for("mapResults");
const deriveLogger = listLogger.for("deriveListMetadata");
const fetchLogger = listLogger.for("getFromModel");

/**
 * @description Live snapshot source exposing the current records and a change subscription.
 * @summary Seeds the list preloaded data and replaces it on every subscription notification; a
 * notification also refreshes the rendered items. Takes precedence over `customSource` and
 * repository fetching.
 * @interface IListSnapshotSource
 * @memberOf module:for-react
 */
export interface IListSnapshotSource {
  /** @description Returns the current records of the source. */
  data(): KeyValue[];
  /** @description Subscribes to source changes and returns the unsubscribe callback. */
  refresh(listener: () => void): () => void;
}

/**
 * @description Options accepted by {@link useRgxList}.
 * @summary Extends the repository options with the list item metadata, display mode, loading
 * flag, data source configuration, mapper and the optional result transform override.
 * @interface IRgxListOptions
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxListOptions<M extends Model>
  extends IRgxRepositoryOptions<M> {
  item?: KeyValue;
  type?: "infinite" | "paginated";
  loadMoreData?: boolean;
  customSource?: boolean;
  source?: IListSnapshotSource;
  data?: KeyValue[];
  mapper?: KeyValue | UIFunctionLike;
  /**
   * @description Replaces {@link IRgxList.mapResults} for results parsed, created and updated by
   * the hook, receiving the raw records and the hook surface.
   * @summary Used by tables to build cell-structured rows `{ _data, "<index>": { prop, value,
   * index }, uid }`; when omitted the hook maps results through `mapResults` as before.
   */
  transformResults?: (
    records: KeyValue[],
    api: IRgxList<M>
  ) => Promise<KeyValue[]>;
}

/**
 * @description Result returned by {@link useRgxList}.
 * @summary Extends the repository hook surface with the rendered items, pagination and search
 * state, effective operations and mapper, and the list fetch, mapping, observation, search and
 * click methods.
 * @interface IRgxList
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxList<M extends Model> extends IRgxRepository<M> {
  item: KeyValue;
  refreshing: boolean;
  items: KeyValue[];
  pages: number;
  currentPage: number;
  lastPage: number;
  searching: boolean;
  loadMoreData: boolean;
  bookMarkPagination: boolean;
  nextBookmark: string;
  hasSearch: boolean;
  effectiveOperations: CrudOperations[];
  effectiveMapper: KeyValue | UIFunctionLike | undefined;
  refresh(force?: boolean): Promise<void>;
  getFromModel(force?: boolean): Promise<KeyValue[]>;
  getFromRequest(force?: boolean): Promise<KeyValue[]>;
  parseResult(result: KeyValue[]): Promise<KeyValue[]>;
  getMoreData(total?: number, bookmark?: string): void;
  parseConditions(value: string | number | IFilterQuery): Condition<M>;
  mapResults(data: KeyValue[]): Promise<KeyValue[]>;
  handleObserveEvent(
    data?: unknown,
    constructor?: UIFunctionLike,
    event?: OperationKeys,
    uid?: string | number
  ): Promise<void>;
  handleCreate(model: M, uid: PrimaryKeyType): Promise<void>;
  handleUpdate(model: M, uid: PrimaryKeyType): Promise<void>;
  handleDelete(modelId: PrimaryKeyType, pk?: string): void;
  handleSearch(rawValue?: string | IFilterQuery | CustomEvent): Promise<void>;
  handleFilter(value?: IFilterQuery): Promise<void>;
  clearSearch(): Promise<void>;
  handlePaginate(event: IPaginationCustomEvent | number): Promise<void>;
  handleClick(event: unknown): Promise<void>;
  refreshEventEmit(data?: KeyValue[]): void;
  trackItemFn(index: number, item: KeyValue | string | number): string | number;
  parseSearchValue(): string;
}

interface ListState {
  data: KeyValue[];
  items: KeyValue[];
  currentPage: number;
  pages: number;
  lastPage: number;
  searching: boolean;
  loadMoreData: boolean;
  bookMarkPagination: boolean;
  nextBookmark: string;
  refreshing: boolean;
  searchValue?: string | IFilterQuery;
  item: KeyValue;
  derivedMapper?: KeyValue | UIFunctionLike;
  derivedTag?: string;
}

function createInitialListState(options: IRgxListOptions<Model>): ListState {
  return {
    data: Array.isArray(options.data) ? [...options.data] : [],
    items: [],
    currentPage: 1,
    pages: 0,
    lastPage: 1,
    searching: false,
    loadMoreData: options.loadMoreData ?? true,
    bookMarkPagination: false,
    nextBookmark: "",
    refreshing: false,
    searchValue: options.searchValue,
    item: { tag: "", ...(options.item ?? {}) },
    derivedMapper: undefined,
    derivedTag: undefined,
  };
}

/**
 * @description React hook replacing the reference headless list directive.
 * @summary Derives list item metadata from the model decorations, owns the items, pagination and
 * search state, fetches from the repository, preloaded data or a live source, maps results,
 * handles clicks with a 100 ms debounce and reacts to repository observation events.
 * @template M - Model type handled by the hook.
 * @param {IRgxListOptions<M>} [options={}] - List and repository options and callbacks.
 * @return {IRgxList<M>} The list hook surface.
 * @memberOf module:for-react
 */
export function useRgxList<M extends Model = Model>(
  options: IRgxListOptions<M> = {}
): IRgxList<M> {
  const repo = useRgxRepository<M>(options);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick((value) => value + 1), []);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const repoRef = useRef(repo);
  repoRef.current = repo;
  const stateRef = useRef<ListState>(
    createInitialListState(options as IRgxListOptions<Model>)
  );
  const apiRef = useRef<IRgxList<M>>(undefined as never);
  const observerRef = useRef<unknown>(undefined);
  const unsubscribeRef = useRef<(() => void) | undefined>(undefined);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const pendingClickRef = useRef<unknown>(undefined);

  const hasSearchValue = useCallback((): boolean => {
    const value = stateRef.current.searchValue;
    return typeof value === "string" ? value.length > 0 : !!value;
  }, []);

  const effectiveOperationsValue = useCallback((): CrudOperations[] => {
    const opts = optionsRef.current;
    const operations = opts.operations ?? CrudOperationRoles;
    const currentRepo = repoRef.current;
    const source = currentRepo.model ?? currentRepo.modelName;
    const support = source
      ? RgxRenderingEngine.modelSupport(source as Model | string)
      : undefined;
    return support?.form === false
      ? operations.filter((operation) => operation === OperationKeys.READ)
      : operations;
  }, []);

  const effectiveMapperValue = useCallback(():
    | KeyValue
    | UIFunctionLike
    | undefined => {
    return (
      optionsRef.current.mapper ?? stateRef.current.derivedMapper ?? undefined
    );
  }, []);

  const itemValue = useCallback((): KeyValue => {
    return {
      ...stateRef.current.item,
      ...(optionsRef.current.item ?? {}),
    };
  }, []);

  const deriveListMetadata = useCallback(
    (source: Model | string): void => {
      const state = stateRef.current;
      const metadata = RgxRenderingEngine.toItemDefinition(source);
      if (!metadata) {
        state.derivedMapper = undefined;
        deriveLogger.debug(
          `Model ${String(source)} is not registered; list metadata not derived.`
        );
        return;
      }
      state.derivedMapper = metadata.mapper;
      const opts = optionsRef.current;
      const explicitItem = opts.item;
      const explicitTag =
        explicitItem && typeof explicitItem["tag"] === "string"
          ? `${explicitItem["tag"]}`
          : "";
      const currentTag = `${state.item?.["tag"] ?? ""}`;
      if (
        metadata.tag?.length &&
        (!explicitTag && (!currentTag || currentTag === state.derivedTag))
      ) {
        state.item = { ...state.item, tag: metadata.tag };
      }
      state.derivedTag = metadata.tag?.length ? metadata.tag : undefined;
      const mapper = opts.mapper ?? metadata.mapper;
      if (mapper && !state.item?.["mapper"]) {
        state.item = { ...state.item, mapper };
      }
    },
    []
  );

  const metadataTypeOf = useCallback((index: keyof M): string => {
    try {
      const currentRepo = repoRef.current;
      const source = currentRepo.model ?? currentRepo.modelName ?? "";
      const original = Model.get(
        typeof source === "string" ? source : (source as Model)?.constructor.name
      );
      if (!original) return "";
      return `${Metadata.type(original as Constructor<M>, index as string)?.name ?? ""}`.toLocaleLowerCase();
    } catch (error: unknown) {
      listLogger
        .for("metadataTypeOf")
        .info((error as Error)?.message || String(error));
      return "";
    }
  }, []);

  const resolveUid = useCallback((uid: unknown): string | number => {
    if (typeof uid === "string" || typeof uid === "number") return uid;
    return ((uid as KeyValue | undefined)?.["value"] ?? "") as string | number;
  }, []);

  const getMoreData = useCallback(
    (total?: number, bookmark?: string): void => {
      const state = stateRef.current;
      const opts = optionsRef.current;
      const limit = opts.limit ?? 10;
      state.nextBookmark = bookmark ?? "";
      const latch = (): void => {
        state.loadMoreData = !!bookmark?.length;
        rerender();
      };
      if (state.bookMarkPagination) {
        latch();
        return;
      }
      if ((opts.type ?? ListComponentsTypes.PAGINATED) === ListComponentsTypes.INFINITE) {
        if (total === undefined) {
          latch();
          return;
        }
        state.pages = Math.ceil(total / limit);
        state.loadMoreData = state.currentPage < state.pages && total > limit;
        rerender();
      } else if (total === undefined) {
        state.bookMarkPagination = true;
        latch();
      } else {
        const pages = Math.ceil(total / limit);
        state.pages = pages;
        state.loadMoreData = state.currentPage < pages;
        rerender();
      }
    },
    [rerender]
  );

  const parseConditions = useCallback(
    (value: string | number | IFilterQuery): Condition<M> => {
      const currentRepo = repoRef.current;
      const pk = currentRepo.pk;
      let condition: Condition<M>;
      if (typeof value === "string" || typeof value === "number") {
        const term =
          typeof value === "string" &&
          `${currentRepo.pkType}`.toLocaleLowerCase() !== "number"
            ? value
            : Number(value);
        condition = Condition.attribute<M>(pk as keyof M).eq(
          term as PrimaryKeyType
        );
        for (const index of currentRepo.indexes as (keyof M)[]) {
          if (index === pk) continue;
          const type = metadataTypeOf(index);
          let orCondition: Condition<M>;
          if (
            [Primitives.NUMBER, Primitives.BIGINT].includes(type as Primitives)
          ) {
            orCondition = Condition.attribute<M>(index).eq(Number(value));
          } else if (type === "date") {
            orCondition = Condition.attribute<M>(index).eq(new Date(`${value}`));
          } else {
            orCondition = Condition.attribute<M>(index).regexp(
              escapeRegExp(`${value}`)
            );
          }
          condition = condition.or(orCondition);
        }
        return condition;
      }
      const { query } = value as IFilterQuery;
      condition = Condition.attribute<M>(pk as keyof M).dif(
        "null" as unknown as PrimaryKeyType
      );
      if (query?.length) {
        condition = undefined as unknown as Condition<M>;
      }
      (query || []).forEach((item) => {
        const index = item.index as keyof M;
        let val = item.value as string | number | Date;
        const type = metadataTypeOf(index);
        if ([Primitives.NUMBER, Primitives.BIGINT].includes(type as Primitives)) {
          val = Number(val);
        }
        if (type === "date") {
          val = new Date(`${val}`);
        }
        let orCondition: Condition<M>;
        switch (item.condition) {
          case "Equal":
            orCondition = Condition.attribute<M>(index).eq(val as PrimaryKeyType);
            break;
          case "Not Equal":
            orCondition = Condition.attribute<M>(index).dif(val as PrimaryKeyType);
            break;
          case "Not Contains":
            orCondition = Condition.attribute<M>(index).dif(val as PrimaryKeyType);
            break;
          case "Contains":
            orCondition = Condition.attribute<M>(index).eq(val as PrimaryKeyType);
            break;
          case "Greater Than":
            orCondition = Condition.attribute<M>(index).gte(val);
            break;
          case "Less Than":
            orCondition = Condition.attribute<M>(index).lte(val);
            break;
          default:
            orCondition = Condition.attribute<M>(index).regexp(
              escapeRegExp(`${val}`)
            );
        }
        condition = (!condition ? orCondition : condition.and(orCondition)) as Condition<M>;
      });
      return condition as Condition<M>;
    },
    [metadataTypeOf]
  );

  const mapResults = useCallback(
    async (data: KeyValue[]): Promise<KeyValue[]> => {
      if (!data || !data.length) return [];
      const opts = optionsRef.current;
      const currentRepo = repoRef.current;
      const mapper = opts.mapper;
      const source = currentRepo.model ?? currentRepo.modelName;
      const effectiveMapper =
        effectiveMapperValue() ??
        (source
          ? RgxRenderingEngine.toItemDefinition(source as Model | string)?.mapper
          : undefined);
      const hasValueParser =
        !!effectiveMapper &&
        typeof effectiveMapper !== "function" &&
        Object.values(effectiveMapper).some(
          (entry) =>
            typeof entry === "object" &&
            entry !== null &&
            typeof (
              entry as { valueParserFn?: (...args: any[]) => any }
            ).valueParserFn === "function"
        );
      if (
        !hasValueParser &&
        (!mapper || (typeof mapper !== "function" && !Object.keys(mapper).length))
      ) {
        return data;
      }
      const props: KeyValue = {
        operations: effectiveOperationsValue(),
        ...itemValue(),
      };
      const pk = currentRepo.pk;
      const isModalChild = opts.isModalChild ?? currentRepo.isModalChild;
      if (hasValueParser && effectiveMapper && typeof effectiveMapper !== "function") {
        return Promise.all(
          data.map(async (record) => {
            const mapped = itemMapper(record, effectiveMapper as KeyValue, props);
            for (const [slot, entry] of Object.entries(effectiveMapper)) {
              if (
                typeof entry !== "object" ||
                entry === null ||
                typeof (
                  entry as { valueParserFn?: (...args: any[]) => any }
                ).valueParserFn !== "function"
              )
                continue;
              const property = mapperProperty(entry as MapperEntry, slot) as string;
              const rawValue = property.includes(".")
                ? getByPath(record, property)
                : record[property];
              try {
                mapped[slot] = await (
                  entry as { valueParserFn: (...args: any[]) => any }
                ).valueParserFn(apiRef.current, property, rawValue, record);
              } catch (error: unknown) {
                mapped[slot] = rawValue;
                const detail =
                  error instanceof Error ? error.message : String(error);
                mapResultsLogger.warn(
                  `List value parser failed for ${property}: ${detail}`
                );
              }
            }
            return { ...mapped, pk, model: record, isModalChild };
          })
        );
      }
      if (typeof mapper === "function") {
        return Promise.all(
          data.map(async (record) => ({
            item: (await (mapper as UIFunctionLike)(record)) as KeyValue,
            model: record,
            pk,
            isModalChild,
          }))
        );
      }
      return data.reduce((accum: KeyValue[], record) => {
        accum.push({
          ...itemMapper(record, mapper as KeyValue, props),
          pk,
          model: record,
          isModalChild,
        });
        return accum;
      }, []);
    },
    [effectiveMapperValue, effectiveOperationsValue, itemValue]
  );

  /**
   * @description Routes raw records through the optional `transformResults` override or the
   * default `mapResults` mapping.
   * @param {KeyValue[]} records - Raw records to resolve.
   * @return {Promise<KeyValue[]>} The resolved renderable entries.
   */
  const resolveResults = useCallback(
    async (records: KeyValue[]): Promise<KeyValue[]> => {
      const transform = optionsRef.current.transformResults;
      if (transform) {
        return transform(records, apiRef.current);
      }
      return apiRef.current.mapResults(records);
    },
    []
  );

  const parseResult = useCallback(
    async (result: KeyValue[]): Promise<KeyValue[]> => {
      if (!result || !result.length) return [];
      return resolveResults(result);
    },
    [resolveResults]
  );

  const matchesFilterQuery = useCallback(
    (item: KeyValue, filterQuery: IFilterQuery): boolean => {
      return (filterQuery.query || []).every((entry) => {
        const value = item[entry.index as string];
        const target = entry.value;
        const looseEquals = (left: unknown, right: unknown): boolean => {
          if (left == null || right == null) return left === right;
          return String(left) === String(right);
        };
        switch (entry.condition) {
          case "Equal":
            return looseEquals(value, target);
          case "Not Equal":
            return !looseEquals(value, target);
          case "Contains":
            return `${value}`.toLowerCase().includes(`${target}`.toLowerCase());
          case "Not Contains":
            return !`${value}`.toLowerCase().includes(`${target}`.toLowerCase());
          case "Greater Than":
            return (value as unknown as number) >= (target as unknown as number);
          case "Less Than":
            return (value as unknown as number) <= (target as unknown as number);
          default:
            return `${value}`.includes(`${target}`);
        }
      });
    },
    []
  );

  const getFromRequest = useCallback(
    async (force: boolean = false): Promise<KeyValue[]> => {
      void force;
      const state = stateRef.current;
      const opts = optionsRef.current;
      const limit = opts.limit ?? 10;
      const start = opts.start ?? 0;
      const source = [...(state.data || [])];
      if (!source.length) {
        state.items = [];
        rerender();
        return [];
      }
      const search = state.searchValue;
      const isInfinite =
        (opts.type ?? ListComponentsTypes.PAGINATED) ===
        ListComponentsTypes.INFINITE;
      let request: KeyValue[];
      let total: number;
      if (hasSearchValue() && typeof search === "string") {
        const term = search.toLowerCase();
        request = source.filter((item) =>
          Object.values(item).some(
            (value) =>
              typeof value !== "boolean" &&
              `${value}`.toLowerCase().includes(term)
          )
        );
        total = request.length;
      } else if (hasSearchValue() && !!(search as IFilterQuery)?.query?.length) {
        request = source.filter((item) =>
          matchesFilterQuery(item, search as IFilterQuery)
        );
        total = request.length;
      } else {
        const offset =
          state.currentPage > 1 ? (state.currentPage - 1) * limit : start;
        request = source.slice(offset, offset + limit);
        total = source.length;
      }
      if (hasSearchValue()) {
        const offset =
          state.currentPage > 1 ? (state.currentPage - 1) * limit : start;
        request = request.slice(offset, offset + limit);
      }
      request = await apiRef.current.parseResult(request);
      apiRef.current.getMoreData(total);
      const list =
        isInfinite && !hasSearchValue()
          ? [...state.items, ...request]
          : [...request];
      state.items = list;
      if (hasSearchValue() && total <= limit) {
        state.loadMoreData = false;
      }
      rerender();
      return list;
    },
    [hasSearchValue, matchesFilterQuery, rerender]
  );

  const getFromModel = useCallback(
    async (force: boolean = false): Promise<KeyValue[]> => {
      const state = stateRef.current;
      const opts = optionsRef.current;
      const currentRepo = repoRef.current;
      const limit = opts.limit ?? 10;
      const isInfinite =
        (opts.type ?? ListComponentsTypes.PAGINATED) ===
        ListComponentsTypes.INFINITE;
      const hasModelSource =
        !opts.source &&
        !opts.customSource &&
        !!(currentRepo.model || currentRepo.modelName || currentRepo.repository);
      if (!hasModelSource) {
        return apiRef.current.getFromRequest(force);
      }
      let request: KeyValue[] = [];
      if (!state.items.length || force || hasSearchValue()) {
        try {
          if (!hasSearchValue()) {
            if (!isInfinite) state.data = [];
            const pageResult = await apiRef.current.page(state.currentPage);
            request = await apiRef.current.parseResult(
              pageResult.records as KeyValue[]
            );
            apiRef.current.getMoreData(pageResult.total, pageResult.bookmark);
          } else {
            if (isInfinite) state.items = [];
            const search = state.searchValue;
            const condition = apiRef.current.parseConditions(
              typeof search === "string" || typeof search === "number"
                ? search
                : (search as IFilterQuery)
            );
            const filterQuery =
              typeof search === "string" ? undefined : (search as IFilterQuery);
            const pageResult = await apiRef.current.page(
              state.currentPage,
              limit,
              (filterQuery?.sort?.direction || opts.sortDirection) as OrderDirection,
              condition,
              ((filterQuery?.sort?.value || opts.sortBy || currentRepo.pk) as keyof M)
            );
            request = await apiRef.current.parseResult(
              pageResult.records as KeyValue[]
            );
            apiRef.current.getMoreData(pageResult.total, pageResult.bookmark);
            state.data = [];
          }
          if (!request.length) {
            state.items = [];
            rerender();
            return [];
          }
        } catch (error: unknown) {
          fetchLogger.warn(
            (error as Error)?.message || "Unable to fetch list data"
          );
          return state.items;
        }
      } else {
        return state.items;
      }
      const list =
        isInfinite && !hasSearchValue() && state.items.length
          ? [...state.items, ...request]
          : [...request];
      state.items = list;
      if (hasSearchValue() && list.length <= limit) {
        state.loadMoreData = false;
      }
      if (!hasSearchValue() && request.length > 0 && request.length < limit) {
        state.loadMoreData = false;
      }
      rerender();
      return list;
    },
    [hasSearchValue, rerender]
  );

  const refreshEventEmit = useCallback((data?: KeyValue[]): void => {
    const opts = optionsRef.current;
    const currentRepo = repoRef.current;
    if (opts.isModalChild ?? currentRepo.isModalChild) return;
    const payload = {
      name: ComponentEventNames.REFRESH,
      data: data ?? stateRef.current.items,
      component: opts.componentName || "useRgxList",
    };
    opts.onRefresh?.(payload);
    opts.node?.emit("refreshEvent", payload);
  }, []);

  const observe = useCallback((): void => {
    const repository = repoRef.current.repository;
    if (observerRef.current || !repository) return;
    const observer = {
      refresh: async (...args: unknown[]) =>
        apiRef.current.handleRepositoryRefresh(...args),
    };
    try {
      observerRef.current = observer;
      unsubscribeRef.current = repository.observe(observer as never);
      listLogger
        .for("observe")
        .info(
          `Registered repository observer for model ${repoRef.current.modelName || repository.class.name}`
        );
    } catch (error: unknown) {
      observerRef.current = undefined;
      unsubscribeRef.current = undefined;
      listLogger.info((error as Error)?.message);
    }
  }, []);

  const initialize = useCallback(async (): Promise<void> => {
    const opts = optionsRef.current;
    const repoApi = repoRef.current;
    if (!repoApi.repository) return;
    const filter = opts.filter;
    if (!filter) return;
    const state = stateRef.current;
    const modelId = repoApi.modelId;
    const value = !modelId || !`${modelId}`.trim().length ? null : modelId;
    if (value === null) {
      state.data = [];
      rerender();
      return;
    }
    const results = await repoApi.query(
      (filter as unknown as AttributeOption<M>).eq(
        value as PrimaryKeyType
      ) as unknown as Condition<M>
    );
    state.data = (results ?? []) as unknown as KeyValue[];
    rerender();
    if (state.data) {
      await apiRef.current.refresh();
      state.data = (results ?? []) as unknown as KeyValue[];
      rerender();
    }
  }, [rerender]);

  const refresh = useCallback(
    async (force: boolean = false): Promise<void> => {
      const state = stateRef.current;
      const opts = optionsRef.current;
      const currentRepo = repoRef.current;
      const source = currentRepo.model ?? currentRepo.modelName;
      if (source) deriveListMetadata(source as Model | string);
      state.refreshing = true;
      rerender();
      try {
        const list = await apiRef.current.getFromModel(force);
        apiRef.current.observe();
        apiRef.current.refreshEventEmit(list);
        if (
          (opts.type ?? ListComponentsTypes.PAGINATED) ===
            ListComponentsTypes.INFINITE &&
          !hasSearchValue() &&
          state.pages
        ) {
          if (state.currentPage < state.pages) {
            state.currentPage += 1;
          }
        }
      } finally {
        state.refreshing = false;
        rerender();
      }
    },
    [deriveListMetadata, hasSearchValue, rerender]
  );

  const handleCreate = useCallback(
    async (model: M, uid: PrimaryKeyType): Promise<void> => {
      let source = model as unknown as KeyValue;
      if (!source || !Object.keys(source).length) {
        source = (await repoRef.current.read(uid)) as unknown as KeyValue;
      }
      const [item] = await resolveResults([source]);
      const state = stateRef.current;
      state.items = [item, ...state.items];
      rerender();
    },
    [rerender, resolveResults]
  );

  const handleUpdate = useCallback(
    async (model: M, uid: PrimaryKeyType): Promise<void> => {
      let source = model as unknown as KeyValue;
      if (!source || !Object.keys(source).length) {
        source = (await repoRef.current.read(uid)) as unknown as KeyValue;
      }
      const [mapped] = await resolveResults([source]);
      const state = stateRef.current;
      const items = [...state.items];
      const pk = repoRef.current.pk;
      const index = items.findIndex(
        (item) =>
          `${resolveUid(item["uid"] ?? item[pk])}`.trim() === `${uid}`.trim()
      );
      if (index > -1) {
        items[index] = { ...items[index], ...mapped, model: source };
        state.items = items;
        rerender();
      }
    },
    [rerender, resolveResults, resolveUid]
  );

  const handleDelete = useCallback(
    (modelId: PrimaryKeyType, pk?: string): void => {
      const state = stateRef.current;
      const key = pk || repoRef.current.pk;
      const remaining = state.items.filter(
        (item) =>
          `${resolveUid(item["uid"] ?? item[key])}`.trim() !==
          `${modelId}`.trim()
      );
      state.items = remaining;
      if (!remaining.length) {
        state.searchValue = undefined;
        state.currentPage = 1;
        state.lastPage = 1;
        state.searching = false;
      }
      rerender();
    },
    [rerender, resolveUid]
  );

  const handleObserveEvent = useCallback(
    async (
      data?: unknown,
      constructor?: UIFunctionLike,
      event?: OperationKeys,
      uid?: string | number
    ): Promise<void> => {
      void constructor;
      if (event === OperationKeys.CREATE) {
        if (uid) {
          await apiRef.current.handleCreate(data as M, uid as PrimaryKeyType);
        } else {
          await apiRef.current.refresh(true);
        }
        return;
      }
      if (event === OperationKeys.UPDATE) {
        await apiRef.current.handleUpdate(data as M, uid as PrimaryKeyType);
      }
      if (event === OperationKeys.DELETE) {
        apiRef.current.handleDelete(uid as PrimaryKeyType);
      }
      apiRef.current.refreshEventEmit();
    },
    []
  );

  const handleRepositoryRefresh = useCallback(
    async (...args: unknown[]): Promise<void> => {
      const [model, action, uid, data] = args as RepositoryObserverPayload;
      if (
        [OperationKeys.CREATE, OperationKeys.DELETE].includes(
          action as OperationKeys
        )
      ) {
        return apiRef.current.handleObserveEvent(
          data,
          model,
          action,
          uid as string | number
        );
      }
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = undefined;
        void apiRef.current.handleObserveEvent(data, model, action, uid);
      }, 100);
    },
    []
  );

  const handleSearch = useCallback(
    async (rawValue?: string | IFilterQuery | CustomEvent): Promise<void> => {
      const value =
        typeof CustomEvent !== "undefined" && rawValue instanceof CustomEvent
          ? ((rawValue.detail as KeyValue | undefined)?.["value"] as
              | string
              | IFilterQuery)
          : (rawValue as string | IFilterQuery | undefined);
      const state = stateRef.current;
      const opts = optionsRef.current;
      const isInfinite =
        (opts.type ?? ListComponentsTypes.PAGINATED) ===
        ListComponentsTypes.INFINITE;
      state.searching = value !== undefined;
      if (isInfinite) {
        state.loadMoreData = value === undefined;
        if (value === undefined) {
          state.currentPage = 1;
          state.items = [];
        }
        state.searchValue = value;
        await apiRef.current.refresh(true);
      } else {
        state.loadMoreData = true;
        if (value === undefined) {
          state.currentPage = state.lastPage;
        } else {
          state.lastPage = state.currentPage;
          state.currentPage = 1;
        }
        state.searchValue = value;
        await apiRef.current.refresh(true);
      }
    },
    []
  );

  const handleFilter = useCallback(
    async (value?: IFilterQuery): Promise<void> => {
      await apiRef.current.handleSearch(value);
    },
    []
  );

  const clearSearch = useCallback(async (): Promise<void> => {
    await apiRef.current.handleSearch(undefined);
  }, []);

  const handlePaginate = useCallback(
    async (event: IPaginationCustomEvent | number): Promise<void> => {
      stateRef.current.currentPage =
        typeof event === "number" ? event : event.data.page;
      await apiRef.current.refresh(true);
    },
    []
  );

  const handleClick = useCallback(
    async (event: unknown): Promise<void> => {
      pendingClickRef.current = event;
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      clickTimerRef.current = setTimeout(() => {
        clickTimerRef.current = undefined;
        const opts = optionsRef.current;
        const payload = pendingClickRef.current;
        opts.onClick?.(payload);
        opts.node?.emit("clickEvent", payload);
      }, 100);
    },
    []
  );

  const trackItemFn = useCallback(
    (index: number, item: KeyValue | string | number): string | number => {
      if (typeof item === "string" || typeof item === "number") {
        return `${item}-${index}`;
      }
      const pk = repoRef.current.pk;
      return `${resolveUid(item["uid"] ?? item[pk])}-${index}`;
    },
    [resolveUid]
  );

  const parseSearchValue = useCallback((): string => {
    const state = stateRef.current;
    if (typeof state.searchValue === "string") {
      return state.searchValue || "";
    }
    const searchValue = state.searchValue as IFilterQuery | undefined;
    if (!searchValue || searchValue.query === undefined) {
      state.searchValue = "";
      return "";
    }
    return (
      searchValue.query as {
        index: unknown;
        condition: unknown;
        value: unknown;
      }[]
    )
      .map((item) => `${item.index} ${item.condition} ${item.value}`)
      .join(", ");
  }, []);

  const sourceForMetadata = repo.model ?? repo.modelName;
  const sourceKey = sourceForMetadata
    ? typeof sourceForMetadata === "string"
      ? sourceForMetadata
      : sourceForMetadata.constructor.name
    : "";

  useEffect(() => {
    if (!sourceKey) return;
    const source = repoRef.current.model ?? repoRef.current.modelName;
    if (source) deriveListMetadata(source as Model | string);
    rerender();
  }, [deriveListMetadata, rerender, sourceKey]);

  // Re-seed preloaded data on every effect setup so StrictMode's simulated unmount/remount
  // restores `data` after the teardown effect clears it.
  useEffect(() => {
    const data = optionsRef.current.data;
    stateRef.current.data = Array.isArray(data) ? [...data] : [];
  }, []);

  useEffect(() => {
    const source = options.source;
    if (!source) return;
    stateRef.current.data = [...source.data()];
    rerender();
    const unsubscribe = source.refresh(() => {
      stateRef.current.data = [...source.data()];
      rerender();
      void apiRef.current.refresh(true);
    });
    return () => {
      unsubscribe();
    };
  }, [options.source, rerender]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = undefined;
      }
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = undefined;
      }
      if (unsubscribeRef.current) {
        try {
          unsubscribeRef.current();
        } catch {
          // ignore teardown failures
        }
        unsubscribeRef.current = undefined;
        observerRef.current = undefined;
      } else if (observerRef.current) {
        try {
          (
            repoRef.current.repository as unknown as {
              unObserve?: (observer: unknown) => void;
            }
          )?.unObserve?.(observerRef.current);
        } catch {
          // ignore teardown failures
        }
        observerRef.current = undefined;
      }
      const state = stateRef.current;
      state.items = [];
      state.data = [];
      state.currentPage = 1;
      state.pages = 0;
      state.lastPage = 1;
      state.searching = false;
      state.searchValue = undefined;
      state.bookMarkPagination = false;
    };
  }, []);

  const api: IRgxList<M> = {
    ...repo,
    get item() {
      return itemValue();
    },
    get refreshing() {
      return stateRef.current.refreshing;
    },
    get data() {
      return stateRef.current.data as unknown as IRgxRepository<M>["data"];
    },
    get items() {
      return stateRef.current.items;
    },
    get pages() {
      return stateRef.current.pages;
    },
    get currentPage() {
      return stateRef.current.currentPage;
    },
    get lastPage() {
      return stateRef.current.lastPage;
    },
    get searching() {
      return stateRef.current.searching;
    },
    get loadMoreData() {
      return stateRef.current.loadMoreData;
    },
    get bookMarkPagination() {
      return stateRef.current.bookMarkPagination;
    },
    get nextBookmark() {
      return stateRef.current.nextBookmark;
    },
    get hasSearch() {
      return hasSearchValue();
    },
    get effectiveOperations() {
      return effectiveOperationsValue();
    },
    get effectiveMapper() {
      return effectiveMapperValue();
    },
    initialize,
    refresh,
    observe,
    getFromModel,
    getFromRequest,
    parseResult,
    getMoreData,
    parseConditions,
    mapResults,
    handleObserveEvent,
    handleRepositoryRefresh,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleSearch,
    handleFilter,
    clearSearch,
    handlePaginate,
    handleClick,
    refreshEventEmit,
    trackItemFn,
    parseSearchValue,
  };
  apiRef.current = api;
  return api;
}
