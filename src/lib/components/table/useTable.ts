/**
 * @module lib/components/table/useTable
 * @description Shared headless table pipeline composed by {@link DecafTable} and
 * {@link DecafEditableTable}.
 * @summary Composes `useRgxList` with the `transformResults` option to build cell-structured rows
 * `{ _data, "<index>": { prop, value, index }, uid: { prop, value } }`, derives sequenced columns
 * from the mapper or the model decorations, gates row operations, resolves the filter select,
 * restores the `?filter=&value=` deep link and wires cell, row, paging, infinite-scroll and
 * update handlers. Internal module: never re-exported from the public barrels.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { OrderDirection } from "@decaf-ts/core";
import {
  OperationKeys,
  type CrudOperations,
} from "@decaf-ts/db-decorators";
import { Model } from "@decaf-ts/decorator-validation";
import { UIKeys, type UIFunctionLike } from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../engine/RgxRenderingEngine.js";
import { getLogger } from "../../for-react-common.js";
import { getModelAndRepository } from "../../engine/helpers.js";
import type { TranslateParams } from "../../services/RgxTranslateService.js";
import type {
  IFilterQuery,
  IListEmptyOptions,
  IPaginationCustomEvent,
  IRgxNode,
} from "../../engine/interfaces.js";
import {
  ListComponentsTypes,
  DefaultListEmptyOptions,
} from "../../engine/constants.js";
import type { KeyValue } from "../../engine/types.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useRgxList, type IRgxList, type IRgxListOptions } from "../../hooks/useRgxList.js";
import type { SelectOption } from "../../hooks/useRgxSelectorField.js";
import { CrudOperationRoles } from "../../utils/constants.js";
import {
  isDefinitionVisibilityHidden,
  resolveDefinitionVisibility,
} from "../../utils/helpers.js";

const tableLogger = getLogger("useTable");
/** Module-local event key of the child `render` hook (a render-time value replacement). */
const RENDER_EVENT = "render";

/**
 * @description One mapped table cell.
 * @summary Carries the column property, the parsed or rendered value, the zero-based cell
 * position and the optional child click/action handler attached during mapping.
 * @interface ITableCell
 * @memberOf module:for-react
 */
export interface ITableCell {
  prop: string;
  value: unknown;
  index: number;
  handler?: UIFunctionLike;
}

/**
 * @description Context passed to the column resolver override.
 * @summary Carries the resolved mapper, the sequenced mapper column keys and the optional first
 * row used by the editable table column fallback.
 * @interface ITableColumnContext
 * @memberOf module:for-react
 */
export interface ITableColumnContext {
  mapper: KeyValue | UIFunctionLike | undefined;
  mapperColumns: string[];
  firstRow?: Record<string, unknown>;
}

/**
 * @description Options accepted by {@link useTable}.
 * @summary Extends the list hook options with the table column, filter, operations and mapping
 * switches shared by the table components.
 * @interface ITableHookOptions
 * @template M - Model type handled by the table.
 * @memberOf module:for-react
 */
