/**
 * @module lib/components/renderer
 * @description Unified dynamic renderer component.
 * @summary Exposes {@link DecafRenderer}, the single public React renderer for the Decaf
 * rendering engine. Accepts a decorated Decaf model, a direct component tag or a prepared
 * definition, delegates selection, refresh, session ownership and event routing to
 * {@link useRgxRenderable} and renders the root through {@link RgxNodeView} inside a host
 * element carrying the generated id, theme base and caller classes.
 */
import React from "react";
import type { ComponentType, ReactNode } from "react";
import type { CrudOperations, PrimaryKeyType } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type { RgxFormControl, RgxFormParent } from "../../engine/form-controls.js";
import type { IRgxRenderSession } from "../../engine/interfaces.js";
import type { KeyValue, ReactFieldDefinition } from "../../engine/types.js";
import { RgxNodeView } from "../../engine/RgxNodeView.js";
import type { RgxTransactionHandler } from "../../handlers/RgxTransactionHandler.js";
import { useRgxRenderable } from "../../hooks/useRgxRenderable.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { IRendererTheme } from "./theme.js";
import { rendererTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafRenderer}.
 * @summary Keeps the for-angular renderer input names and adds `content` for projected
 * consumer markup and `onListen` for bubbled events (the `listenEvent` output mapped by the
 * output naming rule).
 * @interface DecafRendererProps
 * @memberOf module:for-react
 */
export interface DecafRendererProps {
  /** @description Decorated model instance or registered model name. */
  model?: Model | string;
  /** @description Registered model name used for resolution and the refresh key. */
  modelName?: string;
  /** @description Direct component source tag or component type, and explicit override for a model. */
  tag?: string | ComponentType;
  /** @description Prepared definition rendered through the shared session pipeline. */
  definition?: ReactFieldDefinition;
  /** @description Structural child definitions for a direct component source. */
  children?: ReactFieldDefinition[];
  /** @description CRUD operation; an explicit value wins over `globals.operation`. */
  operation?: CrudOperations | "";
  /** @description Primary key of the record loaded for READ/UPDATE/DELETE. */
  modelId?: PrimaryKeyType;
  /** @description Node handlers merged over the model decorated handlers. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Caller props merged last into the rendered context. */
  props?: KeyValue;
  /** @description Tree context globals merged before the caller props. */
  globals?: Record<string, unknown>;
  /** @description Optional parent form shared with the rendered component. */
  parentForm?: RgxFormParent | RgxFormControl;
  /** @description Parent render session shared by nested definition renderers. */
  session?: IRgxRenderSession;
  /** @description Whether submit outcomes surface feedback; default `true`. */
  notification?: boolean;
  /** @description Optional per-renderer submit pipeline override. */
  transactionHandler?: RgxTransactionHandler<Model>;
  /** @description Whether the renderer runs as a modal child. */
  isModalChild?: boolean;
  /** @description Consumer theme override merged over {@link rendererTheme}. */
  theme?: ThemeOverride<IRendererTheme>;
  /** @description Additional classes appended to the renderer host element. */
  className?: string;
  /** @description Optional locale identifier forwarded to the tree context. */
  locale?: string;
  /** @description Generated unique id applied to the renderer host element. */
  uid?: string;
  /** @description Consumer content projected inside the rendered component after its children. */
  content?: ReactNode;
  /** @description Receives every unmatched event bubbled through the render session. */
  onListen?: (event: unknown) => void;
}

/**
 * @description Unified public renderer for Decaf React UIs.
 * @summary Resolves the model, tag or definition source through {@link useRgxRenderable},
 * merges the theme one level over {@link rendererTheme}, renders the root node through
 * {@link RgxNodeView} inside a host element carrying `id={uid}` and the resolved theme base
 * plus `className`, and renders nothing when no source produces a root.
 * @param {DecafRendererProps} rendererProps - Renderer inputs, theme and output callbacks.
 * @returns {React.ReactElement | null} The host element around the rendered tree, or `null`.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafRenderer model={product} operation="read" onListen={(event) => console.log(event)} />
 * <DecafRenderer
 *   tag="ngx-decaf-card"
 *   props={{ title: "Rendered by tag" }}
 *   content={<p>Projected content</p>}
 * />
 * ```
 */
export function DecafRenderer(
  rendererProps: DecafRendererProps
): React.ReactElement | null {
  const {
    theme,
    className = "",
    uid,
    content,
    locale,
    ...inputs
  } = rendererProps;
  const resolvedTheme = mergeTheme<IRendererTheme>(rendererTheme, theme);
  const globals =
    locale === undefined
      ? inputs.globals
      : { ...(inputs.globals ?? {}), locale };
  const renderable = useRgxRenderable({ ...inputs, globals });
  if (!renderable.root) return null;
  const classes = `${resolvedTheme.base} ${className}`.trim();
  return (
    <div id={uid} className={classes}>
      <RgxNodeView node={renderable.root}>{content}</RgxNodeView>
    </div>
  );
}
