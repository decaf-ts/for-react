/**
 * @module app/handlers/BuilderDashboardHandler
 * @description Handler for the dashboard-builder model route: localStorage persistence and restore
 * of the saved composition.
 * @summary React port of the for-angular `BuilderDashboardHandler`. The builder delegates storage
 * to its consumer (`src/builders/dashboard/README.md`, "Persistence shape"): Save emits the
 * serialized `DashDocument` through the `SubmitEvent` handler and whole-dashboard delete emits
 * it with the `DELETE` role. This handler writes the document under
 * `dashboard-builder:composition`, clears the key on whole-dashboard delete, and on render
 * restores a stored composition in view mode. The React engine calls handler members bound to
 * the node handle, so state is driven through `node.setInput(...)`.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { IRgxNode } from "../../src/lib/engine/interfaces.js";
import { RgxEventHandler } from "../../src/lib";
import type {
  DashDocument,
  DashPlacement,
} from "../../src/builders/dashboard/builder-dashboard.types.js";

/**
 * @description Whether a value is a persisted dashboard composition.
 * @param {unknown} value - Candidate payload.
 * @return {boolean} True when the value carries a string `name` and an array `placements`.
 */
function isDashDocument(value: unknown): value is DashDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DashDocument>;
  return typeof candidate.name === "string" && Array.isArray(candidate.placements);
}

/**
 * @description Persists the dashboard composition in localStorage and restores it on route entry.
 * @class BuilderDashboardHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/BuilderDashboardHandler
 */
export class BuilderDashboardHandler extends RgxEventHandler {
  /** @description localStorage key holding the saved {@link DashDocument}. */
  static readonly STORAGE_KEY = "dashboard-builder:composition";

  /** @description Rendered builder node captured by the render hook. */
  static builder?: IRgxNode;

  /**
   * @description Reads the stored composition, ignoring storage errors and invalid payloads.
   * @return {DashDocument | undefined} The stored document, or undefined when absent or invalid.
   */
  static load(): DashDocument | undefined {
    try {
      const raw = globalThis.localStorage?.getItem(
        BuilderDashboardHandler.STORAGE_KEY
      );
      if (!raw) return undefined;
      const parsed: unknown = JSON.parse(raw);
      return isDashDocument(parsed) ? parsed : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * @description Writes the composition to localStorage, ignoring storage errors.
   * @param {DashDocument} document - Serialized dashboard composition.
   * @return {void}
   */
  static save(document: DashDocument): void {
    try {
      globalThis.localStorage?.setItem(
        BuilderDashboardHandler.STORAGE_KEY,
        JSON.stringify(document)
      );
    } catch {
      // storage unavailable or over quota: persistence is best-effort in the demo app
    }
  }

  /**
   * @description Removes the stored composition key, ignoring storage errors.
   * @return {void}
   */
  static clear(): void {
    try {
      globalThis.localStorage?.removeItem(
        BuilderDashboardHandler.STORAGE_KEY
      );
    } catch {
      // storage unavailable: nothing to clear
    }
  }

  /**
   * @description Restores a saved composition in view mode on route entry.
   * @param {unknown} component - Rendered node handle.
   * @return {Promise<void>} Resolves after the restore.
   */
  override async render(component: unknown): Promise<void> {
    const node = component as IRgxNode;
    if (!node || typeof node !== "object" || typeof node.setInput !== "function") {
      return;
    }
    BuilderDashboardHandler.builder = node;
    const saved = BuilderDashboardHandler.load();
    if (!saved) return;
    if (Number.isInteger(saved.cols) && saved.cols > 0) {
      node.setInput("cols", saved.cols);
    }
    node.setInput("document", saved);
    node.setInput("mode", "view");
  }

  /**
   * @description Persists or clears the composition from the builder's submit event.
   * @summary On `DELETE` the stored key is removed and the builder resets to an empty edit
   * canvas; any other role with a {@link DashDocument}-shaped payload stores it and switches the
   * builder to view mode. Storage is owned here (the route has no repository).
   * @param {unknown} _event - Submit event envelope.
   * @param {unknown} data - Submitted payload (`DashDocument` on save).
   * @param {T} [instance] - Node handle binding target.
   * @param {...unknown} args - Dispatch arguments; the first is the operation role.
   * @return {Promise<void>} Resolves after storage and view state are applied.
   */
  override async handle<T extends IRgxNode>(
    _event: unknown,
    data?: unknown,
    instance?: T,
    ...args: unknown[]
  ): Promise<void> {
    const role = args[0];
    const node =
      instance && instance.tag === "ngx-decaf-builder-dashboard"
        ? instance
        : BuilderDashboardHandler.builder;
    if (role === OperationKeys.DELETE) {
      const previous = BuilderDashboardHandler.load();
      BuilderDashboardHandler.clear();
      const empty: DashDocument = {
        name: "BuilderDashboard",
        cols: previous?.cols && previous.cols > 0 ? previous.cols : 4,
        rows: 0,
        placements: [] as DashPlacement[],
      };
      node?.setInput("document", empty);
      node?.setInput("mode", "edit");
      return;
    }
    if (!isDashDocument(data)) return;
    BuilderDashboardHandler.save(data);
    node?.setInput("document", data);
    node?.setInput("mode", "view");
  }
}
