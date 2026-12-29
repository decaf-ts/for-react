/**
 * @module tests/unit/components/toast.spec
 * @description Proves the `DecafToast` contract: pattern files, defaults, surface/content/icon/
 * button layouts, present/dismiss lifecycle with the enter/exit windows, duration auto-dismiss,
 * dismissal promise replay, the ref handle, StrictMode/SSR and the theme contract.
 */
import React, { act } from "react";
import fs from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafToast,
  type DecafToastHandle,
  type DecafToastProps,
} from "../../../src/lib/components/toast/DecafToast";
import { toastTheme, type IToastTheme } from "../../../src/lib/components/toast/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";
import type { ThemeOverride } from "../../../src/lib/utils/helpers";
import type { IToastButton, ToastColor } from "../../../src/lib/shared/types";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

function expectClasses(element: HTMLElement | null, classes: string): void {
  expect(element).toBeTruthy();
  for (const token of classTokens(classes)) {
    expect([token, element!.classList.contains(token)]).toEqual([token, true]);
  }
}

function surface(): HTMLElement | null {
  return document.querySelector('[role="status"]') as HTMLElement | null;
}

function toastContainer(): HTMLElement | null {
  return document.querySelector(".dcf-toast-container") as HTMLElement | null;
}

function iconBadge(): HTMLElement | null {
  return document.querySelector(
    ".toast-icon-container"
  ) as HTMLElement | null;
}

function contentElement(): HTMLElement | null {
  return document.querySelector(".toast-content") as HTMLElement | null;
}

function findButton(text: string): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === text
  ) as HTMLButtonElement | undefined;
  if (!button) throw new Error(`button not found: ${text}`);
  return button;
}

