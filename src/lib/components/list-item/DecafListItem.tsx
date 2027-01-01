/**
 * @module lib/components/list-item
 * @description List item component module.
 * @summary Exposes {@link DecafListItem}, the default item renderer for Decaf lists. Renders a
 * single mapped record as an Ionic item with icon, title, description, info and sub-info
 * positions, inline or popover CRUD actions, slide actions on small screens and
 * click/navigation handling. It consumes the mapped entries produced by the list mapper
 * (positions at the top level, or a parsed `option`) and mirrors the for-angular
 * `DcfListItemComponent` contract adapted to React 19 function components.
 */
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import {
  IonContent,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonListHeader,
  IonPopover,
} from "@ionic/react";
import { ComponentEventNames } from "../../engine/constants.js";
import type { ListItemCustomEvent } from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import {
  formatDate,
  mergeTheme,
  windowEventEmitter,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type {
  IListItemResolved,
  IListItemTheme,
  PopoverElement,
} from "./theme.js";
import { listItemTheme } from "./theme.js";

/**
 * @description Custom event payload emitted by {@link DecafListItem}.
 * @summary Alias of the engine {@link ListItemCustomEvent}: carries the performed action, the
 * affected primary key, the item identifier as `data` and the triggering target.
 * @typedef IListItemCustomEvent
 * @memberOf module:lib/components/list-item
 */
export type IListItemCustomEvent = ListItemCustomEvent;

/**
 * @description Item position rendered by {@link DecafListItem}.
 * @summary Restricts the resolved positions to the four display slots.
 * @typedef ListItemPosition
 * @memberOf module:lib/components/list-item
 */
type ListItemPosition = keyof Pick<
  IListItemResolved,
  "title" | "description" | "info" | "subinfo"
>;

/**
 * @description Parsed option rendered instead of mapper resolution.
 * @summary Shape produced by function mappers: `{ title, description? }`.
 * @interface IListItemOption
 * @memberOf module:lib/components/list-item
 */
export interface IListItemOption {
  /** @description Display title of the item. */
  title: string;
  /** @description Optional secondary description; omitted when equal to `title`. */
  description?: string;
}

/**
 * @description Public props accepted by {@link DecafListItem}.
 * @summary Keeps the for-angular list-item input names, defaults and unions; the Angular
 * `clickEvent` output becomes the `onClick` callback prop and the `content` template becomes a
 * `ReactNode` prop. Projected content without positions uses `children`.
 * @interface DecafListItemProps
 * @memberOf module:for-react
 */
export interface DecafListItemProps {
  /** @description Consumer theme override merged one level deep over {@link listItemTheme}. */
  theme?: ThemeOverride<IListItemTheme>;
  /**
   * @description The mapped entry rendered by this item.
   * @summary Carries the list positions produced by the list mapper (`uid`, `title`,
   * `description`, `info`, `subinfo`, optional `icon`) alongside the raw record as `model`.
   */
  item?: KeyValue;
  /**
   * @description The raw record backing this item.
   * @summary Source for mapper-driven position resolution; when unset, the `model` carried by
   * the mapped entry is used.
   */
  model?: KeyValue;
  /**
   * @description Primary key field name of the record.
   * @summary Used to resolve the item identifier from the record and carried in emitted events.
   * @default ''
   */
  pk?: string;
  /**
   * @description The CRUD operations allowed on this item.
   * @summary Gates the click-to-read behavior and the rendered action buttons.
   * @default [OperationKeys.READ]
   */
  operations?: CrudOperations[];
  /**
   * @description A pre-parsed option to render instead of mapper resolution.
   * @summary When set, its `title` (and `description`, when different) render directly — the
   * shape produced by function mappers.
   */
  option?: IListItemOption;
  /**
   * @description The icon rendered at the start of the item.
   * @summary Falls back to the `icon` carried by the mapped entry.
   * @default ''
   */
  icon?: string;
  /** @description Position of the icon within the item; default `start`. */
  iconSlot?: "start" | "end";
  /**
   * @description Controls whether the item behaves as a clickable button.
   * @summary Only applies when no operations are configured; with operations, interactivity is
   * driven by the allowed actions.
   * @default true
   */
  button?: boolean;
  /** @description The style of dividing lines around the item; default `full`. */
  lines?: "inset" | "full" | "none";
  /** @description Explicit title overriding mapper and mapped-entry resolution. */
  title?: string;
  /** @description Explicit description overriding mapper and mapped-entry resolution. */
  description?: string;
  /** @description Explicit main information text overriding mapper resolution. */
  info?: string;
  /** @description Explicit secondary information text overriding mapper resolution. */
  subinfo?: string;
  /**
   * @description Content projected inside the titled Ionic item.
   * @summary When set with a resolved title, the content replaces the description and
   * information blocks while retaining the list-item chrome; without positions it renders bare.
   */
  content?: ReactNode;
  /**
   * @description Mapping from list positions to record fields.
   * @summary When set, each position resolves from the record field it names; falls back to a
   * `mapper` nested inside the mapped entry. Non-object mappers are ignored.
   * @default {}
   */
  mapper?: Record<string, unknown> | ((item: KeyValue) => KeyValue);
  /**
   * @description Forces event emission instead of navigation.
   * @summary When set, every action emits `onClick` even with a `route` configured.
   * @default false
   */
  emitEvent?: boolean;
  /**
   * @description Whether this item renders inside a modal.
   * @summary Modal children always emit events instead of navigating.
   * @default false
   */
  isModalChild?: boolean;
  /**
   * @description Route prefix used for action navigation.
   * @summary Builds `/{route}/{action}/{uid}` when navigation applies.
   * @default ''
   */
  route?: string;
  /** @description How the CRUD actions render; default `inline`. */
  actions?: "popover" | "inline";
  /** @description Translates the title through the i18n catalog when set; default `false`. */
  translatable?: boolean;
  /** @description Locale root used for translated action labels; default `component.list_item`. */
  locale?: string;
  /** @description Additional CSS classes for the host element. */
  className?: string;
  /**
   * @description Stable identifier for the item host element.
   * @summary Defaults to a React-stable per-instance `useId` value, never a random value
   * generated during render.
   */
  uid?: string;
  /** @description Projected content rendered bare when no positions resolve. */
  children?: ReactNode;
  /**
   * @description Emits the action performed on this item.
   * @summary Carries the action, the item identifier as `data` and the primary key field; also
   * broadcast on `window` as `ListItemClickEvent` for parent list debouncing.
   */
  onClick?: (event: IListItemCustomEvent) => void;
}

const ICON_CONTAINER_CLASSES =
  "dcf-icon-container me-2 flex shrink-0 items-center justify-center self-center text-primary-500 dark:text-primary-400";

/** @description The `UPDATE` operation constant used for action rendering and handling. */
const updateOperation: CrudOperations = OperationKeys.UPDATE;

/** @description The `DELETE` operation constant used for action rendering and handling. */
const deleteOperation: CrudOperations = OperationKeys.DELETE;

/** @description The `READ` operation constant used for row-body emission. */
const readOperation: CrudOperations = OperationKeys.READ;

/**
 * @description Whether a value is a non-empty plain mapping object.
 * @param {unknown} candidate - Value to inspect.
 * @return {candidate is KeyValue} `true` when it is an object with at least one key.
 * @function hasMapperEntries
 * @memberOf module:for-react
 */
function hasMapperEntries(candidate: unknown): candidate is KeyValue {
  return (
    !!candidate &&
    typeof candidate === "object" &&
    !Array.isArray(candidate) &&
    Object.keys(candidate as KeyValue).length > 0
  );
}

/**
 * @description Picks the first mapper carrying entries.
 * @summary The explicit `mapper` prop wins over a `mapper` nested in the mapped entry;
 * non-object mappers (mapping functions) never resolve positions and are ignored.
 * @param {DecafListItemProps["mapper"]} primary - The explicit mapper prop.
 * @param {unknown} [nested] - A mapper nested in the mapped entry.
 * @return {KeyValue | undefined} The mapper object to resolve positions with.
 * @function firstMapper
 * @memberOf module:for-react
 */
function firstMapper(
  primary: DecafListItemProps["mapper"],
  nested?: unknown
): KeyValue | undefined {
  if (hasMapperEntries(primary)) return primary;
  return hasMapperEntries(nested) ? nested : undefined;
}

/**
 * @description Default list item renderer for Decaf lists.
 * @summary Resolves the `title`, `description`, `info` and `subinfo` positions from the parsed
 * option, explicit inputs, the mapper over the record or the mapped entry fields; formats
 * `Date` values through `formatDate` for the active language and re-renders on language
 * changes. Clicking the row with `READ` allowed emits a `ClickEvent` payload and broadcasts
 * `ListItemClickEvent` on `window`, unless a `route` is set (and neither `emitEvent` nor
 * `isModalChild`), in which case it navigates to `/{route}/{action}/{uid}`. `UPDATE`/`DELETE`
 * controls render inline or in an `IonPopover` menu, moving to slide options at viewport widths
 * up to 639 px. Title markup passes through `sanitizeHtmlContent`; the popover teardown removes
 * orphaned overlays on unmount.
 * @param {DecafListItemProps} props - Item data, positions, operations, actions and callbacks.
 * @returns {React.ReactElement} The rendered list item, projected content, or an empty fragment.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafListItem
 *   item={{ uid: 7, title: "Category" }}
 *   pk="id"
 *   operations={[OperationKeys.READ, OperationKeys.UPDATE, OperationKeys.DELETE]}
 *   onClick={(event) => onItemAction(event)}
 * />
 * ```
 */
export function DecafListItem({
  theme,
  item,
  model,
  pk = "",
  operations = [OperationKeys.READ],
  option,
  icon = "",
  iconSlot = "start",
  button = true,
  lines = "full",
  title,
  description,
  info,
  subinfo,
  content,
  mapper = {},
  emitEvent = false,
  isModalChild = false,
  route = "",
  actions = "inline",
  translatable = false,
  locale = "component.list_item",
  className = "",
  uid: uidProp,
  children,
  onClick,
}: DecafListItemProps): React.ReactElement {
  const base = useRgxBase({ route });
  const translate = base.translateKey;
  const language = base.translate.getCurrentLang();
  const resolvedTheme = mergeTheme<IListItemTheme>(listItemTheme, theme);
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const hostUid = uidProp ?? reactUid;

  const itemRef = useRef<HTMLIonItemElement | null>(null);
  const popoverRef = useRef<HTMLIonPopoverElement | null>(null);
  const openedPopoverRef = useRef<PopoverElement | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const actionMenuOpenRef = useRef(false);

  const setMenuOpen = useCallback((open: boolean): void => {
    actionMenuOpenRef.current = open;
    setActionMenuOpen(open);
  }, []);

  const [windowWidth, setWindowWidth] = useState<number>(() =>
    typeof window === "undefined" ? 0 : window.innerWidth
  );
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleResize = (): void => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const popover = openedPopoverRef.current;
      if (!popover || !actionMenuOpenRef.current) return;
      actionMenuOpenRef.current = false;
      // Wait for the StrictMode remount window before mutating the Ionic
      // element; poisoning `present` on a reused live popover blocks it.
      requestAnimationFrame(() => {
        if (mountedRef.current) return;
        popover.isOpen = false;
        try {
          void popover.dismiss();
        } catch {
          // The overlay may already be gone; teardown still runs.
        }
        popover.present = () => Promise.resolve();
        if (popover.isConnected) popover.remove();
      });
    };
  }, []);

  const resolvedUid = useMemo<string | number | undefined>(() => {
    const entry = item ?? {};
    const record = (model ?? entry["model"] ?? {}) as KeyValue;
    const fromOption = option
      ? record["value"] ?? (pk ? record[pk] : undefined)
      : undefined;
    const direct = entry["uid"] ?? (pk ? record[pk] : undefined);
    const raw = fromOption ?? direct;
    if (
      raw === undefined ||
      raw === null ||
      (typeof raw !== "object" && `${raw}`.length === 0)
    ) {
      return hostUid;
    }
    return typeof raw === "object"
      ? ((raw as KeyValue)["value"] as string | number | undefined)
      : (raw as string | number);
  }, [item, model, pk, option, hostUid]);

  const resolved = useMemo<IListItemResolved>(() => {
    const uid = resolvedUid;
    if (option?.title) {
      return {
        uid,
        title: option.title,
        description:
          option.description && option.description !== option.title
            ? option.description
            : undefined,
        info: undefined,
        subinfo: undefined,
      };
    }
    const entry = item ?? {};
    const record = (model ?? entry["model"] ?? {}) as KeyValue;
    const mapperObject = firstMapper(mapper, entry["mapper"]);
    const value = (raw: unknown): string | undefined => {
      if (raw === undefined || raw === null) return undefined;
      // Dates first: model `@date` proxies override `toString`, which throws on an invalid date.
      const text = raw instanceof Date ? `${formatDate(raw, language)}` : `${raw}`;
      return text.length === 0 ? undefined : text;
    };
    const resolve = (
      position: ListItemPosition,
      explicit: string | undefined
    ): string | undefined => {
      if (explicit !== undefined) return explicit;
      const mappedField = (mapperObject as KeyValue | undefined)?.[position];
      if (typeof mappedField === "string" && mappedField.length) {
        return value(record[mappedField]);
      }
      return value(entry[position]);
    };
    return {
      uid,
      title: resolve("title", title),
      description: resolve("description", description),
      info: resolve("info", info),
      subinfo: resolve("subinfo", subinfo),
    };
  }, [
    option,
    item,
    model,
    mapper,
    title,
    description,
    info,
    subinfo,
    language,
    resolvedUid,
  ]);

  const resolvedIcon = icon || `${(item ?? {})["icon"] ?? ""}`;

  const mutableOperations = useMemo<CrudOperations[]>(
    () =>
      ([updateOperation, deleteOperation] as CrudOperations[]).filter(
        (operation) => operations.includes(operation)
      ),
    [operations]
  );

  const hasMutableOperations = mutableOperations.length > 0;
  const clickable =
    operations.length > 0 && operations.includes(readOperation);
  const showSlideItems =
    windowWidth > 0 && windowWidth <= 639 && hasMutableOperations;

  const handleAction = useCallback(
    async (
      event: Event | React.SyntheticEvent,
      action: CrudOperations,
      target?: HTMLElement
    ): Promise<boolean | void> => {
      event.stopPropagation();
      const native =
        "nativeEvent" in event
          ? (event.nativeEvent as Event)
          : (event as Event);
      if (typeof native.stopImmediatePropagation === "function") {
        native.stopImmediatePropagation();
      }
      if (actionMenuOpenRef.current) {
        setMenuOpen(false);
        const popover = popoverRef.current as PopoverElement | null;
        if (popover) {
          try {
            await popover.dismiss();
          } catch {
            // The overlay may already be gone; the action must still run.
          }
        }
      }
      const uid = resolvedUid;
      if (!uid) return;
      if (!route || emitEvent || isModalChild) {
        const payload: IListItemCustomEvent = {
          target: target ?? itemRef.current ?? null,
          action,
          pk,
          data: uid,
          name: ComponentEventNames.CLICK,
          component: "ngx-decaf-list-item",
        };
        if (typeof window !== "undefined") {
          windowEventEmitter(`ListItem${ComponentEventNames.CLICK}`, payload);
        }
        onClick?.(payload);
        return;
      }
      return base.changeOperation(action, `${uid}`);
    },
    [
      setMenuOpen,
      resolvedUid,
      route,
      emitEvent,
      isModalChild,
      pk,
      onClick,
      base,
    ]
  );

  const handleItemClick = useCallback(
    (event: React.MouseEvent<HTMLIonItemElement>): void => {
      if (!clickable) return;
      void handleAction(event, readOperation, itemRef.current ?? undefined);
    },
    [clickable, handleAction]
  );

  const presentActionsMenu = useCallback(
    (
      event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>
    ): void => {
      event.stopPropagation();
      const native = event.nativeEvent as Event;
      if (typeof native.stopImmediatePropagation === "function") {
        native.stopImmediatePropagation();
      }
      const popover = popoverRef.current as PopoverElement | null;
      if (popover) {
        popover.event = native;
        openedPopoverRef.current = popover;
      }
      setMenuOpen(true);
    },
    [setMenuOpen]
  );

  const hasContent = content !== undefined && content !== null && content !== false;
  const hasPositions = !!(resolved.title || resolved.description);

  if (!hasPositions) {
    return <>{hasContent ? content : children}</>;
  }

  const titleText = resolved.title
    ? translatable
      ? translate(resolved.title)
      : resolved.title
    : "";
  const itemClasses = [
    resolvedTheme.base,
    lines === "full" ? "dcf-lines-full" : "",
    lines === "inset" ? "dcf-lines-inset" : "",
    lines === "none" ? "dcf-lines-none" : "",
    isModalChild ? "dcf-modal-child" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <IonItemSliding>
      <IonItem
        ref={itemRef}
        id={resolvedUid ? `item-${resolvedUid}` : hostUid || undefined}
        className={itemClasses}
        lines={lines}
        button={clickable ? button : false}
        onClick={clickable ? handleItemClick : undefined}
      >
        {resolvedIcon && lines !== "inset" ? (
          <div className={ICON_CONTAINER_CLASSES} slot={iconSlot}>
            <DecafIcon name={resolvedIcon} size="small" />
          </div>
        ) : null}
        {hasContent && !resolved.title ? (
          <div className="dcf-width-expand min-w-0 flex-1">{content}</div>
        ) : (
          <div className="dcf-width-expand min-w-0 flex-1">
            <div className="dcf-item-row flex w-full min-w-0 items-center gap-2">
              {/* Host labels may contain markup; sanitizeHtmlContent remains the boundary. */}
              <div className="dcf-label min-w-0 flex-1">
                {resolved.title ? (
                  <IonLabel className="dcf-item-title text-sm font-medium text-gray-800 dark:text-white/90">
                    <span
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtmlContent(titleText),
                      }}
                    />
                  </IonLabel>
                ) : null}
                {hasContent ? content : null}
                {!hasContent && resolved.description ? (
                  <div className="dcf-description truncate text-xs text-gray-500 dark:text-gray-400">
                    {resolved.description}
                  </div>
                ) : null}
              </div>
              {!hasContent && (resolved.info || resolved.subinfo) ? (
                <div className="dcf-info shrink-0 text-end text-sm text-gray-500 dark:text-gray-400">
                  <div>
                    {resolved.info ? (
                      <span className="dcf-info-main">{resolved.info}</span>
                    ) : null}
                    {resolved.subinfo ? (
                      <div className="dcf-subinfo truncate text-xs text-gray-500 dark:text-gray-400">
                        {resolved.subinfo}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <div className="dcf-actions-cell flex shrink-0 items-center">
                {hasMutableOperations && resolvedUid ? (
                  <div className="dcf-actions flex items-center p-1">
                    {actions === "popover" ? (
                      <>
                        <DecafButton
                          size="small"
                          shape="round"
                          fill="clear"
                          ariaLabel={`${locale}.actions`}
                          onClick={presentActionsMenu}
                        >
                          <DecafIcon name="dots-vertical" aria-hidden="true" />
                        </DecafButton>
                        <IonPopover
                          ref={popoverRef}
                          className="dcf-actions-popover"
                          side="bottom"
                          alignment="start"
                          arrow={false}
                          isOpen={actionMenuOpen}
                          onDidDismiss={() => setMenuOpen(false)}
                        >
                          <IonContent>
                            <IonList lines="none">
                              <IonListHeader>
                                <h4 className="capitalize">
                                  {translate(`${locale}.actions`)}
                                </h4>
                              </IonListHeader>
                              {mutableOperations.map((operation) => (
                                <IonItem
                                  key={operation}
                                  button
                                  onClick={(event) =>
                                    void handleAction(event, operation)
                                  }
                                >
                                  <div slot="start">
                                    {operation === updateOperation ? (
                                      <DecafIcon name="pencil" />
                                    ) : (
                                      <DecafIcon
                                        name="trash"
                                        color="danger"
                                      />
                                    )}
                                  </div>
                                  <IonLabel className="capitalize">
                                    {translate(
                                      `${locale}.operations.${operation}`
                                    )}
                                  </IonLabel>
                                </IonItem>
                              ))}
                            </IonList>
                          </IonContent>
                        </IonPopover>
                      </>
                    ) : (
                      <div className="dcf-actions-inline flex items-center">
                        {operations.includes(updateOperation) ? (
                          <DecafButton
                            size="small"
                            shape="round"
                            fill="clear"
                            color="dark"
                            ariaLabel={`${locale}.operations.${OperationKeys.UPDATE}`}
                            onClick={(event) =>
                              void handleAction(event, updateOperation)
                            }
                          >
                            <DecafIcon name="pencil" />
                          </DecafButton>
                        ) : null}
                        {operations.includes(deleteOperation) ? (
                          <DecafButton
                            size="small"
                            shape="round"
                            fill="clear"
                            color="danger"
                            ariaLabel={`${locale}.operations.${OperationKeys.DELETE}`}
                            onClick={(event) =>
                              void handleAction(event, deleteOperation)
                            }
                          >
                            <DecafIcon name="trash" />
                          </DecafButton>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </IonItem>
      {showSlideItems && resolvedUid ? (
        <IonItemOptions side="end">
          {operations.includes(updateOperation) ? (
            <IonItemOption
              className="dcf-update"
              aria-label={translate(
                `${locale}.operations.${OperationKeys.UPDATE}`
              )}
              onClick={(event) => void handleAction(event, updateOperation)}
            >
              <DecafIcon name="pencil" />
            </IonItemOption>
          ) : null}
          {operations.includes(deleteOperation) ? (
            <IonItemOption
              className="dcf-delete"
              aria-label={translate(
                `${locale}.operations.${OperationKeys.DELETE}`
              )}
              onClick={(event) => void handleAction(event, deleteOperation)}
            >
              <DecafIcon name="trash" />
            </IonItemOption>
          ) : null}
        </IonItemOptions>
      ) : null}
    </IonItemSliding>
  );
}
