/**
 * @module lib/components/modal
 * @description Modal component for displaying dynamic content in an Ionic modal dialog.
 * @summary Exposes {@link DecafModal}, extending the Ionic `IonModal` overlay with a
 * Flowbite-styled panel, header actions, inline-content security channels, renderer content
 * hops, lifecycle callbacks and an imperative controller used by the presentation helpers.
 */
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { IonModal } from "@ionic/react";
import { uihandlers } from "@decaf-ts/ui-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ActionRoles, ReactEngineKeys } from "../../engine/constants.js";
import { resolveModelComponent } from "../../engine/model-resolution.js";
import { DecafRenderer } from "../renderer/DecafRenderer.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafSpinner } from "../spinner/DecafSpinner.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { getLogger } from "../../for-react-common.js";
import {
  isDevelopmentMode,
  mergeTheme,
  removeFocusTrap,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DefaultModalOptions } from "../../utils/constants.js";
import type { KeyValue } from "../../engine/types.js";
import type { IModalTheme } from "./theme.js";
import { modalTheme } from "./theme.js";

/** Child notification events that are never a dismissal request; the modal routes them by name first. */
const MODAL_NON_DISMISS_EVENTS: readonly string[] = [
  "focusEvent",
  "blurEvent",
  "inputEvent",
  "changeEvent",
  "clickEvent",
  "codeChangeEvent",
  "pageEvent",
];

/** Recognizes the wizard's page-event payload by shape when it reaches the modal without a name. */
function isWizardPageEvent(payload: KeyValue | undefined): boolean {
  if (!payload) return false;
  if (payload["name"] === "pageEvent") return true;
  return (
    typeof payload["page"] === "number" &&
    typeof payload["total"] === "number" &&
    typeof payload["completed"] === "boolean" &&
    (payload["direction"] === "next" || payload["direction"] === "back")
  );
}

/**
 * @description Dismissal detail passed to the modal lifecycle callbacks.
 * @summary Carries the optional payload and the role that caused the dismissal.
 * @interface IModalEventDetail
 * @memberOf module:for-react
 */
export interface IModalEventDetail<T = unknown> {
  /** @description Optional data associated with the event. */
  data?: T;
  /** @description Role that caused the dismissal (e.g. `cancel`, `confirm`). */
  role?: string;
}

/**
 * @description Snapshot exposed by the imperative modal controller.
 * @summary Reports the live modal state used by the `IDecafModal` adapter.
 * @interface DecafModalSnapshot
 * @memberOf module:for-react
 */
export interface DecafModalSnapshot {
  /** @description Whether the modal is open. */
  isOpen: boolean;
  /** @description Whether the modal panel is expanded. */
  expanded: boolean;
  /** @description Resolved header icon contrast color. */
  iconColor: "light" | "dark";
  /** @description Effective modal options. */
  options: KeyValue;
  /** @description Effective modal globals. */
  globals: KeyValue;
  /** @description Rendered `ion-modal` element, when mounted. */
  modal: HTMLElement | null;
  /** @description Model rendered through the renderer, when set. */
  model?: Model;
  /** @description Inline content source, when set. */
  inlineContent?: string | HTMLElement | React.ReactNode;
}

/**
 * @description Imperative controller exposed by {@link DecafModal}.
 * @summary Mirrors the for-angular modal instance API for the presentation helpers and tests.
 * @interface DecafModalHandle
 * @memberOf module:for-react
 */
