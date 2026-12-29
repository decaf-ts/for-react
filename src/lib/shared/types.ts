/**
 * @module lib/shared/types
 * @description Shared component vocabulary for the React UI primitives.
 * @summary Holds the semantic palette, fill, shape and size unions plus the form target and
 * loading event payload shared by the `Decaf*` components, their `theme.ts` modules and their props.
 * Mirrors the for-angular `shared/types` component unions so both libraries accept the same values.
 */
import { ElementSizes, LayoutGridGaps } from "@decaf-ts/ui-decorators";

/**
 * @description Semantic palette names accepted by library UI components.
 * @summary Restricts component colors to the shared design-token palette, including the
 * library-specific `info` and `error` aliases.
 * @typeDef ElementColor
 * @memberOf module:lib/shared/types
 */
export type ElementColor =
  | "transparent"
  | "default"
  | "primary"
  | "secondary"
  | "tertiary"
  | "success"
  | "warning"
  | "info"
  | "danger"
  | "light"
  | "medium"
  | "dark"
  | "error";

/**
 * @description Visual fill treatments supported by library controls.
 * @summary Selects a transparent, tinted (light), outlined or solid presentation for components
 * such as buttons, badges and icons.
 * @typeDef ElementFill
 * @memberOf module:lib/shared/types
 */
export type ElementFill = "clear" | "light" | "outline" | "solid";

/**
 * @description Corner-shape presets supported by library controls.
 * @summary Selects the Tailwind shape class used to render rounded, circular or unmodified corners.
 * @typeDef ElementShape
 * @memberOf module:lib/shared/types
 */
export type ElementShape = "round" | "circled" | "rounded-full" | "rounded-lg" | "";

/**
 * @description Element size options for UI components.
 * @summary Derived from {@link ElementSizes}: `xsmall | small | medium | default | large | xlarge |
 * 2xlarge | auto | expand | block`.
 * @typeDef ElementSize
 * @memberOf module:lib/shared/types
 */
export type ElementSize = (typeof ElementSizes)[keyof typeof ElementSizes];

/**
 * @description Target options for HTML forms and anchors.
 * @summary Defines the possible target values for HTML forms, including standard targets
 * like `_blank`, `_self`, `_parent`, and `_top`, as well as custom string values.
 * @typeDef HTMLFormTarget
 * @memberOf module:lib/shared/types
 */
export type HTMLFormTarget =
  | "_blank"
  | "_self"
  | "_parent"
  | "_top"
  | string;

/**
 * @description Detail emitted by the loading overlay lifecycle events.
 * @summary Carries optional dismissal data and the role that caused it (`backdrop`, `timeout`,
 * or a caller-provided role), mirroring the Ionic loading dismiss payload.
 * @template T - Type of the optional event data.
 * @interface ILoadingEventDetail
 * @memberOf module:lib/shared/types
 */
export interface ILoadingEventDetail<T = unknown> {
  /** @description Optional data associated with the event. */
  data?: T;
  /** @description Role that caused the dismissal (e.g. `backdrop`, `timeout`). */
  role?: string;
}

/**
 * @description Elevation steps accepted by card surfaces.
 * @summary Selects one of the shadow scale entries of the card theme; `none` is flat and
 * `large` is the most pronounced.
 * @typeDef ElementBoxShadow
 * @memberOf module:lib/shared/types
 */
export type ElementBoxShadow = "none" | "small" | "default" | "medium" | "large";

/**
 * @description Positioning values accepted by flex containers.
 * @summary Extends the basic alignment tokens with the flex-specific alignment, stretch and
 * distribution values.
 * @typeDef FlexPosition
 * @memberOf module:lib/shared/types
 */
export type FlexPosition =
  | "left"
  | "center"
  | "right"
  | "top"
  | "bottom"
  | "stretch"
  | "middle"
  | "around"
  | "between";

/**
 * @description Content arrangements supported by toast layouts.
 * @summary Selects the compact single-line row or the multi-row stacked arrangement.
 * @typeDef ToastLayout
 * @memberOf module:lib/shared/types
 */
export type ToastLayout = "baseline" | "stacked";

/**
 * @description Color accepted by the toast surface.
 * @summary Prefers the shared semantic palette, keeping editor autocomplete for it, while
 * still accepting arbitrary strings.
 * @typeDef ToastColor
 * @memberOf module:lib/shared/types
 */
export type ToastColor = ElementColor | string;

/**
 * @description Action button rendered inside a toast or alert.
 * @summary Models the overlay button with first-class `color`, `fill` and `className` properties
 * consumed by the toast and alert components.
 * @interface IToastButton
 * @memberOf module:lib/shared/types
 */
export interface IToastButton {
  /** @description Visible button label. */
  text?: string;
  /** @description Optional icon name rendered before the label. */
  icon?: string;
  /** @description Click handler; returning `false` keeps the toast open. */
  handler?: () => boolean | void | Promise<boolean | void>;
  /** @description Side of the toast where the button is rendered. */
  side?: "start" | "end";
  /** @description Semantic role; `cancel` renders with neutral styling. */
  role?: string;
  /** @description Extra HTML attributes applied to the button element. */
  htmlAttributes?: Record<string, unknown>;
  /** @description Semantic color override for the action button. */
  color?: ElementColor;
  /** @description Visual fill treatment for the action button. */
  fill?: ElementFill;
  /** @description Custom classes applied to the action button. */
  className?: string | string[];
}

/**
 * @description Payload emitted by toast and alert lifecycle events.
 * @summary Carries optional event data and the role that caused the event.
 * @template T - Type of the optional event data.
 * @interface IToastEventDetail
 * @memberOf module:lib/shared/types
 */
export interface IToastEventDetail<T = unknown> {
  /** @description Optional data associated with the event. */
  data?: T;
  /** @description Role that caused the event (e.g. `cancel`, `timeout`). */
  role?: string;
}

/**
 * @description Semantic palette names accepted by the tooltip surface.
 * @summary Restricts the tooltip color input to the subset of {@link ElementColor} the tooltip
 * theme defines; the light palette mirrors the original neutral fills and badge `light` tints
 * while the dark palette uses the page-derived surface; an unsupported color is a compile
 * error instead of an `undefined` class string.
 * @typeDef TooltipColor
 * @memberOf module:lib/shared/types
 */
export type TooltipColor = Extract<
  ElementColor,
  "primary" | "success" | "error" | "warning" | "info" | "light" | "dark"
>;

/**
 * @description Represents the possible grid gap values for a layout.
 * @summary Derived from the `LayoutGridGaps` constant: `small | medium | large | collapse | ""`.
 * @typedef {string} LayoutGridGap
 * @memberOf module:lib/shared/types
 */
export type LayoutGridGap = (typeof LayoutGridGaps)[keyof typeof LayoutGridGaps];
