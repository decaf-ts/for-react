/**
 * @module app/dashboard-palette
 * @description Dashboard builder palette of the demo app, declared app-side.
 * @summary Side-effect module: `dashcomponent(...)` registers the palette entries when the
 * module is evaluated (imported by the dashboard-builder route model). React port of the
 * for-angular `dashboard-palette.ts`.
 */
import { dashcomponent } from "@decaf-ts/ui-decorators";
import { DecafCard, DecafEmptyState } from "../src/lib";

dashcomponent("ngx-decaf-card", {
  label: "Card",
  defaultSize: { cols: 2, rows: 1 },
})(DecafCard);
dashcomponent("ngx-decaf-empty-state", {
  label: "Empty state",
  defaultSize: { cols: 2, rows: 2 },
})(DecafEmptyState);

/** @description Components offered by the dashboard builder palette. */
export const DASHBOARD_PALETTE = [DecafCard, DecafEmptyState];
