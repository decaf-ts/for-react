import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BarcodePage } from "../../demo/pages/BarcodePage";
import { I18nLoader } from "../../src/lib/i18n/Loader";

const BARCODE_TRANSLATIONS = {
  title: "Barcode",
  intro:
    "Render GS1 DataMatrix, DataMatrix and QR payloads to validated SVG.",
  payload_label: "Payload",
  payload_placeholder: "Enter the barcode payload",
  symbology_label: "Symbology",
  scale_label: "Scale",
  reset: "Reset",
  preview_aria: "Rendered barcode preview",
  char_count: "{count} characters",
  error: "This payload cannot be rendered with the selected symbology.",
  empty: "Enter a payload to render a barcode.",
};

const COMPONENT_BARCODE_TRANSLATIONS = {
  label: "Barcode",
  error: "Unable to render this barcode.",
  empty: "Enter a value to render a barcode.",
};

beforeAll(() => {
  const current = I18nLoader.cache["en"] || {};
  I18nLoader.cache["en"] = {
    ...current,
    component: {
      ...(current.component || {}),
      barcode: COMPONENT_BARCODE_TRANSLATIONS,
      loading: { loading: "Loading..." },
    },
    barcode: BARCODE_TRANSLATIONS,
    menu: { ...(current.menu || {}), barcode: "Barcode" },
  };
});

function preview(): HTMLElement | null {
  return document.querySelector(".barcode-page__canvas");
}

function previewMarkup(): string {
  const svg = preview()?.querySelector("svg");
  return svg ? svg.outerHTML : "";
}

function previewLabel(): string | null {
  return preview()
    ?.querySelector('[role="img"]')
    ?.getAttribute("aria-label") ?? null;
}

async function waitForSvg(): Promise<void> {
  await waitFor(() =>
    expect(previewMarkup()).toMatch(/^<svg[\s\S]*<\/svg>$/)
  );
}

describe("Barcode demo page — end to end", () => {
  it("renders the default DataMatrix payload as validated SVG", async () => {
    render(<BarcodePage />);

    expect(preview()).not.toBeNull();
    expect(screen.getByTestId("barcode-chars").textContent).toContain(
      "15 characters"
    );
    await waitForSvg();
    expect(previewLabel()).toBe("Rendered barcode preview");
    expect(preview()?.querySelectorAll("svg")).toHaveLength(1);
  });

  it("re-renders the SVG when the payload changes", async () => {
    render(<BarcodePage />);
    await waitForSvg();
    const initial = previewMarkup();

    fireEvent.change(screen.getByTestId("barcode-payload"), {
      target: { value: "NEW-PAYLOAD-0001" },
    });

    await waitFor(() => expect(previewMarkup()).not.toBe(initial));
    expect(previewMarkup()).toContain("<svg");
    expect(screen.getByTestId("barcode-chars").textContent).toContain(
      "16 characters"
    );
  });

  it("re-renders the SVG when the symbology changes", async () => {
    render(<BarcodePage />);
    await waitForSvg();
    const dataMatrix = previewMarkup();

    fireEvent.change(screen.getByTestId("barcode-symbology"), {
      target: { value: "qrcode" },
    });

    await waitFor(() => expect(previewMarkup()).not.toBe(dataMatrix));
    expect(previewMarkup()).toContain("<svg");
  });

  it("shows the empty state for an empty payload", async () => {
    render(<BarcodePage />);
    await waitForSvg();

    fireEvent.change(screen.getByTestId("barcode-payload"), {
      target: { value: "   " },
    });

    expect(
      await screen.findByText(COMPONENT_BARCODE_TRANSLATIONS.empty)
    ).toBeInTheDocument();
    await waitFor(() => expect(previewMarkup()).toBe(""));
  });

  it("shows the error state when the payload cannot be encoded", async () => {
    render(<BarcodePage />);
    await waitForSvg();

    fireEvent.change(screen.getByTestId("barcode-symbology"), {
      target: { value: "gs1datamatrix" },
    });
    fireEvent.change(screen.getByTestId("barcode-payload"), {
      target: { value: "NOT-A-GS1-PAYLOAD" },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      COMPONENT_BARCODE_TRANSLATIONS.error
    );
    expect(previewMarkup()).toBe("");
  });

  it("reflects the requested scale and restores the defaults on reset", async () => {
    render(<BarcodePage />);
    await waitForSvg();
    const initial = previewMarkup();

    fireEvent.change(screen.getByTestId("barcode-scale"), {
      target: { value: "8" },
    });
    await waitFor(() => expect(previewMarkup()).not.toBe(initial));

    fireEvent.change(screen.getByTestId("barcode-payload"), {
      target: { value: "CHANGED" },
    });
    fireEvent.change(screen.getByTestId("barcode-symbology"), {
      target: { value: "gs1datamatrix" },
    });
    fireEvent.click(screen.getByTestId("barcode-reset"));

    expect(
      (screen.getByTestId("barcode-payload") as HTMLTextAreaElement).value
    ).toBe("DECAF-1234-5678");
    expect(
      (screen.getByTestId("barcode-symbology") as HTMLSelectElement).value
    ).toBe("datamatrix");
    expect(
      (screen.getByTestId("barcode-scale") as HTMLInputElement).value
    ).toBe("4");
    await waitForSvg();
  });
});
