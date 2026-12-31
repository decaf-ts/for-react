/**
 * @module lib/components/editable-table
 * @description Inline-editable table component module.
 * @summary Exposes {@link DecafEditableTable}, the React counterpart of the for-angular
 * `DcfEditableTableComponent` registered as `ngx-decaf-editable-table`. It composes the shared
 * table pipeline ({@link useTable}) and
 * renders each cell as a {@link DecafInputField}, paired with per-row removal and an add-row
 * action below the table. Supports both explicit `columns` + `rows` state and inherited
 * mapper / `@uitablecol` column derivation.
 */
import React, {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import { IonInfiniteScroll, IonInfiniteScrollContent } from "@ionic/react";
import type {
  IFilterQuery,
  IPaginationCustomEvent,
} from "../../engine/interfaces.js";
import { ListComponentsTypes } from "../../engine/constants.js";
import type { KeyValue } from "../../engine/types.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafEmptyState } from "../empty-state/DecafEmptyState.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafInputField } from "../form-elements/input-field/DecafInputField.js";
import { DecafSelect } from "../form-elements/select/DecafSelect.js";
import { DecafPagination } from "../pagination/DecafPagination.js";
import { DecafSearchbar } from "../searchbar/DecafSearchbar.js";
import type { DecafTableProps } from "../table/DecafTable.js";
import type { ITableColumnContext } from "../table/useTable.js";
import { buildSimpleRow, useTable } from "../table/useTable.js";
import type {
  IEditableTableColumn,
  IEditableTableCellEditEvent,
  IEditableTableRowEvent,
  IEditableTableTheme,
} from "./theme.js";
import { editableTableTheme } from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafEditableTable} through its React 19 `ref`.
 * @summary Mirrors the for-angular editable table methods host code drives programmatically:
 * cell edits, row add and remove, search, filter reset, refresh and paging.
 * @interface DecafEditableTableHandle
 * @memberOf module:for-react
 */
export interface DecafEditableTableHandle {
  /** @description Applies a cell input change to `rows`, syncs items and emits the cell edit event. */
  handleCellInput(
    rowIndex: number,
    column: IEditableTableColumn,
    detail?: { value?: unknown }
  ): void;
  /** @description Appends a row (`newRowFactory` or empty defaults) and emits the row added event. */
  handleAddRow(): void;
  /** @description Removes the row at `rowIndex` and emits the row removed event. */
  handleRemoveRow(rowIndex: number): void;
  /** @description Applies a search term or structured filter query to the table. */
  handleSearch(rawValue?: string | IFilterQuery | CustomEvent): Promise<void>;
  /** @description Applies a filter select value (undefined clears the active filter). */
  handleFilterSelection(value?: string): Promise<void>;
  /** @description Clears the active filter and reloads the unfiltered data set. */
  clearFilter(event?: {
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }): Promise<void>;
  /** @description Refetches the current page after a record update. */
  handleUpdate(model?: unknown, uid?: unknown): Promise<void>;
  /** @description Refreshes the table data; `force` bypasses the cached items. */
  refresh(force?: boolean): Promise<void>;
  /** @description Forwards a pagination event to the list paging pipeline. */
  handlePaginate(event: IPaginationCustomEvent | number): Promise<void>;
  /** @description Loads the next page in infinite mode and completes the scroll control. */
  handleInfinite(event?: unknown): Promise<void>;
}

/**
 * @description Public props accepted by {@link DecafEditableTable}.
 * @summary Inherits the {@link DecafTableProps} contract with `showSearchbar` and
 * `allowOperations` defaulting to `false`, and adds the editable rows, column definitions,
 * row factory, label keys, add/remove/disabled gating and edit/row callbacks.
 * @interface DecafEditableTableProps
 * @template M - Model type represented by each table row.
 * @memberOf module:for-react
 */
