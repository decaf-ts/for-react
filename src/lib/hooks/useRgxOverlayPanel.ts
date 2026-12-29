/**
 * @module hooks/useRgxOverlayPanel
 * @description React hook lifting a trigger-anchored panel into the browser top layer.
 * @summary Wraps {@link openOverlayPanel} behind a ref callback: while `open` is true, the panel
 * returned by the callback is promoted with `showPopover()` and positioned against the resolved
 * anchor; the cleanup runs when `open` becomes false, when the anchor or panel changes or when
 * the component unmounts. On the server without `window` the hook does nothing.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  IOverlayPanelOptions,
  OverlayPanelAlign,
  OverlayPlacement,
} from "../directives/overlay-panel/overlay-panel.helpers.js";
import { openOverlayPanel } from "../directives/overlay-panel/overlay-panel.helpers.js";

export type { OverlayAlign, OverlayPanelAlign, OverlayPlacement } from "../directives/overlay-panel/overlay-panel.helpers.js";

/**
 * @description Options accepted by {@link useRgxOverlayPanel}.
 * @summary Carries the open state, the anchor (an element or a React ref object) and the
 * optional alignment, placement, sizing and placement callback.
 * @interface IUseRgxOverlayPanelOptions
 * @memberOf module:for-react
 */
export interface IUseRgxOverlayPanelOptions {
  /** @description Whether the panel is open. */
  open: boolean;
  /** @description Element the panel is positioned against, or a ref object holding it. */
  anchor: HTMLElement | { current: HTMLElement | null } | null;
  /** @description Horizontal alignment; default `start`. */
  align?: OverlayPanelAlign;
  /** @description Preferred side; default `bottom`. */
  placement?: OverlayPlacement;
  /** @description Makes the panel at least as wide as the anchor; default `true`. */
  matchWidth?: boolean;
  /** @description Distance in px between anchor and panel; default `4`. */
  gap?: number;
  /** @description Sets `color: inherit` on the panel; default `true`. */
  inheritColor?: boolean;
  /** @description Limits the height with `max-height` and `overflow-y: auto`; default `true`. */
  constrain?: boolean;
  /** @description Called after every placement with the side used, final left and anchor rect. */
  onPlace?: IOverlayPanelOptions["onPlace"];
}

function resolveAnchor(
  anchor: HTMLElement | { current: HTMLElement | null } | null
): HTMLElement | null {
  if (!anchor) return null;
  if (typeof anchor === "object" && "current" in anchor) {
    return (anchor as { current: HTMLElement | null }).current;
  }
  return anchor as HTMLElement;
}

/**
 * @description Opens a top-layer panel against an anchor while `open` is true.
 * @summary Returns a ref callback for the panel element. When `open` is true with a resolved
 * anchor and an attached panel the hook calls {@link openOverlayPanel}; the returned cleanup
 * runs when `open` becomes false, when the anchor or panel changes or on unmount.
 * @param {IUseRgxOverlayPanelOptions} options - Open state, anchor, placement and callbacks.
 * @return {(panel: HTMLElement | null) => void} Ref callback for the panel element.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * const panelRef = useRgxOverlayPanel({ open, anchor: triggerRef, align: "auto", placement: "auto", matchWidth: false });
 * return <div ref={panelRef}>Panel</div>;
 * ```
 */
export function useRgxOverlayPanel(
  options: IUseRgxOverlayPanelOptions
): (panel: HTMLElement | null) => void {
  const {
    open,
    anchor,
    align = "start",
    placement = "bottom",
    matchWidth = true,
    gap = 4,
    inheritColor,
    constrain,
    onPlace,
  } = options;
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const onPlaceRef = useRef(onPlace);
  onPlaceRef.current = onPlace;

  const panelRef = useCallback((element: HTMLElement | null): void => {
    setPanel(element);
  }, []);

  useEffect(() => {
    if (!open || !panel) return;
    if (typeof window === "undefined") return;
    const anchorElement = resolveAnchor(anchor);
    if (!anchorElement) return;
    return openOverlayPanel(panel, anchorElement, {
      align,
      placement,
      matchWidth,
      gap,
      inheritColor,
      constrain,
      onPlace: (side, left, anchorRect) =>
        onPlaceRef.current?.(side, left, anchorRect),
    });
  }, [open, panel, anchor, align, placement, matchWidth, gap, inheritColor, constrain]);

  return panelRef;
}
