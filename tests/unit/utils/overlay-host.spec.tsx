/**
 * @jest-environment node
 * @module tests/unit/utils/overlay-host.spec
 * @description Proves the overlay host contract: `undefined` without a `document`, synchronous
 * mounting into `document.body` and a single unmount. Runs under the node environment because
 * jsdom installs `document` as a non-configurable global; the mounting case installs a JSDOM
 * instance itself.
 */
import React from "react";
import { JSDOM } from "jsdom";

const globals = globalThis as unknown as Record<string, unknown>;

describe("overlay host", () => {
  it("returns undefined without document", async () => {
    const { mountOverlay } = await import(
      "../../../src/lib/utils/overlay-host"
    );
    expect(mountOverlay(React.createElement("div"))).toBeUndefined();
  });

  it("mounts into document.body synchronously and unmounts once", async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    globals["window"] = dom.window;
    globals["document"] = dom.window.document;
    globals["navigator"] = dom.window.navigator;
    globals["HTMLElement"] = dom.window.HTMLElement;
    globals["Node"] = dom.window.Node;
    const { mountOverlay } = await import(
      "../../../src/lib/utils/overlay-host"
    );
    const mounted = mountOverlay(
      React.createElement("div", { id: "overlay-probe" }, "mounted")
    );
    expect(mounted).toBeDefined();
    const { host, unmount } = mounted!;
    expect(host.parentElement).toBe(dom.window.document.body);
    expect(host.querySelector("#overlay-probe")?.textContent).toBe("mounted");

    const removeSpy = jest.spyOn(host, "remove");
    unmount();
    unmount();
    expect(host.isConnected).toBe(false);
    expect(removeSpy).toHaveBeenCalledTimes(1);
  });
});