export interface DecafEditableTableProps<M extends Model = Model>
  extends Omit<DecafTableProps<M>, "ref" | "theme"> {
  /** @description Consumer theme override merged one level deep over {@link editableTableTheme}. */
  theme?: ThemeOverride<IEditableTableTheme>;
  /** @description Writable array of row records displayed and mutated by the editable table; default `[]`. */
  rows?: Record<string, unknown>[];
  /** @description Explicit editable column definitions; when non-empty wins over mapper derivation; default `[]`. */
  columns?: IEditableTableColumn[];
  /** @description Factory creating the row appended by `handleAddRow`. */
  newRowFactory?: (
    rows: Record<string, unknown>[],
    columns: IEditableTableColumn[]
  ) => Record<string, unknown>;
  /** @description Translation key or text for the add-row button label; default `component.editable_table.add_row`. */
  addRowLabel?: string;
  /** @description Translation key or text for each remove button `aria-label`, supporting `{index}` (1-based); default `component.editable_table.remove_row`. */
  removeRowLabel?: string;
  /** @description Translation key or text for the hidden remove-column header; default `component.editable_table.remove_column`. */
  removeColumnLabel?: string;
  /** @description Translation key or text for the caption; default `component.editable_table.title`. */
  tableCaption?: string;
  /** @description Whether the add-row button renders; default `true`. */
  allowAdd?: boolean;
  /** @description Whether the trailing remove-row column renders; default `true`. */
  allowRemove?: boolean;
  /** @description Read-only mode: cells show read-only values and add/remove controls hide; default `false`. */
  readonly?: boolean;
  /** @description Disables cell inputs and row mutation actions; default `false`. */
  disabled?: boolean;
  /** @description Default `required` flag forwarded to cell inputs; default `true`. */
  required?: boolean;
  /** @description Shows the inherited searchbar row; default `false` for inline tables. */
  showSearchbar?: boolean;
  /** @description Gates the inherited row CRUD actions column; default `false` for inline tables. */
  allowOperations?: boolean;
  /** @description Emits whenever a cell input updates a row value. */
  onCellEdit?: (event: IEditableTableCellEditEvent) => void;
  /** @description Emits after a new row is appended to `rows`. */
  onRowAdded?: (event: IEditableTableRowEvent) => void;
  /** @description Emits after a row is removed from `rows`. */
  onRowRemoved?: (event: IEditableTableRowEvent) => void;
  /** @description Emits the updated rows array whenever the table mutates `rows`. */
  onRowsChange?: (rows: Record<string, unknown>[]) => void;
  /** @description React 19 ref exposing the imperative editable table handle. */
  ref?: React.Ref<DecafEditableTableHandle>;
}

/**
 * @description Converts a numeric cell string into a finite number, coercing non-finite input to zero.
 * @param {string} value - Raw string value from the input element.
 * @return {number} Finite number or `0`.
 * @function numberOf
 * @memberOf module:for-react
 */
/** @description Stable empty rows default preventing effect resets on every render. */
const EMPTY_ROWS: Record<string, unknown>[] = [];
/** @description Stable empty columns default preventing column resolution churn on every render. */
const EMPTY_COLUMNS: IEditableTableColumn[] = [];

function numberOf(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * @description Builds default empty values for each column when no custom factory is supplied.
 * @param {IEditableTableColumn[]} columns - Resolved editable columns.
 * @return {Record<string, unknown>} The default row record.
 * @function createEmptyRow
 * @memberOf module:for-react
 */
function createEmptyRow(
  columns: IEditableTableColumn[]
): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const column of columns) {
    row[column.key] = (column.type ?? "text") === "number" ? 0 : "";
  }
  return row;
}

