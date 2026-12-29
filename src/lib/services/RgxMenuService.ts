/**
 * @module lib/services/RgxMenuService
 * @description Menu registry and shared sidebar route/state store.
 * @summary Menus register themselves by id and external callers toggle a menu by
 * id, defaulting to the sole registered menu when the id is omitted. The service
 * also owns the shared sidebar presentation state, the route-derived flags and
 * the browser tab title, persisting explicit choices in `dcf-menu-state`.
 */
import { BrowserEnvKey } from "@decaf-ts/logging";
import type { CrudOperations } from "@decaf-ts/db-decorators";
import { KeyValue } from "../engine/types.js";
import { RgxStorage } from "../storage/RgxStorage.js";
import { CrudOperationRoles } from "../utils/constants.js";
import { getWindow } from "../utils/helpers.js";

/**
 * @description Persisted sidebar state shape stored through {@link RgxStorage}.
 * @summary Both flags are required booleans; a collapsed pinned menu is
 * incoherent and rejected on read and write.
 * @interface IDcfMenuState
 * @memberOf module:lib/services/RgxMenuService
 */
export interface IDcfMenuState {
  /**
   * @description Whether the menu is collapsed to the icon rail.
   */
  collapsed: boolean;
  /**
   * @description Whether the menu is pinned open.
   */
  fixed: boolean;
}

/**
 * @description Surface a registered menu exposes to the service.
 * @summary The only verb external callers need: toggling the menu's rail state.
 * @interface DecafMenuApi
 * @memberOf module:lib/services/RgxMenuService
 */
export interface DecafMenuApi {
  /**
   * @description Toggles the menu's collapsed/fixed rail state.
   */
  toggle: () => void;
}

/**
 * @description Immutable snapshot published by {@link RgxMenuService}.
 * @summary Used directly with `useSyncExternalStore`; the same object is returned
 * until one of the menu or route fields changes.
 * @interface IRgxMenuSnapshot
 * @memberOf module:lib/services/RgxMenuService
 */
export interface IRgxMenuSnapshot {
  /**
   * @description Whether the sidebar is collapsed to the icon rail.
   */
  collapsed: boolean;
  /**
   * @description Whether the sidebar is pinned open.
   */
  fixed: boolean;
  /**
   * @description Whether the lateral menu renders for the active route.
   */
  visible: boolean;
  /**
   * @description Whether the shell header renders for the active route.
   */
  headerVisible: boolean;
  /**
   * @description CRUD operation active on the current route, or empty.
   */
  operation: CrudOperations | "";
  /**
   * @description Record id exposed by the current route, or empty.
   */
  modelId: string;
}

/**
 * @description Route branch input accepted by {@link RgxMenuService.setRouteSnapshot}.
 * @summary Mirrors the fields of an activated route snapshot without depending on
 * Angular Router or React Router: optional `data`, `params` and recursive children.
 * @interface IRgxMenuRouteSnapshot
 * @memberOf module:lib/services/RgxMenuService
 */
export interface IRgxMenuRouteSnapshot {
  /**
   * @description Static route data such as `showMenu`, `showHeader`, `operation` and `modelId`.
   */
  data?: Record<string, unknown>;
  /**
   * @description Active route params such as `:operation` and `:modelId`.
   */
  params?: Record<string, unknown>;
  /**
   * @description Nested child route branch.
   */
  children?: IRgxMenuRouteSnapshot[];
}

/**
 * @description Registry of toggleable menus plus the shared sidebar state store.
 * @summary Mirrors Ionic's `MenuController` registration contract without Ionic's
 * DOM assumptions: `toggle(id)` resolves the menu by id and falls back to the sole
 * registered menu when the id is omitted; toggling an unregistered id is a no-op.
 * Explicit user choices are persisted in `dcf-menu-state`; transient writes never
 * persist. Route flags are supplied through {@link RgxMenuService.setRouteSnapshot}.
 * @class RgxMenuService
 * @example
 * ```typescript
 * const menus = new RgxMenuService();
 * menus.register("main", { toggle: () => undefined });
 * menus.toggle();
 * menus.setRouteSnapshot({ data: { showMenu: false } });
 * ```
 */
export class RgxMenuService {
  /**
   * @description `RgxStorage` key holding the persisted sidebar state.
   */
  static readonly STORAGE_MENU_STATE_KEY = "dcf-menu-state";

  /**
   * @description Desktop media query matching the menu's default breakpoint.
   */
  private static readonly MENU_BREAKPOINT_QUERY = "(min-width: 1200px)";

  private readonly menus = new Map<string, DecafMenuApi>();
  private readonly listeners = new Set<() => void>();
  private state: IRgxMenuSnapshot = {
    collapsed: false,
    fixed: false,
    visible: true,
    headerVisible: true,
    operation: "",
    modelId: "",
  };
  private menuStateRevision = 0;
  private menuStateHydration?: Promise<IDcfMenuState | null>;
  private chosenMenuState: IDcfMenuState | null = null;
  private menuStateWrite: Promise<void> = Promise.resolve();

