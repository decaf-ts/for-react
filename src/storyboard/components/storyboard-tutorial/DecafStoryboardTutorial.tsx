/**
 * @module module:storyboard/components/storyboard-tutorial/DecafStoryboardTutorial
 * @description Game-style scripted storyboard tutorial component.
 * @summary `DecafStoryboardTutorial` (registered as `ngx-decaf-storyboard-tutorial`)
 * drives a {@link StoryboardTutorialScenario}: it renders the active step's pluggable
 * focus and message strategies, blocks all page interaction except the step's whitelisted
 * selectors via a pointer-events overlay, portals the host to `document.body` while a
 * step runs, and delegates run state to the {@link StoryboardTutorialService} so
 * tutorials survive route navigation.
 */

import {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactElement,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate, type TranslateFn } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import {
  resolveTutorialCompletion,
  StoryboardTutorialActionDetector,
} from "./storyboard-tutorial.completion.js";
import { safeClosest, safeQuerySelector, safeQuerySelectorAll } from "./storyboard-tutorial.dom.js";
import { FadeFocusStrategy } from "./storyboard-tutorial.focus.js";
import { BubbleMessageStrategy } from "./storyboard-tutorial.message.js";
import {
  StoryboardTutorialService,
  storyboardTutorialService,
  useStoryboardTutorial,
} from "./storyboard-tutorial.service.js";
import {
  storyboardTutorialLabelsKey,
  storyboardTutorialTheme,
  type IStoryboardTutorialTheme,
} from "./theme.js";
import { TUTORIAL_WHITELIST_ATTRIBUTE } from "./storyboard-tutorial.types.js";
import type {
  StoryboardTutorialLabels,
  StoryboardTutorialScenario,
  StoryboardTutorialState,
  StoryboardTutorialStep,
  TutorialCompletionReason,
  TutorialContext,
  TutorialFocusContext,
  TutorialFocusStrategy,
  TutorialMessageContext,
  TutorialMessageStrategy,
  TutorialStatus,
} from "./storyboard-tutorial.types.js";

/**
 * @description Imperative handle exposed by {@link DecafStoryboardTutorial}.
 * @summary Matches the reference component methods so app code can drive the
 * tutorial through a React 19 `ref` without `forwardRef`.
 * @interface DecafStoryboardTutorialHandle
 * @memberOf module:storyboard/components/storyboard-tutorial/DecafStoryboardTutorial
 */
export interface DecafStoryboardTutorialHandle {
  /** Starts the bound scenario. */
  start(): void;
  /** Advances to the next step. */
  next(): Promise<void>;
  /** Returns to the previous step. */
  previous(): void;
  /** Aborts the running tutorial. */
  abort(): void;
  /** Ends the running tutorial successfully. */
  end(): void;
  /** Requests completion of the active step using its completion policy. */
  complete(reason?: TutorialCompletionReason): Promise<boolean>;
}

/**
 * @description Props accepted by {@link DecafStoryboardTutorial}.
 * @summary Keeps the reference input names and defaults as controlled React props,
 * with the common React props (`className`, `locale`, `uid`, `refreshing`,
 * `enableDarkMode`, `theme`, `node`), an optional isolated `service` and callback
 * outputs mirrored to `node.emit`.
 * @interface DecafStoryboardTutorialProps
 * @template C the tutorial context type
 * @memberOf module:storyboard/components/storyboard-tutorial/DecafStoryboardTutorial
 */
