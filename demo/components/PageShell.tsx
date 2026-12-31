/**
 * @module demo/components/PageShell
 * @description Shared routed-page frame of the demo application.
 * @summary Mirrors the for-angular default page template: an `IonContent fullscreen` scroll
 * surface wrapping the `dcf-page min-h-full w-full` root, a centered `DecafContainer`
 * (1200px max-width, responsive vertical padding) and the `DecafCard` surface that carries
 * every routed page's content.
 */
import React from "react";
import { IonContent, IonPage } from "@ionic/react";
import { DecafCard, DecafContainer } from "../../src/lib";
import type { CardSize } from "../../src/lib/components/card/theme";
import type { ContainerSizes } from "../../src/lib/components/container/theme";

/**
 * @description Props accepted by {@link PageShell}.
 * @summary The routed page element is projected as the card body content.
 * @interface PageShellProps
 * @memberOf module:demo/components/PageShell
 */
export interface PageShellProps {
  /** @description Card surface size preset; `blank` matches reference route pages with `page.card: "blank"`. */
  card?: CardSize;
  /** @description Routed page element rendered inside the card surface. */
  children?: React.ReactNode;
}

/**
 * @description Shared routed-page frame.
 * @summary Renders the Ionic scroll surface, the page root div, the width container and the
 * card surface so every demo route shares the reference page padding and max-width.
 * @param {PageShellProps} props - Projected routed page element.
 * @return {React.ReactElement} The framed routed page.
 * @function PageShell
 * @memberOf module:demo/components/PageShell
 * @example
 * ```tsx
 * <PageShell>
 *   <CrudPage />
 * </PageShell>
 * ```
 */
export function PageShell({
  card = "default",
  children,
}: PageShellProps): React.ReactElement {
  return (
    <IonPage>
      <IonContent fullscreen>
        <div data-testid="decaf-page" className="dcf-page min-h-full w-full">
          <DecafContainer
            size={"default" as ContainerSizes}
            verticalPadding="small"
          >
            <DecafCard size={card}>{children}</DecafCard>
          </DecafContainer>
        </div>
      </IonContent>
    </IonPage>
  );
}
