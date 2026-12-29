/**
 * @module tests/unit/utils/overlay-toast.spec
 * @description Proves the `RgxToast` service contract: `IDecafToast` facade defaults and colors,
 * serialized presentation over `DecafToast`, option forwarding, cleanup and the server-safe path.
 */
import { act, waitFor } from "@testing-library/react";
import type { DecafToastOptions } from "@decaf-ts/ui-decorators";
import { RgxToast, getRgxToast } from "../../../src/lib/utils/RgxToast";
import * as overlayHost from "../../../src/lib/utils/overlay-host";
import type { DecafToastHandle } from "../../../src/lib/components/toast/DecafToast";
import { DEFAULT_TOAST_OPTIONS } from "../../../src/lib/utils/constants";

function currentToast(toast: RgxToast): DecafToastHandle | null {
  return (toast as unknown as { current: DecafToastHandle | null }).current;
}

async function cleanup(toast: RgxToast): Promise<void> {
  const current = currentToast(toast);
  if (current) await current.dismiss();
  await waitFor(() =>
    expect(document.querySelector(".dcf-toast-container")).toBeNull()
  );
}

function surface(): HTMLElement {
  return document.querySelector(".dcf-toast-container [role='status']") as HTMLElement;
}

function fakeHandle(
  overrides: Partial<DecafToastHandle> = {}
): DecafToastHandle {
  return {
    present: async () => undefined,
    dismiss: async () => true,
    onWillDismiss: async () => ({ data: undefined, role: undefined }),
    onDidDismiss: async () => ({ data: undefined, role: "confirm" }),
    ...overrides,
  };
}