export interface DecafStoryboardTutorialProps<C extends TutorialContext = TutorialContext> {
  /** The scenario to run; optional when a serialized run is triggered through the service. */
  scenario?: StoryboardTutorialScenario<C>;
  /** Starts the scenario automatically when nothing is running; default `false`. */
  autoStart?: boolean;
  /** Persists the run to sessionStorage for hard-reload survival; default `true`. */
  persist?: boolean;
  /** Default focus/attention strategy; scenario/step may override. */
  focusStrategy?: TutorialFocusStrategy<C>;
  /** Default instruction strategy; scenario/step may override. */
  messageStrategy?: TutorialMessageStrategy<C>;
  /** Additional classes appended to the merged root classes; default `""`. */
  className?: string;
  /** Current locale identifier forwarded to `useRgxBase`; default `""`. */
  locale?: string;
  /** Stable per-instance id; defaults to a sanitized React `useId` value. */
  uid?: string;
  /** Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** Whether the host follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** Consumer theme override merged one level deep over {@link storyboardTutorialTheme}. */
  theme?: ThemeOverride<IStoryboardTutorialTheme>;
  /** Optional engine node handle receiving the started/stepped/finished output events. */
  node?: IRgxNode;
  /** Optional isolated service; defaults to the module singleton. */
  service?: StoryboardTutorialService<C>;
  /** Called when a tutorial starts or resumes; emits `startedEvent`. */
  onStarted?: (state: StoryboardTutorialState<C>) => void;
  /** Called on every step transition; emits `steppedEvent`. */
  onStepped?: (state: StoryboardTutorialState<C>) => void;
  /** Called with the terminal status when the tutorial ends or is aborted; emits `finishedEvent`. */
  onFinished?: (status: TutorialStatus) => void;
  /** React 19 ref exposing the imperative handle. */
  ref?: Ref<DecafStoryboardTutorialHandle>;
}

const LABEL_KEYS: readonly (readonly [keyof StoryboardTutorialLabels, string])[] = [
  ["previous", "previous"],
  ["next", "next"],
  ["finish", "finish"],
  ["abort", "abort"],
  ["close", "close"],
  ["progress", "progress"],
  ["hintClick", "hint_click"],
  ["hintType", "hint_type"],
  ["hintDrag", "hint_drag"],
  ["hintPress", "hint_press"],
  ["hintPressKey", "hint_press_key"],
];

/** Resolves the labels for the active step from scenario/step overrides and the catalog. */
function resolveLabels<C extends TutorialContext>(
  step: StoryboardTutorialStep<C>,
  scenario: StoryboardTutorialScenario<C> | null | undefined,
  translate: TranslateFn
): StoryboardTutorialLabels {
  const merged: StoryboardTutorialLabels = {
    ...(scenario?.labels ?? {}),
    ...(step.labels ?? {}),
  };
  const resolved: StoryboardTutorialLabels = { ...merged };
  LABEL_KEYS.forEach(([member, slug]) => {
    if (resolved[member] !== undefined) return;
    const catalogKey = `${storyboardTutorialLabelsKey}.${slug}`;
    const translated = translate(catalogKey);
    if (translated !== catalogKey) resolved[member] = translated;
  });
  return resolved;
}

/** Resolves the whitelisted target elements for a step. */
function resolveTargets(whitelist: string[] | undefined, root: HTMLElement): HTMLElement[] {
  if (!whitelist?.length) return [];
  const document = root.ownerDocument;
  const targets: HTMLElement[] = [];
  whitelist.forEach((selector) => {
    safeQuerySelectorAll(document, selector).forEach((element) => {
      if (element instanceof HTMLElement && !root.contains(element)) targets.push(element);
    });
  });
  return targets;
}

/** Resolves the message anchor for a step. */
function resolveAnchor<C extends TutorialContext>(
  step: StoryboardTutorialStep<C>,
  targets: HTMLElement[],
  root: HTMLElement
): HTMLElement | null {
  if (step.target) {
    const element = safeQuerySelector(root.ownerDocument, step.target);
    if (element instanceof HTMLElement) return element;
  }
  return targets[0] ?? null;
}

/** Sanitizes a React `useId` value into a CSS-friendly id. */
function sanitizeUid(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, "") || "decaf-storyboard-tutorial";
}

