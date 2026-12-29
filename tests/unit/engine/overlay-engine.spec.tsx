/**
 * @jest-environment node
 * @module tests/unit/engine/overlay-engine.spec
 * @description Proves the engine overlay delegation: `getModal` lazily loads the modal helper,
 * defaults `globals.operation` and returns the presented adapter; `getModal` rejects with an
 * `InternalError` without `document`; `getToast`/`getSpinner` delegate to the `RgxToast`/
 * `RgxSpinner` singletons; the legacy bridge and static modal import are gone; and
 * `RgxTransactionHandler` keeps reporting through `getRgxToast`.
 */
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { act } from "react";
import { InternalError, OperationKeys } from "@decaf-ts/db-decorators";
import type { IDecafModal } from "@decaf-ts/ui-decorators";
import { getRgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { getRgxToast } from "../../../src/lib/utils/RgxToast";
import { getRgxSpinner } from "../../../src/lib/utils/RgxSpinner";
import { RgxTransactionHandler } from "../../../src/lib/handlers/RgxTransactionHandler";

const ROOT = path.join(__dirname, "../../..");

function installDom(): void {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/",
  });
  const globals = globalThis as unknown as Record<string, unknown>;
  globals["window"] = dom.window;
  globals["document"] = dom.window.document;
  globals["navigator"] = dom.window.navigator;
  globals["HTMLElement"] = dom.window.HTMLElement;
  globals["Node"] = dom.window.Node;
  globals["CustomEvent"] = dom.window.CustomEvent;
  globals["Event"] = dom.window.Event;
  globals["Element"] = dom.window.Element;
  globals["DocumentFragment"] = dom.window.DocumentFragment;
  globals["NodeFilter"] = dom.window.NodeFilter;
  globals["SVGElement"] = dom.window.SVGElement;
  globals["MutationObserver"] = dom.window.MutationObserver;
  globals["requestAnimationFrame"] = (callback: FrameRequestCallback): number =>
    setTimeout(() => callback(Date.now()), 0) as unknown as number;
  globals["cancelAnimationFrame"] = (id: number): void =>
    clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
  globals["IS_REACT_ACT_ENVIRONMENT"] = true;
}

describe("overlay engine delegation", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await new Promise<void>((resolve) => setTimeout(resolve, 200));
    if (typeof document !== "undefined") {
      document
        .querySelectorAll("ion-modal")
        .forEach((element) => element.remove());
    }
  });

  it("getModal rejects with an InternalError on the server without document", async () => {
    expect(typeof document).toBe("undefined");
    const engine = getRgxRenderingEngine();
    await expect(
      engine.getModal({ title: "Server modal" } as never)
    ).rejects.toBeInstanceOf(InternalError);
    await expect(
      engine.getModal({ title: "Server modal" } as never)
    ).rejects.toThrow(/document/i);
  });

  it("getModal lazily loads the modal helper defaults operation create and returns the adapter", async () => {
    installDom();
    const engine = getRgxRenderingEngine();
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await engine.getModal({
        uid: "engine-modal",
        title: "Engine Modal",
        globals: {},
      } as never);
    });
    expect(adapter).toBeDefined();
    expect(adapter!.isOpen).toBe(true);
    expect(adapter!.title).toBe("Engine Modal");
    expect(adapter!.globals?.["operation"]).toBe(OperationKeys.CREATE);
    expect((adapter!.modal as HTMLElement).tagName).toBe("ION-MODAL");
    for (const member of [
      "prepare",
      "present",
      "create",
      "cancel",
      "confirm",
      "handleEvent",
      "handleWillDismiss",
      "handleExpandToggle",
    ]) {
      expect([
        member,
        typeof (adapter as unknown as Record<string, unknown>)[member],
      ]).toEqual([member, "function"]);
    }
    await act(async () => {
      await adapter!.handleWillDismiss({ detail: { data: "done" } });
    });
  });

  it("getToast and getSpinner delegate to the RgxToast and RgxSpinner singletons", async () => {
    const engine = getRgxRenderingEngine();
    const toast = await engine.getToast({ duration: 1234 });
    expect(toast).toBe(getRgxToast());
    expect(toast.options.duration).toBe(1234);
    for (const member of [
      "options",
      "error",
      "warn",
      "success",
      "inform",
      "show",
      "create",
    ]) {
      expect([
        member,
        typeof (toast as unknown as Record<string, unknown>)[member],
      ]).not.toEqual([member, "undefined"]);
    }

    const spinner = await engine.getSpinner({ message: "Loading" });
    expect(spinner).toBe(getRgxSpinner());
    for (const member of [
      "isVisible",
      "show",
      "update",
      "remove",
      "getOptions",
      "getMessage",
    ]) {
      expect([
        member,
        typeof (spinner as unknown as Record<string, unknown>)[member],
      ]).toEqual([member, "function"]);
    }
  });

  it("removes presentModalBridge and the static modal import from the engine source", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/engine/RgxRenderingEngine.tsx"),
      "utf8"
    );
    expect(source).not.toContain("presentModalBridge");
    expect(source).not.toMatch(/^import[^\n]*components\/modal/m);
    expect(source).toContain("../components/modal/modal.helpers.js");
    expect(source).toContain("typeof document === \"undefined\"");
  });

  it("keeps RgxTransactionHandler reporting through getRgxToast", () => {
    const handler = new RgxTransactionHandler({
      props: {},
    } as never);
    expect(handler.toast).toBe(getRgxToast());
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/handlers/RgxTransactionHandler.ts"),
      "utf8"
    );
    expect(source).toContain("getRgxToast");
    expect(source).not.toContain("RgxModal");
  });
});
