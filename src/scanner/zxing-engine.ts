/**
 * @module scanner/zxing-engine
 * @description Lazy camera decoding boundary of the scanner entry.
 * @summary The only scanner module that names the optional `@zxing/browser` package. The vendor is loaded through a
 * non-literal dynamic import so the entry compiles, builds and tests without the package installed; callers see only
 * the local structural types below. The adapter owns the camera stream, format hints, camera listing, torch capability
 * and stop handling, and forwards the reference events to {@link IScannerEngineCallbacks}.
 */

/**
 * @description Decoded code reported by the decoder.
 * @summary Structural contract of the vendor result; the component never imports a vendor type.
 * @interface IScannerCode
 * @memberOf module:for-react.scanner
 */
export interface IScannerCode {
  getText(): string;
  getBarcodeFormat(): number;
}

/**
 * @description Controls returned by a started scanning session.
 * @summary `stop` releases the decoding loop and camera stream; `switchTorch` drives the device torch when available.
 * @interface IScannerControls
 * @memberOf module:for-react.scanner
 */
export interface IScannerControls {
  stop(): void;
  switchTorch?(onOff: boolean): Promise<void>;
}

/**
 * @description Events forwarded by the engine adapter to the scanner component.
 * @interface IScannerEngineCallbacks
 * @memberOf module:for-react.scanner
 */
export interface IScannerEngineCallbacks {
  onPermissionResponse(granted: boolean): void;
  onCamerasFound(devices: MediaDeviceInfo[]): void;
  onCamerasNotFound(): void;
  onScanComplete(result: IScannerCode | null | undefined): void;
  onScanError(error: unknown): void;
  onTorchCompatible(compatible: boolean | undefined): void;
}

/**
 * @description Options used to start one scanner engine session.
 * @interface IScannerEngineOptions
 * @memberOf module:for-react.scanner
 */
export interface IScannerEngineOptions {
  video: HTMLVideoElement;
  formats: readonly number[];
  device?: MediaDeviceInfo;
  torch: boolean;
  previewFitMode: "cover";
  callbacks: IScannerEngineCallbacks;
}

/**
 * @description Scanner engine contract consumed by {@link DecafScanner}.
 * @interface IScannerEngine
 * @memberOf module:for-react.scanner
 */
export interface IScannerEngine {
  start(options: IScannerEngineOptions): Promise<IScannerControls>;
}

const ZXING_BROWSER_MODULE = "@zxing/browser";
const POSSIBLE_FORMATS_HINT = 2;

interface IVendorResult {
  getText(): string;
  getBarcodeFormat(): number;
}

interface IVendorControls {
  stop(): void;
  switchTorch?(onOff: boolean): Promise<void>;
  streamVideoCapabilitiesGet?(
    trackFilter: (track: MediaStreamTrack) => boolean
  ): MediaTrackCapabilities;
}

interface IVendorReader {
  decodeFromVideoDevice(
    deviceId: string | undefined,
    video: HTMLVideoElement,
    callback: (
      result: IVendorResult | undefined,
      error: unknown,
      controls: IVendorControls
    ) => void
  ): Promise<IVendorControls>;
}

interface IVendorModule {
  BrowserMultiFormatReader: new (
    hints?: Map<number, unknown>
  ) => IVendorReader;
  BrowserCodeReader: {
    listVideoInputDevices(): Promise<MediaDeviceInfo[]>;
    mediaStreamSetTorch?(
      track: MediaStreamTrack,
      onOff: boolean
    ): Promise<void>;
  };
}

/**
 * @description Returns the vendor module specifier at runtime.
 * @summary Keeps the `@zxing/browser` specifier out of a static import so the package is optional and the entry stays
 * loadable without it.
 * @return {string} The vendor module specifier.
 * @function resolveVendorSpecifier
 */
function resolveVendorSpecifier(): string {
  return ZXING_BROWSER_MODULE;
}

/**
 * @description Returns a no-op control set used after a failed start.
 * @return {IScannerControls} Controls whose stop changes nothing.
 * @function inactiveControls
 */
function inactiveControls(): IScannerControls {
  return {
    stop(): void {
      // Nothing was started, so there is no stream to release.
    },
  };
}

/**
 * @description Reads the name of an unknown error value.
 * @param {unknown} error - Rejection or error value.
 * @return {string} The error name, or an empty string.
 * @function errorName
 */
