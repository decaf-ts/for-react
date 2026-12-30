/**
 * @module lib/hooks/useRgxRepository
 * @description Repository-aware React hook for model-backed components.
 * @summary Ports the reference repository directive over React state and node events. Resolves
 * the repository context from a model or model name, owns data/query/paging state, builds
 * conditions, queries, paginates, reads, deletes and observes the repository with a debounced
 * refresh.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Condition,
  OrderDirection,
  type AttributeOption,
  type Observer,
  type Paginator,
} from "@decaf-ts/core";
import {
  OperationKeys,
  type CrudOperations,
  type PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import { Metadata, type Constructor } from "@decaf-ts/decoration";
import { Model, Primitives } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { getLogger } from "../for-react-common.js";
import { getModelAndRepository, parsePkValue as coercePkValue } from "../engine/helpers.js";
import type { IRgxNode } from "../engine/interfaces.js";
import type {
  IFilterQuery,
  IListComponentRefreshEvent,
} from "../engine/interfaces.js";
import type { DecafRepository, KeyValue } from "../engine/types.js";
import { CrudOperationRoles } from "../utils/constants.js";

/**
 * @description Typed payload of the repository observation pipeline.
 * @summary The argument tuple a repository observer receives on every change, in emission order:
 * the reporting model constructor, the performed operation, the affected primary key and the
 * operation payload.
 * @typedef RepositoryObserverPayload
 * @memberOf module:for-react
 */
export type RepositoryObserverPayload = [
  model: UIFunctionLike | undefined,
  action: OperationKeys | undefined,
  uid: string | number | undefined,
  data: unknown,
];

/**
 * @description One page of records read from the repository.
 * @summary Pairs the requested page records with the normalized pagination markers — `total` is
 * a record total, normalized from `_recordCount` when positive and from `total` otherwise, and
 * `bookmark` carries the cursor for bookmark-style paginators.
 * @interface IPageResult
 * @template M - Model type contained in the page.
 * @memberOf module:for-react
 */
export interface IPageResult<M extends Model> {
  /** @description The records for the requested page. */
  records: M[];
  /** @description Normalized total number of records, when the paginator exposes one. */
  total?: number;
  /** @description Cursor for bookmark-style paginators; empty or undefined means no next page. */
  bookmark?: string;
}

