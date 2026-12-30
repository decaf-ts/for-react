/**
 * @module lib/components/pagination
 * @description Pagination component module.
 * @summary Exposes {@link DecafPagination} and the pure {@link getPages} window builder for
 * displaying page navigation controls and emitting pagination events. Use this component to
 * navigate paginated data in lists and other collections.
 */
import React, { useEffect, useRef, useState } from "react";
import { ComponentEventNames } from "../../engine/constants.js";
import type {
  IPaginationCustomEvent,
  IRgxNode,
} from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IPaginationTheme } from "./theme.js";
import { paginationTheme } from "./theme.js";

/**
 * @description Focus target accepted by {@link DecafPaginationProps.table}.
 * @summary The element itself, a React ref holding the element, or the for-angular-style
 * `{ nativeElement }` reference; all three resolve to the focused element after an accepted
 * navigation.
 * @typeDef PaginationTableTarget
 * @memberOf module:for-react
 */
export type PaginationTableTarget =
  | HTMLElement
  | React.RefObject<HTMLElement | null>
  | { nativeElement?: HTMLElement | null }
  | null;

/**
 * @description Public props accepted by {@link DecafPagination}.
 * @summary Keeps the for-angular pagination input names, defaults and unions; the `current`
 * model is written through the optional `onCurrentChange` callback and the `clickEvent` output
 * becomes the `onClick` callback.
 * @interface DecafPaginationProps
 * @memberOf module:for-react
 */
export interface DecafPaginationProps {
  /** @description Consumer theme override merged one level deep over {@link paginationTheme}. */
  theme?: ThemeOverride<IPaginationTheme>;
  /** @description Total number of pages available for navigation. */
  totalPages: number;
  /** @description Currently active page number; default `1`; advanced on every accepted navigation. */
  current?: number;
  /** @description Whether to truncate pages with ellipses when more than five exist; default `true`. */
  truncatePages?: boolean;
  /** @description Nav-only mode: hide page numbers and show translated previous/next labels; default `false`. */
  disablePages?: boolean;
  /** @description Bookmark (cursor) mode: hide numbers and resume, gate forward navigation; default `false`. */
  bookMarkPagination?: boolean;
  /** @description Cursor token gating forward navigation in bookmark mode; default `""`. */
  nextBookmark?: string;
  /** @description Element focused after each accepted navigation. */
  table?: PaginationTableTarget;
  /** @description Component name carried in the emitted event; default `"PaginationComponent"`. */
  name?: string;
  /** @description Additional classes appended to the paginator container. */
  className?: string;
  /** @description Optional locale identifier; defaults to `component.pagination`. */
  locale?: string;
  /** @description Optional generated unique id bound to the root `nav` element. */
  uid?: string;
  /** @description Optional engine node handle that receives the `clickEvent` output. */
  node?: IRgxNode;
  /** @description Emits once per accepted navigation with the direction and target page. */
  onClick?: (event: IPaginationCustomEvent) => void;
  /** @description Emits the new page number whenever an accepted navigation advances `current`. */
  onCurrentChange?: (current: number) => void;
}

/**
 * @description Resolves the element focused after an accepted navigation.
 * @summary Accepts a plain element, a React ref or a `{ nativeElement }` holder and returns
 * `undefined` when none exposes a `focus` method.
 * @param {PaginationTableTarget | undefined} target - Focus target bound to the component.
 * @return {HTMLElement | undefined} The focusable element, when present.
 * @function resolveTableElement
 * @memberOf module:for-react
 */
function resolveTableElement(
  target: PaginationTableTarget | undefined
): HTMLElement | undefined {
  if (!target || typeof target !== "object") return undefined;
  const holder = target as {
    focus?: unknown;
    nativeElement?: HTMLElement | null;
    current?: HTMLElement | null;
  };
  if (typeof holder.focus === "function") return target as HTMLElement;
  const resolved = holder.nativeElement ?? holder.current ?? undefined;
  return resolved && typeof resolved.focus === "function"
    ? resolved
    : undefined;
}