/**
 * @description Inline-editable data table composing the shared table pipeline.
 * @summary Resolves explicit `columns` over mapper columns over first-row keys, renders inline
 * rows without repository fetch (or hydrates rows from mapped records in repository mode),
 * renders one {@link DecafInputField} per cell paired with an `sr-only` label, coerces numeric
 * cells, emits `onCellEdit`/`onRowAdded`/`onRowRemoved`, and gates cells and row actions through
 * `readonly`/`disabled`/`allowAdd`/`allowRemove`.
 * @template M - Model type represented by each table row.
 * @param {DecafEditableTableProps<M>} props - Editable table inputs, callbacks, theme and ref.
 * @return {React.ReactElement} The rendered editable table shell.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafEditableTable
 *   columns={[{ key: "name", labelKey: "component.table.name.label", type: "text" }]}
 *   rows={[{ name: "Row 1" }]}
 *   onCellEdit={(event) => save(event)}
 * />
 * ```
 */
export function DecafEditableTable<M extends Model = Model>(
  props: DecafEditableTableProps<M>
): React.ReactElement {
  const {
    theme,
    className = "",
    uid,
    locale: localeProp,
    tableCaption = "component.editable_table.title",
    onSearch,
    ref,
    rows: rowsPropInput,
    columns: columnsPropInput,
    newRowFactory: _newRowFactory,
    addRowLabel = "component.editable_table.add_row",
    removeRowLabel = "component.editable_table.remove_row",
    removeColumnLabel = "component.editable_table.remove_column",
    allowAdd = true,
    allowRemove = true,
    readonly = false,
    disabled = false,
    required = true,
    showSearchbar = false,
    allowOperations = false,
    ...rest
  } = props;
  void _newRowFactory;
  const rowsProp = rowsPropInput ?? EMPTY_ROWS;
  const columnsProp = columnsPropInput ?? EMPTY_COLUMNS;
  const resolvedTheme = mergeTheme<IEditableTableTheme>(
    editableTableTheme,
    theme
  );
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const hostUid = uid ?? reactUid;
  const propsRef = useRef(props);
  propsRef.current = props;

  const [rowsState, setRowsState] = useState<Record<string, unknown>[]>(() => [
    ...(rowsProp ?? []),
  ]);
  const rowsRef = useRef(rowsState);
  rowsRef.current = rowsState;
  const [inlineRowsActive, setInlineRowsActive] = useState<boolean>(
    () => (rowsProp?.length ?? 0) > 0
  );
  const hydratingRef = useRef(false);
  const previousRowsPropRef = useRef(rowsProp);

  const modelSource = props.model ?? props.modelName;
  const inline =
    columnsProp.length > 0 ||
    inlineRowsActive ||
    (!modelSource && !props.source);
  const initialAutoRefreshRef = useRef<boolean>(
    !(
      columnsProp.length > 0 ||
      (rowsProp?.length ?? 0) > 0 ||
      (!modelSource && !props.source)
    )
  );

  const resolveColumns = useCallback((context: ITableColumnContext) => {
    const configured = propsRef.current.columns ?? [];
    if (configured.length) return configured.map((column) => column.key);
    if (context.mapperColumns.length) return context.mapperColumns;
    return context.firstRow ? Object.keys(context.firstRow) : [];
  }, []);

  const table = useTable<M>({
    model: rest.model,
    modelName: rest.modelName,
    modelId: rest.modelId,
    repository: rest.repository,
    filter: rest.filter,
    filterBy: rest.filterBy,
    start: rest.start,
    limit: rest.limit,
    sortDirection: rest.sortDirection,
    sortBy: rest.sortBy,
    indexes: rest.indexes,
    searchValue: rest.searchValue,
    operation: rest.operation,
    operations: rest.operations,
    blockOperations: rest.blockOperations,
    handlers: rest.handlers,
    notification: rest.notification,
    isModalChild: rest.isModalChild,
    componentName: rest.componentName,
    data: rest.data,
    onRefresh: rest.onRefresh,
    onClick: rest.onClick,
    onListen: rest.onListen,
    item: rest.item,
    type: rest.type,
    loadMoreData: rest.loadMoreData,
    customSource: rest.customSource,
    source: rest.source,
    node: rest.node,
    mapper: rest.mapper,
    children: rest.children,
    allowOperations,
    filterModel: rest.filterModel,
    filterOptions: rest.filterOptions,
    filterLabel: rest.filterLabel,
    filterOptionsMapper: rest.filterOptionsMapper,
    maxContentLength: rest.maxContentLength,
    preserve: rest.preserve,
    empty: rest.empty,
    locale: localeProp,
    name: "EditableTableComponent",
    route: rest.route,
    pk: rest.pk,
    resolveColumns,
    skipModelDerivation: columnsProp.length > 0,
    mapWithoutMapper: "rows",
    autoRefresh: initialAutoRefreshRef.current,
    rowsForColumns: rowsState,
    onFilter: rest.onFilter,
  });

  const {
    list,
    locale,
    translate,
    resolvedType,
    mapper,
    rowOperations,
    filterValue,
    filterSelectOptions,
  } = table;

  const resolvedColumns: IEditableTableColumn[] = columnsProp.length
    ? columnsProp
    : table.dataColumns.map((key) => ({
        key,
        labelKey: `${locale}.${key}.label`,
        type: "text" as const,
      }));
  const resolvedColumnsRef = useRef(resolvedColumns);
  resolvedColumnsRef.current = resolvedColumns;

  const hasMapper =
    !!mapper &&
    (typeof mapper === "function" || Object.keys(mapper).length > 0);
  const searchTerm = list.searching ? list.parseSearchValue() : "";
  const visibleRows = searchTerm
    ? rowsState.filter((row) =>
        Object.values(row).some((value) =>
          `${value}`.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    : rowsState;

  const [mappedInlineRows, setMappedInlineRows] = useState<KeyValue[]>([]);
  const columnsKey = table.dataColumns.join("|");
  useEffect(() => {
    if (!inline || !hasMapper) return;
    let active = true;
    const currentTerm = searchTerm.toLowerCase();
    const records = currentTerm
      ? rowsRef.current.filter((row) =>
          Object.values(row).some((value) =>
            `${value}`.toLowerCase().includes(currentTerm)
          )
        )
      : rowsRef.current;
    void table.buildRecords(records).then((mapped) => {
      if (active) setMappedInlineRows(mapped);
    });
    return () => {
      active = false;
    };
  }, [
    inline,
    hasMapper,
    rowsState,
    searchTerm,
    columnsKey,
    table.buildRecords,
  ]);

  // Syncs a changed `rows` prop (parent-controlled or render hook `node.setInput`) into state.
  useEffect(() => {
    if (rowsProp === previousRowsPropRef.current) return;
    previousRowsPropRef.current = rowsProp;
    const next = [...(rowsProp ?? [])];
    if (!hydratingRef.current && next.length > 0) setInlineRowsActive(true);
    rowsRef.current = next;
    setRowsState(next);
  }, [rowsProp]);

  // Hydrates the editable rows from mapped records in repository mode.
  useEffect(() => {
    if (inline) return;
    const items = list.items;
    const hydrated = items.map(
      (entry) =>
        (entry["_data"] as Record<string, unknown> | undefined) ??
        (entry as Record<string, unknown>)
    );
    const current = rowsRef.current;
    if (
      hydrated.length === current.length &&
      hydrated.every((row, index) => row === current[index])
    ) {
      return;
    }
    hydratingRef.current = true;
    try {
      rowsRef.current = hydrated;
      setRowsState(hydrated);
    } finally {
      hydratingRef.current = false;
    }
  }, [inline, list.items]);

  const pkValue = table.pk || rest.pk || "";
  const inlineItems = !inline
    ? []
    : hasMapper
      ? mappedInlineRows
      : visibleRows.map((row) => buildSimpleRow(row, table.dataColumns, pkValue));
  const items = inline ? inlineItems : list.items;

  const cellId = (column: IEditableTableColumn, rowIndex: number): string =>
    `${hostUid}-${column.key}-${rowIndex}`;
  const columnLabel = (column: IEditableTableColumn): string =>
    column.labelKey || `${locale}.${column.key}.label`;
  const headerCellClass = (key: string): string =>
    `${resolvedTheme.headerCell} dcf-th-${key}`.trim();
  const cellInputClass = (column: IEditableTableColumn): string =>
    column.className
      ? `${resolvedTheme.cellInput} ${column.className}`.trim()
      : resolvedTheme.cellInput;

  const handleCellInput = useCallback(
    (
      rowIndex: number,
      column: IEditableTableColumn,
      detail?: { value?: unknown }
    ): void => {
      const currentProps = propsRef.current;
      if (
        currentProps.readonly ||
        currentProps.disabled ||
        column.readonly ||
        column.disabled
      ) {
        return;
      }
      const currentRows = rowsRef.current;
      if (rowIndex < 0 || rowIndex >= currentRows.length) return;
      const rawValue =
        detail?.value === null || detail?.value === undefined
          ? ""
          : `${detail.value}`;
      const coerced =
        (column.type ?? "text") === "number"
          ? numberOf(rawValue)
          : rawValue;
      const updatedRow: Record<string, unknown> = {
        ...currentRows[rowIndex],
        [column.key]: coerced,
      };
      const nextRows = currentRows.map((row, index) =>
        index === rowIndex ? updatedRow : row
      );
      rowsRef.current = nextRows;
      setRowsState(nextRows);
      setInlineRowsActive(true);
      const event: IEditableTableCellEditEvent = {
        rowIndex,
        column,
        rawValue,
        value: coerced,
        row: updatedRow,
      };
      currentProps.onCellEdit?.(event);
      currentProps.node?.emit("cellEditEvent", event);
      currentProps.onRowsChange?.(nextRows);
    },
    []
  );

  const handleAddRow = useCallback((): void => {
    const currentProps = propsRef.current;
    const canAdd = currentProps.allowAdd ?? true;
    if (!canAdd || currentProps.readonly || currentProps.disabled) return;
    const currentRows = rowsRef.current;
    const columnsForRow = resolvedColumnsRef.current;
    const factory = currentProps.newRowFactory;
    const newRow = factory
      ? { ...factory(currentRows, columnsForRow) }
      : createEmptyRow(columnsForRow);
    const nextRows = [...currentRows, newRow];
    rowsRef.current = nextRows;
    setRowsState(nextRows);
    setInlineRowsActive(true);
    const event: IEditableTableRowEvent = {
      rowIndex: nextRows.length - 1,
      row: newRow,
      rows: nextRows,
    };
    currentProps.onRowAdded?.(event);
    currentProps.node?.emit("rowAddedEvent", event);
    currentProps.onRowsChange?.(nextRows);
  }, []);

  const handleRemoveRow = useCallback((rowIndex: number): void => {
    const currentProps = propsRef.current;
    const canRemove = currentProps.allowRemove ?? true;
    if (!canRemove || currentProps.readonly || currentProps.disabled) return;
    const currentRows = rowsRef.current;
    if (rowIndex < 0 || rowIndex >= currentRows.length) return;
    const removed = currentRows[rowIndex];
    const nextRows = currentRows.filter((_, index) => index !== rowIndex);
    rowsRef.current = nextRows;
    setRowsState(nextRows);
    setInlineRowsActive(true);
    const event: IEditableTableRowEvent = {
      rowIndex,
      row: removed,
      rows: nextRows,
    };
    currentProps.onRowRemoved?.(event);
    currentProps.node?.emit("rowRemovedEvent", event);
    currentProps.onRowsChange?.(nextRows);
  }, []);

  useImperativeHandle<DecafEditableTableHandle, DecafEditableTableHandle>(
    ref,
    () => ({
      handleCellInput,
      handleAddRow,
      handleRemoveRow,
      handleSearch: table.handleSearch,
      handleFilterSelection: table.handleFilterSelection,
      clearFilter: table.clearFilter,
      handleUpdate: table.handleUpdate,
      refresh: table.refresh,
      handlePaginate: table.handlePaginate,
      handleInfinite: table.handleInfinite,
    }),
    [
      handleCellInput,
      handleAddRow,
      handleRemoveRow,
      table.handleSearch,
      table.handleFilterSelection,
      table.clearFilter,
      table.handleUpdate,
      table.refresh,
      table.handlePaginate,
      table.handleInfinite,
    ]
  );

  const showAddRow = allowAdd && !readonly;
  const showRemoveColumn = allowRemove && !readonly;
  const disablePaginationPages = rest.disablePaginationPages ?? false;
  const truncatePaginationPages = rest.truncatePaginationPages ?? true;
  const scrollThreshold = rest.scrollThreshold ?? "15%";
  const scrollPosition = rest.scrollPosition ?? "bottom";
  const loadingSpinner = rest.loadingSpinner ?? "circular";
  const containerClass =
    `${resolvedTheme.tableContainer}${items.length ? "" : " dcf-empty"}`.trim();
  const handleSearchValue = (value?: string): void => {
    onSearch?.(value);
    rest.node?.emit("searchEvent", value);
    void table.handleSearch(value);
  };

  return (
    <div id={uid} className={className || undefined}>
      {showSearchbar ? (
        <div className={resolvedTheme.gridActions}>
          <DecafSearchbar
            model={table.resolvedModel}
            locale={locale}
            emitEventToWindow={false}
            debounce={rest.isModalChild ? 800 : 500}
            placeholder={rest.searchbarPlaceholder || undefined}
            showShortcutBadge={rest.showShortcutBadge ?? false}
            onSearch={handleSearchValue}
          />
          {rest.filterModel ? (
            <div className={resolvedTheme.filterContainer}>
              <DecafSelect
                className={resolvedTheme.filterSelect}
                value={filterValue ?? ""}
                options={filterSelectOptions}
                translatable
                placeholder={
                  rest.filterLabel ||
                  translate(`${locale}.table.filter.label`)
                }
                onChange={(detail) =>
                  void table.handleFilterSelectChange(detail)
                }
              />
              {filterValue ? (
                <button
                  type="button"
                  aria-label={translate(`${locale}.table.filter.clear`)}
                  onClick={(event) => void table.clearFilter(event)}
                >
                  <DecafIcon name="ti-input-x" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={containerClass} tabIndex={-1} ref={table.tableRef}>
        {items.length || !list.searching ? (
          <table className={resolvedTheme.table}>
            <caption className={resolvedTheme.srOnly}>
              {translate(tableCaption)}
            </caption>
            <thead>
              <tr className={resolvedTheme.headerRow}>
                {resolvedColumns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={headerCellClass(column.key)}
                  >
                    {translate(columnLabel(column))}
                  </th>
                ))}
                {showRemoveColumn ? (
                  <th
                    scope="col"
                    className={resolvedTheme.headerActionCell}
                  >
                    <span className={resolvedTheme.srOnly}>
                      {translate(removeColumnLabel)}
                    </span>
                  </th>
                ) : null}
                {rowOperations.length ? (
                  <th
                    scope="col"
                    className={headerCellClass("actions")}
                  >
                    {translate(`${locale}.actions.label`)}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {items.map((row, rowIndex) => {
                const rowKey = list.trackItemFn(rowIndex, row);
                const uidValue = (row["uid"] as KeyValue | undefined)?.[
                  "value"
                ];
                return (
                  <tr key={rowKey} className={resolvedTheme.bodyRow}>
                    {resolvedColumns.map((column, colIndex) => {
                      const cell = row[`${colIndex}`] as
                        | KeyValue
                        | undefined;
                      return (
                        <td key={column.key} className={resolvedTheme.bodyCell}>
                          <label
                            className={resolvedTheme.srOnly}
                            htmlFor={cellId(column, rowIndex)}
                          >
                            {translate(columnLabel(column))} {rowIndex + 1}
                          </label>
                          <div className={cellInputClass(column)}>
                            <DecafInputField
                              name={column.key}
                              type={column.type ?? "text"}
                              size="small"
                              required={column.required ?? required}
                              readonly={readonly || column.readonly || false}
                              disabled={disabled || column.disabled || false}
                              placeholder={column.placeholder ?? ""}
                              min={column.min ?? ""}
                              max={column.max ?? ""}
                              step={column.step}
                              for={cellId(column, rowIndex)}
                              value={cell?.value}
                              onInput={(detail) =>
                                handleCellInput(rowIndex, column, detail)
                              }
                            />
                          </div>
                        </td>
                      );
                    })}
                    {showRemoveColumn ? (
                      <td className={resolvedTheme.actionCell}>
                        <DecafIcon
                          button
                          name="ti-trash"
                          color="danger"
                          disabled={disabled}
                          className={resolvedTheme.removeIcon}
                          ariaLabel={translate(removeRowLabel, {
                            index: rowIndex + 1,
                          })}
                          onClick={() => handleRemoveRow(rowIndex)}
                        />
                      </td>
                    ) : null}
                    {rowOperations.length ? (
                      <td className={resolvedTheme.colActions}>
                        {rowOperations.includes(OperationKeys.UPDATE) ? (
                          <DecafIcon
                            button
                            name="ti-edit"
                            color="primary"
                            ariaLabel={translate("operations.update.title")}
                            onClick={(event) =>
                              void table.handleRowAction(
                                event,
                                uidValue,
                                OperationKeys.UPDATE as CrudOperations
                              )
                            }
                          />
                        ) : rowOperations.includes(OperationKeys.READ) &&
                          !rowOperations.includes(OperationKeys.DELETE) ? (
                          <DecafIcon
                            button
                            name="ti-eye"
                            color="primary"
                            ariaLabel={translate("operations.read.title")}
                            onClick={(event) =>
                              void table.handleRowAction(
                                event,
                                uidValue,
                                OperationKeys.READ as CrudOperations
                              )
                            }
                          />
                        ) : null}
                        {rowOperations.includes(OperationKeys.DELETE) ? (
                          <DecafIcon
                            button
                            name="ti-trash"
                            color="danger"
                            ariaLabel={translate("operations.delete.title")}
                            onClick={(event) =>
                              void table.handleRowAction(
                                event,
                                uidValue,
                                OperationKeys.DELETE as CrudOperations
                              )
                            }
                          />
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <DecafEmptyState
            className={resolvedTheme.emptyState}
            translatable
            title="component.list.search.title"
            subtitle="component.list.search.subtitle"
            icon="search"
            searchValue={list.parseSearchValue()}
          />
        )}
      </div>

      {showAddRow ? (
        <div className={resolvedTheme.addRowContainer}>
          <DecafButton
            size="small"
            fill="outline"
            disabled={disabled}
            label={addRowLabel}
            onClick={() => handleAddRow()}
          />
        </div>
      ) : null}

      <div className={resolvedTheme.pagination}>
        {resolvedType === ListComponentsTypes.PAGINATED ||
        list.bookMarkPagination ? (
          <DecafPagination
            totalPages={list.pages}
            current={list.currentPage}
            disablePages={disablePaginationPages}
            truncatePages={truncatePaginationPages}
            bookMarkPagination={list.bookMarkPagination}
            nextBookmark={list.nextBookmark}
            table={table.tableRef}
            onClick={(event) => void table.handlePaginate(event)}
          />
        ) : null}
      </div>
      {resolvedType === ListComponentsTypes.INFINITE &&
      list.loadMoreData &&
      !list.searching ? (
        <IonInfiniteScroll
          threshold={scrollThreshold}
          position={scrollPosition}
          onIonInfinite={(event) => void table.handleInfinite(event)}
        >
          <IonInfiniteScrollContent
            loadingSpinner={loadingSpinner as never}
            loadingText={rest.loadingText}
          />
        </IonInfiniteScroll>
      ) : null}
    </div>
  );
}
