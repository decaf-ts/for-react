/**
 * @module tests/unit/components/scanner.spec
 * @description Component contract for the R31 scanner: folder, theme, stories and docs; props and
 * event bridge; theme slots and overrides; engine boundary and spinner; reads, pause and format
 * filtering; destroy and timers; mask; cameras and torch; close and fullscreen; error and retry
 * flows; manual entry; focus and touch targets; StrictMode/SSR; explicit registration and the
 * shipped scanner catalog keys.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import type { KeyValue } from "../../../src/lib/engine/types";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";
import * as scannerEntry from "../../../src/scanner";
import {
  DecafScanner,
  type DecafScannerProps,
} from "../../../src/scanner/components/scanner/DecafScanner";
import {
  SCANNER_FORMATS,
  SCANNER_MANUAL_MAX_LENGTH,
  SCANNER_PAUSE_AFTER_SCAN,
  scannerTheme,
  type IScannerTheme,
  type ScannerErrorReason,
  type ScannerFormat,
  type ScanResult,
  type IScannerError,
} from "../../../src/scanner/components/scanner/theme";
import type {
  IScannerCode,
  IScannerEngineCallbacks,
} from "../../../src/scanner/zxing-engine";
import { ScannerEngineStub } from "../scanner/zxing-engine.stub";

// The engine adapter owns the camera and the decoder: the spec replaces it with a stub recording options and stops.
jest.mock("../../../src/scanner/zxing-engine", () =>
  jest.requireActual("../scanner/zxing-engine.stub")
);

// The component uses Ionic overlays; the spec replaces them with a deterministic double that renders the
// modal body after the ionMount event, mirroring Ionic React without the jsdom present/dismiss timers.
jest.mock("@ionic/react", () => {
  const React = jest.requireActual("react") as typeof import("react");
  function IonSpinner(props: Record<string, unknown>) {
    const { name, ...rest } = props;
    return React.createElement("ion-spinner", { ...rest, "data-name": name });
  }
  const IonModal = React.forwardRef(
    function IonModal(
      props: Record<string, unknown>,
      ref: React.ForwardedRef<HTMLElement>
    ) {
      const { id, isOpen = false, children } = props;
      const [mounted, setMounted] = React.useState(false);
      const elementRef = React.useRef<HTMLElement | null>(null);
      const propsRef = React.useRef(props);
      propsRef.current = props;
      const assignRef = React.useCallback(
        (node: HTMLElement | null) => {
          elementRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref && typeof ref === "object") {
            (ref as React.MutableRefObject<HTMLElement | null>).current = node;
          }
          if (!node) return;
          (node as HTMLElement & { isOpen?: boolean }).isOpen = Boolean(
            propsRef.current.isOpen
          );
          if (!(node as unknown as { __scannerMockWired?: boolean }).__scannerMockWired) {
            (node as unknown as { __scannerMockWired?: boolean }).__scannerMockWired = true;
            node.addEventListener("ionMount", () => setMounted(true));
            node.addEventListener("didDismiss", (event) => {
              const handler = propsRef.current.onDidDismiss;
              if (typeof handler === "function") handler(event);
            });
          }
        },
        [ref]
      );
      React.useEffect(() => {
        if (elementRef.current) {
          (elementRef.current as HTMLElement & { isOpen?: boolean }).isOpen =
            Boolean(isOpen);
        }
      }, [isOpen]);
      React.useEffect(() => {
        if (isOpen && mounted) {
          const handler = propsRef.current.onDidPresent;
          if (typeof handler === "function") handler();
        }
      }, [isOpen, mounted]);
      return React.createElement(
        "ion-modal",
        { id, ref: assignRef },
        isOpen && mounted ? children : null
      );
    }
  );
  return { IonModal, IonSpinner };
});

interface ScannerCatalog {
  scanner: {
    preview: string;
    loading: string;
    actions: {
      switchCamera: string;
      torchOn: string;
      torchOff: string;
      close: string;
    };
    manual: {
      open: string;
      title: string;
      label: string;
      placeholder: string;
      confirm: string;
      cancel: string;
    };
    errors: {
      title: string;
      retry: string;
      close: string;
    } & Record<ScannerErrorReason, string>;
  };
}

const en = enCatalog as unknown as ScannerCatalog;
const pt = ptCatalog as unknown as ScannerCatalog;

const ZXING: Record<ScannerFormat, number> = {
  qr_code: 11,
  data_matrix: 5,
  code_128: 4,
  code_39: 2,
  ean_13: 7,
  ean_8: 6,
  upc_a: 14,
  upc_e: 15,
};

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

function device(deviceId: string): MediaDeviceInfo {
  return {
    deviceId,
    kind: "videoinput",
    label: deviceId,
    groupId: "g",
  } as MediaDeviceInfo;
}

function read(text: string, format: number): IScannerCode {
  return {
    getText: () => text,
    getBarcodeFormat: () => format,
  };
}

function walkFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

function slotTokens(classes: string): string[] {
  return classes.split(/\s+/).filter(Boolean);
}

function hasAllTokens(element: Element | null, classes: string): boolean {
  if (!element) return false;
  return slotTokens(classes).every((token) =>
    element.classList.contains(token)
  );
}

function expectSlotRenderedOn(root: Element, classes: string): void {
  const elements = [root, ...Array.from(root.querySelectorAll("*"))];
  const rendered = elements.find((element) => hasAllTokens(element, classes));
  if (!rendered) {
    throw new Error(`theme slot classes not rendered: ${classes}`);
  }
}

describe("DecafScanner", () => {
  function removeModals(): void {
    document
      .querySelectorAll("ion-modal")
      .forEach((element) => element.remove());
    document.body.classList.remove("backdrop-no-scroll");
  }

  beforeEach(() => {
    removeModals();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(enCatalog)) as KeyValue,
      pt: JSON.parse(JSON.stringify(ptCatalog)) as KeyValue,
    };
    ScannerEngineStub.instances = [];
  });

  afterEach(async () => {
    cleanup();
    jest.restoreAllMocks();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    removeModals();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  function renderScanner(
    props: DecafScannerProps = {},
    options: { currentLang?: string; media?: RgxMediaService } = {}
  ) {
    const translate = new RgxTranslateService(
      options.currentLang ?? "en",
      "en"
    );
    let current: DecafScannerProps = { ...props };
    const wrap = (next: DecafScannerProps) => (
      <RgxServicesProvider
        translateService={translate}
        mediaService={options.media}
      >
        <DecafScanner {...next} />
      </RgxServicesProvider>
    );
    const result = render(wrap(current));
    const rerender = (next: DecafScannerProps = {}) => {
      current = { ...current, ...next };
      result.rerender(wrap(current));
    };
    return { ...result, rerender, translate };
  }

  function latestEngine(): ScannerEngineStub {
    const instances = ScannerEngineStub.instances;
    if (!instances.length) throw new Error("no scanner engine instance");
    return instances[instances.length - 1];
  }

  function callbacks(): IScannerEngineCallbacks {
    const options = latestEngine().options;
    if (!options) throw new Error("scanner engine options not recorded");
    return options.callbacks;
  }

  async function emit(run: (engine: IScannerEngineCallbacks) => void): Promise<void> {
    await act(async () => {
      run(callbacks());
    });
  }

  async function emitPermission(granted: boolean): Promise<void> {
    await emit((engine) => engine.onPermissionResponse(granted));
  }

  async function emitCamerasFound(found: MediaDeviceInfo[]): Promise<void> {
    await emit((engine) => engine.onCamerasFound(found));
  }

  async function emitCamerasNotFound(): Promise<void> {
    await emit((engine) => engine.onCamerasNotFound());
  }

  async function emitScanComplete(result: IScannerCode | null | undefined): Promise<void> {
    await emit((engine) => engine.onScanComplete(result));
  }

  async function emitScanError(error: unknown = new Error("decoder crashed")): Promise<void> {
    await emit((engine) => engine.onScanError(error));
  }

  async function emitTorchCompatible(compatible: boolean | undefined): Promise<void> {
    await emit((engine) => engine.onTorchCompatible(compatible));
  }

  function action(name: string): HTMLButtonElement | null {
    return document.querySelector(`[data-action="${name}"]`);
  }

  function modalElement(
    kind: "error" | "manual"
  ): HTMLElement & { isOpen?: boolean } {
    const modals = Array.from(document.querySelectorAll("ion-modal"));
    const matched = modals.find((element) =>
      (element.id ?? "").endsWith(`-${kind}-modal`)
    );
    return (matched ?? modals[kind === "error" ? 0 : 1]) as HTMLElement & {
      isOpen?: boolean;
    };
  }

  async function mountModal(kind: "error" | "manual"): Promise<void> {
    const modal = modalElement(kind);
    await act(async () => {
      modal.dispatchEvent(new CustomEvent("ionMount"));
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    });
    await waitFor(() =>
      expect(document.querySelector(`[data-modal="${kind}"]`)).toBeTruthy()
    );
  }

  async function dismissModal(
    kind: "error" | "manual",
    role = "backdrop"
  ): Promise<void> {
    const modal = modalElement(kind);
    await act(async () => {
      (modal as HTMLElement & { isOpen?: boolean }).isOpen = false;
      modal.dispatchEvent(
        new CustomEvent("didDismiss", { detail: { role } })
      );
    });
  }

  async function openManual(): Promise<HTMLInputElement> {
    const opener = action("manual") as HTMLButtonElement;
    opener.focus();
    fireEvent.click(opener);
    await mountModal("manual");
    const input = document.querySelector(
      '[data-modal="manual"] input'
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    return input;
  }

  function typeInto(input: HTMLInputElement, value: string): void {
    fireEvent.change(input, { target: { value } });
  }

  async function unmountAndSettle(view?: { unmount: () => void }): Promise<void> {
    void view;
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
    await act(async () => {
      cleanup();
    });
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    removeModals();
  }

  it("ships the component folder theme stories README and registration helper", () => {
    const root = path.resolve(__dirname, "../../../src/scanner");
    const folder = path.join(root, "components/scanner");
    for (const file of [
      "DecafScanner.tsx",
      "theme.ts",
      "README.md",
      "DecafScanner.stories.tsx",
    ]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    for (const file of [
      "index.ts",
      "public-api.ts",
      "register-scanner.ts",
      "scanner.helpers.ts",
      "zxing-engine.ts",
      "README.md",
    ]) {
      expect(fs.existsSync(path.join(root, file))).toBe(true);
    }
    expect(
      fs.existsSync(
        path.resolve(__dirname, "../scanner/zxing-engine.stub.ts")
      )
    ).toBe(true);
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(/^\s*import\s+(?!type)/m.test(themeSource)).toBe(false);
    expect(Object.keys(scannerTheme)).toHaveLength(20);
    expect(scannerTheme.input).toContain("h-(--dcf-control-height)");
    expect(scannerTheme.input).toContain("text-sm");
    expect(SCANNER_PAUSE_AFTER_SCAN).toBe(2000);
    expect(SCANNER_MANUAL_MAX_LENGTH).toBe(256);
    expect(SCANNER_FORMATS).toHaveLength(8);
    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafScanner.stories.tsx"),
      "utf8"
    );
    for (const story of [
      "Default",
      "RetailFormats",
      "WithClose",
      "Minimal",
      "ShortManualEntry",
      "Fullscreen",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect(storiesSource).toMatch(new RegExp(`export const ${story}\\b`));
    }
    expect(storiesSource).toContain("real camera");
    expect(storiesSource).toContain("browser permission");
    expect(storiesSource).toContain("ZXing browser");
    expect(storiesSource).toContain("library");
    expect(
      fs.readFileSync(path.join(folder, "README.md"), "utf8")
    ).toContain("Gotchas (do not regress)");

    expect(walkFiles(root).filter((file) => file.endsWith(".css"))).toEqual([]);
    const allFiles = walkFiles(root).filter(
      (file) => /\.(tsx?|md)$/.test(file)
    );
    const forbidden = /@zxing\/ngx-scanner|@angular|@ionic\/angular/;
    for (const file of allFiles) {
      expect({
        file: path.relative(root, file),
        forbidden: forbidden.test(fs.readFileSync(file, "utf8")),
      }).toEqual({ file: path.relative(root, file), forbidden: false });
    }
    const zxingNaming = allFiles
      .filter((file) => /\.(tsx?)$/.test(file))
      .filter((file) => fs.readFileSync(file, "utf8").includes("@zxing"))
      .map((file) => path.relative(path.resolve(__dirname, "../../.."), file));
    expect(zxingNaming).toEqual(["src/scanner/zxing-engine.ts"]);
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/scanner/README.md"),
      "utf8"
    );
    const componentReadme = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/scanner/components/scanner/README.md"
      ),
      "utf8"
    );
    for (const token of [
      "DecafScanner",
      "registerScannerComponents",
      "scannerTheme",
      "DEFAULT_SCANNER_FORMATS",
      "SCANNER_FORMATS",
      "SCANNER_MANUAL_MAX_LENGTH",
      "SCANNER_PAUSE_AFTER_SCAN",
      "normalizeFormats",
      "toZxingFormats",
      "fromZxingFormat",
      "isWithinPause",
      "limitManualInput",
      "normalizeManualInput",
      "nextScannerDeviceIndex",
      "fourteen runtime names",
      "aliases are removed",
      "@zxing/browser",
      "@zxing/library",
      "ngx-decaf-scanner",
      "scanner.preview",
      "scanner.loading",
      "scanner.actions",
      "scanner.manual",
      "scanner.errors",
      "Gotchas (do not regress)",
    ]) {
      expect({ entry: token, present: entryReadme.includes(token) }).toEqual({
        entry: token,
        present: true,
      });
    }
    for (const token of [
      "DecafScanner",
      "DecafScannerProps",
      "ngx-decaf-scanner",
      "registerScannerComponents",
      "Gotchas (do not regress)",
      "## Props",
      "## Outputs",
      "## Helpers",
      "## States",
      "## Error flows",
      "## Manual entry",
      "## Engine adapter",
      "## Theme",
      "## Accessibility",
      "## Catalog keys",
      "aliases are removed",
      "dcf-palette-dark",
      'role="status"',
      "aria-busy",
      "sr-only",
      "scanner.preview",
      "scanner.loading",
      "scanner.actions",
      "scanner.manual",
      "scanner.errors",
      "scannerTheme",
      "showCropMask",
      "allowManualInput",
      "manualMaxLength",
      "showClose",
      "fullscreen",
      "pauseAfterScan",
      "enableDarkMode",
      "onScanned",
      "onFailed",
      "onClosed",
      "scannedEvent",
      "failedEvent",
      "closedEvent",
      "@zxing/browser",
      "@zxing/library",
      "zxing-engine.ts",
      "twenty",
      "IonModal",
      "IonSpinner",
      "DecafIcon",
      "previewFitMode",
      "cover",
      "permission-denied",
      "no-camera",
      "unknown",
      "Try again",
    ]) {
      expect({
        component: token,
        present: componentReadme.includes(token),
      }).toEqual({ component: token, present: true });
    }
  });

  it("accepts the reference props defaults and node event bridge", async () => {
    const node = { emit: jest.fn() };
    const onScanned = jest.fn();
    const onFailed = jest.fn();
    const view = renderScanner({
      node: node as never,
      onScanned,
      onFailed,
    });
    const root = view.container.firstElementChild as HTMLElement;
    expect(hasAllTokens(root, scannerTheme.root)).toBe(true);
    expect(root.classList.contains("fixed")).toBe(false);
    expect(root.classList.contains("w-full")).toBe(true);
    expect(view.container.querySelector(".dcf-scanner-mask")).toBeTruthy();
    expect(action("manual")?.textContent?.trim()).toBe(en.scanner.manual.open);
    expect(action("close")).toBeNull();
    const video = view.container.querySelector("video") as HTMLVideoElement;
    expect(video.muted).toBe(true);
    expect(video.autoplay).toBe(true);
    expect(video.outerHTML).toMatch(/playsinline/i);

    await emitPermission(true);
    const payload: ScanResult = {
      text: "ABC",
      format: "qr_code",
      source: "camera",
    };
    await emitScanComplete(read("ABC", ZXING.qr_code));
    expect(onScanned).toHaveBeenCalledWith(payload);
    expect(node.emit).toHaveBeenCalledWith("scannedEvent", payload);

    await emitScanError();
    const failure: IScannerError = {
      reason: "unknown",
      message: en.scanner.errors.unknown,
    };
    expect(onFailed).toHaveBeenCalledWith(failure);
    expect(node.emit).toHaveBeenCalledWith("failedEvent", failure);
    await unmountAndSettle(view);

    const closeNode = { emit: jest.fn() };
    const onClosed = jest.fn();
    const closing = renderScanner({
      showClose: true,
      node: closeNode as never,
      onClosed,
    });
    fireEvent.click(action("close") as HTMLButtonElement);
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(closeNode.emit).toHaveBeenCalledWith("closedEvent");
    await unmountAndSettle(closing);
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/scanner/components/scanner/DecafScanner.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("useImperativeHandle");
    expect(source).not.toContain("Math.random");
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafScanner uid="strict-uid" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      strict.container.firstElementChild?.getAttribute("data-uid")
    ).toBe("strict-uid");
    expect(strict.container.querySelector("video")).toBeTruthy();
    expect(ScannerEngineStub.instances.length).toBeGreaterThanOrEqual(1);
    await act(async () => {
      cleanup();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(ScannerEngineStub.instances.length).toBeGreaterThanOrEqual(1);
    for (const instance of ScannerEngineStub.instances) {
      expect(instance.stopCalls).toBeGreaterThanOrEqual(1);
    }

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(<DecafScanner uid="server-uid" />);
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain("<video");
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain(en.scanner.loading);
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("joins the theme root classes with the caller className and sets a stable data-uid", () => {
    const view = renderScanner({ className: "caller-class" });
    const root = () => view.container.firstElementChild as HTMLElement;
    const uid = root().getAttribute("data-uid");
    expect(uid).toBeTruthy();
    for (const token of slotTokens(scannerTheme.root)) {
      expect(root().classList.contains(token)).toBe(true);
    }
    expect(root().classList.contains("caller-class")).toBe(true);

    view.rerender({ pauseAfterScan: 1500 });
    expect(root().getAttribute("data-uid")).toBe(uid);
    view.rerender({ uid: "fixed-uid" });
    expect(root().getAttribute("data-uid")).toBe("fixed-uid");
  });

  it("renders every theme slot and overrides every slot", async () => {
    const view = renderScanner({ showClose: true });
    const overrideRerender = (theme: unknown) =>
      view.rerender({ theme: theme as DecafScannerProps["theme"] });
    for (const slot of [
      scannerTheme.root,
      scannerTheme.toolbar,
      scannerTheme.iconButton,
      scannerTheme.textButton,
      scannerTheme.frame,
      scannerTheme.preview,
      scannerTheme.mask,
      scannerTheme.maskArea,
      scannerTheme.status,
      scannerTheme.spinner,
      scannerTheme.srOnly,
    ]) {
      expectSlotRenderedOn(view.container, slot);
    }
    expectThemeOverrideRendered<IScannerTheme>({
      theme: scannerTheme,
      rerender: overrideRerender as never,
      container: view.container,
    });

    view.rerender({ fullscreen: true });
    expectSlotRenderedOn(view.container, scannerTheme.rootFullscreen);
    expectThemeOverrideRendered<IScannerTheme>({
      theme: scannerTheme,
      rerender: overrideRerender as never,
      container: view.container,
    });

    await emitPermission(false);
    await mountModal("error");
    for (const slot of [
      scannerTheme.dialog,
      scannerTheme.dialogTitle,
      scannerTheme.dialogText,
      scannerTheme.dialogActions,
      scannerTheme.primaryButton,
      scannerTheme.secondaryButton,
    ]) {
      expectSlotRenderedOn(document.body, slot);
    }
    expectThemeOverrideRendered<IScannerTheme>({
      theme: scannerTheme,
      rerender: overrideRerender as never,
      container: document.body,
    });

    const input = await openManual();
    expect(input).toBeTruthy();
    for (const slot of [
      scannerTheme.dialog,
      scannerTheme.dialogTitle,
      scannerTheme.inputLabel,
      scannerTheme.input,
      scannerTheme.dialogActions,
      scannerTheme.primaryButton,
      scannerTheme.secondaryButton,
    ]) {
      expectSlotRenderedOn(document.body, slot);
    }
    expectThemeOverrideRendered<IScannerTheme>({
      theme: scannerTheme,
      rerender: overrideRerender as never,
      container: document.body,
    });
  });

  it("renders the translated preview toolbar and status strings", async () => {
    const view = renderScanner({ showClose: true });
    const toolbar = view.container.querySelector(
      '[role="toolbar"]'
    ) as HTMLElement;
    expect(toolbar.getAttribute("aria-label")).toBe(en.scanner.preview);
    expect(action("switch-camera")?.getAttribute("aria-label")).toBe(
      en.scanner.actions.switchCamera
    );
    expect(action("torch")?.getAttribute("aria-label")).toBe(
      en.scanner.actions.torchOn
    );
    expect(action("manual")?.textContent?.trim()).toBe(
      en.scanner.manual.open
    );
    expect(action("close")?.getAttribute("aria-label")).toBe(
      en.scanner.actions.close
    );
    const video = view.container.querySelector("video") as HTMLVideoElement;
    expect(video.getAttribute("aria-label")).toBe(en.scanner.preview);
    const status = view.container.querySelector(
      '[role="status"]'
    ) as HTMLElement;
    expect(status).toBeTruthy();
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.getAttribute("aria-label")).toBe(en.scanner.loading);
    const spinner = status.querySelector("ion-spinner") as HTMLElement;
    expect(spinner).toBeTruthy();
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(status.querySelector(".sr-only")?.textContent).toBe(
      en.scanner.loading
    );
    await unmountAndSettle(view);

    const translated = renderScanner(
      { showClose: true },
      { currentLang: "pt" }
    );
    const ptToolbar = translated.container.querySelector(
      '[role="toolbar"]'
    ) as HTMLElement;
    expect(ptToolbar.getAttribute("aria-label")).toBe(pt.scanner.preview);
    expect(action("switch-camera")?.getAttribute("aria-label")).toBe(
      pt.scanner.actions.switchCamera
    );
    expect(action("manual")?.textContent?.trim()).toBe(
      pt.scanner.manual.open
    );
    expect(
      translated.container
        .querySelector('[role="status"]')
        ?.getAttribute("aria-label")
    ).toBe(pt.scanner.loading);
    expect(
      translated.container.querySelector("video")?.getAttribute("aria-label")
    ).toBe(pt.scanner.preview);
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const view = renderScanner({}, { media });
      const root = () => view.container.firstElementChild as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
      view.rerender({ enableDarkMode: false });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      view.rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
      await unmountAndSettle(view);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders the scanner engine with converted formats and cover fit, with a named spinner until permission is granted", async () => {
    const view = renderScanner();
    const engine = latestEngine();
    const options = engine.options!;
    expect(options.video).toBe(view.container.querySelector("video"));
    expect(options.formats).toEqual([5, 4, 11]);
    expect(options.device).toBeUndefined();
    expect(options.torch).toBe(false);
    expect(options.previewFitMode).toBe("cover");
    expect(ScannerEngineStub.instances.length).toBe(1);
    const status = view.container.querySelector(
      '[role="status"]'
    ) as HTMLElement;
    expect(status).toBeTruthy();
    expect(status.getAttribute("aria-label")).toBe(en.scanner.loading);
    expect(status.querySelector("ion-spinner")).toBeTruthy();
    expect(status.querySelector(".sr-only")?.textContent).toBe(
      en.scanner.loading
    );
    const video = view.container.querySelector("video") as HTMLVideoElement;
    expect(hasAllTokens(video, scannerTheme.preview)).toBe(true);
    expect(video.classList.contains("object-cover")).toBe(true);

    await emitPermission(true);
    expect(view.container.querySelector('[role="status"]')).toBeNull();
    expect(ScannerEngineStub.instances.length).toBe(1);

    view.rerender({ formats: ["ean_13", "qr_code"] });
    expect(latestEngine().options!.formats).toEqual([7, 11]);
  });

  it("emits once per code inside pauseAfterScan: 0 and 1500 ms give one, 0 and 2500 ms give two", async () => {
    const nowSpy = jest.spyOn(Date, "now");
    let now = 10_000;
    nowSpy.mockImplementation(() => now);
    const first: ScanResult[] = [];
    const view = renderScanner({ onScanned: (value) => first.push(value) });
    await emitPermission(true);
    await emitScanComplete(read("ABC", ZXING.qr_code));
    now = 11_500;
    await emitScanComplete(read("ABC", ZXING.qr_code));
    expect(first).toEqual([
      { text: "ABC", format: "qr_code", source: "camera" },
    ]);
    await unmountAndSettle(view);

    now = 20_000;
    const second: ScanResult[] = [];
    renderScanner({ onScanned: (value) => second.push(value) });
    await emitPermission(true);
    await emitScanComplete(read("ABC", ZXING.qr_code));
    now = 22_500;
    await emitScanComplete(read("ABC", ZXING.qr_code));
    expect(second).toEqual([
      { text: "ABC", format: "qr_code", source: "camera" },
      { text: "ABC", format: "qr_code", source: "camera" },
    ]);
  });

  it("default formats accept data_matrix, code_128 and qr_code only; listed formats are accepted; invalid strings are ignored", async () => {
    const defaultScanned: ScanResult[] = [];
    const view = renderScanner({
      pauseAfterScan: 0,
      onScanned: (value) => defaultScanned.push(value),
    });
    await emitPermission(true);
    for (const format of SCANNER_FORMATS) {
      await emitScanComplete(read(format, ZXING[format]));
    }
    await emitScanComplete(read("pdf", 10));
    expect(defaultScanned.map((result) => result.format)).toEqual([
      "qr_code",
      "data_matrix",
      "code_128",
    ]);
    await unmountAndSettle(view);

    const listed: ScanResult[] = [];
    const view2 = renderScanner({
      pauseAfterScan: 0,
      formats: ["ean_13", "not-a-format"],
      onScanned: (value) => listed.push(value),
    });
    await emitPermission(true);
    expect(latestEngine().options!.formats).toEqual([ZXING.ean_13]);
    await emitScanComplete(read("4006381333931", ZXING.ean_13));
    await emitScanComplete(read("QR", ZXING.qr_code));
    expect(listed).toEqual([
      { text: "4006381333931", format: "ean_13", source: "camera" },
    ]);
    await unmountAndSettle(view2);

    const all: ScanResult[] = [];
    const view3 = renderScanner({
      pauseAfterScan: 0,
      formats: [...SCANNER_FORMATS],
      onScanned: (value) => all.push(value),
    });
    await emitPermission(true);
    expect(latestEngine().options!.formats).toEqual(
      SCANNER_FORMATS.map((format) => ZXING[format])
    );
    for (const format of SCANNER_FORMATS) {
      await emitScanComplete(read(format, ZXING[format]));
    }
    expect(all.map((result) => result.format)).toEqual([...SCANNER_FORMATS]);
    await unmountAndSettle(view3);

    const invalidOnly = renderScanner({
      formats: ["not-a-format"],
    });
    expect(latestEngine().options!.formats).toEqual([5, 4, 11]);
    await unmountAndSettle(invalidOnly);
  });

  it("a read without text emits nothing and raises no error", async () => {
    const onScanned = jest.fn();
    const onFailed = jest.fn();
    const view = renderScanner({
      pauseAfterScan: 0,
      onScanned,
      onFailed,
    });
    await emitPermission(true);
    await expect(emitScanComplete(read("", ZXING.qr_code))).resolves.toBeUndefined();
    await expect(emitScanComplete(undefined)).resolves.toBeUndefined();
    await expect(emitScanComplete(null)).resolves.toBeUndefined();
    expect(onScanned).not.toHaveBeenCalled();
    expect(onFailed).not.toHaveBeenCalled();
    expect(view.container.querySelector("video")).toBeTruthy();
    expect(modalsIsOpen("error")).toBe(false);
  });

  it("destroy stops the engine and leaves no timer of its own behind", async () => {
    const own: string[] = [];
    const realTimeout = globalThis.setTimeout;
    const realInterval = globalThis.setInterval;
    const track = (stack = ""): void => {
      if (/src[\\/]scanner[\\/]/.test(stack)) own.push(stack);
    };
    jest
      .spyOn(globalThis, "setTimeout")
      .mockImplementation(((
        handler: TimerHandler,
        ms?: number,
        ...args: unknown[]
      ) => {
        track(new Error().stack);
        return realTimeout(handler as () => void, ms, ...args);
      }) as typeof setTimeout);
    jest
      .spyOn(globalThis, "setInterval")
      .mockImplementation(((
        handler: TimerHandler,
        ms?: number,
        ...args: unknown[]
      ) => {
        track(new Error().stack);
        return realInterval(handler as () => void, ms, ...args);
      }) as typeof setInterval);
    const scanned: ScanResult[] = [];
    const view = renderScanner({ onScanned: (value) => scanned.push(value) });
    await emitPermission(true);
    await emitScanComplete(read("ABC", ZXING.qr_code));
    await emitScanComplete(read("ABC", ZXING.qr_code));
    const input = await openManual();
    typeInto(input, "x");
    fireEvent.click(action("manual-cancel") as HTMLButtonElement);
    const instance = latestEngine();
    await unmountAndSettle(view);
    expect(instance.stopCalls).toBe(1);
    expect(own).toEqual([]);
    expect(scanned).toHaveLength(1);
  });

  it("showCropMask draws a decorative overlay over the preview; decoding still reads the whole frame", async () => {
    const scanned: ScanResult[] = [];
    const view = renderScanner({ pauseAfterScan: 0, onScanned: (v) => scanned.push(v) });
    await emitPermission(true);
    const mask = view.container.querySelector(".dcf-scanner-mask") as HTMLElement;
    expect(mask).toBeTruthy();
    expect(mask.getAttribute("aria-hidden")).toBe("true");
    expect(
      mask.classList.contains("pointer-events-none")
    ).toBe(true);
    expect(hasAllTokens(mask, scannerTheme.mask)).toBe(true);
    expect(mask.contains(view.container.querySelector("video"))).toBe(false);
    expect(
      mask.querySelector(".dcf-scanner-mask-area")
    ).toBeTruthy();
    await emitScanComplete(read("EDGE", ZXING.qr_code));
    expect(scanned).toEqual([
      { text: "EDGE", format: "qr_code", source: "camera" },
    ]);
    view.rerender({ showCropMask: false });
    expect(view.container.querySelector(".dcf-scanner-mask")).toBeNull();
    await unmountAndSettle(view);
  });

  it("camerasFound selects the first device; the switch button cycles and wraps, disabled with 0 or 1 device", async () => {
    const view = renderScanner();
    const switchButton = () => action("switch-camera") as HTMLButtonElement;
    expect(switchButton().disabled).toBe(true);
    await emitCamerasFound([device("a"), device("b"), device("c")]);
    expect(latestEngine().options!.device?.deviceId).toBe("a");
    expect(switchButton().disabled).toBe(false);

    await emitTorchCompatible(true);
    fireEvent.click(action("torch") as HTMLButtonElement);
    expect(latestEngine().options!.torch).toBe(true);
    expect(action("torch")?.getAttribute("aria-pressed")).toBe("true");

    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      fireEvent.click(switchButton());
      order.push(latestEngine().options!.device!.deviceId);
    }
    expect(order).toEqual(["b", "c", "a"]);
    expect(latestEngine().options!.torch).toBe(false);
    expect(action("torch")?.getAttribute("aria-pressed")).toBe("false");
    await unmountAndSettle(view);

    const single = renderScanner();
    expect(
      (action("switch-camera") as HTMLButtonElement).disabled
    ).toBe(true);
    await emitCamerasFound([device("only")]);
    expect(latestEngine().options!.device?.deviceId).toBe("only");
    expect(
      (action("switch-camera") as HTMLButtonElement).disabled
    ).toBe(true);
    await unmountAndSettle(single);
  });

  it("the torch button toggles the torch and swaps the bolt icon; disabled while torchCompatible is not true", async () => {
    renderScanner();
    const torchButton = () => action("torch") as HTMLButtonElement;
    const icon = () => {
      const svg = torchButton().querySelector("svg");
      if (svg?.classList.contains("ti-bolt-off")) return "ti-bolt-off";
      if (svg?.classList.contains("ti-bolt")) return "ti-bolt";
      return "";
    };
    expect(torchButton().disabled).toBe(true);
    await emitTorchCompatible(false);
    expect(torchButton().disabled).toBe(true);
    await emitTorchCompatible(true);
    expect(torchButton().disabled).toBe(false);
    expect(icon()).toBe("ti-bolt");
    expect(torchButton().getAttribute("aria-label")).toBe(
      en.scanner.actions.torchOn
    );
    fireEvent.click(torchButton());
    expect(latestEngine().options!.torch).toBe(true);
    expect(icon()).toBe("ti-bolt-off");
    expect(torchButton().getAttribute("aria-pressed")).toBe("true");
    expect(torchButton().getAttribute("aria-label")).toBe(
      en.scanner.actions.torchOff
    );
    fireEvent.click(torchButton());
    expect(latestEngine().options!.torch).toBe(false);
    expect(icon()).toBe("ti-bolt");
    expect(torchButton().getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(torchButton());
    expect(latestEngine().options!.torch).toBe(true);
    await emitTorchCompatible(false);
    expect(torchButton().disabled).toBe(true);
    expect(torchButton().getAttribute("aria-pressed")).toBe("false");
    expect(icon()).toBe("ti-bolt");
    expect(latestEngine().options!.torch).toBe(false);
  });

  it("showClose renders a close button that emits closed; hidden by default", async () => {
    const view = renderScanner();
    expect(action("close")).toBeNull();
    await unmountAndSettle(view);

    const onClosed = jest.fn();
    const node = { emit: jest.fn() };
    const closing = renderScanner({
      showClose: true,
      onClosed,
      node: node as never,
    });
    const close = action("close") as HTMLButtonElement;
    expect(close).toBeTruthy();
    fireEvent.click(close);
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("closedEvent");
    await unmountAndSettle(closing);
  });

  it("fullscreen false fills the container width; true is fixed inset-0", () => {
    const view = renderScanner();
    let root = view.container.firstElementChild as HTMLElement;
    expect(root.classList.contains("w-full")).toBe(true);
    expect(root.classList.contains("fixed")).toBe(false);
    view.rerender({ fullscreen: true });
    root = view.container.firstElementChild as HTMLElement;
    expect(root.classList.contains("fixed")).toBe(true);
    expect(root.classList.contains("inset-0")).toBe(true);
    expect(root.classList.contains("w-full")).toBe(false);
    expect(hasAllTokens(root, scannerTheme.rootFullscreen)).toBe(true);
  });

  it("refused permission, camerasNotFound or a scan error opens the modal with the reason message, emits failed and hides the preview", async () => {
    const triggers: Array<[ScannerErrorReason, (engine: IScannerEngineCallbacks) => void]> = [
      ["permission-denied", (engine) => engine.onPermissionResponse(false)],
      ["no-camera", (engine) => engine.onCamerasNotFound()],
      ["unknown", (engine) => engine.onScanError(new Error("decoder crashed"))],
    ];
    for (const [reason, trigger] of triggers) {
      const failures: IScannerError[] = [];
      const node = { emit: jest.fn() };
      const view = renderScanner({
        node: node as never,
        onFailed: (error) => failures.push(error),
      });
      await act(async () => {
        trigger(callbacks());
      });
      const payload: IScannerError = {
        reason,
        message: en.scanner.errors[reason],
      };
      expect(failures).toEqual([payload]);
      expect(node.emit).toHaveBeenCalledWith("failedEvent", payload);
      expect(modalElement("error").isOpen).toBe(true);
      await mountModal("error");
      expect(
        document
          .querySelector("[data-error-message]")
          ?.textContent?.trim()
      ).toBe(en.scanner.errors[reason]);
      expect(view.container.querySelector("video")).toBeNull();
      expect(view.container.querySelector('[role="status"]')).toBeNull();
      await unmountAndSettle(view);
    }

    const ptFailures: IScannerError[] = [];
    const ptView = renderScanner(
      { onFailed: (error) => ptFailures.push(error) },
      { currentLang: "pt" }
    );
    await emitPermission(false);
    expect(ptFailures).toEqual([
      {
        reason: "permission-denied",
        message: pt.scanner.errors["permission-denied"],
      },
    ]);
    await unmountAndSettle(ptView);

    const throwFailures: IScannerError[] = [];
    const throwing = renderScanner({
      onFailed: (error) => throwFailures.push(error),
    });
    await emitScanComplete({
      getText: () => {
        throw new Error("boom");
      },
      getBarcodeFormat: () => ZXING.qr_code,
    });
    expect(throwFailures).toEqual([
      { reason: "unknown", message: en.scanner.errors.unknown },
    ]);
    expect(throwing.container.querySelector("video")).toBeNull();
    await unmountAndSettle(throwing);
  });

  it("Try again closes the modal and starts the engine again", async () => {
    const scanned: ScanResult[] = [];
    const view = renderScanner({
      pauseAfterScan: 0,
      onScanned: (value) => scanned.push(value),
    });
    await emitPermission(false);
    await mountModal("error");
    const first = latestEngine();
    fireEvent.click(action("retry") as HTMLButtonElement);
    expect(modalElement("error").isOpen).toBe(false);
    expect(ScannerEngineStub.instances.length).toBe(2);
    const second = latestEngine();
    expect(second).not.toBe(first);
    expect(view.container.querySelector("video")).toBeTruthy();
    expect(view.container.querySelector('[role="status"]')).toBeTruthy();
    await emitPermission(true);
    await emitScanComplete(read("AGAIN", ZXING.qr_code));
    expect(scanned).toEqual([
      { text: "AGAIN", format: "qr_code", source: "camera" },
    ]);
  });

  it("the no-camera reason offers no Try again", async () => {
    const view = renderScanner();
    await emitCamerasNotFound();
    await mountModal("error");
    expect(action("error-close")).toBeTruthy();
    expect(action("retry")).toBeNull();
    await unmountAndSettle(view);

    const second = renderScanner();
    await emitPermission(false);
    await mountModal("error");
    expect(action("retry")).toBeTruthy();
    await unmountAndSettle(second);
  });

  it("closing the error modal keeps the error state with the toolbar usable", async () => {
    const view = renderScanner();
    await emitPermission(false);
    await mountModal("error");
    fireEvent.click(action("error-close") as HTMLButtonElement);
    expect(modalElement("error").isOpen).toBe(false);
    expect(view.container.querySelector("video")).toBeNull();
    expect(view.container.querySelector('[role="status"]')).toBeNull();
    const manualButton = action("manual") as HTMLButtonElement;
    expect(manualButton.disabled).toBe(false);
    fireEvent.click(manualButton);
    expect(modalElement("manual").isOpen).toBe(true);
    await unmountAndSettle(view);

    const second = renderScanner();
    await emitScanError();
    await mountModal("error");
    await dismissModal("error");
    expect(modalElement("error").isOpen).toBe(false);
    expect(second.container.querySelector("video")).toBeNull();
    expect(
      (action("manual") as HTMLButtonElement).disabled
    ).toBe(false);
  });

  it("allowManualInput shows the scanner.manual.open button, opening a modal with a focused input, Confirm and Cancel", async () => {
    const view = renderScanner();
    expect(action("manual")?.textContent?.trim()).toBe(
      en.scanner.manual.open
    );
    const input = await openManual();
    expect(document.activeElement).toBe(input);
    expect(modalElement("manual").isOpen).toBe(true);
    expect(input.getAttribute("placeholder")).toBe(
      en.scanner.manual.placeholder
    );
    expect(
      document
        .querySelector('[data-modal="manual"] label')
        ?.textContent?.trim()
    ).toBe(en.scanner.manual.label);
    expect(
      document
        .querySelector('[data-modal="manual"] h2')
        ?.textContent?.trim()
    ).toBe(en.scanner.manual.title);
    expect(action("manual-confirm")?.textContent?.trim()).toBe(
      en.scanner.manual.confirm
    );
    expect(action("manual-cancel")?.textContent?.trim()).toBe(
      en.scanner.manual.cancel
    );
    fireEvent.click(action("manual-cancel") as HTMLButtonElement);
    view.rerender({ allowManualInput: false });
    expect(action("manual")).toBeNull();
  });

  it("Confirm or Enter emits the trimmed text with format null and source manual, then closes and clears", async () => {
    const scanned: ScanResult[] = [];
    const node = { emit: jest.fn() };
    renderScanner({
      node: node as never,
      onScanned: (value) => scanned.push(value),
    });
    let input = await openManual();
    typeInto(input, "  4006381333931 ");
    fireEvent.click(action("manual-confirm") as HTMLButtonElement);
    expect(scanned).toEqual([
      { text: "4006381333931", format: null, source: "manual" },
    ]);
    expect(node.emit).toHaveBeenCalledWith("scannedEvent", {
      text: "4006381333931",
      format: null,
      source: "manual",
    });
    expect(modalElement("manual").isOpen).toBe(false);
    expect(
      (document.querySelector('[data-modal="manual"] input') as HTMLInputElement | null)?.value ?? ""
    ).toBe("");

    input = await openManual();
    expect(input.value).toBe("");
    typeInto(input, " X-1 ");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(scanned[1]).toEqual({
      text: "X-1",
      format: null,
      source: "manual",
    });
    expect(modalElement("manual").isOpen).toBe(false);
    expect(
      (document.querySelector('[data-modal="manual"] input') as HTMLInputElement | null)?.value ?? ""
    ).toBe("");
  });

  it("a blank value disables Confirm and emits nothing", async () => {
    const onScanned = jest.fn();
    renderScanner({ onScanned });
    const input = await openManual();
    const confirm = () => action("manual-confirm") as HTMLButtonElement;
    expect(confirm().disabled).toBe(true);
    typeInto(input, "   ");
    expect(confirm().disabled).toBe(true);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onScanned).not.toHaveBeenCalled();
    expect(modalElement("manual").isOpen).toBe(true);
    const form = document.querySelector(
      '[data-modal="manual"]'
    ) as HTMLFormElement;
    fireEvent.submit(form);
    expect(onScanned).not.toHaveBeenCalled();
    expect(modalElement("manual").isOpen).toBe(true);
  });

  it("Cancel or the backdrop closes, clears and emits nothing", async () => {
    const onScanned = jest.fn();
    renderScanner({ onScanned });
    let input = await openManual();
    typeInto(input, "abc");
    fireEvent.click(action("manual-cancel") as HTMLButtonElement);
    expect(modalElement("manual").isOpen).toBe(false);
    expect(
      (document.querySelector('[data-modal="manual"] input') as HTMLInputElement | null)?.value ?? ""
    ).toBe("");

    input = await openManual();
    typeInto(input, "def");
    await dismissModal("manual");
    await waitFor(() => expect(modalElement("manual").isOpen).toBe(false));
    const remaining = document.querySelector(
      '[data-modal="manual"] input'
    ) as HTMLInputElement | null;
    expect(remaining?.value ?? "").toBe("");
    expect(onScanned).not.toHaveBeenCalled();
  });

  it("no camera read is emitted while the manual modal is open", async () => {
    const scanned: ScanResult[] = [];
    renderScanner({
      pauseAfterScan: 0,
      onScanned: (value) => scanned.push(value),
    });
    await emitPermission(true);
    await openManual();
    await emitScanComplete(read("HIDDEN", ZXING.qr_code));
    expect(scanned).toEqual([]);
    fireEvent.click(action("manual-cancel") as HTMLButtonElement);
    await emitScanComplete(read("SHOWN", ZXING.qr_code));
    expect(scanned).toEqual([
      { text: "SHOWN", format: "qr_code", source: "camera" },
    ]);
  });

  it("input beyond manualMaxLength (default 256) is not accepted", async () => {
    const scanned: ScanResult[] = [];
    const view = renderScanner({
      onScanned: (value) => scanned.push(value),
    });
    let input = await openManual();
    expect(input.getAttribute("maxlength")).toBe("256");
    typeInto(input, "x".repeat(300));
    expect(input.value.length).toBe(256);
    expect(input.value).toBe("x".repeat(256));
    fireEvent.click(action("manual-confirm") as HTMLButtonElement);
    expect(scanned).toEqual([
      { text: "x".repeat(256), format: null, source: "manual" },
    ]);
    await unmountAndSettle(view);

    const short: ScanResult[] = [];
    renderScanner({
      manualMaxLength: 5,
      onScanned: (value) => short.push(value),
    });
    input = await openManual();
    expect(input.getAttribute("maxlength")).toBe("5");
    typeInto(input, "abcdefg");
    expect(input.value).toBe("abcde");
    fireEvent.click(action("manual-confirm") as HTMLButtonElement);
    expect(short).toEqual([
      { text: "abcde", format: null, source: "manual" },
    ]);
  });

  it("modals take the focus and return it to the opener; icon-only buttons are named touch targets", async () => {
    renderScanner({ showClose: true });
    const opener = action("manual") as HTMLButtonElement;
    const input = await openManual();
    expect(document.activeElement).toBe(input);
    fireEvent.click(action("manual-cancel") as HTMLButtonElement);
    expect(document.activeElement).toBe(opener);

    opener.focus();
    await emitPermission(false);
    await mountModal("error");
    const errorClose = action("error-close") as HTMLButtonElement;
    expect(document.activeElement).toBe(errorClose);
    fireEvent.click(errorClose);
    expect(document.activeElement).toBe(opener);

    for (const name of ["switch-camera", "torch", "close"]) {
      const control = action(name) as HTMLButtonElement;
      expect({ name, exists: !!control }).toEqual({ name, exists: true });
      expect({
        name,
        label: !!control.getAttribute("aria-label"),
      }).toEqual({ name, label: true });
      expect({ name, text: control.textContent?.trim() }).toEqual({
        name,
        text: "",
      });
      expect({
        name,
        sized:
          control.classList.contains("min-h-(--dcf-control-height)") ||
          control.classList.contains("size-(--dcf-control-height)"),
      }).toEqual({ name, sized: true });
      expect({ name, touch: control.classList.contains("dcf-touch-target") }).toEqual({
        name,
        touch: false,
      });
    }
    expect(opener.textContent?.trim()).toBe(en.scanner.manual.open);
    expect(
      opener.classList.contains("min-h-(--dcf-control-height)") ||
        opener.classList.contains("size-(--dcf-control-height)")
    ).toBe(true);
    expect(opener.classList.contains("dcf-touch-target")).toBe(false);
    expect(scannerTheme.input).toContain("h-(--dcf-control-height)");
    expect(scannerTheme.input).toContain("text-sm");
  });

  it("does not register ngx-decaf-scanner on import and registers it idempotently on request", () => {
    expect(scannerEntry.DecafScanner).toBe(DecafScanner);
    expect(Object.keys(scannerEntry).sort()).toEqual(
      [
        "DEFAULT_SCANNER_FORMATS",
        "SCANNER_FORMATS",
        "SCANNER_MANUAL_MAX_LENGTH",
        "SCANNER_PAUSE_AFTER_SCAN",
        "DecafScanner",
        "fromZxingFormat",
        "isWithinPause",
        "limitManualInput",
        "nextScannerDeviceIndex",
        "normalizeFormats",
        "normalizeManualInput",
        "registerScannerComponents",
        "scannerTheme",
        "toZxingFormats",
      ].sort()
    );
    expect(Object.keys(scannerEntry)).toHaveLength(14);
    expect(RgxComponentRegistry.get("ngx-decaf-scanner")).toBeUndefined();
    scannerEntry.registerScannerComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-scanner");
    expect(entry.component).toBe(DecafScanner);
    expect(entry.kind).toBe("display");
    expect(() => scannerEntry.registerScannerComponents()).not.toThrow();
    expect(
      RgxRenderingEngine.components("ngx-decaf-scanner").component
    ).toBe(DecafScanner);
  });

  it("scanner catalog has the same keys in en and pt with the three error reasons", () => {
    const keys = (value: unknown, prefix = ""): string[] => {
      if (typeof value !== "object" || value === null) return [prefix];
      return Object.entries(value).flatMap(([key, child]) =>
        keys(child, prefix ? `${prefix}.${key}` : key)
      );
    };
    const enKeys = keys(en.scanner, "scanner").sort();
    const ptKeys = keys(pt.scanner, "scanner").sort();
    expect(enKeys).toEqual([
      "scanner.actions.close",
      "scanner.actions.switchCamera",
      "scanner.actions.torchOff",
      "scanner.actions.torchOn",
      "scanner.errors.close",
      "scanner.errors.no-camera",
      "scanner.errors.permission-denied",
      "scanner.errors.retry",
      "scanner.errors.title",
      "scanner.errors.unknown",
      "scanner.loading",
      "scanner.manual.cancel",
      "scanner.manual.confirm",
      "scanner.manual.label",
      "scanner.manual.open",
      "scanner.manual.placeholder",
      "scanner.manual.title",
      "scanner.preview",
    ]);
    expect(ptKeys).toEqual(enKeys);
    for (const reason of [
      "permission-denied",
      "no-camera",
      "unknown",
    ] as const) {
      expect(en.scanner.errors[reason]).toBeTruthy();
      expect(pt.scanner.errors[reason]).toBeTruthy();
    }
  });
});

function modalsIsOpen(kind: "error" | "manual"): boolean {
  const modals = Array.from(document.querySelectorAll("ion-modal"));
  const matched = modals.find((element) =>
    (element.id ?? "").endsWith(`-${kind}-modal`)
  );
  const modal = (matched ?? modals[kind === "error" ? 0 : 1]) as
    | (HTMLElement & { isOpen?: boolean })
    | undefined;
  return !!modal?.isOpen;
}