/**
 * @description Builds the pagination window rendered by {@link DecafPagination}.
 * @summary Returns `[]` for `0`/`NaN` totals, every page zero-padded to two digits when
 * truncation is off or `total <= 5`, and `[1, 2, ..., current, ..., total-1, total]` with both
 * ellipses otherwise; the leading ellipsis carries class `button` and the trailing one
 * `separator`. Numeric entries dedupe by index, while the two ellipses share the `null` index
 * and dedupe by class so both survive.
 * @param {number} total - Total number of pages.
 * @param {number} [current=1] - Current active page used to position the window.
 * @param {boolean} [truncate=true] - Whether the truncated window applies; the component forces
 * it on while in bookmark or nav-only mode.
 * @return {KeyValue[]} Page entries with `index`, zero-padded `text` and `class` keys.
 * @function getPages
 * @memberOf module:for-react
 * @example
 * ```typescript
 * getPages(10, 5); // [1, 2, ..., 5, ..., 9, 10]
 * getPages(3); // [01, 02, 03]
 * ```
 */
export function getPages(
  total: number,
  current?: number,
  truncate = true
): KeyValue[] {
  const active = current || 1;
  if (!total || Number.isNaN(total)) return [];
  const pages: KeyValue[] = [];
  const addPage = (
    index: number | null,
    text = "",
    clazz = "button"
  ): void => {
    if (
      pages.some(
        (item) =>
          item["index"] === index &&
          (index !== null || item["class"] === clazz)
      )
    )
      return;
    pages.push({
      index,
      text: index != null ? index.toString().padStart(2, "0") : text,
      class: clazz,
    });
  };
  if (!truncate) {
    for (let i = 1; i <= total; i++) addPage(i);
  } else if (total <= 5) {
    for (let i = 1; i <= total; i++) addPage(i);
  } else {
    addPage(1);
    addPage(2);
    if (active > 3) addPage(null, "...");
    if (active > 2 && active < total - 1) addPage(active);
    if (active < total - 2) addPage(null, "...", "separator");
    addPage(total - 1);
    addPage(total);
  }
  return pages;
}

/**
 * @description Pagination control with ellipsis truncation, translated resume line and
 * bookmark cursor mode.
 * @summary Renders no pager row for `totalPages <= 1`; otherwise it shows the truncated page
 * window, marks the current page with `dcf-active` and `aria-current="page"`, renders a
 * translated resume line, and emits `onClick` once per accepted navigation (updating `current`
 * and focusing `table`). Rejected navigations emit nothing; bookmark mode hides numbers and
 * resume, hides previous while no cursor exists, and gates forward navigation on `nextBookmark`.
 * @param {DecafPaginationProps} props - Page count, navigation, bookmark, theme and event props.
 * @returns {React.ReactElement} The pagination navigation element.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafPagination totalPages={10} current={3} onClick={(event) => go(event.data.page)} />
 * ```
 */
