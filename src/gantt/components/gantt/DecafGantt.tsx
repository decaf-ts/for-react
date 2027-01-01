/**
 * @module gantt/components/gantt/DecafGantt
 * @description Controlled Gantt timeline component over the POLICY P2 dhtmlx-gantt adapter.
 * @summary React 19 function component for the reference for-angular Gantt contract: a
 * controlled timeline over typed host tasks, six scales, dependency and model validation,
 * accessible bar buttons and keyboard shortcuts, grouped rows, autoHeight, today markers,
 * translated labels/announcements, dark palette and an always-mounted task detail offcanvas
 * whose decorated model routes edits through the same validation path. The vendor is loaded
 * lazily in a browser effect and bar contents render through React portals, never through an
 * HTML string sink.
 */
import React, {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  OperationKeys,
  type CrudOperations,
} from "@decaf-ts/db-decorators";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useCurrentLang, useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import type { ReactFieldDefinition } from "../../../lib/engine/types.js";
import { DecafButton } from "../../../lib/components/button/DecafButton.js";
import { DecafSpinner } from "../../../lib/components/spinner/DecafSpinner.js";
import { DecafEmptyState } from "../../../lib/components/empty-state/DecafEmptyState.js";
import { DecafOffcanvas } from "../../../lib/components/offcanvas/DecafOffcanvas.js";
import { DecafRenderer } from "../../../lib/components/renderer/DecafRenderer.js";
import {
  GANTT_VIEW_SCALES,
  type GanttBarTemplateContext,
  type GanttConfig,
  type GanttDateChangeMode,
  type GanttDateChangeReason,
  type GanttDateChangeRejectionReason,
  type GanttDateInput,
  type GanttDependencyType,
  type GanttModelIssue,
  type GanttProgressChangeReason,
  type GanttProgressChangeRejectionReason,
  type GanttTaskDateChangeEvent,
  type GanttTaskDateChangeRejectedEvent,
  type GanttTaskDateRange,
  type GanttTaskDetailTemplateContext,
  type GanttTaskProgressChangeEvent,
  type GanttTaskProgressChangeRejectedEvent,
  type GanttTaskSelectionEvent,
  type GanttViewScale,
  type IGanttTheme,
  ganttTheme,
} from "./theme.js";
import {
  addGanttDays,
  ganttBarTag,
  ganttBarTagSide,
  ganttDateOnly,
  ganttRangeLabel,
  normalizeGanttDate,
  sameGanttInstant,
  startOfGanttDay,
  toGanttDateRange,
  validateGanttModel,
} from "./gantt.utils.js";
import {
  GANTT_UNGROUPED_GROUP_ID,
  buildGanttMapping,
  ganttLinkCode,
  ganttScales,
  type GanttDataTask,
  type GanttMappedTask,
  type GanttMappingResult,
} from "./gantt-mapping.js";
import { resolveGanttLocale } from "./gantt-locale.js";
import { GanttTaskDetailModel, ganttTaskDetailDefinition } from "./gantt-task-detail.model.js";
import type {
  IGanttTaskDetailCommitResult,
  IGanttTaskDetailHost,
} from "./gantt-task-detail.handler.js";

/** Vendor timeline metrics in pixels, shared by the style options and the autoHeight math. */
function alignGanttRange(
  scale: GanttViewScale,
  start: Date,
  end: Date
): { start: Date; end: Date } {
  const alignedStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const alignedEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
  if (scale === 'hour' || scale === 'day' || scale === 'week') {
    alignedStart.setDate(alignedStart.getDate() - ((alignedStart.getDay() + 6) % 7));
    alignedEnd.setDate(alignedEnd.getDate() + (7 - ((alignedEnd.getDay() + 6) % 7)) % 7);
    return { start: alignedStart, end: alignedEnd };
  }
  if (scale === 'month') {
    alignedStart.setMonth(Math.floor(alignedStart.getMonth() / 3) * 3, 1);
    alignedEnd.setMonth(Math.floor(alignedEnd.getMonth() / 3) * 3 + 3, 0);
    return { start: alignedStart, end: alignedEnd };
  }
  alignedStart.setMonth(0, 1);
  alignedEnd.setMonth(11, 31);
  return { start: alignedStart, end: alignedEnd };
}

const GANTT_HEADER_HEIGHT = 36;
const GANTT_ROW_HEIGHT = 32;
/** Top and bottom borders of the canvas slot. */
const GANTT_CANVAS_BORDER = 2;

/** Shortcuts every bar accepts, and the ones that only an editable task accepts. */
const GANTT_READ_SHORTCUTS = "Enter Space E";
const GANTT_EDIT_SHORTCUTS =
  "Enter Space E Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowLeft Alt+Shift+ArrowRight [ ]";

/** Internal id prefix of a synthetic group row projected into the vendor tree. */
const GROUP_ROW_PREFIX = "__dcf_gantt_group__:";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

function escapeAttribute(value: unknown): string {
  return escapeHtml(value).replace(/[\r\n]/g, " ");
}

