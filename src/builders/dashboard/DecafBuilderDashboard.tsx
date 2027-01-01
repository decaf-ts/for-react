/**
 * @module module:for-react.builders.dashboard.DecafBuilderDashboard
 * @description GridStack-powered editable dashboard component module.
 * @summary Exposes {@link DecafBuilderDashboard}, the React port of the for-angular
 * `DcfBuilderDashboardComponent`: the drag/resize/snap engine is delegated to GridStack while
 * every Decaf contract of the original builder is preserved — the shared `@dashcomponent()`
 * catalog palette (click-to-add and native drag-and-drop), per-tile delete with confirmation,
 * keyboard movement, the one-based {@link DashDocument} persistence shape, READ rendering
 * through {@link DecafRenderer} and the standard CRUD submit (and whole-dashboard delete)
 * events.
 *
 * @link {@link DecafBuilderDashboard}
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
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { IDecafModal, UIFunctionLike } from "@decaf-ts/ui-decorators";
import type { GridStack, GridStackNode, GridStackOptions } from "gridstack";
import {
  ActionRoles,
  ComponentEventNames,
} from "../../lib/engine/constants.js";
import type { IRgxNode } from "../../lib/engine/interfaces.js";
import { useRgxBase } from "../../lib/hooks/useRgxBase.js";
import { presentModalConfirm } from "../../lib/components/modal/modal.helpers.js";
import { DecafButton } from "../../lib/components/button/DecafButton.js";
import { DecafCheckbox } from "../../lib/components/form-elements/checkbox/DecafCheckbox.js";
import { DecafSelect } from "../../lib/components/form-elements/select/DecafSelect.js";
import { DecafIcon } from "../../lib/components/icon/DecafIcon.js";
import { DecafRenderer } from "../../lib/components/renderer/DecafRenderer.js";
import { DecafTooltip } from "../../lib/directives/tooltip/DecafTooltip.js";
import { mergeTheme, type ThemeOverride } from "../../lib/utils/helpers.js";
import { getRgxToast } from "../../lib/utils/RgxToast.js";
import {
  buildDashboardModel,
  gridNodesToPlacements,
  placementToNode,
  serializeDocument,
} from "./builder-dashboard.utils.js";
import type {
  DashDocument,
  DashPaletteEntry,
  DashPlacement,
} from "./builder-dashboard.types.js";
import {
  dashboardCatalog,
  type DashboardCatalog,
} from "./dashboard-catalog.js";
import type {
  BuilderDashboardEditButtonPosition,
  BuilderDashboardMode,
  DashboardDensity,
  DashboardGap,
  DashboardLayout,
  IBuilderDashboardTheme,
} from "./theme.js";
import {
  BUILDER_DASHBOARD_EDIT_BUTTON_POSITIONS,
  builderDashboardTheme,
  DASHBOARD_CELL_HEIGHTS,
  DASHBOARD_GAP_MARGINS,
  PALETTE_DRAG_SELECTOR,
} from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafBuilderDashboard} through its React 19
 * `ref` prop.
 * @summary Mirrors the for-angular public methods so handlers and tests can drive the editor:
 * panel toggling, mode switches, setting writes (event-shaped like the Angular change outputs),
 * save/delete/reset flows, document restore and tile deletion.
 * @interface DecafBuilderDashboardHandle
 * @memberOf module:for-react.builders.dashboard
 */
export interface DecafBuilderDashboardHandle {
  /** @description Flips the palette panel between the widget list and the settings. */
  togglePanel(): void;
  /** @description Enters the editor from the view surface; emits `modeChange`. */
  handleEnterEditMode(): void;
  /** @description Leaves the editor back to the view surface; emits `modeChange`. */
  handleExitEditMode(): void;
  /** @description Adds a palette widget on the canvas, honoring the duplicates policy. */
  handleAddFromPalette(entry: DashPaletteEntry): void;
  /** @description Applies a gap preset from an event-shaped `{ value }` detail. */
  handleGapChange(event: { value?: unknown }): void;
  /** @description Applies a column count preset from an event-shaped `{ value }` detail. */
  handleColsChange(event: { value?: unknown }): void;
  /** @description Applies a cell density preset from an event-shaped `{ value }` detail. */
  handleDensityChange(event: { value?: unknown }): void;
  /** @description Applies a widget packing preset from an event-shaped `{ value }` detail. */
  handleLayoutChange(event: { value?: unknown }): void;
  /** @description Applies the grid lines checkbox from an event-shaped `{ value }` detail. */
  handleShowGridChange(event: { value?: unknown }): void;
  /** @description Applies the duplicates checkbox from an event-shaped `{ value }` detail. */
  handleDuplicatesChange(event: { value?: unknown }): void;
  /** @description Serializes the composition and emits the save and submit events. */
  handleSave(): void;
  /** @description Emits the whole-dashboard DELETE flow. */
  handleDelete(): void;
  /** @description Resets the delete confirmation flow (navigates back). */
  handleReset(): void;
  /** @description Restores a persisted composition into the grid. */
  restoreDocument(saved: DashDocument): void;
  /** @description Requests delete confirmation for one tile. */
  handleRequestDelete(placementId: string): void;
  /** @description Removes the tile of the given placement. */
  handleConfirmDelete(placementId: string): void;
  /** @description Returns a copy of the current placement mirror. */
  getPlacements(): DashPlacement[];
}

/**
 * @description Public props accepted by {@link DecafBuilderDashboard}.
 * @summary Mirrors the for-angular `ngx-decaf-builder-dashboard` inputs (`operation`, `mode`,
 * `buttonEditPosition`, `document`, `cols`, `gap`, `density`, `layout`, `showGrid`,
 * `allowDuplicates`) as React props, maps the two-way bindables to `on<Prop>Change` callbacks
 * and the `saveEvent`/`deletedEvent` outputs to `onSave`/`onDeleted` callbacks plus node events,
 * and accepts a `catalog` override for the palette source.
 * @interface DecafBuilderDashboardProps
 * @memberOf module:for-react.builders.dashboard
 */