export interface ITableHookOptions<M extends Model = Model>
  extends IRgxListOptions<M> {
  /** @description Child definitions supplying per-column `render`/`handleClick`/`handleAction` events. */
  children?: KeyValue[];
  /** @description Gates the row operation column; default `true`. */
  allowOperations?: boolean;
  /** @description Filter option source: model, registered name or async loader. */
  filterModel?: Model | string | (() => Promise<SelectOption[]>);
  /** @description Two-way filter options bound by the consumer; default `[]`. */
  filterOptions?: SelectOption[];
  /** @description Label displayed alongside the table filter selector; default `""`. */
  filterLabel?: string;
  /** @description Converts filter model records into selector options. */
  filterOptionsMapper?: (item: KeyValue) => SelectOption;
  /** @description Maximum text length displayed in a cell before truncation; default `-1`. */
  maxContentLength?: number;
  /** @description Property names retained when mapped rows are truncated; default `["userId"]`. */
  preserve?: string[];
  /** @description Locale root used to resolve translated labels; default `"component.list"`. */
  locale?: string;
  /** @description Component name carried in events; default `"TableComponent"`. */
  name?: string;
  /** @description Route segment used to navigate row actions to `/{route}/{action}/{uid}`. */
  route?: string;
  /** @description Primary key property override; defaults to the repository primary key. */
  pk?: string;
  /** @description Column key resolver override used by the editable table. */
  resolveColumns?: (context: ITableColumnContext) => string[];
  /** @description Skips the model column derivation (editable table with explicit columns). */
  skipModelDerivation?: boolean;
  /** @description Row builder used when no object mapper exists: `passthrough` or `rows`. */
  mapWithoutMapper?: "passthrough" | "rows";
  /** @description Triggers the initial fetch on mount; default `true`. */
  autoRefresh?: boolean;
  /** @description Current inline rows feeding the editable table fallback columns. */
  rowsForColumns?: Record<string, unknown>[];
  /** @description Partial empty-state configuration merged over the list defaults. */
  empty?: Partial<IListEmptyOptions>;
  /** @description Emits the applied filter envelope or `undefined` when cleared. */
  onFilter?: (query?: IFilterQuery) => void;
}

/**
 * @description Imperative surface returned by {@link useTable}.
 * @summary Bundles the underlying list hook, the resolved table metadata and the cell, row,
 * filter, paging, infinite-scroll and update handlers shared by both table components.
 * @interface ITableHook
 * @template M - Model type handled by the table.
 * @memberOf module:for-react
 */
export interface ITableHook<M extends Model = Model> {
  list: IRgxList<M>;
  locale: string;
  translate: (key: string, params?: TranslateParams) => string;
  resolvedModel: Model | undefined;
  resolvedType: ListComponentsTypes;
  mapper: KeyValue | UIFunctionLike | undefined;
  columns: string[];
  dataColumns: string[];
  rowOperations: CrudOperations[];
  filterValue: string | undefined;
  filterOptions: SelectOption[];
  filterSelectOptions: SelectOption[];
  filterModel: ITableHookOptions<M>["filterModel"];
  maxContentLength: number;
  preserve: string[];
  pk: string;
  tableRef: React.RefObject<HTMLDivElement | null>;
  resolvedEmpty: ReturnType<typeof resolveEmptyOptions>;
  handleSearch(rawValue?: string | IFilterQuery | CustomEvent): Promise<void>;
  handleFilterSelection(value?: string): Promise<void>;
  handleFilterSelectChange(
    detail: { value?: unknown; event?: Event } | undefined
  ): Promise<void>;
  clearFilter(event?: {
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }): Promise<void>;
  handleCellAction(
    event: unknown,
    handler: UIFunctionLike | undefined,
    row: KeyValue,
    prop: string
  ): Promise<void>;
  handleCellKeydown(
    event: {
      target?: unknown;
      currentTarget?: unknown;
      key?: string;
      preventDefault?: () => void;
    },
    handler: UIFunctionLike | undefined,
    row: KeyValue,
    prop: string
  ): void;
  handleRowAction(
    event: unknown,
    uid: unknown,
    action: CrudOperations
  ): Promise<void>;
  handleClick(event: unknown): Promise<void>;
  handleInfinite(event: unknown): Promise<void>;
  handleUpdate(model?: unknown, uid?: unknown): Promise<void>;
  handlePaginate(event: IPaginationCustomEvent | number): Promise<void>;
  refresh(force?: boolean): Promise<void>;
  cellAriaLabel(cell: KeyValue | undefined): string;
  buildRecords(records: KeyValue[]): Promise<KeyValue[]>;
}

/**
 * @description Resolves the default empty-state options merged with the caller overrides.
 * @summary Mirrors the list empty rules: the create action link is derived from the route when
 * the model source allows creation.
 * @param {Partial<typeof DefaultListEmptyOptions>} empty - Caller overrides.
 * @param {object} context - Route, model source and effective operations.
 * @return {typeof DefaultListEmptyOptions} The merged empty options.
 * @function resolveEmptyOptions
 * @memberOf module:for-react
 */