export function DecafPagination({
  theme,
  totalPages,
  current: currentProp,
  truncatePages = true,
  disablePages = false,
  bookMarkPagination = false,
  nextBookmark = "",
  table,
  name = "PaginationComponent",
  className = "",
  locale: localeProp,
  uid,
  node,
  onClick,
  onCurrentChange,
}: DecafPaginationProps): React.ReactElement {
  const base = useRgxBase({ name, locale: localeProp });
  const translate = base.translateKey;
  const locale = base.locale || "component.pagination";
  const resolvedTheme = mergeTheme<IPaginationTheme>(paginationTheme, theme);
  const [currentState, setCurrentState] = useState<number>(currentProp ?? 1);
  const currentRef = useRef<number>(currentProp ?? 1);

  useEffect(() => {
    if (currentProp !== undefined && currentProp !== currentRef.current) {
      currentRef.current = currentProp;
      setCurrentState(currentProp);
    }
  }, [currentProp]);

  const isDisabled = bookMarkPagination || disablePages;
  const pages = getPages(totalPages, currentState, isDisabled || truncatePages);
  const last = totalPages;

  const accept = (direction: "next" | "previous", page: number): void => {
    currentRef.current = page;
    setCurrentState(page);
    onCurrentChange?.(page);
    const payload: IPaginationCustomEvent = {
      name: ComponentEventNames.CLICK,
      data: { direction, page },
      component: name || "PaginationComponent",
    };
    node?.emit("clickEvent", payload);
    onClick?.(payload);
    resolveTableElement(table)?.focus();
  };

  const navigate = (page: number | null): void => {
    if (page !== null && currentRef.current !== page)
      accept(page > currentRef.current ? "next" : "previous", page);
  };

  const next = (): void => {
    if (!bookMarkPagination) {
      const page = currentRef.current + 1;
      if (page <= last) accept("next", page);
    } else if (nextBookmark) {
      accept("next", currentRef.current + 1);
    }
  };

  const previous = (): void => {
    const page = currentRef.current - 1;
    if (page > 0 && page <= last) accept("previous", page);
  };

  const activateOnKey = (
    handler: () => void
  ): ((event: React.KeyboardEvent<HTMLDivElement>) => void) => {
    return (event) => {
      if (event.key === "Enter") {
        handler();
      } else if (event.key === " ") {
        event.preventDefault();
        handler();
      }
    };
  };

  const showPager = pages.length > 1 || bookMarkPagination;
  const previousDisabled = currentState <= 1;
  const nextDisabled = bookMarkPagination
    ? !nextBookmark
    : currentState >= last;
  const previousHidden =
    bookMarkPagination && (nextBookmark === "nil" || nextBookmark === "");
  const rowClass = `${resolvedTheme.pagination}${bookMarkPagination ? " dcf-bookmark-pagination" : ""}`;
  const navLabel = translate(`${locale}.label`) || "Pagination";

  return (
    <nav
      id={uid}
      className={`dcf-paginator-container dcf-flex dcf-flex-center ${className}`.trim()}
      aria-label={navLabel}
    >
      {showPager ? (
        <div className={resolvedTheme.width}>
          {!bookMarkPagination ? (
            <div
              className={resolvedTheme.resume}
              dangerouslySetInnerHTML={{
                __html: sanitizeHtmlContent(
                  translate(`${locale}.resume`, {
                    "0": currentState,
                    "1": last,
                  })
                ),
              }}
            />
          ) : null}
          <div className={rowClass}>
            <div
              role="button"
              aria-label={translate(`${locale}.previous`)}
              className={[
                isDisabled ? resolvedTheme.nav.prev : "",
                previousDisabled ? "dcf-disabled" : "",
                previousHidden ? "dcf-hidden" : "",
              ]
                .filter(Boolean)
                .join(" ") || undefined}
              aria-disabled={previousDisabled ? "true" : undefined}
              tabIndex={previousDisabled ? undefined : 0}
              onClick={previous}
              onKeyDown={activateOnKey(previous)}
            >
              <DecafIcon name="ti-chevron-left" />
              {isDisabled ? translate(`${locale}.previous`) : null}
            </div>
            {!isDisabled
              ? pages.map((page, index) => (
                  <div
                    key={
                      page["index"] !== null
                        ? `page-${page["index"]}`
                        : `sep-${index}`
                    }
                    role="button"
                    aria-current={
                      currentState === page["index"] ? "page" : undefined
                    }
                    aria-label={translate(
                      "component.pagination.page_label",
                      { number: page["text"] }
                    )}
                    tabIndex={0}
                    className={`${page["class"]}${currentState === page["index"] ? " dcf-active" : ""}`}
                    onClick={() => navigate(page["index"] as number | null)}
                    onKeyDown={activateOnKey(() =>
                      navigate(page["index"] as number | null)
                    )}
                  >
                    <span className={resolvedTheme.pageItem}>
                      {String(page["text"] ?? "")}
                    </span>
                  </div>
                ))
              : null}
            {pages.length > 1 ||
            (bookMarkPagination && nextBookmark !== "nil") ? (
              <div
                role="button"
                aria-label={translate(`${locale}.next`)}
                className={[
                  isDisabled ? resolvedTheme.nav.next : "",
                  nextDisabled ? "dcf-disabled" : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined}
                aria-disabled={nextDisabled ? "true" : undefined}
                tabIndex={nextDisabled ? undefined : 0}
                onClick={next}
                onKeyDown={activateOnKey(next)}
              >
                {isDisabled ? translate(`${locale}.next`) : null}
                <DecafIcon name="ti-chevron-right" />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
