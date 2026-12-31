/**
 * @module lib/components/table
 * @description Model-backed table component module.
 * @summary Exposes {@link DecafTable}, the React counterpart of the for-angular
 * `DcfTableComponent`: renders fetched records as cell-structured rows driven by the mapper's
 * sequenced columns, with a searchbar, a filter select with "All" reset, row-level CRUD action
 * icons, cell click handlers / READ redirect, pagination or infinite scroll and empty states.
 */
import React, { useImperativeHandle } from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { IonInfiniteScroll, IonInfiniteScrollContent } from "@ionic/react";
import type {
  IFilterQuery,
  IListEmptyOptions,
  IPaginationCustomEvent,
} from "../../engine/interfaces.js";
import { ListComponentsTypes } from "../../engine/constants.js";
import type { IRgxListOptions } from "../../hooks/useRgxList.js";
import type { SelectOption } from "../../hooks/useRgxSelectorField.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafTooltip } from "../../directives/tooltip/DecafTooltip.js";
import { DecafEmptyState } from "../empty-state/DecafEmptyState.js";
import { DecafSelect } from "../form-elements/select/DecafSelect.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafPagination } from "../pagination/DecafPagination.js";
import { DecafSearchbar } from "../searchbar/DecafSearchbar.js";
import type { KeyValue } from "../../engine/types.js";
import type { ITableTheme } from "./theme.js";
import { tableTheme } from "./theme.js";
import { useTable, type ITableHook } from "./useTable.js";

/**
 * @description Imperative handle exposed by {@link DecafTable} through its React 19 `ref`.
 * @summary Mirrors the for-angular table methods host code drives programmatically: search,
 * filter selection and reset, update refresh, infinite scroll, pagination and cell/row clicks.
 * @interface DecafTableHandle
 * @memberOf module:for-react
 */
export interface DecafTableHandle {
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
  /** @description Loads the next page in infinite mode and always completes the scroll control. */
  handleInfinite(event?: unknown): Promise<void>;
  /** @description Forwards a pagination event to the list paging pipeline. */
  handlePaginate(event: IPaginationCustomEvent | number): Promise<void>;
  /** @description Refreshes the table data; `force` bypasses the cached items. */
  refresh(force?: boolean): Promise<void>;
  /** @description Enriches and dispatches a row click, navigating when routed. */
  handleClick(event: unknown): Promise<void>;
  /** @description Runs a cell handler or the READ redirect fallback for one cell. */
  handleCellAction(
    event: unknown,
    handler: UIFunctionLike | undefined,
    row: KeyValue,
    prop: string
  ): Promise<void>;
}

/**
 * @description Public props accepted by {@link DecafTable}.
 * @summary Keeps the for-angular table and list input names, defaults and unions; the `clickEvent`
 * and `searchEvent` outputs become the `onClick`/`onSearch` callbacks and the filtered envelope
 * is emitted through `onFilter`.
 * @interface DecafTableProps
 * @template M - Model type represented by each table row.
 * @memberOf module:for-react
 */
