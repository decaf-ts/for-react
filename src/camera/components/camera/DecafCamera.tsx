/**
 * @module camera/components/camera
 * @description Live camera preview with device and torch control and still capture.
 * @summary Exposes {@link DecafCamera}, a React 19 function component that owns one
 * `getUserMedia` stream, always releases its tracks on `stop()` and on unmount, maps camera
 * failures to translated reasons and exposes device, torch and capture through the React 19
 * `ref` prop handle {@link DecafCameraHandle}. It renders no third-party dependency and never
 * imports a scanner package.
 */
import React, { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { IonSpinner } from "@ionic/react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { captureSize, mapCameraError, nextDeviceIndex, resolveMirrored } from "../../camera.helpers.js";
import type {
  CameraErrorReason,
  CameraFacing,
  CameraState,
  ICameraCaptureOptions,
  ICameraError,
  ICameraTheme,
  ITorchCapabilities,
  ITorchConstraintSet,
} from "./theme.js";
import {
  CAMERA_CAPTURE_QUALITY,
  CAMERA_CAPTURE_TYPE,
  CAMERA_CAPTURE_WIDTH,
  cameraTheme,
} from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafCamera} through the React 19 `ref` prop.
 * @summary Carries the live `state`, `devices`, `torch` and `hasTorch` values of the component and
 * its five actions. The handle values read the current component state on access, so a handle
 * captured once stays current.
 * @interface DecafCameraHandle
 * @memberOf module:for-react.camera
 */
export interface DecafCameraHandle {
  /** @description Current lifecycle state of the stream. */
  readonly state: CameraState;
  /** @description `videoinput` devices listed when the stream became ready. */
  readonly devices: MediaDeviceInfo[];
  /** @description Whether the torch is on. */
  readonly torch: boolean;
  /** @description Whether the active track reports the `torch` capability. */
  readonly hasTorch: boolean;
  /**
   * @description Starts the stream.
   * @summary Does nothing while the state is `starting` or `ready`. Without `navigator.mediaDevices`
   * the state becomes `error` with `not-supported` and `getUserMedia` is not called.
   * @return {Promise<void>} Resolves when the stream is ready or failed.
   */
  start(): Promise<void>;
  /**
   * @description Stops every track, detaches the stream from the preview and returns to `idle`.
   * @summary Safe to call any number of times; a second call changes nothing.
   * @return {void}
   */
  stop(): void;
  /**
   * @description Restarts the stream with the next `videoinput` device, wrapping to the first.
   * @summary Changes nothing while `devices` has one entry or none.
   * @return {Promise<void>} Resolves when the new stream is ready or failed.
   */
  switchDevice(): Promise<void>;
  /**
   * @description Turns the torch on or off.
   * @summary Applies `advanced: [{ torch }]` to the active track; without the capability `torch` stays false.
   * @return {Promise<void>} Resolves when the constraint is applied.
   */
  toggleTorch(): Promise<void>;
  /**
   * @description Captures the current frame as a data URL.
   * @summary Draws the unflipped frame at `width` (480 by default) with the height of the video aspect
   * ratio and encodes it as JPEG 0.75 unless the options say otherwise.
   * @param {ICameraCaptureOptions} [options={}] - Width, quality and MIME type of the image.
   * @return {string} The `data:` URL of the frame.
   * @throws {Error} `camera not ready` when the state is not `ready`.
   */
  capture(options?: ICameraCaptureOptions): string;
}

/**
 * @description Props accepted by {@link DecafCamera}.
 * @summary Keeps the for-angular camera input names and defaults. The Angular outputs
 * `failedEvent`, `devicesFoundEvent` and `readyEvent` become the {@link onFailed},
 * {@link onDevicesFound} and {@link onReady} callbacks plus `node.emit` with the original
 * event names; the imperative members are exposed through the React 19 `ref` prop handle
 * {@link DecafCameraHandle}.
 * @memberOf module:for-react.camera
 */
export interface DecafCameraProps {
  /** @description Consumer theme override merged one level deep over {@link cameraTheme}. */
  theme?: ThemeOverride<ICameraTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description React 19 ref exposing the imperative {@link DecafCameraHandle}. */
  ref?: React.Ref<DecafCameraHandle>;
  /** @description Starts the stream when the component mounts; when false the state stays `idle` until `start()`. Default `true`. */
  autostart?: boolean;
  /** @description Camera requested through `video.facingMode`: `user` (front) or `environment` (rear). Default `'user'`. */
  facing?: CameraFacing;
  /** @description Flips the preview horizontally; unset follows `facing` (mirrored for `user`, not for `environment`). Captured frames are never flipped. */
  mirrored?: boolean;
  /** @description Makes the preview cover the whole viewport above the page content; false keeps the embedded 4:3 kiosk look. Default `false`. */
  fullscreen?: boolean;
  /** @description Accessible name of the preview; empty uses the translated `camera.preview`. Default `''`. */
  label?: string;
  /** @description Additional classes appended to the root slot of the theme. Default `''`. */
  className?: string;
  /** @description Stable identifier written to the root `data-uid` attribute; defaults to a `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook. Default `''`. */
  locale?: string;
  /** @description Refresh-state flag shared with other Decaf components. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked when the stream cannot start with the mapped reason and the translated `camera.errors.<reason>` message. */
  onFailed?: (error: ICameraError) => void;
  /** @description Invoked with the `videoinput` devices once the stream is ready. */
  onDevicesFound?: (devices: MediaDeviceInfo[]) => void;
  /** @description Invoked when the preview shows its first frame, including after `switchDevice()`. */
  onReady?: () => void;
}