function errorName(error: unknown): string {
  return String((error as { name?: unknown } | null)?.name ?? "");
}

/**
 * @description Tells whether a start failure means the camera permission was refused.
 * @param {unknown} error - Rejection value.
 * @return {boolean} True for permission or security refusals.
 * @function isPermissionRefusal
 */
function isPermissionRefusal(error: unknown): boolean {
  const name = errorName(error);
  return (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  );
}

/**
 * @description Tells whether a start failure means no usable camera exists.
 * @param {unknown} error - Rejection value.
 * @return {boolean} True for missing-device and constraint failures.
 * @function isMissingCamera
 */
function isMissingCamera(error: unknown): boolean {
  const name = errorName(error);
  return (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError"
  );
}

/**
 * @description Tells whether a frame decode error is the expected "no code in this frame" signal.
 * @summary The vendor reports `NotFoundException` for every frame without a code; those are ignored rather than
 * surfaced as scanner failures.
 * @param {unknown} error - Frame error.
 * @return {boolean} True for not-found frame errors.
 * @function isNotFoundScan
 */
function isNotFoundScan(error: unknown): boolean {
  const candidate = error as
    | { getKind?: () => unknown; kind?: unknown; name?: unknown }
    | null;
  if (!candidate) return false;
  if (typeof candidate.getKind === "function") {
    try {
      if (candidate.getKind() === "NotFoundException") return true;
    } catch {
      // An error object with a throwing getKind is treated as a regular failure.
    }
  }
  return (
    candidate.kind === "NotFoundException" ||
    candidate.name === "NotFoundException"
  );
}

/**
 * @description Returns the video track of the preview stream.
 * @param {HTMLVideoElement} video - Preview video element.
 * @return {MediaStreamTrack | undefined} Active video track when the stream is attached.
 * @function videoTrack
 */
function videoTrack(video: HTMLVideoElement): MediaStreamTrack | undefined {
  const stream = video.srcObject as MediaStream | null;
  return stream?.getVideoTracks?.()[0] ?? stream?.getTracks?.()[0];
}

/**
 * @description Detects whether the active camera stream reports torch support.
 * @param {IVendorControls} controls - Vendor scanning controls.
 * @param {HTMLVideoElement} video - Preview video element.
 * @return {boolean} True when the track reports a torch capability.
 * @function detectTorchCompatibility
 */
function detectTorchCompatibility(
  controls: IVendorControls,
  video: HTMLVideoElement
): boolean {
  try {
    if (typeof controls.streamVideoCapabilitiesGet === "function") {
      const capabilities = controls.streamVideoCapabilitiesGet(() => true) as
        | (MediaTrackCapabilities & { torch?: unknown })
        | undefined;
      if (capabilities && "torch" in capabilities) {
        return !!capabilities.torch;
      }
    }
  } catch {
    // Fall through to the media track capabilities below.
  }
  try {
    const capabilities = videoTrack(video)?.getCapabilities?.() as
      | (MediaTrackCapabilities & { torch?: unknown })
      | undefined;
    return !!capabilities?.torch;
  } catch {
    return false;
  }
}

/**
 * @description Builds the torch toggle for the active session.
 * @summary Uses the vendor control switch when present, otherwise the vendor media-stream torch helper, otherwise
 * the track `advanced` constraint.
 * @param {IVendorModule} vendor - Loaded vendor module.
 * @param {IVendorControls} controls - Vendor scanning controls.
 * @param {HTMLVideoElement} video - Preview video element.
 * @return {function(boolean): Promise<void> | undefined} Torch setter, or `undefined` when no track exists.
 * @function createTorchSwitcher
 */
function createTorchSwitcher(
  vendor: IVendorModule,
  controls: IVendorControls,
  video: HTMLVideoElement
):
  | ((onOff: boolean) => Promise<void>)
  | undefined {
  if (typeof controls.switchTorch === "function") {
    const switchTorch = controls.switchTorch.bind(controls);
    return async (onOff: boolean): Promise<void> => {
      await switchTorch(onOff);
    };
  }
  const track = videoTrack(video);
  if (!track) return undefined;
  const setTorch = vendor.BrowserCodeReader.mediaStreamSetTorch;
  if (typeof setTorch === "function") {
    return async (onOff: boolean): Promise<void> => {
      await setTorch.call(vendor.BrowserCodeReader, track, onOff);
    };
  }
  return async (onOff: boolean): Promise<void> => {
    const target = track as MediaStreamTrack & {
      applyConstraints(constraints: MediaTrackConstraints): Promise<void>;
    };
    await target.applyConstraints({
      advanced: [{ torch: onOff } as unknown as MediaTrackConstraintSet],
    });
  };
}

