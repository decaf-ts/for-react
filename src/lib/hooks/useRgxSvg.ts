/**
 * @module lib/hooks/useRgxSvg
 * @description React hook that inlines a sanitized local SVG asset into a host element.
 * @summary Resolves an SVG path from the hook options or the attached element's `src` attribute,
 * accepts only local `.svg` assets, delegates the fetch and sanitization to
 * {@link RgxMediaService.loadSvg} and exposes the sanitized markup.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { RgxMediaService } from "../services/RgxMediaService.js";
import { defaultMediaService } from "../services/RgxMediaService.js";

/**
 * @description Options accepted by {@link useRgxSvg}.
 * @summary Supplies an optional local `.svg` path and an optional media service override.
 * @property {string} [path] - Local `.svg` asset path; when absent the attached element's `src`
 * attribute is used.
 * @property {RgxMediaService} [mediaService] - Media service that fetches and sanitizes the SVG;
 * defaults to the shared {@link defaultMediaService}.
 * @interface IRgxSvgOptions
 * @memberOf module:for-react
 */
export interface IRgxSvgOptions {
  path?: string;
  mediaService?: RgxMediaService;
}

/**
 * @description Result returned by {@link useRgxSvg}.
 * @summary Exposes the ref callback that attaches the host element and the sanitized SVG markup.
 * @property {function(HTMLElement | null): void} ref - Ref callback that attaches or detaches the
 * host element.
 * @property {string} markup - Sanitized SVG markup returned by the media service, or `""`.
 * @interface IRgxSvg
 * @memberOf module:for-react
 */
export interface IRgxSvg {
  ref: (element: HTMLElement | null) => void;
  markup: string;
}

const LOCAL_SVG_PATH = /^\/?[\w./-]+\.svg(?:\?[\w=&.-]*)?$/i;
const URL_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * @description Checks whether a path is a local SVG asset.
 * @summary Rejects empty paths, URL schemes, protocol-relative paths, traversal segments, backslashes
 * and anything that does not match the local `.svg` asset pattern.
 * @param {string} path - Candidate path to validate.
 * @return {boolean} `true` when the path can be loaded as a local SVG asset.
 * @function isLocalSvgPath
 * @memberOf module:for-react
 */
export function isLocalSvgPath(path: string): boolean {
  return (
    !!path &&
    LOCAL_SVG_PATH.test(path) &&
    !URL_SCHEME.test(path) &&
    !path.startsWith("//") &&
    !path.includes("..") &&
    !path.includes("\\")
  );
}

/**
 * @description Inlines a sanitized local SVG asset into the attached host element.
 * @summary Loads the SVG through {@link RgxMediaService.loadSvg} once per accepted path, writing the
 * sanitized markup into the element and exposing it through `markup`. Non-local paths are ignored;
 * a result that resolves after unmount or a path change is discarded; on the server without
 * `window` nothing loads and `markup` stays `""`.
 * @param {IRgxSvgOptions} [options={}] - Optional SVG path and media service override.
 * @returns {IRgxSvg} The ref callback and the sanitized markup.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * const svg = useRgxSvg({ path: "/assets/icons/logo.svg" });
 * return <div ref={svg.ref} />;
 * ```
 */
export function useRgxSvg(options: IRgxSvgOptions = {}): IRgxSvg {
  const { path, mediaService } = options;
  const service = mediaService ?? defaultMediaService;
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [markup, setMarkup] = useState("");
  const requestRef = useRef(0);

  const ref = useCallback((node: HTMLElement | null) => {
    setElement(node);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !element) {
      setMarkup("");
      return;
    }
    const resolvedPath = (
      path?.trim() ||
      element.getAttribute("src")?.trim() ||
      ""
    ).trim();
    if (!isLocalSvgPath(resolvedPath)) {
      setMarkup("");
      return;
    }
    const requestId = ++requestRef.current;
    let active = true;
    setMarkup("");
    Promise.resolve(service.loadSvg(resolvedPath, element))
      .then((result) => {
        if (!active || requestId !== requestRef.current) return;
        setMarkup(typeof result === "string" ? result : "");
      })
      .catch(() => {
        if (active && requestId === requestRef.current) {
          setMarkup("");
        }
      });
    return () => {
      active = false;
    };
  }, [element, path, service]);

  return { ref, markup };
}
