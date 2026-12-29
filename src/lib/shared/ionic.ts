/**
 * @module lib/shared/ionic
 * @description Ionic React boot entry for Decaf React applications.
 * @summary Wraps Ionic React's `setupIonicReact` so host applications and
 * Storybook have one documented boot call. Importing this module has no side
 * effect; the Ionic setup runs only when {@link setupDecafIonic} is invoked.
 */
import { setupIonicReact } from "@ionic/react";

/**
 * @description Ionic configuration accepted by {@link setupDecafIonic}.
 * @summary Mirrors the optional config argument of Ionic React's
 * `setupIonicReact` without importing the transitive `@ionic/core` package.
 * @type {Parameters<typeof setupIonicReact>[0]}
 * @memberOf module:for-react
 */
export type IonicConfig = Parameters<typeof setupIonicReact>[0];

/**
 * @description Boots Ionic React with the supplied Decaf configuration.
 * @summary Calls Ionic React's `setupIonicReact(config)` at invocation time and
 * tolerates repeated calls (the Ionic setup is re-applied safely), so host
 * applications and Storybook can call it once per runtime without guarding.
 * @param {IonicConfig} [config] - Optional Ionic configuration forwarded to `setupIonicReact`.
 * @return {void}
 * @function setupDecafIonic
 * @memberOf module:for-react
 */
export function setupDecafIonic(config?: IonicConfig): void {
  setupIonicReact(config);
}
