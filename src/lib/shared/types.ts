/**
 * @module lib/shared/types
 * @description Shared component vocabulary for the React UI primitives.
 * @summary Holds the semantic palette, fill, shape and size unions plus the form target and
 * loading event payload shared by the `Decaf*` components, their `theme.ts` modules and their props.
 * Mirrors the for-angular `shared/types` component unions so both libraries accept the same values.
 */
import { ElementSizes } from "@decaf-ts/ui-decorators";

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
