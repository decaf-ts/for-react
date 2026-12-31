/**
 * @module lib/directives/animation
 * @description Enter and leave animations for elements mounted and removed by React control flow.
 * @summary Exposes {@link DecafAnimation}, the React counterpart of the for-angular
 * `[dcfAnimation]` directive. The single child element is cloned as the host and receives the
 * `dcf-animation-*` class lists of the resolved preset on enter and leave. `show` drives the
 * presence lifecycle (the React equivalent of the Angular `@if` block): when it turns false the
 * host keeps the leave classes until its animation ends, then unmounts.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ANIMATION_DEFAULT_DIRECTION,
  ANIMATION_DEFAULT_PRESET,
  ANIMATION_DEFAULT_SIZE,
  ANIMATION_DEFAULT_SPEED,
  ANIMATION_DIRECTIONAL_PRESETS,
  animationChildClasses,
  animationClasses,
  isAnimationDirection,
  isAnimationPreset,
  isAnimationSize,
  isAnimationSpeed,
} from "./config.js";
import type {
  AnimationDirection,
  AnimationPreset,
  AnimationSize,
  AnimationSpeed,
  IAnimationClasses,
} from "./config.js";

/**
 * @description Public props accepted by {@link DecafAnimation}.
 * @summary Keeps the for-angular animation directive input names and defaults (`dcfAnimation`
 * becomes `preset`); projected content becomes `children` and the element is cloned as the host.
 * @memberOf module:for-react
 */
export interface DecafAnimationProps {
  /** @description Requested preset; empty or invalid falls back to `animationDefault`. */
  preset?: AnimationPreset | "";
  /** @description Preset used when `preset` is empty or invalid; invalid falls back to `fade`. */
  animationDefault?: AnimationPreset;
  /** @description Size of the `slide-*` presets; invalid falls back to `small`. */
  animationSize?: AnimationSize;
  /** @description Enter animation speed; invalid falls back to `medium`. */
  animationSpeed?: AnimationSpeed;
  /** @description Leave animation speed; empty or invalid follows `animationSpeed`. */
  animationLeaveSpeed?: AnimationSpeed | "";
  /** @description Direction of `push` and `pull`; invalid falls back to `forward`. */
  animationDirection?: AnimationDirection;
  /** @description Preset played by the host's direct children (`> *`); empty adds none. */
  animationChild?: AnimationPreset | "";
  /** @description Whether the host is present; turning false plays the leave animation and unmounts; default `true`. */
  show?: boolean;
  /** @description Additional classes merged into the host class list. */
  className?: string;
  /** @description Single child element cloned as the host. */
  children?: React.ReactNode;
}

type AnimationPhase = "enter" | "idle" | "leave";

function mergeClasses(...lists: string[]): string {
  const tokens = lists.flatMap((list) => list.split(" ").filter(Boolean));
  return [...new Set(tokens)].join(" ");
}

/**
 * @description Resolves the enter and leave class lists of one animation configuration.
 * @summary Applies the same fallbacks and leave-speed rules as the for-angular directive: an
 * invalid preset falls back to `animationDefault` then `fade`, invalid options fall back to
 * their defaults, and `animationLeaveSpeed` is ignored by directional presets or when the
 * resolved preset or child is `push`/`pull`.
 * @param {DecafAnimationProps} props - Animation preset and option props.
 * @return {IAnimationClasses} The host and child class lists for enter and leave.
 * @function resolveAnimationClasses
 * @memberOf module:for-react
 */
export function resolveAnimationClasses(
  props: Pick<
    DecafAnimationProps,
    | "preset"
    | "animationDefault"
    | "animationSize"
    | "animationSpeed"
    | "animationLeaveSpeed"
    | "animationDirection"
    | "animationChild"
  >
): IAnimationClasses {
  const preset: AnimationPreset = isAnimationPreset(props.preset)
    ? props.preset
    : isAnimationPreset(props.animationDefault)
      ? props.animationDefault
      : ANIMATION_DEFAULT_PRESET;
  const size: AnimationSize = isAnimationSize(props.animationSize)
    ? props.animationSize
    : ANIMATION_DEFAULT_SIZE;
  const speed: AnimationSpeed = isAnimationSpeed(props.animationSpeed)
    ? props.animationSpeed
    : ANIMATION_DEFAULT_SPEED;
  const direction: AnimationDirection = isAnimationDirection(props.animationDirection)
    ? props.animationDirection
    : ANIMATION_DEFAULT_DIRECTION;
  const options = { size, speed, direction };
  const child = isAnimationPreset(props.animationChild) ? props.animationChild : null;
  const directional = [preset, child].some(
    (key) => key && ANIMATION_DIRECTIONAL_PRESETS.includes(key)
  );
  const leaveSpeed = props.animationLeaveSpeed;
  const leaveOptions =
    !directional && isAnimationSpeed(leaveSpeed)
      ? { ...options, speed: leaveSpeed }
      : options;
  const host = {
    enter: animationClasses(preset, options).enter,
    leave: animationClasses(preset, leaveOptions).leave,
  };
  if (!child) return host;
  return {
    enter: mergeClasses(host.enter, animationChildClasses(child, options).enter),
    leave: mergeClasses(host.leave, animationChildClasses(child, leaveOptions).leave),
  };
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  (ref as React.MutableRefObject<T | null>).current = value;
}