describe("RgxToast service", () => {
  it("applies facade defaults and the semantic color to the created toast", async () => {
    expect(new RgxToast().options).toMatchObject(DEFAULT_TOAST_OPTIONS);
    const toast = new RgxToast({ animated: false, duration: 0 });
    const created: Record<string, unknown>[] = [];
    const createSpy = jest
      .spyOn(toast, "create")
      .mockImplementation(async (options: DecafToastOptions) => {
        created.push(options as unknown as Record<string, unknown>);
        return fakeHandle();
      });
    try {
      await toast.success("Saved");
      expect(created[0]).toMatchObject({ message: "Saved", color: "success" });
      const errorRole = await toast.error("Failed");
      expect(errorRole).toBe("confirm");
      expect(created[1]).toMatchObject({ message: "Failed", color: "danger" });
      const warnRole = await toast.warn("Careful");
      expect(warnRole).toBe("confirm");
      expect(created[2]).toMatchObject({ message: "Careful", color: "warning" });
      await toast.inform("Info");
      expect(created[3]).toMatchObject({ message: "Info", color: "dark" });
    } finally {
      createSpy.mockRestore();
    }
  });

  it("merges a partial override in inform and forces the dark color", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    let captured: Record<string, unknown> | undefined;
    const createSpy = jest
      .spyOn(toast, "create")
      .mockImplementation(async (options: DecafToastOptions) => {
        captured = options as unknown as Record<string, unknown>;
        return fakeHandle();
      });
    try {
      await toast.inform("Notice", {
        duration: 1234,
        position: "bottom",
        color: "success",
      });
      expect(captured).toMatchObject({
        message: "Notice",
        color: "dark",
        duration: 1234,
        position: "bottom",
      });
    } finally {
      createSpy.mockRestore();
    }
  });

  it("presents a created toast exactly once and returns it", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    const handle = await toast.create({
      message: "Created toast",
      animated: false,
      duration: 0,
    });
    expect(handle).toBeDefined();
    expect(typeof handle.present).toBe("function");
    expect(typeof handle.dismiss).toBe("function");
    await waitFor(() =>
      expect(document.querySelectorAll('[role="status"]').length).toBeGreaterThanOrEqual(1)
    );
    expect(document.querySelectorAll(".dcf-toast-container").length).toBe(1);
    expect(document.querySelector(".dcf-toast-container")?.textContent).toContain(
      "Created toast"
    );
    await cleanup(toast);
  });

  it("presents a toast from show exactly once", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    const createSpy = jest.spyOn(toast, "create");
    await act(async () => {
      await toast.show("Shown toast", { animated: false, duration: 0 });
    });
    expect(createSpy).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeTruthy()
    );
    expect(document.querySelectorAll(".dcf-toast-container").length).toBe(1);
    expect(document.querySelector(".dcf-toast-container")?.textContent).toContain(
      "Shown toast"
    );
    createSpy.mockRestore();
    await cleanup(toast);
  });

  it("presents a toast and dismisses it before presenting its replacement", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    const order: string[] = [];
    const originalCreate = toast.create.bind(toast);
    const createSpy = jest
      .spyOn(toast, "create")
      .mockImplementation(async (options: DecafToastOptions) => {
        const message = String((options as unknown as { message?: string }).message);
        const handle = await originalCreate(options);
        order.push(`present:${message}`);
        const originalDismiss = handle.dismiss.bind(handle);
        handle.dismiss = async (data?: unknown, role?: string) => {
          order.push(`dismiss:${message}`);
          return originalDismiss(data, role);
        };
        return handle;
      });
    await act(async () => {
      await Promise.all([
        toast.show("First", { animated: false, duration: 0 }),
        toast.show("Second", { animated: false, duration: 0 }),
      ]);
    });
    expect(order).toEqual([
      "present:First",
      "dismiss:First",
      "present:Second",
    ]);
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")?.textContent).toContain(
        "Second"
      )
    );
    createSpy.mockRestore();
    await cleanup(toast);
  });

  it("does not stack toasts when show calls overlap", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    await act(async () => {
      await Promise.all([
        toast.show("One", { animated: false, duration: 0 }),
        toast.show("Two", { animated: false, duration: 0 }),
      ]);
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeTruthy()
    );
    expect(document.querySelectorAll(".dcf-toast-container").length).toBe(1);
    expect(document.querySelector(".dcf-toast-container")?.textContent).toContain(
      "Two"
    );
    await cleanup(toast);
  });

  it("serializes concurrent show and error calls without orphaning a toast", async () => {
    const toast = new RgxToast({ animated: false, duration: 30 });
    const showPromise = toast.show("Show toast", {
      animated: false,
      duration: 30,
    });
    const errorPromise = toast.error("Error toast");
    const [, role] = await Promise.all([showPromise, errorPromise]);
    expect(role).toBe("timeout");
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeNull()
    );
  });

  it("maps the legacy cssClass option to the component className input", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    await toast.create({
      message: "Legacy class",
      animated: false,
      duration: 0,
      cssClass: "legacy-class",
      className: "ignored-class",
    } as unknown as DecafToastOptions);
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeTruthy()
    );
    const element = surface();
    expect(element.classList.contains("legacy-class")).toBe(true);
    expect(element.classList.contains("ignored-class")).toBe(false);
    await cleanup(toast);
  });

  it("merges a partial options override over the toast defaults in show", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    let captured: Record<string, unknown> | undefined;
    const originalCreate = toast.create.bind(toast);
    const createSpy = jest
      .spyOn(toast, "create")
      .mockImplementation(async (options: DecafToastOptions) => {
        captured = options as unknown as Record<string, unknown>;
        return originalCreate(options);
      });
    await act(async () => {
      await toast.show("Partial", {
        position: "bottom",
        animated: false,
        duration: 0,
      });
    });
    expect(captured).toMatchObject({
      message: "Partial",
      position: "bottom",
      animated: false,
      duration: 0,
    });
    await waitFor(() =>
      expect(document.querySelector(".position-bottom")).toBeTruthy()
    );
    expect(surface().classList.contains("no-anim")).toBe(true);
    createSpy.mockRestore();
    await cleanup(toast);
  });

  it("keeps DEFAULT_TOAST_OPTIONS unchanged across overrides", async () => {
    const snapshot = { ...DEFAULT_TOAST_OPTIONS };
    const toast = new RgxToast({ duration: 0, animated: false });
    await toast.create({
      message: "Unchanged",
      duration: 0,
      animated: false,
    });
    await cleanup(toast);
    expect(DEFAULT_TOAST_OPTIONS).toEqual(snapshot);
    expect(DEFAULT_TOAST_OPTIONS).not.toHaveProperty("message");
  });

  it("accepts a complete DecafToastOptions object and keeps its values", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    const options = {
      message: "Full toast",
      header: "Full header",
      color: "success",
      duration: 3000,
      position: "middle",
      animated: false,
      className: "full-class",
      buttons: [{ text: "Retry" }],
      icon: "star",
      layout: "stacked",
      translucent: true,
    } as unknown as DecafToastOptions;
    await toast.create(options);
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeTruthy()
    );
    const container = document.querySelector(".dcf-toast-container") as HTMLElement;
    expect(container.classList.contains("position-middle")).toBe(true);
    const element = surface();
    expect(element.classList.contains("full-class")).toBe(true);
    expect(element.classList.contains("translucent")).toBe(true);
    expect(element.classList.contains("layout-stacked")).toBe(true);
    expect(container.textContent).toContain("Full toast");
    expect(container.textContent).toContain("Full header");
    expect(container.textContent).toContain("Retry");
    await cleanup(toast);
  });

  it("destroys the host after didDismiss and resolves without a document", async () => {
    const toast = new RgxToast({ animated: false, duration: 0 });
    const handle = await toast.create({
      message: "Dispose toast",
      animated: false,
      duration: 0,
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-toast-container")).toBeTruthy()
    );
    const host = document.querySelector(".dcf-toast-container")
      ?.parentElement as HTMLElement;
    await handle.dismiss();
    await waitFor(() => expect(host.isConnected).toBe(false));

    const mountSpy = jest
      .spyOn(overlayHost, "mountOverlay")
      .mockReturnValue(undefined);
    try {
      const server = new RgxToast({ animated: false, duration: 0 });
      await expect(server.error("Server error")).resolves.toBeUndefined();
      await expect(server.show("Server toast")).resolves.toBeUndefined();
      const inert = await server.create({
        message: "Inert",
      } as DecafToastOptions);
      await expect(inert.onDidDismiss()).resolves.toEqual({
        data: undefined,
        role: undefined,
      });
    } finally {
      mountSpy.mockRestore();
    }
  });

  it("seeds the singleton with a partial override on the first factory call", () => {
    const first = getRgxToast({ duration: 50, position: "middle" });
    const second = getRgxToast({ duration: 99, position: "top" });
    expect(second).toBe(first);
    expect(first.options.duration).toBe(50);
    expect(first.options.position).toBe("middle");
  });
});
