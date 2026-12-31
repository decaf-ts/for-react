/**
 * @module lib/components/list
 * @description Model list component module.
 * @summary Exposes {@link DecafList}, the rendering half of the reusable list: an Ionic list
 * rendering collections of records with pull-to-refresh, infinite scrolling or pagination
 * controls, a searchbar, skeleton loading, empty/search-empty states, an optional create button
 * and item rendering through {@link DecafRenderer}. Data behavior (fetching, pagination
 * bookkeeping, search parsing and repository observation reactions) comes from the headless
 * {@link useRgxList} hook.
 */
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import {
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonList,
  IonRefresher,
  IonRefresherContent,
} from "@ionic/react";
import type {
  IonInfiniteScrollCustomEvent,
  IonRefresherCustomEvent,
  RefresherEventDetail,
  SpinnerTypes,
} from "@ionic/core";
import {
  DefaultListEmptyOptions,
  ListComponentsTypes,
} from "../../engine/constants.js";
import type {
  IBaseCustomEvent,
  IListComponentRefreshEvent,
  IListEmptyOptions,
  IRgxNode,
} from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import {
  useRgxList,
  type IListSnapshotSource,
} from "../../hooks/useRgxList.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import {
  escapeHtml,
  mergeTheme,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafPagination } from "../pagination/DecafPagination.js";
import { DecafRenderer } from "../renderer/DecafRenderer.js";
import { DecafSearchbar } from "../searchbar/DecafSearchbar.js";
import { DecafSkeleton } from "../skeleton/DecafSkeleton.js";
import type { IListTheme } from "./theme.js";
import { listTheme } from "./theme.js";

/**
 * @description Element surface of the Ionic scroll controls used for completion callbacks.
 * @summary Ionic's `complete()` lives on the custom element; the structural type keeps the
 * handlers usable in environments where the element class is not upgraded yet.
 * @memberOf module:for-react
 */
type CompletableTarget = EventTarget & {
  complete?: () => Promise<void> | void;
};

/** @description Default placeholder rows rendered while the first page loads. */
const DEFAULT_SKELETON_DATA: string[] = Array.from({ length: 2 }, () => "");

/**
 * @description Public props accepted by {@link DecafList}.
 * @summary Keeps the for-angular list input names, defaults and unions; the `clickEvent`,
 * `refreshEvent`, `createEvent` and `listenEvent` outputs become the `onClick`, `onRefresh`,
 * `onCreate` and `onListen` callback props and the Angular `<ng-content>` projection becomes
 * `children`.
 * @interface DecafListProps
 * @memberOf module:for-react
 */