export interface DecafModalHandle {
  /** @description Merges defaults, instance options and the argument, flags globals and binds handlers. */
  prepare(options?: KeyValue): Promise<void>;
  /** @description Blurs the active element and opens the modal. */
  present(): Promise<void>;
  /** @description Prepares, presents and registers one popstate cancel listener. */
  create(props?: KeyValue): Promise<DecafModalHandle>;
  /** @description Dismisses the modal with the cancel role. */
  cancel(): Promise<void>;
  /** @description Dismisses the modal with the confirm role and optional event data. */
  confirm(event?: { data?: unknown; [key: string]: unknown }): Promise<void>;
  /** @description Routes a child emission into confirm or cancel. */
  handleEvent(event: unknown): Promise<void>;
  /** @description Handles the Ionic `willDismiss` event. */
  handleWillDismiss(event: unknown): Promise<unknown>;
  /** @description Toggles the expanded panel state. */
  handleExpandToggle(): void;
  /** @description Emits a value through the `willDismiss` callback. */
  emitWillDismiss(value: unknown): void;
  /** @description Returns the live modal snapshot. */
  getSnapshot(): DecafModalSnapshot;
}

/**
 * @description Public props accepted by {@link DecafModal}.
 * @summary Keeps the for-angular modal input names and defaults; Angular outputs become callback
 * props and the imperative API is exposed through the `handleRef` prop.
 * @memberOf module:for-react
 */
export interface DecafModalProps {
  /** @description Consumer theme override merged one level deep over {@link modalTheme}. */
  theme?: ThemeOverride<IModalTheme>;
  /** @description Controlled open state; default `false`. */
  isOpen?: boolean;
  /** @description Component tag rendered inside the modal body through the renderer. */
  tag?: string;
  /** @description Ionic modal options merged over {@link DefaultModalOptions}. */
  options?: KeyValue;
  /** @description Globals forwarded to the rendered content. */
  globals?: KeyValue;
  /** @description Inline content: sanitized string, images-only HTMLElement or trusted ReactNode. */
  inlineContent?: string | HTMLElement | React.ReactNode;
  /** @description Whether inline content renders before or after the main content; default `bottom`. */
  inlineContentPosition?: "top" | "bottom";
  /** @description Fullscreen presentation flag; default `false`. */
  fullscreen?: boolean;
  /** @description Expandable panel flag; default `false`. */
  expandable?: boolean;
  /** @description Lightbox presentation flag; default `false`. */
  lightBox?: boolean;
  /** @description Blank mode: content over the backdrop with no panel surface, border, shadow, rounding, height cap or padding; default `false`. */
  blank?: boolean;
  /** @description Transparent floating header flag; default `false`. */
  headerTransparent?: boolean;
  /** @description Header background Ionic color; default `transparent`. */
  headerBackground?: string;
  /** @description Whether the panel header renders; default `true`. */
  showHeader?: boolean;
  /** @description Whether the close action renders; default `true`. */
  showCloseButton?: boolean;
  /** @description Whether panel borders render; default `true`. */
  borders?: boolean;
  /** @description Model rendered inside the modal body through the renderer. */
  model?: Model;
  /** @description Dialog title (translated when `translatable`); default `""`. */
  title?: string;
  /** @description Whether the title is translated; default `true`. */
  translatable?: boolean;
  /** @description Locale anchor name; default `ModalComponent`. */
  name?: string;
  /** @description Extra classes appended to the modal host; default `""`. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Projected content rendered after the renderer content. */
  children?: React.ReactNode;
  /** @description Handlers bound onto the model constructor during `prepare`. */
  handlers?: KeyValue | ((...args: unknown[]) => unknown);
  /** @description React 19 ref forwarded to the rendered `ion-modal` element. */
  ref?: React.Ref<HTMLElement>;
  /** @description Imperative controller ref used by the presentation helpers. */
  handleRef?: React.Ref<DecafModalHandle>;
  /** @description Called before the modal is dismissed with the detail or event. */
  onWillDismiss?: (detail: unknown) => void;
  /** @description Called after the modal is dismissed. */
  onDidDismiss?: (detail: unknown) => void;
  /** @description Called whenever presentation writes the open state. */
  onIsOpenChange?: (isOpen: boolean) => void;
}

