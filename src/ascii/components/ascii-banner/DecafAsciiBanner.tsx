/**
 * @module ascii/components/ascii-banner
 * @description React component rendering text as an ascii banner through `banner()` and `mount()`.
 * @summary Ported from the for-angular `DcfAsciiBannerComponent`. Builds the banner piece with
 * `banner()`; options it rejects log a warning and render nothing, matching the upstream
 * `<Banner>`. Coloured banners draw on a `<canvas>` unless `mono` forces text.
 */
import React, { useId } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { banner, type BannerOptions, type BannerPiece } from "../../banner.js";
import { DecafAscii } from "../ascii/DecafAscii.js";
import { asciiBannerTheme, type IAsciiBannerTheme } from "./theme.js";

/**
 * @description Props accepted by {@link DecafAsciiBanner}.
 * @summary Every for-angular banner input; a defined individual option overrides the same key in
 * `options`.
 * @interface DecafAsciiBannerProps
 * @memberOf module:for-react.ascii
 */
export interface DecafAsciiBannerProps {
  /** @description The text, in block letters. Default `''`. */
  text?: string;
  /** @description Banner options forwarded to `banner()`. Default `{}`. */
  options?: BannerOptions;
  /** @description Banner font: a built-in font name or a font object. */
  font?: BannerOptions["font"];
  /** @description Columns a font pixel takes. */
  pixel?: BannerOptions["pixel"];
  /** @description Columns between letters. */
  gap?: BannerOptions["gap"];
  /** @description Drop-shadow line style or a custom 16-character style. */
  shadow?: BannerOptions["shadow"];
  /** @description Letter fill character or per-ground characters. */
  fill?: BannerOptions["fill"];
  /** @description Motion effect: glint, type or still. */
  effect?: BannerOptions["effect"];
  /** @description Motion speed multiplier. */
  speed?: BannerOptions["speed"];
  /** @description Glint timing, width, slant and character options. */
  glint?: BannerOptions["glint"];
  /** @description Typing step options. */
  type?: BannerOptions["type"];
  /** @description Letter colour, fade or per-theme colour. */
  color?: BannerOptions["color"];
  /** @description Shadow colour or per-theme shadow colour. */
  shadowColor?: BannerOptions["shadowColor"];
  /** @description Blank cells around the banner. */
  pad?: BannerOptions["pad"];
  /** @description Fixed size to centre the banner in. */
  size?: BannerOptions["size"];
  /** @description Maximum width of the banner. */
  max?: BannerOptions["max"];
  /** @description Screen-reader name override; the drawn text when omitted. */
  name?: BannerOptions["name"];
  /** @description Accessible name of the image; the banner's own name when omitted. */
  label?: string;
  /** @description Forces a coloured banner into a `<pre>` as text in one ink. Default `false`. */
  mono?: boolean;
  /** @description Frame-rate override for the rendered banner. */
  fps?: number;
  /** @description Partial theme override merged over the default banner theme. */
  theme?: ThemeOverride<IAsciiBannerTheme>;
  /** @description Additional classes for the banner root element. Default `''`. */
  className?: string;
  /** @description Stable identifier written to the root `data-uid` attribute. */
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
 * @description Renders text as an ascii banner, every `banner()` option a prop.
 * @param {DecafAsciiBannerProps} props - Text, banner options, theme, accessibility and service props.
 * @returns {React.ReactElement} The banner root wrapping {@link DecafAscii}, or an empty fragment when `banner()` rejects the options.
 * @memberOf module:for-react.ascii
 */
export function DecafAsciiBanner({
  text = "",
  options,
  font,
  pixel,
  gap,
  shadow,
  fill,
  effect,
  speed,
  glint,
  type,
  color,
  shadowColor,
  pad,
  size,
  max,
  name,
  label,
  mono = false,
  fps,
  theme,
  className = "",
  uid,
  node,
  locale = "",
  enableDarkMode = true,
}: DecafAsciiBannerProps): React.ReactElement {
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<IAsciiBannerTheme>(asciiBannerTheme, theme);
  const generatedUid = `dcf-ascii-banner-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const resolvedUid = uid ?? generatedUid;

  const merged: BannerOptions = { ...(options ?? {}) };
  const setOption = <K extends keyof BannerOptions>(key: K, value: BannerOptions[K] | undefined) => {
    if (value !== undefined) merged[key] = value;
  };
  setOption("font", font);
  setOption("pixel", pixel);
  setOption("gap", gap);
  setOption("shadow", shadow);
  setOption("fill", fill);
  setOption("effect", effect);
  setOption("speed", speed);
  setOption("glint", glint);
  setOption("type", type);
  setOption("color", color);
  setOption("shadowColor", shadowColor);
  setOption("pad", pad);
  setOption("size", size);
  setOption("max", max);
  setOption("name", name);

  let bannerPiece: BannerPiece | null = null;
  try {
    bannerPiece = banner(text, merged);
  } catch (error) {
    console.warn("<ngx-decaf-ascii-banner> could not draw:", error);
  }

  if (!bannerPiece) return <></>;

  const accessibleLabel = label ?? bannerPiece.meta.name ?? "";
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
      <DecafAscii
        piece={bannerPiece}
        options={fps !== undefined ? { fps } : undefined}
        label={accessibleLabel}
        mono={mono}
      />
    </div>
  );
}
