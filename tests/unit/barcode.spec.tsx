/**
 * @module for-react/barcode.spec
 * @description SAA-1630 probe: the barcode payload -> validated SVG chain through the async
 * renderer helper and the `DecafBarcode` component. Proves attacker payloads are encoded and
 * never emitted as markup, only allowlisted SVG elements and attributes reach the rendered
 * container, and the removed `Barcode` aliases are not exported.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import * as barcode from "../../src/barcode";
import {
  BarcodeTypes,
  createBarcodeContainer,
  renderBarcodeSvg,
  validateBarcodeSvg,
} from "../../src/barcode";
import { DecafBarcode } from "../../src/barcode";

const XSS = "window.__barcodeExecuted=true";
const ALLOWED_SVG_ELEMENTS = new Set(["svg", "defs", "clippath", "rect", "path"]);
const ALLOWED_SVG_ATTRIBUTES = new Set([
  "viewbox",
  "xmlns",
  "width",
  "height",
  "fill",
  "d",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "transform",
  "clip-path",
  "clip-rule",
  "id",
  "opacity",
]);

function hostMarkup(container: HTMLElement): string {
  const host = container.querySelector("[role='img']") as HTMLElement;
  return host ? host.innerHTML : "";
}

async function waitForRendered(container: HTMLElement): Promise<void> {
  await waitFor(() =>
    expect(
      container.querySelector("[role='img'] svg") ??
        container.querySelector("[role='alert']")
    ).not.toBeNull()
  );
}

describe("[SAA-1630] barcode user payload -> validated SVG chain", () => {
  beforeAll(() => {
    (window as any)["__barcodeExecuted"] = false;
  });

  afterEach(() => {
    (window as any)["__barcodeExecuted"] = false;
  });

  it("renders validated SVG through the DecafBarcode host", async () => {
    const { container } = render(
      <DecafBarcode
        value="DECAF-1234-5678"
        type={BarcodeTypes.datamatrix}
        className="barcode-host"
        label="Demo barcode"
      />
    );

    await waitFor(() =>
      expect(container.querySelector("[role='img'] svg")).not.toBeNull()
    );
    const host = container.querySelector("[role='img']") as HTMLElement;
    expect(host).not.toBeNull();
    expect(container.firstElementChild?.classList.contains("barcode-host")).toBe(true);
    expect(host.getAttribute("aria-label")).toBe("Demo barcode");
    expect(host.innerHTML).toMatch(/^<svg[\s\S]*<\/svg>$/);
    expect(() => validateBarcodeSvg(host.innerHTML)).not.toThrow();
  });

  it("qr payload containing an img-onerror vector yields no img handler markup", async () => {
    const { container } = render(
      <DecafBarcode
        value={`<img src=x onerror="${XSS}">`}
        type={BarcodeTypes.qrcode}
      />
    );
    await waitForRendered(container);
    const markup = hostMarkup(container).toLowerCase();

    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("onerror");
    expect(markup).not.toContain("<script");
    expect(markup).not.toContain("<text");
    expect(container.querySelector("img")).toBeNull();
    expect((window as any)["__barcodeExecuted"]).toBe(false);
  });

  it("datamatrix payload with angle-bracket script markup is encoded never emitted as markup", async () => {
    const { container } = render(
      <DecafBarcode
        value={`<script>${XSS}</script>`}
        type={BarcodeTypes.datamatrix}
      />
    );
    await waitForRendered(container);
    const markup = hostMarkup(container).toLowerCase();

    expect(markup).not.toContain("<script");
    expect(container.querySelector("script")).toBeNull();
    expect((window as any)["__barcodeExecuted"]).toBe(false);
  });

  it("alttext option cannot smuggle markup into the rendered svg", async () => {
    const { container } = render(
      <DecafBarcode
        value="ALT"
        type={BarcodeTypes.qrcode}
        options={{ alttext: `" onload="${XSS}` }}
      />
    );
    await waitForRendered(container);
    const markup = hostMarkup(container).toLowerCase();

    expect(markup).not.toContain("onload");
    expect(markup).not.toContain("<text");
    expect((window as any)["__barcodeExecuted"]).toBe(false);
  });

  it("hostile payload still yields a validated svg-only container", async () => {
    const container = await createBarcodeContainer(
      `<svg onload="${XSS}"><rect/></svg>`,
      { bcid: BarcodeTypes.datamatrix }
    );

    if (container) {
      const markup = container.innerHTML.toLowerCase();
      expect(markup).not.toContain("onload");
      expect(markup.startsWith("<svg")).toBe(true);
      expect(container.getAttribute("style")).toMatch(
        /^width: \d+px; height: \d+px;$/
      );
    }
    expect((window as any)["__barcodeExecuted"]).toBe(false);
  });

  it("outerHTML round-trip serializes without injecting attacker markup", async () => {
    const container = await createBarcodeContainer("(01)09501101530003", {
      bcid: BarcodeTypes.datamatrix,
    });
    expect(container).toBeTruthy();
    const outer = container!.outerHTML;
    expect(outer.toLowerCase()).not.toContain("onerror");
    expect(outer.toLowerCase()).not.toContain("<script");
  });

  it("gates the component on validation so malicious output is never bound", async () => {
    const { container } = render(
      <DecafBarcode
        value="SAFE"
        type={BarcodeTypes.datamatrix}
        options={{ backgroundcolor: '#ffffff" onload="alert(1)' as never }}
      />
    );

    await waitFor(() =>
      expect(container.querySelector("[role='alert']")).not.toBeNull()
    );
    expect(hostMarkup(container)).toBe("");
    expect(container.innerHTML.toLowerCase()).not.toContain("onload");
    expect((window as any)["__barcodeExecuted"]).toBe(false);
  });

  it("produces only allowlisted elements and attributes in the rendered svg", async () => {
    const { container } = render(
      <DecafBarcode value="https://example.test/barcode?batch=42" />
    );
    await waitFor(() =>
      expect(container.querySelector("[role='img'] svg")).not.toBeNull()
    );
    const host = container.querySelector("[role='img']") as HTMLElement;
    const root = host.firstElementChild as Element;
    const elements = [root, ...Array.from(root.querySelectorAll("*"))];

    for (const element of elements) {
      expect(element.namespaceURI).toBe("http://www.w3.org/2000/svg");
      expect(ALLOWED_SVG_ELEMENTS.has(element.localName.toLowerCase())).toBe(true);
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.localName.toLowerCase();
        expect(name.startsWith("on")).toBe(false);
        expect(ALLOWED_SVG_ATTRIBUTES.has(name)).toBe(true);
      }
    }
  });

  it("keeps renderBarcodeSvg output equivalent to the rendered markup", async () => {
    const expected = await renderBarcodeSvg("DECAF-1234-5678", {
      bcid: BarcodeTypes.datamatrix,
    });
    const { container } = render(<DecafBarcode value="DECAF-1234-5678" />);
    await waitFor(() =>
      expect(container.querySelector("[role='img'] svg")).not.toBeNull()
    );
    const bound = hostMarkup(container);
    const viewBox = expected.match(/viewBox="[^"]+"/)?.[0] ?? "";

    expect(viewBox).not.toBe("");
    expect(bound).toContain(viewBox);
    expect(validateBarcodeSvg(bound)).toBe(bound);
  });

  it("does not export the removed Barcode aliases", () => {
    expect(Object.keys(barcode)).not.toContain("Barcode");
    expect(Object.keys(barcode)).not.toContain("BarcodeComponent");
    expect("Barcode" in barcode).toBe(false);
    expect("BarcodeComponent" in barcode).toBe(false);
    expect((barcode as Record<string, unknown>).Barcode).toBeUndefined();
    expect((barcode as Record<string, unknown>).BarcodeComponent).toBeUndefined();
  });
});