export function resolveEmptyOptions(
  empty: Partial<typeof DefaultListEmptyOptions> | undefined,
  context: {
    route?: string;
    modelSource?: Model | string;
    operations?: CrudOperations[];
  }
): typeof DefaultListEmptyOptions {
  const resolved = { ...DefaultListEmptyOptions, ...(empty ?? {}) };
  if (
    !resolved.link &&
    context.route &&
    context.modelSource &&
    context.operations?.includes(OperationKeys.CREATE)
  ) {
    resolved.link = `${context.route}/create/`;
  }
  return resolved;
}

/**
 * @description Builds a cell-structured row from a raw record without running parsers.
 * @summary Produces `{ _data, "<index>": { prop, value, index }, uid: { prop, value } }` for the
 * given column keys; used by the editable table fallback mapping.
 * @param {Record<string, unknown>} record - Raw record.
 * @param {string[]} columns - Column property names in display order.
 * @param {string} pk - Primary key property name.
 * @return {KeyValue} The cell-structured row.
 * @function buildSimpleRow
 * @memberOf module:for-react
 */
export function buildSimpleRow(
  record: Record<string, unknown>,
  columns: string[],
  pk: string
): KeyValue {
  const row: KeyValue = { _data: record };
  for (const [index, column] of columns.entries()) {
    row[`${index}`] = { prop: column, value: record[column], index };
  }
  row["uid"] = { prop: pk, value: pk ? record[pk] : undefined };
  return row;
}

/**
 * @description Converts a column sequence metadata value into a sortable number.
 * @param {KeyValue} properties - Mapper properties associated with the column.
 * @return {number} Sort key honoring the `FIRST` and `LAST` sentinels.
 * @function sequenceOrder
 * @memberOf module:for-react
 */
function sequenceOrder(properties: KeyValue): number {
  const sequence = properties["sequence"];
  if (sequence === UIKeys.FIRST) return Number.MIN_SAFE_INTEGER;
  if (sequence === UIKeys.LAST) return Number.MAX_SAFE_INTEGER;
  return typeof sequence === "number" ? sequence : 0;
}

/**
 * @description Resolves ordered column keys from a mapper's sequenced entries.
 * @summary Keeps only object entries carrying `sequence`, ordered `FIRST` -> numeric -> `LAST`.
 * Function and absent mappers resolve to an empty list.
 * @param {KeyValue | UIFunctionLike | undefined} mapper - Effective table mapper.
 * @return {string[]} The ordered column keys.
 * @function resolveSequenceColumns
 * @memberOf module:for-react
 */
export function resolveSequenceColumns(
  mapper: KeyValue | UIFunctionLike | undefined
): string[] {
  if (!mapper || typeof mapper === "function") return [];
  return Object.entries(mapper)
    .filter(
      ([, value]) =>
        typeof value === "object" &&
        value !== null &&
        "sequence" in (value as KeyValue)
    )
    .sort(
      ([, left], [, right]) =>
        sequenceOrder(left as KeyValue) - sequenceOrder(right as KeyValue)
    )
    .map(([key]) => key);
}

/**
 * @description Derives the table mapper from the bound model's `@uitablecol` decorations.
 * @summary Reads the `toItemDefinition` mapper and keeps only entries carrying `sequence` (plus
 * their `valueParserFn`), the exact shape column resolution and row mapping consume.
 * @param {Model | string | undefined} source - Model instance, constructor or registered name.
 * @return {KeyValue | undefined} The derived mapper, or `undefined` without sequenced columns.
 * @function deriveTableMapper
 * @memberOf module:for-react
 */
