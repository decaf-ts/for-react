/**
 * @module lib/components/dialog
 * @description Shared top-layer dialog frame.
 * @summary Exposes {@link DecafDialog}, a standalone `ngx-decaf-dialog` frame with a top-layer
 * overlay, focus handling, Escape and Tab order between stacked dialogs, header, body and footer
 * regions, width presets, fullscreen and resize. The caller owns the content and the `open` state.
 */
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { useTranslate } from "../../services/RgxContext.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IDialogLayer } from "./dialog-layer-stack.js";
import {
  isTopDialogLayer,
  pushDialogLayer,
  removeDialogLayer,
} from "./dialog-layer-stack.js";
import type { IDialogSize } from "./dialog-resize.js";
import { resizeDialog, resizeKeyDelta } from "./dialog-resize.js";
import type { DialogAnimation, DialogSize, IDialogTheme } from "./theme.js";
import {
  DIALOG_ANIMATIONS,
  DIALOG_DEFAULT_ANIMATION,
  dialogTheme,
} from "./theme.js";

/** Dialog size on screen and the space available for it, in CSS pixels. */
interface IDialogBounds {
  readonly size: IDialogSize;
  readonly max: IDialogSize;
}

/** A resize drag in progress: its pointer, where it started and the sizes measured then. */
interface IResizeDrag {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly start: IDialogSize;
  readonly max: IDialogSize;
}

/** Region that becomes a Tab stop of its own when it scrolls and holds no control. */
const SCROLL_REGION = "[data-dialog-scroll]";
/** Controls the Tab key can reach inside the dialog. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]';

/** @description Enter animation classes of the slide-bottom dialog scrim. */
const OVERLAY_ENTER = "dcf-animation-slide-bottom-small dcf-animation-fast";
/** @description Leave animation classes of the slide-bottom dialog scrim. */
const OVERLAY_LEAVE =
  "dcf-animation-slide-bottom-small dcf-animation-slow dcf-animation-reverse";

/**
 * @description Public props accepted by {@link DecafDialog}.
 * @summary Keeps the for-angular dialog input names, defaults and unions. Angular content
 * projection slots become the `titleIcon`, `actions` and `footer` props, `closeEvent` becomes
 * `onClose`, and the two-way `open` model becomes `open` + `onOpenChange`.
 * @memberOf module:for-react
 */
export interface DecafDialogProps {
  /** @description Consumer theme override merged one level deep over {@link dialogTheme}. */
  theme?: ThemeOverride<IDialogTheme>;
  /** @description Extra classes for the dialog element. */
  className?: string;
  /** @description Unique component instance id. */
  uid?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Whether the dialog is open; default `false`. */
  open?: boolean;
  /** @description Called with the new value when the user closes the dialog. */
  onOpenChange?: (open: boolean) => void;
  /** @description Dialog title, already translated; also the accessible name of the dialog. */
  title?: string;
  /** @description Text under the title, already translated; empty renders nothing. */
  description?: string;
  /** @description Extra classes for the title heading. */
  titleClassName?: string;
  /** @description Extra classes for the body region. */
  contentClassName?: string;
  /** @description Whether the default content is rendered alone, with no chrome around it. */
  headless?: boolean;
  /** @description Width preset of the dialog; default `default`. */
  size?: DialogSize;
  /** @description Padding of the body: `blank` lets content reach the edges; default `default`. */
  bodySize?: "default" | "blank";
  /** @description Height limit: `inherit` follows the size preset, `auto` grows to the screen. */
  maxHeight?: "inherit" | "auto";
  /** @description Whether the header offers the fullscreen toggle. */
  fullscreenToggle?: boolean;
  /** @description Whether the user can resize the dialog; default `false`. */
  resizable?: boolean;
  /** @description Whether the page behind the mask is blurred; default `true`. */
  backdropBlur?: boolean;
  /** @description Surface animation preset; default `slide-bottom`. */
  animation?: DialogAnimation;
  /** @description Shortcut scope written to `data-shortcut-modal`. */
  shortcutModal?: string;
  /** @description Label of the close button, used instead of `component.dialog.close`. */
  closeLabel?: string;
  /** @description Whether Escape closes the dialog; default `true`. */
  closeOnEscape?: boolean;
  /** @description Whether the user may exit the dialog; default `false`. */
  closeDisabled?: boolean;
  /** @description Label of the fullscreen toggle while windowed. */
  expandLabel?: string;
  /** @description Label of the fullscreen toggle while fullscreen. */
  collapseLabel?: string;
  /** @description Called once when the user closes the dialog (close button, Escape, mask click). */
  onClose?: () => void;
  /** @description Optional icon projected before the title. */
  titleIcon?: ReactNode;
  /** @description Optional actions projected in the header controls row. */
  actions?: ReactNode;
  /** @description Optional footer content rendered in the footer row. */
  footer?: ReactNode;
  /** @description Dialog body content (default slot). */
  children?: ReactNode;
  /** @description Optional generated locale identifier. */
  locale?: string;
}

