/**
 * @module lib/directives/tooltip
 * @description Standalone component that renders a top-layer tooltip bubble while hovered or
 * keyboard focused.
 * @summary Exposes {@link DecafTooltip}, the React counterpart of the for-angular
 * `[ngx-decaf-tooltip]` directive. It processes tooltip configuration or text strings, optionally
 * truncates visible host content, clones its single child element as the host (or renders a
 * `<span>` host carrying the visible text), and appends a `.dcf-tooltip` bubble inside the host
 * only while it is shown. The bubble is lifted to the top layer through the shared overlay-panel
 * helper. Host semantics are only written when the host has none of its own, and cleanup removes
 * only attributes the component wrote.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ITooltipConfig } from "../../engine/interfaces.js";
import { openOverlayPanel } from "../overlay-panel/overlay-panel.helpers.js";
import type { TooltipColor } from "../../shared/types.js";
import { mergeTheme, sanitizeHtml, type ThemeOverride } from "../../utils/helpers.js";
import type { ITooltipTheme } from "./config.js";
import { tooltipTheme } from "./config.js";

/** Module-wide counter backing rendered tooltip ids. */
let tooltipSequence = 0;

interface IResolvedTooltipOptions {
  text: string;
  truncate: boolean;
  limit: number;
  trail: string;
  position: "top" | "bottom" | "over";
  color: TooltipColor;
  announce: boolean;
}

interface IPendingBubble {
  text: string;
  placement: "top" | "bottom";
  color: TooltipColor;
  announce: boolean;
}

interface ITooltipState {
  host: HTMLElement | null;
  theme: ITooltipTheme;
  tooltipElement: HTMLSpanElement | null;
  tooltipCleanup: (() => void) | null;
  pendingBubble: IPendingBubble | null;
  dismissed: boolean;
  keyboardFocusInside: boolean;
  writtenRole: string | null;
  writtenLabel: string | null;
  writtenDescribedBy: string | null;
  previousDescribedBy: string | null;
  addedParentClass: boolean;
  pointerInside: boolean;
  focusInside: boolean;
  lastInputWasPointer: boolean;
}

function createTooltipState(): ITooltipState {
  return {
    host: null,
    theme: tooltipTheme,
    tooltipElement: null,
    tooltipCleanup: null,
    pendingBubble: null,
    dismissed: false,
    keyboardFocusInside: false,
    writtenRole: null,
    writtenLabel: null,
    writtenDescribedBy: null,
    previousDescribedBy: null,
    addedParentClass: false,
    pointerInside: false,
    focusInside: false,
    lastInputWasPointer: false,
  };
}

/**
 * @description Assigns a React ref value to either a callback or an object ref.
 * @param {React.Ref<T> | undefined} ref - Ref slot to update.
 * @param {T | null} value - Element value to store or forward.
 * @return {void}
 * @function assignRef
 * @memberOf module:for-react
 */
function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  (ref as React.MutableRefObject<T | null>).current = value;
}

/**
 * @description Strips markup and trims the raw tooltip text.
 * @param {unknown} raw - Raw text supplied through the options input.
 * @return {string} Plain trimmed text.
 * @function sanitizeText
 * @memberOf module:for-react
 */
function sanitizeText(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  return String(sanitizeHtml(String(raw)) ?? "").trim();
}

/**
 * @description Resolves the string or object options input with the for-angular defaults.
 * @param {string | ITooltipConfig} rawOptions - Raw component options.
 * @return {IResolvedTooltipOptions} The normalized options.
 * @function resolveOptions
 * @memberOf module:for-react
 */
function resolveOptions(rawOptions: string | ITooltipConfig): IResolvedTooltipOptions {
  const isString = typeof rawOptions === "string";
  const parsed: Partial<ITooltipConfig> =
    isString ? { text: rawOptions as string } : rawOptions || {};
  return {
    text: parsed.text ?? "",
    truncate: parsed.truncate ?? false,
    limit: parsed.limit ?? 30,
    trail: parsed.trail ?? "...",
    position: parsed.position ?? (isString ? "bottom" : "top"),
    color: parsed.color ?? "dark",
    announce: parsed.announce ?? true,
  };
}

