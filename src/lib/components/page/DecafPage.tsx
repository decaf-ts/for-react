/**
 * @module lib/components/page
 * @description Default routed page component.
 * @summary Exposes {@link DecafPage}, the lazy default page for routes produced by
 * `toReactRoutes`. Reads its configuration from the route data props, composes
 * {@link useRgxPage} with {@link DecafRenderer} and renders one `IonContent` wrapping the
 * themed page root div, {@link DecafContainer}, {@link DecafCard}, the optional
 * {@link DecafCardTitle} and the single root renderer.
 */
import React from "react";
import { IonContent, IonPage } from "@ionic/react";
import type { CrudOperations, PrimaryKeyType } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { ElementSizes } from "../../engine/constants.js";
import type { KeyValue } from "../../engine/types.js";
import { useRgxPage, type IDcfPageView } from "../../hooks/useRgxPage.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafCardTitle } from "../card/DecafCardTitle.js";
import type { CardSize } from "../card/theme.js";
import { DecafContainer } from "../container/DecafContainer.js";
import type { ContainerSizes } from "../container/theme.js";
import { DecafRenderer } from "../renderer/DecafRenderer.js";
import type { IPageTheme } from "./theme.js";
import { pageTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafPage}.
 * @summary Keeps the for-angular page input names and defaults; route data binds the same
 * names. The Angular `size` model write becomes the `onSizeChange` callback prop and the
 * Angular `listenEvent` output becomes `onListen`. The Angular `providers` input is omitted
 * because React components need no injector.
 * @interface DecafPageProps
 * @memberOf module:for-react
 */
export interface DecafPageProps {
  /** @description Consumer theme override merged one level deep over {@link pageTheme}. */
  theme?: ThemeOverride<IPageTheme>;
  /** @description Additional classes appended to the wrapping container in both modes. */
  className?: string;
  /** @description Optional generated unique id applied to the page root div. */
  uid?: string;
  /** @description Locale root used to resolve the page title; default `""`. */
  locale?: string;
  /** @description Base route path used by the list create button and the page navigation helpers; default `""`. */
  route?: string;
  /** @description Registered route model name. */
  modelName?: string;
  /** @description Bound model instance or registered model name. */
  model?: Model | string;
  /** @description Record id targeted by the active operation. */
  modelId?: PrimaryKeyType;
  /** @description Declared CRUD operation; the `:operation` route param is used when omitted. */
  operation?: CrudOperations | "" | string;
  /** @description Merged list and CRUD view configuration from the route data. */
  views?: IDcfPageView;
  /** @description Extra renderer props passed unchanged to {@link DecafRenderer}. */
  props?: KeyValue;
  /** @description Event handlers forwarded to {@link DecafRenderer}. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Explicit page title override; empty renders no card title. */
  title?: string;
  /** @description Whether the title is translated through the active language; default `true`. */
  translatable?: boolean;
  /** @description Whether the page fills the viewport height; default `false` (`undefined` also resolves to `false`). */
  fullscreen?: boolean;
  /** @description Width size mode of the wrapping container; default `expand`. */
  size?: ContainerSizes;
  /** @description Receives `size` model writes; accepted for the component contract. */
  onSizeChange?: (size: ContainerSizes) => void;
  /** @description Card size preset of the wrapping card; default `default`. */
  card?: CardSize;
  /** @description CRUD operations the route blocks from the list and CRUD globals. */
  blockOperations?: CrudOperations[];
  /** @description Operations the page supports; default the CRUD role list. */
  allowedOperations?: CrudOperations[];
  /** @description Receives events bubbled through the renderer. */
  onListen?: (event: unknown) => void;
}

/**
 * @description Default page component for model-driven Decaf routes.
 * @summary Renders one `IonContent` (`fullscreen`) wrapping a `<div data-testid="decaf-page">`
 * carrying {@link pageTheme} `root` (never a `<main>` landmark, since Ionic assigns `role="main"`
 * to `ion-content`), one {@link DecafContainer}, one {@link DecafCard}, the optional
 * {@link DecafCardTitle} (only outside fullscreen when `title` is set) and one
 * {@link DecafRenderer} receiving the active view `tag`/`model`/`globals`, the page `props`,
 * `handlers` and `onListen`. The active operation, record id, views, title translation, record
 * loading and navigation come from {@link useRgxPage}.
 * @param {DecafPageProps} props - Route-bound page inputs, theme and event props.
 * @returns {React.ReactElement} The rendered page.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafPage
 *   modelName="Category"
 *   route="/categories"
 *   locale="category"
 *   title="category.title"
 *   views={{ list: { tag: "ngx-decaf-list" } }}
 * />
 * ```
 */
export function DecafPage({
  theme,
  className = "",
  uid,
  locale = "",
  route = "",
  modelName,
  model,
  modelId,
  operation,
  views,
  props = {},
  handlers,
  title = "",
  translatable = true,
  fullscreen = false,
  size = ElementSizes.expand as ContainerSizes,
  onSizeChange,
  card = ElementSizes.default as CardSize,
  blockOperations,
  allowedOperations,
  onListen,
}: DecafPageProps): React.ReactElement {
  void onSizeChange;
  const resolvedTheme = mergeTheme<IPageTheme>(pageTheme, theme);
  const page = useRgxPage({
    title,
    translatable,
    locale,
    route,
    modelName,
    model,
    modelId,
    operation,
    views,
    blockOperations,
    allowedOperations,
    handlers,
    onListen,
  });
  const isFullscreen = fullscreen ?? false;
  const containerSize = size ?? (ElementSizes.expand as ContainerSizes);
  const cardSize = card ?? (ElementSizes.default as CardSize);
  const rendererOperation = (page.currentOperation ||
    page.resolvedOperation) as CrudOperations | "";
  return (
    <IonPage>
      <IonContent fullscreen>
        <div data-testid="decaf-page" id={uid} className={resolvedTheme.root}>
          <DecafContainer
            size={containerSize}
            fullscreen={isFullscreen}
            className={className}
          >
            <DecafCard size={cardSize}>
              {!isFullscreen && title ? (
                <DecafCardTitle
                  className="mb-6"
                  content={page.finalTitle}
                  translatable={translatable}
                />
              ) : null}
              <DecafRenderer
                tag={page.view.tag}
                model={page.view.model as Model | string | undefined}
                operation={rendererOperation}
                modelId={page.modelId as PrimaryKeyType}
                globals={page.view.globals ?? {}}
                props={props}
                handlers={handlers}
                onListen={onListen}
              />
            </DecafCard>
          </DecafContainer>
        </div>
      </IonContent>
    </IonPage>
  );
}
