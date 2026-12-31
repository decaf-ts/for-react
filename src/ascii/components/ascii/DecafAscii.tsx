/**
 * @module ascii/components/ascii
 * @description React component rendering an ascii piece in a `<pre>` or a `<canvas>` through `mount()`.
 * @summary Ported from the for-angular `DcfAsciiComponent`. A piece name loads lazily through the
 * library loader; a piece object or module is used directly. Coloured pieces move to a canvas
 * unless `mono` forces text. `mount()` stops and restarts whenever the piece, options or frame rate
 * change, and on unmount. No DOM is touched at import time, so SSR stays safe.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { canvas, isPiece, load } from "../../library.js";
import { mount, type MountOptions } from "../../mount.js";
import type { Piece } from "../../types.js";
import { buildMountOptions, resolvePiece } from "./ascii.helpers.js";
import { asciiTheme, type AsciiPieceInput, type IAsciiTheme } from "./theme.js";

/**
 * @description Props accepted by {@link DecafAscii}.
 * @summary Keeps the for-angular ascii input names and defaults; the dark palette follows the
 * media service when `enableDarkMode` is true.
 * @interface DecafAsciiProps
 * @memberOf module:for-react.ascii
 */
export interface DecafAsciiProps {
  /** @description A piece object or module, or a piece name to load on demand. */
  piece?: AsciiPieceInput | null;
  /** @description Option overrides forwarded to `mount()`; only a real change restarts the piece. */
  options?: MountOptions;
  /** @description Accessible name of the image; the piece's own name when omitted. */
  label?: string;
  /** @description Forces a coloured piece into a `<pre>` as text in one ink. Default `false`. */
  mono?: boolean;
  /** @description Frame-rate override; wins over `options.fps`. */
  fps?: number;
  /** @description Partial theme override merged over the default ascii theme. */
  theme?: ThemeOverride<IAsciiTheme>;
  /** @description Additional classes for the rendered surface. Default `''`. */
  className?: string;
  /** @description Stable identifier written to the surface `data-uid` attribute. */
  uid?: string;
  /** @description Optional engine node handle. */
  node?: IRgxNode;
  /** @description Optional locale identifier forwarded to the base hook. Default `''`. */
  locale?: string;
  /** @description Refresh-state flag shared with other Decaf components. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the media service dark palette. Default `true`. */
  enableDarkMode?: boolean;
}

/**
 * @description Renders an ascii piece in a `<pre>` (text) or `<canvas>` (colour) and drives it with `mount()`.
 * @param {DecafAsciiProps} props - Piece, mount options, theme, accessibility and service props.
 * @returns {React.ReactElement} The `<pre>` or `<canvas>` surface, or an empty fragment when the piece renders nothing.
 * @memberOf module:for-react.ascii
 */
export function DecafAscii({
  piece,
  options,
  label,
  mono = false,
  fps,
  theme,
  className = "",
  uid,
  node,
  locale = "",
  enableDarkMode = true,
}: DecafAsciiProps): React.ReactElement {
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<IAsciiTheme>(asciiTheme, theme);
  const generatedUid = `dcf-ascii-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const resolvedUid = uid ?? generatedUid;

  const [loadedName, setLoadedName] = useState<string | null>(null);
  const [loadedPiece, setLoadedPiece] = useState<Piece | null>(null);
  const surfaceRef = useRef<HTMLPreElement | HTMLCanvasElement | null>(null);

  const optionsKey = (() => {
    try {
      return JSON.stringify(options ?? {});
    } catch {
      return "";
    }
  })();

  const activePiece: Piece | null =
    typeof piece === "string"
      ? loadedName === piece
        ? loadedPiece
        : null
      : resolvePiece(piece);

  const surface: "canvas" | "pre" = mono
    ? "pre"
    : typeof piece === "string"
      ? isPiece(piece) && canvas.has(piece)
        ? "canvas"
        : "pre"
      : activePiece?.meta.palette
        ? "canvas"
        : "pre";

  const showSurface = activePiece
    ? true
    : typeof piece === "string" && isPiece(piece);

  const accessibleLabel =
    label || activePiece?.meta.name || (typeof piece === "string" ? piece : "");

  useEffect(() => {
    if (typeof piece !== "string" || !isPiece(piece)) {
      setLoadedName(null);
      setLoadedPiece(null);
      return;
    }
    let live = true;
    setLoadedName(null);
    setLoadedPiece(null);
    void load[piece]()
      .then((module) => {
        if (!live) return;
        setLoadedPiece(resolvePiece(module));
        setLoadedName(piece);
      })
      .catch((error: unknown) => {
        if (!live) return;
        console.warn("<ngx-decaf-ascii> could not load piece:", piece, error);
      });
    return () => {
      live = false;
    };
  }, [piece]);

  useEffect(() => {
    const element = surfaceRef.current;
    if (!element || !activePiece || typeof window === "undefined") return;
    let stop: (() => void) | undefined;
    try {
      stop = mount(element, activePiece, buildMountOptions(optionsKey, fps));
    } catch (error) {
      console.warn("<ngx-decaf-ascii> could not mount piece:", error);
    }
    return () => stop?.();
  }, [activePiece, surface, optionsKey, fps]);

  if (!showSurface) return <></>;

  const slot = surface === "canvas" ? resolvedTheme.canvas : resolvedTheme.pre;
  const surfaceClass = [
    resolvedTheme.root,
    slot,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return surface === "canvas" ? (
    <canvas
      ref={surfaceRef as React.RefObject<HTMLCanvasElement>}
      className={surfaceClass}
      role="img"
      aria-label={accessibleLabel}
      data-uid={resolvedUid}
    />
  ) : (
    <pre
      ref={surfaceRef as React.RefObject<HTMLPreElement>}
      className={surfaceClass}
      role="img"
      aria-label={accessibleLabel}
      data-uid={resolvedUid}
    />
  );
}
