/**
 * @module tests/unit/components/loading.spec
 * @description Proves the `DecafLoading` contract: closed rendering, overlay presentation with
 * spinner, message and traps, reserved-attribute filtering, status semantics, lifecycle
 * callbacks and promises, isOpen/ref toggling, concurrency guards, live message updates,
 * backdrop/Enter/Space dismissal, timeout role, transition and translucent treatment,
 * keyboard close, dark palette class and theme overrides.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafLoading,
  type DecafLoadingHandle,
  type DecafLoadingProps,
} from "../../../src/lib/components/loading/DecafLoading";
import { loadingTheme } from "../../../src/lib/components/loading/theme";

const originalCache = I18nLoader.cache;

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function renderLoading(
  props: DecafLoadingProps = {},
  translate = new RgxTranslateService("en", "en"),
  media?: RgxMediaService
) {
  const result = render(
    <RgxServicesProvider translateService={translate} mediaService={media}>
      <DecafLoading {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafLoadingProps = {}) =>
    result.rerender(
      <RgxServicesProvider translateService={translate} mediaService={media}>
        <DecafLoading {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

describe("DecafLoading", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.loading.loading": "Loading overlay...",
        "component.loading.dismiss": "Dismiss loading",
        "component.spinner.loading": "Spinner loading...",
      },
      pt: {
        "component.loading.loading": "Carregando sobreposição...",
        "component.loading.dismiss": "Fechar o carregamento",
        "component.spinner.loading": "Carregando...",
      },
    };
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders nothing while isOpen is false", () => {
    const { container } = renderLoading({ isOpen: false });
    expect(container.innerHTML).toBe("");
  });

  it("presents the overlay on isOpen with the spinner message and aria-labelledby", () => {
    const { container } = renderLoading({
      isOpen: true,
      message: "Loading records",
      overlayIndex: 3,
    });
    const overlay = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(overlay).toBeTruthy();
    expect(overlay.getAttribute("aria-modal")).toBe("true");
    expect(overlay.getAttribute("tabindex")).toBe("-1");
    expect(overlay.getAttribute("aria-labelledby")).toBe("loading-3-msg");
    expect(container.querySelector(".dcf-loading-spinner")).toBeTruthy();
    expect(container.querySelector(".dcf-loading-spinner [role='status']")).toBeTruthy();
    const message = container.querySelector(".dcf-loading-content") as HTMLElement;
    expect(message).toBeTruthy();
    expect(message.textContent).toContain("Loading records");
    expect(message.getAttribute("id")).toBe("loading-3-msg");
    expect(container.querySelectorAll(".dcf-loading-trap")).toHaveLength(2);
  });

  it("drops the spinner slot and the labelledby reference for spinner null and a blank message", () => {
    const { container } = renderLoading({
      isOpen: true,
      spinner: null,
      message: "   ",
      overlayIndex: 2,
    });
    const overlay = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(overlay).toBeTruthy();
    expect(container.querySelector(".dcf-loading-spinner")).toBeNull();
    expect(container.querySelector(".dcf-loading-content")).toBeNull();
    expect(overlay.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("omits the backdrop when showBackdrop is false", () => {
    const { container } = renderLoading({ isOpen: true, showBackdrop: false });
    expect(container.querySelector(".dcf-loading-backdrop")).toBeNull();
    expect(container.querySelector(".dcf-loading-wrapper")).toBeTruthy();
  });

  it("applies className and htmlAttributes to the root skipping reserved attributes", () => {
    const { container } = renderLoading({
      isOpen: true,
      className: "custom-a custom-b",
      htmlAttributes: {
        "data-test": "loading-overlay",
        class: "evil-class",
        id: "evil-id",
        style: { color: "red" },
      },
    });
    const overlay = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(overlay.classList.contains("custom-a")).toBe(true);
    expect(overlay.classList.contains("custom-b")).toBe(true);
    expect(overlay.getAttribute("data-test")).toBe("loading-overlay");
    expect(overlay.classList.contains("evil-class")).toBe(false);
    expect(overlay.id).not.toBe("evil-id");
    expect(overlay.style.color).not.toBe("red");
  });

  it("exposes status semantics role status aria-busy and the sr-only translated text", () => {
    const { container } = renderLoading({ isOpen: true, message: "Working" });
    const card = container.querySelector(".dcf-loading-wrapper") as HTMLElement;
    expect(card.getAttribute("role")).toBe("status");
    expect(card.getAttribute("aria-busy")).toBe("true");
    const hiddenFocusables = container.querySelectorAll(
      '[aria-hidden="true"][tabindex="0"]'
    );
    expect(hiddenFocusables).toHaveLength(0);
    const srOnly = Array.from(card.querySelectorAll(".sr-only")).pop() as HTMLElement;
    expect(srOnly.textContent).toBe("Loading overlay...");
  });

  it("emits the presentation lifecycle in order through the callbacks", async () => {
    const events: string[] = [];
    const onIsOpenChange = jest.fn();
    const ref = React.createRef<DecafLoadingHandle>();
    renderLoading({
      ref,
      isOpen: false,
      onWillPresent: () => events.push("willPresent"),
      onPresent: () => events.push("present"),
      onIsOpenChange,
    });
    await act(async () => {
      await ref.current!.present();
    });
    expect(events).toEqual(["willPresent", "present"]);
    expect(onIsOpenChange).toHaveBeenCalledWith(true);
  });

  it("dismisses with the detail resolves didDismiss and writes isOpen false", async () => {
    const events: string[] = [];
    const onIsOpenChange = jest.fn();
    const ref = React.createRef<DecafLoadingHandle>();
    const { container, rerender } = renderLoading({
      ref,
      isOpen: true,
      onWillDismiss: (detail) => events.push(`willDismiss:${detail.role}`),
      onDidDismiss: (detail) => events.push(`didDismiss:${detail.role}`),
      onIsOpenChange,
    });
    const dismissedPromise = ref.current!.didDismiss();
    let dismissed = false;
    await act(async () => {
      dismissed = await ref.current!.dismiss(undefined, "cancel");
    });
    expect(dismissed).toBe(true);
    expect(events).toEqual(["willDismiss:cancel", "didDismiss:cancel"]);
    await expect(dismissedPromise).resolves.toEqual({
      data: undefined,
      role: "cancel",
    });
    expect(onIsOpenChange).toHaveBeenLastCalledWith(false);
    expect(container.querySelector(".dcf-loading-wrapper")).toBeNull();
    expect(await ref.current!.dismiss()).toBe(false);
    rerender({ ref, isOpen: false });
  });

  it("toggles presentation through isOpen and the ref handle", async () => {
    const ref = React.createRef<DecafLoadingHandle>();
    const { container, rerender } = renderLoading({ ref, isOpen: false });
    expect(container.querySelector(".dcf-loading-wrapper")).toBeNull();

    rerender({ ref, isOpen: true });
    expect(container.querySelector(".dcf-loading-wrapper")).toBeTruthy();

    rerender({ ref, isOpen: false });
    expect(container.querySelector(".dcf-loading-wrapper")).toBeNull();

    await act(async () => {
      await ref.current!.present();
    });
    expect(container.querySelector(".dcf-loading-wrapper")).toBeTruthy();

    await act(async () => {
      await ref.current!.dismiss();
    });
    expect(container.querySelector(".dcf-loading-wrapper")).toBeNull();
  });

  it("returns false from dismiss when nothing is presented and ignores concurrent calls", async () => {
    const onWillPresent = jest.fn();
    const ref = React.createRef<DecafLoadingHandle>();
    const { container } = renderLoading({ ref, isOpen: false, onWillPresent });
    expect(await ref.current!.dismiss()).toBe(false);

    await act(async () => {
      await Promise.all([ref.current!.present(), ref.current!.present()]);
    });
    expect(onWillPresent).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".dcf-loading-wrapper")).toBeTruthy();

    let first = false;
    let second = true;
    await act(async () => {
      const firstPromise = ref.current!.dismiss();
      const secondPromise = ref.current!.dismiss();
      [first, second] = await Promise.all([firstPromise, secondPromise]);
    });
    expect(first).toBe(true);
    expect(second).toBe(false);
  });

  it("updates the message live when the prop changes", () => {
    const { container, rerender } = renderLoading({
      isOpen: true,
      message: "Loading",
    });
    expect(container.querySelector(".dcf-loading-content")?.textContent).toContain("Loading");

    rerender({ isOpen: true, message: "Processing (50%)" });
    expect(container.querySelector(".dcf-loading-content")?.textContent).toContain(
      "Processing (50%)"
    );
  });

  it("dismisses on backdrop click Enter and Space only when backdropDismiss is on", () => {
    const off = renderLoading({ isOpen: true, backdropDismiss: false });
    const offBackdrop = off.container.querySelector(".dcf-loading-backdrop") as HTMLElement;
    fireEvent.click(offBackdrop);
    fireEvent.keyDown(offBackdrop, { key: "Enter" });
    fireEvent.keyDown(offBackdrop, { key: " " });
    expect(off.container.querySelector('[role="dialog"]')).toBeTruthy();
    off.unmount();

    const click = renderLoading({ isOpen: true, backdropDismiss: true });
    fireEvent.click(click.container.querySelector(".dcf-loading-backdrop") as HTMLElement);
    expect(click.container.querySelector('[role="dialog"]')).toBeNull();
    click.unmount();

    const enter = renderLoading({ isOpen: true, backdropDismiss: true });
    fireEvent.keyDown(enter.container.querySelector(".dcf-loading-backdrop") as HTMLElement, {
      key: "Enter",
    });
    expect(enter.container.querySelector('[role="dialog"]')).toBeNull();
    enter.unmount();

    const space = renderLoading({ isOpen: true, backdropDismiss: true });
    fireEvent.keyDown(space.container.querySelector(".dcf-loading-backdrop") as HTMLElement, {
      key: " ",
    });
    expect(space.container.querySelector('[role="dialog"]')).toBeNull();
    space.unmount();
  });

  it("auto-dismisses after the duration with the timeout role", async () => {
    jest.useFakeTimers();
    const ref = React.createRef<DecafLoadingHandle>();
    const { container } = renderLoading({
      ref,
      isOpen: true,
      duration: 1000,
    });
    const dismissedPromise = ref.current!.didDismiss();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await expect(dismissedPromise).resolves.toEqual({
      data: undefined,
      role: "timeout",
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("binds the transition classes only when animated and the translucent treatment", () => {
    const { container, rerender } = renderLoading({ isOpen: true, message: "Themed" });
    const wrapper = () => container.querySelector(".dcf-loading-wrapper") as HTMLElement;
    const backdrop = () => container.querySelector(".dcf-loading-backdrop") as HTMLElement;
    expect(wrapper().className).toContain("dcf-loading-wrapper-enter");
    expect(backdrop().className).toContain("dcf-loading-backdrop-enter");

    rerender({ isOpen: true, message: "Themed", animated: false });
    expect(wrapper().className).not.toContain("dcf-loading-wrapper-enter");
    expect(backdrop().className).not.toContain("dcf-loading-backdrop-enter");

    rerender({
      isOpen: true,
      message: "Themed",
      animated: false,
      translucent: true,
    });
    const overlay = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(overlay.classList.contains("dcf-loading-translucent")).toBe(true);
    expect(wrapper().className).not.toContain("dcf-loading-translucent");
  });

  it("binds leave classes and holds the overlay until animationend", async () => {
    const original = (Element.prototype as Element & { getAnimations?: unknown }).getAnimations;
    (Element.prototype as Element & { getAnimations?: () => unknown[] }).getAnimations = () => [{}];
    try {
      const ref = React.createRef<DecafLoadingHandle>();
      const { container } = renderLoading({ ref, isOpen: true, message: "Bye" });
      await act(async () => {
        await ref.current!.dismiss(undefined, "cancel");
      });
      const overlay = container.querySelector('[role="dialog"]') as HTMLElement;
      expect(overlay).toBeTruthy();
      const wrapper = container.querySelector(".dcf-loading-wrapper") as HTMLElement;
      const backdrop = container.querySelector(".dcf-loading-backdrop") as HTMLElement;
      expect(wrapper.className).toContain("dcf-loading-wrapper-leave");
      expect(backdrop.className).toContain("dcf-loading-backdrop-leave");
      fireEvent.animationEnd(wrapper);
      expect(container.querySelector('[role="dialog"]')).toBeNull();
    } finally {
      if (original) {
        (Element.prototype as Element & { getAnimations?: unknown }).getAnimations = original;
      } else {
        delete (Element.prototype as Element & { getAnimations?: unknown }).getAnimations;
      }
    }
  });

  it("removes the overlay after the leave fallback timer and skips leave when animated false", async () => {
    jest.useFakeTimers();
    const original = (Element.prototype as Element & { getAnimations?: unknown }).getAnimations;
    (Element.prototype as Element & { getAnimations?: () => unknown[] }).getAnimations = () => [{}];
    try {
      const ref = React.createRef<DecafLoadingHandle>();
      const { container } = renderLoading({ ref, isOpen: true, message: "Timeout" });
      await act(async () => {
        await ref.current!.dismiss();
      });
      expect(container.querySelector('[role="dialog"]')).toBeTruthy();
      act(() => {
        jest.advanceTimersByTime(250);
      });
      expect(container.querySelector('[role="dialog"]')).toBeNull();

      const immediateRef = React.createRef<DecafLoadingHandle>();
      const immediate = renderLoading({
        ref: immediateRef,
        isOpen: true,
        message: "Instant",
        animated: false,
      });
      await act(async () => {
        await immediateRef.current!.dismiss();
      });
      expect(immediate.container.querySelector('[role="dialog"]')).toBeNull();
      expect(immediate.container.querySelector(".dcf-loading-wrapper")).toBeNull();
    } finally {
      if (original) {
        (Element.prototype as Element & { getAnimations?: unknown }).getAnimations = original;
      } else {
        delete (Element.prototype as Element & { getAnimations?: unknown }).getAnimations;
      }
    }
  });

  it("blurs the active element on present when keyboardClose is on", () => {
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    try {
      renderLoading({ isOpen: true, keyboardClose: true, message: "Busy" });
      expect(document.activeElement).not.toBe(input);
    } finally {
      input.remove();
    }
  });

  it("adds the dark palette class on the overlay in a dark scheme", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container } = renderLoading({ isOpen: true, message: "Busy" }, undefined, media);
      const overlay = () => container.querySelector('[role="dialog"]') as HTMLElement;
      expect(overlay().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(overlay().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const translate = new RgxTranslateService("en", "en");
    const result = render(
      <RgxServicesProvider translateService={translate}>
        <DecafLoading isOpen message="Themed" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafLoadingProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider translateService={translate}>
          <DecafLoading isOpen message="Themed" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: loadingTheme,
      rerender,
      container: result.container,
    });
  });
});