/**
 * @description Options accepted by {@link useRgxRepository}.
 * @summary Carries the node handle, model identity, repository override, filtering, sorting and
 * paging configuration, operations, handlers and output callbacks.
 * @interface IRgxRepositoryOptions
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxRepositoryOptions<M extends Model> {
  node?: IRgxNode;
  model?: M | Model | string;
  modelName?: string;
  modelId?: PrimaryKeyType;
  repository?: DecafRepository<M>;
  filter?: Condition<Model>;
  filterBy?: string;
  start?: number;
  limit?: number;
  sortDirection?: OrderDirection;
  sortBy?: string;
  indexes?: string[];
  searchValue?: string | IFilterQuery;
  operation?: CrudOperations | "";
  operations?: CrudOperations[];
  blockOperations?: CrudOperations[];
  handlers?: Record<string, UIFunctionLike>;
  notification?: boolean;
  isModalChild?: boolean;
  componentName?: string;
  data?: M | M[] | KeyValue | KeyValue[];
  onRefresh?: (event: IListComponentRefreshEvent) => void;
  onClick?: (event: unknown) => void;
  onListen?: (event: unknown) => void;
}

/**
 * @description Result returned by {@link useRgxRepository}.
 * @summary Exposes repository context, model identity, data and query results plus the
 * repository methods (initialize, refresh, observe, buildCondition, read, delete, query,
 * paginate, page and parsePkValue).
 * @interface IRgxRepository
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxRepository<M extends Model> {
  repository: DecafRepository<M>;
  model: Model | string | undefined;
  modelName?: string;
  data: M | M[] | KeyValue | KeyValue[] | undefined;
  queryResult: M[];
  modelId: PrimaryKeyType;
  pk: string;
  pkType: string;
  indexes: string[];
  operations: CrudOperations[];
  isModalChild: boolean;
  setModel(model?: Model | string): void;
  initialize(): Promise<void>;
  refresh(model?: unknown): Promise<void>;
  observe(): void;
  buildCondition(attr?: keyof M): Condition<M>;
  read(uid: PrimaryKeyType): Promise<M>;
  delete(
    data: PrimaryKeyType | PrimaryKeyType[] | M[],
    pk: PrimaryKeyType
  ): Promise<void>;
  query(
    condition?: Condition<M>,
    sortBy?: keyof M | string,
    sortDirection?: OrderDirection
  ): Promise<M[]>;
  paginate(
    limit?: number,
    sortDirection?: OrderDirection,
    condition?: Condition<M>
  ): Promise<Paginator<M>>;
  page(
    pageNumber?: number,
    limit?: number,
    sortDirection?: OrderDirection,
    condition?: Condition<M>,
    sortBy?: keyof M
  ): Promise<IPageResult<M>>;
  parsePkValue(value: PrimaryKeyType, type: string): PrimaryKeyType;
  handleRepositoryRefresh(...args: unknown[]): Promise<void>;
  handleObserveEvent(...args: unknown[]): Promise<void>;
}

interface RepositoryState<M extends Model> {
  context?: DecafRepository<M>;
  contextModelName?: string;
  model?: Model | string;
  modelName?: string;
  data: M | M[] | KeyValue | KeyValue[] | undefined;
  queryResult: M[];
  modelId: PrimaryKeyType;
  pk: string;
  pkType: string;
  indexes: string[];
}

function sourceName(model: unknown): string | undefined {
  if (!model) return undefined;
  return typeof model === "string"
    ? (model as string)
    : (model as Model).constructor.name;
}

function createInitialState<M extends Model>(
  options: IRgxRepositoryOptions<M>
): RepositoryState<M> {
  return {
    context: options.repository,
    contextModelName: undefined,
    model: options.model,
    modelName: options.modelName,
    data: options.data,
    queryResult: [],
    modelId: options.modelId ?? "",
    pk: "",
    pkType: "",
    indexes: options.indexes ? [...options.indexes] : [],
  };
}

/**
 * @description React hook replacing the reference repository directive.
 * @summary The hook owns its state with React state/refs, exposes plain option and result fields
 * and keeps its methods as stable closures over the latest refs. Repository observation is
 * idempotent per hook and cleaned up on unmount. Changes to the `model`, `modelName` or `modelId`
 * options re-resolve the repository context and refresh the exposed state after mount.
 * @template M - Model type handled by the hook.
 * @param {IRgxRepositoryOptions<M>} [options={}] - Repository options and callbacks.
 * @return {IRgxRepository<M>} The repository hook surface.
 * @memberOf module:for-react
 */