/**
 * @description Wraps a single child element and animates it on enter and leave.
 * @summary Clones the child as the host (or wraps a leaf child in a `div` host when
 * `animationChild` is set so the child is the animated direct child, matching Angular's
 * `[class*="dcf-animation-child-"] > *` selector), merges the resolved enter/leave
 * `dcf-animation-*` classes into the host class list, and holds the host in the DOM while the
 * leave animation plays when `show` turns false. The preset and options are resolved on every
 * render, so changing them while the host stays mounted affects the next enter or leave.
 * @param {DecafAnimationProps} props - Animation preset, options, presence and child props.
 * @returns {React.ReactElement | null} The cloned host element, or `null` while absent.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafAnimation preset="slide-bottom" animationSpeed="fast" show={open}>
 *   <section>Content</section>
 * </DecafAnimation>
 * ```
 */
export function DecafAnimation(props: DecafAnimationProps): React.ReactElement | null {
  const { show = true, className = "", children } = props;
  const [rendered, setRendered] = useState(show);
  const [phase, setPhase] = useState<AnimationPhase>(show ? "enter" : "idle");
  const wasShown = useRef(show);
  const hostRef = useRef<HTMLElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (show && !wasShown.current) {
      setRendered(true);
      setPhase("enter");
    } else if (!show && wasShown.current) {
      setPhase("leave");
    }
    wasShown.current = show;
  }, [show]);

  useEffect(() => {
    if (show || phase !== "leave") return;
    const element = hostRef.current;
    const animations =
      element && typeof element.getAnimations === "function"
        ? element.getAnimations()
        : [];
    if (!animations || animations.length === 0) {
      setRendered(false);
      setPhase("idle");
    }
  }, [show, phase]);

  const childArray = React.Children.toArray(children);
  const child =
    childArray.length === 1 && React.isValidElement(childArray[0])
      ? childArray[0]
      : null;
  const childRefHolder = useRef<React.Ref<HTMLElement> | undefined>(undefined);
  childRefHolder.current = child
    ? ((child.props as { ref?: React.Ref<HTMLElement> }).ref)
    : undefined;
  const mergedRef = useCallback((element: HTMLElement | null): void => {
    hostRef.current = element;
    assignRef(childRefHolder.current, element);
  }, []);
  const hostOnlyRef = useCallback((element: HTMLElement | null): void => {
    hostRef.current = element;
  }, []);
  const childAnimationEnd = child
    ? (child.props as { onAnimationEnd?: React.AnimationEventHandler<HTMLElement> })
        .onAnimationEnd
    : undefined;

  if (!rendered) return null;

  const resolved = resolveAnimationClasses(props);
  const activeClasses =
    phase === "leave" ? resolved.leave : phase === "enter" ? resolved.enter : "";

  const handleAnimationEnd = (
    event: React.AnimationEvent<HTMLElement>
  ): void => {
    childAnimationEnd?.(event);
    if (event.target !== event.currentTarget) return;
    if (phaseRef.current === "leave") {
      setRendered(false);
      setPhase("idle");
    } else if (phaseRef.current === "enter") {
      setPhase("idle");
    }
  };

  if (child) {
    const childElementChildren = React.Children.toArray(
      (child.props as { children?: React.ReactNode }).children
    );
    const wrapsForChildAnimation =
      isAnimationPreset(props.animationChild) &&
      !childElementChildren.some((entry) => React.isValidElement(entry));
    if (wrapsForChildAnimation) {
      return (
        <div
          ref={hostOnlyRef}
          className={mergeClasses(className, activeClasses)}
          onAnimationEnd={handleAnimationEnd}
        >
          {child}
        </div>
      );
    }
    const childClassName =
      typeof (child.props as { className?: unknown }).className === "string"
        ? ((child.props as { className: string }).className)
        : "";
    return React.cloneElement(
      child as React.ReactElement<Record<string, unknown>>,
      {
        ref: mergedRef,
        className: mergeClasses(childClassName, className, activeClasses),
        onAnimationEnd: handleAnimationEnd,
      }
    );
  }

  return (
    <span
      ref={hostOnlyRef}
      className={mergeClasses(className, activeClasses)}
      onAnimationEnd={handleAnimationEnd}
    >
      {children}
    </span>
  );
}
