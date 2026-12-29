/**
 * @module lib/utils/overlay-host
 * @description Imperative host that mounts a React element into `document.body`.
 * @summary Used by the overlay helpers and services to present React trees
 * (`DecafModal`, `DecafToast`, `DecafLoading`) outside a host component. The mount is
 * synchronous through `createRoot` and `flushSync`; without a `document` it returns
 * `undefined` so server rendering stays safe.
 */
import type React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

/**
 * @description Handle returned by {@link mountOverlay}.
 * @summary Carries the appended host `div` and an idempotent `unmount` that tears the
 * React root down and removes the host element.
 * @interface OverlayHost
 * @memberOf module:for-react
 */
export interface OverlayHost {
  /** @description Host `div` appended to `document.body`. */
  host: HTMLElement;
  /** @description Unmounts the React root and removes the host element exactly once. */
  unmount: () => void;
}

/**
 * @description Mounts a React element into a new host `div` on `document.body`.
 * @summary Returns `undefined` when no `document` exists. Otherwise creates the host,
 * appends it to `document.body`, renders the element synchronously through
 * `createRoot` and `flushSync` and returns `{ host, unmount }`; calling `unmount`
 * more than once is a no-op.
 * @param {React.ReactElement} element - React element to render in the host.
 * @return {OverlayHost | undefined} The host handle, or `undefined` without a document.
 * @function mountOverlay
 * @memberOf module:for-react
 */
export function mountOverlay(
  element: React.ReactElement
): OverlayHost | undefined {
  if (typeof document === "undefined" || !document.body) return undefined;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => {
    root.render(element);
  });
  let unmounted = false;
  return {
    host,
    unmount: () => {
      if (unmounted) return;
      unmounted = true;
      root.unmount();
      host.remove();
    },
  };
}