export function useRgxRepository<M extends Model = Model>(
  options: IRgxRepositoryOptions<M> = {}
): IRgxRepository<M> {
  const [tick, setTick] = useState(0);
  const stateRef = useRef<RepositoryState<M>>(
    createInitialState(options)
  );
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const previousSourceRef = useRef<{
    model: IRgxRepositoryOptions<M>["model"];
    modelName?: string;
    modelId?: PrimaryKeyType;
  }>({
    model: options.model,
    modelName: options.modelName,
    modelId: options.modelId,
  });
  const apiRef = useRef<IRgxRepository<M>>(undefined as never);
  const observerRef = useRef<Observer | undefined>(undefined);
  const unsubscribeRef = useRef<(() => void) | undefined>(undefined);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const pagePaginatorRef = useRef<Paginator<M> | undefined>(undefined);
  const pagePaginatorKeyRef = useRef<string | undefined>(undefined);
  const initialisedRef = useRef(false);

  const rerender = useCallback(() => setTick((value) => value + 1), []);

  const resolveRepository = useCallback((): boolean => {
    const state = stateRef.current;
    const opts = optionsRef.current;
    const source = state.model ?? state.modelName ?? opts.modelName;
    const sourceLabel = sourceName(source);
    if (
      state.context &&
      state.contextModelName !== undefined &&
      state.contextModelName !== sourceLabel
    ) {
      state.context = undefined;
      state.contextModelName = undefined;
    }
    if (!state.context) {
      const resolved = source
        ? typeof source === "string"
          ? getModelAndRepository(source)
          : getModelAndRepository(
              Model.tableName(source as Model) as string
            )
        : undefined;
      if (resolved?.repository) {
        state.context = resolved.repository as DecafRepository<M>;
        state.contextModelName = sourceLabel;
        if (!state.pk) {
          state.pk = resolved.pk as string;
          state.pkType = resolved.pkType || "";
        }
        if (
          Array.isArray(state.indexes) &&
          !state.indexes.length &&
          state.model &&
          typeof state.model !== "string"
        ) {
          state.indexes = Object.keys(
            Model.indexes(state.model as Model) || {}
          );
        }
        return true;
      }
    }
    return false;
  }, []);

  const ensureRepository = useCallback((): DecafRepository<M> | undefined => {
    if (!stateRef.current.context) resolveRepository();
    return stateRef.current.context;
  }, [resolveRepository]);

  const setModel = useCallback(
    (model?: Model | string): void => {
      const state = stateRef.current;
      state.model = model;
      resolveRepository();
      rerender();
    },
    [resolveRepository, rerender]
  );

  const getModelPropertyType = useCallback(
    (constructor: Constructor<M> | string, prop: keyof M): string => {
      try {
        return Metadata.type(constructor as Constructor<M>, prop as string)
          ?.name;
      } catch {
        const repository = stateRef.current.context;
        if (!repository) return "";
        const fallback = Model.get(
          Model.tableName(repository.class as Constructor<M>) as string
        ) as Constructor<M>;
        return Metadata.type(fallback, prop as string)?.name;
      }
    },
    []
  );

  const buildCondition = useCallback(
    (attr?: keyof M): Condition<M> => {
      const state = stateRef.current;
      const opts = optionsRef.current;
      let target = attr;
      if (!target) {
        target = (opts.filterBy || state.pk) as keyof M;
      }
      const repository = ensureRepository();
      if (!repository) {
        return Condition.attribute<M>(target).dif(
          null as unknown as PrimaryKeyType
        ) as unknown as Condition<M>;
      }
      const condition = (opts.filter ||
        Condition.attribute<M>(target as keyof M)) as unknown as AttributeOption<M>;
      const type = getModelPropertyType(
        repository.class as Constructor<M>,
        target as keyof M
      );
      const modelId = state.modelId;
      if (modelId) {
        return condition.eq(
          [Primitives.NUMBER, Primitives.BIGINT].includes(
            `${type ?? ""}`.toLowerCase() as Primitives
          )
            ? Number(modelId)
            : modelId
        ) as unknown as Condition<M>;
      }
      return condition.dif(
        null as unknown as PrimaryKeyType
      ) as unknown as Condition<M>;
    },
    [ensureRepository, getModelPropertyType]
  );

  const handleObserveEvent = useCallback(async (...args: unknown[]) => {
    getLogger("useRgxRepository")
      .for("handleObserveEvent")
      .info(`Repository change observed with args: ${args}`);
  }, []);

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

  const observe = useCallback((): void => {
    const repository = ensureRepository();
    if (observerRef.current || !repository) return;
    const observer: Observer = {
      refresh: async (...args: unknown[]) =>
        apiRef.current.handleRepositoryRefresh(...args),
    };
    try {
      observerRef.current = observer;
      unsubscribeRef.current = repository.observe(observer);
      getLogger("useRgxRepository")
        .for("observe")
        .info(
          `Registered repository observer for model ${stateRef.current.modelName || repository.class.name}`
        );
    } catch (error: unknown) {
      observerRef.current = undefined;
      unsubscribeRef.current = undefined;
      getLogger("useRgxRepository").info((error as Error)?.message);
    }
  }, [ensureRepository]);

  const read = useCallback(
    async (uid: PrimaryKeyType): Promise<M> => {
      const repository = ensureRepository() as DecafRepository<M>;
      return (await repository.read(uid)) as M;
    },
    [ensureRepository]
  );

  const remove = useCallback(
    async (
      data: PrimaryKeyType | PrimaryKeyType[] | M[],
      pk: PrimaryKeyType
    ): Promise<void> => {
      const repository = ensureRepository() as DecafRepository<M>;
      let entries: (PrimaryKeyType | M)[] = Array.isArray(data)
        ? [...data]
        : [data];
      if (Array.isArray(data)) {
        if (pk && stateRef.current.context) {
          pk = Model.pk(
            stateRef.current.context.class as Constructor<M>
          ) as PrimaryKeyType;
        }
        entries = entries.map((item) =>
          item !== null && typeof item === "object"
            ? ((item as KeyValue)[pk as string | number] as PrimaryKeyType)
            : (item as PrimaryKeyType)
        );
      }
      entries = entries.filter(Boolean) as (PrimaryKeyType | M)[];
      await repository.deleteAll(entries as PrimaryKeyType[]);
    },
    [ensureRepository]
  );

  const query = useCallback(
    async (
      condition?: Condition<M>,
      sortBy?: keyof M | string,
      sortDirection?: OrderDirection
    ): Promise<M[]> => {
      const opts = optionsRef.current;
      const resolvedCondition = condition || buildCondition();
      const field = (sortBy ||
        opts.sortBy ||
        stateRef.current.pk) as keyof M;
      const direction = sortDirection ?? opts.sortDirection ?? OrderDirection.DSC;
      try {
        const repository = ensureRepository();
        if (!repository) return [];
        const results = (await repository.query(
          resolvedCondition,
          field,
          direction
        )) as M[];
        stateRef.current.queryResult = results;
        return results;
      } catch (error: unknown) {
        getLogger("useRgxRepository")
          .for("query")
          .error((error as Error)?.message || String(error));
        return [];
      }
    },
    [buildCondition, ensureRepository]
  );

  const paginate = useCallback(
    async (
      limit?: number,
      sortDirection?: OrderDirection,
      condition?: Condition<M>
    ): Promise<Paginator<M>> => {
      const opts = optionsRef.current;
      if (!condition) condition = buildCondition();
      const repository = ensureRepository() as DecafRepository<M>;
      const size = limit ?? opts.limit ?? 10;
      const direction = sortDirection ?? opts.sortDirection ?? OrderDirection.DSC;
      return await repository
        .select()
        .orderBy(
          (opts.sortBy || stateRef.current.pk) as keyof M,
          direction
        )
        .paginate(size);
    },
    [buildCondition, ensureRepository]
  );

  const page = useCallback(
    async (
      pageNumber: number = 1,
      limit?: number,
      sortDirection?: OrderDirection,
      condition?: Condition<M>,
      sortBy?: keyof M
    ): Promise<IPageResult<M>> => {
      const opts = optionsRef.current;
      const repository = ensureRepository() as DecafRepository<M>;
      const size = limit ?? opts.limit ?? 10;
      const direction = sortDirection ?? opts.sortDirection ?? OrderDirection.DSC;
      if (condition) {
        const records = (await repository
          .select()
          .where(condition)
          .orderBy(
            ((sortBy || opts.sortBy || stateRef.current.pk) as keyof M),
            direction
          )
          .execute()) as M[];
        return { records, total: records.length };
      }
      const key = `${size}:${direction}`;
      if (!pagePaginatorRef.current || pagePaginatorKeyRef.current !== key) {
        pagePaginatorRef.current = await apiRef.current.paginate(
          size,
          direction
        );
        pagePaginatorKeyRef.current = key;
      }
      const records = (await pagePaginatorRef.current.page(pageNumber)) as M[];
      const internals = pagePaginatorRef.current as Paginator<M> & KeyValue;
      const raw = internals.total;
      const recordCount = internals["_recordCount"];
      const total =
        typeof recordCount === "number" && recordCount > 0
          ? recordCount
          : typeof raw === "number" && raw > 0
            ? raw
            : undefined;
      const bookmark = `${internals["_bookmark"] ?? ""}`;
      return {
        records,
        total,
        bookmark: bookmark.length ? bookmark : undefined,
      };
    },
    [ensureRepository]
  );

  const initialize = useCallback(async (): Promise<void> => {
    const opts = optionsRef.current;
    const repository = ensureRepository();
    if (!repository) return;
    const filter = opts.filter;
    if (filter) {
      const modelId = stateRef.current.modelId;
      const value = !modelId || !`${modelId}`.trim().length ? null : modelId;
      if (value === null) {
        stateRef.current.data = [];
        rerender();
        return;
      }
      stateRef.current.data = await apiRef.current.query(
        (filter as unknown as AttributeOption<M>).eq(
          value as PrimaryKeyType
        ) as unknown as Condition<M>
      );
      rerender();
      if (stateRef.current.data) {
        await apiRef.current.refresh();
      }
    }
  }, [ensureRepository, rerender]);

  const refresh = useCallback(async (model?: unknown): Promise<void> => {
    if (ensureRepository()) {
      apiRef.current.observe();
    }
    if (model && Model.isModel(model)) {
      const name =
        stateRef.current.modelName ||
        optionsRef.current.modelName ||
        (model as Model).constructor.name;
      stateRef.current.model = Model.build(model as M, name);
      stateRef.current.data = model as M;
      rerender();
    }
  }, [ensureRepository, rerender]);

  const parsePkValue = useCallback(
    (value: PrimaryKeyType, type: string): PrimaryKeyType =>
      coercePkValue(value, type),
    []
  );

  const state = stateRef.current;
  const opts = optionsRef.current;
  const api: IRgxRepository<M> = {
    repository: state.context as DecafRepository<M>,
    model: state.model,
    modelName: state.modelName ?? opts.modelName,
    data: state.data,
    queryResult: state.queryResult,
    modelId: state.modelId,
    pk: state.pk,
    pkType: state.pkType,
    indexes: state.indexes,
    operations: opts.operations ?? CrudOperationRoles,
    isModalChild: opts.isModalChild ?? false,
    setModel,
    initialize,
    refresh,
    observe,
    buildCondition,
    read,
    delete: remove,
    query,
    paginate,
    page,
    parsePkValue,
    handleRepositoryRefresh,
    handleObserveEvent,
  };
  apiRef.current = api;

  useEffect(() => {
    if (!initialisedRef.current) {
      initialisedRef.current = true;
      if (resolveRepository()) rerender();
    }
  }, [resolveRepository, rerender]);

  useEffect(() => {
    const previous = previousSourceRef.current;
    const opts = optionsRef.current;
    const previousModel = previous.model;
    const currentModel = opts.model;
    const modelChanged =
      currentModel !== previousModel &&
      !(
        currentModel instanceof Model &&
        previousModel instanceof Model &&
        currentModel.constructor === previousModel.constructor
      );
    const changed =
      modelChanged ||
      opts.modelName !== previous.modelName ||
      opts.modelId !== previous.modelId;
    previousSourceRef.current = {
      model: opts.model,
      modelName: opts.modelName,
      modelId: opts.modelId,
    };
    if (!changed) return;
    const state = stateRef.current;
    if (modelChanged) {
      state.model = opts.model;
    }
    if (opts.modelName !== previous.modelName) {
      state.modelName = opts.modelName;
    }
    if (opts.modelId !== previous.modelId) {
      state.modelId = opts.modelId ?? "";
    }
    resolveRepository();
    rerender();
  }, [
    options.model,
    options.modelName,
    options.modelId,
    resolveRepository,
    rerender,
  ]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = undefined;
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
          stateRef.current.context?.unObserve(observerRef.current);
        } catch {
          // ignore teardown failures
        }
        observerRef.current = undefined;
      }
    };
  }, []);

  void tick;
  return api;
}