function isBrowserEnvironment(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function ganttDayOrdinal(value: Date): number {
  return Math.floor(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / 86_400_000);
}

function sameCalendarDay(left: Date, right: Date): boolean {
  return ganttDayOrdinal(left) === ganttDayOrdinal(right);
}

function groupRowId(groupId: string): string {
  return `${GROUP_ROW_PREFIX}${groupId}`;
}

function isGroupRowId(id: string): boolean {
  return id.startsWith(GROUP_ROW_PREFIX);
}

function detailDateValue(value: Date | null): string {
  if (!value) return "";
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function detailProgressValue(value: number | null): string | number {
  return value === null ? "" : Math.round(value * 100);
}

/** Minimal structural view of a dhtmlx task used by the adapter. */
interface VendorTask {
  id: string | number;
  text?: string;
  start_date?: Date | string | number;
  end_date?: Date | string | number;
  duration?: number;
  progress?: number;
  parent?: string | number;
  type?: string;
  open?: boolean;
  hide_bar?: boolean;
  editable?: boolean;
  readonly?: boolean;
  [key: string]: unknown;
}

/** Minimal structural view of a dhtmlx gantt instance used by the adapter. */
interface VendorGantt {
  config: Record<string, unknown>;
  templates: Record<string, (...args: unknown[]) => unknown>;
  locale?: { labels?: Record<string, string>; date?: Record<string, unknown> };
  i18n?: {
    setLocale(key: string): void;
    getLocale(key: string): unknown;
    addLocale?(key: string, value: unknown): void;
  };
  plugins?(options: Record<string, unknown>): void;
  attachEvent(name: string, handler: (...args: unknown[]) => unknown): string | number;
  detachEvent(id: string | number): void;
  callEvent?(name: string, params?: unknown[]): boolean;
  init(container: HTMLElement): void;
  parse(data: unknown): void;
  render(): void;
  clearAll(): void;
  destructor?(): void;
  destroy?(): void;
  getTask?(id: string | number): VendorTask | null;
  getTaskPosition?(task: VendorTask, from?: Date, to?: Date): { left: number; width: number } | undefined;
  getScrollState?(): { x: number; y: number };
  scrollTo?(x?: number | null, y?: number | null): void;
  selectTask?(id: string | number): string | number;
  unselectTask?(id?: string | number): void;
}

interface VendorFactory {
  getGanttInstance(): VendorGantt;
}

/**
 * Loads the dhtmlx-gantt factory lazily. The module is never evaluated at entry import and
 * never during SSR; this function runs only inside the browser effect.
 * @return {Promise<VendorGantt | null>} A fresh vendor instance, or null when unavailable.
 */
async function loadGanttVendor(): Promise<VendorGantt | null> {
  const moduleValue = (await import("dhtmlx-gantt")) as unknown as {
    Gantt?: VendorFactory;
    gantt?: VendorGantt;
    default?: (VendorFactory & { Gantt?: VendorFactory; getGanttInstance?: () => VendorGantt }) | VendorGantt;
  };
  const globalValue = globalThis as {
    Gantt?: VendorFactory;
    window?: { Gantt?: VendorFactory };
  };
  const defaultValue = moduleValue.default as
    | (VendorFactory & { Gantt?: VendorFactory })
    | VendorGantt
    | undefined;
  const candidates: unknown[] = [
    moduleValue.Gantt,
    defaultValue && "Gantt" in defaultValue ? defaultValue.Gantt : undefined,
    defaultValue,
    moduleValue.gantt,
    globalValue.Gantt,
    globalValue.window?.Gantt,
  ];
  for (const candidate of candidates) {
    if (candidate && typeof (candidate as VendorFactory).getGanttInstance === "function") {
      return (candidate as VendorFactory).getGanttInstance();
    }
  }
  return null;
}

function violates(
  type: GanttDependencyType,
  predecessorStart: Date,
  predecessorEnd: Date,
  successorStart: Date,
  successorEnd: Date
): boolean {
  switch (type) {
    case "fs":
      return predecessorEnd.getTime() > successorStart.getTime();
    case "ff":
      return predecessorEnd.getTime() > successorEnd.getTime();
    case "ss":
      return predecessorStart.getTime() > successorStart.getTime();
    case "sf":
      return predecessorStart.getTime() > successorEnd.getTime();
    default:
      return false;
  }
}

function findDependencyViolation<T>(
  mapping: GanttMappingResult<T>,
  taskId: string,
  start: Date,
  end: Date
): string | null {
  if (!mapping.byId.has(taskId)) return null;
  for (const dependency of mapping.dependencies.get(taskId) ?? []) {
    const predecessor = mapping.byId.get(dependency.id);
    if (!predecessor?.start || !predecessor.end) continue;
    if (violates(dependency.type, predecessor.start, predecessor.end, start, end)) return dependency.id;
  }
  for (const [successorId, successor] of mapping.byId) {
    if (successorId === taskId) continue;
    if (!successor.start || !successor.end) continue;
    for (const dependency of mapping.dependencies.get(successorId) ?? []) {
      if (dependency.id !== taskId) continue;
      if (violates(dependency.type, start, end, successor.start, successor.end)) return successorId;
    }
  }
  return null;
}

function toVendorTask(item: GanttDataTask, extra: Partial<VendorTask> = {}): VendorTask {
  const { children: _children, ...rest } = item;
  void _children;
  if (item.end_date && item.type !== 'milestone') {
    const end = item.end_date;
    rest.end_date = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
  }
  return { ...rest, ...extra };
}

function flattenTasks(items: readonly GanttDataTask[]): VendorTask[] {
  const flat: VendorTask[] = [];
  const walk = (list: readonly GanttDataTask[]): void => {
    for (const item of list) {
      flat.push(toVendorTask(item));
      if (item.children?.length) walk(item.children);
    }
  };
  walk(items);
  return flat;
}

/**
 * Public props accepted by {@link DecafGantt}.
 * @summary Keeps the reference input names, defaults and unions; Angular outputs and model
 * writes become callback props plus the `node` emit bridge, templates become render props and
 * the imperative methods live on the React 19 `ref` handle. `readonly` aliases `readOnly`.
 * @interface DecafGanttProps
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/DecafGantt
 */
export interface DecafGanttProps<T = unknown> {
  /** @description Accessors and date rules mapping host tasks to timeline rows. */
  config: GanttConfig<T>;
  /** @description Host tasks; the component never mutates them. Defaults to `[]`. */
  items?: readonly T[];
  /** @description Controlled id of the selected task, or null when none is selected. */
  selectedId?: string | null;
  /** @description Prevents task changes while preserving selection and detail viewing. */
  readOnly?: boolean;
  /** @description Alias of `readOnly` matching the reference template binding. */
  readonly?: boolean;
  /** @description Suppresses task interactions and edit actions. */
  disabled?: boolean;
  /** @description Shows the loading status instead of the timeline. */
  loading?: boolean;
  /** @description Error message replacing the timeline with an alert and retry action. */
  error?: string | null;
  /** @description Controlled active timeline scale; defaults to `week`. */
  viewType?: GanttViewScale;
  /** @description Optional visible timeline start override. */
  start?: GanttDateInput | null;
  /** @description Optional visible timeline end override. */
  end?: GanttDateInput | null;
  /** @description Shows the time-scale toolbar; defaults to `true`. */
  showToolbar?: boolean;
  /** @description Enables pointer dragging for editable tasks; defaults to `true`. */
  draggable?: boolean;
  /** @description Controls whether tasks can be selected; defaults to `true`. */
  selectable?: boolean;
  /** @description Shows the today line on the timeline; defaults to `true`. */
  showTodayLine?: boolean;
  /** @description Shows the axis today marker; defaults to `true`. */
  showTodayMarker?: boolean;
  /** @description Width reserved for the task-name side panel in pixels; defaults to `280`. */
  sideWidth?: number;
  /** @description Accessible name for the timeline region; empty uses the catalog default. */
  label?: string;
  /** @description Empty-state message; empty uses the catalog default. */
  emptyLabel?: string;
  /** @description Loading status text; empty uses the catalog default. */
  loadingLabel?: string;
  /** @description Retry action text; empty uses the catalog default. */
  retryLabel?: string;
  /** @description Task column label; empty uses the catalog default. */
  taskColumnLabel?: string;
  /** @description Progress column label; empty uses the catalog default. */
  progressColumnLabel?: string;
  /** @description Toolbar accessible name; empty uses the catalog default. */
  toolbarLabel?: string;
  /** @description Keyboard instructions; empty uses the catalog help for the current state. */
  keyboardHelp?: string;
  /** @description Shows the keyboard help on screen; defaults to `true`. */
  showHelp?: boolean;
  /** @description Sizes the canvas by its visible rows; defaults to `false`. */
  autoHeight?: boolean;
  /** @description Partial override of the theme slots merged one level over `ganttTheme`. */
  theme?: ThemeOverride<IGanttTheme>;
  /** @description Rendering-engine node handle used to emit the reference event names. */
  node?: IRgxNode;
  /** @description Optional prefix for generated element identifiers. */
  instanceId?: string | null;
  /** @description Optional labels overriding the translated scale names per scale. */
  viewTypeLabels?: Partial<Record<GanttViewScale, string>>;
  /** @description Additional classes appended to the root. */
  className?: string;
  /** @description Stabilised fallback component identifier. */
  uid?: string;
  /** @description Explicit locale; empty follows the application language. */
  locale?: string;
  /** @description Refresh state shared with other Decaf components. */
  refreshing?: boolean;
  /** @description Toggles the dark palette class from the media service; defaults to `true`. */
  enableDarkMode?: boolean;
  /** @description Replaces the default bar content through a React portal. */
  renderBar?: (context: GanttBarTemplateContext<T>) => React.ReactNode;
  /** @description Renders after the built-in detail fields. */
  renderTaskDetail?: (context: GanttTaskDetailTemplateContext<T>) => React.ReactNode;
  /** @description Replaces the default empty state. */
  renderEmpty?: () => React.ReactNode;
  /** @description Emits when a task is selected. */
  onTaskSelected?: (event: GanttTaskSelectionEvent<T>) => void;
  /** @description Emits when editing is requested for a task. */
  onTaskEditRequested?: (event: GanttTaskSelectionEvent<T>) => void;
  /** @description Emits an accepted task date change. */
  onTaskDateChanged?: (event: GanttTaskDateChangeEvent<T>) => void;
  /** @description Emits a rejected task date change. */
  onTaskDateChangeRejected?: (event: GanttTaskDateChangeRejectedEvent<T>) => void;
  /** @description Emits an accepted task progress change. */
  onTaskProgressChanged?: (event: GanttTaskProgressChangeEvent<T>) => void;
  /** @description Emits a rejected task progress change. */
  onTaskProgressChangeRejected?: (event: GanttTaskProgressChangeRejectedEvent<T>) => void;
  /** @description Emits the validation findings of the current model. */
  onModelIssuesChange?: (issues: readonly GanttModelIssue[]) => void;
  /** @description Emits when the retry action is activated. */
  onRetryRequested?: () => void;
  /** @description Emits the controlled selection write of the component. */
  onSelectedIdChange?: (id: string | null) => void;
  /** @description Emits the controlled scale write of the component. */
  onViewTypeChange?: (scale: GanttViewScale) => void;
  /** @description React 19 ref exposing the imperative {@link DecafGanttHandle}. */
  ref?: React.Ref<DecafGanttHandle>;
}

/**
 * Imperative methods exposed by {@link DecafGantt} through its React 19 ref.
 * @interface DecafGanttHandle
 * @memberOf module:gantt/components/gantt/DecafGantt
 */
export interface DecafGanttHandle {
  /** @description Requests a date change through the controlled validation path. */
  applyDateChange(
    taskId: string,
    start: GanttDateInput | null | undefined,
    end: GanttDateInput | null | undefined,
    mode?: GanttDateChangeMode
  ): boolean;
  /** @description Requests a progress change through the controlled validation path. */
  setProgress(taskId: string, progress: number): boolean;
  /** @description Requests the detail panel for a task id. */
  requestTaskEdit(taskId: string): void;
}

interface BarHostEntry {
  taskId: string;
  host: HTMLElement;
}

interface GanttState<T> {
  props: DecafGanttProps<T>;
  mapping: GanttMappingResult<T>;
  issues: readonly GanttModelIssue[];
  isEditable: boolean;
  isBusy: boolean;
  isReadOnly: boolean;
  selectedId: string | null;
  selectedTask: GanttMappedTask<T> | null;
  editingTask: GanttMappedTask<T> | null;
  editingTaskId: string | null;
  viewType: GanttViewScale;
  effectiveLocale: string;
  localeId: string;
  localeKey: string;
  dateFormatter: Intl.DateTimeFormat;
  slots: IGanttTheme;
  draggable: boolean;
  selectable: boolean;
  timelineStart: Date;
  timelineEnd: Date;
  taskColumnWidth: number;
  text: (key: string, params?: Record<string, unknown>) => string;
  labelText: (value: string, key: string) => string;
}

/**
 * Controlled Gantt timeline component.
 * @summary Maps the controlled props through `buildGanttMapping` and `validateGanttModel`,
 * resolves six scales and the locale, lazily loads dhtmlx-gantt in a browser effect, mounts the
 * timeline in the canvas, portal-renders bar contents and routes every edit through one
 * validation path. The task detail is an always-mounted non-modal offcanvas holding the
 * decorated `GanttTaskDetailModel` rendered through `DecafRenderer`/`DecafCrudForm`.
 * @param {DecafGanttProps<T>} props - Task data, configuration, state, labels, theme and callbacks.
 * @return {React.ReactElement} The rendered Gantt region.
 * @function DecafGantt
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/DecafGantt
 * @example
 * ```tsx
 * const gantt = useRef<DecafGanttHandle>(null);
 * <DecafGantt<Task>
 *   ref={gantt}
 *   items={tasks}
 *   config={{ id: (task) => task.id, title: (task) => task.title,
 *     start: (task) => task.start, end: (task) => task.end }}
 *   onTaskDateChanged={(event) => save(event.taskId, event.current)}
 * />
 * ```
 */
export function DecafGantt<T = unknown>(
  props: DecafGanttProps<T>
): React.ReactElement {
  const {
    config,
    items = [],
    selectedId: selectedIdProp = null,
    readOnly = false,
    readonly: readonlyAlias,
    disabled = false,
    loading = false,
    error = null,
    viewType = "week",
    start = null,
    end = null,
    showToolbar = true,
    draggable = true,
    selectable = true,
    showTodayLine = true,
    showTodayMarker = true,
    sideWidth = 280,
    label = "",
    emptyLabel = "",
    loadingLabel = "",
    retryLabel = "",
    taskColumnLabel = "",
    progressColumnLabel = "",
    toolbarLabel = "",
    keyboardHelp = "",
    showHelp = true,
    autoHeight = false,
    theme,
    node,
    instanceId = null,
    className = "",
    uid,
    locale = "",
    refreshing = false,
    enableDarkMode = true,
    renderTaskDetail,
    renderEmpty,
  } = props;

  const isBrowser = isBrowserEnvironment();
  const reactId = useId();
  const generatedUid = `dcf-gantt-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const resolvedUid = uid?.trim() || generatedUid;
  const resolvedInstanceId = instanceId?.trim() || resolvedUid;
  const helpId = `${resolvedInstanceId}-help`;
  const translate = useTranslate();
  const currentLang = useCurrentLang();
  const { isDarkMode } = useRgxBase({ node, enableDarkMode });
  const slots = useMemo<IGanttTheme>(
    () => mergeTheme<IGanttTheme>(ganttTheme, theme),
    [theme]
  );

  const text = useCallback(
    (key: string, params?: Record<string, unknown>): string =>
      translate(`component.gantt.${key}`, params),
    [translate]
  );
  const labelText = useCallback(
    (value: string, key: string): string => value || text(key),
    [text]
  );

  const effectiveLocale = locale.trim() || currentLang || "en";
  const resolvedLocale = useMemo(() => resolveGanttLocale(effectiveLocale), [effectiveLocale]);
  const localeId = resolvedLocale.id;
  const localeKey = resolvedLocale.key;
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeId, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    [localeId]
  );

  const isReadOnly = Boolean(readOnly || readonlyAlias);
  const isEditable = !isReadOnly && !disabled && !loading;
  const isBusy = loading || disabled;
  const rootBusy = loading || refreshing;
  const selectedId = selectedIdProp ?? null;

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [toolbarFocusScale, setToolbarFocusScale] = useState<GanttViewScale | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [scrollbarHeight, setScrollbarHeight] = useState(0);
  const [barHosts, setBarHosts] = useState<BarHostEntry[]>([]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const ganttRef = useRef<VendorGantt | null>(null);
  const mountedRef = useRef(false);
  const barHostsRef = useRef<BarHostEntry[]>([]);
  const collapsedRef = useRef<Record<string, boolean>>({});
  const suppressSelectionRef = useRef(false);
  const pendingSelectionFocusRef = useRef<string | null>(null);
  const dragStateRef = useRef<{ taskId: string; previous: GanttTaskDateRange } | null>(null);
  const pendingDatesRef = useRef<{ taskId: string; start: Date | null; end: Date | null } | null>(null);
  const lastDateRejectionRef = useRef<{
    taskId: string;
    reason: GanttDateChangeRejectionReason;
  } | null>(null);
  const lastProgressRejectionRef = useRef<{
    taskId: string;
    reason: GanttProgressChangeRejectionReason;
  } | null>(null);

  const mapping = useMemo(
    () =>
      buildGanttMapping(items, config, {
        draggable: draggable && isEditable,
        revision,
      }),
    [items, config, draggable, isEditable, revision]
  );
  const issues = useMemo(() => validateGanttModel(items, config), [items, config]);
  const selectedTask = selectedId ? mapping.byId.get(selectedId) ?? null : null;
  const editingTask = editingTaskId ? mapping.byId.get(editingTaskId) ?? null : null;

  const timelineStart = useMemo(() => {
    const requested = normalizeGanttDate(start);
    if (requested) return requested;
    if (mapping.timelineStart) return mapping.timelineStart;
    return addGanttDays(startOfGanttDay(new Date()), -7);
  }, [start, mapping]);
  const timelineEnd = useMemo(() => {
    const requested = normalizeGanttDate(end);
    if (requested) return requested;
    if (mapping.timelineEnd) return mapping.timelineEnd;
    return addGanttDays(startOfGanttDay(new Date()), 14);
  }, [end, mapping]);

  const stateRef = useRef<GanttState<T>>(null as unknown as GanttState<T>);
  stateRef.current = {
    props,
    mapping,
    issues,
    isEditable,
    isBusy,
    isReadOnly,
    selectedId,
    selectedTask,
    editingTask,
    editingTaskId,
    viewType,
    effectiveLocale,
    localeId,
    localeKey,
    dateFormatter,
    slots,
    draggable,
    selectable,
    timelineStart,
    timelineEnd,
    taskColumnWidth: Math.max(120, sideWidth - 96),
    text,
    labelText,
  };
  collapsedRef.current = collapsedIds;

  const announce = useCallback((message: string): void => {
    if (!isBrowserEnvironment()) return;
    setAnnouncement("");
    queueMicrotask(() => {
      if (mountedRef.current) setAnnouncement(message);
    });
  }, []);

  const formatSpokenDate = useCallback((value: Date | null): string => {
    const current = stateRef.current;
    return value ? current.dateFormatter.format(value) : current.text("date_unknown");
  }, []);

  const barAriaLabel = useCallback(
    (mapped: GanttMappedTask<T>): string => {
      const current = stateRef.current;
      const start = mapped.start ? current.dateFormatter.format(mapped.start) : current.text("date_unknown");
      const end = mapped.end ? current.dateFormatter.format(mapped.end) : current.text("date_unknown");
      const progress =
        mapped.progress === null
          ? current.text("progress_unknown")
          : current.text("bar_progress", { value: Math.round(mapped.progress * 100) });
      return current.text("bar_label", {
        title: mapped.title,
        start,
        end,
        progress,
        milestone: mapped.milestone ? `, ${current.text("bar_milestone")}` : "",
        tooltip: mapped.tooltip ? `, ${mapped.tooltip}` : "",
      });
    },
    []
  );

  const emitDateChangeRejected = useCallback(
    (
      payload: GanttTaskDateChangeRejectedEvent<T>,
      announceRejection: boolean
    ): void => {
      const current = stateRef.current;
      if (payload.task) {
        lastDateRejectionRef.current = { taskId: payload.taskId, reason: payload.reason };
      }
      current.props.onTaskDateChangeRejected?.(payload);
      current.props.node?.emit?.("taskDateChangeRejectedEvent", payload);
      if (announceRejection) {
        const title = payload.task ? current.mapping.byId.get(payload.taskId)?.title ?? payload.taskId : payload.taskId;
        announce(
          current.text("announcement_date_rejected", {
            title,
            reason: current.text(`reason_${payload.reason}`),
          })
        );
      }
    },
    [announce]
  );

  const emitProgressChangeRejected = useCallback(
    (
      payload: GanttTaskProgressChangeRejectedEvent<T>,
      announceRejection: boolean
    ): void => {
      const current = stateRef.current;
      if (payload.task) {
        lastProgressRejectionRef.current = { taskId: payload.taskId, reason: payload.reason };
      }
      current.props.onTaskProgressChangeRejected?.(payload);
      current.props.node?.emit?.("taskProgressChangeRejectedEvent", payload);
      if (announceRejection) {
        const title = payload.task ? current.mapping.byId.get(payload.taskId)?.title ?? payload.taskId : payload.taskId;
        announce(
          current.text("announcement_progress_rejected", {
            title,
            reason: current.text(`reason_${payload.reason}`),
          })
        );
      }
    },
    [announce]
  );

  const applyDateChangeInternal = useCallback(
    (
      mapped: GanttMappedTask<T>,
      nextStart: Date | null,
      nextEnd: Date | null,
      reason: GanttDateChangeReason,
      mode: GanttDateChangeMode,
      previousOverride?: GanttTaskDateRange
    ): boolean => {
      const current = stateRef.current;
      const previous = previousOverride ?? toGanttDateRange(mapped.start, mapped.end);
      const requested = toGanttDateRange(nextStart, nextEnd);
      const announceRejection = reason !== "control";
      const reject = (
        shape: GanttTaskDateRange,
        rejection: GanttDateChangeRejectionReason,
        dependencyId?: string
      ): boolean => {
        emitDateChangeRejected(
          {
            task: mapped.task,
            taskId: mapped.taskId,
            previous,
            requested: shape,
            reason: rejection,
            mode,
            ...(dependencyId ? { dependencyId } : {}),
          },
          announceRejection
        );
        return false;
      };

      if (!current.isEditable) {
        return reject(requested, current.isReadOnly ? "readonly" : "disabled");
      }
      if (!mapped.editable) {
        return reject(requested, "disabled");
      }
      if (mapped.milestone && mode === "resize") {
        return reject(requested, "milestone");
      }
      if (!nextStart || !nextEnd || nextEnd.getTime() < nextStart.getTime()) {
        return reject(requested, "invalid-date");
      }
      const requestedEnd = mapped.milestone ? nextStart : nextEnd;
      const nextRange = toGanttDateRange(nextStart, requestedEnd);
      if (
        sameGanttInstant(previous.start, nextRange.start) &&
        sameGanttInstant(previous.end, nextRange.end)
      ) {
        return reject(nextRange, "unchanged");
      }
      const violation = findDependencyViolation(current.mapping, mapped.taskId, nextStart, requestedEnd);
      if (violation) {
        return reject(nextRange, "dependency-violation", violation);
      }

      const accepted: GanttTaskDateChangeEvent<T> = {
        task: mapped.task,
        taskId: mapped.taskId,
        previous,
        current: nextRange,
        reason,
        mode,
      };
      current.props.onTaskDateChanged?.(accepted);
      current.props.node?.emit?.("taskDateChangedEvent", accepted);
      announce(
        current.text("announcement_date_changed", {
          title: mapped.title,
          action: current.text(mode === "move" ? "move" : "resize"),
          start: formatSpokenDate(nextRange.start),
          end: formatSpokenDate(nextRange.end),
        })
      );
      return true;
    },
    [announce, emitDateChangeRejected, formatSpokenDate]
  );

  const applyProgressInternal = useCallback(
    (
      mapped: GanttMappedTask<T>,
      requested: number,
      reason: GanttProgressChangeReason
    ): boolean => {
      const current = stateRef.current;
      const announceRejection = reason !== "control";
      const reject = (rejection: GanttProgressChangeRejectionReason): boolean => {
        emitProgressChangeRejected(
          {
            task: mapped.task,
            taskId: mapped.taskId,
            previous: mapped.progress,
            requested,
            reason: rejection,
          },
          announceRejection
        );
        return false;
      };
      if (!current.isEditable) {
        return reject(current.isReadOnly ? "readonly" : "disabled");
      }
      if (!mapped.editable) {
        return reject("disabled");
      }
      if (!Number.isFinite(requested) || requested < 0 || requested > 1) {
        return reject("invalid-progress");
      }
      const previous = mapped.progress ?? 0;
      if (Math.abs(previous - requested) < 0.0001) {
        return reject("unchanged");
      }
      const accepted: GanttTaskProgressChangeEvent<T> = {
        task: mapped.task,
        taskId: mapped.taskId,
        previous,
        current: requested,
        reason,
      };
      current.props.onTaskProgressChanged?.(accepted);
      current.props.node?.emit?.("taskProgressChangedEvent", accepted);
      announce(
        current.text("announcement_progress_changed", {
          title: mapped.title,
          value: Math.round(requested * 100),
        })
      );
      return true;
    },
    [announce, emitProgressChangeRejected]
  );

  const applyDateChange = useCallback(
    (
      taskId: string,
      nextStart: GanttDateInput | null | undefined,
      nextEnd: GanttDateInput | null | undefined,
      mode: GanttDateChangeMode = "move"
    ): boolean => {
      const current = stateRef.current;
      const mapped = current.mapping.byId.get(taskId);
      if (!mapped) {
        emitDateChangeRejected(
          {
            task: null,
            taskId,
            previous: null,
            requested: toGanttDateRange(nextStart, nextEnd),
            reason: "unknown-task",
            mode,
          },
          false
        );
        return false;
      }
      return applyDateChangeInternal(
        mapped,
        normalizeGanttDate(nextStart),
        normalizeGanttDate(nextEnd),
        "control",
        mode
      );
    },
    [applyDateChangeInternal, emitDateChangeRejected]
  );

  const setProgress = useCallback(
    (taskId: string, progress: number): boolean => {
      const current = stateRef.current;
      const mapped = current.mapping.byId.get(taskId);
      if (!mapped) {
        emitProgressChangeRejected(
          {
            task: null,
            taskId,
            previous: null,
            requested: progress,
            reason: "unknown-task",
          },
          false
        );
        return false;
      }
      return applyProgressInternal(mapped, progress, "control");
    },
    [applyProgressInternal, emitProgressChangeRejected]
  );

  const emitSelection = useCallback(
    (mapped: GanttMappedTask<T>): void => {
      const current = stateRef.current;
      const payload: GanttTaskSelectionEvent<T> = { task: mapped.task, taskId: mapped.taskId };
      current.props.onTaskSelected?.(payload);
      current.props.node?.emit?.("taskSelectedEvent", payload);
      current.props.onSelectedIdChange?.(mapped.taskId);
      current.props.node?.emit?.("selectedIdChange", mapped.taskId);
      announce(current.text("announcement_selected", { title: mapped.title }));
    },
    [announce]
  );

  const requestEdit = useCallback(
    (mapped: GanttMappedTask<T>): void => {
      const current = stateRef.current;
      const payload: GanttTaskSelectionEvent<T> = { task: mapped.task, taskId: mapped.taskId };
      current.props.onTaskEditRequested?.(payload);
      current.props.node?.emit?.("taskEditRequestedEvent", payload);
      setEditingTaskId(mapped.taskId);
      announce(current.text("announcement_editing", { title: mapped.title }));
    },
    [announce]
  );

  const requestTaskEdit = useCallback(
    (taskId: string): void => {
      const mapped = stateRef.current.mapping.byId.get(taskId);
      if (mapped) requestEdit(mapped);
    },
    [requestEdit]
  );

  const findBar = useCallback((taskId: string): HTMLElement | null => {
    const container = canvasHostRef.current;
    if (!container) return null;
    const escaped = taskId.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return container.querySelector<HTMLElement>(
      `.gantt_task_content[data-gantt-task-id="${escaped}"], .gantt-bar-content[data-gantt-task-id="${escaped}"]`
    );
  }, []);

  const focusBar = useCallback(
    (taskId: string): void => {
      (findBar(taskId) ?? rootRef.current)?.focus();
    },
    [findBar]
  );

  const focusedBarTaskId = useCallback((): string | null => {
    if (!isBrowserEnvironment()) return null;
    const container = canvasHostRef.current;
    const active = document.activeElement as HTMLElement | null;
    if (!container || !active) return null;
    const bar = active.closest?.<HTMLElement>(".gantt_task_content[data-gantt-task-id]") ?? null;
    if (!bar || !container.contains(bar)) return null;
    return bar.getAttribute("data-gantt-task-id");
  }, []);

  const restoreBarFocus = useCallback(
    (taskId: string | null): void => {
      if (!taskId) return;
      if (!stateRef.current.mapping.byId.has(taskId)) return;
      const active = document.activeElement;
      const focusLost = !active || active === document.body || !active.isConnected;
      if (!focusLost) return;
      findBar(taskId)?.focus();
    },
    [findBar]
  );

  const closeDetail = useCallback((): void => {
    const taskId = stateRef.current.editingTaskId;
    setEditingTaskId(null);
    if (taskId) {
      queueMicrotask(() => focusBar(taskId));
    }
  }, [focusBar]);

  useImperativeHandle(
    props.ref,
    () => ({
      applyDateChange,
      setProgress,
      requestTaskEdit,
    }),
    [applyDateChange, setProgress, requestTaskEdit]
  );

  const stepDate = useCallback(
    (mapped: GanttMappedTask<T>, days: number, resize: boolean): void => {
      if (!mapped.start || !mapped.end) {
        applyDateChangeInternal(
          mapped,
          null,
          null,
          "keyboard",
          resize ? "resize" : "move"
        );
        return;
      }
      if (mapped.milestone) {
        if (resize) {
          applyDateChangeInternal(mapped, mapped.start, mapped.end, "keyboard", "resize");
          return;
        }
        const nextStart = addGanttDays(mapped.start, days);
        applyDateChangeInternal(mapped, nextStart, nextStart, "keyboard", "move");
        return;
      }
      const nextStart = resize ? mapped.start : addGanttDays(mapped.start, days);
      const nextEnd = addGanttDays(mapped.end, days);
      applyDateChangeInternal(mapped, nextStart, nextEnd, "keyboard", resize ? "resize" : "move");
    },
    [applyDateChangeInternal]
  );

  const stepProgress = useCallback(
    (mapped: GanttMappedTask<T>, delta: number): void => {
      const previous = mapped.progress ?? 0;
      const next = Math.min(1, Math.max(0, Math.round((previous + delta) * 10) / 10));
      applyProgressInternal(mapped, next, "keyboard");
    },
    [applyProgressInternal]
  );

  const selectFromKeyboard = useCallback(
    (mapped: GanttMappedTask<T>): void => {
      // Selection stays controlled: emit only; the vendor selection follows the selectedId prop
      // through applyVendorSelection. That round trip can replace the bar node, so the pending
      // task id lets the selection effect restore focus to the newly rendered bar.
      pendingSelectionFocusRef.current = mapped.taskId;
      emitSelection(mapped);
    },
    [emitSelection]
  );

  const handleCanvasMouseDown = useCallback((event: React.MouseEvent<HTMLDivElement>): void => {
    const target = event.target as HTMLElement | null;
    const host = target?.closest<HTMLElement>(".gantt_task_content, .gantt_task_line");
    if (!host) return;
    const taskId =
      host.getAttribute("data-gantt-task-id") ??
      host.getAttribute("data-task-id") ??
      host.querySelector<HTMLElement>("[data-gantt-task-id]")?.getAttribute("data-gantt-task-id");
    if (!taskId) return;
    if (!stateRef.current.mapping.byId.has(taskId)) return;
    pendingSelectionFocusRef.current = taskId;
  }, []);

  const handleCanvasDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>): void => {
      const target = event.target as HTMLElement | null;
      const host = target?.closest<HTMLElement>(".gantt_task_content");
      const taskId = host?.getAttribute("data-gantt-task-id");
      if (!taskId) return;
      const mapped = stateRef.current.mapping.byId.get(taskId);
      if (mapped) requestEdit(mapped);
    },
    [requestEdit]
  );

  const handleKeydown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>): void => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape" && stateRef.current.editingTask) {
        event.preventDefault();
        closeDetail();
        return;
      }
      const target = event.target as HTMLElement | null;
      const bar = target?.closest<HTMLElement>(".gantt_task_content");
      if (!bar) return;
      const taskId =
        bar.getAttribute("data-gantt-task-id") ??
        bar.querySelector<HTMLElement>("[data-gantt-task-id]")?.getAttribute("data-gantt-task-id");
      if (!taskId) return;
      const mapped = stateRef.current.mapping.byId.get(taskId);
      if (!mapped) {
        const payload: GanttTaskDateChangeRejectedEvent<T> = {
          task: null,
          taskId,
          previous: null,
          requested: null,
          reason: "unknown-task",
          mode: "move",
        };
        const current = stateRef.current;
        current.props.onTaskDateChangeRejected?.(payload);
        current.props.node?.emit?.("taskDateChangeRejectedEvent", payload);
        return;
      }

      switch (event.key) {
        case "Enter":
        case " ":
        case "Spacebar":
          event.preventDefault();
          selectFromKeyboard(mapped);
          break;
        case "e":
        case "E":
          event.preventDefault();
          requestEdit(mapped);
          break;
        case "Escape":
          if (stateRef.current.editingTask) {
            event.preventDefault();
            closeDetail();
          }
          break;
        case "[":
        case "]":
          event.preventDefault();
          stepProgress(mapped, event.key === "]" ? 0.1 : -0.1);
          break;
        case "ArrowLeft":
        case "ArrowRight":
          if (event.altKey) {
            event.preventDefault();
            stepDate(mapped, event.key === "ArrowRight" ? 1 : -1, event.shiftKey);
          }
          break;
        default:
          break;
      }
    },
    [closeDetail, requestEdit, selectFromKeyboard, stepDate, stepProgress]
  );

  const viewLabel = useCallback((scale: GanttViewScale): string => {
    const current = stateRef.current;
    return current.props.viewTypeLabels?.[scale] ?? current.text(`view_${scale}`);
  }, []);

  const setViewType = useCallback(
    (scale: GanttViewScale): void => {
      const current = stateRef.current;
      if (current.isBusy || current.viewType === scale) return;
      current.props.onViewTypeChange?.(scale);
      current.props.node?.emit?.("viewTypeChange", scale);
      announce(current.text("announcement_scale", { scale: viewLabel(scale) }));
    },
    [announce, viewLabel]
  );

  const handleToolbarKeydown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>): void => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const button = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-gantt-view]");
      const scale = button?.dataset["ganttView"] as GanttViewScale | undefined;
      const index = scale ? GANTT_VIEW_SCALES.indexOf(scale) : -1;
      if (index < 0) return;
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const next = GANTT_VIEW_SCALES[(index + offset + GANTT_VIEW_SCALES.length) % GANTT_VIEW_SCALES.length];
      setToolbarFocusScale(next);
      event.currentTarget
        .querySelector<HTMLButtonElement>(`[data-gantt-view="${next}"] button`)
        ?.focus();
    },
    []
  );

  const editTaskLabel = selectedTask
    ? text("edit_task", { title: selectedTask.title })
    : text("edit_task_unselected");

  const handleEditSelectedTask = useCallback((): void => {
    const current = stateRef.current;
    if (current.selectedTask && current.isEditable && current.selectedTask.editable) {
      requestEdit(current.selectedTask);
    }
  }, [requestEdit]);

  const retry = useCallback((): void => {
    const current = stateRef.current;
    current.props.onRetryRequested?.();
    current.props.node?.emit?.("retryRequestedEvent");
    announce(current.text("announcement_retry"));
  }, [announce]);

  const detailRejection = useCallback(
    (
      reason: GanttDateChangeRejectionReason | GanttProgressChangeRejectionReason
    ): IGanttTaskDetailCommitResult => {
      const current = stateRef.current;
      return {
        accepted: false,
        message: current.text("detail_rejected", {
          reason: current.text(`reason_${reason}`),
        }),
      };
    },
    []
  );


  const detailHostRef = useRef<IGanttTaskDetailHost | null>(null);
  if (!detailHostRef.current) {
    detailHostRef.current = {
      commitDetailDate: (field: "start" | "end", value: string): IGanttTaskDetailCommitResult => {
        const current = stateRef.current;
        const task = current.editingTask;
        if (!task) return { accepted: false };
        const mapped = current.mapping.byId.get(task.taskId);
        if (!mapped) return detailRejection("unknown-task");
        lastDateRejectionRef.current = null;
        const nextStart = field === "start" ? value : detailDateValue(mapped.start);
        const nextEnd = field === "end" ? value : detailDateValue(mapped.end);
        const mode: GanttDateChangeMode = task.milestone ? "move" : "resize";
        if (applyDateChange(task.taskId, nextStart, nextEnd, mode)) return { accepted: true };
        return detailRejection(
          (lastDateRejectionRef.current as { reason: GanttDateChangeRejectionReason } | null)?.reason ??
            "invalid-date"
        );
      },
      commitDetailProgress: (value: unknown): IGanttTaskDetailCommitResult => {
        const current = stateRef.current;
        const task = current.editingTask;
        if (!task) return { accepted: false };
        lastProgressRejectionRef.current = null;
        const percentage =
          typeof value === "number"
            ? value
            : typeof value === "string" && value !== ""
              ? Number(value)
              : Number.NaN;
        if (setProgress(task.taskId, percentage / 100)) return { accepted: true };
        return detailRejection(
          (lastProgressRejectionRef.current as { reason: GanttProgressChangeRejectionReason } | null)?.reason ??
            "invalid-progress"
        );
      },
    };
  }
  const detailHost = detailHostRef.current;

  const detailModel = useMemo(() => {
    if (!editingTask) return undefined;
    return new GanttTaskDetailModel(
      {
        start: detailDateValue(editingTask.start),
        end: detailDateValue(editingTask.end),
        progress: detailProgressValue(editingTask.progress),
      },
      detailHost
    );
  }, [
    editingTaskId,
    editingTask?.start?.getTime(),
    editingTask?.end?.getTime(),
    editingTask?.progress,
    editingTask?.milestone,
    detailHost,
  ]);

  const detailBaseDefinition = useMemo<ReactFieldDefinition | undefined>(() => {
    if (!detailModel || !editingTask) return undefined;
    return ganttTaskDetailDefinition(detailModel, editingTask.milestone) as unknown as ReactFieldDefinition;
  }, [detailModel, editingTask?.milestone]);

  const detailRendererDefinition = useMemo<ReactFieldDefinition | undefined>(() => {
    if (!detailBaseDefinition || !detailModel) return undefined;
    return {
      ...detailBaseDefinition,
      props: {
        ...((detailBaseDefinition.props as unknown as Record<string, unknown> | undefined) ?? {}),
        model: detailModel,
      },
    } as unknown as ReactFieldDefinition;
  }, [detailBaseDefinition, detailModel]);

  const detailKey = editingTask
    ? `${editingTask.taskId}:${detailDateValue(editingTask.start)}:${detailDateValue(editingTask.end)}:${detailProgressValue(editingTask.progress)}:${editingTask.milestone ? "1" : "0"}`
    : "";
  const detailReadOnly = editingTask ? !isEditable || !editingTask.editable : false;
  const detailOperation: CrudOperations = detailReadOnly ? OperationKeys.READ : OperationKeys.CREATE;
  const detailContext = useCallback(
    (mapped: GanttMappedTask<T>): GanttTaskDetailTemplateContext<T> => ({
      $implicit: mapped.task,
      task: mapped.task,
      taskId: mapped.taskId,
      title: mapped.title,
    }),
    []
  );

  const barContext = useCallback((taskId: string): GanttBarTemplateContext<T> | null => {
    const current = stateRef.current;
    const mapped = current.mapping.byId.get(taskId);
    if (!mapped) return null;
    const progress = mapped.progress ?? 0;
    return {
      $implicit: mapped.task,
      task: mapped.task,
      taskId,
      title: mapped.title,
      start: mapped.start,
      end: mapped.end,
      progress,
      progressPercent: Math.round(progress * 100),
      milestone: mapped.milestone,
      selected: current.selectedId === taskId,
      readOnly: !current.isEditable,
      tooltip: mapped.tooltip,
    };
  }, []);

  const renderBarNode = useCallback(
    (taskId: string): React.ReactNode => {
      const current = stateRef.current;
      const context = barContext(taskId);
      if (!context) return null;
      const mapped = current.mapping.byId.get(taskId);
      if (!mapped) return null;
      const custom = current.props.renderBar;
      const tag = mapped.milestone
        ? null
        : (() => {
            if (mapped.progress !== null && Number.isFinite(mapped.progress)) {
              return ganttBarTag(
                context.start,
                context.end,
                current.viewType,
                Math.round(mapped.progress * 100),
                {
                  days: (value) => current.text("duration_days", { value }),
                  hours: (hours, minutes) => current.text("duration_hours", { hours, minutes }),
                  percent: (value) => current.text("progress_value", { value }),
                }
              );
            }
            return ganttBarTag(
              context.start,
              context.end,
              current.viewType,
              null,
              {
                days: (value) => current.text("duration_days", { value }),
                hours: (hours, minutes) => current.text("duration_hours", { hours, minutes }),
                percent: (value) => current.text("progress_value", { value }),
              }
            );
          })();
      let refs: { x: number; width: number } | undefined;
      const vendor = ganttRef.current;
      if (vendor?.getTaskPosition && vendor.getTask) {
        try {
          const vendorTask = vendor.getTask(taskId);
          if (vendorTask) {
            const position = vendor.getTaskPosition(
              vendorTask,
              vendorTask.start_date instanceof Date ? vendorTask.start_date : undefined,
              vendorTask.end_date instanceof Date ? vendorTask.end_date : undefined
            );
            if (position) refs = { x: position.left, width: position.width };
          }
        } catch {
          refs = undefined;
        }
      }
      const side = ganttBarTagSide(refs, canvasHostRef.current?.clientWidth ?? 0);
      const milestoneLabel = ganttRangeLabel(
        context.start,
        context.end,
        current.localeId,
        true
      );
      const onDoubleClick = (event: React.MouseEvent): void => {
        event.stopPropagation();
        const latestMapped = stateRef.current.mapping.byId.get(taskId);
        if (latestMapped) requestEdit(latestMapped);
      };
      if (context.milestone) {
        return (
          <span
            className={`dcf-gantt-bar-marker ${current.slots.barMilestone}`}
            data-gantt-task-id={taskId}
            onDoubleClick={onDoubleClick}
          >
            <span
              className={`dcf-gantt-bar-milestone-diamond ${current.slots.barMilestoneDiamond}`}
              aria-hidden="true"
            />
            {custom ? (
              custom(context)
            ) : (
              <span
                className={`dcf-gantt-bar-milestone-date ${current.slots.barMilestoneDate}`}
              >
                {milestoneLabel}
              </span>
            )}
          </span>
        );
      }
      return (
        <span
          className={`dcf-gantt-bar-marker ${current.slots.bar}`}
          data-gantt-task-id={taskId}
          onDoubleClick={onDoubleClick}
        >
          {custom ? (
            custom(context)
          ) : (
            <>
              <span className={`dcf-gantt-bar-label ${current.slots.barLabel}`}>
                {context.title}
              </span>
              {tag ? (
                <span
                  className={`dcf-gantt-bar-duration ${current.slots.barDuration}`}
                  data-side={side}
                >
                  {tag}
                </span>
              ) : null}
            </>
          )}
        </span>
      );
    },
    [barContext, requestEdit]
  );

  const rowColor = useCallback((mapped: GanttMappedTask<T>): string => {
    const current = stateRef.current;
    const color = current.props.config.color?.(mapped.task);
    return color ? String(color) : "var(--gantt-color-primary)";
  }, []);

  const rowRange = useCallback((mapped: GanttMappedTask<T>): string => {
    const current = stateRef.current;
    return ganttRangeLabel(mapped.start, mapped.end, current.localeId, mapped.milestone);
  }, []);

  const progressLabel = useCallback((task: T): string => {
    const current = stateRef.current;
    const value = current.props.config.progress?.(task);
    return typeof value === "number" && Number.isFinite(value)
      ? current.text("progress_value", { value: Math.round(value * 100) })
      : current.text("progress_unknown");
  }, []);

  const renderTaskColumn = useCallback((task: VendorTask): string => {
    const current = stateRef.current;
    const id = String(task?.id ?? "");
    if (isGroupRowId(id)) {
      const groupId = id.slice(GROUP_ROW_PREFIX.length);
      const group = current.mapping.groups.find((entry) => entry.id === groupId);
      const title =
        groupId === GANTT_UNGROUPED_GROUP_ID
          ? current.text("group_ungrouped")
          : String(group?.title || groupId);
      const count = current.mapping.groupCounts.get(groupId) ?? 0;
      const expanded = !collapsedRef.current[id];
      return `<span class="${escapeAttribute(current.slots.groupRow)}"><span data-gantt-group-caret data-expanded="${expanded}" aria-hidden="true"></span><span class="${escapeAttribute(current.slots.groupTitle)}">${escapeHtml(title)}</span><span class="${escapeAttribute(current.slots.groupCount)}">${count}</span></span>`;
    }
    const mapped = current.mapping.byId.get(id);
    if (!mapped) return escapeHtml(task?.text ?? "");
    const color = rowColor(mapped);
    const range = rowRange(mapped);
    const tooltip = mapped.tooltip;
    return `<span class="flex min-w-0 items-center gap-2"><span class="dcf-gantt-table-dot ${escapeAttribute(current.slots.tableDot)}" style="background-color:${escapeAttribute(color)}" aria-hidden="true"></span><span class="dcf-gantt-table-title ${escapeAttribute(current.slots.tableTitle)}"${tooltip ? ` title="${escapeAttribute(tooltip)}"` : ""}>${escapeHtml(mapped.title)}</span><span class="dcf-gantt-table-range ${escapeAttribute(current.slots.tableRange)}">${escapeHtml(range)}</span></span>`;
  }, [rowColor, rowRange]);

  const renderProgressColumn = useCallback((task: VendorTask): string => {
    const current = stateRef.current;
    const id = String(task?.id ?? "");
    if (isGroupRowId(id)) return "";
    const mapped = current.mapping.byId.get(id);
    if (!mapped) return "";
    return `<span class="dcf-gantt-table-progress ${escapeAttribute(current.slots.tableProgress)}">${escapeHtml(progressLabel(mapped.task))}</span>`;
  }, [progressLabel]);

  const updateCollapsed = useCallback((id: string, collapsed: boolean): void => {
    const previous = collapsedRef.current;
    if (Boolean(previous[id]) === collapsed) return;
    const next: Record<string, boolean> = { ...previous };
    if (collapsed) next[id] = true;
    else delete next[id];
    collapsedRef.current = next;
    setCollapsedIds(next);
  }, []);

  const decorateBars = useCallback((): void => {
    const container = canvasHostRef.current;
    if (!container) return;
    const current = stateRef.current;
    const bars = container.querySelectorAll<HTMLElement>(".gantt_task_content, .gantt_task_line");
    bars.forEach((element) => {
      const bar =
        element.classList.contains("gantt_task_content")
          ? element
          : element.querySelector<HTMLElement>(".gantt_task_content");
      if (!bar) return;
      const taskId =
        bar.getAttribute("data-gantt-task-id") ??
        element.getAttribute("data-gantt-task-id") ??
        bar.querySelector<HTMLElement>("[data-gantt-task-id]")?.getAttribute("data-gantt-task-id");
      if (!taskId || isGroupRowId(taskId)) return;
      const mapped = current.mapping.byId.get(taskId);
      if (!mapped) return;
      bar.setAttribute("tabindex", "0");
      bar.setAttribute("role", "button");
      bar.setAttribute("aria-label", barAriaLabel(mapped));
      bar.setAttribute("aria-pressed", String(current.selectedId === taskId));
      bar.setAttribute("aria-disabled", String(current.isBusy));
      bar.setAttribute("aria-keyshortcuts", mapped.editable ? GANTT_EDIT_SHORTCUTS : GANTT_READ_SHORTCUTS);
      bar.setAttribute("data-gantt-task-id", taskId);
      const selected = current.selectedId === taskId;
      for (const target of [bar, element]) {
        target.classList.toggle("dcf-gantt-bar-selected", selected);
        target.classList.toggle("dcf-gantt-bar-milestone", mapped.milestone);
        target.classList.toggle("dcf-gantt-bar-readonly", !mapped.editable);
      }
    });
  }, [barAriaLabel]);

  const syncBarHosts = useCallback((): void => {
    const container = canvasHostRef.current;
    if (!container) return;
    const next: BarHostEntry[] = [];
    const lines = container.querySelectorAll<HTMLElement>(".gantt_task_line");
    lines.forEach((line) => {
      let taskId = line.getAttribute("data-task-id");
      if (!taskId) {
        taskId = line.querySelector<HTMLElement>("[data-task-id]")?.getAttribute("data-task-id") ?? null;
      }
      if (!taskId || isGroupRowId(taskId)) return;
      if (!stateRef.current.mapping.byId.has(taskId)) return;
      let host = line.querySelector<HTMLElement>(".gantt_task_content");
      if (!host) {
        host = document.createElement("div");
        host.className = "gantt_task_content";
        line.appendChild(host);
      }
      host.setAttribute("data-gantt-task-id", taskId);
      if (!next.some((entry) => entry.taskId === taskId && entry.host === host)) {
        next.push({ taskId, host });
      }
    });
    const previous = barHostsRef.current;
    const same =
      previous.length === next.length &&
      previous.every((entry, index) => entry.taskId === next[index].taskId && entry.host === next[index].host);
    if (!same) {
      barHostsRef.current = next;
      setBarHosts(next);
    }
  }, []);

  const applyVendorConfig = useCallback(
    (gantt: VendorGantt): void => {
      const current = stateRef.current;
      const configObj = gantt.config;
      const range = alignGanttRange(current.viewType, current.timelineStart, current.timelineEnd);
      configObj.csp = true;
      configObj.wai_aria_attributes = true;
      configObj.deepcopy_on_parse = true;
      configObj.date_format = "%Y-%m-%d";
      configObj.date_grid = "%Y-%m-%d";
      configObj.duration_unit = "day";
      configObj.work_time = false;
      configObj.round_dnd_dates = true;
      configObj.auto_scheduling = false;
      configObj.auto_types = false;
      configObj.editable_property = "editable";
      configObj.readonly_property = "readonly";
      configObj.links = {
        finish_to_start: "0",
        start_to_start: "1",
        finish_to_finish: "2",
        start_to_finish: "3",
      };
      configObj.types = { task: "task", project: "project", milestone: "milestone" };
      configObj.readonly = false;
      configObj.select_task = current.selectable !== false;
      configObj.multiselect = false;
      configObj.drag_move = Boolean(current.draggable && current.isEditable);
      configObj.drag_resize = Boolean(current.draggable && current.isEditable);
      configObj.drag_progress = false;
      configObj.drag_project = false;
      configObj.drag_multiple = false;
      configObj.drag_links = false;
      configObj.details_on_dblclick = false;
      configObj.details_on_create = false;
      configObj.open_tree_initially = true;
      configObj.initial_scroll = false;
      configObj.smart_rendering = false;
      configObj.show_grid = true;
      configObj.show_chart = true;
      configObj.show_links = true;
      configObj.grid_width = current.props.sideWidth ?? 280;
      configObj.row_height = GANTT_ROW_HEIGHT;
      configObj.bar_height = 22;
      configObj.scale_height = GANTT_HEADER_HEIGHT;
      configObj.min_column_width = 45;
      configObj.start_date = range.start;
      configObj.end_date = range.end;
      configObj.scales = [...ganttScales(current.viewType)];
      configObj.columns = [
        {
          name: "text",
          label: current.labelText(current.props.taskColumnLabel ?? "", "task_column"),
          tree: true,
          width: current.taskColumnWidth,
          template: (task: VendorTask) => renderTaskColumn(task),
        },
        {
          name: "progress",
          label: current.labelText(current.props.progressColumnLabel ?? "", "progress_column"),
          width: 96,
          align: "center",
          template: (task: VendorTask) => renderProgressColumn(task),
        },
      ];

      gantt.templates.task_text = () => "";
      gantt.templates.tooltip_text = (_start: unknown, _end: unknown, raw: unknown) => {
        const task = raw as VendorTask;
        const mapped = stateRef.current.mapping.byId.get(String(task?.id ?? ""));
        if (!mapped) return "";
        if (mapped.tooltip) return escapeHtml(mapped.tooltip);
        return `${escapeHtml(mapped.title)}<div>${escapeHtml(ganttDateOnly(mapped.start) ?? "")}</div><div>${escapeHtml(ganttDateOnly(mapped.end) ?? "")}</div>`;
      };
      gantt.templates.task_class = (_start: unknown, _end: unknown, raw: unknown) => {
        const task = raw as VendorTask;
        return isGroupRowId(String(task?.id ?? "")) ? "dcf-gantt-group-row-host" : "";
      };
      gantt.templates.grid_row_class = (_start: unknown, _end: unknown, raw: unknown) => {
        const task = raw as VendorTask;
        return isGroupRowId(String(task?.id ?? "")) ? "dcf-gantt-group-row-host" : "";
      };
      gantt.templates.timeline_cell_class = (_task: unknown, date: unknown) => {
        const currentState = stateRef.current;
        if (!currentState.props.showTodayLine) return "";
        return date instanceof Date && sameCalendarDay(date, new Date()) ? "dcf-gantt-today-cell" : "";
      };

      gantt.i18n?.setLocale?.(current.localeKey);
    },
    [renderProgressColumn, renderTaskColumn]
  );

  const buildVendorData = useCallback((): { data: VendorTask[]; links: unknown[] } => {
    const current = stateRef.current;
    const data: VendorTask[] = [];
    if (current.mapping.groups.length > 0) {
      for (const group of current.mapping.groups) {
        const groupId = groupRowId(group.id);
        const expanded = !collapsedRef.current[groupId];
        const title =
          group.id === GANTT_UNGROUPED_GROUP_ID
            ? current.text("group_ungrouped")
            : String(group.title || group.id);
        data.push({
          id: groupId,
          text: title,
          type: "project",
          open: expanded,
          hide_bar: true,
          editable: false,
          readonly: true,
          start_date: current.timelineStart,
          end_date: current.timelineEnd,
          parent: 0,
        });
        for (const task of current.mapping.tasks) {
          if (task.group_id !== group.id) continue;
          data.push(toVendorTask(task, { parent: groupId }));
        }
      }
    } else {
      data.push(...flattenTasks(current.mapping.items));
    }
    const links = current.mapping.links.map((link) => ({
      id: link.id,
      source: link.source,
      target: link.target,
      type: ganttLinkCode(link.type),
    }));
    return { data, links };
  }, []);

  const applyVendorSelection = useCallback((gantt: VendorGantt): void => {
    const current = stateRef.current;
    const previous = suppressSelectionRef.current;
    suppressSelectionRef.current = true;
    try {
      if (current.selectedId && current.mapping.byId.has(current.selectedId)) {
        gantt.selectTask?.(current.selectedId);
      } else {
        gantt.unselectTask?.();
      }
    } finally {
      suppressSelectionRef.current = previous;
    }
  }, []);

  const syncVendor = useCallback(
    (gantt: VendorGantt, reparse: boolean): void => {
      const focusedBefore = focusedBarTaskId();
      applyVendorConfig(gantt);
      if (reparse) {
        const { data, links } = buildVendorData();
        gantt.clearAll();
        gantt.parse({ data, links });
      }
      applyVendorSelection(gantt);
      gantt.render();
      decorateBars();
      syncBarHosts();
      restoreBarFocus(focusedBefore);
    },
    [
      applyVendorConfig,
      applyVendorSelection,
      buildVendorData,
      decorateBars,
      syncBarHosts,
      focusedBarTaskId,
      restoreBarFocus,
    ]
  );

  const handleVendorTaskSelected = useCallback(
    (id: unknown): void => {
      if (suppressSelectionRef.current) return;
      const mapped = stateRef.current.mapping.byId.get(String(id));
      if (mapped) emitSelection(mapped);
    },
    [emitSelection]
  );

  const handleVendorTaskClosed = useCallback(
    (id: unknown): void => {
      updateCollapsed(String(id), true);
    },
    [updateCollapsed]
  );

  const handleVendorTaskOpened = useCallback(
    (id: unknown): void => {
      updateCollapsed(String(id), false);
    },
    [updateCollapsed]
  );

  const handleDragEnd = useCallback(
    (rawId: unknown): void => {
      const taskId = String(rawId);
      const current = stateRef.current;
      const mapped = current.mapping.byId.get(taskId);
      const drag = dragStateRef.current;
      dragStateRef.current = null;
      const pending = pendingDatesRef.current;
      pendingDatesRef.current = null;
      if (!mapped) {
        const payload: GanttTaskDateChangeRejectedEvent<T> = {
          task: null,
          taskId,
          previous: drag?.previous ?? null,
          requested: null,
          reason: "unknown-task",
          mode: "move",
        };
        current.props.onTaskDateChangeRejected?.(payload);
        current.props.node?.emit?.("taskDateChangeRejectedEvent", payload);
        setRevision((value) => value + 1);
        return;
      }
      const vendor = ganttRef.current;
      const vendorTask = vendor?.getTask?.(taskId) ?? null;
      const nextStart =
        pending && pending.taskId === taskId
          ? pending.start
          : normalizeGanttDate((vendorTask?.start_date as GanttDateInput | null | undefined) ?? undefined);
      const nextEnd =
        pending && pending.taskId === taskId
          ? pending.end
          : normalizeGanttDate((vendorTask?.end_date as GanttDateInput | null | undefined) ?? undefined);
      const previous =
        drag && drag.taskId === mapped.taskId ? drag.previous : toGanttDateRange(mapped.start, mapped.end);
      const mode: GanttDateChangeMode =
        previous.start &&
        previous.end &&
        nextStart &&
        nextEnd &&
        ganttDayOrdinal(nextStart) - ganttDayOrdinal(previous.start) ===
          ganttDayOrdinal(nextEnd) - ganttDayOrdinal(previous.end)
          ? "move"
          : "resize";
      applyDateChangeInternal(mapped, nextStart, nextEnd, "drag", mode, previous);
      setRevision((value) => value + 1);
    },
    [applyDateChangeInternal]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isBrowserEnvironment()) return;
    const onResize = (): void => {
      if (!stateRef.current.props.autoHeight) return;
      const container = canvasHostRef.current;
      if (!container) return;
      const candidates = container.querySelectorAll<HTMLElement>(
        ".gantt_hor_scroll, .gantt_main_scrollbar, .gantt-main-scrollbar, .gantt_hor_scrollbar"
      );
      let height = 0;
      candidates.forEach((element) => {
        height = Math.max(height, Math.max(0, (element.offsetHeight || 0) - (element.clientHeight || 0)));
      });
      setScrollbarHeight((previous) => (previous === height ? previous : height));
    };
    if (props.autoHeight) {
      onResize();
      window.addEventListener("resize", onResize);
    }
    return () => window.removeEventListener("resize", onResize);
  }, [props.autoHeight, mapping, collapsedIds, viewType, effectiveLocale]);

  useEffect(() => {
    const current = stateRef.current;
    current.props.onModelIssuesChange?.(issues);
    current.props.node?.emit?.("modelIssuesChangeEvent", issues);
  }, [issues]);

  useEffect(() => {
    if (editingTaskId && !editingTask) {
      const removedId = editingTaskId;
      setEditingTaskId(null);
      queueMicrotask(() => focusBar(removedId));
    }
  }, [editingTaskId, editingTask, focusBar]);

  useEffect(() => {
    if (!isBrowserEnvironment() || loading || error) return;
    if (mapping.taskCount === 0) return;
    const container = canvasHostRef.current;
    if (!container) return;
    let cancelled = false;
    let instance: VendorGantt | null = null;
    const eventIds: Array<string | number> = [];
    void (async () => {
      const gantt = await loadGanttVendor();
      if (!gantt || cancelled) return;
      instance = gantt;
      ganttRef.current = gantt;
      gantt.plugins?.({ tooltip: true });
      const attach = (name: string, handler: (...args: unknown[]) => unknown): void => {
        eventIds.push(gantt.attachEvent(name, handler));
      };
      attach("onTaskSelected", (id) => {
        handleVendorTaskSelected(id);
      });
      attach("onBeforeTaskDrag", (id) => {
        const current = stateRef.current;
        const mapped = current.mapping.byId.get(String(id));
        if (!mapped) return true;
        dragStateRef.current = {
          taskId: mapped.taskId,
          previous: toGanttDateRange(mapped.start, mapped.end),
        };
        pendingDatesRef.current = null;
        announce(current.text("announcement_moving", { title: mapped.title }));
        return true;
      });
      attach("onBeforeTaskChanged", (id, _mode, rawTask) => {
        const task = rawTask as VendorTask | undefined;
        const taskId = String(id);
        if (task) {
          pendingDatesRef.current = {
            taskId,
            start: normalizeGanttDate((task.start_date as GanttDateInput | null | undefined) ?? undefined),
            end: normalizeGanttDate((task.end_date as GanttDateInput | null | undefined) ?? undefined),
          };
        }
        return true;
      });
      attach("onAfterTaskDrag", (id) => {
        handleDragEnd(id);
      });
      attach("onGanttRender", () => {
        decorateBars();
        syncBarHosts();
      });
      attach("onTaskOpened", (id) => {
        handleVendorTaskOpened(id);
      });
      attach("onTaskClosed", (id) => {
        handleVendorTaskClosed(id);
      });
      attach("onBeforeLightbox", () => false);
      applyVendorConfig(gantt);
      gantt.init(container);
      syncVendor(gantt, true);
    })();
    return () => {
      cancelled = true;
      eventIds.forEach((id) => {
        try {
          instance?.detachEvent(id);
        } catch {
          // vendor already detached
        }
      });
      try {
        instance?.destructor?.();
      } catch {
        // vendor already destroyed
      }
      if (ganttRef.current === instance) ganttRef.current = null;
      barHostsRef.current = [];
      dragStateRef.current = null;
      pendingDatesRef.current = null;
    };
  }, [
    isBrowser,
    mapping.taskCount,
    loading,
    error,
    applyVendorConfig,
    syncVendor,
    decorateBars,
    syncBarHosts,
    handleVendorTaskSelected,
    handleVendorTaskOpened,
    handleVendorTaskClosed,
    handleDragEnd,
    announce,
  ]);

  useEffect(() => {
    const gantt = ganttRef.current;
    if (!gantt) return;
    syncVendor(gantt, true);
  }, [
    mapping,
    viewType,
    draggable,
    isEditable,
    selectable,
    showTodayLine,
    sideWidth,
    taskColumnLabel,
    progressColumnLabel,
    timelineStart,
    timelineEnd,
    localeKey,
    effectiveLocale,
    revision,
    syncVendor,
  ]);

  useEffect(() => {
    const gantt = ganttRef.current;
    if (!gantt) return;
    const pendingFocus = pendingSelectionFocusRef.current;
    pendingSelectionFocusRef.current = null;
    const focusedBefore = focusedBarTaskId();
    applyVendorSelection(gantt);
    syncBarHosts();
    decorateBars();
    restoreBarFocus(pendingFocus === selectedId ? pendingFocus : focusedBefore);
  }, [
    selectedId,
    isBusy,
    mapping,
    isEditable,
    effectiveLocale,
    applyVendorSelection,
    syncBarHosts,
    decorateBars,
    focusedBarTaskId,
    restoreBarFocus,
  ]);

  useEffect(() => {
    const gantt = ganttRef.current;
    if (!gantt) return;
    try {
      gantt.render();
    } catch {
      // vendor not ready
    }
    decorateBars();
    syncBarHosts();
  }, [collapsedIds, decorateBars, syncBarHosts]);

  const visibleRowCount = useMemo(() => {
    if (!autoHeight) return 0;
    if (mapping.groups.length > 0) {
      let count = mapping.groups.length;
      for (const task of mapping.tasks) {
        const groupId = task.group_id;
        if (groupId && collapsedIds[groupRowId(groupId)]) continue;
        count += 1;
      }
      return count;
    }
    return mapping.tasks.filter((task) => {
      let parent = task.parent ? String(task.parent) : undefined;
      while (parent) {
        if (collapsedIds[parent]) return false;
        const parentMapped = mapping.byId.get(parent);
        parent = parentMapped?.data.parent ? String(parentMapped.data.parent) : undefined;
      }
      return true;
    }).length;
  }, [autoHeight, mapping, collapsedIds]);

  const canvasHeight = autoHeight
    ? `${GANTT_HEADER_HEIGHT + visibleRowCount * GANTT_ROW_HEIGHT + scrollbarHeight + GANTT_CANVAS_BORDER}px`
    : null;

  const helpKey = disabled
    ? "keyboard_help_disabled"
    : isReadOnly || !draggable
      ? "keyboard_help_readonly"
      : (() => {
          const tasks = [...mapping.byId.values()];
          const locked = !loading && tasks.length > 0 && tasks.every((task) => !task.editable);
          return locked ? "keyboard_help_readonly" : "keyboard_help";
        })();
  const resolvedHelp = labelText(keyboardHelp, helpKey);

  const viewClass = (scale: GanttViewScale): string =>
    viewType === scale
      ? `${slots.view} ${slots.viewActive}`
      : `${slots.view} ${slots.viewInactive}`;
  const toolbarTabIndex = (scale: GanttViewScale): number =>
    (toolbarFocusScale ?? viewType) === scale ? 0 : -1;

  const rootClasses = [
    slots.root,
    className?.trim(),
    isReadOnly ? "dcf-gantt-readonly" : "",
    disabled ? "dcf-gantt-disabled" : "",
    rootBusy ? "dcf-gantt-busy" : "",
    !showTodayMarker ? "dcf-gantt-today-marker-off" : "",
    viewType === "hour" ? "dcf-gantt-view-hour" : "",
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  const hasTasks = mapping.taskCount > 0;
  const canvasStyle = canvasHeight
    ? ({ "--dcf-gantt-content-height": canvasHeight } as React.CSSProperties)
    : undefined;

  return (
    <div
      ref={rootRef}
      className={rootClasses}
      role="region"
      tabIndex={-1}
      aria-label={labelText(label, "label")}
      aria-busy={rootBusy}
      aria-describedby={helpId}
      data-gantt-instance={resolvedInstanceId}
      onKeyDown={handleKeydown}
    >
      {showToolbar && !loading && !error ? (
        <div
          className={`dcf-gantt-toolbar ${slots.toolbar}`}
          role="toolbar"
          tabIndex={-1}
          aria-label={labelText(toolbarLabel, "toolbar")}
          aria-orientation="horizontal"
          onKeyDown={handleToolbarKeydown}
        >
          <span className={`dcf-gantt-title ${slots.title}`}>{labelText(label, "label")}</span>
          <div className={`dcf-gantt-views ${slots.views}`}>
            {GANTT_VIEW_SCALES.map((scale) => (
              <span
                key={scale}
                data-gantt-view={scale}
                onFocus={() => setToolbarFocusScale(scale)}
              >
                <DecafButton
                  unstyled
                  className={viewClass(scale)}
                  ariaPressed={viewType === scale}
                  tabIndex={toolbarTabIndex(scale)}
                  disabled={isBusy}
                  onClick={() => setViewType(scale)}
                >
                  {viewLabel(scale)}
                </DecafButton>
              </span>
            ))}
          </div>
          {isEditable ? (
            <DecafButton
              className={slots.toolbarEdit}
              disabled={!selectedTask || !selectedTask.editable}
              ariaLabel={editTaskLabel}
              onClick={handleEditSelectedTask}
            >
              {editTaskLabel}
            </DecafButton>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <div
          className={`dcf-gantt-state dcf-gantt-state-loading ${slots.state} ${slots.loading}`}
          aria-busy="true"
        >
          <DecafSpinner label={labelText(loadingLabel, "loading")} className={slots.spinner} />
        </div>
      ) : error ? (
        <div
          className={`dcf-gantt-state dcf-gantt-state-error ${slots.state} ${slots.error}`}
          role="alert"
        >
          <p>{error}</p>
          <DecafButton className={`dcf-gantt-retry ${slots.retry}`} onClick={retry}>
            {labelText(retryLabel, "retry")}
          </DecafButton>
        </div>
      ) : !hasTasks ? (
        <div className={`dcf-gantt-state dcf-gantt-state-empty ${slots.state} ${slots.empty}`}>
          {renderEmpty ? (
            renderEmpty()
          ) : (
            <DecafEmptyState
              title={labelText(emptyLabel, "empty")}
              translatable={false}
              showIcon={false}
            />
          )}
        </div>
      ) : (
        <div
          className={`dcf-gantt-canvas ${slots.canvas}`}
          data-auto-height={canvasHeight ? "" : undefined}
          style={canvasStyle}
          onDoubleClick={handleCanvasDoubleClick}
          onMouseDownCapture={handleCanvasMouseDown}
        >
          {isBrowser ? (
            <>
              <div ref={canvasHostRef} className="dcf-gantt-vendor h-full" />
              {barHosts.map(({ taskId, host }) =>
                createPortal(renderBarNode(taskId), host, taskId)
              )}
            </>
          ) : (
            <div
              className={`dcf-gantt-ssr-placeholder ${slots.ssrPlaceholder}`}
              aria-hidden="true"
            />
          )}
        </div>
      )}

      {issues.length > 0 ? (
        <ul className={`dcf-gantt-issues ${slots.issues}`} aria-label={text("issues")}>
          {issues.map((issue) => (
            <li
              key={`${issue.taskId}-${issue.code}-${issue.detail}`}
              className={`dcf-gantt-issue ${slots.issue}`}
            >
              {issue.detail}
            </li>
          ))}
        </ul>
      ) : null}

      <DecafOffcanvas
        isOpen={editingTask !== null}
        onClose={closeDetail}
        mode="slide"
        side="right"
        overlay={false}
        bgClose={false}
        escClose={false}
        closeButtonProps={{
          ariaLabel: text("close"),
          className: "dcf-gantt-detail-close",
        }}
        width="22rem"
        title={editingTask?.title ?? ""}
      >
        {editingTask && detailRendererDefinition ? (
          <div className={`dcf-gantt-detail ${slots.detail}`}>
            <div
              key={detailKey}
              className={`dcf-gantt-detail-fields ${slots.detailFields}`}
            >
              <DecafRenderer definition={detailRendererDefinition} operation={detailOperation} />
              {renderTaskDetail ? renderTaskDetail(detailContext(editingTask)) : null}
            </div>
          </div>
        ) : null}
      </DecafOffcanvas>

      <p
        className={showHelp ? `dcf-gantt-help ${slots.help}` : `dcf-gantt-help ${slots.srOnly}`}
        id={helpId}
      >
        {resolvedHelp}
      </p>
      {!loading ? (
        <div
          className={`dcf-gantt-sr-only ${slots.srOnly}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </div>
      ) : null}
    </div>
  );
}
