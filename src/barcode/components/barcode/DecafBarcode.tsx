/**
 * @module barcode/components/barcode
 * @description Accessible React barcode renderer backed by the barcode entry point helpers.
 * @summary Exposes {@link DecafBarcode}, which resolves the payload asynchronously through
 * {@link renderBarcodeSvg}, gates the result through {@link validateBarcodeSvg}, parses it with
 * `DOMParser` and attaches the imported SVG node. Rendering failures show a translated
 * `role="alert"`, empty values show {@link DecafEmptyState} and the component never uses an HTML
 * string sink.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafEmptyState } from "../../../lib/components/empty-state/DecafEmptyState.js";
import { SVG_NAMESPACE, BarcodeTypes } from "../../barcode-renderer/constants.js";
import type { BarcodeRenderOptions } from "../../barcode-renderer/interfaces.js";
import type { BarcodeType } from "../../barcode-renderer/types.js";
import {
  renderBarcodeSvg,
  validateBarcodeSvg,
} from "../../barcode-renderer/barcode-renderer.js";
import type { IBarcodeTheme } from "./theme.js";
import { barcodeTheme } from "./theme.js";

/**
 * @description Props accepted by {@link DecafBarcode}.
 * @summary Keeps the for-angular barcode input names, defaults and unions; the Angular
 * `renderErrorEvent` output becomes the {@link onRenderError} callback plus
 * `node.emit("renderErrorEvent", message)`, and `uid` defaults to a stable React `useId` value.
 * @memberOf module:for-react.barcode
 */
export interface DecafBarcodeProps {
  /** @description Consumer theme override merged one level deep over {@link barcodeTheme}. */
  theme?: ThemeOverride<IBarcodeTheme>;
  /** @description Text encoded in the rendered barcode; empty or whitespace values show the empty state. Default `''`. */
  value?: string;
  /** @description Symbology used to encode {@link value}; defaults to `datamatrix`. */
  type?: BarcodeType;
  /** @description Optional rendering options for bwip-js; overrides are validated against the renderer allowlist. */
  options?: BarcodeRenderOptions["options"];
  /** @description Accessible label for the rendered barcode; accepts translated text or a translation key. Default `''`. */
  label?: string;
  /** @description Additional classes appended to the root element classes supplied by the theme. */
  className?: string;
  /** @description Stable identifier written to the root's `data-uid` attribute; defaults to a `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook. */
  locale?: string;
  /** @description Refresh-state flag shared with other Decaf components. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional engine node handle; rendering failures emit `renderErrorEvent` on it. */
  node?: IRgxNode;
  /** @description Callback invoked once with the error message when barcode rendering fails. */
  onRenderError?: (message: string) => void;
}

/**
 * @description Accessible barcode renderer that attaches validated SVG as a DOM node.
 * @summary Clears the container and error state on every change, skips the effect for empty or
 * whitespace-only values and otherwise resolves {@link renderBarcodeSvg} asynchronously. The
 * resolved markup passes {@link validateBarcodeSvg}, is parsed with `DOMParser` in `text/html`,
 * must yield exactly one SVG-namespace `<svg>` root, is imported with `document.importNode` and
 * replaces the container children; width and height are copied from a positive `viewBox`.
 * Superseded results are dropped by a stale flag. Any failure clears the container, shows the
 * translated `role="alert"` and emits the message through {@link onRenderError} and
 * `node.emit("renderErrorEvent", message)`. The component is a function component that accepts
 * props only, writes no HTML string sink and is safe under `StrictMode` and on the server.
 * @param {DecafBarcodeProps} props - Payload, symbology, rendering overrides, theme, accessibility and event props.
 * @returns {React.ReactElement} The barcode root with the error, empty or rendered state.
 * @memberOf module:for-react.barcode
 * @example
 * ```tsx
 * <DecafBarcode value="DECAF-1234-5678" type={BarcodeTypes.qrcode} options={{ scale: 4 }} />
 * ```
 */
export function DecafBarcode({
  theme,
  value = "",
  type = BarcodeTypes.datamatrix,
  options,
  label = "",
  className = "",
  uid,
  locale,
  enableDarkMode = true,
  node,
  onRenderError,
}: DecafBarcodeProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<IBarcodeTheme>(barcodeTheme, theme);
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const onRenderErrorRef = useRef(onRenderError);
  const nodeRef = useRef(node);

  useEffect(() => {
    onRenderErrorRef.current = onRenderError;
    nodeRef.current = node;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.replaceChildren();
    setErrorMessage("");
    if (typeof value !== "string" || !value.trim()) return;

    // The encoder loads on demand: drop results of superseded inputs or an unmounted component.
    let stale = false;
    renderBarcodeSvg(value, { bcid: type, options })
      .then((markup) => {
        if (stale) return;
        const validated = validateBarcodeSvg(markup);
        if (typeof DOMParser === "undefined") {
          throw new Error("DOMParser is unavailable.");
        }
        const parsed = new DOMParser().parseFromString(validated, "text/html");
        const root = parsed.body.children[0];
        if (
          parsed.body.children.length !== 1 ||
          !root ||
          root.localName.toLowerCase() !== "svg" ||
          root.namespaceURI !== SVG_NAMESPACE
        ) {
          throw new Error("Invalid barcode SVG root.");
        }
        const svg = document.importNode(root, true) as SVGSVGElement;
        // bwip-js emits only a viewBox; without intrinsic size the svg collapses to 0 in shrink-to-fit parents.
        const [, , vbWidth, vbHeight] = (svg.getAttribute("viewBox") ?? "")
          .split(/\s+/)
          .map(Number);
        if (vbWidth > 0 && vbHeight > 0) {
          svg.setAttribute("width", String(vbWidth));
          svg.setAttribute("height", String(vbHeight));
        }
        container.replaceChildren(svg);
      })
      .catch((error) => {
        if (stale) return;
        container.replaceChildren();
        const message = error instanceof Error ? error.message : String(error);
        setErrorMessage(message);
        onRenderErrorRef.current?.(message);
        nodeRef.current?.emit("renderErrorEvent", message);
      });

    return () => {
      stale = true;
    };
  }, [value, type, options]);

  const isEmpty = typeof value !== "string" || !value.trim();
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className={rootClass} data-uid={resolvedUid}>
      {errorMessage ? (
        <p className={resolvedTheme.error} role="alert">
          {translate("component.barcode.error")}
        </p>
      ) : isEmpty ? (
        <DecafEmptyState
          className={resolvedTheme.empty}
          title={translate("component.barcode.empty")}
          translatable={false}
          showIcon={false}
        />
      ) : null}
      <div
        ref={containerRef}
        className={resolvedTheme.container}
        hidden={!!errorMessage || isEmpty}
        role="img"
        aria-label={translate(label || "component.barcode.label")}
      />
    </div>
  );
}
