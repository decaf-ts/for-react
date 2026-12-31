/**
 * @module lib/components/offcanvas
 * @description Standalone offcanvas side panel component.
 * @summary Provides {@link DecafOffcanvas}, a Tailwind-only side panel anchored to the left or
 * right viewport edge in `slide`, `push` or `none` mode, optionally behind a page mask and
 * optionally shown through the Popover API top layer (`fullscreen`). It renders no Ionic
 * elements and exposes its imperative API through the React 19 `ref` prop.
 */
import React, {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Model } from "@decaf-ts/decorator-validation";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { resolveModelComponent } from "../../engine/model-resolution.js";
import { DecafRenderer } from "../renderer/DecafRenderer.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import type { KeyValue } from "../../engine/types.js";
import type {
  IOffcanvasCloseButtonProps,
  IOffcanvasCloseSettings,
  IOffcanvasTheme,
  OffcanvasCloseVariant,
  OffcanvasMode,
  OffcanvasSide,
} from "./theme.js";
import { offcanvasTheme } from "./theme.js";

/** Selector of the focusable elements honoured by the focus-in and Tab containment logic. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Fallback delay for leaving the top layer after a fullscreen close, in milliseconds. The
 * slide-out transition runs first; engines without CSS transitions (reduced-motion guards,
 * jsdom) never fire `transitionend`, so the deferred `hidePopover` still happens.
 */
const FULLSCREEN_HIDE_FALLBACK_MS = 320;

/**
 * @description Imperative handle exposed by {@link DecafOffcanvas} through a React 19 `ref` prop.
 * @summary Mirrors the for-angular component methods and writes the open state; the lifecycle
 * transition runs from the open-state effect.
 * @interface DecafOffcanvasHandle
 * @memberOf module:for-react
 */
export interface DecafOffcanvasHandle {
  /** @description Opens the panel. */
  open(): void;
  /** @description Closes the panel. */
  close(): void;
  /** @description Toggles the panel. */
  toggle(): void;
}

/**
 * @description Public props accepted by {@link DecafOffcanvas}.
 * @summary Keeps the for-angular offcanvas input names and defaults; Angular outputs become
 * callback props, projected slots become named ReactNode props and the imperative API is
 * exposed through the React 19 `ref` prop.
 * @memberOf module:for-react
 */
export interface DecafOffcanvasProps {
  /** @description Consumer theme override merged one level deep over {@link offcanvasTheme}. */
  theme?: ThemeOverride<IOffcanvasTheme>;
  /** @description Open state of the panel; default `false`. */
  isOpen?: boolean;
  /** @description Side the panel is anchored to; default `right`. */
  side?: OffcanvasSide;
  /** @description Presentation mode; default `slide`. */
  mode?: OffcanvasMode;
  /** @description Whether the page mask renders while open; default `false`. Never rendered in `push`. */
  overlay?: boolean;
  /** @description Panel width; default `290px`. */
  width?: string;
  /** @description Panel maximum height (any CSS length); the body scrolls. Ignored while `fullscreen` is on. */
  maxHeight?: string;
  /** @description Distance the panel starts below its default top edge (any CSS length). Ignored while `fullscreen` is on. */
  offsetTop?: string;
  /** @description Whether the Escape key closes the open panel; default `true`. */
  escClose?: boolean;
  /** @description Whether an outside click closes the panel; default `true`. Ignored in `push`. */
  bgClose?: boolean;
  /** @description Header close control variant; default `icon`. */
  closeButton?: OffcanvasCloseVariant;
  /** @description Caller overrides for the header close button; default `{}`. */
  closeButtonProps?: IOffcanvasCloseButtonProps;
  /** @description Whether the open panel leaves the page through the top layer; default `false`. */
  fullscreen?: boolean;
  /** @description Component tag rendered inside the body through the renderer. */
  tag?: string;
  /** @description Model rendered inside the body through the renderer. */
  model?: Model;
  /** @description Globals forwarded to the renderer content. */
  globals?: KeyValue;
  /** @description Dialog title, rendered as translated text; default `""`. */
  title?: string;
  /** @description Whether the title is translated; default `true`. */
  translatable?: boolean;
  /** @description Locale anchor name; default `OffcanvasComponent`. */
  name?: string;
  /** @description Extra classes appended to the root; default `""`. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Body content rendered before the renderer content. */
  children?: React.ReactNode;
  /** @description Header slot content rendered after the title. */
  header?: React.ReactNode;
  /** @description Footer slot content rendered in the footer row. */
  footer?: React.ReactNode;
  /** @description React 19 ref exposing the imperative {@link DecafOffcanvasHandle}. */
  ref?: React.Ref<DecafOffcanvasHandle>;
  /** @description Called before the panel opens. */
  onWillOpen?: () => void;
  /** @description Called once the opening state has been applied. */
  onOpen?: () => void;
  /** @description Called before the panel closes. */
  onWillClose?: () => void;
  /** @description Called once the closing state has been applied and focus returned. */
  onClose?: () => void;
  /** @description Called whenever the open state changes. */
  onIsOpenChange?: (isOpen: boolean) => void;
}

