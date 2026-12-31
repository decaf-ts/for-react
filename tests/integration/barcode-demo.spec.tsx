/**
 * @module tests/integration/barcode-demo.spec
 * @description End-to-end coverage of the barcode demo route model (`demo/models/BarcodePageModel.ts`)
 * rendered through the library renderer: the payload textarea, symbology select and scale range
 * update the barcode preview and the translated character count; the empty payload clears both.
 * Mirrors the for-angular barcode model route.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerBarcodeComponents } from "../../src/barcode";
import { BarcodePageModel } from "../../demo/models/BarcodePageModel";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerBarcodeComponents();
});

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    ...originalCache,
    en: JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>,
  };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function renderPage(): void {
  render(<DecafRenderer model={new BarcodePageModel()} />);
}

function preview(): HTMLElement | null {
  return document.querySelector(".dcf-barcode");
}

function previewMarkup(): string {
  const svg = preview()?.querySelector("svg");
  return svg ? svg.outerHTML : "";
}

async function waitForSvg(): Promise<void> {
  await waitFor(() => expect(previewMarkup()).toMatch(/^<svg[\s\S]*<\/svg>$/));
}

describe("Barcode demo route model — end to end", () => {
  it("renders the default DataMatrix payload as validated SVG", async () => {
    renderPage();

    expect(preview()).not.toBeNull();
    expect(screen.getByText("15 characters encoded")).toBeDefined();
    await waitForSvg();
    expect(preview()?.querySelectorAll("svg")).toHaveLength(1);
  });

  it("re-renders the SVG and the count when the payload changes", async () => {
    renderPage();
    await waitForSvg();
    const initial = previewMarkup();

    fireEvent.change(screen.getByLabelText("Payload"), {
      target: { value: "NEW-PAYLOAD-0001" },
    });

    await waitFor(() => expect(previewMarkup()).not.toBe(initial));
    expect(screen.getByText("16 characters encoded")).toBeDefined();
  });

  it("re-renders the SVG when the symbology changes", async () => {
    renderPage();
    await waitForSvg();
    const dataMatrix = previewMarkup();

    fireEvent.click(screen.getByRole("combobox", { name: "Symbology" }));
    fireEvent.click(screen.getByRole("option", { name: "qrcode" }));

    await waitFor(() => expect(previewMarkup()).not.toBe(dataMatrix));
    expect(previewMarkup()).toContain("<svg");
  });

  it("clears the barcode and the count for an empty payload", async () => {
    renderPage();
    await waitForSvg();

    fireEvent.change(screen.getByLabelText("Payload"), {
      target: { value: "   " },
    });

    await waitFor(() => expect(previewMarkup()).toBe(""));
    expect(screen.queryByText(/characters encoded/)).toBeNull();
  });

  it("restores the payload, symbology, scale and preview from the Reset button", async () => {
    renderPage();
    await waitForSvg();
    const initial = previewMarkup();

    fireEvent.change(screen.getByLabelText("Payload"), {
      target: { value: "HELLO" },
    });
    fireEvent.click(screen.getByRole("combobox", { name: "Symbology" }));
    fireEvent.click(screen.getByRole("option", { name: "qrcode" }));
    const scale = screen.getByLabelText("Scale") as HTMLInputElement;
    fireEvent.input(scale, { target: { value: "7" } });
    fireEvent.change(scale, { target: { value: "7" } });

    await waitFor(() =>
      expect(screen.getByLabelText("Payload")).toHaveProperty("value", "HELLO")
    );
    expect(scale.value).toBe("7");

    fireEvent.click(screen.getByRole("button", { name: /reset/i }));

    await waitFor(() =>
      expect(screen.getByLabelText("Payload")).toHaveProperty(
        "value",
        "DECAF-1234-5678"
      )
    );
    expect(scale.value).toBe("4");
    expect(
      screen.getByRole("combobox", { name: "Symbology" }).textContent
    ).toContain("datamatrix");
    expect(screen.getByText("15 characters encoded")).toBeDefined();
    await waitFor(() => expect(previewMarkup()).toBe(initial));
  });
});