/**
 * @description Structural type for an Ionic modal element supporting `dismiss`.
 * @summary Carries the methods the modal controller calls on the rendered element.
 * @interface DecafModalElement
 * @memberOf module:for-react
 */
export interface DecafModalElement extends HTMLElement {
  dismiss(data?: unknown, role?: string): Promise<boolean>;
  present(): Promise<void>;
}

/**
 * @description Minimal model constructor accepted by `uihandlers`.
 * @interface HandlerModel
 * @memberOf module:for-react
 */
interface HandlerModel {
  constructor: object;
}

/**
 * @description Encodes a string as base64 UTF-8.
 * @param {string} value - The string to encode.
 * @return {string} The base64 representation of the UTF-8 bytes.
 * @function encodeBase64Utf8
 * @memberOf module:for-react
 */
function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary);
}

/**
 * @description Rebuilds all image content of an element as fresh, inert `<img>` nodes.
 * @summary Accepts an `img`/`svg`/`canvas` element directly or extracts such nodes from a
 * wrapper. `img` sources are copied by DOM property; SVG is serialized to a
 * `data:image/svg+xml;base64,` source and canvas is rasterized to a PNG data URL. Only `src`,
 * `alt`, positive `width` and `height` carry over; a throwing node is skipped.
 * @param {HTMLElement} element - Element content passed to the modal.
 * @return {HTMLImageElement[]} Fresh image nodes in document order.
 * @function extractRenderableImages
 * @memberOf module:for-react
 */
export function extractRenderableImages(
  element: HTMLElement
): HTMLImageElement[] {
  const tag = (el: Element): string => el.tagName.toLowerCase();
  const isImageTag = (el: Element): boolean =>
    ["img", "svg", "canvas"].includes(tag(el));
  const candidates: Element[] = isImageTag(element)
    ? [element]
    : Array.from(element.querySelectorAll("img, svg, canvas"));
  const out: HTMLImageElement[] = [];
  for (const el of candidates) {
    const img = document.createElement("img");
    try {
      if (tag(el) === "img") {
        img.src = (el as HTMLImageElement).src;
        img.alt = el.getAttribute("alt") ?? "";
      } else if (tag(el) === "svg") {
        const serialized = new XMLSerializer().serializeToString(el);
        img.src = `data:image/svg+xml;base64,${encodeBase64Utf8(serialized)}`;
        img.alt = "inline svg content";
      } else {
        img.src = (el as HTMLCanvasElement).toDataURL("image/png");
        img.alt = "inline canvas content";
      }
    } catch {
      continue;
    }
    const width = Number(el.getAttribute("width"));
    const height = Number(el.getAttribute("height"));
    if (width > 0) img.width = width;
    if (height > 0) img.height = height;
    out.push(img);
  }
  return out;
}

/**
 * @description Checks whether a value is a DOM element.
 * @param {unknown} value - Candidate value.
 * @return {boolean} True when `value` is an `HTMLElement`.
 * @function isHTMLElement
 * @memberOf module:for-react
 */
function isHTMLElement(value: unknown): value is HTMLElement {
  return typeof HTMLElement !== "undefined" && value instanceof HTMLElement;
}

/**
 * @description Ionic modal dialog hosting the Flowbite panel and dynamic content.
 * @summary Renders one `IonModal` with the host classes and resolved options, the centered
 * panel tree, header actions and the body content sources (model/tag renderer hops, inline
 * content channels, children or the loading spinner), plus the lifecycle and imperative
 * controller methods.
 * @param {DecafModalProps} props - Modal content, styling, lifecycle and controller props.
 * @returns {React.ReactElement} The rendered Ionic modal.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafModal isOpen title="Confirmation" inlineContent="Are you sure?" />
 * ```
 */
