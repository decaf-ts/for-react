/**
 * @module lib/components/section
 * @description Section component that wraps a layout without form semantics.
 * @summary Exposes {@link DecafSection}, which reuses the CRUD form child pipeline (node
 * children, session, events) but renders only a themed `<section>` around one
 * {@link DecafLayout}: no form group, no helper text and no button bar.
 */
import React from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { FORM_LAYOUT_GRID_GAPS } from "../../utils/constants.js";
import {
  mergeTheme,
  resolveFormLayoutGap,
  type FormLayoutGap,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { resolveModelProps } from "../crud-form/model-props.js";
import { DecafLayout } from "../layout/DecafLayout.js";
import type { SectionPadding } from "./theme.js";
import {
  sectionFlexReact,
  sectionTheme,
  type ISectionTheme,
} from "./theme.js";

/**
 * @description Public props accepted by {@link DecafSection}.
 * @summary Carries the `DecafCrudForm`-compatible layout props without the form props,
 * plus the frame knobs (`framed`, `outline`, `rounded`, `padding`) of the section surface.
 * @interface DecafSectionProps
 * @memberOf module:for-react
 */
export interface DecafSectionProps {
  /** @description Consumer theme override merged one level deep over {@link sectionTheme}. */
  theme?: ThemeOverride<ISectionTheme>;
  /** @description Template-mounted content rendered when no engine node is supplied. */
  children?: React.ReactNode;
  /** @description Node handle of the rendered engine node. */
  node?: IRgxNode;
  /** @description Additional classes appended to the section root. */
  className?: string;
  /** @description Master switch of the frame: turns outline, rounded and default padding on. */
  framed?: boolean;
  /** @description Outer border; `undefined` follows `framed`, an explicit value forces it. */
  outline?: boolean;
  /** @description Rounded corners; `undefined` follows `framed`, an explicit value forces it. */
  rounded?: boolean;
  /** @description Padding scale; `undefined` is `default` when framed and `blank` otherwise. */
  padding?: SectionPadding;
  /** @description Whether the layout columns are vertically centered; default `true`. */
  centered?: boolean;
  /** @description Whether the layout columns match the tallest one's height; default `false`. */
  match?: boolean;
  /** @description Whether the layout rows render bordered; default `false`. */
  borders?: boolean;
  /** @description Gap preset of the section's own layout grid; default `small`. */
  gap?: FormLayoutGap;
  /** @description Flex row mode of the layout; default `false`. */
  flexMode?: boolean;
  /** @description Declared layout rows. */
  rows?: number | Array<string | KeyValue>;
  /** @description Declared layout columns. */
  cols?: boolean | number | string[];
  /** @description Layout breakpoint; default `medium`. */
  breakpoint?: string;
  /** @description Renders hidden children visually hidden instead of omitting them. */
  includeHidden?: boolean;
  /** @description Whether the section renders as a child inside a modal dialog; forwarded to the inner layout. */
  isModalChild?: boolean;
  /** @description Generated unique id applied to the section host only. */
  uid?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Whether the section follows the dark palette; default `true`. */
  enableDarkMode?: boolean;
}

/**
 * @description Layout wrapper rendered by the tag `ngx-decaf-section`.
 * @summary Renders one themed `<section>` (the frame toggles follow `framed` and their own
 * knobs, the caller `className` is appended there and `uid` is its id) around one
 * {@link DecafLayout} in `read` operation carrying the layout classes (`layout`, `match` or
 * `centered`, and `flex` only in flex mode), the gap preset, the `isModalChild` flag and the
 * node children.
 * @param {DecafSectionProps} props - Frame, layout, theme and content props.
 * @returns {React.ReactElement} The rendered section.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafSection framed gap="large" node={node} />
 * ```
 */
export function DecafSection(props: DecafSectionProps): React.ReactElement {
  const {
    theme,
    children,
    node,
    className = "",
    framed = false,
    outline,
    rounded,
    padding,
    centered = true,
    match = false,
    borders = false,
    gap = "small",
    flexMode,
    rows,
    cols,
    breakpoint,
    includeHidden = false,
    isModalChild = false,
    uid,
    enableDarkMode = true,
  } = props;
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ISectionTheme>(sectionTheme, theme);
  const modelProps = resolveModelProps(props as unknown as KeyValue);
  const resolvedFlexMode = Boolean(
    flexMode ?? modelProps?.["flexMode"] ?? false
  );
  const resolvedGap = resolveFormLayoutGap(gap);
  const layoutGridGap = FORM_LAYOUT_GRID_GAPS[resolvedGap];
  const sectionClass = [
    resolvedTheme.root,
    (outline ?? framed) && resolvedTheme.outline,
    (rounded ?? framed) && resolvedTheme.rounded,
    resolvedTheme.padding(padding ?? (framed ? "default" : "blank")),
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const layoutClass = [
    resolvedTheme.layout,
    match
      ? resolvedTheme.match
      : centered
        ? resolvedTheme.centered
        : "",
    resolvedFlexMode
      ? resolvedTheme.flex === sectionTheme.flex
        ? `${resolvedTheme.flex} ${sectionFlexReact}`
        : resolvedTheme.flex
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <section
      data-testid="section"
      id={uid}
      className={sectionClass}
    >
      <DecafLayout
        className={layoutClass}
        node={node}
        operation="read"
        match={match}
        gap={layoutGridGap}
        flexMode={resolvedFlexMode}
        rows={rows}
        cols={cols}
        borders={borders}
        breakpoint={breakpoint}
        includeHidden={includeHidden}
        isModalChild={isModalChild}
      >
        {!node ? children : undefined}
      </DecafLayout>
    </section>
  );
}
