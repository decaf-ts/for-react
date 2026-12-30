/**
 * @namespace calendar
 * @description Named `./calendar` subpath export of `@decaf-ts/for-react`.
 * @summary Controlled month-grid calendar ported from the for-angular calendar: own fixed
 * six-week grid, month navigation, single-date and range selection, disabled bounds and
 * callback, event markers, `Intl` labels and translated defaults. The entry uses no
 * third-party calendar or date library. Importing this subpath is the only way to load the
 * calendar; hosts that stay on the root entrypoint never evaluate it. Components register
 * explicitly through `registerCalendarComponents()`. The public surface is re-exported from
 * `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
