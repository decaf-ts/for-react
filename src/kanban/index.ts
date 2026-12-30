/**
 * @namespace kanban
 * @description Named `./kanban` subpath export of `@decaf-ts/for-react`.
 * @summary Controlled, emit-only Kanban entry re-exporting the public surface from
 * `public-api.ts` with no side effects: importing this subpath never registers a tag or mutates
 * host state. Hosts call `registerKanbanComponents()` explicitly when the rendering engine must
 * resolve the `ngx-decaf-kanban-*` selectors. Pointer drag uses `@dnd-kit/core` plus
 * `@dnd-kit/sortable`; hosts that stay on the root entrypoint never evaluate them.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