/**
 * @description Live camera preview with device switching, torch control and still capture.
 * @summary The component owns exactly one `getUserMedia` stream. It starts on mount when
 * `autostart` is true or when the handle calls `start()`, exposes the live `state`, `devices`,
 * `torch` and `hasTorch` values and the `start`, `stop`, `switchDevice`, `toggleTorch` and
 * `capture` methods through the React 19 `ref` prop, and stops every track on `stop()` and on
 * unmount. A stream resolving after stop or unmount has every track stopped immediately. Failures
 * map to a {@link CameraErrorReason} and emit `onFailed` plus `node.emit("failedEvent", payload)`.
 * The component is a plain function component that accepts props only, safe under `StrictMode`
 * and on the server without `window`.
 * @param {DecafCameraProps} props - Stream, theme, accessibility and event props.
 * @returns {React.ReactElement} The camera root, frame, preview, loading status and error alert.
 * @memberOf module:for-react.camera
 * @example
 * ```tsx
 * const camera = useRef<DecafCameraHandle>(null);
 * <DecafCamera ref={camera} facing="user" onFailed={(error) => console.log(error.reason)} />
 * <button type="button" onClick={() => camera.current?.capture()}>Take photo</button>
 * ```
 */
export function DecafCamera({
  theme,
  node,
  ref,
  autostart = true,
  facing = "user",
  mirrored,
  fullscreen = false,
  label = "",
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onFailed,
  onDevicesFound,
  onReady,
}: DecafCameraProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<ICameraTheme>(cameraTheme, theme);
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;

  const [state, setState] = useState<CameraState>("idle");
  const [errorReason, setErrorReason] = useState<CameraErrorReason | null>(null);

  const stateRef = useRef<CameraState>("idle");
  const devicesRef = useRef<MediaDeviceInfo[]>([]);
  const torchRef = useRef(false);
  const hasTorchRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const activeDeviceIdRef = useRef<string | undefined>(undefined);
  const generationRef = useRef(0);
  const cancelWaitRef = useRef<(() => void) | null>(null);
  const destroyedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const attachVideo = useCallback((element: HTMLVideoElement | null): void => {
    if (element) videoRef.current = element;
  }, []);

  const facingRef = useRef(facing);
  const translateRef = useRef(translate);
  const callbacksRef = useRef({ onFailed, onDevicesFound, onReady, node });

  useEffect(() => {
    facingRef.current = facing;
    translateRef.current = translate;
    callbacksRef.current = { onFailed, onDevicesFound, onReady, node };
  });

  const updateState = useCallback((next: CameraState): void => {
    stateRef.current = next;
    setState(next);
  }, []);

  const release = useCallback((): void => {
    generationRef.current += 1;
    cancelWaitRef.current?.();
    cancelWaitRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const waitForData = useCallback(
    (element: HTMLVideoElement): Promise<void> => {
      if (element.readyState >= 2) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = (): void => {
          element.removeEventListener("loadeddata", done);
          cancelWaitRef.current = null;
          resolve();
        };
        cancelWaitRef.current = done;
        element.addEventListener("loadeddata", done);
      });
    },
    []
  );

  const fail = useCallback(
    (reason: CameraErrorReason): void => {
      release();
      setErrorReason(reason);
      updateState("error");
      const key = `camera.errors.${reason}`;
      const raw = translateRef.current(key);
      const message = typeof raw === "string" ? raw : key;
      const payload: ICameraError = { reason, message };
      callbacksRef.current.onFailed?.(payload);
      callbacksRef.current.node?.emit("failedEvent", payload);
    },
    [release, updateState]
  );

  const listDevices = useCallback(
    async (media: MediaDevices, run: number): Promise<void> => {
      if (typeof media.enumerateDevices !== "function") return;
      try {
        const found = (await media.enumerateDevices()).filter(
          (device) => device.kind === "videoinput"
        );
        if (run !== generationRef.current) return;
        devicesRef.current = found;
        callbacksRef.current.onDevicesFound?.(found);
        callbacksRef.current.node?.emit("devicesFoundEvent", found);
      } catch {
        // Listing devices is optional: the stream keeps working without a device list.
      }
    },
    []
  );

  const open = useCallback(
    async (deviceId: string | undefined): Promise<void> => {
      const media = globalThis.navigator?.mediaDevices;
      if (!media || typeof media.getUserMedia !== "function") {
        fail("not-supported");
        return;
      }
      const run = ++generationRef.current;
      setErrorReason(null);
      updateState("starting");
      const video: MediaTrackConstraints = deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: facingRef.current };
      let stream: MediaStream;
      try {
        stream = await media.getUserMedia({ video, audio: false });
      } catch (error) {
        if (run === generationRef.current) fail(mapCameraError(error));
        return;
      }
      if (run !== generationRef.current || destroyedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const track = stream.getVideoTracks?.()[0];
      activeDeviceIdRef.current = deviceId ?? track?.getSettings?.().deviceId;
      const element = videoRef.current;
      if (element) {
        element.srcObject = stream;
        try {
          void Promise.resolve(element.play?.()).catch(() => undefined);
        } catch {
          // Autoplay is best effort; the `autoplay` attribute covers browsers that refuse play().
        }
        await waitForData(element);
      }
      if (run !== generationRef.current) return;
      updateState("ready");
      const capabilities = track?.getCapabilities?.() as unknown as
        | (MediaTrackCapabilities & ITorchCapabilities)
        | undefined;
      hasTorchRef.current = !!capabilities?.torch;
      callbacksRef.current.onReady?.();
      callbacksRef.current.node?.emit("readyEvent");
      await listDevices(media, run);
    },
    [fail, listDevices, updateState, waitForData]
  );

  const start = useCallback(async (): Promise<void> => {
    const current = stateRef.current;
    if (current === "starting" || current === "ready" || destroyedRef.current) {
      return;
    }
    await open(undefined);
  }, [open]);

  const stop = useCallback((): void => {
    release();
    torchRef.current = false;
    hasTorchRef.current = false;
    setErrorReason(null);
    updateState("idle");
  }, [release, updateState]);

  const switchDevice = useCallback(async (): Promise<void> => {
    const list = devicesRef.current;
    const next = nextDeviceIndex(
      list.findIndex((device) => device.deviceId === activeDeviceIdRef.current),
      list.length
    );
    if (next === null || destroyedRef.current) return;
    release();
    torchRef.current = false;
    hasTorchRef.current = false;
    await open(list[next].deviceId);
  }, [open, release]);

  const toggleTorch = useCallback(async (): Promise<void> => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!hasTorchRef.current || !track) return;
    const next = !torchRef.current;
    const constraint: ITorchConstraintSet = { torch: next };
    try {
      await track.applyConstraints({
        advanced: [constraint as unknown as MediaTrackConstraintSet],
      });
      torchRef.current = next;
    } catch {
      // The device refused the constraint: the torch keeps its state.
    }
  }, []);

  const capture = useCallback((options: ICameraCaptureOptions = {}): string => {
    const video = videoRef.current;
    if (stateRef.current !== "ready" || !video) {
      throw new Error("camera not ready");
    }
    const { width, height } = captureSize(
      video.videoWidth,
      video.videoHeight,
      options.width ?? CAMERA_CAPTURE_WIDTH
    );
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL(
      options.type ?? CAMERA_CAPTURE_TYPE,
      options.quality ?? CAMERA_CAPTURE_QUALITY
    );
  }, []);

  useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
      stop();
    };
  }, [stop]);

  useEffect(() => {
    if (!autostart) return;
    void start();
  }, [autostart, start]);

  const handle = useMemo<DecafCameraHandle>(
    () => ({
      get state(): CameraState {
        return stateRef.current;
      },
      get devices(): MediaDeviceInfo[] {
        return devicesRef.current;
      },
      get torch(): boolean {
        return torchRef.current;
      },
      get hasTorch(): boolean {
        return hasTorchRef.current;
      },
      start,
      stop,
      switchDevice,
      toggleTorch,
      capture,
    }),
    [start, stop, switchDevice, toggleTorch, capture]
  );

  useImperativeHandle(ref, () => handle, [handle]);

  const isMirrored = resolveMirrored(mirrored, facing);
  const frameClass = fullscreen
    ? resolvedTheme.frameFullscreen
    : resolvedTheme.frame;
  const previewClass = `${
    fullscreen ? resolvedTheme.previewFullscreen : resolvedTheme.preview
  }${isMirrored ? ` ${resolvedTheme.mirrored}` : ""}`;
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const previewLabel = translate(label || "camera.preview");
  const loadingLabel = translate("camera.loading");

  return (
    <div className={rootClass} data-uid={resolvedUid} data-state={state}>
      <div className={frameClass} hidden={state === "error"}>
        <video
          ref={attachVideo}
          className={previewClass}
          muted
          autoPlay
          playsInline
          aria-label={previewLabel}
        />
        {state === "starting" ? (
          <div
            className={resolvedTheme.status}
            role="status"
            aria-busy="true"
            aria-label={loadingLabel}
          >
            <IonSpinner
              className={resolvedTheme.spinner}
              name="crescent"
              aria-hidden="true"
            />
            <span className={resolvedTheme.srOnly}>{loadingLabel}</span>
          </div>
        ) : null}
      </div>
      {state === "error" && errorReason ? (
        <p className={resolvedTheme.error} role="alert">
          {translate(`camera.errors.${errorReason}`)}
        </p>
      ) : null}
    </div>
  );
}