  constructor() {
    void this.hydrateMenuState();
  }

  /**
   * @description Subscribes to snapshot changes.
   * @param {() => void} listener - Callback invoked when any snapshot field changes.
   * @return {() => void} Unsubscribe function.
   * @memberOf module:lib/services/RgxMenuService
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * @description Returns the cached immutable snapshot for `useSyncExternalStore`.
   * @return {IRgxMenuSnapshot} The current snapshot object.
   * @memberOf module:lib/services/RgxMenuService
   */
  getSnapshot(): IRgxMenuSnapshot {
    return this.state;
  }

  /**
   * @description Applies a snapshot patch and notifies subscribers when it changes.
   * @param {Partial<IRgxMenuSnapshot>} patch - Fields to update.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  private updateState(patch: Partial<IRgxMenuSnapshot>): void {
    const next = { ...this.state, ...patch };
    if (
      next.collapsed === this.state.collapsed &&
      next.fixed === this.state.fixed &&
      next.visible === this.state.visible &&
      next.headerVisible === this.state.headerVisible &&
      next.operation === this.state.operation &&
      next.modelId === this.state.modelId
    ) {
      return;
    }
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  /**
   * @description Sets the browser tab title as `App name - Page`.
   * @summary The app name comes from the environment published under `window.ENV`
   * (`app` key). Without an app name the page title is used alone; an empty page
   * title falls back to the app name.
   * @param {string} page - Resolved (translated) page title.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  setPageTitle(page: string): void {
    const win = getWindow() as (Window & KeyValue) | undefined;
    const env = win?.[BrowserEnvKey] as Record<string, unknown> | undefined;
    const app = String(env?.["app"] ?? "").trim();
    const title = page?.trim() ?? "";
    const resolved = app && title ? `${app} - ${title}` : title || app;
    if (typeof document !== "undefined") {
      document.title = resolved;
    }
  }

  /**
   * @description Restores the persisted sidebar state after construction.
   * @summary A user choice made while the storage read is in flight bumps the
   * revision and wins over the stored value. Missing, invalid or unreadable
   * storage keeps the defaults.
   * @return {Promise<void>} Resolves after the hydration attempt.
   * @memberOf module:lib/services/RgxMenuService
   */
  private async hydrateMenuState(): Promise<void> {
    const revision = this.menuStateRevision;
    const stored = await (this.menuStateHydration ??=
      this.readStoredMenuState());
    if (revision !== this.menuStateRevision || !stored) return;
    this.chosenMenuState = stored;
    this.applyChosenMenuState();
  }