/**
 * @description Merges class lists without duplicates.
 * @param {...string[]} lists - Class lists to merge.
 * @return {string} The merged class list.
 * @function mergeClasses
 * @memberOf module:for-react
 */
function mergeClasses(...lists: string[]): string {
  const tokens = lists.flatMap((list) => list.split(" ").filter(Boolean));
  return [...new Set(tokens)].join(" ");
}

/**
 * @description Resolves the animation preset, falling back to the default.
 * @param {DialogAnimation} animation - Requested preset.
 * @return {DialogAnimation} A valid preset.
 * @function resolveAnimation
 * @memberOf module:for-react
 */
function resolveAnimation(animation: DialogAnimation): DialogAnimation {
  return (DIALOG_ANIMATIONS as readonly string[]).includes(animation)
    ? animation
    : DIALOG_DEFAULT_ANIMATION;
}

/**
 * @description Enter and leave class lists of the dialog overlay and surface.
 * @param {DialogAnimation} animation - Surface preset.
 * @return {{ enter: string; leave: string }} Class lists for the overlay.
 * @function animationClassPair
 * @memberOf module:for-react
 */
function animationClassPair(animation: DialogAnimation): {
  enter: string;
  leave: string;
} {
  const child = resolveAnimation(animation);
  const childKey = child.startsWith("slide-") ? `${child}-small` : child;
  const childEnter = `dcf-animation-child-${childKey} dcf-animation-fast`;
  const childLeave = `dcf-animation-child-${childKey} dcf-animation-slow dcf-animation-reverse`;
  return {
    enter: mergeClasses(OVERLAY_ENTER, childEnter),
    leave: mergeClasses(OVERLAY_LEAVE, childLeave),
  };
}

/**
 * @description Shared dialog frame registered as `ngx-decaf-dialog`.
 * @summary Renders a `popover="manual"` overlay in the top layer while `open` is true, with the
 * header (title, description, actions, fullscreen toggle, close button), optional body and footer
 * regions and the resize handle. Escape and Tab are handled on the document for the topmost
 * dialog only; focus returns to the opener on close.
 * @param {DecafDialogProps} props - Dialog content, slots, sizing and behaviour props.
 * @returns {React.ReactElement | null} The rendered dialog or `null` when closed.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafDialog open={open} onOpenChange={setOpen} title="My dialog" size="large">
 *   <p>Body content</p>
 *   <div>Footer content</div>
 * </DecafDialog>
 * ```
 */