function clearDismissed(state: ITooltipState): void {
  state.dismissed = false;
}

function sync(state: ITooltipState): void {
  const qualifies = state.pendingBubble !== null;
  const shown = qualifies && (state.pointerInside || state.keyboardFocusInside) && !state.dismissed;
  if (shown && !state.tooltipElement) {
    showBubble(state);
  } else if (!shown && state.tooltipElement) {
    removeBubble(state);
  }
}

function showBubble(state: ITooltipState): void {
  const bubble = state.pendingBubble;
  const element = state.host;
  if (!bubble || state.tooltipElement || !element) {
    return;
  }
  const tooltip = document.createElement("span");
  tooltip.classList.add("dcf-tooltip", `dcf-tooltip-${bubble.placement}`);
  for (const cls of state.theme.base.split(" ").filter(Boolean)) {
    tooltip.classList.add(cls);
  }
  for (const cls of state.theme.color[bubble.color].split(" ").filter(Boolean)) {
    tooltip.classList.add(cls);
  }
  const tooltipId = `dcf-tooltip-${tooltipSequence++}`;
  tooltip.setAttribute("id", tooltipId);
  // The balloon is exposed only as the host's description: aria-hidden keeps its text
  // out of a native host's content name while aria-describedby still resolves it.
  tooltip.setAttribute("aria-hidden", "true");
  if (bubble.announce) {
    const previous = element.getAttribute("aria-describedby");
    state.previousDescribedBy = previous && previous.trim().length > 0 ? previous : null;
    state.writtenDescribedBy = state.previousDescribedBy
      ? `${state.previousDescribedBy} ${tooltipId}`
      : tooltipId;
    element.setAttribute("aria-describedby", state.writtenDescribedBy);
  }
  tooltip.appendChild(document.createTextNode(bubble.text));
  element.appendChild(tooltip);
  state.tooltipElement = tooltip;
  state.tooltipCleanup = openOverlayPanel(tooltip, element, {
    align: "center",
    placement: bubble.placement,
    matchWidth: false,
    gap: 0,
    inheritColor: false,
    constrain: false,
    onPlace: (side, left, anchorRect) => {
      tooltip.classList.remove("dcf-tooltip-top", "dcf-tooltip-bottom");
      tooltip.classList.add(`dcf-tooltip-${side}`);
      const anchorCentre = anchorRect.left + anchorRect.width / 2;
      tooltip.style.setProperty("--dcf-tooltip-arrow", `${anchorCentre - left}px`);
    },
  });
}

function removeBubble(state: ITooltipState): void {
  const element = state.host;
  state.tooltipCleanup?.();
  state.tooltipCleanup = null;
  if (state.tooltipElement) {
    if (element && state.tooltipElement.parentNode === element) {
      element.removeChild(state.tooltipElement);
    }
    state.tooltipElement = null;
  }
  if (
    element &&
    state.writtenDescribedBy !== null &&
    element.getAttribute("aria-describedby") === state.writtenDescribedBy
  ) {
    if (state.previousDescribedBy === null) {
      element.removeAttribute("aria-describedby");
    } else {
      element.setAttribute("aria-describedby", state.previousDescribedBy);
    }
  }
  state.writtenDescribedBy = null;
  state.previousDescribedBy = null;
}

function cleanup(state: ITooltipState): void {
  const element = state.host;
  removeBubble(state);
  state.pendingBubble = null;
  if (!element) {
    state.writtenRole = null;
    state.writtenLabel = null;
    state.addedParentClass = false;
    return;
  }
  if (state.writtenRole !== null && element.getAttribute("role") === state.writtenRole) {
    element.removeAttribute("role");
  }
  if (state.writtenLabel !== null && element.getAttribute("aria-label") === state.writtenLabel) {
    element.removeAttribute("aria-label");
  }
  if (state.addedParentClass) {
    element.classList.remove("dcf-tooltip-parent");
  }
  state.writtenRole = null;
  state.writtenLabel = null;
  state.addedParentClass = false;
}

