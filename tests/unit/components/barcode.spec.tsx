/**
 * @module tests/unit/components/barcode.spec
 * @description Proves the `DecafBarcode` contract: folder, theme, stories and docs, prop mapping
 * and untrimmed payload forwarding, StrictMode and server rendering without `forwardRef`, empty
 * and error states, theme slots and `data-uid`, translation and dark palette class, every
 * symbology, replacement on input change, stale result drops, sanitization of the rendered DOM,
 * fail-closed validation and explicit idempotent registration.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as barcodeEntry from "../../../src/barcode";
import * as barcodeRenderer from "../../../src/barcode/barcode-renderer/barcode-renderer";
import { BarcodeTypes } from "../../../src/barcode/barcode-renderer/constants";
import { validateBarcodeSvg } from "../../../src/barcode/barcode-renderer/barcode-renderer";
import {
  DecafBarcode,
  type DecafBarcodeProps,
} from "../../../src/barcode/components/barcode/DecafBarcode";
import {
  barcodeTheme,
  type IBarcodeTheme,
} from "../../../src/barcode/components/barcode/theme";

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

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderBarcode(
  props: DecafBarcodeProps = {},
  services: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafBarcodeProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafBarcode {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafBarcodeProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function hasAllTokens(element: Element | null, classes: string): boolean {
  if (!element) return false;
  return classes
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => element.classList.contains(token));
}

describe("DecafBarcode", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        component: {
          barcode: {
            label: "Barcode",
            error: "Unable to render this barcode.",
            empty: "Enter a value to render a barcode.",
          },
          loading: { loading: "Loading..." },
        },
        "custom.barcode.label": "Custom Barcode",
      },
      pt: {
        component: {
          barcode: {
            label: "Código de barras",
            error: "Não foi possível gerar este código de barras.",
            empty: "Introduza um valor para gerar um código de barras.",
          },
          loading: { loading: "A carregar..." },
        },
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("ships its folder theme parity stories and documentation and overrides every slot", async () => {
    const folder = path.resolve(
      __dirname,
      "../../../src/barcode/components/barcode"
    );
    for (const file of [
      "DecafBarcode.tsx",
      "theme.ts",
      "README.md",
      "DecafBarcode.stories.tsx",
    ]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(themeSource).not.toMatch(/^\s*import\s+(?!type)/m);
    expect(barcodeTheme).toEqual({
      root: "dcf-barcode block w-full",
      container: "flex w-full justify-center overflow-auto",
      empty: "w-full",
      error: "text-sm font-semibold text-error-600 dark:text-error-500",
    });
    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafBarcode.stories.tsx"),
      "utf8"
    );
    for (const story of [
      "Default",
      "Symbologies",
      "LargePayload",
      "InvalidPayload",
      "Empty",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect(storiesSource).toMatch(
        new RegExp(`export const ${story}\\b`)
      );
    }
    expect(
      fs.readFileSync(path.join(folder, "README.md"), "utf8")
    ).toContain("Gotchas (do not regress)");
    const oldFiles = [
      "../../../src/barcode/components/Barcode.tsx",
      "../../../src/barcode/components/barcode-renderer.ts",
      "../../../src/barcode/components/index.ts",
    ];
    for (const oldFile of oldFiles) {
      expect(fs.existsSync(path.resolve(__dirname, oldFile))).toBe(false);
    }

    const rendered = renderBarcode({ value: "DECAF-1234-5678" });
    await waitFor(() =>
      expect(rendered.container.querySelector("svg")).not.toBeNull()
    );
    expectThemeOverrideRendered<IBarcodeTheme>({
      theme: barcodeTheme,
      rerender: (theme) =>
        rendered.rerender({ value: "DECAF-1234-5678", theme }),
      container: rendered.container,
    });
    rendered.unmount();

    const empty = renderBarcode({ value: "" });
    expectThemeOverrideRendered<IBarcodeTheme>({
      theme: barcodeTheme,
      rerender: (theme) => empty.rerender({ value: "", theme }),
      container: empty.container,
    });
    empty.unmount();

    const failed = renderBarcode({
      value: "CODE",
      type: "invalid" as never,
    });
    await waitFor(() =>
      expect(failed.container.querySelector('[role="alert"]')).not.toBeNull()
    );
    expectThemeOverrideRendered<IBarcodeTheme>({
      theme: barcodeTheme,
      rerender: (theme) =>
        failed.rerender({ value: "CODE", type: "invalid" as never, theme }),
      container: failed.container,
    });
  });

  it("accepts the common props and drives value type and options from props", async () => {
    const renderSpy = jest.spyOn(barcodeRenderer, "renderBarcodeSvg");
    const onRenderError = jest.fn();
    const { container, rerender } = renderBarcode({
      value: "  CODE  ",
      type: BarcodeTypes.qrcode,
      options: { scale: 4 },
      label: "custom.barcode.label",
      className: "caller-class",
      uid: "custom-uid",
      locale: "en",
      refreshing: false,
      enableDarkMode: true,
      onRenderError,
    });

    await waitFor(() =>
      expect(renderSpy).toHaveBeenCalledWith("  CODE  ", {
        bcid: BarcodeTypes.qrcode,
        options: { scale: 4 },
      })
    );
    await waitFor(() =>
      expect(container.querySelector("svg")).not.toBeNull()
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute("data-uid")).toBe("custom-uid");
    expect(root.classList.contains("caller-class")).toBe(true);
    expect(container.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(
      "Custom Barcode"
    );

    rerender({
      value: "NEXT-CODE",
      type: BarcodeTypes.datamatrix,
      options: { scale: 6 },
      uid: "custom-uid",
      locale: "en",
      refreshing: true,
    });
    await waitFor(() =>
      expect(renderSpy).toHaveBeenCalledWith("NEXT-CODE", {
        bcid: BarcodeTypes.datamatrix,
        options: { scale: 6 },
      })
    );
    await waitFor(() =>
      expect(container.querySelector("svg")).not.toBeNull()
    );
    expect(onRenderError).not.toHaveBeenCalled();
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/barcode/components/barcode/DecafBarcode.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafBarcode value="STRICT-CODE" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() =>
      expect(strict.container.querySelectorAll("svg")).toHaveLength(1)
    );
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafBarcode value="SERVER-CODE" uid="server-uid" />
      );
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain('role="img"');
      expect(html).toContain('aria-label="Barcode"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("renders the empty state for empty or whitespace-only values", () => {
    for (const value of ["", "  \n  "]) {
      const renderSpy = jest.spyOn(barcodeRenderer, "renderBarcodeSvg");
      const { container, unmount } = renderBarcode({ value });
      const card = container.querySelector(".dcf-card");
      expect(card).not.toBeNull();
      expect(container.textContent).toContain(
        "Enter a value to render a barcode."
      );
      expect(container.querySelector("svg")).toBeNull();
      expect(container.querySelector('[role="alert"]')).toBeNull();
      expect(
        container.querySelector('[role="img"]')?.hasAttribute("hidden")
      ).toBe(true);
      expect(renderSpy).not.toHaveBeenCalled();
      unmount();
      renderSpy.mockRestore();
    }
  });

  it("exposes all theme slots merges className and sets a stable data-uid", async () => {
    const rendered = renderBarcode({ value: "CODE", className: "caller-class" });
    await waitFor(() =>
      expect(rendered.container.querySelector("svg")).not.toBeNull()
    );
    const root = rendered.container.firstElementChild as HTMLElement;
    expect(hasAllTokens(root, barcodeTheme.root)).toBe(true);
    expect(root.classList.contains("caller-class")).toBe(true);
    expect(hasAllTokens(rendered.container.querySelector('[role="img"]'), barcodeTheme.container)).toBe(true);
    const uid = root.getAttribute("data-uid");
    expect(uid).toBeTruthy();
    expect(uid).toMatch(/^[A-Za-z0-9_-]+$/);

    rendered.rerender({ value: "CODE", className: "caller-class" });
    expect(
      (rendered.container.firstElementChild as HTMLElement).getAttribute("data-uid")
    ).toBe(uid);

    const empty = renderBarcode({ value: "" });
    expect(
      hasAllTokens(empty.container.querySelector(".dcf-card"), barcodeTheme.empty)
    ).toBe(true);
    empty.unmount();

    const failed = renderBarcode({ value: "CODE", type: "invalid" as never });
    await waitFor(() =>
      expect(failed.container.querySelector('[role="alert"]')).not.toBeNull()
    );
    expect(
      hasAllTokens(failed.container.querySelector('[role="alert"]'), barcodeTheme.error)
    ).toBe(true);
  });

  it("renders the translated label and aria-label on the role img container", () => {
    const translated = renderBarcode({ value: "", label: "custom.barcode.label" });
    const containerElement = translated.container.querySelector('[role="img"]');
    expect(containerElement).not.toBeNull();
    expect(containerElement?.getAttribute("aria-label")).toBe("Custom Barcode");
    translated.unmount();

    const defaultLabel = renderBarcode({ value: "" });
    expect(
      defaultLabel.container
        .querySelector('[role="img"]')
        ?.getAttribute("aria-label")
    ).toBe("Barcode");
    defaultLabel.unmount();

    const portuguese = renderBarcode(
      { value: "", label: "" },
      { translate: new RgxTranslateService("pt", "en") }
    );
    expect(
      portuguese.container
        .querySelector('[role="img"]')
        ?.getAttribute("aria-label")
    ).toBe("Código de barras");
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderBarcode({ value: "" }, { media });
      const root = () => container.firstElementChild as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ value: "", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ value: "", enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders one validated svg for every supported symbology", async () => {
    for (const type of Object.values(BarcodeTypes)) {
      const value =
        type === BarcodeTypes.gs1datamatrix
          ? "(01)09501101530003(17)261231"
          : "DECAF-1234-5678";
      const { container, unmount } = renderBarcode({ value, type });
      await waitFor(() =>
        expect(container.querySelectorAll("svg")).toHaveLength(1)
      );
      const svg = container.querySelector('[role="img"] svg') as SVGSVGElement;
      expect(svg).not.toBeNull();
      const [, , vbWidth, vbHeight] = (svg.getAttribute("viewBox") ?? "")
        .split(/\s+/)
        .map(Number);
      expect(vbWidth).toBeGreaterThan(0);
      expect(vbHeight).toBeGreaterThan(0);
      expect(svg.getAttribute("width")).toBe(String(vbWidth));
      expect(svg.getAttribute("height")).toBe(String(vbHeight));
      const host = container.querySelector('[role="img"]') as HTMLElement;
      expect(() => validateBarcodeSvg(host.innerHTML)).not.toThrow();
      unmount();
    }
  });

  it("re-renders and replaces the previous svg when value type or options change", async () => {
    const { container, rerender } = renderBarcode({ value: "FIRST-CODE" });
    await waitFor(() =>
      expect(container.querySelector("svg")).not.toBeNull()
    );
    let previous = container.querySelector("svg")?.outerHTML;
    const nextProps: DecafBarcodeProps[] = [
      { value: "SECOND-CODE" },
      { type: BarcodeTypes.qrcode },
      { options: { scale: 3 } },
    ];
    let current: DecafBarcodeProps = { value: "FIRST-CODE" };
    for (const next of nextProps) {
      current = { ...current, ...next };
      rerender(current);
      await waitFor(() => {
        const svg = container.querySelector("svg");
        expect(svg).not.toBeNull();
        expect(svg?.outerHTML).not.toBe(previous);
      });
      const nextMarkup = container.querySelector("svg")?.outerHTML;
      expect(nextMarkup).toBeTruthy();
      expect(container.querySelector('[role="img"]')?.children).toHaveLength(1);
      expect(container.querySelectorAll("svg")).toHaveLength(1);
      previous = nextMarkup;
    }
  });

  it("drops the result of superseded inputs", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const renderSpy = jest
      .spyOn(barcodeRenderer, "renderBarcodeSvg")
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);
    const onRenderError = jest.fn();

    const { container, rerender } = renderBarcode({
      value: "FIRST",
      onRenderError,
    });
    rerender({ value: "SECOND", onRenderError });

    const secondSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M1 1"/></svg>';
    const firstSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M2 2"/></svg>';

    await act(async () => {
      second.resolve(secondSvg);
      await second.promise;
    });
    await waitFor(() =>
      expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe(
        "0 0 10 10"
      )
    );

    await act(async () => {
      first.resolve(firstSvg);
      await first.promise;
    });
    expect(renderSpy).toHaveBeenCalledTimes(2);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe(
      "0 0 10 10"
    );
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(onRenderError).not.toHaveBeenCalled();
  });

  it("renders no scripts foreign objects event attributes or scheme links", async () => {
    const { container } = renderBarcode({ value: "SECURE-CODE" });
    await waitFor(() =>
      expect(container.querySelector("svg")).not.toBeNull()
    );
    const root = container.querySelector("svg") as SVGElement;
    expect(root).not.toBeNull();
    for (const element of [root, ...Array.from(root.querySelectorAll("*"))]) {
      expect(["script", "foreignobject"]).not.toContain(
        element.localName.toLowerCase()
      );
      for (const attribute of Array.from(element.attributes)) {
        expect(attribute.name.toLowerCase()).not.toMatch(/^on/);
        if (["href", "xlink:href"].includes(attribute.name.toLowerCase())) {
          expect(attribute.value).not.toMatch(/^(?:javascript|vbscript|data):/i);
        }
      }
    }
    expect(container.innerHTML).not.toMatch(/<script|onerror\s*=|onload\s*=/i);
  });

  it("fails closed and emits on a payload over 4096 characters", async () => {
    const onRenderError = jest.fn();
    const node = { emit: jest.fn() } as never;
    const { container } = renderBarcode({
      value: "x".repeat(4097),
      node,
      onRenderError,
    });
    await waitFor(() =>
      expect(container.querySelector('[role="alert"]')).not.toBeNull()
    );
    const alert = container.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toBe("Unable to render this barcode.");
    expect(hasAllTokens(alert, barcodeTheme.error)).toBe(true);
    expect(container.querySelector("svg")).toBeNull();
    expect(
      container.querySelector('[role="img"]')?.hasAttribute("hidden")
    ).toBe(true);
    expect(onRenderError).toHaveBeenCalledTimes(1);
    expect(onRenderError.mock.calls[0][0]).toContain("4096");
    expect((node as { emit: jest.Mock }).emit).toHaveBeenCalledTimes(1);
    expect((node as { emit: jest.Mock }).emit).toHaveBeenCalledWith(
      "renderErrorEvent",
      onRenderError.mock.calls[0][0]
    );
  });

  it("fails closed for an invalid symbology and invalid option value", async () => {
    const invalidCases: DecafBarcodeProps[] = [
      { value: "CODE", type: "invalid" as never },
      {
        value: "CODE",
        type: BarcodeTypes.datamatrix,
        options: { scale: 101 },
      },
    ];
    for (const props of invalidCases) {
      const onRenderError = jest.fn();
      const { container, unmount } = renderBarcode({
        ...props,
        onRenderError,
      });
      await waitFor(() =>
        expect(container.querySelector('[role="alert"]')).not.toBeNull()
      );
      expect(container.querySelector("svg")).toBeNull();
      expect(container.querySelector('[role="img"]')?.children).toHaveLength(0);
      expect(onRenderError).toHaveBeenCalledTimes(1);
      unmount();
    }
  });

  it("recovers from an error when the inputs become valid", async () => {
    const onRenderError = jest.fn();
    const { container, rerender } = renderBarcode({
      value: "CODE",
      type: "invalid" as never,
      onRenderError,
    });
    await waitFor(() =>
      expect(container.querySelector('[role="alert"]')).not.toBeNull()
    );
    rerender({
      value: "CODE",
      type: BarcodeTypes.datamatrix,
      onRenderError,
    });
    await waitFor(() =>
      expect(container.querySelector('[role="alert"]')).toBeNull()
    );
    await waitFor(() =>
      expect(container.querySelectorAll("svg")).toHaveLength(1)
    );
    expect(
      container.querySelector('[role="img"]')?.hasAttribute("hidden")
    ).toBe(false);
  });

  it("does not register ngx-decaf-barcode on import and registers it idempotently on request", () => {
    expect(barcodeEntry.DecafBarcode).toBe(DecafBarcode);
    expect(RgxComponentRegistry.get("ngx-decaf-barcode")).toBeUndefined();

    barcodeEntry.registerBarcodeComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-barcode");
    expect(entry.component).toBe(DecafBarcode);
    expect(entry.kind).toBe("display");

    expect(() => barcodeEntry.registerBarcodeComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-barcode").component).toBe(
      DecafBarcode
    );
  });

  it("documents the entry renderer and component contracts in the READMEs", () => {
    const entryReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/barcode/README.md"),
      "utf8"
    );
    const rendererReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/barcode/barcode-renderer/README.md"),
      "utf8"
    );
    const componentReadme = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/barcode/components/barcode/README.md"
      ),
      "utf8"
    );

    for (const token of [
      "renderBarcodeSvg",
      "createBarcodeContainer",
      "validateBarcodeSvg",
      "DecafBarcode",
      "registerBarcodeComponents",
      "white background",
      "4096",
      "ESM-only",
      "lazily",
    ]) {
      expect(entryReadme).toContain(token);
    }
    expect(entryReadme).not.toMatch(/\|\s*`Barcode`\s*\|/);
    expect(entryReadme).not.toMatch(/\|\s*`BarcodeComponent`\s*\|/);

    for (const token of [
      "Security contracts: do not regress",
      "DOMParser",
      "4096",
      "white background",
      "at least one unit of padding",
      "createBarcodeContainer",
      "validateBarcodeSvg",
    ]) {
      expect(rendererReadme).toContain(token);
    }

    for (const token of [
      "DecafBarcode",
      "ngx-decaf-barcode",
      "registerBarcodeComponents",
      "Gotchas (do not regress)",
      'role="img"',
      'role="alert"',
      "dangerouslySetInnerHTML",
      "validateBarcodeSvg",
      "replaceChildren",
    ]) {
      expect(componentReadme).toContain(token);
    }
  });
});
