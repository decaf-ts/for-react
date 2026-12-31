/**
 * @module tests/unit/components/animation.spec
 * @description Proves the DecafAnimation contract: config lists and guards, preset/size/speed/
 * direction class mapping, child classes, invalid fallbacks, enter/leave classes on the cloned
 * host, show-driven leave hold, mid-enter reversal and child prop preservation.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import {
  DecafAnimation,
  resolveAnimationClasses,
} from "../../../src/lib/directives/animation/DecafAnimation";
import {
  ANIMATION_CLASS_PREFIX,
  ANIMATION_CHILD_PREFIX,
  ANIMATION_DEFAULT_DIRECTION,
  ANIMATION_DEFAULT_PRESET,
  ANIMATION_DEFAULT_SIZE,
  ANIMATION_DEFAULT_SPEED,
  ANIMATION_DIRECTIONS,
  ANIMATION_DIRECTIONAL_PRESETS,
  ANIMATION_PRESETS,
  ANIMATION_REVERSE_CLASS,
  ANIMATION_SIZES,
  ANIMATION_SLIDE_PRESETS,
  ANIMATION_SPEEDS,
  animationChildClasses,
  animationClasses,
  isAnimationDirection,
  isAnimationPreset,
  isAnimationSize,
  isAnimationSpeed,
} from "../../../src/lib/directives/animation/config";

describe("animation config and DecafAnimation", () => {
  it("exports every preset, size, speed and direction with guards", () => {
    expect(ANIMATION_PRESETS).toEqual([
      "fade",
      "slide-top",
      "slide-bottom",
      "slide-left",
      "slide-right",
      "scale",
      "scale-up",
      "scale-down",
      "push",
      "pull",
    ]);
    expect(ANIMATION_SIZES).toEqual(["small", "medium", "full"]);
    expect(ANIMATION_SPEEDS).toEqual(["fast", "medium", "slow"]);
    expect(ANIMATION_DIRECTIONS).toEqual(["forward", "back"]);
    expect(ANIMATION_SLIDE_PRESETS).toEqual(["slide-top", "slide-bottom", "slide-left", "slide-right"]);
    expect(ANIMATION_DIRECTIONAL_PRESETS).toEqual(["push", "pull"]);
    for (const preset of ANIMATION_PRESETS) expect(isAnimationPreset(preset)).toBe(true);
    for (const size of ANIMATION_SIZES) expect(isAnimationSize(size)).toBe(true);
    for (const speed of ANIMATION_SPEEDS) expect(isAnimationSpeed(speed)).toBe(true);
    for (const direction of ANIMATION_DIRECTIONS) expect(isAnimationDirection(direction)).toBe(true);
    expect(isAnimationPreset("rise")).toBe(false);
    expect(isAnimationSize("large")).toBe(false);
    expect(isAnimationSpeed("slowest")).toBe(false);
    expect(isAnimationDirection("sideways")).toBe(false);
  });

  it("maps presets and child classes to dcf-animation class lists", () => {
    expect(ANIMATION_CLASS_PREFIX).toBe("dcf-animation");
    expect(ANIMATION_CHILD_PREFIX).toBe("dcf-animation-child");
    expect(ANIMATION_REVERSE_CLASS).toBe("dcf-animation-reverse");
    expect(animationClasses("fade", { speed: "fast" })).toEqual({
      enter: "dcf-animation-fade dcf-animation-fast",
      leave: "dcf-animation-fade dcf-animation-fast dcf-animation-reverse",
    });
    expect(animationClasses("slide-top", { size: "medium", speed: "slow" }).enter).toBe(
      "dcf-animation-slide-top-medium dcf-animation-slow"
    );
    expect(animationClasses("slide-left", { size: "full" }).leave).toBe(
      "dcf-animation-slide-left dcf-animation-medium dcf-animation-reverse"
    );
    expect(animationClasses("push", { direction: "back", speed: "fast" })).toEqual({
      enter: "dcf-animation-push-back dcf-animation-fast",
      leave: "dcf-animation-push-back-leave dcf-animation-fast",
    });
    expect(animationClasses("pull", { direction: "forward", speed: "slow" })).toEqual({
      enter: "dcf-animation-pull-forward dcf-animation-slow",
      leave: "dcf-animation-pull-forward-leave dcf-animation-slow",
    });
    expect(animationChildClasses("fade", { speed: "fast" })).toEqual({
      enter: "dcf-animation-child-fade dcf-animation-fast",
      leave: "dcf-animation-child-fade dcf-animation-fast dcf-animation-reverse",
    });
    expect(animationChildClasses("slide-bottom", { size: "medium" }).enter).toBe(
      "dcf-animation-child-slide-bottom-medium dcf-animation-medium"
    );
    expect(animationChildClasses("push", { direction: "back" }).leave).toBe(
      "dcf-animation-child-push-back-leave dcf-animation-medium"
    );
  });

  it("falls back to defaults for invalid runtime values", () => {
    expect(ANIMATION_DEFAULT_PRESET).toBe("fade");
    expect(ANIMATION_DEFAULT_SIZE).toBe("small");
    expect(ANIMATION_DEFAULT_SPEED).toBe("medium");
    expect(ANIMATION_DEFAULT_DIRECTION).toBe("forward");
    expect(
      animationClasses("slide-top", {
        size: "huge" as never,
        speed: "slowest" as never,
      })
    ).toEqual({
      enter: "dcf-animation-slide-top-small dcf-animation-medium",
      leave: "dcf-animation-slide-top-small dcf-animation-medium dcf-animation-reverse",
    });
    expect(animationClasses("push", { direction: "sideways" as never }).enter).toBe(
      "dcf-animation-push-forward dcf-animation-medium"
    );
  });

  it("resolves directive options with fallback default, leave speed and child classes", () => {
    expect(
      resolveAnimationClasses({
        preset: "",
        animationDefault: "scale",
        animationSpeed: "fast",
        animationLeaveSpeed: "slow",
        animationChild: "fade",
      })
    ).toEqual({
      enter: "dcf-animation-scale dcf-animation-fast dcf-animation-child-fade",
      leave:
        "dcf-animation-scale dcf-animation-slow dcf-animation-reverse dcf-animation-child-fade",
    });
    expect(
      resolveAnimationClasses({
        preset: "push",
        animationSpeed: "fast",
        animationLeaveSpeed: "slow",
      })
    ).toEqual({
      enter: "dcf-animation-push-forward dcf-animation-fast",
      leave: "dcf-animation-push-forward-leave dcf-animation-fast",
    });
    expect(
      resolveAnimationClasses({ preset: "bogus" as never, animationDefault: "bogus" as never })
    ).toEqual({
      enter: "dcf-animation-fade dcf-animation-medium",
      leave: "dcf-animation-fade dcf-animation-medium dcf-animation-reverse",
    });
    expect(
      resolveAnimationClasses({ preset: "fade", animationChild: "bogus" as never }).enter
    ).toBe("dcf-animation-fade dcf-animation-medium");
  });

  it("clones a single child as host with merged enter classes and className", () => {
    const { container } = render(
      <DecafAnimation preset="slide-top" animationSpeed="fast" className="extra">
        <div data-testid="target" className="box">Content</div>
      </DecafAnimation>
    );
    const host = container.querySelector('[data-testid="target"]') as HTMLElement;
    expect(container.firstElementChild).toBe(host);
    expect(host.className).toContain("box");
    expect(host.className).toContain("extra");
    expect(host.className).toContain("dcf-animation-slide-top-small");
    expect(host.className).toContain("dcf-animation-fast");
  });

  it("wraps a leaf child in a host so animationChild animates the child", () => {
    const { container } = render(
      <DecafAnimation preset="slide-top" animationSpeed="fast" animationChild="scale" className="extra">
        <div data-testid="target" className="box">Content</div>
      </DecafAnimation>
    );
    const host = container.firstElementChild as HTMLElement;
    const target = container.querySelector('[data-testid="target"]') as HTMLElement;
    expect(host).not.toBe(target);
    expect(host.tagName).toBe("DIV");
    expect(target.parentElement).toBe(host);
    expect(host.className).toContain("extra");
    expect(host.className).toContain("dcf-animation-slide-top-small");
    expect(host.className).toContain("dcf-animation-fast");
    expect(host.className).toContain("dcf-animation-child-scale");
    expect(target.className).toBe("box");
  });

  it("uses an element with direct children as host for animationChild (scrim and surface)", () => {
    const { container } = render(
      <DecafAnimation preset="fade" animationChild="scale">
        <div data-testid="host">
          <section data-testid="surface">Content</section>
        </div>
      </DecafAnimation>
    );
    const host = container.querySelector('[data-testid="host"]') as HTMLElement;
    const surface = container.querySelector('[data-testid="surface"]') as HTMLElement;
    expect(container.firstElementChild).toBe(host);
    expect(surface.parentElement).toBe(host);
    expect(host.className).toContain("dcf-animation-fade");
    expect(host.className).toContain("dcf-animation-child-scale");
    expect(surface.className).not.toContain("dcf-animation");
  });

  it("unmounts immediately on show false without Web Animations support", () => {
    const { container, rerender } = render(
      <DecafAnimation preset="fade" show>
        <div data-testid="target">Content</div>
      </DecafAnimation>
    );
    expect(container.querySelector('[data-testid="target"]')).toBeTruthy();
    rerender(
      <DecafAnimation preset="fade" show={false}>
        <div data-testid="target">Content</div>
      </DecafAnimation>
    );
    expect(container.querySelector('[data-testid="target"]')).toBeNull();
  });

  it("holds the host with leave classes while animating and unmounts on animationend", () => {
    const original = HTMLElement.prototype.getAnimations;
    HTMLElement.prototype.getAnimations = function getAnimations() {
      return [{ playState: "running" } as unknown as Animation];
    };
    try {
      const { container, rerender } = render(
        <DecafAnimation preset="fade" animationSpeed="fast" animationLeaveSpeed="slow" show>
          <div data-testid="target">Content</div>
        </DecafAnimation>
      );
      rerender(
        <DecafAnimation preset="fade" animationSpeed="fast" animationLeaveSpeed="slow" show={false}>
          <div data-testid="target">Content</div>
        </DecafAnimation>
      );
      const host = container.querySelector('[data-testid="target"]') as HTMLElement;
      expect(host).toBeTruthy();
      expect(host.className).toContain("dcf-animation-fade");
      expect(host.className).toContain("dcf-animation-slow");
      expect(host.className).toContain("dcf-animation-reverse");
      fireEvent.animationEnd(host);
      expect(container.querySelector('[data-testid="target"]')).toBeNull();
    } finally {
      HTMLElement.prototype.getAnimations = original;
    }
  });

  it("keeps the child on animationend during enter and preserves child handlers", () => {
    const onAnimationEnd = jest.fn();
    const { container } = render(
      <DecafAnimation preset="fade">
        <div data-testid="target" onAnimationEnd={onAnimationEnd}>Content</div>
      </DecafAnimation>
    );
    const host = container.querySelector('[data-testid="target"]') as HTMLElement;
    expect(host.className).toContain("dcf-animation-fade");
    fireEvent.animationEnd(host);
    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
    expect(host.className).not.toContain("dcf-animation-fade");
    expect(container.querySelector('[data-testid="target"]')).toBeTruthy();
  });

  it("ignores bubbled animationend from descendants and reverses leave", () => {
    const original = HTMLElement.prototype.getAnimations;
    HTMLElement.prototype.getAnimations = function getAnimations() {
      return [{ playState: "running" } as unknown as Animation];
    };
    try {
      const { container, rerender } = render(
        <DecafAnimation preset="fade" show>
          <div data-testid="target">
            <span data-testid="child">Child</span>
          </div>
        </DecafAnimation>
      );
      const host = container.querySelector('[data-testid="target"]') as HTMLElement;
      const child = container.querySelector('[data-testid="child"]') as HTMLElement;
      fireEvent.animationEnd(child);
      expect(host.className).toContain("dcf-animation-fade");
      rerender(
        <DecafAnimation preset="fade" show={false}>
          <div data-testid="target">
            <span data-testid="child">Child</span>
          </div>
        </DecafAnimation>
      );
      const leaving = container.querySelector('[data-testid="target"]') as HTMLElement;
      expect(leaving.className).toContain("dcf-animation-reverse");
      act(() => {
        rerender(
          <DecafAnimation preset="fade" show>
            <div data-testid="target">
              <span data-testid="child">Child</span>
            </div>
          </DecafAnimation>
        );
      });
      expect((container.querySelector('[data-testid="target"]') as HTMLElement).className).toContain(
        "dcf-animation-fade"
      );
      expect(
        (container.querySelector('[data-testid="target"]') as HTMLElement).className
      ).not.toContain("dcf-animation-reverse");
    } finally {
      HTMLElement.prototype.getAnimations = original;
    }
  });

  it("falls back to a span host without a single child element", () => {
    const { container } = render(
      <DecafAnimation preset="fade">Text</DecafAnimation>
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host.tagName).toBe("SPAN");
    expect(host.className).toContain("dcf-animation-fade");
  });
});