export interface DecafListProps {
  /** @description Consumer theme override merged one level deep over {@link listTheme}. */
  theme?: ThemeOverride<IListTheme>;
  /** @description Loading mode: `paginated` replaces items per page, `infinite` appends pages on scroll; default `paginated`. */
  type?: ListComponentsTypes | "infinite" | "paginated";
  /** @description Locale root used to resolve translated labels; default `component.list`. */
  locale?: string;
  /** @description Renders the searchbar above the list; default `true`. */
  showSearchbar?: boolean;
  /** @description Placeholder for the searchbar; resolves the translated catalog key when unset. */
  searchbarPlaceholder?: string;
  /** @description Shows the keyboard-shortcut badge in the searchbar; default `false`. */
  showShortcutBadge?: boolean;
  /** @description Custom CSS height applied to the searchbar wrapper; default `""`. */
  searchbarHeight?: string;
  /** @description Dividing lines style forwarded to the inner `IonList`; default `full`. */
  lines?: "inset" | "full" | "none";
  /** @description Inset styling of the inner `IonList`; default `false`. */
  inset?: boolean;
  /** @description Renders the pull-to-refresh `IonRefresher`; default `true`. */
  showRefresher?: boolean;
  /** @description Threshold of the infinite scroll control; default `"15%"`. */
  scrollThreshold?: string;
  /** @description Position of the infinite scroll control; default `"bottom"`. */
  scrollPosition?: "bottom" | "top";
  /** @description Custom loading text of the infinite scroll content; translated `loading` key when unset. */
  loadingText?: string;
  /** @description Spinner type of the infinite scroll content; default `"circular"`. */
  loadingSpinner?: SpinnerTypes;
  /** @description Renders the create button when `CREATE` is in the effective operations; default `false`. */
  createButton?: boolean;
  /** @description Hides numbered page buttons in the pager; default `false`. */
  disablePaginationPages?: boolean;
  /** @description Truncates long page ranges in the pager; default `true`. */
  truncatePaginationPages?: boolean;
  /** @description Empty-state configuration merged over {@link DefaultListEmptyOptions}; default `{}`. */
  empty?: Partial<IListEmptyOptions>;
  /** @description Item renderer metadata; `tag` selects the rendered item component; default `{ tag: "" }`. */
  item?: KeyValue;
  /** @description Mapping from list positions to record fields or parser entries. */
  mapper?: KeyValue | UIFunctionLike;
  /** @description Model instance or registered model name backing the list. */
  model?: Model | string;
  /** @description Registered model name backing the list. */
  modelName?: string;
  /** @description Granted CRUD operations; list-only models without `@uimodel` narrow to `READ`. */
  operations?: CrudOperations[];
  /** @description Route prefix used for create navigation and item navigation. */
  route?: string;
  /** @description Preloaded records used as a local data source. */
  data?: KeyValue[];
  /** @description Live snapshot source taking precedence over `customSource` and repository fetching. */
  source?: IListSnapshotSource;
  /** @description Forces the preloaded-data path even when a repository resolves; default `false`. */
  customSource?: boolean;
  /** @description Initial "more data available" state seeded into the list hook. */
  loadMoreData?: boolean;
  /** @description Page size; defaults to `10` in the list hook. */
  limit?: number;
  /** @description Primary key field forwarded to item renderers; resolved from the repository when omitted. */
  pk?: string;
  /** @description Renders as a modal child: routes are blanked and refresh events suppressed; default `false`. */
  isModalChild?: boolean;
  /** @description Placeholder rows rendered while refreshing with no items; length drives the row count. */
  skeletonData?: string[];
  /** @description Projected content rendered inside the `IonList` when no `item.tag` is set. */
  children?: ReactNode;
  /** @description Additional classes appended to the always-rendered list root. */
  className?: string;
  /** @description Optional id bound to the list root element only. */
  uid?: string;
  /** @description Optional engine node handle receiving the emitted outputs. */
  node?: IRgxNode;
  /** @description Emits debounced item click events forwarded from the rendered items. */
  onClick?: (event: unknown) => void;
  /** @description Emits refresh events with the rendered items. */
  onRefresh?: (event: IListComponentRefreshEvent) => void;
  /** @description Emits create requests raised by the create button. */
  onCreate?: (event: IBaseCustomEvent) => void;
  /** @description Receives events bubbled from the rendered items and list node. */
  onListen?: (event: unknown) => void;
}

/**
 * @description Strips the legacy Tabler webfont prefix from an icon name.
 * @summary `ti-folder-open` resolves to the registered Tabler icon `folder-open`; unprefixed
 * names pass through untouched.
 * @param {string | undefined} name - Raw icon name.
 * @return {string} The name without the `ti-` prefix.
 * @function normalizeIcon
 * @memberOf module:for-react
 */
function normalizeIcon(name?: string): string {
  return `${name ?? ""}`.replace(/^ti-/, "");
}