export function DecafDialog({
  theme,
  className = "",
  uid,
  enableDarkMode = true,
  open = false,
  onOpenChange,
  title = "",
  description,
  titleClassName = "",
  contentClassName = "",
  headless = false,
  size = "default",
  bodySize = "default",
  maxHeight = "inherit",
  fullscreenToggle = false,
  resizable = false,
  backdropBlur = true,
  animation = DIALOG_DEFAULT_ANIMATION,
  shortcutModal,
  closeLabel,
  closeOnEscape = true,
  closeDisabled = false,
  expandLabel,
  collapseLabel,
  onClose,
  titleIcon,
  actions,
  footer,
  children,
}: DecafDialogProps): React.ReactElement | null {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IDialogTheme>(dialogTheme, theme);
  const generatedUid = useRef(
    `dcf-dialog-${Math.random().toString(36).slice(2)}`
  ).current;
  const resolvedUid = uid ?? generatedUid;
  const descriptionId = `${resolvedUid}-description`;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const layerRef = useRef<IDialogLayer>({ returnFocus: null });
  const pressedInsideRef = useRef(false);
  const foreignModalsRef = useRef<Set<EventTarget>>(new Set());
  const dragRef = useRef<IResizeDrag | null>(null);
  const openRef = useRef(open);
  const closeOnEscapeRef = useRef(closeOnEscape);
  const closeDisabledRef = useRef(closeDisabled);
  const onCloseRef = useRef(onClose);
  const onOpenChangeRef = useRef(onOpenChange);
  openRef.current = open;
  closeOnEscapeRef.current = closeOnEscape;
  closeDisabledRef.current = closeDisabled;
  onCloseRef.current = onClose;
  onOpenChangeRef.current = onOpenChange;

  const [fullscreen, setFullscreen] = useState(false);
  const [draggedSize, setDraggedSize] = useState<IDialogSize | null>(null);
  const [resizing, setResizing] = useState(false);
  const [bounds, setBounds] = useState<IDialogBounds>({
    size: resolvedTheme.minSize,
    max: resolvedTheme.minSize,
  });
  const boundsRef = useRef<IDialogBounds>(bounds);
  const [leaving, setLeaving] = useState(false);
  const wasOpenRef = useRef(false);

  const canResize =
    resizable && !headless && !fullscreen && size !== "full";
  const activeSize = canResize ? draggedSize : null;
  const currentSize: IDialogSize = {
    width: Math.min(activeSize?.width ?? bounds.size.width, bounds.max.width),
    height: Math.min(
      activeSize?.height ?? bounds.size.height,
      bounds.max.height
    ),
  };
  const announcedSize: IDialogSize = {
    width: Math.round(currentSize.width),
    height: Math.round(currentSize.height),
  };
  const minWidth = Math.min(
    resolvedTheme.minSize.width,
    bounds.max.width
  );
  const sizeClass = fullscreen
    ? resolvedTheme.fullscreen
    : activeSize
      ? resolvedTheme.resized
      : resolvedTheme.size[size];
  const heightClass =
    maxHeight === "auto" || fullscreen || activeSize
      ? resolvedTheme.uncapped
      : resolvedTheme.heightCap[size];
  const resolvedAnimation = resolveAnimation(animation);
  const animationClasses = animationClassPair(resolvedAnimation);
  const fullscreenLabel = fullscreen ? collapseLabel : expandLabel;
  const fullscreenKey = fullscreen
    ? "component.dialog.collapse"
    : "component.dialog.expand";
  const hasBody = children !== undefined && children !== null && children !== false;
  const hasFooter = footer !== undefined && footer !== null && footer !== false;

  const handleClose = useCallback((): void => {
    if (!openRef.current || closeDisabledRef.current) return;
    onOpenChangeRef.current?.(false);
    onCloseRef.current?.();
  }, []);

  const endDrag = useCallback((): void => {
    dragRef.current = null;
    setResizing(false);
  }, []);

  const measure = useCallback((): IDialogBounds => {
    const dialog = dialogRef.current;
    const overlay = overlayRef.current;
    if (dialog && overlay) {
      const { width, height } = dialog.getBoundingClientRect();
      const hasLayout =
        width > 0 &&
        height > 0 &&
        overlay.clientWidth > 0 &&
        overlay.clientHeight > 0;
      if (!hasLayout) return boundsRef.current;
      const style = getComputedStyle(overlay);
      const space = (outer: number, ...paddings: string[]): number =>
        paddings.reduce((left, value) => left - (parseFloat(value) || 0), outer);
      const next: IDialogBounds = {
        size: { width, height },
        max: {
          width: space(
            overlay.clientWidth,
            style.paddingLeft,
            style.paddingRight
          ),
          height: space(
            overlay.clientHeight,
            style.paddingTop,
            style.paddingBottom
          ),
        },
      };
      boundsRef.current = next;
      setBounds(next);
      return next;
    }
    return boundsRef.current;
  }, []);

  const focusInitial = useCallback((): void => {
    const dialog = dialogRef.current;
    const marked = dialog?.querySelector<HTMLElement>(
      "[data-dialog-autofocus]"
    );
    for (const target of [
      marked,
      marked?.querySelector<HTMLElement>(FOCUSABLE),
      dialog,
    ]) {
      target?.focus();
      if (target && document.activeElement === target) return;
    }
  }, []);

  const handleKeydown = useCallback(
    (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.isComposing) return;
      if (!isTopDialogLayer(layerRef.current) || foreignModalsRef.current.size)
        return;
      if (event.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(`${FOCUSABLE}, ${SCROLL_REGION}`)
        ).filter((element) =>
          element.getClientRects().length > 0
            ? element.matches(SCROLL_REGION)
              ? element.scrollHeight > element.clientHeight &&
                !element.querySelector(FOCUSABLE)
              : element.tabIndex >= 0
            : false
        );
        const active = document.activeElement;
        const outside = active === dialog || !dialog.contains(active);
        const first = focusable[0] ?? dialog;
        const last = focusable[focusable.length - 1] ?? dialog;
        if (event.shiftKey && (outside || active === first)) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (active === last || !dialog.contains(active) || !focusable.length)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
      if (event.key === "Escape") {
        if (!closeOnEscapeRef.current || closeDisabledRef.current) return;
        event.preventDefault();
        handleClose();
      }
    },
    [handleClose]
  );

  const handleForeignPresent = useCallback((event: Event): void => {
    if (!isTopDialogLayer(layerRef.current)) return;
    const element = event.target as HTMLElement;
    foreignModalsRef.current.add(element);
    element.setAttribute("popover", "manual");
    Object.assign(element.style, {
      width: "100%",
      height: "100%",
      maxWidth: "none",
      maxHeight: "none",
      margin: "0",
      border: "0",
      padding: "0",
      background: "transparent",
    });
    (
      element as HTMLElement & { showPopover?: () => void }
    ).showPopover?.();
  }, []);

  const handleForeignDismiss = useCallback((event: Event): void => {
    if (event.target) foreignModalsRef.current.delete(event.target);
  }, []);

  const cleanupClosed = useCallback((): void => {
    document.removeEventListener("keydown", handleKeydown);
    document.removeEventListener("ionModalWillPresent", handleForeignPresent);
    document.removeEventListener("ionModalDidDismiss", handleForeignDismiss);
    foreignModalsRef.current.clear();
    endDrag();
    setFullscreen(false);
    setDraggedSize(null);
    const target = removeDialogLayer(layerRef.current);
    layerRef.current.returnFocus = null;
    if (target?.isConnected) target.focus();
  }, [
    endDrag,
    handleForeignDismiss,
    handleForeignPresent,
    handleKeydown,
  ]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      setLeaving(false);
      const active = document.activeElement;
      layerRef.current.returnFocus =
        active instanceof HTMLElement ? active : null;
      pressedInsideRef.current = false;
      pushDialogLayer(layerRef.current);
      document.addEventListener("keydown", handleKeydown);
      document.addEventListener("ionModalWillPresent", handleForeignPresent);
      document.addEventListener("ionModalDidDismiss", handleForeignDismiss);
      const timer = window.setTimeout(() => {
        if (!openRef.current) return;
        const overlay = overlayRef.current as (HTMLDivElement & {
          showPopover?: () => void;
        }) | null;
        try {
          overlay?.showPopover?.();
        } catch {
          // Already showing in the top layer.
        }
        focusInitial();
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      cleanupClosed();
      const overlay = overlayRef.current;
      if (overlay && typeof (overlay as HTMLElement).getAnimations === "function") {
        setLeaving(true);
        const timer = window.setTimeout(() => setLeaving(false), 250);
        return () => window.clearTimeout(timer);
      }
    }
    return undefined;
  }, [
    open,
    cleanupClosed,
    focusInitial,
    handleForeignDismiss,
    handleForeignPresent,
    handleKeydown,
  ]);

  useEffect(() => {
    if (!canResize) endDrag();
  }, [canResize, endDrag]);

  useEffect(() => {
    if (!open || !resizable || headless || fullscreen || size === "full") return;
    measure();
  }, [open, resizable, headless, fullscreen, size, measure]);

  useEffect(
    () => () => {
      cleanupClosed();
    },
    [cleanupClosed]
  );

  const handleOverlayPointerdown = (
    event: React.PointerEvent<HTMLDivElement>
  ): void => {
    pressedInsideRef.current = event.target !== event.currentTarget;
  };

  const handleOverlayClick = (
    event: React.MouseEvent<HTMLDivElement>
  ): void => {
    const pressedInside = pressedInsideRef.current;
    pressedInsideRef.current = false;
    if (!pressedInside && event.target === event.currentTarget) handleClose();
  };

  const handleResizeKeydown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ): void => {
    if (dragRef.current || event.altKey || event.ctrlKey || event.metaKey)
      return;
    const { resizeStep, resizeLargeStep, minSize } = resolvedTheme;
    const delta = resizeKeyDelta(
      event.key,
      event.shiftKey ? resizeLargeStep : resizeStep
    );
    if (!delta) return;
    event.preventDefault();
    const { max } = measure();
    setDraggedSize(resizeDialog(currentSize, delta, minSize, max));
  };

  const handleResizeStart = (
    event: React.PointerEvent<HTMLDivElement>
  ): void => {
    if (dragRef.current || event.button !== 0) return;
    event.preventDefault();
    const { size: measuredSize, max } = measure();
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      start: measuredSize,
      max,
    };
    setResizing(true);
    (
      event.currentTarget as HTMLElement & {
        setPointerCapture?: (id: number) => void;
      }
    ).setPointerCapture?.(event.pointerId);
  };

  const handleResizeMove = (
    event: React.PointerEvent<HTMLDivElement>
  ): void => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    setDraggedSize(
      resizeDialog(
        drag.start,
        {
          width: event.clientX - drag.x,
          height: event.clientY - drag.y,
        },
        resolvedTheme.minSize,
        drag.max
      )
    );
  };

  const handleResizeEnd = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.pointerId === dragRef.current?.pointerId) endDrag();
  };

  const supportsAnimations =
    typeof Element !== "undefined" &&
    typeof (Element.prototype as Element & { getAnimations?: unknown })
      .getAnimations === "function";
  const holdLeave = !open && wasOpenRef.current && supportsAnimations;
  if (!open && !leaving && !holdLeave) return null;

  const overlayClasses = [
    resolvedTheme.overlay,
    fullscreen ? "" : resolvedTheme.overlayInset,
    backdropBlur ? resolvedTheme.overlayBlur : "",
    !open || leaving ? animationClasses.leave : animationClasses.enter,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");
  const dialogClasses = [
    resolvedTheme.dialog,
    sizeClass,
    heightClass,
    fullscreen ? "" : resolvedTheme.windowed,
    headless
      ? resolvedTheme.headless
      : bodySize === "blank"
        ? resolvedTheme.framedBlank
        : resolvedTheme.framed,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={overlayRef}
      popover="manual"
      role="presentation"
      className={overlayClasses}
      style={!open || leaving ? { pointerEvents: "none" } : undefined}
      onPointerDown={handleOverlayPointerdown}
      onClick={handleOverlayClick}
    >
      <section
        ref={dialogRef}
        className={dialogClasses}
        style={{
          width: activeSize?.width,
          height: activeSize?.height,
        }}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        data-testid="dialog-dialog"
        aria-label={title}
        aria-describedby={description && !headless ? descriptionId : undefined}
        data-shortcut-modal={shortcutModal || undefined}
        data-resizing={resizing ? "" : undefined}
      >
        {headless ? (
          children
        ) : (
          <>
            <header className={resolvedTheme.header} data-testid="dialog-header">
              <div className={resolvedTheme.heading}>
                <div className={resolvedTheme.titleRow}>
                  {titleIcon}
                  <h2 className={`${resolvedTheme.title} ${titleClassName}`.trim()}>
                    {title}
                  </h2>
                </div>
                {description ? (
                  <p
                    id={descriptionId}
                    className={resolvedTheme.description}
                    data-testid="dialog-description"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              <div
                className={resolvedTheme.controls}
                data-testid="dialog-controls"
              >
                {actions}
                {fullscreenToggle ? (
                  <span title={fullscreenLabel || translate(fullscreenKey)}>
                    <DecafButton
                      type="button"
                      color="default"
                      fill="clear"
                      size="small"
                      className={resolvedTheme.iconButton}
                      ariaLabel={fullscreenLabel || translate(fullscreenKey)}
                      ariaPressed={fullscreen}
                      data-testid="dialog-fullscreen"
                      onClick={() => setFullscreen((value) => !value)}
                    >
                      <DecafIcon
                        name={fullscreen ? "minimize" : "maximize"}
                        size="small"
                        aria-hidden="true"
                      />
                    </DecafButton>
                  </span>
                ) : null}
                <span
                  title={closeLabel || translate("component.dialog.close")}
                >
                  <DecafButton
                    type="button"
                    color="default"
                    fill="clear"
                    size="small"
                    className={resolvedTheme.iconButton}
                    ariaLabel={closeLabel || translate("component.dialog.close")}
                    data-testid="dialog-close"
                    disabled={closeDisabled}
                    onClick={handleClose}
                  >
                    <DecafIcon name="x" size="small" aria-hidden="true" />
                  </DecafButton>
                </span>
              </div>
            </header>
            {hasBody ? (
              <div
                className={`${bodySize === "blank" ? resolvedTheme.bodyBlank : resolvedTheme.body} ${contentClassName}`.trim()}
                data-dialog-scroll
                data-testid="dialog-body"
              >
                {children}
              </div>
            ) : null}
            {hasFooter ? (
              <footer
                className={resolvedTheme.footer}
                data-testid="dialog-footer"
              >
                {footer}
              </footer>
            ) : null}
            {canResize ? (
              <div
                className={resolvedTheme.resizeHandle}
                role="separator"
                tabIndex={0}
                title={translate("component.dialog.resize")}
                aria-label={translate("component.dialog.resize")}
                aria-valuenow={announcedSize.width}
                aria-valuemin={minWidth}
                aria-valuemax={bounds.max.width}
                aria-valuetext={`${announcedSize.width} × ${announcedSize.height}`}
                data-testid="dialog-resize-handle"
                onFocus={measure}
                onKeyDown={handleResizeKeydown}
                onPointerDown={handleResizeStart}
                onPointerMove={handleResizeMove}
                onPointerUp={handleResizeEnd}
                onPointerCancel={handleResizeEnd}
              >
                <DecafIcon
                  name="chevron-down-right"
                  size="small"
                  aria-hidden="true"
                />
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