/**
 * @description React host for a scripted storyboard tutorial.
 * @summary Binds `scenario` to the service, renders the active step through its
 * focus/message strategies, blocks page interaction except the step's whitelisted
 * targets, portals the host to `document.body` while running, traps and restores
 * focus, resolves labels/hints from the `component.storyboard_tutorial.*` catalog,
 * follows language and dark-palette changes, emits lifecycle callbacks plus
 * `node.emit` outputs and exposes the imperative handle through a React 19 ref.
 * @template C the tutorial context type
 * @param {DecafStoryboardTutorialProps<C>} props - Tutorial host props.
 * @returns {ReactElement} The tutorial host element (portaled while running).
 * @function DecafStoryboardTutorial
 * @memberOf module:for-react.storyboard
 */
export function DecafStoryboardTutorial<C extends TutorialContext = TutorialContext>(
  props: DecafStoryboardTutorialProps<C>
): ReactElement {
  const {
    scenario,
    autoStart = false,
    persist = true,
    className = "",
    locale = "",
    uid,
    refreshing = false,
    enableDarkMode = true,
    theme,
    node,
    service,
    ref,
  } = props;

  const activeService =
    service ??
    (storyboardTutorialService as unknown as StoryboardTutorialService<C>);

  const snapshot = useStoryboardTutorial(activeService);
  const running =
    snapshot.status === "running" && !!snapshot.state?.steps[0];

  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    locale,
    enableDarkMode,
    name: "DecafStoryboardTutorial",
  });

  const mergedTheme = useMemo(
    () => mergeTheme(storyboardTutorialTheme, theme),
    [theme]
  );

  const generatedUid = sanitizeUid(useId());
  const resolvedUid = uid || generatedUid;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const messageHostRef = useRef<HTMLDivElement | null>(null);

  const defaultFocus = useMemo(() => new FadeFocusStrategy<C>(), []);
  const defaultMessage = useMemo(() => new BubbleMessageStrategy<C>(), []);
  const actionDetector = useMemo(
    () => new StoryboardTutorialActionDetector<C>(),
    []
  );

  const appliedFocus = useRef<
    | { strategy: TutorialFocusStrategy<C>; context: TutorialFocusContext<C> }
    | undefined
  >(undefined);
  const appliedMessage = useRef<
    | {
        strategy: TutorialMessageStrategy<C>;
        context: TutorialMessageContext<C>;
      }
    | undefined
  >(undefined);
  const originalTargetStyles = useRef(new Map<HTMLElement, string>());
  const activeTargets = useRef<HTMLElement[]>([]);
  const scrollDocument = useRef<Document | null>(null);
  const lastStepId = useRef<string | null>(null);
  const lastFocusedElement = useRef<HTMLElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const themeRef = useRef(mergedTheme);
  themeRef.current = mergedTheme;
  const translateRef = useRef(translate);
  translateRef.current = translate;
  const serviceRef = useRef(activeService);
  serviceRef.current = activeService;

  const updateOverlayClipPath = (overlay: HTMLElement | null, targets: HTMLElement[]): void => {
    if (!overlay) return;
    const rects = targets
      .map((target) => target.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0);
    if (!rects.length) {
      overlay.style.clipPath = "";
      return;
    }
    const holes = rects
      .map(
        (rect) =>
          `${rect.left}px ${rect.top}px, ${rect.right}px ${rect.top}px, ${rect.right}px ${rect.bottom}px, ${rect.left}px ${rect.bottom}px, ${rect.left}px ${rect.top}px`
      )
      .join(", ");
    overlay.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${holes})`;
  };

  const handleDocumentScroll = (): void => {
    updateOverlayClipPath(overlayRef.current, activeTargets.current);
  };

  const stopScrollTracking = (): void => {
    if (!scrollDocument.current) return;
    scrollDocument.current.removeEventListener("scroll", handleDocumentScroll, true);
    scrollDocument.current = null;
  };

  const trackScroll = (document: Document): void => {
    if (scrollDocument.current === document) return;
    stopScrollTracking();
    scrollDocument.current = document;
    document.addEventListener("scroll", handleDocumentScroll, true);
  };

  const clearInteractionBlock = (overlay: HTMLElement | null | undefined): void => {
    if (overlay) overlay.style.clipPath = "";
    activeTargets.current = [];
    originalTargetStyles.current.forEach((pointerEvents, target) => {
      target.removeAttribute(TUTORIAL_WHITELIST_ATTRIBUTE);
      target.style.pointerEvents = pointerEvents;
    });
    originalTargetStyles.current.clear();
  };

  const clearStrategies = (): void => {
    actionDetector.disarm();
    const appliedF = appliedFocus.current;
    const appliedM = appliedMessage.current;
    appliedFocus.current = undefined;
    appliedMessage.current = undefined;
    let firstError: unknown;
    if (appliedF) {
      try {
        appliedF.strategy.clear(appliedF.context);
      } catch (error) {
        firstError = error;
      }
    }
    if (appliedM) {
      try {
        appliedM.strategy.clear(appliedM.context);
      } catch (error) {
        firstError = firstError ?? error;
      }
    }
    if (firstError !== undefined) throw firstError;
  };

  const teardown = (): void => {
    let strategyError: unknown;
    stopScrollTracking();
    try {
      clearStrategies();
    } catch (error) {
      strategyError = error;
    }
    try {
      clearInteractionBlock(overlayRef.current);
    } finally {
      const root = rootRef.current;
      if (root) root.classList.remove(...themeRef.current.active.split(/\s+/));
    }
    if (strategyError !== undefined) throw strategyError;
  };

  const restoreFocus = (): void => {
    const opener = lastFocusedElement.current;
    lastFocusedElement.current = null;
    if (opener?.isConnected) opener.focus();
  };

  const renderStep = (state: StoryboardTutorialState<C> | null): void => {
    const overlay = overlayRef.current;
    const messageHost = messageHostRef.current;
    const root = rootRef.current;
    const resolvedTheme = themeRef.current;
    if (!overlay || !messageHost || !root) return;

    const isRunning = !!state && state.status === "running" && !!state.steps[0];
    if (!isRunning) {
      const wasRunning = lastStepId.current !== null;
      teardown();
      lastStepId.current = null;
      if (wasRunning) {
        restoreFocus();
        const status = serviceRef.current.status;
        propsRef.current.onFinished?.(status);
        propsRef.current.node?.emit("finishedEvent", status);
      }
      return;
    }

    try {
      const document = root.ownerDocument;
      if (
        lastStepId.current === null &&
        !lastFocusedElement.current
      ) {
        const active = document.activeElement;
        lastFocusedElement.current = active instanceof HTMLElement ? active : null;
      }

      const step = state.steps[0];
      root.classList.add(...resolvedTheme.active.split(/\s+/));

      clearStrategies();
      const targets = resolveTargets(step.whitelist, root);
      targets.forEach((target) => {
        if (!originalTargetStyles.current.has(target)) {
          originalTargetStyles.current.set(target, target.style.pointerEvents);
        }
        target.setAttribute(TUTORIAL_WHITELIST_ATTRIBUTE, "true");
        target.style.pointerEvents = "auto";
      });
      activeTargets.current = targets;
      updateOverlayClipPath(overlay, targets);
      trackScroll(document);

      const currentService = serviceRef.current;
      const scenarioProp = propsRef.current.scenario;
      const runningScenario = currentService.runningScenario ?? scenarioProp ?? null;
      const focus =
        step.focus ??
        runningScenario?.focus ??
        propsRef.current.focusStrategy ??
        defaultFocus;
      const message =
        step.message ??
        runningScenario?.message ??
        propsRef.current.messageStrategy ??
        defaultMessage;
      const completion = resolveTutorialCompletion(step, runningScenario ?? undefined);

      const labels = resolveLabels(step, runningScenario, translateRef.current);
      const anchor = resolveAnchor(step, targets, root);

      const focusContext: TutorialFocusContext<C> = {
        step,
        state,
        targets,
        anchor,
        overlay,
        root,
        labels,
        theme: resolvedTheme,
      };
      appliedFocus.current = { strategy: focus, context: focusContext };
      focus.apply(focusContext);

      const messageContext: TutorialMessageContext<C> = {
        step,
        state,
        targets,
        anchor,
        container: messageHost,
        controls: currentService.controls,
        labels,
        completion,
        theme: resolvedTheme,
      };
      appliedMessage.current = { strategy: message, context: messageContext };
      message.render(messageContext);

      if (completion?.action) {
        actionDetector.arm({
          step,
          config: completion.action,
          controls: currentService.controls,
          root,
          document,
        });
      }

      if (step.id !== lastStepId.current) {
        if (lastStepId.current === null) {
          propsRef.current.onStarted?.(state);
          propsRef.current.node?.emit("startedEvent", state);
        } else {
          propsRef.current.onStepped?.(state);
          propsRef.current.node?.emit("steppedEvent", state);
        }
        lastStepId.current = step.id;
      }
    } catch (error) {
      try {
        teardown();
      } catch {
        // Preserve the original render error after best-effort visual teardown.
      }
      throw error;
    }
  };

  // Bind the scenario to the service whenever it changes.
  useEffect(() => {
    if (!scenario) return;
    activeService.bind(scenario, { persist, autoStart });
  }, [activeService, scenario, persist, autoStart]);

  // Paint or tear down the active step on every snapshot, label or theme change.
  useEffect(() => {
    renderStep(snapshot.state as StoryboardTutorialState<C> | null);
  }, [snapshot, translate, mergedTheme]);

  // Block keydown outside the host and whitelisted targets while a step runs.
  useEffect(() => {
    if (!running) return;
    const ownerDoc: Document | null =
      rootRef.current?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
    if (!ownerDoc) return;
    const onKeydown = (event: KeyboardEvent): void => {
      if (!serviceRef.current.isRunning) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const root = rootRef.current;
      if (root?.contains(target)) return;
      if (safeClosest(target, `[${TUTORIAL_WHITELIST_ATTRIBUTE}]`)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    ownerDoc.addEventListener("keydown", onKeydown);
    return () => ownerDoc.removeEventListener("keydown", onKeydown);
  }, [running]);

  // Realign overlay holes on window resize while a step runs.
  useEffect(() => {
    if (!running || typeof window === "undefined") return;
    const onResize = (): void => {
      updateOverlayClipPath(overlayRef.current, activeTargets.current);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [running]);

  // Tear down visuals and restore focus on unmount while keeping the run alive.
  useEffect(
    () => () => {
      try {
        teardown();
      } catch {
        // Best-effort visual teardown on unmount.
      }
      restoreFocus();
    },
    []
  );

  useImperativeHandle<DecafStoryboardTutorialHandle, DecafStoryboardTutorialHandle>(
    ref,
    () => ({
      start(): void {
        const target = propsRef.current.scenario ?? serviceRef.current.runningScenario;
        if (!target) return;
        serviceRef.current.start(target);
      },
      async next(): Promise<void> {
        await serviceRef.current.next();
      },
      previous(): void {
        serviceRef.current.previous();
      },
      abort(): void {
        serviceRef.current.abort();
      },
      end(): void {
        serviceRef.current.end();
      },
      complete(reason?: TutorialCompletionReason): Promise<boolean> {
        return serviceRef.current.complete(reason);
      },
    }),
    []
  );

  const rootClassName = [
    mergedTheme.root,
    running ? mergedTheme.active : "",
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  const hostElement = (
    <div
      ref={rootRef}
      id={resolvedUid}
      className={rootClassName}
      aria-hidden={running ? undefined : true}
      data-refreshing={refreshing ? "true" : undefined}
    >
      <div ref={overlayRef} className={mergedTheme.overlay} />
      <div ref={messageHostRef} className={mergedTheme.messageHost} />
    </div>
  );

  if (running && typeof document !== "undefined" && document.body) {
    return createPortal(hostElement, document.body);
  }
  return hostElement;
}
