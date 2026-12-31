/**
 * @module tests/unit/components/dialog.spec
 * @description Proves the `DecafDialog` contract: open/close and ARIA, header/body/footer slots,
 * close button/Escape/mask, closeDisabled and closeOnEscape, layer stacking, size presets,
 * fullscreen, keyboard resize, animation classes, theme override and the pure resize helpers.
 */
import React, { useState } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import {
  DecafDialog,
  type DecafDialogProps,
} from "../../../src/lib/components/dialog/DecafDialog";
import { dialogTheme } from "../../../src/lib/components/dialog/theme";
import {
  dialogLayerCount,
  isTopDialogLayer,
  pushDialogLayer,
  removeDialogLayer,
  resetDialogLayers,
  type IDialogLayer,
} from "../../../src/lib/components/dialog/dialog-layer-stack";
import {
  resizeDialog,
  resizeKeyDelta,
} from "../../../src/lib/components/dialog/dialog-resize";

const originalCache = I18nLoader.cache;

function renderDialog(props: DecafDialogProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const base: DecafDialogProps = { open: true, title: "Dialog title", ...props };
  const wrap = (next: DecafDialogProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafDialog {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  return { ...result, translate, rerender: (next: DecafDialogProps) => result.rerender(wrap(next)) };
}

function stubLayout(
  run: () => void,
  dialogSize = { width: 512, height: 208 },
  viewport = { width: 1280, height: 800 }
): void {
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  const originalWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
  const originalHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  HTMLElement.prototype.getBoundingClientRect = function mockedRect() {
    const isDialog = this.getAttribute("role") === "dialog";
    const width = isDialog ? dialogSize.width : viewport.width;
    const height = isDialog ? dialogSize.height : viewport.height;
    return {
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      width,
      height,
      toJSON: () => ({}),
    } as DOMRect;
  };
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => viewport.width,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => viewport.height,
  });
  try {
    run();
  } finally {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    if (originalWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", originalWidth);
    if (originalHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", originalHeight);
  }
}

function StatefulDialog(props: DecafDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
      <button type="button" data-testid="opener" onClick={() => setOpen(true)}>
        Open
      </button>
      <DecafDialog {...props} open={open} onOpenChange={setOpen} />
    </RgxServicesProvider>
  );
}

describe("DecafDialog", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.dialog.close": "Close",
        "component.dialog.expand": "Expand",
        "component.dialog.collapse": "Collapse",
        "component.dialog.resize": "Resize",
      },
    };
    resetDialogLayers();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders nothing when closed", () => {
    const { container } = renderDialog({ open: false });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("renders the dialog with ARIA contract and header fields", () => {
    const { container } = renderDialog({
      description: "Helpful text",
      titleIcon: <span data-testid="title-icon">icon</span>,
    });
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-label")).toBe("Dialog title");
    expect(dialog.getAttribute("tabindex")).toBe("-1");
    expect(container.querySelector('[data-testid="dialog-description"]')?.textContent).toBe("Helpful text");
    expect(container.querySelector('[data-testid="title-icon"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dialog-body"]')).toBeNull();
    expect(container.querySelector('[data-testid="dialog-footer"]')).toBeNull();
  });

  it("renders body and footer only when content is present", () => {
    const { container } = renderDialog({
      children: <p>Body</p>,
      footer: <button type="button">OK</button>,
    });
    expect(container.querySelector('[data-testid="dialog-body"]')?.textContent).toBe("Body");
    expect(container.querySelector('[data-testid="dialog-footer"]')?.textContent).toBe("OK");
  });

  it("closes via the close button and emits onClose and onOpenChange", () => {
    const onOpenChange = jest.fn();
    const onClose = jest.fn();
    const { container } = renderDialog({ onOpenChange, onClose });
    const close = container.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores close button, Escape and mask click while closeDisabled", () => {
    const onOpenChange = jest.fn();
    const onClose = jest.fn();
    const { container } = renderDialog({ closeDisabled: true, onOpenChange, onClose });
    const close = container.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
    expect(close.disabled).toBe(true);
    fireEvent.click(close);
    fireEvent.keyDown(document, { key: "Escape" });
    const overlay = container.querySelector('[popover="manual"]') as HTMLElement;
    fireEvent.click(overlay);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on Escape unless closeOnEscape is false", () => {
    const onOpenChange = jest.fn();
    const { container, rerender } = renderDialog({ onOpenChange });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);

    const kept = jest.fn();
    rerender({ open: true, onOpenChange: kept, closeOnEscape: false });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(kept).not.toHaveBeenCalled();
    expect(container.querySelector('[role="dialog"]')).toBeTruthy();
  });

  it("closes on a mask click that starts on the mask", () => {
    const onOpenChange = jest.fn();
    const { container } = renderDialog({ onOpenChange });
    const overlay = container.querySelector('[popover="manual"]') as HTMLElement;
    fireEvent.pointerDown(overlay);
    fireEvent.click(overlay);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("ignores a mask click that started inside the dialog", () => {
    const onOpenChange = jest.fn();
    const { container } = renderDialog({ onOpenChange, children: <p>Body</p> });
    const overlay = container.querySelector('[popover="manual"]') as HTMLElement;
    const body = container.querySelector('[data-testid="dialog-body"]') as HTMLElement;
    fireEvent.pointerDown(body);
    fireEvent.click(overlay);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("toggles fullscreen from the header control and resets on close", () => {
    const { container, rerender } = renderDialog({ fullscreenToggle: true });
    const toggle = container.querySelector('button[aria-label="Expand"]') as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    fireEvent.click(toggle);
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.className).toContain("h-dvh");
    expect(dialog.className).toContain(dialogTheme.fullscreen);
    rerender({ open: false, fullscreenToggle: true });
    rerender({ open: true, fullscreenToggle: true });
    expect(container.querySelector('[role="dialog"]')?.className).not.toContain("h-dvh");
  });

  it("applies size presets and the height cap", () => {
    const { container, rerender } = renderDialog({ size: "small" });
    const dialog = () => container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog().className).toContain(dialogTheme.size.small);
    expect(dialog().className).toContain(dialogTheme.heightCap.small);
    rerender({ open: true, size: "large", maxHeight: "auto" });
    expect(dialog().className).toContain(dialogTheme.size.large);
    expect(dialog().className).toContain(dialogTheme.uncapped);
  });

  it("renders the resize handle only when resizable and not headless fullscreen or full", () => {
    const { container, rerender } = renderDialog({ resizable: true });
    const handle = () => container.querySelector('[data-testid="dialog-resize-handle"]');
    expect(handle()).toBeTruthy();
    expect(handle()?.getAttribute("role")).toBe("separator");
    expect(handle()?.getAttribute("aria-label")).toBe("Resize");
    rerender({ open: true, resizable: true, headless: true });
    expect(handle()).toBeNull();
    rerender({ open: true, resizable: true, size: "full" });
    expect(handle()).toBeNull();
  });

  it("applies backdrop blur unless disabled", () => {
    const { container, rerender } = renderDialog();
    const overlay = () => container.querySelector('[popover="manual"]') as HTMLElement;
    expect(overlay().className).toContain("backdrop-blur-sm");
    rerender({ open: true, backdropBlur: false });
    expect(overlay().className).not.toContain("backdrop-blur-sm");
  });

  it("applies the animation classes of the surface preset", () => {
    const { container, rerender } = renderDialog();
    const overlay = () => container.querySelector('[popover="manual"]') as HTMLElement;
    expect(overlay().className).toContain("dcf-animation-slide-bottom-small");
    expect(overlay().className).toContain("dcf-animation-fast");
    expect(overlay().className).toContain("dcf-animation-child-slide-bottom-small");
    rerender({ open: true, animation: "scale" });
    expect(overlay().className).toContain("dcf-animation-child-scale");
    rerender({ open: true, animation: "bogus" as never });
    expect(overlay().className).toContain("dcf-animation-child-slide-bottom-small");
  });

  it("returns focus to the opener on close and stacks dialogs", () => {
    jest.useFakeTimers();
    try {
      const { container, getByTestId, unmount } = render(<StatefulDialog title="Stacked" />);
      const opener = getByTestId("opener") as HTMLButtonElement;
      opener.focus();
      fireEvent.click(opener);
      expect(container.querySelector('[role="dialog"]')).toBeTruthy();
      expect(dialogLayerCount()).toBe(1);
      fireEvent.keyDown(document, { key: "Escape" });
      expect(dialogLayerCount()).toBe(0);
      expect(document.activeElement).toBe(opener);
      unmount();
    } finally {
      jest.useRealTimers();
    }
  });

  it("pushes the layer stack on open and removes it on close", () => {
    const { rerender } = renderDialog();
    expect(dialogLayerCount()).toBe(1);
    rerender({ open: false });
    expect(dialogLayerCount()).toBe(0);
  });

  it("renders a theme override", () => {
    const { container } = renderDialog({ theme: { dialog: "custom-dialog-slot" } });
    expect(
      (container.querySelector('[role="dialog"]') as HTMLElement).className
    ).toContain("custom-dialog-slot");
  });

  it("exposes the layer stack helpers", () => {
    const first: IDialogLayer = { returnFocus: null };
    const second: IDialogLayer = { returnFocus: null };
    pushDialogLayer(first);
    pushDialogLayer(second);
    expect(isTopDialogLayer(second)).toBe(true);
    expect(isTopDialogLayer(first)).toBe(false);
    expect(dialogLayerCount()).toBe(2);
    const target = document.createElement("button");
    first.returnFocus = target;
    expect(removeDialogLayer(first)).toBeNull();
    expect(second.returnFocus).toBe(target);
    expect(removeDialogLayer(second)).toBe(target);
    resetDialogLayers();
    expect(dialogLayerCount()).toBe(0);
  });

  it("exposes the resize helpers", () => {
    expect(
      resizeDialog(
        { width: 400, height: 300 },
        { width: 50, height: -50 },
        { width: 320, height: 200 },
        { width: 1000, height: 800 }
      )
    ).toEqual({ width: 450, height: 250 });
    expect(
      resizeDialog(
        { width: 400, height: 300 },
        { width: 9000, height: 9000 },
        { width: 320, height: 200 },
        { width: 1000, height: 800 }
      )
    ).toEqual({ width: 1000, height: 800 });
    expect(resizeKeyDelta("ArrowRight", 16)).toEqual({ width: 16, height: 0 });
    expect(resizeKeyDelta("ArrowUp", 16)).toEqual({ width: 0, height: -16 });
    expect(resizeKeyDelta("Enter", 16)).toBeNull();
  });

  it("resizes the dialog from the keyboard handle", () => {
    stubLayout(() => {
      const { container } = renderDialog({ resizable: true });
      const handle = container.querySelector(
        '[data-testid="dialog-resize-handle"]'
      ) as HTMLElement;
      const before = handle.getAttribute("aria-valuenow");
      fireEvent.keyDown(handle, { key: "ArrowRight" });
      const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialog.style.width).toBeTruthy();
      expect(handle.getAttribute("aria-valuenow")).not.toBe(before);
      expect(handle.getAttribute("aria-valuenow")).toBe("528");
    });
  });

  it("keeps open-dialog state and focus across a parent re-render with inline callbacks", () => {
    const Parent = ({ tick }: { tick: number }) => {
      void tick;
      const [open, setOpen] = useState(true);
      return (
        <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
          <DecafDialog
            open={open}
            onOpenChange={(value) => setOpen(value)}
            onClose={() => undefined}
            fullscreenToggle
            footer={<button type="button">Footer action</button>}
          >
            <p>Body</p>
          </DecafDialog>
        </RgxServicesProvider>
      );
    };
    const view = render(<Parent tick={0} />);
    const toggle = view.container.querySelector('button[aria-label="Expand"]') as HTMLButtonElement;
    fireEvent.click(toggle);
    expect(view.container.querySelector('[role="dialog"]')?.className).toContain("h-dvh");
    const footerButton = view.container.querySelector("footer button") as HTMLButtonElement;
    footerButton.focus();
    expect(document.activeElement).toBe(footerButton);
    view.rerender(<Parent tick={1} />);
    expect(view.container.querySelector('[role="dialog"]')?.className).toContain("h-dvh");
    expect(document.activeElement).toBe(footerButton);
  });

  it("holds the leaving overlay with the slow reverse animation classes until the leave ends", () => {
    jest.useFakeTimers();
    const original = Element.prototype.getAnimations;
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    try {
      const Parent = () => {
        const [open, setOpen] = useState(true);
        return (
          <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
            <DecafDialog open={open} onOpenChange={setOpen} title="Leaving">
              <p>Body</p>
            </DecafDialog>
          </RgxServicesProvider>
        );
      };
      const view = render(<Parent />);
      const close = view.container.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
      fireEvent.click(close);
      const overlay = view.container.querySelector('[popover="manual"]') as HTMLElement;
      expect(overlay).toBeTruthy();
      expect(overlay.className).toContain("dcf-animation-slow");
      expect(overlay.className).toContain("dcf-animation-reverse");
      expect(overlay.style.pointerEvents).toBe("none");
      act(() => {
        jest.advanceTimersByTime(250);
      });
      expect(view.container.querySelector('[popover="manual"]')).toBeNull();
    } finally {
      Object.defineProperty(Element.prototype, "getAnimations", {
        configurable: true,
        value: original,
      });
      jest.useRealTimers();
    }
  });

  it("measures the dialog when it opens so the resize handle announces the real size", () => {
    stubLayout(() => {
      const { container } = renderDialog({ resizable: true });
      const handle = container.querySelector('[data-testid="dialog-resize-handle"]') as HTMLElement;
      expect(handle.getAttribute("aria-valuenow")).toBe("512");
      expect(handle.getAttribute("aria-valuemin")).toBe("320");
      expect(handle.getAttribute("aria-valuemax")).toBe("1280");
    });
  });

  it("exposes the Angular header button testids", () => {
    const { container } = renderDialog({ fullscreenToggle: true });
    expect(container.querySelector('[data-testid="dialog-close"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="dialog-fullscreen"]')).toBeTruthy();
  });
});