/**
 * @description Checks whether a ReactNode renders visible content.
 * @param {React.ReactNode} node - Node to inspect.
 * @return {boolean} True when the node has renderable content.
 * @function hasRenderableContent
 * @memberOf module:for-react
 */
function hasRenderableContent(node: React.ReactNode): boolean {
  if (node === null || node === undefined || node === false || node === "") {
    return false;
  }
  if (Array.isArray(node)) return node.some(hasRenderableContent);
  return true;
}

/**
 * @description Tailwind-only offcanvas side panel.
 * @summary Anchors a panel to the left or right viewport edge (`slide`/`none`) or keeps it in
 * flow so a sibling is pushed by layout reflow (`push`). The component animates only its own
 * subtree and touches nothing outside it except the transient body scroll lock while the mask is
 * active. Open, close and toggle run through the ref handle or the `isOpen` prop and emit the
 * lifecycle callbacks in order.
 * @param {DecafOffcanvasProps} props - Panel state, layout, content, lifecycle and handle props.
 * @returns {React.ReactElement} The rendered offcanvas root.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafOffcanvas isOpen={open} side="left" overlay title="Filters">
 *   <form>...</form>
 * </DecafOffcanvas>
 * ```
 */
export function DecafOffcanvas(
  props: DecafOffcanvasProps
): React.ReactElement {
  const {
    theme,
    isOpen = false,
    side = "right",
    mode = "slide",
    overlay = false,
    width = "290px",
    maxHeight,
    offsetTop,
    closeButton = "icon",
    closeButtonProps = {},
    fullscreen = false,
    tag,
    model,
    globals,
    title = "",
    translatable = true,
    name = "OffcanvasComponent",
    className = "",
    enableDarkMode = true,
    locale,
    uid,
    children,
    header,
    footer,
    ref,
  } = props;

  const translate = useTranslate();
  useRgxBase({ name, locale, enableDarkMode });
  const resolvedTheme = useMemo<IOffcanvasTheme>(
    () => mergeTheme<IOffcanvasTheme>(offcanvasTheme, theme),
    [theme]
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const resolvedUid = uid ?? `decaf-offcanvas-${generatedUid}`;

  const propsRef = useRef(props);
  propsRef.current = props;

  const [openState, setOpenStateRaw] = useState<boolean>(isOpen);
  const openRef = useRef<boolean>(openState);
  openRef.current = openState;

  const panelRef = useRef<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bodyOverflowRef = useRef<string | undefined>(undefined);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const lastStateRef = useRef<boolean | undefined>(undefined);
  const pointerDownTargetRef = useRef<EventTarget | null>(null);
  const fullscreenShownRef = useRef<boolean>(false);
  const fullscreenHideTeardownRef = useRef<(() => void) | undefined>(
    undefined
  );
  const destroyedRef = useRef<boolean>(false);

  const setOpenState = useCallback((next: boolean): void => {
    if (openRef.current === next) return;
    openRef.current = next;
    setOpenStateRaw(next);
  }, []);

  useEffect(() => {
    if (isOpen !== openRef.current) {
      openRef.current = isOpen;
      setOpenStateRaw(isOpen);
    }
  }, [isOpen]);

  const open = useCallback((): void => setOpenState(true), [setOpenState]);
  const close = useCallback((): void => setOpenState(false), [setOpenState]);
  const toggle = useCallback(
    (): void => setOpenState(!openRef.current),
    [setOpenState]
  );

  useImperativeHandle(ref, () => ({ open, close, toggle }), [
    open,
    close,
    toggle,
  ]);

  const isPush = () => (propsRef.current.mode ?? "slide") === "push";
  const hasOverlay = () => {
    const current = propsRef.current;
    return (
      (current.overlay ?? false) && (current.mode ?? "slide") !== "push"
    );
  };
  const canCloseOnOutside = () =>
    (propsRef.current.bgClose ?? true) && !isPush();

  function focusableElements(root: HTMLElement): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
    ).filter(
      (element) => element.tabIndex >= 0 && !element.hasAttribute("inert")
    );
  }

  function focusPanel(): void {
    const panel = panelRef.current;
    if (!panel) return;
    const autofocus = panel.querySelector<HTMLElement>("[autofocus]");
    const target = autofocus ?? focusableElements(panel)[0] ?? panel;
    if (document.activeElement !== target)
      target.focus({ preventScroll: true });
  }

  function captureFocus(): void {
    previousFocusRef.current =
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }

  function schedulePanelFocus(): void {
    queueMicrotask(() => {
      if (openRef.current && !destroyedRef.current) focusPanel();
    });
  }

  function restoredFocusTarget(): void {
    const element = previousFocusRef.current;
    previousFocusRef.current = null;
    if (!element || !document.contains(element)) return;
    const panel = panelRef.current;
    const active = document.activeElement;
    const focusInPanel =
      !!panel && !!active && (active === panel || panel.contains(active));
    const focusNowhere = !active || active === document.body;
    if (!focusInPanel && !focusNowhere) return;
    element.focus({ preventScroll: true });
  }

  function lockScroll(): void {
    if (!hasOverlay() || typeof document === "undefined") return;
    bodyOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }

  function releaseScrollLock(): void {
    if (
      bodyOverflowRef.current === undefined ||
      typeof document === "undefined"
    )
      return;
    document.body.style.overflow = bodyOverflowRef.current;
    bodyOverflowRef.current = undefined;
  }

  function cancelFullscreenHide(): void {
    fullscreenHideTeardownRef.current?.();
    fullscreenHideTeardownRef.current = undefined;
  }

  function leaveFullscreenLayer(root: HTMLElement): void {
    cancelFullscreenHide();
    if (typeof root.hidePopover === "function") {
      try {
        root.hidePopover();
      } catch {
        // already hidden: nothing to undo
      }
    }
    root.removeAttribute("popover");
  }

  function showFullscreenLayer(): void {
    const current = propsRef.current;
    const popoverSupported =
      typeof HTMLElement !== "undefined" &&
      typeof HTMLElement.prototype.showPopover === "function";
    if (
      !(current.fullscreen ?? false) ||
      isPush() ||
      !popoverSupported ||
      fullscreenShownRef.current
    )
      return;
    cancelFullscreenHide();
    const root = rootRef.current;
    if (!root) return;
    fullscreenShownRef.current = true;
    root.setAttribute("popover", "manual");
    try {
      root.showPopover();
    } catch {
      fullscreenShownRef.current = false;
      root.removeAttribute("popover");
    }
  }

  function syncFullscreenLayer(openNow: boolean): void {
    if (openNow) {
      showFullscreenLayer();
      return;
    }
    if (!fullscreenShownRef.current) return;
    const root = rootRef.current;
    if (!root) return;
    fullscreenShownRef.current = false;
    const finalize = (): void => leaveFullscreenLayer(root);
    const timer = setTimeout(finalize, FULLSCREEN_HIDE_FALLBACK_MS);
    const onTransitionEnd = (event: TransitionEvent): void => {
      if (event.propertyName === "transform") finalize();
    };
    root.addEventListener("transitionend", onTransitionEnd);
    fullscreenHideTeardownRef.current = (): void => {
      clearTimeout(timer);
      root.removeEventListener("transitionend", onTransitionEnd);
    };
  }

  useEffect(() => {
    const current = openState;
    if (current === lastStateRef.current) return;
    const first = lastStateRef.current === undefined;
    lastStateRef.current = current;
    if (current) {
      propsRef.current.onWillOpen?.();
      captureFocus();
      lockScroll();
      schedulePanelFocus();
      propsRef.current.onIsOpenChange?.(true);
      propsRef.current.onOpen?.();
      syncFullscreenLayer(true);
      return;
    }
    if (first) return;
    propsRef.current.onWillClose?.();
    releaseScrollLock();
    restoredFocusTarget();
    propsRef.current.onIsOpenChange?.(false);
    propsRef.current.onClose?.();
    syncFullscreenLayer(false);
  }, [openState]);

  useEffect(() => {
    if (!openRef.current) return;
    if (fullscreen) {
      showFullscreenLayer();
      return;
    }
    if (fullscreenShownRef.current) {
      const root = rootRef.current;
      if (!root) return;
      fullscreenShownRef.current = false;
      leaveFullscreenLayer(root);
    }
  }, [fullscreen]);

  function handleDocumentKeydown(event: KeyboardEvent): void {
    if (!openRef.current) return;
    const current = propsRef.current;
    if (
      event.key === "Escape" &&
      (current.escClose ?? true) &&
      !event.defaultPrevented
    ) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || !hasOverlay()) return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = focusableElements(panel);
    if (!focusable.length) {
      event.preventDefault();
      panel.focus({ preventScroll: true });
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  function handleDocumentPointerDown(event: PointerEvent): void {
    pointerDownTargetRef.current = null;
    const panel = panelRef.current;
    const target = event.target;
    if (
      !openRef.current ||
      !canCloseOnOutside() ||
      !panel ||
      !(target instanceof Node) ||
      panel.contains(target)
    ) {
      return;
    }
    pointerDownTargetRef.current = target;
  }

  function handleDocumentClick(event: MouseEvent): void {
    const armed = pointerDownTargetRef.current;
    pointerDownTargetRef.current = null;
    const panel = panelRef.current;
    if (
      !armed ||
      !openRef.current ||
      !canCloseOnOutside() ||
      event.defaultPrevented
    )
      return;
    if (
      event.target !== armed ||
      !panel ||
      (event.target instanceof Node && panel.contains(event.target))
    )
      return;
    close();
  }

  function handleDocumentFocusIn(event: FocusEvent): void {
    if (!openRef.current || !hasOverlay()) return;
    const panel = panelRef.current;
    const target = event.target;
    if (!panel || !(target instanceof Node) || panel.contains(target)) return;
    focusPanel();
  }

  useEffect(() => {
    destroyedRef.current = false;
    const onKeydown = (event: KeyboardEvent): void =>
      handleDocumentKeydown(event);
    const onPointerDown = (event: PointerEvent): void =>
      handleDocumentPointerDown(event);
    const onClick = (event: MouseEvent): void => handleDocumentClick(event);
    const onFocusIn = (event: FocusEvent): void =>
      handleDocumentFocusIn(event);
    if (typeof document === "undefined") return;
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      destroyedRef.current = true;
      document.removeEventListener("keydown", onKeydown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocusIn);
      cancelFullscreenHide();
      releaseScrollLock();
    };
  }, []);

  const hasCloseButton = closeButton !== "none";
  const hasProjectedHeader = hasRenderableContent(header);
  const hasProjectedFooter = hasRenderableContent(footer);
  const hasHeader =
    title.length > 0 || hasCloseButton || hasProjectedHeader;
  const surfaceOverlay = overlay && mode !== "push";
  const surfacePush = mode === "push";
  const panelWidth = width || "290px";
  const flowWidth = surfacePush
    ? openState
      ? panelWidth
      : "0px"
    : null;
  const isEmpty = !model && !tag && !hasRenderableContent(children);

  const closeDefaults: IOffcanvasCloseSettings =
    closeButton === "button"
      ? {
          fill: "clear",
          color: "dark",
          size: "small",
          text: "component.offcanvas.close",
          icon: undefined,
          ariaLabel: undefined,
          className: undefined,
        }
      : {
          fill: "clear",
          color: "dark",
          size: "small",
          icon: "ti-x",
          ariaLabel: "component.offcanvas.close",
          text: undefined,
          className: undefined,
        };
  const closeSettings: IOffcanvasCloseSettings = {
    ...closeDefaults,
    ...(closeButtonProps ?? {}),
  };

  const placement = surfacePush
    ? resolvedTheme.rootPush[side]
    : resolvedTheme.rootPosition[side];
  const fullscreenLayer =
    fullscreen && !surfacePush ? resolvedTheme.rootFullscreen[side] : "";
  const stateKey: "open" | "closed" = openState ? "open" : "closed";
  const rootStateClass = surfacePush ? "" : resolvedTheme.rootState[stateKey];
  const rootClasses = [
    resolvedTheme.root,
    placement,
    fullscreenLayer,
    rootStateClass,
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const maskClasses = `${resolvedTheme.mask} ${resolvedTheme.maskState[stateKey]}`;

  const panelStateClass = surfacePush
    ? resolvedTheme.panelPush
    : resolvedTheme.panelTransform[side][stateKey];
  const elevation = surfacePush ? "" : resolvedTheme.panelState[stateKey];
  const panelClasses = [
    resolvedTheme.panel,
    resolvedTheme.panelPosition[side],
    panelStateClass,
    elevation,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const sizingApplies = !fullscreen;
  const panelOffsetTop =
    sizingApplies && offsetTop ? offsetTop : undefined;
  const trimmedMaxHeight = sizingApplies && maxHeight ? maxHeight : undefined;
  const trimmedOffsetTop = sizingApplies && offsetTop ? offsetTop : undefined;
  const panelMaxHeight =
    trimmedMaxHeight && trimmedOffsetTop
      ? `min(${trimmedMaxHeight}, calc(100% - ${trimmedOffsetTop}))`
      : trimmedMaxHeight
        ? trimmedMaxHeight
        : trimmedOffsetTop
          ? `calc(100% - ${trimmedOffsetTop})`
          : undefined;

  const titleText = translatable ? translate(title) : title;
  const resolvedModelTag = model ? resolveModelComponent(model) : undefined;
  const rendererGlobals: KeyValue = globals ?? {};

  return (
    <div
      ref={rootRef}
      className={rootClasses}
      style={flowWidth !== null ? { width: flowWidth } : undefined}
    >
      {surfaceOverlay ? (
        <div className={maskClasses} aria-hidden="true" />
      ) : null}

      <aside
        ref={panelRef}
        className={panelClasses}
        style={{
          width: panelWidth,
          marginTop: panelOffsetTop,
          maxHeight: panelMaxHeight,
        }}
        role="dialog"
        aria-modal={surfaceOverlay ? "true" : undefined}
        aria-labelledby={
          title.length > 0 ? `${resolvedUid}-title` : undefined
        }
        aria-label={
          title.length > 0 ? undefined : translate("component.offcanvas.label")
        }
        tabIndex={-1}
        inert={!openState}
        aria-hidden={openState ? undefined : "true"}
      >
        <div
          className={resolvedTheme.header}
          hidden={hasHeader ? undefined : true}
        >
          <div className={resolvedTheme.headerContent}>
            {title.length > 0 ? (
              <h2 id={`${resolvedUid}-title`} className={resolvedTheme.title}>
                {titleText}
              </h2>
            ) : null}
            {hasProjectedHeader ? header : null}
          </div>
          {hasCloseButton ? (
            <div className={resolvedTheme.actions}>
              <DecafButton
                type="button"
                fill={closeSettings.fill}
                color={closeSettings.color}
                size={closeSettings.size}
                className={[resolvedTheme.closeButton, closeSettings.className]
                  .filter(Boolean)
                  .join(" ")}
                ariaLabel={closeSettings.ariaLabel}
                onClick={close}
              >
                {closeSettings.icon ? (
                  <DecafIcon name={closeSettings.icon} />
                ) : null}
                {closeSettings.text ? (
                  <span>{translate(closeSettings.text)}</span>
                ) : null}
              </DecafButton>
            </div>
          ) : null}
        </div>

        <div className={resolvedTheme.body}>
          {children}
          {model ? (
            resolvedModelTag ? (
              <DecafRenderer
                tag={resolvedModelTag as string}
                globals={rendererGlobals}
              />
            ) : null
          ) : tag ? (
            <DecafRenderer tag={tag} globals={rendererGlobals} />
          ) : null}
          {isEmpty ? (
            <p className={resolvedTheme.empty}>
              {translate("component.offcanvas.empty")}
            </p>
          ) : null}
        </div>

        <div
          className={resolvedTheme.footer}
          hidden={hasProjectedFooter ? undefined : true}
        >
          {footer}
        </div>
      </aside>
    </div>
  );
}