export function deriveTableMapper(
  source: Model | string | undefined
): KeyValue | undefined {
  if (!source) return undefined;
  let clazz: unknown;
  if (typeof source === "string") {
    clazz = Model.get(source);
  } else if (typeof source === "function") {
    clazz = source;
  } else {
    clazz = (source as Model).constructor;
  }
  if (!clazz) return undefined;
  const mapper = RgxRenderingEngine.toItemDefinition(clazz as Model)?.mapper;
  if (!mapper || typeof mapper === "function") return undefined;
  const derived: KeyValue = {};
  for (const [key, entry] of Object.entries(mapper)) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      (entry as KeyValue)["sequence"] === undefined
    ) {
      continue;
    }
    const record = entry as KeyValue;
    derived[key] = {
      sequence: record["sequence"],
      ...(record["valueParserFn"]
        ? { valueParserFn: record["valueParserFn"] }
        : {}),
    };
  }
  return Object.keys(derived).length ? derived : undefined;
}

/**
 * @description Resolves child event factories into callable handlers.
 * @summary Invokes each factory once: a constructor result instantiates and takes the member
 * named like the key, a plain function result is the handler, and anything else is discarded.
 * @param {Record<string, UIFunctionLike>} events - Declared event factories keyed by event name.
 * @return {Record<string, UIFunctionLike>} The resolved handlers keyed by event name.
 * @function resolveChildEventHandlers
 * @memberOf module:for-react
 */
function resolveChildEventHandlers(
  events: Record<string, UIFunctionLike>
): Record<string, UIFunctionLike> {
  const resolved: Record<string, UIFunctionLike> = {};
  for (const [key, factory] of Object.entries(events)) {
    if (typeof factory !== "function") continue;
    const event = factory();
    if (typeof event === "function" && event.prototype) {
      const candidate = new (event as new () => Record<
        string,
        UIFunctionLike
      >)()[key];
      if (typeof candidate === "function") resolved[key] = candidate;
    } else if (typeof event === "function") {
      resolved[key] = event as UIFunctionLike;
    }
  }
  return resolved;
}

/**
 * @description Builds the accessible name for an interactive table cell.
 * @summary Strips markup from the rendered cell text and falls back to the column property.
 * @param {KeyValue | undefined} cell - The rendered cell carrying its display value.
 * @return {string} The markup-free cell text.
 * @function cellAriaLabel
 * @memberOf module:for-react
 */
export function cellAriaLabel(cell: KeyValue | undefined): string {
  const text = `${cell?.["value"] ?? ""}`
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text || `${cell?.["prop"] ?? "Table data cell"}`;
}

/**
 * @description Shared headless table pipeline used by `DecafTable` and `DecafEditableTable`.
 * @summary Wires `useRgxList` with the cell-row `transformResults` mapping, derives the
 * sequenced columns and row operations, resolves the filter options and deep-link search,
 * handles cell and row actions, infinite scroll and update refreshes.
 * @template M - Model type handled by the table.
 * @param {ITableHookOptions<M>} options - Table and list options.
 * @return {ITableHook<M>} The table hook surface.
 * @function useTable
 * @memberOf module:for-react
 * @example
 * ```tsx
 * const table = useTable({ mapper, children, allowOperations: true });
 * ```
 */