export interface DecafTableProps<M extends Model = Model>
  extends Omit<IRgxListOptions<M>, "mapper" | "transformResults"> {
  /** @description Consumer theme override merged one level deep over {@link tableTheme}. */
  theme?: ThemeOverride<ITableTheme>;
  /** @description Additional classes applied to the rendered table root. */
  className?: string;
  /** @description Optional locale identifier; defaults to `component.list`. */
  locale?: string;
  /** @description Optional generated unique id bound to the rendered table root. */
  uid?: string;
  /** @description Column property keys mapped by the object mapper or derived from the model. */
  mapper?: KeyValue | UIFunctionLike;
  /** @description Child definitions supplying per-column `render`/`handleClick`/`handleAction` events; default `[]`. */
  children?: KeyValue[];
  /** @description Maximum text length displayed in a cell before truncation; default `-1` (unbounded). */
  maxContentLength?: number;
  /** @description Property names retained when truncated cells render; default `["userId"]`. */
  preserve?: string[];
  /** @description Filter option source: model, registered name or async loader. */
  filterModel?: Model | string | (() => Promise<SelectOption[]>);
  /** @description Filter select options bound by the consumer; default `[]`. */
  filterOptions?: SelectOption[];
  /** @description Label displayed alongside the table filter selector; default `""`. */
  filterLabel?: string;
  /** @description Optional mapper converting filter model records to selector options. */
  filterOptionsMapper?: (item: KeyValue) => SelectOption;
  /** @description Whether row-level CRUD operation controls render; default `true`. */
  allowOperations?: boolean;
  /** @description Shows the searchbar row; default `true`. */
  showSearchbar?: boolean;
  /** @description Searchbar placeholder override; default `""` (resolved fallback). */
  searchbarPlaceholder?: string;
  /** @description Shows the searchbar shortcut badge; default `false`. */
  showShortcutBadge?: boolean;
  /** @description Custom searchbar height (parity prop); default `""`. */
  searchbarHeight?: string;
  /** @description Row line variant (parity prop); default `"full"`. */
  lines?: "inset" | "full" | "none";
  /** @description Inset styling flag (parity prop); default `false`. */
  inset?: boolean;
  /** @description Pull-to-refresh flag (parity prop); default `true`. */
  showRefresher?: boolean;
  /** @description Infinite scroll threshold; default `"15%"`. */
  scrollThreshold?: string;
  /** @description Infinite scroll position; default `"bottom"`. */
  scrollPosition?: "bottom" | "top";
  /** @description Text displayed while infinite scroll loads. */
  loadingText?: string;
  /** @description Spinner name displayed while infinite scroll loads; default `"circular"`. */
  loadingSpinner?: string;
  /** @description Create button flag (inherited list contract, unused by the table template); default `false`. */
  createButton?: boolean;
  /** @description Hides numbered page buttons; default `false`. */
  disablePaginationPages?: boolean;
  /** @description Truncates long page ranges with ellipses; default `true`. */
  truncatePaginationPages?: boolean;
  /** @description Partial empty-state configuration merged over the list defaults. */
  empty?: Partial<IListEmptyOptions>;
  /** @description Route segment used to navigate row actions to `/{route}/{action}/{uid}`. */
  route?: string;
  /** @description Primary key property override; defaults to the repository primary key. */
  pk?: string;
  /** @description Table caption translation key resolved first; defaults to `component.table.title` and falls back to `${locale}.title` when the key does not resolve. */
  tableCaption?: string;
  /** @description Emits the applied filter envelope, or `undefined` when the filter clears. */
  onFilter?: (query?: IFilterQuery) => void;
  /** @description Emits the search term from the embedded searchbar. */
  onSearch?: (value?: string) => void;
  /** @description Emits create requests (inherited list callback; unused by the table template). */
  onCreate?: (event: unknown) => void;
  /** @description React 19 ref exposing the imperative table handle. */
  ref?: React.Ref<DecafTableHandle>;
}

/**
 * @description Renders the data cell or action cell of one table row.
 * @summary Cell values pass through {@link sanitizeHtmlContent}; interactive cells carry
 * `tabindex=0`, `role="button"` and the stripped accessible name; cells outside `preserve`
 * truncate through {@link DecafTooltip} with `announce: false`.
 * @param {object} params - Cell inputs.
 * @return {React.ReactElement} The rendered `<td>` element.
 * @function renderTableCell
 * @memberOf module:for-react
 */
