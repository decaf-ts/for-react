/**
 * @namespace gantt
 * @description Named `./gantt` subpath export of `@decaf-ts/for-react`.
 * @summary Controlled gantt timeline surface backed by the POLICY P2 dhtmlx-gantt adapter,
 * loaded lazily in a browser effect. Importing this subpath is the only way to load the
 * renderer; hosts that stay on the root entrypoint never download or evaluate dhtmlx-gantt.
 * The public surface is re-exported from `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