export interface DecafBuilderDashboardProps {
  /** @description Node handle of the rendered engine node; optional outside the engine. */
  node?: IRgxNode;
  /** @description CRUD operation driving submit roles and whole-dashboard delete; default `create`. */
  operation?: CrudOperations;
  /** @description Display surface: `edit` (default) or `view`. `operation` keeps only CRUD event semantics. */
  mode?: BuilderDashboardMode;
  /** @description Anchor of the floating edit button shown in view mode; default `bottom-right`. */
  buttonEditPosition?: BuilderDashboardEditButtonPosition;
  /** @description Saved composition to restore on init. */
  document?: DashDocument;
  /** @description Grid columns; default `4`. */
  cols?: number | string[];
  /** @description Maximum grid rows; always unlimited in this builder generation (`0`). */
  rows?: number | string[] | Record<string, unknown>[];
  /** @description Grid gap preset; default `small`. */
  gap?: DashboardGap;
  /** @description Grid cell density preset; default `default` (72px cells). */
  density?: DashboardDensity;
  /** @description Widget packing behavior; default `float`. */
  layout?: DashboardLayout;
  /** @description Visibility of the editing grid lines; default `true`. */
  showGrid?: boolean;
  /** @description Whether the same component may be placed more than once; default `false`. */
  allowDuplicates?: boolean;
  /** @description Palette catalog source; default reads the shared `@dashcomponent()` registry. */
  catalog?: DashboardCatalog;
  /** @description Confirms one tile deletion; defaults to the shared confirm modal. */
  confirmDelete?: (placement: DashPlacement) => Promise<boolean>;
  /** @description Additional CSS classes appended to the root; default `""`. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Stable identifier applied to the root; defaults to a generated React id. */
  uid?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link builderDashboardTheme}. */
  theme?: ThemeOverride<IBuilderDashboardTheme>;
  /** @description Refresh state; accepted for the component contract. */
  refreshing?: boolean;
  /** @description Handler declarations from `@uihandlers` or route handlers; `SubmitEvent` receives the save/delete flows. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Event declarations accepted for the component contract. */
  events?: Record<string, UIFunctionLike>;
  /** @description Model bound to the renderer on a model route; passed as the delete payload. */
  model?: unknown;
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafBuilderDashboardHandle>;
  /** @description Receives the serialized composition on save. */
  onSave?: (document: DashDocument) => void;
  /** @description Emits after whole-dashboard deletion. */
  onDeleted?: () => void;
  /** @description Receives `mode` writes made inside the component. */
  onModeChange?: (mode: BuilderDashboardMode) => void;
  /** @description Receives `cols` writes made inside the component. */
  onColsChange?: (cols: number) => void;
  /** @description Receives `gap` writes made inside the component. */
  onGapChange?: (gap: DashboardGap) => void;
  /** @description Receives `density` writes made inside the component. */
  onDensityChange?: (density: DashboardDensity) => void;
  /** @description Receives `layout` writes made inside the component. */
  onLayoutChange?: (layout: DashboardLayout) => void;
  /** @description Receives `showGrid` writes made inside the component. */
  onShowGridChange?: (showGrid: boolean) => void;
  /** @description Receives `allowDuplicates` writes made inside the component. */
  onAllowDuplicatesChange?: (allowDuplicates: boolean) => void;
  /** @description Receives bubbled listen events; accepted for the component contract. */
  onListenEvent?: (event: unknown) => void;
}

/** @description Gap options of the settings panel, translated by the select. */
const GAP_OPTIONS = [
  { text: "component.dashboard.gap_small", value: "small" },
  { text: "component.dashboard.gap_medium", value: "medium" },
  { text: "component.dashboard.gap_large", value: "large" },
];

/** @description Column count options of the settings panel; plain numeric labels skip translation. */
const COLS_OPTIONS = [
  { text: "2", value: 2 },
  { text: "4", value: 4 },
  { text: "6", value: 6 },
  { text: "12", value: 12 },
];

/** @description Grid density options of the settings panel, translated by the select. */
const DENSITY_OPTIONS = [
  { text: "component.dashboard.density_compact", value: "compact" },
  { text: "component.dashboard.density_default", value: "default" },
  { text: "component.dashboard.density_large", value: "large" },
];

/** @description Widget packing options of the settings panel, translated by the select. */
const LAYOUT_OPTIONS = [
  { text: "component.dashboard.layout_float", value: "float" },
  { text: "component.dashboard.layout_compact", value: "compact" },
];

type GridItemElement = HTMLElement & {
  gridstackNode?: {
    id?: unknown;
    x?: number;
    y?: number;
    w?: number;
    h?: number;
  };
};

type GridStackApi = typeof import("gridstack").GridStack;

let gridStackPromise: Promise<GridStackApi> | undefined;

/**
 * @description Loads the GridStack API on demand.
 * @summary Kept out of module evaluation so importing the builders entry in Node or during SSR
 * never touches the DOM-bound engine; the promise is shared across mounts.
 * @return {Promise<GridStackApi>} The GridStack constructor.
 */
function loadGridStack(): Promise<GridStackApi> {
  if (!gridStackPromise) {
    gridStackPromise = import("gridstack").then((mod) => {
      const candidate = mod as unknown as {
        GridStack?: GridStackApi;
        default?: { GridStack?: GridStackApi };
      };
      return (candidate.GridStack ??
        candidate.default?.GridStack) as GridStackApi;
    });
  }
  return gridStackPromise;
}

function gridColsOf(value: number | string[]): number {
  return typeof value === "number" ? value : value.length;
}

function gridRowsOf(
  value: number | string[] | Record<string, unknown>[]
): number {
  return typeof value === "number" ? value : value.length;
}

function eventValue(event: { value?: unknown } | undefined): unknown {
  const raw = event?.value;
  return Array.isArray(raw) ? raw[0] : raw;
}

function isDashboardGap(value: unknown): value is DashboardGap {
  return value === "small" || value === "medium" || value === "large";
}

function isDashboardDensity(value: unknown): value is DashboardDensity {
  return value === "compact" || value === "default" || value === "large";
}

function isDashboardLayout(value: unknown): value is DashboardLayout {
  return value === "float" || value === "compact";
}