function renderTableCell<M extends Model = Model>(params: {
  table: ITableHook<M>;
  resolvedTheme: ITableTheme;
  row: KeyValue;
  colIndex: number;
  column: string;
  rowKey: string | number;
}): React.ReactElement {
  const { table, resolvedTheme, row, colIndex, column, rowKey } = params;
  if (column === "actions") {
    const uid = (row["uid"] as KeyValue | undefined)?.["value"];
    const operations = table.rowOperations;
    return (
      <td key={`${rowKey}-actions`} className={resolvedTheme.colActions}>
        {operations.includes(OperationKeys.UPDATE) ? (
          <DecafIcon
            button
            name="ti-edit"
            color="primary"
            ariaLabel={table.translate("operations.update.title")}
            onClick={(event) =>
              void table.handleRowAction(
                event,
                uid,
                OperationKeys.UPDATE as CrudOperations
              )
            }
          />
        ) : operations.includes(OperationKeys.READ) &&
          !operations.includes(OperationKeys.DELETE) ? (
          <DecafIcon
            button
            name="ti-eye"
            color="primary"
            ariaLabel={table.translate("operations.read.title")}
            onClick={(event) =>
              void table.handleRowAction(
                event,
                uid,
                OperationKeys.READ as CrudOperations
              )
            }
          />
        ) : null}
        {operations.includes(OperationKeys.DELETE) ? (
          <DecafIcon
            button
            name="ti-trash"
            color="danger"
            ariaLabel={table.translate("operations.delete.title")}
            onClick={(event) =>
              void table.handleRowAction(
                event,
                uid,
                OperationKeys.DELETE as CrudOperations
              )
            }
          />
        ) : null}
      </td>
    );
  }
  const cell = row[`${colIndex}`] as KeyValue | undefined;
  const prop = `${cell?.prop ?? column}`;
  const rawValue = cell?.value;
  const valueText =
    rawValue === null || rawValue === undefined ? "" : String(rawValue);
  const sanitized = sanitizeHtmlContent(valueText);
  const handler = cell?.handler as UIFunctionLike | undefined;
  const truncate =
    table.maxContentLength > 0 && !table.preserve.includes(prop);
  const cellProps = {
    tabIndex: handler ? 0 : undefined,
    role: handler ? "button" : undefined,
    "aria-label": handler ? table.cellAriaLabel(cell) : undefined,
    onClick: (event: React.MouseEvent<HTMLTableCellElement>): void => {
      void table.handleCellAction(event, handler, row, prop);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLTableCellElement>): void => {
      if (event.key === "Enter" || event.key === " ") {
        table.handleCellKeydown(event, handler, row, prop);
      }
    },
  };
  if (truncate) {
    return (
      <DecafTooltip
        key={`${rowKey}-${prop}-${colIndex}`}
        options={{
          text: valueText,
          truncate: true,
          limit: table.maxContentLength,
          announce: false,
        }}
      >
        <td {...cellProps}>
          <span dangerouslySetInnerHTML={{ __html: sanitized }} />
        </td>
      </DecafTooltip>
    );
  }
  return (
    <td
      key={`${rowKey}-${prop}-${colIndex}`}
      {...cellProps}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}

/**
 * @description Model data table with sequenced columns, filter select, row actions and paging.
 * @summary Carries the `ngx-decaf-table` tag identity. Composes the shared table hook
 * ({@link useTable}) with {@link DecafSearchbar},
 * {@link DecafSelect}, {@link DecafEmptyState}, {@link DecafTooltip} and
 * {@link DecafPagination}: derived columns render translated headers and sanitized cells, row
 * actions navigate `/{route}/{action}/{uid}`, pagination or infinite scroll drive paging and the
 * empty/search-empty branches render the empty state.
 * @template M - Model type represented by each table row.
 * @param {DecafTableProps<M>} props - Table inputs, callbacks, theme and imperative ref.
 * @return {React.ReactElement} The rendered table shell.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTable
 *   model={Product}
 *   mapper={{ name: { sequence: 1 }, price: { sequence: 2 } }}
 *   route="products"
 *   allowOperations
 * />
 * ```
 */
export function DecafTable<M extends Model = Model>(
  props: DecafTableProps<M>
): React.ReactElement {
  const {
    theme,
    className = "",
    uid,
    locale: localeProp,
    tableCaption = "component.table.title",
    onSearch,
    ref,
    ...rest
  } = props;
  const resolvedTheme = mergeTheme<ITableTheme>(tableTheme, theme);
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
    allowOperations: rest.allowOperations,
    filterModel: rest.filterModel,
    filterOptions: rest.filterOptions,
    filterLabel: rest.filterLabel,
    filterOptionsMapper: rest.filterOptionsMapper,
    maxContentLength: rest.maxContentLength,
    preserve: rest.preserve,
    empty: rest.empty,
    locale: localeProp,
    name: "TableComponent",
    route: rest.route,
    pk: rest.pk,
    mapWithoutMapper: "passthrough",
    autoRefresh: true,
    onFilter: rest.onFilter,
  });

  useImperativeHandle<DecafTableHandle, DecafTableHandle>(
    ref,
    () => ({
      handleSearch: table.handleSearch,
      handleFilterSelection: table.handleFilterSelection,
      clearFilter: table.clearFilter,
      handleUpdate: table.handleUpdate,
      handleInfinite: table.handleInfinite,
      handlePaginate: table.handlePaginate,
      refresh: table.refresh,
      handleClick: table.handleClick,
      handleCellAction: table.handleCellAction,
    }),
    [
      table.handleSearch,
      table.handleFilterSelection,
      table.clearFilter,
      table.handleUpdate,
      table.handleInfinite,
      table.handlePaginate,
      table.refresh,
      table.handleClick,
      table.handleCellAction,
    ]
  );

  const {
    list,
    locale,
    translate,
    resolvedType,
    columns,
    filterValue,
    filterSelectOptions,
    resolvedEmpty,
  } = table;
  const showSearchbar = rest.showSearchbar ?? true;
  const disablePaginationPages = rest.disablePaginationPages ?? false;
  const truncatePaginationPages = rest.truncatePaginationPages ?? true;
  const scrollThreshold = rest.scrollThreshold ?? "15%";
  const scrollPosition = rest.scrollPosition ?? "bottom";
  const loadingSpinner = rest.loadingSpinner ?? "circular";
  const items = list.items;
  const containerClass = `${resolvedTheme.tableContainer}${items.length ? "" : " dcf-empty"}`.trim();
  const captionTranslated = translate(tableCaption);
  const caption =
    captionTranslated && captionTranslated !== tableCaption
      ? captionTranslated
      : translate(`${locale}.title`);
  const handleSearchValue = (value?: string): void => {
    onSearch?.(value);
    rest.node?.emit("searchEvent", value);
    void table.handleSearch(value);
  };

  return (
    <div
      id={uid}
      className={["dcf-table-component", className].filter(Boolean).join(" ")}
    >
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

      <div
        className={containerClass}
        tabIndex={-1}
        ref={table.tableRef}
      >
        {items.length ? (
          <table className={resolvedTheme.table}>
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr>
                {columns.map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className={`dcf-th-${header}`}
                  >
                    {translate(`${locale}.${header}.label`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((row, rowIndex) => {
                const rowKey = list.trackItemFn(rowIndex, row);
                return (
                  <tr key={rowKey}>
                    {columns.map((column, colIndex) =>
                      renderTableCell({
                        table,
                        resolvedTheme,
                        row,
                        colIndex,
                        column,
                        rowKey,
                      })
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : !list.searching ? (
          <DecafEmptyState
            className={resolvedTheme.emptyState}
            translatable
            title={`${locale}.empty.title`}
            subtitle={`${locale}.empty.subtitle`}
            icon={resolvedEmpty.icon}
            model={
              resolvedEmpty.showButton ? table.resolvedModel : undefined
            }
            route={rest.route}
            operations={rest.operations}
            refreshing={list.refreshing}
            buttonLink={resolvedEmpty.link}
          />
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