export function useTable<M extends Model = Model>(
  options: ITableHookOptions<M>
): ITableHook<M> {
  const {
    children = [],
    allowOperations = true,
    filterModel,
    filterOptions = [],
    maxContentLength = -1,
    preserve = ["userId"],
    locale: localeProp,
    name = "TableComponent",
    route = "",
    pk: pkProp = "",
    resolveColumns,
    skipModelDerivation = false,
    mapWithoutMapper = "passthrough",
    autoRefresh = true,
    rowsForColumns,
    empty,
    onFilter,
    mapper: mapperProp,
    ...listInput
  } = options;
  const locale = localeProp ?? "component.list";
  const operations = listInput.operations ?? CrudOperationRoles;
  const base = useRgxBase({
    node: listInput.node,
    name,
    locale,
    operation: listInput.operation ?? "",
    operations,
    blockOperations: listInput.blockOperations,
    route,
  });
  const translate = base.translateKey;
  const tableRef = useRef<HTMLDivElement | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const childrenRef = useRef(children);
  childrenRef.current = children;
  const maxContentLengthRef = useRef(maxContentLength);
  maxContentLengthRef.current = maxContentLength;
  const preserveRef = useRef(preserve);
  preserveRef.current = preserve;
  const routeRef = useRef(route);
  routeRef.current = route;
  const pkRef = useRef(pkProp);
  pkRef.current = pkProp;
  const rowOperationsRef = useRef<CrudOperations[]>([]);
  const mapperRef = useRef<KeyValue | UIFunctionLike | undefined>(undefined);
  const columnsRef = useRef<string[]>([]);
  const dataColumnsRef = useRef<string[]>([]);
  const filterByRef = useRef(listInput.filterBy ?? "");
  filterByRef.current = listInput.filterBy ?? "";
  const filterValueRef = useRef<string | undefined>(undefined);
  const listRef = useRef<IRgxList<M>>(undefined as never);
  const tableApiRef = useRef<ITableHook<M>>(undefined as never);
  const initialisedRef = useRef(false);
  const onFilterRef = useRef(onFilter);
  onFilterRef.current = onFilter;

  const [filterValue, setFilterValue] = useState<string | undefined>(undefined);
  filterValueRef.current = filterValue;
  const [resolvedFilterOptions, setResolvedFilterOptions] = useState<
    SelectOption[]
  >([]);

  const modelSource = listInput.model ?? listInput.modelName;
  const derivedMapper = skipModelDerivation
    ? undefined
    : deriveTableMapper(modelSource as Model | string | undefined);
  const hasExplicitObjectMapper =
    !!mapperProp &&
    typeof mapperProp === "object" &&
    Object.keys(mapperProp).length > 0;
  const mapper = hasExplicitObjectMapper
    ? mapperProp
    : (derivedMapper ?? mapperProp);
  mapperRef.current = mapper;
  const mapperColumns = resolveSequenceColumns(mapper);
  const firstRow = rowsForColumns?.[0];
  const baseColumns = resolveColumns
    ? resolveColumns({ mapper, mapperColumns, firstRow })
    : mapperColumns;
  const allowedOperations =
    allowOperations &&
    [OperationKeys.READ, OperationKeys.UPDATE, OperationKeys.DELETE].some(
      (operation) => base.isAllowed(operation, operations)
    );
  const rowOperations: CrudOperations[] = allowedOperations
    ? operations
    : [];
  rowOperationsRef.current = rowOperations;
  const dataColumns = baseColumns.filter((key) => key !== "actions");
  const columns =
    rowOperations.length && !baseColumns.includes("actions")
      ? [...baseColumns, "actions"]
      : baseColumns;
  columnsRef.current = columns;
  dataColumnsRef.current = dataColumns;

  const applyChildEvents = useCallback(
    async (
      row: KeyValue,
      index: number,
      column: string,
      value: unknown,
      record: KeyValue
    ): Promise<void> => {
      const childDefinitions = childrenRef.current ?? [];
      const child = childDefinitions.find(
        (entry) =>
          ((entry?.["props"] as KeyValue | undefined)?.["name"] ??
            undefined) === column
      );
      const ownProps = optionsRef.current as unknown as KeyValue;
      const ownVisibility = ownProps?.["visibility"] as KeyValue | undefined;
      const node = optionsRef.current.node as IRgxNode | undefined;
      const visibility = resolveDefinitionVisibility(child, {
        inheritedHidden:
          isDefinitionVisibilityHidden(ownProps) ||
          ownVisibility?.["hidden"] === true,
        inheritedIncludeHidden:
          ownProps?.["includeHidden"] === true ||
          node?.session?.globals?.["includeHidden"] === true,
      });
      if (visibility.shouldSkip) return;
      const events = (child?.["props"] as KeyValue | undefined)?.["events"];
      if (!events || typeof events !== "object") return;
      const eventsToResolve = visibility.shouldRenderHidden
        ? Object.fromEntries(
            Object.entries(events as Record<string, UIFunctionLike>).filter(
              ([key]) => key !== RENDER_EVENT
            )
          )
        : (events as Record<string, UIFunctionLike>);
      let resolved: Record<string, UIFunctionLike>;
      try {
        resolved = resolveChildEventHandlers(eventsToResolve);
      } catch (error) {
        tableLogger
          .for("mapResults")
          .error(
            `Error resolving child events for column "${column}". ${(error as Error)?.message || error}`
          );
        return;
      }
      for (const [eventName, handler] of Object.entries(resolved)) {
        try {
          if (eventName === RENDER_EVENT) {
            (row[`${index}`] as KeyValue)["value"] = await handler.call(
              tableApiRef.current,
              tableApiRef.current,
              column,
              value,
              eventName,
              record
            );
          }
          if (eventName === "handleClick" || eventName === "handleAction") {
            (row[`${index}`] as KeyValue)["handler"] = handler;
          }
        } catch (error) {
          tableLogger
            .for("mapResults")
            .error(
              `Error mapping child events for column "${column}". ${(error as Error)?.message || error}`
            );
          (row[`${index}`] as KeyValue)["value"] = value;
        }
      }
    },
    []
  );

  const buildRecords = useCallback(
    async (
      records: KeyValue[],
      api?: IRgxList<M>
    ): Promise<KeyValue[]> => {
      const currentMapper = mapperRef.current;
      const pk = `${api?.pk || pkRef.current || ""}`;
      if (
        !currentMapper ||
        typeof currentMapper === "function" ||
        !Object.keys(currentMapper).length
      ) {
        if (currentMapper && typeof currentMapper === "function") {
          return records;
        }
        if (mapWithoutMapper === "rows") {
          const currentColumns = dataColumnsRef.current;
          return records.map((record) =>
            buildSimpleRow(record, currentColumns, pk)
          );
        }
        return records;
      }
      return Promise.all(
        records.map(async (record) => {
          const row: KeyValue = { _data: record };
          for (const [index, column] of dataColumnsRef.current.entries()) {
            const properties = (currentMapper as KeyValue)[column] as
              | KeyValue
              | undefined;
            const raw = record[column];
            const value = properties?.["valueParserFn"]
              ? await (properties["valueParserFn"] as UIFunctionLike)(
                  tableApiRef.current,
                  column,
                  raw,
                  record
                )
              : raw;
            row[`${index}`] = { prop: column, value, index };
            await applyChildEvents(row, index, column, value, record);
          }
          row["uid"] = { prop: pk, value: pk ? record[pk] : undefined };
          return row;
        })
      );
    },
    [applyChildEvents, mapWithoutMapper]
  );

  const transformResults = useCallback(
    async (records: KeyValue[], api: IRgxList<M>): Promise<KeyValue[]> =>
      buildRecords(records, api),
    [buildRecords]
  );

  const list = useRgxList<M>({
    ...listInput,
    transformResults,
  } as IRgxListOptions<M>);
  listRef.current = list;
  const baseRef = useRef(base);
  baseRef.current = base;

  const listFilterOptions = filterOptions.length
    ? filterOptions
    : resolvedFilterOptions;
  const filterSelectOptions: SelectOption[] = [
    { value: "", text: `${locale}.table.filter.all` },
    ...listFilterOptions,
  ];

  const resolvedModel =
    listInput.model && typeof listInput.model !== "string"
      ? (listInput.model as Model)
      : undefined;
  const resolvedType =
    (listInput.type as ListComponentsTypes | undefined) ??
    ListComponentsTypes.PAGINATED;
  const resolvedEmpty = resolveEmptyOptions(empty, {
    route,
    modelSource: modelSource as Model | string | undefined,
    operations: list.effectiveOperations,
  });

  const resolveFilterModelOptions = useCallback(async (): Promise<
    SelectOption[]
  > => {
    const source = optionsRef.current.filterModel;
    if (!source) return [];
    if (typeof source === "function") {
      return (await source()) ?? [];
    }
    const modelName =
      typeof source === "string"
        ? source
        : (source as Model).constructor?.name ?? "";
    const resolved = getModelAndRepository(modelName || (source as string));
    const repository = resolved?.repository;
    if (!repository) return [];
    const records = (await (
      repository as unknown as {
        query(condition?: unknown, orderBy?: unknown): Promise<KeyValue[]>;
      }
    ).query()) as KeyValue[];
    const mapperFn = optionsRef.current.filterOptionsMapper;
    const pk = resolved.pk;
    return (records ?? []).map((record) => {
      if (mapperFn) return mapperFn(record);
      const value = record[pk] ?? record["id"] ?? record["value"] ?? "";
      const text =
        record["name"] ?? record["text"] ?? record["label"] ?? `${value}`;
      return { value: String(value), text: String(text) };
    });
  }, []);

  const handleFilterSelection = useCallback(
    async (value?: string): Promise<void> => {
      const previous = filterValueRef.current;
      setFilterValue(value);
      filterValueRef.current = value;
      if (value === undefined) {
        if (previous !== undefined) {
          await listRef.current.clearSearch();
          onFilterRef.current?.(undefined);
          optionsRef.current.node?.emit("filterEvent", undefined);
        }
        return;
      }
      const query = {
        query: [
          { index: filterByRef.current, value, condition: "Equal" },
        ],
      } as IFilterQuery;
      await listRef.current.handleSearch(query);
      onFilterRef.current?.(query);
      optionsRef.current.node?.emit("filterEvent", query);
    },
    []
  );

  const handleFilterSelectChange = useCallback(
    async (
      detail: { value?: unknown; event?: Event } | undefined
    ): Promise<void> => {
      const value = detail?.value;
      await handleFilterSelection(
        value === "" || value === undefined || value === null
          ? undefined
          : `${value}`
      );
    },
    [handleFilterSelection]
  );

  const clearFilter = useCallback(
    async (event?: {
      preventDefault?: () => void;
      stopPropagation?: () => void;
    }): Promise<void> => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (filterValueRef.current !== undefined) {
        setFilterValue(undefined);
        filterValueRef.current = undefined;
        await listRef.current.clearSearch();
        onFilterRef.current?.(undefined);
        optionsRef.current.node?.emit("filterEvent", undefined);
      }
    },
    []
  );

  const handleClick = useCallback(async (event: unknown): Promise<void> => {
    if (typeof event !== "object" || event === null) return;
    const rowEvent = event as { uid?: unknown; action?: unknown };
    const uid = rowEvent.uid == null ? "" : String(rowEvent.uid);
    const action = rowEvent.action as CrudOperations | undefined;
    if (
      routeRef.current &&
      uid &&
      action &&
      rowOperationsRef.current.includes(action)
    ) {
      await baseRef.current.changeOperation(action, uid);
    }
    await listRef.current.handleClick(event);
  }, []);

  const handleRowAction = useCallback(
    async (
      event: unknown,
      uid: unknown,
      action: CrudOperations
    ): Promise<void> => {
      const carrier = event as
        | {
            preventDefault?: () => void;
            stopPropagation?: () => void;
          }
        | null
        | undefined;
      carrier?.preventDefault?.();
      carrier?.stopPropagation?.();
      const enriched =
        event && typeof event === "object"
          ? Object.assign(event, { uid, action })
          : { uid, action };
      await tableApiRef.current.handleClick(enriched);
    },
    []
  );

  const handleCellAction = useCallback(
    async (
      event: unknown,
      handler: UIFunctionLike | undefined,
      row: KeyValue,
      prop: string
    ): Promise<void> => {
      const record = row?.["_data"] as KeyValue | undefined;
      const pk = `${listRef.current?.pk || pkRef.current || ""}`;
      const uid = `${
        (row?.["uid"] as KeyValue | undefined)?.["value"] ??
        (pk ? record?.[pk] : undefined) ??
        ""
      }`;
      if (handler) {
        const result = await handler(
          tableApiRef.current,
          event,
          prop,
          uid,
          record ?? optionsRef.current.model
        );
        if (typeof result === "function") {
          (result as UIFunctionLike)();
        }
        return;
      }
      const selection =
        typeof window !== "undefined"
          ? window.getSelection?.()?.toString?.()
          : undefined;
      if (!selection) {
        await tableApiRef.current.handleRowAction(
          event,
          uid,
          OperationKeys.READ as CrudOperations
        );
      }
    },
    []
  );

  const handleCellKeydown = useCallback(
    (
      event: {
        target?: unknown;
        currentTarget?: unknown;
        key?: string;
        preventDefault?: () => void;
      },
      handler: UIFunctionLike | undefined,
      row: KeyValue,
      prop: string
    ): void => {
      if (event.target !== event.currentTarget) return;
      if (event.key === " ") event.preventDefault?.();
      void tableApiRef.current.handleCellAction(event, handler, row, prop);
    },
    []
  );

  const handleInfinite = useCallback(async (event: unknown): Promise<void> => {
    const current = listRef.current;
    if (current.loadMoreData && !current.searching) {
      await current.refresh(true);
    }
    const payload = event as
      | {
          target?: { complete?: () => void };
          detail?: { complete?: () => void };
          complete?: () => void;
        }
      | null
      | undefined;
    const complete =
      payload?.target?.complete ??
      payload?.detail?.complete ??
      payload?.complete;
    complete?.();
  }, []);

  const handleUpdate = useCallback(async (): Promise<void> => {
    await listRef.current.refresh(true);
  }, []);

  const handleSearch = useCallback(
    async (
      rawValue?: string | IFilterQuery | CustomEvent
    ): Promise<void> => {
      await listRef.current.handleSearch(rawValue);
    },
    []
  );

  const handlePaginate = useCallback(
    async (event: IPaginationCustomEvent | number): Promise<void> => {
      await listRef.current.handlePaginate(event);
    },
    []
  );

  const refresh = useCallback(async (force?: boolean): Promise<void> => {
    await listRef.current.refresh(force);
  }, []);

  useEffect(() => {
    if (initialisedRef.current) return;
    initialisedRef.current = true;
    const run = async (): Promise<void> => {
      let pendingSearch: string | IFilterQuery | undefined =
        optionsRef.current.searchValue;
      const filterParam = baseRef.current.router.getQueryParamValue("filter");
      if (typeof filterParam === "string" && filterParam) {
        pendingSearch = {
          query: [
            {
              index: filterParam,
              condition: "Equal",
              value: baseRef.current.router.getQueryParamValue("value"),
            },
          ],
          sort: { value: filterParam, direction: OrderDirection.ASC },
        } as IFilterQuery;
      }
      if (optionsRef.current.filterModel) {
        const resolved = await resolveFilterModelOptions();
        setResolvedFilterOptions(resolved);
      }
      if (!autoRefresh) return;
      if (pendingSearch !== undefined) {
        await listRef.current.handleSearch(pendingSearch);
      } else {
        await listRef.current.refresh();
      }
    };
    void run();
  }, [autoRefresh, resolveFilterModelOptions]);

  const latestPk = `${list.pk || pkProp || ""}`;
  const api: ITableHook<M> = {
    list,
    locale,
    translate,
    resolvedModel,
    resolvedType,
    mapper,
    columns,
    dataColumns,
    rowOperations,
    filterValue,
    filterOptions: listFilterOptions,
    filterSelectOptions,
    filterModel,
    maxContentLength,
    preserve,
    pk: latestPk,
    tableRef,
    resolvedEmpty: resolvedEmpty,
    handleSearch,
    handleFilterSelection,
    handleFilterSelectChange,
    clearFilter,
    handleCellAction,
    handleCellKeydown,
    handleRowAction,
    handleClick,
    handleInfinite,
    handleUpdate,
    handlePaginate,
    refresh,
    cellAriaLabel,
    buildRecords,
  };
  tableApiRef.current = api;
  return api;
}