function hostKeepsItsSemantics(element: HTMLElement): boolean {
  const role = element.getAttribute("role");
  if (role && role.trim().length > 0) {
    return true;
  }
  for (const attribute of ["aria-label", "aria-labelledby", "title"]) {
    const value = element.getAttribute(attribute);
    if (value && value.trim().length > 0) {
      return true;
    }
  }
  if (!["DIV", "SPAN", "I"].includes(element.tagName)) {
    return true;
  }
  if (
    element.querySelector(
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) !== null
  ) {
    return true;
  }
  return Array.from(element.querySelectorAll("*")).some(
    (child) => child.tagName.includes("-") && !child.closest('[aria-hidden="true"]')
  );
}

function applyHostSemantics(state: ITooltipState, element: HTMLElement, value: string): void {
  if (hostKeepsItsSemantics(element)) {
    return;
  }
  state.writtenRole = "img";
  state.writtenLabel = value;
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", value);
}

function formControlHasName(element: HTMLElement): boolean {
  if (element.tagName === "INPUT") {
    const type = (element.getAttribute("type") ?? "text").toLowerCase();
    if (
      ["submit", "button", "reset"].includes(type) &&
      (element.getAttribute("value") ?? "").trim().length > 0
    ) {
      return true;
    }
    if (type === "image" && (element.getAttribute("alt") ?? "").trim().length > 0) {
      return true;
    }
  }
  const label = element.closest("label");
  if (label && (label.textContent ?? "").trim().length > 0) {
    return true;
  }
  const id = element.getAttribute("id");
  if (!id) {
    return false;
  }
  const root = element.getRootNode() as ParentNode;
  if (typeof root?.querySelectorAll !== "function") {
    return false;
  }
  return Array.from(root.querySelectorAll("label[for]")).some(
    (candidate) =>
      candidate.getAttribute("for") === id && (candidate.textContent ?? "").trim().length > 0
  );
}

function controlHasName(control: Element): boolean {
  for (const attribute of ["aria-label", "aria-labelledby", "title"]) {
    if ((control.getAttribute(attribute) ?? "").trim().length > 0) {
      return true;
    }
  }
  if (control.tagName === "IMG" && (control.getAttribute("alt") ?? "").trim().length > 0) {
    return true;
  }
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(control.tagName)) {
    if ((control.getAttribute("placeholder") ?? "").trim().length > 0) {
      return true;
    }
    return formControlHasName(control as HTMLElement);
  }
  if ((control.textContent ?? "").trim().length > 0) {
    return true;
  }
  return (
    control.querySelector(
      '[aria-label], [aria-labelledby], [title], img[alt]:not([alt=""]), svg title'
    ) !== null
  );
}

