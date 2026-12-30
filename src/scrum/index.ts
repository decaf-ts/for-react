/**
 * @namespace scrum
 * @description Named `./scrum` subpath export of `@decaf-ts/for-react`.
 * @summary Controlled, emit-only Scrum entry re-exporting the public surface from `public-api.ts`
 * with no side effects: importing this subpath never registers a tag or mutates host state. Hosts
 * call `registerScrumComponents()` explicitly when the rendering engine must resolve the
 * `ngx-decaf-sprint-selector`, `ngx-decaf-scrum-sprint-board` and `ngx-decaf-scrum-backlog`
 * selectors. The sprint board and backlog compose the `/kanban` board and load `@dnd-kit/core`
 * plus `@dnd-kit/sortable`; hosts on the root entrypoint never evaluate them.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
