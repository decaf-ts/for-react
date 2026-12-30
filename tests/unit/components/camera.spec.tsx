/**
 * @module tests/unit/components/camera.spec
 * @description Component contract for the R30 camera: folder, theme, stories and docs; props and
 * event bridge; theme slots and overrides; stream lifecycle, errors, devices, torch and capture;
 * mirroring, fullscreen, StrictMode/SSR, the React 19 ref handle, explicit registration and the
 * shipped camera catalog keys.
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
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";
import * as cameraEntry from "../../../src/camera";
import {
  DecafCamera,
  type DecafCameraHandle,
  type DecafCameraProps,
} from "../../../src/camera/components/camera/DecafCamera";
import {
  CAMERA_CAPTURE_QUALITY,
  CAMERA_CAPTURE_TYPE,
  CAMERA_CAPTURE_WIDTH,
  cameraTheme,
  type CameraErrorReason,
  type ICameraTheme,
} from "../../../src/camera/components/camera/theme";

type Mock = jest.Mock;

interface IFakeTrack {
  stop: Mock;
  getSettings: Mock;
  getCapabilities: Mock;
  applyConstraints: Mock;
}

function makeTrack(
  deviceId = "cam-1",
  capabilities: Record<string, unknown> = {}
): IFakeTrack {
  return {
    stop: jest.fn(),
    getSettings: jest.fn(() => ({ deviceId })),
    getCapabilities: jest.fn(() => capabilities),
    applyConstraints: jest.fn(async () => undefined),
  };
}

function makeStream(track: IFakeTrack): MediaStream {
  return {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream;
}

function device(
  deviceId: string,
  kind: MediaDeviceKind = "videoinput"
): MediaDeviceInfo {
  return { deviceId, kind, label: deviceId, groupId: "g" } as MediaDeviceInfo;
}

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

const en = enCatalog as unknown as {
  camera: {
    preview: string;
    loading: string;
    errors: Record<CameraErrorReason, string>;
  };
};
const pt = ptCatalog as unknown as typeof en;

const originalCache = I18nLoader.cache;

describe("DecafCamera", () => {
  let getUserMedia: Mock;
  let enumerateDevices: Mock;
  let track: IFakeTrack;
  let videoReadyState = 4;
  const mediaDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    "mediaDevices"
  );
  const descriptors = {
    readyState: Object.getOwnPropertyDescriptor(
      HTMLMediaElement.prototype,
      "readyState"
    ),
    videoWidth: Object.getOwnPropertyDescriptor(
      HTMLVideoElement.prototype,
      "videoWidth"
    ),
    videoHeight: Object.getOwnPropertyDescriptor(
      HTMLVideoElement.prototype,
      "videoHeight"
    ),
    play: Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "play"),
  };

  function setMediaDevices(value: unknown): void {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value,
    });
  }

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(enCatalog)),
      pt: JSON.parse(JSON.stringify(ptCatalog)),
    };
    track = makeTrack();
    getUserMedia = jest.fn(async () => makeStream(track));
    enumerateDevices = jest.fn(async () => [device("cam-1")]);
    setMediaDevices({ getUserMedia, enumerateDevices });
    videoReadyState = 4;
    Object.defineProperty(HTMLMediaElement.prototype, "readyState", {
      configurable: true,
      get: () => videoReadyState,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      configurable: true,
      get: () => 1280,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      configurable: true,
      get: () => 720,
    });
    Object.defineProperty(HTMLMediaElement.prototype, "play", {
      configurable: true,
      value: jest.fn(async () => undefined),
    });
  });

  afterEach(() => {
    if (mediaDescriptor) {
      Object.defineProperty(navigator, "mediaDevices", mediaDescriptor);
    } else {
      delete (navigator as unknown as Record<string, unknown>)[
        "mediaDevices"
      ];
    }
    if (descriptors.readyState) {
      Object.defineProperty(
        HTMLMediaElement.prototype,
        "readyState",
        descriptors.readyState
      );
    }
    if (descriptors.videoWidth) {
      Object.defineProperty(
        HTMLVideoElement.prototype,
        "videoWidth",
        descriptors.videoWidth
      );
    }
    if (descriptors.videoHeight) {
      Object.defineProperty(
        HTMLVideoElement.prototype,
        "videoHeight",
        descriptors.videoHeight
      );
    }
    if (descriptors.play) {
      Object.defineProperty(
        HTMLMediaElement.prototype,
        "play",
        descriptors.play
      );
    }
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  function renderCamera(
    props: DecafCameraProps = {},
    options: { currentLang?: string; media?: RgxMediaService } = {}
  ) {
    const translate = new RgxTranslateService(options.currentLang ?? "en", "en");
    const ref = React.createRef<DecafCameraHandle>();
    let current: DecafCameraProps = { ...props };
    const wrap = (next: DecafCameraProps) => (
      <RgxServicesProvider
        translateService={translate}
        mediaService={options.media}
      >
        <DecafCamera ref={ref} {...next} />
      </RgxServicesProvider>
    );
    const result = render(wrap(current));
    const rerender = (next: DecafCameraProps = {}) => {
      current = { ...current, ...next };
      result.rerender(wrap(current));
    };
    return { ...result, rerender, ref, translate };
  }

  function videoElement(container: HTMLElement): HTMLVideoElement {
    return container.querySelector("video") as HTMLVideoElement;
  }

  async function flush(rounds = 10): Promise<void> {
    await act(async () => {
      for (let i = 0; i < rounds; i++) await Promise.resolve();
    });
  }

  async function mountReady(
    props: DecafCameraProps = {},
    options: { currentLang?: string; media?: RgxMediaService } = {}
  ) {
    const view = renderCamera({ autostart: false, ...props }, options);
    await act(async () => {
      await view.ref.current!.start();
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    await flush();
    return view;
  }

  function mockCanvas(): {
    drawImage: Mock;
    scale: Mock;
    setTransform: Mock;
    translate: Mock;
    sizes: number[][];
    getContext: jest.SpyInstance;
    toDataURL: jest.SpyInstance;
  } {
    const context = {
      drawImage: jest.fn(),
      scale: jest.fn(),
      setTransform: jest.fn(),
      translate: jest.fn(),
    };
    const sizes: number[][] = [];
    const getContext = jest
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation(() => context as unknown as CanvasRenderingContext2D);
    const toDataURL = jest
      .spyOn(HTMLCanvasElement.prototype, "toDataURL")
      .mockImplementation(function (
        this: HTMLCanvasElement,
        type?: string
      ): string {
        sizes.push([this.width, this.height]);
        return `data:${type ?? "image/png"};base64,AAAA`;
      });
    return { ...context, sizes, getContext, toDataURL };
  }

  function expectSlotRendered(classes: string, root: HTMLElement): void {
    const tokens = classes.split(/\s+/).filter(Boolean);
    const rendered = Array.from(root.querySelectorAll<HTMLElement>("*")).find(
      (element) => tokens.every((token) => element.classList.contains(token))
    );
    if (!rendered) {
      throw new Error(`theme slot classes not rendered: ${classes}`);
    }
  }

  it("ships the component folder theme stories README and registration helper", () => {
    const folder = path.resolve(
      __dirname,
      "../../../src/camera/components/camera"
    );
    for (const file of [
      "DecafCamera.tsx",
      "theme.ts",
      "README.md",
      "DecafCamera.stories.tsx",
    ]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    const themeSource = fs.readFileSync(path.join(folder, "theme.ts"), "utf8");
    expect(/^\s*import\s+(?!type)/m.test(themeSource)).toBe(false);
    expect(Object.keys(cameraTheme)).toHaveLength(10);
    expect(CAMERA_CAPTURE_WIDTH).toBe(480);
    expect(CAMERA_CAPTURE_QUALITY).toBe(0.75);
    expect(CAMERA_CAPTURE_TYPE).toBe("image/jpeg");

    const storiesSource = fs.readFileSync(
      path.join(folder, "DecafCamera.stories.tsx"),
      "utf8"
    );
    for (const story of [
      "Default",
      "RearCamera",
      "MirroringOff",
      "ManualStart",
      "Fullscreen",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect(storiesSource).toMatch(new RegExp(`export const ${story}\\b`));
    }
    expect(
      fs.readFileSync(path.join(folder, "README.md"), "utf8")
    ).toContain("Gotchas (do not regress)");
    expect(
      fs.existsSync(
        path.resolve(__dirname, "../../../src/camera/register-camera.ts")
      )
    ).toBe(true);

    const walk = (dir: string, suffix: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory()
          ? walk(full, suffix)
          : entry.name.endsWith(suffix)
            ? [full]
            : [];
      });
    expect(
      walk(path.resolve(__dirname, "../../../src/camera"), ".css")
    ).toEqual([]);
    const cameraFiles = fs
      .readdirSync(path.resolve(__dirname, "../../../src/camera"), {
        withFileTypes: true,
      })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
    expect(cameraFiles).toEqual(
      expect.arrayContaining(["index.ts", "public-api.ts", "README.md"])
    );
    const sourceTexts = [
      "camera.helpers.ts",
      "index.ts",
      "public-api.ts",
      "register-camera.ts",
    ].map((file) =>
      fs.readFileSync(
        path.resolve(__dirname, "../../../src/camera", file),
        "utf8"
      )
    );
    sourceTexts.push(
      fs.readFileSync(path.join(folder, "DecafCamera.tsx"), "utf8"),
      fs.readFileSync(path.join(folder, "theme.ts"), "utf8")
    );
    for (const source of sourceTexts) {
      expect(source).not.toMatch(/@zxing|@angular|@ionic\/angular/);
    }
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/camera/README.md"),
      "utf8"
    );
    const componentReadme = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/camera/components/camera/README.md"
      ),
      "utf8"
    );
    for (const token of [
      "DecafCamera",
      "registerCameraComponents",
      "cameraTheme",
      "CAMERA_CAPTURE_WIDTH",
      "CAMERA_CAPTURE_QUALITY",
      "CAMERA_CAPTURE_TYPE",
      "captureSize",
      "mapCameraError",
      "nextDeviceIndex",
      "resolveMirrored",
      "ten runtime names",
      "aliases are removed",
      "no third-party",
      "ngx-decaf-camera",
      "camera.preview",
      "camera.loading",
      "Gotchas (do not regress)",
    ]) {
      expect(entryReadme).toContain(token);
    }
    for (const token of [
      "DecafCamera",
      "ngx-decaf-camera",
      "registerCameraComponents",
      "Gotchas (do not regress)",
      "## Props",
      "Imperative handle",
      "camera not ready",
      "camera.preview",
      "camera.loading",
      "camera.errors",
      "dcf-palette-dark",
      'role="status"',
      'role="alert"',
      "aria-busy",
      "sr-only",
      "aliases are removed",
      "no third-party",
      "cameraTheme",
      "autostart",
      "fullscreen",
      "switchDevice",
      "toggleTorch",
      "capture",
    ]) {
      expect(componentReadme).toContain(token);
    }
  });

  it("accepts the reference props defaults and node event bridge", async () => {
    const node = { emit: jest.fn() };
    const onReady = jest.fn();
    const onDevicesFound = jest.fn();
    const view = renderCamera({
      autostart: false,
      node: node as never,
      onReady,
      onDevicesFound,
    });
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.getAttribute("data-state")).toBe("idle");
    const video = videoElement(view.container);
    expect(video.muted).toBe(true);
    expect(video.autoplay).toBe(true);
    expect(video.outerHTML).toMatch(/playsinline/i);

    await act(async () => {
      await view.ref.current!.start();
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    await flush();
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("readyEvent");
    expect(onDevicesFound).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("devicesFoundEvent", [
      expect.objectContaining({ deviceId: "cam-1" }),
    ]);
    view.unmount();

    getUserMedia.mockImplementation(async () => {
      throw new DOMException("no", "NotAllowedError");
    });
    const onFailed = jest.fn();
    const failureNode = { emit: jest.fn() };
    const failing = renderCamera({
      autostart: false,
      node: failureNode as never,
      onFailed,
    });
    await act(async () => {
      await failing.ref.current!.start();
    });
    await flush();
    expect(onFailed).toHaveBeenCalledWith({
      reason: "permission-denied",
      message: en.camera.errors["permission-denied"],
    });
    expect(failureNode.emit).toHaveBeenCalledWith("failedEvent", {
      reason: "permission-denied",
      message: en.camera.errors["permission-denied"],
    });
  });

  it("renders under StrictMode and on the server without window and never uses forwardRef", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/camera/components/camera/DecafCamera.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const strictTrack = makeTrack();
    getUserMedia.mockImplementation(async () => makeStream(strictTrack));
    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafCamera uid="strict-uid" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    await waitFor(() =>
      expect(
        strict.container.firstElementChild?.getAttribute("data-state")
      ).toBe("ready")
    );
    expect(videoElement(strict.container)).toBeTruthy();
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafCamera uid="server-uid" autostart={false} />
      );
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain('data-state="idle"');
      expect(html).toContain("<video");
      expect(html).toContain('aria-label="Camera preview"');
      expect(html).not.toContain('role="status"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("joins the theme root classes with the caller className and sets a stable data-uid", () => {
    const view = renderCamera({
      autostart: false,
      className: "caller-class",
    });
    const root = () =>
      view.container.firstElementChild as HTMLElement;
    const firstUid = root().getAttribute("data-uid");
    expect(firstUid).toBeTruthy();
    for (const token of cameraTheme.root.split(" ")) {
      expect(root().classList.contains(token)).toBe(true);
    }
    expect(root().classList.contains("caller-class")).toBe(true);
    expect(root().getAttribute("data-state")).toBe("idle");

    view.rerender({ label: "Front" });
    expect(root().getAttribute("data-uid")).toBe(firstUid);

    view.rerender({ uid: "fixed-uid" });
    expect(root().getAttribute("data-uid")).toBe("fixed-uid");
  });

  it("renders every theme slot and overrides every slot", async () => {
    const ready = await mountReady({ facing: "user" });
    for (const slot of [
      cameraTheme.root,
      cameraTheme.frame,
      cameraTheme.preview,
      cameraTheme.mirrored,
    ]) {
      expectSlotRendered(slot, ready.container);
    }
    expectThemeOverrideRendered<ICameraTheme>({
      theme: cameraTheme,
      rerender: (theme) => ready.rerender({ theme }),
      container: ready.container,
    });

    ready.rerender({ fullscreen: true });
    for (const slot of [
      cameraTheme.frameFullscreen,
      cameraTheme.previewFullscreen,
    ]) {
      expectSlotRendered(slot, ready.container);
    }
    expectThemeOverrideRendered<ICameraTheme>({
      theme: cameraTheme,
      rerender: (theme) => ready.rerender({ theme }),
      container: ready.container,
    });
    ready.unmount();

    getUserMedia.mockImplementation(
      () => new Promise<MediaStream>(() => undefined)
    );
    const starting = renderCamera({ facing: "user" });
    for (const slot of [
      cameraTheme.status,
      cameraTheme.spinner,
      cameraTheme.srOnly,
    ]) {
      expectSlotRendered(slot, starting.container);
    }
    expectThemeOverrideRendered<ICameraTheme>({
      theme: cameraTheme,
      rerender: (theme) => starting.rerender({ theme }),
      container: starting.container,
    });
    starting.unmount();

    getUserMedia.mockImplementation(async () => {
      throw new DOMException("no", "NotFoundError");
    });
    const failed = renderCamera({ autostart: false });
    await act(async () => {
      await failed.ref.current!.start();
    });
    await flush();
    expectSlotRendered(cameraTheme.error, failed.container);
    expectThemeOverrideRendered<ICameraTheme>({
      theme: cameraTheme,
      rerender: (theme) => failed.rerender({ theme }),
      container: failed.container,
    });
  });

  it("renders the translated preview label and lets label override it", () => {
    const view = renderCamera({ autostart: false });
    expect(videoElement(view.container).getAttribute("aria-label")).toBe(
      en.camera.preview
    );
    view.rerender({ label: "Front camera" });
    expect(videoElement(view.container).getAttribute("aria-label")).toBe(
      "Front camera"
    );

    I18nLoader.cache = {
      en: { camera: { preview: "[[translated]] camera.preview" } },
      pt: {},
    };
    const translated = renderCamera({ autostart: false });
    expect(videoElement(translated.container).getAttribute("aria-label")).toBe(
      "[[translated]] camera.preview"
    );
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const view = renderCamera({ autostart: false }, { media });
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
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("autostart calls getUserMedia once with facingMode user then reaches ready and environment asks environment", async () => {
    let resolveStream: (stream: MediaStream) => void = () => undefined;
    getUserMedia.mockImplementation(
      () => new Promise<MediaStream>((resolve) => (resolveStream = resolve))
    );
    videoReadyState = 0;
    const view = renderCamera();
    expect(view.ref.current?.state).toBe("starting");
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia.mock.calls[0][0]).toEqual({
      video: { facingMode: "user" },
      audio: false,
    });
    resolveStream(makeStream(track));
    await flush();
    expect(view.ref.current?.state).toBe("starting");
    await act(async () => {
      videoElement(view.container).dispatchEvent(new Event("loadeddata"));
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    expect(videoElement(view.container).srcObject).toBeTruthy();
    view.unmount();

    getUserMedia.mockClear();
    track = makeTrack();
    getUserMedia.mockImplementation(async () => makeStream(track));
    videoReadyState = 4;
    const rear = await mountReady({ facing: "environment" });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia.mock.calls[0][0].video.facingMode).toBe("environment");
    rear.unmount();
  });

  it("with autostart false the state stays idle and getUserMedia waits for start()", async () => {
    const view = renderCamera({ autostart: false });
    await flush();
    expect(view.ref.current?.state).toBe("idle");
    expect(getUserMedia).not.toHaveBeenCalled();
    await act(async () => {
      await view.ref.current!.start();
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("start() while starting or ready does not call getUserMedia again", async () => {
    let resolveStream: (stream: MediaStream) => void = () => undefined;
    getUserMedia.mockImplementation(
      () => new Promise<MediaStream>((resolve) => (resolveStream = resolve))
    );
    const view = renderCamera();
    expect(view.ref.current?.state).toBe("starting");
    void view.ref.current!.start();
    void view.ref.current!.start();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    resolveStream(makeStream(track));
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    await act(async () => {
      await view.ref.current!.start();
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("each getUserMedia rejection maps to its reason and emits failed; no mediaDevices is not-supported without calling", async () => {
    const cases: Array<[string, CameraErrorReason]> = [
      ["NotAllowedError", "permission-denied"],
      ["SecurityError", "permission-denied"],
      ["NotFoundError", "no-camera"],
      ["OverconstrainedError", "no-camera"],
      ["NotReadableError", "in-use"],
      ["AbortError", "unknown"],
    ];
    for (const [name, reason] of cases) {
      getUserMedia.mockReset();
      getUserMedia.mockImplementation(async () => {
        throw new DOMException("refused", name);
      });
      const onFailed = jest.fn();
      const view = renderCamera({ autostart: false, onFailed });
      await act(async () => {
        await view.ref.current!.start();
      });
      await flush();
      expect({ name, state: view.ref.current?.state }).toEqual({
        name,
        state: "error",
      });
      expect({ name, failures: onFailed.mock.calls }).toEqual({
        name,
        failures: [[{ reason, message: en.camera.errors[reason] }]],
      });
      expect(
        {
          name,
          alert: view.container
            .querySelector('[role="alert"]')
            ?.textContent?.trim(),
        }
      ).toEqual({ name, alert: en.camera.errors[reason] });
      const frame = videoElement(view.container).parentElement as HTMLElement;
      expect({ name, hidden: frame.hidden }).toEqual({ name, hidden: true });
      view.unmount();
    }

    getUserMedia.mockReset();
    setMediaDevices(undefined);
    const onFailed = jest.fn();
    const view = renderCamera({ autostart: false, onFailed });
    await act(async () => {
      await view.ref.current!.start();
    });
    await flush();
    expect(view.ref.current?.state).toBe("error");
    expect(onFailed).toHaveBeenCalledWith({
      reason: "not-supported",
      message: en.camera.errors["not-supported"],
    });
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("stop() and destroy stop every track null srcObject and go idle; a second stop() changes nothing", async () => {
    const view = await mountReady();
    const handle = view.ref.current!;
    const video = videoElement(view.container);
    handle.stop();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(video.srcObject).toBeNull();
    expect(handle.state).toBe("idle");
    expect(() => handle.stop()).not.toThrow();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(handle.state).toBe("idle");
    view.unmount();

    track = makeTrack();
    getUserMedia.mockImplementation(async () => makeStream(track));
    const second = await mountReady();
    const secondHandle = second.ref.current!;
    const secondVideo = videoElement(second.container);
    second.unmount();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(secondVideo.srcObject).toBeNull();
    expect(secondHandle.state).toBe("idle");

    let releaseStream: (stream: MediaStream) => void = () => undefined;
    getUserMedia.mockReset();
    getUserMedia.mockImplementation(
      () => new Promise<MediaStream>((resolve) => (releaseStream = resolve))
    );
    const lateTrack = makeTrack();
    const late = renderCamera({ autostart: false });
    const pending = late.ref.current!.start();
    await flush();
    late.ref.current!.stop();
    releaseStream(makeStream(lateTrack));
    await act(async () => {
      await pending;
    });
    expect(lateTrack.stop).toHaveBeenCalledTimes(1);
    expect(videoElement(late.container).srcObject).toBeFalsy();
    expect(late.ref.current?.state).toBe("idle");
    late.unmount();

    let releaseAfterUnmount: (stream: MediaStream) => void = () => undefined;
    getUserMedia.mockReset();
    getUserMedia.mockImplementation(
      () =>
        new Promise<MediaStream>(
          (resolve) => (releaseAfterUnmount = resolve)
        )
    );
    const unmountedTrack = makeTrack();
    const late2 = renderCamera({ autostart: false });
    const pending2 = late2.ref.current!.start();
    await flush();
    late2.unmount();
    releaseAfterUnmount(makeStream(unmountedTrack));
    await act(async () => {
      await pending2;
    });
    expect(unmountedTrack.stop).toHaveBeenCalledTimes(1);
  });

  it("a ready stream lists the videoinput devices and emits devicesFound", async () => {
    const list = [device("cam-1"), device("mic-1", "audioinput"), device("cam-2")];
    enumerateDevices.mockImplementation(async () => list);
    const onDevicesFound = jest.fn();
    const node = { emit: jest.fn() };
    const view = await mountReady({
      onDevicesFound,
      node: node as never,
    });
    expect(view.ref.current?.devices.map((d) => d.deviceId)).toEqual([
      "cam-1",
      "cam-2",
    ]);
    expect(onDevicesFound).toHaveBeenCalledTimes(1);
    expect(
      onDevicesFound.mock.calls[0][0].map((d: MediaDeviceInfo) => d.deviceId)
    ).toEqual(["cam-1", "cam-2"]);
    expect(node.emit).toHaveBeenCalledWith(
      "devicesFoundEvent",
      expect.any(Array)
    );
  });

  it("switchDevice() restarts with the next deviceId.exact wrapping 3 to 1; one device changes nothing", async () => {
    enumerateDevices.mockImplementation(async () => [
      device("a"),
      device("b"),
      device("c"),
    ]);
    track = makeTrack("c");
    getUserMedia.mockImplementation(async () => makeStream(track));
    const view = await mountReady();
    const first = track;
    track = makeTrack("a");
    await act(async () => {
      await view.ref.current!.switchDevice();
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    expect(first.stop).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia.mock.calls[1][0].video.deviceId).toEqual({ exact: "a" });
    track = makeTrack("b");
    await act(async () => {
      await view.ref.current!.switchDevice();
    });
    await waitFor(() => expect(view.ref.current?.state).toBe("ready"));
    expect(getUserMedia.mock.calls[2][0].video.deviceId).toEqual({ exact: "b" });
    view.unmount();

    getUserMedia.mockClear();
    enumerateDevices.mockImplementation(async () => [device("only")]);
    track = makeTrack("only");
    getUserMedia.mockImplementation(async () => makeStream(track));
    const single = await mountReady();
    await act(async () => {
      await single.ref.current!.switchDevice();
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(track.stop).not.toHaveBeenCalled();
    expect(single.ref.current?.state).toBe("ready");
  });

  it("hasTorch follows the capability and toggleTorch applies advanced torch; without it torch stays false", async () => {
    track = makeTrack("cam-1", { torch: true });
    getUserMedia.mockImplementation(async () => makeStream(track));
    const view = await mountReady();
    expect(view.ref.current?.hasTorch).toBe(true);
    await act(async () => {
      await view.ref.current!.toggleTorch();
    });
    expect(track.applyConstraints).toHaveBeenLastCalledWith({
      advanced: [{ torch: true }],
    });
    expect(view.ref.current?.torch).toBe(true);
    await act(async () => {
      await view.ref.current!.toggleTorch();
    });
    expect(track.applyConstraints).toHaveBeenLastCalledWith({
      advanced: [{ torch: false }],
    });
    expect(view.ref.current?.torch).toBe(false);
    view.unmount();

    track = makeTrack("cam-1", {});
    getUserMedia.mockImplementation(async () => makeStream(track));
    const plain = await mountReady();
    expect(plain.ref.current?.hasTorch).toBe(false);
    await expect(plain.ref.current!.toggleTorch()).resolves.toBeUndefined();
    expect(plain.ref.current?.torch).toBe(false);
    expect(track.applyConstraints).not.toHaveBeenCalled();
  });

  it("capture() returns a 480px JPEG 0.75 data URL (1280x720 to 480x270); options give a 240x135 PNG", async () => {
    const view = await mountReady();
    const canvas = mockCanvas();
    const url = view.ref.current!.capture();
    expect(url.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(canvas.toDataURL).toHaveBeenLastCalledWith("image/jpeg", 0.75);
    expect(canvas.sizes.at(-1)).toEqual([480, 270]);
    expect(canvas.drawImage).toHaveBeenLastCalledWith(
      videoElement(view.container),
      0,
      0,
      480,
      270
    );

    const png = view.ref.current!.capture({
      width: 240,
      quality: 0.5,
      type: "image/png",
    });
    expect(png.startsWith("data:image/png")).toBe(true);
    expect(canvas.toDataURL).toHaveBeenLastCalledWith("image/png", 0.5);
    expect(canvas.sizes.at(-1)).toEqual([240, 135]);
  });

  it("capture() when not ready throws camera not ready and draws nothing", async () => {
    const view = renderCamera({ autostart: false });
    const canvas = mockCanvas();
    expect(() => view.ref.current!.capture()).toThrow(
      new Error("camera not ready")
    );
    expect(canvas.drawImage).not.toHaveBeenCalled();
    expect(canvas.getContext).not.toHaveBeenCalled();
  });

  it("the preview mirrors for user not for environment mirrored=false overrides and capture is never flipped", async () => {
    const view = await mountReady();
    expect(
      videoElement(view.container).classList.contains(cameraTheme.mirrored)
    ).toBe(true);
    const canvas = mockCanvas();
    view.ref.current!.capture();
    expect(canvas.scale).not.toHaveBeenCalled();
    expect(canvas.setTransform).not.toHaveBeenCalled();
    expect(canvas.translate).not.toHaveBeenCalled();
    expect(canvas.drawImage).toHaveBeenLastCalledWith(
      videoElement(view.container),
      0,
      0,
      480,
      270
    );
    view.unmount();

    const rear = await mountReady({ facing: "environment" });
    expect(
      videoElement(rear.container).classList.contains(cameraTheme.mirrored)
    ).toBe(false);
    rear.unmount();

    const explicit = await mountReady({ facing: "user", mirrored: false });
    expect(
      videoElement(explicit.container).classList.contains(cameraTheme.mirrored)
    ).toBe(false);
    explicit.unmount();

    const forced = await mountReady({ facing: "environment", mirrored: true });
    expect(
      videoElement(forced.container).classList.contains(cameraTheme.mirrored)
    ).toBe(true);
  });

  it("fullscreen false keeps aspect-[4/3] without fixed; true is fixed inset-0 without aspect-[4/3]", async () => {
    const view = await mountReady();
    let classes = videoElement(view.container).classList;
    expect(classes.contains("aspect-[4/3]")).toBe(true);
    expect(classes.contains("fixed")).toBe(false);
    view.rerender({ fullscreen: true });
    classes = videoElement(view.container).classList;
    expect(classes.contains("fixed")).toBe(true);
    expect(classes.contains("inset-0")).toBe(true);
    expect(classes.contains("aspect-[4/3]")).toBe(false);
  });

  it("a named spinner shows while starting and the preview is hidden while in error", async () => {
    getUserMedia.mockImplementation(
      () => new Promise<MediaStream>(() => undefined)
    );
    const starting = renderCamera();
    const status = starting.container.querySelector(
      '[role="status"]'
    ) as HTMLElement;
    expect(status).toBeTruthy();
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.getAttribute("aria-label")).toBe(en.camera.loading);
    expect(status.querySelector("ion-spinner")).toBeTruthy();
    expect(status.querySelector(".sr-only")?.textContent).toBe(
      en.camera.loading
    );
    starting.unmount();

    getUserMedia.mockImplementation(async () => {
      throw new DOMException("no", "NotFoundError");
    });
    const failed = renderCamera();
    await waitFor(() => expect(failed.ref.current?.state).toBe("error"));
    await flush();
    const frame = videoElement(failed.container).parentElement as HTMLElement;
    expect(frame.hidden).toBe(true);
    expect(failed.container.querySelector('[role="status"]')).toBeNull();
  });

  it("exposes the imperative handle methods and live state", async () => {
    const view = renderCamera({ autostart: false });
    const handle = view.ref.current!;
    for (const method of [
      "start",
      "stop",
      "switchDevice",
      "toggleTorch",
      "capture",
    ]) {
      expect(typeof (handle as unknown as Record<string, unknown>)[method]).toBe(
        "function"
      );
    }
    expect(handle.state).toBe("idle");
    expect(handle.devices).toEqual([]);
    expect(handle.torch).toBe(false);
    expect(handle.hasTorch).toBe(false);
    await act(async () => {
      await handle.start();
    });
    await waitFor(() => expect(handle.state).toBe("ready"));
    expect(handle.devices.map((d) => d.deviceId)).toEqual(["cam-1"]);
    expect(view.ref.current?.state).toBe("ready");
  });

  it("does not register ngx-decaf-camera on import and registers it idempotently on request", () => {
    expect(cameraEntry.DecafCamera).toBe(DecafCamera);
    expect(Object.keys(cameraEntry).sort()).toEqual([
      "CAMERA_CAPTURE_QUALITY",
      "CAMERA_CAPTURE_TYPE",
      "CAMERA_CAPTURE_WIDTH",
      "DecafCamera",
      "cameraTheme",
      "captureSize",
      "mapCameraError",
      "nextDeviceIndex",
      "registerCameraComponents",
      "resolveMirrored",
    ]);
    expect(RgxComponentRegistry.get("ngx-decaf-camera")).toBeUndefined();

    cameraEntry.registerCameraComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-camera");
    expect(entry.component).toBe(DecafCamera);
    expect(entry.kind).toBe("display");

    expect(() => cameraEntry.registerCameraComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-camera").component).toBe(
      DecafCamera
    );
  });

  it("camera catalog has the same keys in en and pt with the five error reasons", () => {
    const keys = (value: unknown, prefix = ""): string[] => {
      if (typeof value !== "object" || value === null) return [prefix];
      return Object.entries(value).flatMap(([key, child]) =>
        keys(child, prefix ? `${prefix}.${key}` : key)
      );
    };
    const enKeys = keys(en.camera, "camera").sort();
    const ptKeys = keys(pt.camera, "camera").sort();
    expect(enKeys).toEqual([
      "camera.errors.in-use",
      "camera.errors.no-camera",
      "camera.errors.not-supported",
      "camera.errors.permission-denied",
      "camera.errors.unknown",
      "camera.loading",
      "camera.preview",
    ]);
    expect(ptKeys).toEqual(enKeys);
    for (const reason of [
      "permission-denied",
      "no-camera",
      "in-use",
      "not-supported",
      "unknown",
    ] as const) {
      expect(en.camera.errors[reason]).toBeTruthy();
      expect(pt.camera.errors[reason]).toBeTruthy();
    }
  });
});