/**
 * @description Starts the vendor reader behind the local engine contract.
 * @summary Lists video inputs, starts continuous decoding through `decodeFromVideoDevice`, applies the converted
 * format hints, reports permission, cameras, torch compatibility and scan events, and maps start failures.
 * @param {IScannerEngineOptions} options - Video element, converted formats, device, torch state and callbacks.
 * @return {Promise<IScannerControls>} Controls that stop decoding and release the preview stream.
 * @function startVendorEngine
 */
async function startVendorEngine(
  options: IScannerEngineOptions
): Promise<IScannerControls> {
  const { callbacks, formats, video } = options;
  let vendor: IVendorModule;
  try {
    vendor = (await import(resolveVendorSpecifier())) as IVendorModule;
  } catch (error) {
    callbacks.onScanError(error);
    return inactiveControls();
  }
  try {
    const devices = await vendor.BrowserCodeReader.listVideoInputDevices();
    callbacks.onCamerasFound(devices ?? []);
  } catch (error) {
    if (isPermissionRefusal(error)) callbacks.onPermissionResponse(false);
    else callbacks.onCamerasNotFound();
    return inactiveControls();
  }
  const reader = new vendor.BrowserMultiFormatReader(
    new Map<number, unknown>([[POSSIBLE_FORMATS_HINT, [...formats]]])
  );
  let vendorControls: IVendorControls | null = null;
  let stopped = false;
  try {
    vendorControls = await reader.decodeFromVideoDevice(
      options.device?.deviceId,
      video,
      (result, error) => {
        if (result) {
          callbacks.onScanComplete(result);
          return;
        }
        if (error && !isNotFoundScan(error)) callbacks.onScanError(error);
      }
    );
  } catch (error) {
    if (isPermissionRefusal(error)) callbacks.onPermissionResponse(false);
    else if (isMissingCamera(error)) callbacks.onCamerasNotFound();
    else callbacks.onScanError(error);
    return inactiveControls();
  }
  const switchTorch = createTorchSwitcher(vendor, vendorControls, video);
  const compatible = detectTorchCompatibility(vendorControls, video);
  callbacks.onTorchCompatible(compatible);
  if (compatible && options.torch && switchTorch) {
    try {
      await switchTorch(true);
    } catch {
      // Torch is best effort; the stream keeps decoding without it.
    }
  }
  callbacks.onPermissionResponse(true);
  const controls: IScannerControls = {
    stop(): void {
      if (stopped) return;
      stopped = true;
      try {
        vendorControls?.stop();
      } catch {
        // The vendor may throw while releasing an interrupted stream.
      }
      const stream = video.srcObject as MediaStream | null;
      stream?.getTracks?.().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Track release is best effort.
        }
      });
      if (stream) video.srcObject = null;
    },
  };
  if (switchTorch) controls.switchTorch = switchTorch;
  return controls;
}

/**
 * @description Creates the default lazy scanner engine.
 * @summary The returned engine loads the optional vendor on `start`; tests replace this module with a test double.
 * @return {IScannerEngine} Engine whose `start` drives the browser decoder.
 * @function createScannerEngine
 * @memberOf module:for-react.scanner
 */
export function createScannerEngine(): IScannerEngine {
  return {
    start(options: IScannerEngineOptions): Promise<IScannerControls> {
      return startVendorEngine(options);
    },
  };
}

/**
 * @description Starts a fresh default scanner engine.
 * @param {IScannerEngineOptions} options - Video element, converted formats, device, torch state and callbacks.
 * @return {Promise<IScannerControls>} Controls that stop decoding and release the preview stream.
 * @function startScannerEngine
 * @memberOf module:for-react.scanner
 */
export function startScannerEngine(
  options: IScannerEngineOptions
): Promise<IScannerControls> {
  return createScannerEngine().start(options);
}