export function DecafModal(props: DecafModalProps): React.ReactElement {
  const {
    theme,
    isOpen = false,
    tag,
    options,
    globals,
    inlineContent,
    inlineContentPosition = "bottom",
    fullscreen = false,
    expandable = false,
    lightBox = false,
    blank = false,
    headerTransparent = false,
    headerBackground = "transparent",
    showHeader = true,
    showCloseButton = true,
    borders = true,
    model,
    title = "",
    translatable = true,
    name = "ModalComponent",
    className = "",
    enableDarkMode = true,
    locale,
    uid,
    children,
    handleRef,
  } = props;

  const translate = useTranslate();
  const { locale: resolvedLocale, isDarkMode } = useRgxBase({
    name,
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<IModalTheme>(modalTheme, theme);

  const propsRef = useRef(props);
  propsRef.current = props;

  const [open, setOpen] = useState(isOpen);
  const [expanded, setExpanded] = useState(false);
  const [preparedOptions, setPreparedOptions] = useState<KeyValue | undefined>(
    undefined
  );
  const [preparedGlobals, setPreparedGlobals] = useState<KeyValue | undefined>(
    undefined
  );
  const [adoptedModel, setAdoptedModel] = useState<Model | undefined>(undefined);

  const openRef = useRef(open);
  openRef.current = open;
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;
  const ionRef = useRef<DecafModalElement | null>(null);
  const lastIonRef = useRef<DecafModalElement | null>(null);
  const mountedRef = useRef(false);
  const pendingDismissRef = useRef<IModalEventDetail | undefined>(undefined);
  const popstateAttachedRef = useRef(false);
  const popstateHandlerRef = useRef<(() => void) | undefined>(undefined);
  const preparedOptionsRef = useRef<KeyValue | undefined>(undefined);
  const preparedGlobalsRef = useRef<KeyValue | undefined>(undefined);
  const adoptedModelRef = useRef<Model | undefined>(undefined);
  const controllerRef = useRef<DecafModalHandle | undefined>(undefined);

  const effectiveOptions = useMemo<KeyValue>(
    () => ({
      ...DefaultModalOptions,
      ...(options ?? {}),
      ...(preparedOptions ?? {}),
    }),
    [options, preparedOptions]
  );
  const effectiveGlobals = useMemo<KeyValue>(
    () => preparedGlobals ?? globals ?? {},
    [preparedGlobals, globals]
  );
  const effectiveModel = model ?? adoptedModel;
  const effectiveOptionsRef = useRef(effectiveOptions);
  effectiveOptionsRef.current = effectiveOptions;
  const effectiveGlobalsRef = useRef(effectiveGlobals);
  effectiveGlobalsRef.current = effectiveGlobals;
  const effectiveModelRef = useRef(effectiveModel);
  effectiveModelRef.current = effectiveModel;

  useEffect(() => {
    if (isOpen !== openRef.current) {
      openRef.current = isOpen;
      setOpen(isOpen);
    }
  }, [isOpen]);

  const setOpenState = useCallback((next: boolean): void => {
    openRef.current = next;
    setOpen(next);
  }, []);

  const iconColor: "light" | "dark" = useMemo(() => {
    if (
      ["primary", "secondary", "tertiary", "danger", "medium", "dark"].includes(
        headerBackground
      ) ||
      headerTransparent ||
      lightBox ||
      blank
    ) {
      return "light";
    }
    return "dark";
  }, [headerBackground, headerTransparent, lightBox, blank]);
  const iconColorRef = useRef(iconColor);
  iconColorRef.current = iconColor;

  const handleWillDismiss = useCallback(
    async (event: unknown): Promise<unknown> => {
      const detail = (event as { detail?: IModalEventDetail } | undefined)
        ?.detail;
      if (openRef.current) {
        setOpenState(false);
        propsRef.current.onIsOpenChange?.(false);
      }
      const pending = pendingDismissRef.current;
      pendingDismissRef.current = undefined;
      if (detail?.role === undefined && pending) {
        propsRef.current.onWillDismiss?.({
          data: pending.data,
          role: pending.role,
        });
        return detail;
      }
      propsRef.current.onWillDismiss?.(detail?.data || event);
      return detail;
    },
    [setOpenState]
  );
  const handleWillDismissRef = useRef(handleWillDismiss);
  handleWillDismissRef.current = handleWillDismiss;

  const handleDidDismiss = useCallback((event: unknown): void => {
    propsRef.current.onDidDismiss?.(event);
  }, []);

  const handleExpandToggle = useCallback((): void => {
    const next = !expandedRef.current;
    expandedRef.current = next;
    setExpanded(next);
  }, []);

  const emitWillDismiss = useCallback((value: unknown): void => {
    propsRef.current.onWillDismiss?.(value);
  }, []);

  const dismissWith = useCallback(
    async (data: unknown, role: string): Promise<void> => {
      const modal = ionRef.current;
      let dismissed: boolean | undefined;
      if (modal && typeof modal.dismiss === "function") {
        try {
          dismissed = await modal.dismiss(data, role);
        } catch {
          dismissed = false;
        }
      }
      if (dismissed !== true && openRef.current) {
        pendingDismissRef.current = { data, role };
        setOpenState(false);
        propsRef.current.onIsOpenChange?.(false);
        await handleWillDismissRef.current?.({ detail: {} });
      }
    },
    [setOpenState]
  );

  const prepare = useCallback(async (inputOptions: KeyValue = {}): Promise<void> => {
    const current = propsRef.current;
    const mergedOptions = Object.assign(
      {},
      DefaultModalOptions,
      current.options ?? {},
      inputOptions
    );
    preparedOptionsRef.current = mergedOptions;
    setPreparedOptions(mergedOptions);

    const baseGlobals = current.globals ?? {};
    const mergedGlobals: KeyValue = Object.assign({}, baseGlobals, {
      isModalChild: true,
    });
    if (baseGlobals["props"]) {
      mergedGlobals["props"] = Object.assign(
        {},
        baseGlobals["props"] as KeyValue,
        { isModalChild: true }
      );
    }
    preparedGlobalsRef.current = mergedGlobals;
    setPreparedGlobals(mergedGlobals);

    let handlers: unknown = mergedGlobals["handlers"] ?? current.handlers;
    if (typeof current.handlers === "function") {
      handlers = { confirm: current.handlers };
    } else if (typeof handlers === "function") {
      handlers = { confirm: handlers };
    }
    const currentModel =
      current.model ??
      adoptedModelRef.current ??
      (mergedGlobals["model"] as Model | undefined);
    if (
      handlers &&
      typeof handlers === "object" &&
      Object.keys(handlers as KeyValue).length > 0 &&
      currentModel
    ) {
      uihandlers(handlers as KeyValue)(
        (currentModel as unknown as HandlerModel).constructor
      );
    }
    if (!current.model && mergedGlobals["model"]) {
      const adopted = mergedGlobals["model"] as Model;
      adoptedModelRef.current = adopted;
      setAdoptedModel(adopted);
    }
  }, []);

  const present = useCallback(async (): Promise<void> => {
    removeFocusTrap();
    setOpenState(true);
    propsRef.current.onIsOpenChange?.(true);
  }, [setOpenState]);

  const handleEvent = useCallback(
    async (event: unknown): Promise<void> => {
      if (typeof Event !== "undefined" && event instanceof Event) {
        event.stopImmediatePropagation();
      }
      const payload = event as KeyValue | undefined;
      if (MODAL_NON_DISMISS_EVENTS.includes(payload?.["name"] as string)) return;
      if (isWizardPageEvent(payload)) return;
      if (payload?.["data"]) return controllerRef.current?.confirm(event as { data?: unknown });
      await controllerRef.current?.cancel();
    },
    []
  );

  const cancel = useCallback(async (): Promise<void> => {
    await dismissWith(undefined, ActionRoles.cancel);
  }, [dismissWith]);

  const confirm = useCallback(
    async (event?: { data?: unknown; [key: string]: unknown }): Promise<void> => {
      const data = event?.data || undefined;
      await dismissWith(data, ActionRoles.confirm);
    },
    [dismissWith]
  );

  const getSnapshot = useCallback((): DecafModalSnapshot => {
    const current = propsRef.current;
    return {
      isOpen: openRef.current,
      expanded: expandedRef.current,
      iconColor: iconColorRef.current,
      options: effectiveOptionsRef.current,
      globals: effectiveGlobalsRef.current,
      modal: ionRef.current,
      model: effectiveModelRef.current,
      inlineContent: current.inlineContent,
    };
  }, []);

  const create = useCallback(
    async (inputProps: KeyValue = {}): Promise<DecafModalHandle> => {
      await prepare(inputProps);
      await present();
      if (!popstateAttachedRef.current && typeof window !== "undefined") {
        popstateAttachedRef.current = true;
        const handler = (): void => {
          void controllerRef.current?.cancel();
        };
        popstateHandlerRef.current = handler;
        window.addEventListener("popstate", handler);
      }
      return controllerRef.current as DecafModalHandle;
    },
    [prepare, present]
  );

  const controller = useMemo<DecafModalHandle>(
    () => ({
      prepare,
      present,
      create,
      cancel,
      confirm,
      handleEvent,
      handleWillDismiss,
      handleExpandToggle,
      emitWillDismiss,
      getSnapshot,
    }),
    [
      prepare,
      present,
      create,
      cancel,
      confirm,
      handleEvent,
      handleWillDismiss,
      handleExpandToggle,
      emitWillDismiss,
      getSnapshot,
    ]
  );
  controllerRef.current = controller;

  useImperativeHandle(handleRef, () => controller, [controller]);

  useEffect(
    () => () => {
      if (popstateHandlerRef.current && typeof window !== "undefined") {
        window.removeEventListener("popstate", popstateHandlerRef.current);
        popstateHandlerRef.current = undefined;
        popstateAttachedRef.current = false;
      }
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const element = ionRef.current ?? lastIonRef.current;
      if (!element) return;
      // Defer the teardown until after the StrictMode remount window: cleanup
      // runs immediately before the second mount and the same live element is
      // reused, so mutating `present`/`isOpen` synchronously would poison it
      // and the modal would never present again.
      const teardown = (): void => {
        if (mountedRef.current) return;
        try {
          (element as unknown as { isOpen?: boolean }).isOpen = false;
        } catch {
          // Ignore elements that no longer accept the Ionic property.
        }
        try {
          element.present = () => Promise.resolve();
        } catch {
          // Ignore read-only element overrides.
        }
        if (!mountedRef.current && element.isConnected) element.remove();
      };
      void Promise.resolve().then(teardown);
      setTimeout(teardown, 50);
      setTimeout(teardown, 150);
    };
  }, []);

  const setIonRef = useCallback((node: HTMLElement | null): void => {
    ionRef.current = node as DecafModalElement | null;
    if (node) lastIonRef.current = node as DecafModalElement;
    const forwarded = propsRef.current.ref;
    if (typeof forwarded === "function") forwarded(node);
    else if (forwarded && typeof forwarded === "object") {
      (forwarded as React.MutableRefObject<HTMLElement | null>).current = node;
    }
  }, []);

  const [inlineHostNode, setInlineHostNode] = useState<HTMLDivElement | null>(
    null
  );
  const inlineHostRef = useCallback((node: HTMLDivElement | null): void => {
    setInlineHostNode(node);
  }, []);
  const attachedElementRef = useRef<HTMLElement | undefined>(undefined);
  const attachedHostRef = useRef<HTMLDivElement | undefined>(undefined);
  const inlineElement = isHTMLElement(inlineContent) ? inlineContent : undefined;

  useEffect(() => {
    const host = inlineHostNode;
    if (!inlineElement) {
      attachedElementRef.current = undefined;
      attachedHostRef.current = undefined;
      return;
    }
    if (!host) return;
    if (
      attachedElementRef.current === inlineElement &&
      attachedHostRef.current === host
    ) {
      return;
    }
    const images = extractRenderableImages(inlineElement);
    attachedElementRef.current = inlineElement;
    attachedHostRef.current = host;
    host.replaceChildren();
    if (!images.length) {
      if (isDevelopmentMode()) {
        getLogger(DecafModal).warn(
          "DecafModal: HTMLElement inlineContent contained no renderable image and was dropped (images-only element path; use the string inlineContent path for text/HTML)."
        );
      }
      return;
    }
    for (const img of images) host.appendChild(img);
  }, [inlineElement, inlineHostNode]);

  const hasInlineSource =
    inlineContent !== undefined &&
    inlineContent !== null &&
    inlineContent !== "";
  const hasChildren = React.Children.count(children) > 0;
  const hasContentSource =
    !!tag || !!effectiveModel || hasInlineSource || hasChildren;

  const titleText = translatable ? translate(title) : title;
  const sanitizedTitle = sanitizeHtmlContent(titleText);
  const rendererGlobals: KeyValue = {
    ...effectiveGlobals,
    isModalChild: true,
    onListenEvent: handleEvent,
  };

  let mainContent: React.ReactNode = null;
  if (effectiveModel) {
    if (resolveModelComponent(effectiveModel)) {
      mainContent = (
        <DecafRenderer
          model={effectiveModel}
          globals={rendererGlobals}
          onListen={handleEvent}
        />
      );
    }
  } else if (tag && (preparedGlobals || globals)) {
    mainContent = (
      <DecafRenderer
        tag={tag}
        globals={rendererGlobals}
        onListen={handleEvent}
      />
    );
  }

  const renderInlineBlock = (): React.ReactNode => {
    if (!hasInlineSource) return null;
    if (typeof inlineContent === "string") {
      return (
        <div
          className={resolvedTheme.content}
          id="dcf-modal-content"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtmlContent(inlineContent),
          }}
        />
      );
    }
    if (inlineElement) {
      return (
        <div
          className={resolvedTheme.content}
          id="dcf-modal-content"
          ref={inlineHostRef}
        />
      );
    }
    return (
      <div className={resolvedTheme.content} id="dcf-modal-content">
        {inlineContent as React.ReactNode}
      </div>
    );
  };

  const hostClasses = [
    resolvedTheme.host,
    className,
    fullscreen ? "dcf-modal-fullscreen" : "",
    !borders ? "dcf-modal-no-borders" : "",
    expanded ? "dcf-fullscreen-expanded" : "",
    lightBox ? "dcf-modal-lightbox" : "",
    blank ? "dcf-modal-blank" : "",
    expandable ? "dcf-modal-expand" : "",
    !showHeader ? "dcf-modal-no-header" : "",
    headerTransparent ? "dcf-modal-header-transparent" : "",
    !title.length ? "dcf-modal-no-title" : "",
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const headerClasses = [
    resolvedTheme.panelHeader,
    !title.length || !borders || headerTransparent || lightBox || blank
      ? "dcf-modal-header-borderless"
      : "",
    lightBox ? "dcf-modal-header-solid" : "",
    lightBox || headerTransparent || blank
      ? blank
        ? "absolute top-2 right-2 z-10 flex justify-between border-0! bg-transparent! p-0!"
        : "absolute -top-[21px] left-0 right-[-15px] z-10 flex justify-between border-0! bg-transparent! p-0!"
      : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const titleClasses = [
    resolvedTheme.panelTitle,
    lightBox || headerTransparent || blank
      ? "rounded-lg bg-gray-200 px-3 py-1.5 text-gray-900! dark:bg-gray-800 dark:text-white!"
      : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const panelBodyClasses = [
    blank ? resolvedTheme.panelBodyBlank : resolvedTheme.panelBody,
    blank
      ? ""
      : lightBox || (headerTransparent && !title.length)
        ? "p-0!"
        : headerTransparent
          ? "pt-10!"
          : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const bodyClasses = [
    resolvedTheme.body,
    title.length ? "dcf-has-title" : "",
    lightBox || blank ? "dcf-modal-body-center" : "",
    blank ? "flex-1" : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const panelClasses = [
    blank ? resolvedTheme.panelBlank : resolvedTheme.panel,
    lightBox || headerTransparent ? "border-0! overflow-visible!" : "",
    lightBox && !blank ? "dcf-modal-panel-transparent" : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const closeExtraClass =
    lightBox || headerTransparent || blank
      ? "bg-gray-200! dark:bg-gray-700! dark:text-gray-100! h-(--dcf-control-height)! w-(--dcf-control-height)! p-0! rounded-lg! shadow-theme-xs!"
      : "";

  return (
    <IonModal
      id={uid}
      className={hostClasses}
      isOpen={open}
      backdropDismiss={effectiveOptions["backdropDismiss"] as boolean}
      showBackdrop={effectiveOptions["showBackdrop"] as boolean}
      animated={effectiveOptions["animated"] as boolean}
      canDismiss={effectiveOptions["canDismiss"] as boolean}
      ref={setIonRef as never}
      onWillDismiss={handleWillDismiss as never}
      onDidDismiss={handleDidDismiss as never}
    >
      <div className={blank ? resolvedTheme.centerBlank : resolvedTheme.center}>
        <section
          className={panelClasses}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title.length ? `${uid}-title` : undefined}
        >
          {showHeader ? (
            <div
              className={headerClasses}
              style={{
                backgroundColor:
                  lightBox && !blank
                    ? `var(--ion-color-${headerBackground})`
                    : "transparent",
              }}
            >
              {title.length ? (
                <h3
                  id={`${uid}-title`}
                  className={titleClasses}
                  dangerouslySetInnerHTML={{ __html: sanitizedTitle }}
                />
              ) : null}
              <div className={resolvedTheme.panelActions}>
                {expandable && !fullscreen ? (
                  <DecafButton
                    type="button"
                    fill="clear"
                    size="small"
                    className={resolvedTheme.expandButton}
                    ariaLabel={`${resolvedLocale}.buttons.${
                      expanded ? "collapse" : "expand"
                    }`}
                    onClick={handleExpandToggle}
                  >
                    <DecafIcon
                      color={iconColor}
                      name={expanded ? "ti-maximize-off" : "ti-maximize"}
                    />
                  </DecafButton>
                ) : null}
                {showCloseButton ? (
                  <DecafButton
                    type="button"
                    fill="clear"
                    color="dark"
                    size="small"
                    className={[
                      resolvedTheme.closeButton,
                      closeExtraClass,
                    ]
                      .filter(Boolean)
                      .join(" ")
                      .trim()}
                    ariaLabel={`${resolvedLocale}.buttons.close`}
                    onClick={() => void cancel()}
                  >
                    <DecafIcon name="ti-x" />
                  </DecafButton>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className={panelBodyClasses}>
            <section className={bodyClasses}>
              {!hasContentSource ? (
                <div className={resolvedTheme.loadingContainer}>
                  <DecafSpinner name="crescent" color="primary" />
                </div>
              ) : (
                <>
                  {hasInlineSource && inlineContentPosition === "top"
                    ? renderInlineBlock()
                    : null}
                  {mainContent}
                  {children}
                  {hasInlineSource && inlineContentPosition === "bottom"
                    ? renderInlineBlock()
                    : null}
                </>
              )}
            </section>
          </div>
        </section>
      </div>
    </IonModal>
  );
}