function nameNamelessHost(state: ITooltipState, element: HTMLElement, value: string): void {
  const tag = element.tagName;
  const isIcon = tag === "ION-ICON" || tag === "NGX-DECAF-ICON";
  const isIonic = tag.startsWith("ION-") && !isIcon;
  const isFormControl = /^(INPUT|SELECT|TEXTAREA)$/.test(tag);
  const isNativeControl = /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(tag);
  const role = element.getAttribute("role")?.trim();
  if (
    ["TD", "TH", "SUMMARY"].includes(tag) ||
    ["none", "presentation", "generic"].includes(role ?? "") ||
    ["aria-label", "aria-labelledby", "title", "alt"].some((name) => element.hasAttribute(name)) ||
    ((isFormControl || tag.startsWith("ION-")) &&
      (element.getAttribute("placeholder") ?? "").trim().length > 0) ||
    (tag.startsWith("ION-") && (element.getAttribute("label") ?? "").trim().length > 0)
  ) {
    return;
  }
  const content = element.cloneNode(true) as HTMLElement;
  content.querySelectorAll('.dcf-tooltip, [aria-hidden="true"]').forEach((node) => node.remove());
  const labelled = '[aria-label], [aria-labelledby], [title], img[alt]:not([alt=""]), svg title';
  if (!isFormControl && (content.textContent?.trim() || content.querySelector(labelled))) {
    return;
  }
  if (isFormControl && formControlHasName(element)) {
    return;
  }
  if (isNativeControl || isIonic) {
    state.writtenLabel = value;
    element.setAttribute("aria-label", value);
    return;
  }
  const interactive = Array.from(
    element.querySelectorAll(
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter(
    (node) => !node.closest(".dcf-tooltip") && !node.closest('[aria-hidden="true"]')
  );
  const controls = interactive.filter((node) =>
    /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(node.tagName)
  );
  if (!isIcon) {
    if (controls.length > 0 && controls.every((control) => controlHasName(control))) {
      return;
    }
    if (controls.length === 0 && interactive.length > 0) {
      return;
    }
  }
  const holdsControl = interactive.length > 0;
  const opaque =
    holdsControl ||
    (tag.includes("-") && !isIcon) ||
    Array.from(content.querySelectorAll("*")).some(
      (child) => child.tagName.includes("-") && !/^(ION|NGX-DECAF)-ICON$/.test(child.tagName)
    );
  if (!role) {
    if (opaque) {
      state.writtenRole = "group";
    } else if (isIcon || /^(DIV|SPAN|I|P|ABBR|B|EM|STRONG|SMALL|SUB|SUP)$/.test(tag)) {
      state.writtenRole = "img";
    }
    if (state.writtenRole) {
      element.setAttribute("role", state.writtenRole);
    }
  }
  state.writtenLabel = value;
  element.setAttribute("aria-label", value);
}

function updateTooltip(
  state: ITooltipState,
  resolved: IResolvedTooltipOptions,
  theme: ITooltipTheme
): void {
  cleanup(state);
  state.theme = theme;
  const element = state.host;
  if (!element) {
    return;
  }
  const rawText = resolved.text == null ? "" : String(resolved.text);
  if (rawText.trim().length > 0) {
    const value = sanitizeText(rawText);
    if (value.length === 0) {
      sync(state);
      return;
    }
    const limit = resolved.limit;
    if (value.length > limit) {
      const announce = resolved.announce !== false;
      state.pendingBubble = {
        text: value,
        placement: resolved.position === "bottom" ? "bottom" : "top",
        color: resolved.color,
        announce,
      };
      if (announce) {
        applyHostSemantics(state, element, value);
      }
      if (!element.classList.contains("dcf-tooltip-parent")) {
        element.classList.add("dcf-tooltip-parent");
        state.addedParentClass = true;
      }
    }
    if (resolved.announce !== false && state.writtenLabel === null) {
      nameNamelessHost(state, element, value);
    }
  }
  sync(state);
}

/**
 * @description Public props accepted by {@link DecafTooltip}.
 * @summary Keeps the for-angular tooltip input names and defaults; projected content becomes
 * `children` (its single child element is cloned as the host) and the React 19 `ref` prop
 * attaches to the host element.
 * @memberOf module:for-react
 */
export interface DecafTooltipProps {
  /** @description Tooltip configuration object or plain string label; default `{ text: "" }`. */
  options?: string | ITooltipConfig;
  /** @description Additional classes merged into the host class list. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Consumer theme override merged one level deep over {@link tooltipTheme}. */
  theme?: ThemeOverride<ITooltipTheme>;
  /** @description React 19 ref attached to the host element. */
  ref?: React.Ref<HTMLElement>;
  /** @description Single child element cloned as the host; without it a span host carries the visible text. */
  children?: React.ReactNode;
}

/**
 * @description Hover/focus tooltip bubble rendered inside its host element.
 * @summary Resolves the string or object options with the for-angular defaults, strips markup
 * from the text, shows a top-layer `.dcf-tooltip` bubble only when the sanitized text exceeds
 * `limit` (`0` always for non-empty text) while the pointer or keyboard focus is inside and the
 * bubble was not dismissed with Escape, optionally truncates the host visible content, and ports
 * the for-angular host naming and `aria-describedby` semantics. Cleanup removes only the values
 * the component wrote.
 * @param {DecafTooltipProps} props - Tooltip options, styling, theme and host element props.
 * @returns {React.ReactElement} The cloned child element or the span host.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafTooltip options={{ text: "Helpful explanation exceeding thirty characters", color: "info" }}>
 *   <span tabIndex={0}>?</span>
 * </DecafTooltip>
 * ```
 */
export function DecafTooltip({
  options = { text: "" },
  className,
  theme,
  ref,
  children,
}: DecafTooltipProps): React.ReactElement {
  const resolvedTheme = mergeTheme<ITooltipTheme>(tooltipTheme, theme);
  const resolved = resolveOptions(options);
  const sanitized = sanitizeText(resolved.text);
  const qualifies = sanitized.length > resolved.limit;
  const truncatedVisible =
    resolved.truncate && qualifies
      ? `${sanitized.substring(0, resolved.limit)}${resolved.trail}`
      : null;

  const [host, setHost] = useState<HTMLElement | null>(null);
  const stateRef = useRef<ITooltipState | null>(null);
  if (!stateRef.current) stateRef.current = createTooltipState();
  const state = stateRef.current;

  const childArray = React.Children.toArray(children);
  const child =
    childArray.length === 1 && React.isValidElement(childArray[0])
      ? childArray[0]
      : null;

  const componentRefHolder = useRef(ref);
  componentRefHolder.current = ref;
  const childRefHolder = useRef<React.Ref<HTMLElement> | undefined>(undefined);
  childRefHolder.current = child
    ? ((child.props as { ref?: React.Ref<HTMLElement> }).ref)
    : undefined;

  const mergedRef = useCallback(
    (element: HTMLElement | null): void => {
      setHost((previous) => (previous === element ? previous : element));
      assignRef(componentRefHolder.current, element);
      assignRef(childRefHolder.current, element);
    },
    []
  );

  useEffect(() => {
    if (!host || typeof document === "undefined") return;
    state.host = host;
    const onKeydown = (event: KeyboardEvent): void => {
      state.lastInputWasPointer = false;
      if (
        (event.key === "Escape" || event.key === "Esc") &&
        state.tooltipElement &&
        (state.pointerInside || state.focusInside)
      ) {
        state.dismissed = true;
        sync(state);
      }
    };
    const onPointerDown = (): void => {
      state.lastInputWasPointer = true;
    };
    const onPointerEnter = (): void => {
      state.pointerInside = true;
      sync(state);
    };
    const onPointerLeave = (): void => {
      state.pointerInside = false;
      if (!state.keyboardFocusInside) {
        clearDismissed(state);
      }
      sync(state);
    };
    const onFocusIn = (): void => {
      if (!state.focusInside) {
        clearDismissed(state);
      }
      state.focusInside = true;
      if (!state.lastInputWasPointer) {
        state.keyboardFocusInside = true;
      }
      sync(state);
    };
    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget as Node | null;
      if (!next || !host.contains(next)) {
        state.focusInside = false;
        state.keyboardFocusInside = false;
        if (!state.pointerInside) {
          clearDismissed(state);
        }
        sync(state);
      }
    };
    host.addEventListener("keydown", onKeydown);
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("mouseenter", onPointerEnter);
    host.addEventListener("mouseleave", onPointerLeave);
    host.addEventListener("focusin", onFocusIn);
    host.addEventListener("focusout", onFocusOut);
    return () => {
      host.removeEventListener("keydown", onKeydown);
      document.removeEventListener("keydown", onKeydown);
      document.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("mouseenter", onPointerEnter);
      host.removeEventListener("mouseleave", onPointerLeave);
      host.removeEventListener("focusin", onFocusIn);
      host.removeEventListener("focusout", onFocusOut);
      cleanup(state);
      state.host = null;
    };
  }, [host, state]);

  useEffect(() => {
    if (!host) return;
    updateTooltip(state, resolved, resolvedTheme);
  }, [
    host,
    resolved.text,
    resolved.truncate,
    resolved.limit,
    resolved.trail,
    resolved.position,
    resolved.color,
    resolved.announce,
    theme,
  ]);

  if (child) {
    const childProps = child.props as { className?: string };
    const mergedClass = [
      typeof childProps.className === "string" ? childProps.className : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ");
    return React.cloneElement(
      child as React.ReactElement<Record<string, unknown>>,
      {
        ...(mergedClass ? { className: mergedClass } : {}),
        ...(truncatedVisible !== null ? { children: truncatedVisible } : {}),
        ref: mergedRef,
      }
    );
  }

  return (
    <span ref={mergedRef} className={className || undefined}>
      {truncatedVisible ?? sanitized}
    </span>
  );
}
