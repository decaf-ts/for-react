/**
 * @module for-react/barcode-sink-gate.spec
 * @summary SAA-1915 AC #2 - the component's own validator gate, independently of the encoder.
 * @description `renderBarcodeSvg` validates its own output, so the SAA-1630 probe only ever
 * exercises failures raised inside the renderer. This suite spies `renderBarcodeSvg` and forces
 * it to resolve already-rendered hostile or clean markup, then proves `DecafBarcode` still runs
 * its explicit `validateBarcodeSvg` gate, binds an imported SVG node, and never hands the
 * markup string to an HTML string sink.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import * as renderer from "../../src/barcode/barcode-renderer/barcode-renderer";
import { DecafBarcode } from "../../src/barcode/components/barcode/DecafBarcode";
import { BarcodeTypes } from "../../src/barcode/barcode-renderer/constants";

const ExecutionFlag = "window.__barcodeSinkExecuted=true";

const HOSTILE_ONLOAD = `<svg xmlns="http://www.w3.org/2000/svg" onload="${ExecutionFlag}"><rect width="10" height="10"/></svg>`;
const HOSTILE_SCRIPT = `<svg xmlns="http://www.w3.org/2000/svg"><script>${ExecutionFlag}</script></svg>`;
const CLEAN_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="100%" height="100%" fill="#ffffff"></rect><path d="M1 1"></path></svg>';

interface InnerHtmlTracker {
  writes: string[];
  restore: () => void;
}

/**
 * Instruments the `innerHTML` accessor jsdom installs on the DOM prototype so the test can
 * observe every HTML string sink assignment (including `dangerouslySetInnerHTML`). Returns the
 * recorded writes plus a restore callback.
 */
function trackInnerHtmlWrites(): InnerHtmlTracker {
  let proto: object | null = document.createElement("div");
  while (proto) {
    const descriptor = Object.getOwnPropertyDescriptor(proto, "innerHTML");
    if (descriptor?.get && descriptor.set) {
      const writes: string[] = [];
      const originalSet = descriptor.set;
      Object.defineProperty(proto, "innerHTML", {
        configurable: true,
        enumerable: descriptor.enumerable ?? true,
        get: descriptor.get,
        set(this: Element, value: string) {
          writes.push(String(value));
          originalSet.call(this, value);
        },
      });
      return {
        writes,
        restore: () =>
          Object.defineProperty(proto as object, "innerHTML", {
            configurable: true,
            enumerable: descriptor.enumerable ?? true,
            get: descriptor.get,
            set: originalSet,
          }),
      };
    }
    proto = Object.getPrototypeOf(proto);
  }
  throw new Error("jsdom did not expose an innerHTML accessor to instrument");
}

describe("[SAA-1915 AC #2] Barcode independent sink gate", () => {
  beforeEach(() => {
    (window as any)["__barcodeSinkExecuted"] = undefined;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["an onload handler", HOSTILE_ONLOAD],
    ["an inline script", HOSTILE_SCRIPT],
  ])(
    "rejects hostile encoder output with %s before it reaches the DOM",
    async (_label, hostile) => {
      const renderSpy = jest
        .spyOn(renderer, "renderBarcodeSvg")
        .mockResolvedValueOnce(hostile);
      const validateSpy = jest.spyOn(renderer, "validateBarcodeSvg");
      const tracker = trackInnerHtmlWrites();

      let container: HTMLElement;
      try {
        ({ container } = render(
          <DecafBarcode value="SAFE" type={BarcodeTypes.datamatrix} />
        ));
        await waitFor(() =>
          expect(container.querySelector('[role="alert"]')).not.toBeNull()
        );
      } finally {
        tracker.restore();
      }

      expect(renderSpy).toHaveBeenCalledTimes(1);
      expect(validateSpy).toHaveBeenCalledWith(hostile);
      expect(() => renderer.validateBarcodeSvg(hostile)).toThrow(
        /Invalid barcode output/
      );

      expect(container.querySelector("svg")).toBeNull();
      expect(container.querySelector('[role="img"]')?.children).toHaveLength(0);
      expect(document.querySelector("script")).toBeNull();
      expect(
        tracker.writes.some(
          (written) =>
            written.includes("onload") || written.includes("<script")
        )
      ).toBe(false);
      expect((window as any)["__barcodeSinkExecuted"]).toBeUndefined();
    }
  );

  it("runs validateBarcodeSvg on encoder output and writes no HTML string sink", async () => {
    const renderSpy = jest
      .spyOn(renderer, "renderBarcodeSvg")
      .mockResolvedValueOnce(CLEAN_SVG);
    const validateSpy = jest.spyOn(renderer, "validateBarcodeSvg");
    const tracker = trackInnerHtmlWrites();

    let container: HTMLElement;
    try {
      ({ container } = render(
        <DecafBarcode value="SAFE" type={BarcodeTypes.datamatrix} />
      ));
      await waitFor(() =>
        expect(container.querySelector('[role="img"] svg')).not.toBeNull()
      );
    } finally {
      tracker.restore();
    }

    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(validateSpy).toHaveBeenCalledWith(CLEAN_SVG);
    expect(tracker.writes).toEqual([]);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("binds the exact validated markup as an imported svg node when the encoder output passes the gate", async () => {
    jest
      .spyOn(renderer, "renderBarcodeSvg")
      .mockResolvedValueOnce(CLEAN_SVG);
    const validateSpy = jest.spyOn(renderer, "validateBarcodeSvg");
    const tracker = trackInnerHtmlWrites();

    let container: HTMLElement;
    try {
      ({ container } = render(
        <DecafBarcode value="SAFE" type={BarcodeTypes.datamatrix} />
      ));
      await waitFor(() =>
        expect(container.querySelector('[role="img"] svg')).not.toBeNull()
      );
    } finally {
      tracker.restore();
    }

    const parsed = new DOMParser().parseFromString(CLEAN_SVG, "text/html");
    const oracle = parsed.body.firstElementChild as Element;
    const bound = container.querySelector('[role="img"] svg') as SVGSVGElement;

    expect(validateSpy).toHaveBeenCalledWith(CLEAN_SVG);
    expect(tracker.writes).toEqual([]);
    expect(bound).not.toBeNull();
    expect(bound.namespaceURI).toBe("http://www.w3.org/2000/svg");
    const sized = oracle.cloneNode(true) as Element;
    sized.setAttribute("width", "24");
    sized.setAttribute("height", "24");
    expect(bound.outerHTML).toBe(sized.outerHTML);
    expect(bound.getAttribute("width")).toBe("24");
    expect(bound.getAttribute("height")).toBe("24");
  });
});