function renderToast(
  props: DecafToastProps = {},
  services: { translate?: RgxTranslateService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const ref = React.createRef<DecafToastHandle>();
  const current: DecafToastProps = { ...props };
  const ui = (p: DecafToastProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafToast ref={ref} {...p} />
    </RgxServicesProvider>
  );
  const result = render(ui(current));
  const rerender = (next: DecafToastProps = {}) => {
    Object.assign(current, next);
    result.rerender(ui(current));
  };
  return { ...result, rerender, ref, translate };
}

async function present(
  ref: React.RefObject<DecafToastHandle | null>
): Promise<void> {
  await act(async () => {
    await ref.current?.present();
  });
}

describe("DecafToast", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.toast.close": "Close",
      },
      pt: {
        "component.toast.close": "Fechar",
      },
    };
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    cleanup();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships the ported toast stylesheet without a host selector or palette", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/components/toast/toast.css"),
      "utf8"
    );
    for (const expected of [
      ".dcf-toast-container",
      "z-index: 50000",
      ".dcf-toast-inline",
      ".dcf-toast-wrapper",
      ".toast-visible",
      ".toast-hiding",
      ".layout-stacked",
      ".layout-baseline",
      ".translucent",
      ".no-anim",
      ".toast-message",
    ]) {
      expect([expected, source.includes(expected)]).toEqual([expected, true]);
    }
    expect(source).not.toContain(":host");
    expect(source).not.toContain(":root");
    expect(source).not.toMatch(/--color-[\w-]+\s*:/);
  });

  it("declares the default props and renders nothing while closed", async () => {
    const { ref, rerender } = renderToast({
      uid: "toast-defaults",
      animated: false,
      duration: 0,
    });
    expect(toastContainer()).toBeNull();
    expect(surface()).toBeNull();

    rerender({ isOpen: true });
    await waitFor(() => expect(surface()).toBeTruthy());
    expectClasses(toastContainer(), "dcf-toast-container position-bottom");
    expectClasses(surface(), toastTheme.base);
    expectClasses(surface(), toastTheme.border.neutral);
    expect(surface()!.classList.contains("layout-baseline")).toBe(true);
    expect(surface()!.classList.contains("layout-stacked")).toBe(false);
    expect(surface()!.classList.contains("relative")).toBe(false);
    expect(surface()!.classList.contains("no-anim")).toBe(true);
    expect(surface()!.classList.contains("toast-visible")).toBe(true);
    expectClasses(
      document.querySelector(".toast-close") as HTMLElement,
      toastTheme.close.baseline
    );

    rerender({ isOpen: false });
    await waitFor(() => expect(surface()).toBeNull());
    expect(ref.current).toBeTruthy();
  });

  it("renders the surface classes borders states and positions from the theme", async () => {
    const { ref, rerender } = renderToast({
      uid: "toast-surface",
      animated: false,
      duration: 0,
    });
    await present(ref);
    expectClasses(toastContainer(), "position-bottom");
    expectClasses(surface(), toastTheme.base);
    expectClasses(surface(), toastTheme.border.neutral);
    expect(surface()!.classList.contains("toast-visible")).toBe(true);
    expect(surface()!.classList.contains("no-anim")).toBe(true);

    rerender({
      borders: true,
      color: "success",
      layout: "stacked",
      translucent: true,
      position: "top",
      className: "extra-class",
    });
    expectClasses(toastContainer(), "position-top");
    expectClasses(surface(), toastTheme.border.success);
    expect(surface()!.classList.contains("border-gray-200")).toBe(false);
    expect(surface()!.classList.contains("layout-stacked")).toBe(true);
    expect(surface()!.classList.contains("relative")).toBe(true);
    expect(surface()!.classList.contains("translucent")).toBe(true);
    expect(surface()!.classList.contains("extra-class")).toBe(true);

    rerender({ color: "not-a-color" as never, position: "middle", borders: true });
    expectClasses(toastContainer(), "position-middle");
    expectClasses(surface(), toastTheme.border.default);

    rerender({
      color: "primary",
      layout: "baseline",
      translucent: false,
      position: "bottom",
      className: "",
      animated: true,
    });
    jest.useFakeTimers();
    let dismissing!: Promise<boolean>;
    act(() => {
      dismissing = ref.current!.dismiss(undefined, "cancel");
    });
    expect(surface()!.classList.contains("toast-hiding")).toBe(true);
    expect(surface()!.classList.contains("toast-visible")).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    await expect(dismissing).resolves.toBe(true);
    expect(surface()).toBeNull();
  });

  it("renders the contextual icon and custom icon overrides with the badge classes", async () => {
    const { ref, rerender } = renderToast({
      uid: "toast-icon",
      animated: false,
      duration: 0,
      color: "success",
    });
    await present(ref);
    let badge = iconBadge()!;
    expect(badge.getAttribute("aria-hidden")).toBe("true");
    expectClasses(badge, toastTheme.icon.success);
    expect(badge.querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-check"
    );

    rerender({ icon: "rocket", color: "primary" });
    badge = iconBadge()!;
    expectClasses(badge, toastTheme.icon.primary);
    expect(badge.querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-rocket"
    );

    rerender({ icon: "x", color: "not-a-color" as never });
    badge = iconBadge()!;
    expectClasses(badge, toastTheme.icon.default);

    rerender({ icon: undefined, color: "success", layout: "stacked" });
    badge = iconBadge()!;
    expectClasses(badge, toastTheme.icon.success);
    expect(badge.classList.contains("mb-2")).toBe(true);

    rerender({ icon: undefined, color: "light", layout: "baseline" });
    expect(iconBadge()).toBeNull();
  });

  it("uses the divider plain and stacked content classes by layout and icon presence", async () => {
    const { ref, rerender } = renderToast({
      uid: "toast-content-classes",
      animated: false,
      duration: 0,
      color: "primary",
    });
    await present(ref);
    expectClasses(contentElement(), toastTheme.content.divider);
    expect(contentElement()!.classList.contains("border-s")).toBe(true);

    rerender({ color: "light" });
    expect(iconBadge()).toBeNull();
    expectClasses(contentElement(), toastTheme.content.plain);
    expect(contentElement()!.classList.contains("border-s")).toBe(false);
    expect(contentElement()!.classList.contains("ms-3")).toBe(true);

    rerender({ color: "primary", layout: "stacked" });
    expectClasses(contentElement(), toastTheme.content.stacked);
    expect(contentElement()!.classList.contains("ms-3")).toBe(false);
    expect(contentElement()!.classList.contains("border-s")).toBe(false);

    rerender({ color: "light", layout: "baseline", icon: "rocket" });
    expectClasses(contentElement(), toastTheme.content.divider);
  });

  it("renders the header message and children and the close control with the layout classes", async () => {
    const onDidDismiss = jest.fn();
    const { ref, rerender } = renderToast({
      uid: "toast-content",
      animated: false,
      duration: 0,
      header: "Notification",
      message: "Saved successfully",
      children: <span id="toast-child">Child content</span>,
      onDidDismiss,
    });
    await present(ref);
    expect(
      (document.querySelector(".toast-header") as HTMLElement).textContent
    ).toBe("Notification");
    expect(
      (document.querySelector(".toast-message") as HTMLElement).textContent
    ).toBe("Saved successfully");
    expect(document.querySelector("#toast-child")).toBeTruthy();
    const close = document.querySelector(".toast-close") as HTMLButtonElement;
    expectClasses(close, toastTheme.close.baseline);
    expect(close.querySelector(".sr-only")?.textContent).toBe("Close");
    expect(close.querySelector("svg")?.getAttribute("width")).toBe("24");

    rerender({ layout: "stacked" });
    expectClasses(
      document.querySelector(".toast-close") as HTMLElement,
      toastTheme.close.stacked
    );

    rerender({ layout: "baseline" });
    fireEvent.click(document.querySelector(".toast-close") as HTMLElement);
    await waitFor(() => expect(surface()).toBeNull());
    expect(onDidDismiss).toHaveBeenCalledWith({
      data: undefined,
      role: "cancel",
    });
  });

  it("runs button handlers and suppresses dismissal when the handler returns false", async () => {
    const onDidDismiss = jest.fn();
    const handlerTrue = jest.fn().mockReturnValue(true);
    const { ref } = renderToast({
      uid: "toast-handler-true",
      animated: false,
      duration: 0,
      buttons: [{ text: "Retry", role: "confirm", handler: handlerTrue }],
      onDidDismiss,
    });
    await present(ref);
    fireEvent.click(findButton("Retry"));
    await waitFor(() => expect(surface()).toBeNull());
    expect(handlerTrue).toHaveBeenCalledTimes(1);
    expect(onDidDismiss).toHaveBeenCalledWith({
      data: undefined,
      role: "confirm",
    });
    cleanup();

    const handlerFalse = jest.fn().mockReturnValue(false);
    const second = renderToast({
      uid: "toast-handler-false",
      animated: false,
      duration: 0,
      buttons: [{ text: "Stay", role: "cancel", handler: handlerFalse }],
    });
    await present(second.ref);
    fireEvent.click(findButton("Stay"));
    await waitFor(() => expect(handlerFalse).toHaveBeenCalledTimes(1));
    expect(surface()).toBeTruthy();
  });

  it("partitions start and end buttons and resolves button colors fills and classes", async () => {
    const buttons: IToastButton[] = [
      { text: "Start 1", side: "start" },
      { text: "End 1", side: "end", color: "success", fill: "solid", className: "custom-btn" },
      { text: "End 2", role: "cancel" },
      { text: "End 3", htmlAttributes: { class: ["array-a", "array-b"] } },
    ];
    const { ref, rerender } = renderToast({
      uid: "toast-buttons",
      animated: false,
      duration: 0,
      color: "success",
      buttons,
    });
    await present(ref);
    const startGroup = document.querySelector(
      ".toast-button-group-start"
    ) as HTMLElement;
    const endGroup = document.querySelector(
      ".toast-button-group-end"
    ) as HTMLElement;
    expect(startGroup.textContent).toContain("Start 1");
    expect(startGroup.textContent).not.toContain("End 1");
    expect(endGroup.textContent).toContain("End 1");
    expect(endGroup.textContent).toContain("End 2");
    expect(endGroup.classList.contains("ms-auto")).toBe(true);
    expect(endGroup.classList.contains("mt-3")).toBe(false);

    rerender({ layout: "stacked" });
    expect(
      (document.querySelector(".toast-button-group-start") as HTMLElement)
        .classList.contains("mb-2")
    ).toBe(true);
    expect(
      (document.querySelector(".toast-button-group-end") as HTMLElement)
        .classList.contains("mt-3")
    ).toBe(true);
    expect(
      (document.querySelector(".toast-button-group-end") as HTMLElement)
        .classList.contains("ms-auto")
    ).toBe(false);

    expectClasses(findButton("Start 1"), buttonTheme.color.success.clear);
    expectClasses(findButton("End 1"), buttonTheme.color.success.solid);
    expect(findButton("End 1").classList.contains("custom-btn")).toBe(true);
    expectClasses(findButton("End 2"), buttonTheme.color.medium.clear);
    expect(findButton("End 3").classList.contains("array-a")).toBe(true);
    expect(findButton("End 3").classList.contains("array-b")).toBe(true);
  });

  it("renders the string shorthand buttons and icon labels", async () => {
    const { ref } = renderToast({
      uid: "toast-shorthand",
      animated: false,
      duration: 0,
      buttons: ["Dismiss", { text: "Retry", icon: "refresh", role: "confirm" }],
    });
    await present(ref);
    const dismiss = findButton("Dismiss");
    const retry = findButton("Retry");
    expect(dismiss.querySelector("svg")).toBeNull();
    expect(retry.querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-refresh"
    );
    expectClasses(dismiss, buttonTheme.color.primary.clear);
    expect(document.querySelector(".toast-close")).toBeNull();
  });

  it("presents the toast emits the presentation callbacks and sets isOpen", async () => {
    const onWillPresent = jest.fn();
    const onPresent = jest.fn();
    const onIsOpenChange = jest.fn();
    const { ref } = renderToast({
      uid: "toast-present",
      animated: false,
      duration: 0,
      onWillPresent,
      onPresent,
      onIsOpenChange,
    });
    expect(surface()).toBeNull();
    await present(ref);
    expect(onWillPresent).toHaveBeenCalledTimes(1);
    expect(onPresent).toHaveBeenCalledTimes(1);
    expect(onIsOpenChange).toHaveBeenCalledWith(true);
    expect(surface()).toBeTruthy();
    await present(ref);
    expect(onPresent).toHaveBeenCalledTimes(1);
  });

  it("starts the enter animation only after the hidden state paints with two frames", async () => {
    jest.useFakeTimers();
    const rafCallbacks: FrameRequestCallback[] = [];
    jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback: FrameRequestCallback) => {
        rafCallbacks.push(callback);
        return rafCallbacks.length;
      });
    const { ref } = renderToast({
      uid: "toast-enter",
      animated: true,
      duration: 0,
    });
    let presenting!: Promise<void>;
    act(() => {
      presenting = ref.current!.present();
    });
    expect(surface()).toBeTruthy();
    expect(surface()!.classList.contains("toast-visible")).toBe(false);
    expect(rafCallbacks.length).toBe(1);

    act(() => {
      rafCallbacks[0](performance.now());
    });
    expect(surface()!.classList.contains("toast-visible")).toBe(false);
    expect(rafCallbacks.length).toBe(2);

    act(() => {
      rafCallbacks[1](performance.now());
    });
    expect(surface()!.classList.contains("toast-visible")).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    await presenting;
  });

  it("auto-dismisses after the duration with the timeout role and keeps open at zero", async () => {
    jest.useFakeTimers();
    const onDidDismiss = jest.fn();
    const first = renderToast({
      uid: "toast-duration",
      animated: false,
      duration: 1000,
      onDidDismiss,
    });
    await present(first.ref);
    expect(surface()).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(1100);
      await Promise.resolve();
    });
    expect(surface()).toBeNull();
    expect(onDidDismiss).toHaveBeenCalledWith({
      data: undefined,
      role: "timeout",
    });
    cleanup();

    const zero = renderToast({
      uid: "toast-duration-zero",
      animated: false,
      duration: 0,
    });
    await present(zero.ref);
    await act(async () => {
      jest.advanceTimersByTime(10000);
      await Promise.resolve();
    });
    expect(surface()).toBeTruthy();
    cleanup();

    const defaults = renderToast({
      uid: "toast-duration-default",
      animated: false,
    });
    await present(defaults.ref);
    await act(async () => {
      jest.advanceTimersByTime(1999);
      await Promise.resolve();
    });
    expect(surface()).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(1);
      await Promise.resolve();
    });
    expect(surface()).toBeNull();
  });

  it("dismisses the toast emits the dismissal callbacks and sets isOpen false", async () => {
    const onWillDismiss = jest.fn();
    const onDidDismiss = jest.fn();
    const onIsOpenChange = jest.fn();
    const { ref } = renderToast({
      uid: "toast-dismiss",
      animated: false,
      duration: 0,
      onWillDismiss,
      onDidDismiss,
      onIsOpenChange,
    });
    await present(ref);
    let dismissed = false;
    await act(async () => {
      dismissed = await ref.current!.dismiss(
        { result: 123 },
        "confirm"
      );
    });
    expect(dismissed).toBe(true);
    expect(surface()).toBeNull();
    expect(onWillDismiss).toHaveBeenCalledWith({
      data: { result: 123 },
      role: "confirm",
    });
    expect(onDidDismiss).toHaveBeenCalledWith({
      data: { result: 123 },
      role: "confirm",
    });
    expect(onIsOpenChange).toHaveBeenCalledWith(true);
    expect(onIsOpenChange).toHaveBeenCalledWith(false);
    await expect(ref.current!.dismiss()).resolves.toBe(false);
  });

  it("resolves onWillDismiss and onDidDismiss and replays the last detail", async () => {
    const { ref } = renderToast({
      uid: "toast-promises",
      animated: false,
      duration: 0,
    });
    await present(ref);
    const willPromise = ref.current!.onWillDismiss();
    const didPromise = ref.current!.onDidDismiss();
    await act(async () => {
      await ref.current!.dismiss("payload", "custom-role");
    });
    await expect(willPromise).resolves.toEqual({
      data: "payload",
      role: "custom-role",
    });
    await expect(didPromise).resolves.toEqual({
      data: "payload",
      role: "custom-role",
    });
    await expect(ref.current!.onWillDismiss()).resolves.toEqual({
      data: "payload",
      role: "custom-role",
    });
    await expect(ref.current!.onDidDismiss()).resolves.toEqual({
      data: "payload",
      role: "custom-role",
    });
  });

  it("exposes present dismiss onWillDismiss and onDidDismiss through the ref handle", async () => {
    const { ref } = renderToast({
      uid: "toast-handle",
      animated: false,
      duration: 0,
    });
    expect(typeof ref.current?.present).toBe("function");
    expect(typeof ref.current?.dismiss).toBe("function");
    expect(typeof ref.current?.onWillDismiss).toBe("function");
    expect(typeof ref.current?.onDidDismiss).toBe("function");
    await present(ref);
    expect(surface()).toBeTruthy();
    await act(async () => {
      await ref.current!.dismiss(undefined, "cancel");
    });
    expect(surface()).toBeNull();
    await expect(ref.current!.onDidDismiss()).resolves.toEqual({
      data: undefined,
      role: "cancel",
    });
  });

  it("overrides every toast theme slot through the theme prop", async () => {
    const borderEntries = Object.keys(toastTheme.border);
    const iconEntries = Object.keys(toastTheme.icon);
    function ThemeHarness({
      theme,
    }: {
      theme?: ThemeOverride<IToastTheme>;
    }): React.ReactElement {
      return (
        <>
          {borderEntries.map((color) =>
            color === "neutral" ? (
              <DecafToast
                key={`border-${color}`}
                uid={`theme-border-${color}`}
                isOpen
                animated={false}
                duration={0}
                borders={false}
                message={`border ${color}`}
                theme={theme}
              />
            ) : (
              <DecafToast
                key={`border-${color}`}
                uid={`theme-border-${color}`}
                isOpen
                animated={false}
                duration={0}
                borders
                color={
                  color === "default" ? ("not-a-color" as never) : (color as ToastColor)
                }
                message={`border ${color}`}
                theme={theme}
              />
            )
          )}
          {iconEntries.map((color) => (
            <DecafToast
              key={`icon-${color}`}
              uid={`theme-icon-${color}`}
              isOpen
              animated={false}
              duration={0}
              icon="x"
              color={color === "default" ? undefined : (color as ToastColor)}
              message={`icon ${color}`}
              theme={theme}
            />
          ))}
          <DecafToast
            key="stacked"
            uid="theme-stacked"
            isOpen
            animated={false}
            duration={0}
            layout="stacked"
            color="primary"
            message="stacked"
            theme={theme}
          />
          <DecafToast
            key="plain"
            uid="theme-plain"
            isOpen
            animated={false}
            duration={0}
            layout="baseline"
            color="light"
            message="plain"
            theme={theme}
          />
        </>
      );
    }
    const result = render(<ThemeHarness />);
    const expected = borderEntries.length + iconEntries.length + 2;
    await waitFor(() =>
      expect(document.querySelectorAll('[role="status"]').length).toBe(expected)
    );
    expectThemeOverrideRendered({
      theme: toastTheme,
      rerender: (override) => result.rerender(<ThemeHarness theme={override} />),
      container: document.body,
    });
  });

  it("walks every toast color icon and border entry from the theme constant", async () => {
    const { ref, rerender } = renderToast({
      uid: "toast-walk",
      animated: false,
      duration: 0,
    });
    await present(ref);
    for (const [key, classes] of Object.entries(toastTheme.border)) {
      if (key === "neutral") {
        rerender({ color: "primary", borders: false, icon: undefined });
      } else if (key === "default") {
        rerender({ color: "not-a-color" as never, borders: true, icon: "x" });
      } else {
        rerender({ color: key as ToastColor, borders: true, icon: undefined });
      }
      expectClasses(surface(), classes);
    }
    for (const [key, classes] of Object.entries(toastTheme.icon)) {
      rerender({
        color: key === "default" ? undefined : (key as ToastColor),
        icon: "x",
        borders: false,
      });
      expectClasses(iconBadge(), classes);
    }
  });

  it("renders under StrictMode and on the server without window", async () => {
    const { unmount } = render(
      <RgxServicesProvider>
        <React.StrictMode>
          <DecafToast
            uid="toast-strict"
            isOpen
            animated={false}
            duration={0}
            message="Strict content"
          />
        </React.StrictMode>
      </RgxServicesProvider>
    );
    await waitFor(() => expect(surface()).toBeTruthy());
    unmount();
    cleanup();

    const html = renderToStaticMarkup(
      <DecafToast uid="toast-ssr" isOpen message="SSR" />
    );
    expect(typeof html).toBe("string");
  });
});