  /**
   * @description Reads and validates the persisted sidebar state from storage.
   * @summary Absent or unparsable values, non-boolean fields and the incoherent
   * collapsed+pinned pair resolve to `null`; storage failures resolve to `null`.
   * @return {Promise<IDcfMenuState | null>} The stored state, or `null`.
   * @memberOf module:lib/services/RgxMenuService
   */
  private async readStoredMenuState(): Promise<IDcfMenuState | null> {
    await this.menuStateWrite;
    let raw: string | null = null;
    try {
      raw = await RgxStorage.get(RgxMenuService.STORAGE_MENU_STATE_KEY);
    } catch {
      return null;
    }
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      const collapsed = (parsed as Record<string, unknown>)["collapsed"];
      const fixed = (parsed as Record<string, unknown>)["fixed"];
      if (typeof collapsed !== "boolean" || typeof fixed !== "boolean") {
        return null;
      }
      if (collapsed && fixed) return null;
      return { collapsed, fixed };
    } catch {
      return null;
    }
  }

  /**
   * @description Persists an explicit sidebar choice and remembers it as the chosen state.
   * @summary Storage writes are serialized and failures ignored.
   * @param {boolean} collapsed - Whether the menu is collapsed to the icon rail.
   * @param {boolean} fixed - Whether the menu is pinned open.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  persistMenuState(collapsed: boolean, fixed: boolean): void {
    if (collapsed && fixed) return;
    this.menuStateRevision++;
    this.chosenMenuState = { collapsed, fixed };
    const payload: IDcfMenuState = { collapsed, fixed };
    this.menuStateWrite = this.menuStateWrite
      .then(() =>
        RgxStorage.set(RgxMenuService.STORAGE_MENU_STATE_KEY, payload)
      )
      .then(
        () => undefined,
        () => undefined
      );
  }

  /**
   * @description Applies the remembered sidebar choice to the shared snapshot.
   * @summary Only at or above the menu breakpoint: below it the menu is a drawer
   * and the restore is skipped.
   * @return {IDcfMenuState | null} The applied choice, or `null` when none applies.
   * @memberOf module:lib/services/RgxMenuService
   */
  applyChosenMenuState(): IDcfMenuState | null {
    const state = this.chosenMenuState;
    if (!state || !this.hasDesktopMenuViewport()) return null;
    this.updateState({ fixed: state.fixed, collapsed: state.collapsed });
    return state;
  }

  /**
   * @description Whether the viewport matches the desktop menu media query.
   * @return {boolean} `true` when `matchMedia` matches the menu breakpoint.
   * @memberOf module:lib/services/RgxMenuService
   */
  private hasDesktopMenuViewport(): boolean {
    try {
      const win = getWindow() as (Window & KeyValue) | undefined;
      if (typeof win?.matchMedia !== "function") return false;
      return win.matchMedia(RgxMenuService.MENU_BREAKPOINT_QUERY).matches;
    } catch {
      return false;
    }
  }

  /**
   * @description Updates the route-derived snapshot fields from a route branch.
   * @summary Walks root to leaf; a later defined value wins. `showMenu` and
   * `showHeader` default to `true`; `operation` and `modelId` read `params`
   * before `data`, lower-case a valid CRUD operation and clear an unknown one.
   * @param {IRgxMenuRouteSnapshot} snapshot - Root branch of the active route.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  setRouteSnapshot(snapshot: IRgxMenuRouteSnapshot): void {
    let showMenu: boolean | undefined;
    let showHeader: boolean | undefined;
    let operation: CrudOperations | "" = "";
    let modelId = "";
    const walk = (route: IRgxMenuRouteSnapshot): void => {
      const data = route.data as Record<string, unknown> | undefined;
      const params = route.params as Record<string, unknown> | undefined;
      const menuFlag = data?.["showMenu"];
      if (typeof menuFlag === "boolean") showMenu = menuFlag;
      const headerFlag = data?.["showHeader"];
      if (typeof headerFlag === "boolean") showHeader = headerFlag;
      const operationCandidate =
        params?.["operation"] ?? data?.["operation"];
      if (typeof operationCandidate === "string") {
        const normalized = operationCandidate.toLowerCase() as CrudOperations;
        operation = CrudOperationRoles.includes(normalized) ? normalized : "";
      }
      const modelIdCandidate = params?.["modelId"] ?? data?.["modelId"];
      if (
        modelIdCandidate !== undefined &&
        modelIdCandidate !== null &&
        `${modelIdCandidate}`.length
      ) {
        modelId = `${modelIdCandidate}`;
      }
      for (const child of route.children ?? []) {
        walk(child);
      }
    };
    walk(snapshot);
    this.updateState({
      visible: showMenu ?? true,
      headerVisible: showHeader ?? true,
      operation,
      modelId,
    });
  }

  /**
   * @description Updates the transient sidebar state without persisting it.
   * @param {Partial<IDcfMenuState>} patch - Transient `collapsed`/`fixed` patch.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  setMenuState(patch: Partial<IDcfMenuState>): void {
    const next: Partial<IRgxMenuSnapshot> = {};
    if (typeof patch.collapsed === "boolean") {
      next.collapsed = patch.collapsed;
    }
    if (typeof patch.fixed === "boolean") {
      next.fixed = patch.fixed;
    }
    this.updateState(next);
  }

  /**
   * @description Registers a menu under the given id, replacing any previous registration.
   * @summary Re-applies a remembered sidebar choice after a microtask so it wins
   * over a menu's start-up writes.
   * @param {string} id - Registration key, typically the menu instance id.
   * @param {DecafMenuApi} api - Surface exposed to external callers.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  register(id: string, api: DecafMenuApi): void {
    this.menus.set(id, api);
    if (this.chosenMenuState) {
      queueMicrotask(() => this.applyChosenMenuState());
    }
  }

  /**
   * @description Removes the menu registered under the given id.
   * @param {string} id - Registration key of the menu to remove.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  unregister(id: string): void {
    this.menus.delete(id);
  }

  /**
   * @description Toggles the menu registered under the given id, or the sole registered menu.
   * @summary When `id` is omitted and exactly one menu is registered, that menu is
   * toggled; with zero or multiple registrations and no id nothing happens. An
   * unregistered id is a no-op. A state change persists the new shared state.
   * @param {string} [id] - Registration key of the menu to toggle.
   * @return {void}
   * @memberOf module:lib/services/RgxMenuService
   */
  toggle(id?: string): void {
    let target: DecafMenuApi | undefined;
    if (id !== undefined) {
      target = this.menus.get(id);
    } else if (this.menus.size === 1) {
      target = this.menus.values().next().value;
    }
    if (!target) return;
    const beforeCollapsed = this.state.collapsed;
    const beforeFixed = this.state.fixed;
    target.toggle();
    if (
      this.state.collapsed !== beforeCollapsed ||
      this.state.fixed !== beforeFixed
    ) {
      this.persistMenuState(this.state.collapsed, this.state.fixed);
    }
  }
}

/**
 * @description Shared default menu service instance.
 * @summary Used by {@link RgxServicesProvider} and the base hook when no custom
 * menu service is supplied.
 * @memberOf module:lib/services/RgxMenuService
 */
export const defaultMenuService = new RgxMenuService();