function resolveEditButtonPosition(
  value: unknown
): BuilderDashboardEditButtonPosition {
  return BUILDER_DASHBOARD_EDIT_BUTTON_POSITIONS.includes(
    value as BuilderDashboardEditButtonPosition
  )
    ? (value as BuilderDashboardEditButtonPosition)
    : "bottom-right";
}

function useSyncedProp<T>(prop: T): [T, (value: T) => void] {
  const [state, setState] = useState<T>(prop);
  const lastProp = useRef<T>(prop);
  if (lastProp.current !== prop) {
    lastProp.current = prop;
    setState(prop);
  }
  return [state, setState];
}

async function awaitModalRole(
  modal: IDecafModal | undefined
): Promise<string | undefined> {
  if (!modal) return undefined;
  await modal.present();
  const element = modal.modal;
  if (!element) return undefined;
  return new Promise<string | undefined>((resolve) => {
    const listener = (event: Event): void => {
      const detail = (event as CustomEvent<{ role?: string } | undefined>)
        .detail;
      element.removeEventListener("ionModalWillDismiss", listener);
      resolve(detail?.role);
    };
    element.addEventListener("ionModalWillDismiss", listener);
  });
}

/**
 * @description GridStack-powered editable dashboard.
 * @summary Composes registered widgets on a GridStack canvas: the library owns the drag, resize
 * and snapping engine while the component owns the Decaf contracts — the palette comes from the
 * shared `@dashcomponent()` catalog and feeds both click-to-add and native drag-and-drop onto
 * the grid, per-tile deletion is confirmed through the same dialog as the original builder,
 * arrow keys move (plain) and resize (shift) the focused tile, the persisted shape is the
 * one-based {@link DashDocument} shared with the other builders, and saving emits the standard
 * CRUD submit event. The display `mode` governs the surface: `edit` renders the composer, `view`
 * renders the composition (the `document` prop when provided, otherwise the live canvas
 * snapshot) through {@link DecafRenderer} with no editor chrome, plus the floating edit button;
 * DELETE keeps its whole-dashboard confirmation.
 * @param {DecafBuilderDashboardProps} props - Builder inputs, callbacks, ref and node handle.
 * @returns {React.ReactElement} The rendered builder dashboard.
 * @memberOf module:for-react.builders.dashboard
 */