/**
 * @description Model list rendering collections of records with refresh, paging and search.
 * @summary Mounts {@link useRgxList} for fetching, paging, search and repository observation and
 * renders one always-present root carrying `dcf-list-component` plus `className`. While
 * refreshing with no items it renders `skeletonData` placeholder rows; an empty repository
 * renders the `list-empty` block and a search with no matches renders the `list-search-empty`
 * block whose subtitle interpolates the escaped search term as inert text. Paginated mode renders
 * {@link DecafPagination} (hidden while searching) and infinite mode renders
 * `IonInfiniteScroll` appending pages. Items with `item.tag` (derived from `@uilistmodel` when
 * omitted) render through {@link DecafRenderer} with stable props; without a tag projected
 * `children` render inside `IonList`.
 * @param {DecafListProps} props - Data source, presentation, item, theme and event props.
 * @returns {React.ReactElement} The rendered list root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafList
 *   model={Product}
 *   type="paginated"
 *   limit={10}
 *   createButton
 *   operations={["read", "create"]}
 *   route="products"
 *   onClick={(event) => openProduct(event)}
 * />
 * ```
 */
export function DecafList({
  theme,
  type = ListComponentsTypes.PAGINATED,
  locale = "component.list",
  showSearchbar = true,
  searchbarPlaceholder = "",
  showShortcutBadge = false,
  searchbarHeight = "",
  lines = "full",
  inset = false,
  showRefresher = true,
  scrollThreshold = "15%",
  scrollPosition = "bottom",
  loadingText,
  loadingSpinner = "circular",
  createButton = false,
  disablePaginationPages = false,
  truncatePaginationPages = true,
  empty = {},
  item: itemProp,
  mapper,
  model,
  modelName,
  operations: operationsProp,
  route = "",
  data,
  source,
  customSource = false,
  loadMoreData,
  limit,
  pk: pkProp,
  isModalChild = false,
  skeletonData = DEFAULT_SKELETON_DATA,
  children,
  className = "",
  uid,
  node,
  onClick,
  onRefresh,
  onCreate,
  onListen,
}: DecafListProps): React.ReactElement {
  const base = useRgxBase({ name: "ngx-decaf-list", locale, route });
  const resolvedTheme = mergeTheme<IListTheme>(listTheme, theme);
  const api = useRgxList<Model>({
    model: model as Model | string | undefined,
    modelName,
    data,
    source,
    customSource,
    item: itemProp,
    mapper,
    type,
    limit,
    loadMoreData,
    operations: operationsProp,
    isModalChild,
    node,
    componentName: "ngx-decaf-list",
    onClick,
    onRefresh,
  });
  const apiRef = useRef(api);
  apiRef.current = api;

  const sourceModel = model ?? modelName;
  useEffect(() => {
    if (!sourceModel) return;
    apiRef.current.setModel(sourceModel as Model | string);
  }, [sourceModel]);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      await apiRef.current.initialize();
      if (cancelled) return;
      await apiRef.current.refresh();
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const listener = (event: Event): void => {
      const payload =
        typeof CustomEvent !== "undefined" && event instanceof CustomEvent
          ? (event.detail as unknown)
          : event;
      void apiRef.current.handleClick(payload);
    };
    window.addEventListener("ListItemClickEvent", listener);
    return () => window.removeEventListener("ListItemClickEvent", listener);
  }, []);

  const handleEvent = useCallback(
    (event: unknown): void => {
      onListen?.(event);
      node?.emit("listenEvent", event);
    },
    [node, onListen]
  );

  const operationsKey = api.effectiveOperations.join(",");
  const stableOperations = useMemo<CrudOperations[]>(
    () => apiRef.current.effectiveOperations,
    // The effective operations array is rebuilt on every render when narrowed; the key
    // keeps its identity stable while the granted operations do not change.
    [operationsKey]
  );

  const resolvedPk = pkProp || api.pk || "";
  const itemTag = `${api.item?.["tag"] ?? ""}`;
  const itemMapper = api.item?.["mapper"];
  const items = api.items;

  const renderedItems = useMemo(
    () =>
      items.map((child) => ({
        child,
        props: {
          item: child["item"] ?? child,
          option: child["option"],
          model: child["model"] ?? child["item"] ?? child,
          pk: resolvedPk,
          operations: stableOperations,
          route: isModalChild ? "" : route,
          locale,
          isModalChild: isModalChild || !!child["isModalChild"],
          emitEvent: !!child["emitEvent"],
          lines,
          mapper: child["mapper"] || itemMapper,
          onClick: handleEvent,
        } as KeyValue,
      })),
    [
      items,
      resolvedPk,
      stableOperations,
      isModalChild,
      route,
      locale,
      lines,
      itemMapper,
      handleEvent,
    ]
  );

  const resolvedEmpty = useMemo<IListEmptyOptions>(() => {
    const resolved: IListEmptyOptions = {
      ...DefaultListEmptyOptions,
      ...(empty ?? {}),
    };
    const modelSource = model ?? modelName;
    if (
      !resolved.link &&
      route &&
      modelSource &&
      stableOperations.includes(OperationKeys.CREATE)
    ) {
      resolved.link = `${route}/create/`;
    }
    return resolved;
  }, [empty, route, model, modelName, stableOperations]);

  const showCreateButton =
    createButton && stableOperations.includes(OperationKeys.CREATE);
  const isInfinite = type === ListComponentsTypes.INFINITE;
  const hasItems = items.length > 0;

  const handleCreate = useCallback((): void => {
    const payload: IBaseCustomEvent = {
      name: "createEvent",
      component: "ngx-decaf-list",
      data: apiRef.current.items,
    };
    onCreate?.(payload);
    node?.emit("createEvent", payload);
    void base.changeOperation(OperationKeys.CREATE);
  }, [base, node, onCreate]);

  const handleRefresh = useCallback(
    async (
      event: IonRefresherCustomEvent<RefresherEventDetail>
    ): Promise<void> => {
      const target = event?.target as CompletableTarget | null | undefined;
      try {
        const current = apiRef.current;
        if (
          (type ?? ListComponentsTypes.PAGINATED) ===
            ListComponentsTypes.INFINITE &&
          !current.hasSearch
        ) {
          await current.handleSearch(undefined);
        } else {
          await current.handlePaginate(1);
        }
      } finally {
        setTimeout(() => {
          void target?.complete?.();
        }, 200);
      }
    },
    [type]
  );

  const handleInfinite = useCallback(
    async (event: IonInfiniteScrollCustomEvent<void>): Promise<void> => {
      const target = event?.target as CompletableTarget | null | undefined;
      try {
        await apiRef.current.refresh(true);
      } finally {
        void target?.complete?.();
      }
    },
    []
  );

  const searchSubtitle = (): string => {
    const raw = base.translateKey(`${locale}.search.subtitle`);
    return `${raw}`.replace("{0}", escapeHtml(api.parseSearchValue()));
  };

  const rootClass = `${resolvedTheme.base} ${className}`.trim();

  return (
    <div id={uid} className={rootClass}>
      {showRefresher ? (
        <IonRefresher
          slot="fixed"
          pullFactor={1}
          pullMin={100}
          pullMax={200}
          onIonRefresh={handleRefresh}
        >
          <IonRefresherContent />
        </IonRefresher>
      ) : null}

      {showSearchbar || showCreateButton ? (
        <div className="dcf-list-actions" hidden={!hasItems && !api.searching}>
          {showSearchbar ? (
            <div
              className="dcf-searchbar"
              style={searchbarHeight ? { height: searchbarHeight } : undefined}
            >
              <DecafSearchbar
                className="dcf-list-search"
                emitEventToWindow={false}
                debounce={isModalChild ? 800 : 500}
                placeholder={
                  searchbarPlaceholder ||
                  base.translateKey(`${locale}.search.placeholder`)
                }
                showShortcutBadge={showShortcutBadge}
                onSearch={(value) => void api.handleSearch(value)}
              />
            </div>
          ) : null}
          {showCreateButton ? (
            <DecafButton
              className="dcf-list-create"
              expand="block"
              onClick={handleCreate}
            >
              {base.translateKey("component.list.create")}
            </DecafButton>
          ) : null}
        </div>
      ) : null}

      {hasItems ? (
        <>
          <div className="dcf-list-rows">
            <IonList inset={inset} lines={lines}>
              {itemTag
                ? renderedItems.map((entry, index) => (
                    <DecafRenderer
                      key={api.trackItemFn(index, entry.child)}
                      tag={itemTag}
                      props={entry.props}
                      onListen={handleEvent}
                    />
                  ))
                : children}
            </IonList>
          </div>
          {!isInfinite &&
          !api.hasSearch &&
          (api.loadMoreData || api.currentPage > 1) ? (
            <div className="dcf-list-pager">
              <DecafPagination
                totalPages={api.pages}
                current={api.currentPage}
                disablePages={disablePaginationPages}
                truncatePages={truncatePaginationPages}
                bookMarkPagination={api.bookMarkPagination}
                nextBookmark={api.nextBookmark}
                onClick={(event) => void api.handlePaginate(event)}
              />
            </div>
          ) : isInfinite && api.loadMoreData && !api.hasSearch ? (
            <IonInfiniteScroll
              position={scrollPosition}
              threshold={scrollThreshold}
              onIonInfinite={handleInfinite}
            >
              <IonInfiniteScrollContent
                loadingSpinner={loadingSpinner}
                loadingText={
                  loadingText || base.translateKey(`${locale}.loading`)
                }
              />
            </IonInfiniteScroll>
          ) : null}
        </>
      ) : api.refreshing ? (
        <div role="status" aria-live="polite" aria-busy="true">
          <span className="sr-only">
            {base.translateKey(`${locale}.loading`)}
          </span>
          {Array.from(skeletonData).map((_entry, index) => (
            <div
              key={`dcf-list-skeleton-${index}`}
              className="flex items-center gap-3 px-3 py-2"
              aria-hidden="true"
            >
              <DecafSkeleton shape="circle" aria-hidden="true" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <DecafSkeleton aria-hidden="true" />
                <DecafSkeleton
                  className="dcf-list-skeleton-meta"
                  aria-hidden="true"
                />
              </div>
            </div>
          ))}
        </div>
      ) : api.searching ? (
        <div className="dcf-list-empty" data-testid="list-search-empty">
          <DecafIcon className="dcf-list-empty-icon" name="search" />
          <div className="dcf-list-empty-title">
            {base.translateKey(`${locale}.search.title`)}
          </div>
          <div
            className="dcf-list-empty-subtitle"
            dangerouslySetInnerHTML={{
              __html: sanitizeHtmlContent(searchSubtitle()),
            }}
          />
          <DecafButton fill="clear" onClick={() => void api.clearSearch()}>
            {base.translateKey(`${locale}.search.button`)}
          </DecafButton>
        </div>
      ) : (
        <div className="dcf-list-empty" data-testid="list-empty">
          <DecafIcon
            className="dcf-list-empty-icon dcf-flex dcf-flex-center"
            name={normalizeIcon(resolvedEmpty.icon) || "folder-open"}
          />
          {resolvedEmpty.title ? (
            <div className="dcf-list-empty-title">
              {base.translateKey(`${locale}.${resolvedEmpty.title}`)}
            </div>
          ) : null}
          {resolvedEmpty.subtitle ? (
            <div className="dcf-list-empty-subtitle">
              {base.translateKey(`${locale}.${resolvedEmpty.subtitle}`)}
            </div>
          ) : null}
          {resolvedEmpty.showButton && resolvedEmpty.link ? (
            <DecafButton
              fill="clear"
              onClick={() => void base.changeOperation(OperationKeys.CREATE)}
            >
              {base.translateKey(resolvedEmpty.buttonText)}
            </DecafButton>
          ) : null}
        </div>
      )}
    </div>
  );
}