export function DecafBuilderDashboard({
  node,
  operation = OperationKeys.CREATE,
  mode = "edit",
  buttonEditPosition = "bottom-right",
  document: documentProp,
  cols = 4,
  rows = 0,
  gap = "small",
  density = "default",
  layout = "float",
  showGrid = true,
  allowDuplicates = false,
  catalog = dashboardCatalog,
  confirmDelete,
  className = "",
  locale,
  uid,
  enableDarkMode = true,
  theme,
  handlers,
  model,
  ref,
  onSave,
  onDeleted,
  onModeChange,
  onColsChange,
  onGapChange,
  onDensityChange,
  onLayoutChange,
  onShowGridChange,
  onAllowDuplicatesChange,
  onListenEvent,
}: DecafBuilderDashboardProps): React.ReactElement {
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? `dcf-builder-${generatedUid}`;
  const base = useRgxBase({ node, locale, enableDarkMode });
  const translate = base.translateKey;
  const resolvedTheme = mergeTheme<IBuilderDashboardTheme>(
    builderDashboardTheme,
    theme
  );
  const resolvedButtonPosition = resolveEditButtonPosition(buttonEditPosition);

  const [modeState, setModeState] = useSyncedProp<BuilderDashboardMode>(mode);
  const [colsState, setColsState] = useSyncedProp<number | string[]>(cols);
  const [gapState, setGapState] = useSyncedProp<DashboardGap>(gap);
  const [densityState, setDensityState] =
    useSyncedProp<DashboardDensity>(density);
  const [layoutState, setLayoutState] = useSyncedProp<DashboardLayout>(layout);
  const [showGridState, setShowGridState] = useSyncedProp<boolean>(showGrid);
  const [allowDuplicatesState, setAllowDuplicatesState] =
    useSyncedProp<boolean>(allowDuplicates);
  const [documentState] = useSyncedProp<DashDocument | undefined>(documentProp);

  const [panel, setPanel] = useState<"components" | "settings">("components");
  const [palette, setPalette] = useState<DashPaletteEntry[]>(() =>
    catalog.palette()
  );
  const [placements, setPlacements] = useState<DashPlacement[]>([]);
  // Incremented whenever the lazily loaded GridStack engine finishes initializing, so effects
  // that need a live engine (restore, duplicate pruning) rerun after the async load resolves.
  const [gridEpoch, setGridEpoch] = useState(0);

  useEffect(() => {
    setPalette(catalog.palette());
  }, [catalog]);

  const gridCols = gridColsOf(colsState);
  const gridRows = gridRowsOf(rows);
  const isEditing = modeState === "edit";
  const isDelete = operation === OperationKeys.DELETE;

  const gridElRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<GridStack | null>(null);
  const gridStackApiRef = useRef<GridStackApi | null>(null);
  const placementsRef = useRef<DashPlacement[]>([]);
  const paletteRef = useRef<DashPaletteEntry[]>(palette);
  const translateRef = useRef(translate);
  const themeRef = useRef(resolvedTheme);
  const allowDuplicatesRef = useRef<boolean>(allowDuplicatesState);
  const isEditingRef = useRef<boolean>(isEditing);
  const showGridRef = useRef<boolean>(showGridState);
  const panelRef = useRef<"components" | "settings">(panel);
  const confirmDeleteRef = useRef(confirmDelete);
  const catalogRef = useRef(catalog);
  paletteRef.current = palette;
  translateRef.current = translate;
  themeRef.current = resolvedTheme;
  allowDuplicatesRef.current = allowDuplicatesState;
  isEditingRef.current = isEditing;
  showGridRef.current = showGridState;
  panelRef.current = panel;
  confirmDeleteRef.current = confirmDelete;
  catalogRef.current = catalog;

  const nextIdRef = useRef(0);
  const restoredForRef = useRef<DashDocument | null>(null);

  const updatePlacements = useCallback(
    (
      next: DashPlacement[] | ((current: DashPlacement[]) => DashPlacement[])
    ): void => {
      const value =
        typeof next === "function" ? next(placementsRef.current) : next;
      placementsRef.current = value;
      setPlacements(value);
    },
    []
  );

  const usedTags = useMemo(
    () => new Set(placements.map((placement) => placement.tag)),
    [placements]
  );

  const paletteView = useMemo(() => {
    if (allowDuplicatesState) return palette;
    return [
      ...palette.filter((entry) => !usedTags.has(entry.tag)),
      ...palette.filter((entry) => usedTags.has(entry.tag)),
    ];
  }, [allowDuplicatesState, palette, usedTags]);

  const isEntryDisabled = useCallback((tag: string): boolean => {
    if (allowDuplicatesRef.current) return false;
    return placementsRef.current.some((placement) => placement.tag === tag);
  }, []);

  const contentRows = useCallback((): number => {
    return Math.max(
      1,
      ...placementsRef.current.map(
        (placement) => placement.row - 1 + placement.rows
      )
    );
  }, []);

  const entryFootprint = useCallback(
    (entry: DashPaletteEntry): { cols: number; rows: number } => ({
      cols: 1,
      rows: entry.defaultSize?.rows ?? 1,
    }),
    []
  );

  const tileLabel = useCallback((placement: DashPlacement): string => {
    return translateRef.current(placement.labelKey || placement.tag);
  }, []);

  const syncPlacements = useCallback((): void => {
    const grid = gridRef.current;
    if (!grid) return;
    const nodes = grid.getGridItems().map((element) => {
      const node = (element as GridItemElement).gridstackNode;
      return { id: node?.id, x: node?.x, y: node?.y, w: node?.w, h: node?.h };
    });
    updatePlacements(gridNodesToPlacements(nodes, placementsRef.current));
  }, [updatePlacements]);

  const applyGridLines = useCallback((): void => {
    const grid = gridRef.current;
    if (!grid) return;
    grid.el.classList.toggle(
      "dcf-builder-dashboard-show-grid",
      isEditingRef.current && showGridRef.current
    );
  }, []);

  const decorateResizeHandle = useCallback((element: HTMLElement): void => {
    if (typeof document === "undefined") return;
    const handle = element.querySelector<HTMLElement>(".ui-resizable-se");
    if (!handle || handle.childElementCount) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "dcf-builder-dashboard-resize-icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "assets/icons-sprites.svg#tabler-resize");
    svg.appendChild(use);
    handle.appendChild(svg);
  }, []);

  const awaitDeleteConfirm = useCallback(
    async (placement: DashPlacement): Promise<boolean> => {
      const override = confirmDeleteRef.current;
      if (override) return override(placement);
      if (typeof document === "undefined") return false;
      const modal = await presentModalConfirm(
        {
          message: translateRef.current("component.dashboard.deleteConfirm"),
          data: { item: tileLabel(placement), uid: placement.id },
        } as unknown as Parameters<typeof presentModalConfirm>[0],
        ActionRoles.delete
      );
      return (await awaitModalRole(modal)) === ActionRoles.confirm;
    },
    [tileLabel]
  );

  const handleConfirmDelete = useCallback(
    (placementId: string): void => {
      if (!placementId) return;
      const grid = gridRef.current;
      if (!grid) return;
      const element = grid
        .getGridItems()
        .find(
          (item) => (item as GridItemElement).gridstackNode?.id === placementId
        );
      if (element) grid.removeWidget(element);
      syncPlacements();
    },
    [syncPlacements]
  );

  const handleRequestDelete = useCallback(
    (placementId: string): void => {
      if (!isEditingRef.current) return;
      const placement = placementsRef.current.find(
        (item) => item.id === placementId
      );
      if (!placement) return;
      void awaitDeleteConfirm(placement).then((confirmed) => {
        if (confirmed) handleConfirmDelete(placement.id);
      });
    },
    [awaitDeleteConfirm, handleConfirmDelete]
  );

  const makeCardElement = useCallback(
    (placement: DashPlacement): HTMLElement => {
      const themeValue = themeRef.current;
      const card = document.createElement("div");
      card.className = themeValue.tile;
      card.setAttribute("role", "group");
      card.setAttribute("tabindex", "0");

      const iconWrap = document.createElement("span");
      iconWrap.className = themeValue.tileIcon;
      iconWrap.setAttribute("aria-hidden", "true");
      const icon = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
      );
      icon.setAttribute("class", "size-4");
      const iconUse = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "use"
      );
      iconUse.setAttribute(
        "href",
        "assets/icons-sprites.svg#tabler-layout-grid"
      );
      icon.appendChild(iconUse);
      iconWrap.appendChild(icon);

      const label = document.createElement("span");
      label.className = themeValue.tileLabel;
      label.textContent = tileLabel(placement);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = themeValue.tileDelete;
      remove.setAttribute(
        "aria-label",
        translateRef.current("component.dashboard.delete")
      );
      const removeIcon = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
      );
      removeIcon.setAttribute("class", "size-4");
      const removeUse = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "use"
      );
      removeUse.setAttribute("href", "assets/icons-sprites.svg#tabler-x");
      removeIcon.appendChild(removeUse);
      remove.appendChild(removeIcon);
      remove.addEventListener("pointerdown", (event) =>
        event.stopPropagation()
      );
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        handleRequestDelete(placement.id);
      });

      card.appendChild(iconWrap);
      card.appendChild(label);
      card.appendChild(remove);
      card.addEventListener("keydown", (event) => {
        if (!isEditingRef.current) return;
        const keyboard = event as KeyboardEvent;
        const horizontal =
          keyboard.key === "ArrowRight"
            ? 1
            : keyboard.key === "ArrowLeft"
              ? -1
              : 0;
        const vertical =
          keyboard.key === "ArrowDown"
            ? 1
            : keyboard.key === "ArrowUp"
              ? -1
              : 0;
        if (!horizontal && !vertical) return;
        keyboard.preventDefault();
        const grid = gridRef.current;
        if (!grid) return;
        const target = grid
          .getGridItems()
          .find(
            (item) =>
              (item as GridItemElement).gridstackNode?.id === placement.id
          );
        if (!target) return;
        const gridNode = (target as GridItemElement).gridstackNode;
        if (keyboard.shiftKey) {
          grid.update(target, {
            w: (gridNode?.w ?? 1) + horizontal,
            h: (gridNode?.h ?? 1) + vertical,
          });
          return;
        }
        grid.update(target, {
          x: (gridNode?.x ?? 0) + horizontal,
          y: (gridNode?.y ?? 0) + vertical,
        });
      });
      return card;
    },
    [handleRequestDelete, tileLabel]
  );

  const decorateTileContent = useCallback(
    (element: HTMLElement, placement: DashPlacement): void => {
      let content = element.querySelector<HTMLElement>(
        ".grid-stack-item-content"
      );
      if (!content) {
        content = document.createElement("div");
        content.className = "grid-stack-item-content";
        // Dropped clones carry the palette source markup; keep only resize handles.
        Array.from(element.children).forEach((child) => {
          if (!child.classList.contains("ui-resizable-handle")) child.remove();
        });
        element.appendChild(content);
      }
      content.textContent = "";
      content.appendChild(makeCardElement(placement));
      decorateResizeHandle(element);
    },
    [decorateResizeHandle, makeCardElement]
  );

  const addWidgetTile = useCallback(
    (placement: DashPlacement): void => {
      const grid = gridRef.current;
      if (!grid) return;
      const element = grid.addWidget(placementToNode(placement));
      if (element) decorateTileContent(element as HTMLElement, placement);
    },
    [decorateTileContent]
  );

  const showDuplicateToast = useCallback((entry: DashPaletteEntry): void => {
    const name = translateRef.current(entry.label || entry.name);
    const message = translateRef.current(
      "component.dashboard.duplicate_error",
      {
        name,
      }
    );
    void Promise.resolve(getRgxToast().error(message)).catch(() => undefined);
  }, []);

  const handlePaletteDrop = useCallback(
    (newNode: GridStackNode): void => {
      const grid = gridRef.current;
      const element = newNode.el as HTMLElement | undefined;
      const tag = element?.getAttribute("data-tag") ?? "";
      const entry = paletteRef.current.find(
        (candidate) => candidate.tag === tag
      );
      if (!grid || !element || !entry) {
        if (grid && element) grid.removeWidget(element);
        return;
      }
      // GridStack may emit 'dropped' more than once per drag-in: a branded node is ignored.
      const brandedId = (element as GridItemElement).gridstackNode?.id;
      if (typeof brandedId === "string" && brandedId.startsWith("dash_")) {
        return;
      }
      if (isEntryDisabled(entry.tag)) {
        grid.removeWidget(element);
        showDuplicateToast(entry);
        return;
      }
      const footprint = entryFootprint(entry);
      const placement: DashPlacement = {
        id: `dash_${resolvedUid}_${nextIdRef.current++}`,
        tag: entry.tag,
        labelKey: entry.label,
        col: (newNode.x ?? 0) + 1,
        row: (newNode.y ?? 0) + 1,
        cols: footprint.cols,
        rows: newNode.h || footprint.rows,
        config: {},
      };
      newNode.id = placement.id;
      grid.update(element, { w: placement.cols });
      updatePlacements((list) => [...list, placement]);
      decorateTileContent(element, placement);
      grid.compact();
      syncPlacements();
    },
    [
      decorateTileContent,
      entryFootprint,
      isEntryDisabled,
      resolvedUid,
      showDuplicateToast,
      syncPlacements,
      updatePlacements,
    ]
  );

  const buildGridOptions = useCallback(
    (): GridStackOptions => ({
      column: gridCols,
      maxRow: gridRows,
      margin: DASHBOARD_GAP_MARGINS[gapState],
      cellHeight: DASHBOARD_CELL_HEIGHTS[densityState],
      mode: layoutState === "float" ? "float" : "top",
      acceptWidgets: PALETTE_DRAG_SELECTOR,
      staticGrid: !isEditingRef.current,
    }),
    [densityState, gapState, gridCols, gridRows, layoutState]
  );

  const armPaletteDragIn = useCallback((): void => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      if (isEditingRef.current && panelRef.current === "components") {
        gridStackApiRef.current?.setupDragIn(PALETTE_DRAG_SELECTOR, {
          helper: "clone",
          handle: `${PALETTE_DRAG_SELECTOR} button`,
        });
      }
    });
  }, []);

  // Grid engine lifecycle: bound to the editor grid element; released on leave/unmount.
  // GridStack is loaded on demand so importing `@decaf-ts/for-react/builders` in Node/SSR never
  // evaluates the DOM-bound engine (its ESM bundle cannot be resolved by plain Node).
  useEffect(() => {
    if (!isEditing) return;
    const element = gridElRef.current;
    if (!element || typeof document === "undefined") return;
    let cancelled = false;
    void loadGridStack().then((GridStackApi) => {
      if (cancelled) return;
      gridStackApiRef.current = GridStackApi;
      const grid = GridStackApi.init(buildGridOptions(), element);
      if (!grid) return;
      gridRef.current = grid;
      grid.on("change added removed dragstop resizestop", () =>
        syncPlacements()
      );
      grid.on(
        "dropped",
        (
          _event: Event,
          _previousNode: GridStackNode | undefined,
          newNode: GridStackNode
        ) => handlePaletteDrop(newNode)
      );
      grid.setStatic(false);
      applyGridLines();
      armPaletteDragIn();
      // A re-mounted editor starts with an empty engine: rebuild the tiles from the mirror.
      for (const placement of placementsRef.current) {
        addWidgetTile(placement);
      }
      setGridEpoch((epoch) => epoch + 1);
    });
    return () => {
      cancelled = true;
      const stale = gridRef.current;
      gridRef.current = null;
      gridStackApiRef.current = null;
      if (stale) {
        stale.offAll();
        stale.destroy(false);
      }
      element.replaceChildren();
    };
    // Engine rebinds only when the editor surface toggles; settings apply through GridStack APIs.
  }, [isEditing]);

  const matchesCurrentComposition = useCallback(
    (saved: DashDocument): boolean => {
      if ((saved.cols ?? gridCols) !== gridCols) return false;
      const current = placementsRef.current;
      if (saved.placements.length !== current.length) return false;
      return saved.placements.every((savedPlacement) => {
        const live = current.find((item) => item.id === savedPlacement.id);
        return (
          !!live &&
          live.tag === savedPlacement.tag &&
          live.col === savedPlacement.col &&
          live.row === savedPlacement.row &&
          live.cols === savedPlacement.cols &&
          live.rows === savedPlacement.rows
        );
      });
    },
    [gridCols]
  );

  const restoreDocument = useCallback(
    (saved: DashDocument): void => {
      const grid = gridRef.current;
      if (!grid) return;
      if (saved.cols && saved.cols !== gridColsOf(colsState)) {
        setColsState(saved.cols);
        onColsChange?.(saved.cols);
        grid.column(saved.cols);
      }
      applyGridLines();
      grid.removeAll();
      // Seed the mirror with the saved placements BEFORE adding the tiles: the engine's
      // added-callback sync merges identity (tag/label) from the mirror by id.
      const restorable = saved.placements.filter((placement) =>
        catalogRef.current.isRegistered(placement.tag)
      );
      updatePlacements(
        restorable.map((placement) => ({
          ...placement,
          config: { ...placement.config },
        }))
      );
      for (const placement of restorable) {
        addWidgetTile(placement);
      }
      syncPlacements();
    },
    [
      addWidgetTile,
      applyGridLines,
      colsState,
      onColsChange,
      setColsState,
      syncPlacements,
      updatePlacements,
    ]
  );

  // Restore a saved document whenever the editor surface and the input are ready.
  useEffect(() => {
    if (!isEditing) return;
    const saved = documentState;
    if (!saved || !gridElRef.current || !gridRef.current) return;
    if (restoredForRef.current === saved) return;
    restoredForRef.current = saved;
    // The save round-trip produces a fresh reference; skip restoring an identical composition.
    if (matchesCurrentComposition(saved)) return;
    restoreDocument(saved);
  }, [
    documentState,
    gridEpoch,
    isEditing,
    matchesCurrentComposition,
    restoreDocument,
  ]);

  // Static mode and grid guides follow the display mode and the setting.
  useEffect(() => {
    gridRef.current?.setStatic(!isEditing);
    applyGridLines();
  }, [applyGridLines, isEditing, showGridState]);

  // (Re)arms external palette drag-in whenever the palette DOM is (re)rendered.
  useEffect(() => {
    if (!isEditing) return;
    armPaletteDragIn();
  }, [armPaletteDragIn, isEditing, paletteView, panel]);

  // Duplicates denied: enforce on the canvas itself, keeping only the FIRST instance per tag.
  useEffect(() => {
    const grid = gridRef.current;
    if (allowDuplicatesState || !grid) return;
    const seen = new Set<string>();
    for (const placement of placements) {
      if (!seen.has(placement.tag)) {
        seen.add(placement.tag);
        continue;
      }
      const element = grid
        .getGridItems()
        .find(
          (item) => (item as GridItemElement).gridstackNode?.id === placement.id
        );
      if (element) grid.removeWidget(element);
    }
  }, [allowDuplicatesState, gridEpoch, placements]);

  const handleEnterEditMode = useCallback((): void => {
    setModeState("edit");
    onModeChange?.("edit");
  }, [onModeChange, setModeState]);

  const handleExitEditMode = useCallback((): void => {
    setModeState("view");
    onModeChange?.("view");
  }, [onModeChange, setModeState]);

  const togglePanel = useCallback((): void => {
    setPanel((current) =>
      current === "components" ? "settings" : "components"
    );
  }, []);

  const handleAddFromPalette = useCallback(
    (entry: DashPaletteEntry): void => {
      if (!isEditingRef.current) return;
      if (isEntryDisabled(entry.tag)) {
        showDuplicateToast(entry);
        return;
      }
      const grid = gridRef.current;
      const footprint = entryFootprint(entry);
      const placement: DashPlacement = {
        id: `dash_${resolvedUid}_${nextIdRef.current++}`,
        tag: entry.tag,
        labelKey: entry.label,
        col: 1,
        row: 1,
        cols: footprint.cols,
        rows: footprint.rows,
        config: {},
      };
      // Seed the mirror first so the added-callback merge keeps tag/label identity. When the
      // engine is still loading, the init pass renders every mirrored placement once it lands.
      updatePlacements((list) => [...list, placement]);
      if (!grid) return;
      addWidgetTile(placement);
      grid.compact();
      syncPlacements();
    },
    [
      addWidgetTile,
      entryFootprint,
      isEntryDisabled,
      resolvedUid,
      showDuplicateToast,
      syncPlacements,
      updatePlacements,
    ]
  );

  const handleGapChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = String(eventValue(event));
      if (!isDashboardGap(value)) return;
      setGapState(value);
      onGapChange?.(value);
      gridRef.current?.margin(DASHBOARD_GAP_MARGINS[value]);
    },
    [onGapChange, setGapState]
  );

  const handleColsChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = Number(eventValue(event));
      if (!Number.isInteger(value) || value < 1) return;
      setColsState(value);
      onColsChange?.(value);
      gridRef.current?.column(value);
    },
    [onColsChange, setColsState]
  );

  const handleDensityChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = String(eventValue(event));
      if (!isDashboardDensity(value)) return;
      setDensityState(value);
      onDensityChange?.(value);
      gridRef.current?.cellHeight(DASHBOARD_CELL_HEIGHTS[value]);
    },
    [onDensityChange, setDensityState]
  );

  const handleLayoutChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = String(eventValue(event));
      if (!isDashboardLayout(value)) return;
      setLayoutState(value);
      onLayoutChange?.(value);
      const grid = gridRef.current;
      if (!grid) return;
      grid.mode(value === "float" ? "float" : "top");
      if (value === "compact") grid.compact();
    },
    [onLayoutChange, setLayoutState]
  );

  const handleShowGridChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = String(eventValue(event)) === "true";
      setShowGridState(value);
      onShowGridChange?.(value);
      applyGridLines();
    },
    [applyGridLines, onShowGridChange, setShowGridState]
  );

  const handleDuplicatesChange = useCallback(
    (event: { value?: unknown }): void => {
      const value = String(eventValue(event)) === "true";
      setAllowDuplicatesState(value);
      onAllowDuplicatesChange?.(value);
    },
    [onAllowDuplicatesChange, setAllowDuplicatesState]
  );

  const emitSubmit = useCallback(
    (data: unknown, role: CrudOperations): void => {
      const eventName = ComponentEventNames.SUBMIT;
      const resolvedHandlers = (handlers ?? {}) as Record<
        string,
        UIFunctionLike
      >;
      let handler: UIFunctionLike | undefined;
      try {
        handler = node?.handlers?.get(eventName);
      } catch {
        handler = undefined;
      }
      handler = handler ?? resolvedHandlers[eventName];
      const payload = {
        data,
        component: "DecafBuilderDashboardComponent",
        name: eventName,
        role,
        handler,
        handlers: resolvedHandlers,
      };
      node?.emit("submitEvent", payload);
    },
    [handlers, node]
  );

  const handleSave = useCallback((): void => {
    const saved = serializeDocument(
      `BuilderDashboard${resolvedUid}`,
      gridColsOf(colsState),
      contentRows(),
      placementsRef.current
    );
    onSave?.(saved);
    node?.emit("saveEvent", saved);
    emitSubmit(saved, operation);
  }, [
    colsState,
    contentRows,
    emitSubmit,
    node,
    onSave,
    operation,
    resolvedUid,
  ]);

  const handleDelete = useCallback((): void => {
    onDeleted?.();
    node?.emit("deletedEvent");
    emitSubmit(model, OperationKeys.DELETE);
  }, [emitSubmit, model, node, onDeleted]);

  const handleReset = useCallback((): void => {
    const event = {
      name: ActionRoles.cancel,
      component: "DecafBuilderDashboardComponent",
    };
    onListenEvent?.(event);
    base.router.backToLastPage();
  }, [base.router, onListenEvent]);

  useImperativeHandle(
    ref,
    () => ({
      togglePanel,
      handleEnterEditMode,
      handleExitEditMode,
      handleAddFromPalette,
      handleGapChange,
      handleColsChange,
      handleDensityChange,
      handleLayoutChange,
      handleShowGridChange,
      handleDuplicatesChange,
      handleSave,
      handleDelete,
      handleReset,
      restoreDocument,
      handleRequestDelete,
      handleConfirmDelete,
      getPlacements: () => [...placementsRef.current],
    }),
    [
      handleAddFromPalette,
      handleColsChange,
      handleConfirmDelete,
      handleDelete,
      handleDensityChange,
      handleDuplicatesChange,
      handleEnterEditMode,
      handleExitEditMode,
      handleGapChange,
      handleLayoutChange,
      handleRequestDelete,
      handleReset,
      handleSave,
      handleShowGridChange,
      restoreDocument,
      togglePanel,
    ]
  );

  const viewModel = useMemo<Model | null>(() => {
    if (isEditing || isDelete) return null;
    const saved = documentState;
    const source = saved
      ? saved.placements.filter((placement) =>
          catalog.isRegistered(placement.tag)
        )
      : placements;
    const colsValue = saved?.cols ?? gridCols;
    const rowsValue = Math.max(
      1,
      ...source.map((placement) => placement.row - 1 + placement.rows)
    );
    return buildDashboardModel(
      `BuilderDashboard${resolvedUid}`,
      colsValue,
      rowsValue,
      source
    );
  }, [
    catalog,
    documentState,
    gridCols,
    isDelete,
    isEditing,
    placements,
    resolvedUid,
  ]);

  const settingsSummary = useMemo(
    () => [
      {
        icon: "ti-columns",
        labelKey: "component.dashboard.cols",
        valueKey: String(gridCols),
      },
      {
        icon: "ti-arrows-horizontal",
        labelKey: "component.dashboard.gap",
        valueKey: `component.dashboard.gap_${gapState}`,
      },
      {
        icon: "ti-layout-rows",
        labelKey: "component.dashboard.density",
        valueKey: `component.dashboard.density_${densityState}`,
      },
      {
        icon: "ti-layout",
        labelKey: "component.dashboard.layout",
        valueKey: `component.dashboard.layout_${layoutState}`,
      },
      {
        icon: "ti-border-all",
        labelKey: "component.dashboard.grid_lines",
        valueKey: showGridState ? "common.yes" : "common.no",
      },
      {
        icon: "ti-copy",
        labelKey: "component.dashboard.duplicates",
        valueKey: allowDuplicatesState ? "common.yes" : "common.no",
      },
    ],
    [
      allowDuplicatesState,
      densityState,
      gapState,
      gridCols,
      layoutState,
      showGridState,
    ]
  );

  const rootClass = [resolvedTheme.root, className]
    .filter(Boolean)
    .join(" ")
    .trim();

  const settingsHelp = (helpKey: string): React.ReactElement => (
    <span className={resolvedTheme.settingsHelp} tabIndex={0}>
      <DecafTooltip options={{ text: translate(helpKey) }}>
        <span aria-hidden="true">
          <DecafIcon name="ti-info-circle" size={14} />
        </span>
      </DecafTooltip>
    </span>
  );

  const settingsLabel = (
    labelKey: string,
    helpKey: string
  ): React.ReactElement => (
    <span className={resolvedTheme.settingsLabel}>
      {translate(labelKey)}
      {settingsHelp(helpKey)}
    </span>
  );

  return (
    <section className={rootClass}>
      {isDelete ? (
        <div className={resolvedTheme.delete}>
          <div className={resolvedTheme.confirmCard}>
            <h2 className={resolvedTheme.confirmTitle}>
              {translate("component.dashboard.deleteTitle")}
            </h2>
            <p className={resolvedTheme.confirmText}>
              {translate("component.dashboard.deleteConfirm")}
            </p>
            <div className={resolvedTheme.confirmActions}>
              <DecafButton fill="clear" color="default" onClick={handleReset}>
                {translate("component.dashboard.cancel")}
              </DecafButton>
              <DecafButton color="danger" onClick={handleDelete}>
                {translate("component.dashboard.delete")}
              </DecafButton>
            </div>
          </div>
        </div>
      ) : isEditing ? (
        <div className={resolvedTheme.editor}>
          <aside className={resolvedTheme.palette}>
            <h2 className={resolvedTheme.paletteHeading}>
              <span className={resolvedTheme.paletteIcon} aria-hidden="true">
                <DecafIcon
                  name={panel === "settings" ? "ti-settings" : "ti-layout-grid"}
                  size={18}
                />
              </span>
              {translate(
                panel === "settings"
                  ? "component.dashboard.settings"
                  : "component.dashboard.palette"
              )}
              <span className="inline-flex">
                <DecafButton
                  fill="clear"
                  color="default"
                  size="small"
                  className={resolvedTheme.paletteToggle}
                  ariaLabel={translate(
                    panel === "settings"
                      ? "component.dashboard.palette"
                      : "component.dashboard.settings"
                  )}
                  onClick={togglePanel}
                >
                  <DecafIcon
                    name={
                      panel === "settings" ? "ti-layout-grid" : "ti-settings"
                    }
                    size={16}
                  />
                </DecafButton>
              </span>
            </h2>

            {panel === "settings" ? (
              <div className={resolvedTheme.settingsGroup}>
                <div className="flex items-center gap-2">
                  <DecafCheckbox
                    checked={allowDuplicatesState}
                    onCheckedChange={(checked) =>
                      handleDuplicatesChange({ value: checked })
                    }
                  />
                  <span className={resolvedTheme.settingsLabel}>
                    {translate("component.dashboard.duplicates")}
                    {settingsHelp("component.dashboard.duplicates_help")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <DecafCheckbox
                    checked={showGridState}
                    onCheckedChange={(checked) =>
                      handleShowGridChange({ value: checked })
                    }
                  />
                  <span className={resolvedTheme.settingsLabel}>
                    {translate("component.dashboard.grid_lines")}
                    {settingsHelp("component.dashboard.grid_lines_help")}
                  </span>
                </div>
                {settingsLabel(
                  "component.dashboard.gap",
                  "component.dashboard.gap_help"
                )}
                <DecafSelect
                  options={GAP_OPTIONS}
                  value={gapState}
                  onValueChange={(value) => handleGapChange({ value })}
                />
                {settingsLabel(
                  "component.dashboard.cols",
                  "component.dashboard.cols_help"
                )}
                <DecafSelect
                  options={COLS_OPTIONS}
                  value={gridCols}
                  translatable={false}
                  onValueChange={(value) => handleColsChange({ value })}
                />
                {settingsLabel(
                  "component.dashboard.density",
                  "component.dashboard.density_help"
                )}
                <DecafSelect
                  options={DENSITY_OPTIONS}
                  value={densityState}
                  onValueChange={(value) => handleDensityChange({ value })}
                />
                {settingsLabel(
                  "component.dashboard.layout",
                  "component.dashboard.layout_help"
                )}
                <DecafSelect
                  options={LAYOUT_OPTIONS}
                  value={layoutState}
                  onValueChange={(value) => handleLayoutChange({ value })}
                />
              </div>
            ) : palette.length ? (
              <div className={resolvedTheme.paletteItems}>
                {paletteView.map((entry) => (
                  <div
                    key={entry.tag}
                    className={`${resolvedTheme.paletteDrag} w-fit`}
                    data-tag={entry.tag}
                    {...({
                      "gs-w": 1,
                      "gs-h": entry.defaultSize?.rows ?? 1,
                    } as React.HTMLAttributes<HTMLDivElement>)}
                  >
                    <DecafButton
                      fill="outline"
                      color="default"
                      className={resolvedTheme.paletteItem}
                      disabled={
                        !allowDuplicatesState && usedTags.has(entry.tag)
                      }
                      onClick={() => handleAddFromPalette(entry)}
                    >
                      <DecafIcon name="ti-layout-grid" size={18} />
                      <span>{translate(entry.label || entry.name)}</span>
                    </DecafButton>
                  </div>
                ))}
              </div>
            ) : (
              <p className={resolvedTheme.paletteEmpty}>
                {translate("component.dashboard.emptyPalette")}
              </p>
            )}
          </aside>

          <div className={resolvedTheme.workspace}>
            <div className={resolvedTheme.configSummary}>
              {settingsSummary.map((item) => (
                <span
                  key={item.labelKey}
                  className={resolvedTheme.configSummaryItem}
                >
                  <DecafIcon name={item.icon} size={14} />
                  {translate(item.labelKey)}: {translate(item.valueKey)}
                </span>
              ))}
            </div>
            <div className={resolvedTheme.canvasWrap}>
              <div
                ref={gridElRef}
                className={`grid-stack ${resolvedTheme.canvas}`}
                role="group"
                aria-label={translate("component.dashboard.canvas")}
              />
            </div>

            <div className={resolvedTheme.actions}>
              <DecafButton
                fill="clear"
                color="default"
                className={resolvedTheme.closeButton}
                onClick={handleExitEditMode}
              >
                {translate("component.dashboard.close")}
              </DecafButton>
              <DecafButton onClick={handleSave}>
                <DecafIcon name="ti-device-floppy" size={18} />
                {translate("component.dashboard.save")}
              </DecafButton>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className={resolvedTheme.read}>
            {viewModel ? (
              <DecafRenderer model={viewModel} operation={operation} />
            ) : null}
          </div>
          <button
            type="button"
            className={`${resolvedTheme.editButton} ${resolvedTheme.editButtonPositions[resolvedButtonPosition]}`}
            onClick={handleEnterEditMode}
          >
            <DecafIcon name="ti-settings" size={20} />
            <span className={resolvedTheme.editButtonLabel}>
              {translate("component.dashboard.edit_dashboard")}
            </span>
          </button>
        </>
      )}
    </section>
  );
}

DecafBuilderDashboard.displayName = "DecafBuilderDashboard";
