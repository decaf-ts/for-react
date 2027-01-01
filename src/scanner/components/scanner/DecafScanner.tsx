/**
 * @module scanner/components/scanner
 * @description Barcode and QR code reader with camera switch, torch, an error modal and a manual-entry fallback.
 * @summary Exposes {@link DecafScanner}, a React 19 function component that owns the reference scanner state
 * machine: engine lifecycle through the local lazy adapter, format filtering, timestamp pause, camera switch, torch,
 * translated error modal and manual entry. It renders no HTML string sink and is safe under `StrictMode` and on
 * the server without `window`.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { IonModal, IonSpinner } from "@ionic/react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafIcon } from "../../../lib/components/icon/DecafIcon.js";
import {
  fromZxingFormat,
  isWithinPause,
  limitManualInput,
  nextScannerDeviceIndex,
  normalizeFormats,
  normalizeManualInput,
  toZxingFormats,
} from "../../scanner.helpers.js";
import type {
  IScannerError,
  IScannerTheme,
  ScannerErrorReason,
  ScannerFormat,
  ScanResult,
} from "./theme.js";
import {
  SCANNER_MANUAL_MAX_LENGTH,
  SCANNER_PAUSE_AFTER_SCAN,
  scannerTheme,
} from "./theme.js";
import {
  createScannerEngine,
  type IScannerControls,
  type IScannerEngineOptions,
} from "../../zxing-engine.js";

/**
 * @description Props accepted by {@link DecafScanner}.
 * @summary Keeps the for-angular scanner input names and defaults. The Angular outputs `scannedEvent`,
 * `failedEvent` and `closedEvent` become the {@link onScanned}, {@link onFailed} and {@link onClosed} callbacks
 * plus `node.emit` with the original event names, and `uid` defaults to a stable React `useId` value.
 * @memberOf module:for-react.scanner
 */
export interface DecafScannerProps {
  /** @description Consumer theme override merged one level deep over {@link scannerTheme}. */
  theme?: ThemeOverride<IScannerTheme>;
  /** @description Optional engine node handle; events are also emitted through `node.emit`. */
  node?: IRgxNode;
  /** @description Formats the scanner accepts; unset accepts `data_matrix`, `code_128` and `qr_code`. Unknown strings are ignored. */
  formats?: readonly string[];
  /** @description Milliseconds during which reads are ignored after an emission. Default `2000`. */
  pauseAfterScan?: number;
  /** @description Draws the decorative scan-area overlay over the preview; decoding still reads the whole frame. Default `true`. */
  showCropMask?: boolean;
  /** @description Shows the toolbar button that opens the manual-entry modal. Default `true`. */
  allowManualInput?: boolean;
  /** @description Maximum number of characters of a manual entry; extra characters are not accepted. Default `256`. */
  manualMaxLength?: number;
  /** @description Shows a close button that emits `closedEvent`. Default `false`. */
  showClose?: boolean;
  /** @description Makes the scanner cover the whole viewport above the page content. Default `false`. */
  fullscreen?: boolean;
  /** @description Additional classes appended to the root slot of the theme. Default `''`. */
  className?: string;
  /** @description Stable identifier written to the root `data-uid` and used as the modal id prefix; defaults to a `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook. Default `''`. */
  locale?: string;
  /** @description Refresh-state flag shared with other Decaf components. Default `false`. */
  refreshing?: boolean;
  /** @description Whether the component follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Invoked with each accepted code; camera reads carry their format and manual entries carry `format: null`. */
  onScanned?: (result: ScanResult) => void;
  /** @description Invoked when the scanner cannot read codes with the reason and the translated `scanner.errors.<reason>` message. */
  onFailed?: (error: IScannerError) => void;
  /** @description Invoked when the user activates the close button. */
  onClosed?: () => void;
}

interface IScannerHandlers {
  handlePermissionResponse(granted: boolean): void;
  handleCamerasFound(devices: MediaDeviceInfo[]): void;
  handleCamerasNotFound(): void;
  handleScanComplete(result: { getText(): string; getBarcodeFormat(): number } | null | undefined): void;
  handleScanError(): void;
  handleTorchCompatible(compatible: boolean | undefined): void;
}

/**
 * @description Reads barcodes and QR codes from the device camera and emits their text.
 * @summary Mounts one lazy scanner engine through the local adapter, filters reads by `formats`, ignores reads for
 * `pauseAfterScan` ms after each emission based on timestamps, lets the user switch camera and toggle the torch,
 * shows failures in a translated error modal and offers a manual-entry modal. Every result goes through
 * {@link DecafScannerProps.onScanned} and `node.emit("scannedEvent", payload)`. The component is a plain function
 * component with no ref forwarding or imperative handle.
 * @param {DecafScannerProps} props - Scanner inputs, theme, accessibility and event callbacks.
 * @returns {React.ReactElement} The scanner root with toolbar, preview frame, overlay, status and modals.
 * @memberOf module:for-react.scanner
 * @example
 * ```tsx
 * <DecafScanner
 *   formats={["ean_13", "qr_code"]}
 *   pauseAfterScan={2000}
 *   onScanned={(result) => console.log(result.text, result.format)}
 *   onFailed={(error) => console.warn(error.reason, error.message)}
 * />
 * ```
 */
export function DecafScanner({
  theme,
  node,
  formats,
  pauseAfterScan = SCANNER_PAUSE_AFTER_SCAN,
  showCropMask = true,
  allowManualInput = true,
  manualMaxLength = SCANNER_MANUAL_MAX_LENGTH,
  showClose = false,
  fullscreen = false,
  className = "",
  uid,
  locale = "",
  enableDarkMode = true,
  onScanned,
  onFailed,
  onClosed,
}: DecafScannerProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ node, locale, enableDarkMode });
  const resolvedTheme = mergeTheme<IScannerTheme>(scannerTheme, theme);
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid ?? generatedUid;

  const [permission, setPermission] = useState<boolean | undefined>(undefined);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<
    MediaDeviceInfo | undefined
  >(undefined);
  const [torch, setTorch] = useState(false);
  const [torchCompatible, setTorchCompatible] = useState<
    boolean | undefined
  >(undefined);
  const [errorReason, setErrorReason] = useState<ScannerErrorReason | null>(
    null
  );
  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualValue, setManualValue] = useState("");
  const [restartToken, setRestartToken] = useState(0);
  const [clientReady, setClientReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);
  const errorFocusTargetRef = useRef<HTMLButtonElement | null>(null);
  const manualOpenerRef = useRef<HTMLButtonElement | null>(null);
  const errorModalRef = useRef<HTMLElement | null>(null);
  const manualModalRef = useRef<HTMLElement | null>(null);

  const destroyedRef = useRef(false);
  const controlsRef = useRef<IScannerControls | null>(null);
  const generationRef = useRef(0);
  const lastEmittedAtRef = useRef<number | null>(null);
  const restoreFocusToRef = useRef<HTMLElement | null>(null);

  const acceptedFormats = useMemo(() => normalizeFormats(formats), [formats]);
  const acceptedFormatsKey = acceptedFormats.join(",");

  const permissionRef = useRef(permission);
  permissionRef.current = permission;
  const devicesRef = useRef(devices);
  devicesRef.current = devices;
  const selectedDeviceRef = useRef(selectedDevice);
  selectedDeviceRef.current = selectedDevice;
  const torchRef = useRef(torch);
  torchRef.current = torch;
  const torchCompatibleRef = useRef(torchCompatible);
  torchCompatibleRef.current = torchCompatible;
  const errorReasonRef = useRef(errorReason);
  errorReasonRef.current = errorReason;
  const errorModalOpenRef = useRef(errorModalOpen);
  errorModalOpenRef.current = errorModalOpen;
  const manualOpenRef = useRef(manualOpen);
  manualOpenRef.current = manualOpen;
  const manualValueRef = useRef(manualValue);
  manualValueRef.current = manualValue;
  const acceptedFormatsRef = useRef(acceptedFormats);
  acceptedFormatsRef.current = acceptedFormats;
  const translateRef = useRef(translate);
  translateRef.current = translate;
  const nodeRef = useRef(node);
  nodeRef.current = node;
  const callbacksRef = useRef({ onScanned, onFailed, onClosed });
  callbacksRef.current = { onScanned, onFailed, onClosed };
  const pauseAfterScanRef = useRef(pauseAfterScan);
  pauseAfterScanRef.current = pauseAfterScan;
  const manualMaxLengthRef = useRef(manualMaxLength);
  manualMaxLengthRef.current = manualMaxLength;

  const canSwitchCamera = devices.length > 1 && !errorReason;
  const canToggleTorch = torchCompatible === true && !errorReason;
  const canConfirmManual = normalizeManualInput(manualValue).length > 0;

  const activeElement = (): HTMLElement | null => {
    if (typeof document === "undefined") return null;
    const active = document.activeElement;
    return active instanceof HTMLElement && active !== document.body
      ? active
      : null;
  };

  const stopEngine = (): void => {
    const controls = controlsRef.current;
    controlsRef.current = null;
    if (!controls) return;
    try {
      controls.stop();
    } catch {
      // Stopping an already released stream changes nothing.
    }
  };

  const restoreFocus = (clear = true): void => {
    const target = restoreFocusToRef.current;
    if (clear) restoreFocusToRef.current = null;
    if (target?.isConnected) target.focus();
  };

  const modalIsOpen = (element: HTMLElement | null): boolean =>
    Boolean((element as { isOpen?: boolean } | null)?.isOpen);

  const fail = (reason: ScannerErrorReason): void => {
    if (destroyedRef.current) return;
    stopEngine();
    errorReasonRef.current = reason;
    setErrorReason(reason);
    if (reason === "permission-denied") {
      permissionRef.current = false;
      setPermission(false);
    }
    torchRef.current = false;
    setTorch(false);
    const key = `scanner.errors.${reason}`;
    const translated = translateRef.current(key);
    const payload: IScannerError = {
      reason,
      message: typeof translated === "string" ? translated : key,
    };
    callbacksRef.current.onFailed?.(payload);
    nodeRef.current?.emit("failedEvent", payload);
    if (!errorModalOpenRef.current) {
      restoreFocusToRef.current =
        activeElement() ?? manualOpenerRef.current ?? null;
      errorModalOpenRef.current = true;
      setErrorModalOpen(true);
    }
  };

  const handleScanComplete: IScannerHandlers["handleScanComplete"] = (
    result
  ): void => {
    if (
      !result ||
      destroyedRef.current ||
      errorReasonRef.current ||
      manualOpenRef.current
    ) {
      return;
    }
    let text: string;
    let format: ScannerFormat | null;
    try {
      text = result.getText();
      format = fromZxingFormat(result.getBarcodeFormat());
    } catch {
      fail("unknown");
      return;
    }
    if (
      !text ||
      !format ||
      !acceptedFormatsRef.current.includes(format)
    ) {
      return;
    }
    const now = Date.now();
    if (
      isWithinPause(
        lastEmittedAtRef.current,
        now,
        pauseAfterScanRef.current
      )
    ) {
      return;
    }
    lastEmittedAtRef.current = now;
    const payload: ScanResult = { text, format, source: "camera" };
    callbacksRef.current.onScanned?.(payload);
    nodeRef.current?.emit("scannedEvent", payload);
  };

  const handlePermissionResponse: IScannerHandlers["handlePermissionResponse"] =
    (granted: boolean): void => {
      if (!granted) {
        fail("permission-denied");
        return;
      }
      permissionRef.current = true;
      setPermission(true);
    };

  const handleCamerasFound: IScannerHandlers["handleCamerasFound"] = (
    found: MediaDeviceInfo[]
  ): void => {
    if (!found?.length) {
      fail("no-camera");
      return;
    }
    devicesRef.current = found;
    setDevices(found);
    selectedDeviceRef.current = found[0];
    setSelectedDevice(found[0]);
  };

  const handleCamerasNotFound: IScannerHandlers["handleCamerasNotFound"] =
    (): void => {
      fail("no-camera");
    };

  const handleScanError: IScannerHandlers["handleScanError"] = (): void => {
    fail("unknown");
  };

  const handleTorchCompatible: IScannerHandlers["handleTorchCompatible"] = (
    compatible: boolean | undefined
  ): void => {
    torchCompatibleRef.current = compatible;
    setTorchCompatible(compatible);
    if (compatible !== true) {
      torchRef.current = false;
      setTorch(false);
    }
  };

  const handleSwitchCamera = (): void => {
    const list = devicesRef.current;
    const current = selectedDeviceRef.current;
    const next = nextScannerDeviceIndex(
      list.findIndex((device) => device.deviceId === current?.deviceId),
      list.length
    );
    if (next === null) return;
    torchRef.current = false;
    setTorch(false);
    selectedDeviceRef.current = list[next];
    setSelectedDevice(list[next]);
  };

  const handleToggleTorch = (): void => {
    if (torchCompatibleRef.current !== true) return;
    const next = !torchRef.current;
    torchRef.current = next;
    setTorch(next);
  };

  const handleClose = (): void => {
    callbacksRef.current.onClosed?.();
    nodeRef.current?.emit("closedEvent");
  };

  const closeErrorModal = (): void => {
    if (!errorModalOpenRef.current) return;
    errorModalOpenRef.current = false;
    setErrorModalOpen(false);
    restoreFocus(false);
  };

  const handleErrorModalDismiss = (): void => {
    // A stale deferred dismissal can arrive after a newer modal session opened.
    if (modalIsOpen(errorModalRef.current)) return;
    closeErrorModal();
    restoreFocus();
  };

  const handleRetry = (): void => {
    closeErrorModal();
    errorReasonRef.current = null;
    setErrorReason(null);
    permissionRef.current = undefined;
    setPermission(undefined);
    torchRef.current = false;
    setTorch(false);
    torchCompatibleRef.current = undefined;
    setTorchCompatible(undefined);
    devicesRef.current = [];
    setDevices([]);
    selectedDeviceRef.current = undefined;
    setSelectedDevice(undefined);
    setRestartToken((token) => token + 1);
  };

  const openManual = (
    event?: React.MouseEvent<HTMLButtonElement>
  ): void => {
    if (manualOpenRef.current) return;
    restoreFocusToRef.current =
      (event?.currentTarget as HTMLElement | null) ??
      manualOpenerRef.current ??
      activeElement();
    manualValueRef.current = "";
    setManualValue("");
    manualOpenRef.current = true;
    setManualOpen(true);
  };

  const handleManualInput = (
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const target = event.target;
    const value = limitManualInput(
      target.value ?? "",
      manualMaxLengthRef.current
    );
    if (target.value !== value) target.value = value;
    manualValueRef.current = value;
    setManualValue(value);
  };

  const handleManualConfirm = (
    event?: { preventDefault?: () => void }
  ): void => {
    event?.preventDefault?.();
    const text = normalizeManualInput(manualValueRef.current);
    if (!text) return;
    const payload: ScanResult = { text, format: null, source: "manual" };
    callbacksRef.current.onScanned?.(payload);
    nodeRef.current?.emit("scannedEvent", payload);
    closeManual();
  };

  const closeManual = (): void => {
    if (!manualOpenRef.current) return;
    manualOpenRef.current = false;
    setManualOpen(false);
    manualValueRef.current = "";
    setManualValue("");
    restoreFocus(false);
  };

  const handleManualDismiss = (): void => {
    // A stale deferred dismissal can arrive after a newer modal session opened.
    if (modalIsOpen(manualModalRef.current)) return;
    closeManual();
    restoreFocus();
  };

  const handleModalPresented = (): void => {
    if (manualOpenRef.current) manualInputRef.current?.focus();
    else if (errorModalOpenRef.current) errorFocusTargetRef.current?.focus();
  };

  useEffect(() => {
    setClientReady(true);
  }, []);

  // Mount starts the engine once and restarts it when the device, formats, torch or retry change.
  const deviceId = selectedDevice?.deviceId;
  useEffect(() => {
    if (errorReason) return;
    const video = videoRef.current;
    if (!video) return;
    const run = ++generationRef.current;
    let cancelled = false;
    const engine = createScannerEngine();
    const options: IScannerEngineOptions = {
      video,
      formats: toZxingFormats(acceptedFormatsRef.current),
      device: selectedDeviceRef.current,
      torch: torchRef.current,
      previewFitMode: "cover",
      callbacks: {
        onPermissionResponse: (granted) => {
          if (!cancelled && !destroyedRef.current) {
            handlePermissionResponse(granted);
          }
        },
        onCamerasFound: (found) => {
          if (!cancelled && !destroyedRef.current) {
            handleCamerasFound(found);
          }
        },
        onCamerasNotFound: () => {
          if (!cancelled && !destroyedRef.current) handleCamerasNotFound();
        },
        onScanComplete: (result) => {
          if (!cancelled && !destroyedRef.current) handleScanComplete(result);
        },
        onScanError: () => {
          if (!cancelled && !destroyedRef.current) handleScanError();
        },
        onTorchCompatible: (compatible) => {
          if (!cancelled && !destroyedRef.current) {
            handleTorchCompatible(compatible);
          }
        },
      },
    };
    void engine
      .start(options)
      .then((controls) => {
        if (
          cancelled ||
          destroyedRef.current ||
          run !== generationRef.current
        ) {
          try {
            controls.stop();
          } catch {
            // Releasing a stale session changes nothing.
          }
          return;
        }
        controlsRef.current = controls;
      })
      .catch(() => {
        if (
          !cancelled &&
          !destroyedRef.current &&
          run === generationRef.current
        ) {
          fail("unknown");
        }
      });
    return () => {
      cancelled = true;
      if (generationRef.current === run) generationRef.current += 1;
      stopEngine();
    };
    // The handlers read live refs; the primitive deps drive start/stop.
  }, [acceptedFormatsKey, deviceId, torch, restartToken, errorReason]);

  useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
      stopEngine();
      const teardown = (element: HTMLElement | null, open: boolean): void => {
        if (!element || !open) return;
        // Never overwrite `present` or `isOpen` on the live Ionic element:
        // StrictMode cleanup runs before the remount and the reused element
        // would stay poisoned and refuse to present again.
        try {
          void (element as unknown as { dismiss?: () => Promise<boolean> }).dismiss?.();
        } catch {
          // Ignore detached elements that no longer accept Ionic methods.
        }
        const remove = (): void => {
          if (destroyedRef.current && element.isConnected) element.remove();
        };
        void Promise.resolve().then(remove);
      };
      teardown(errorModalRef.current, errorModalOpenRef.current);
      teardown(manualModalRef.current, manualOpenRef.current);
      restoreFocusToRef.current = null;
    };
  }, []);

  const rootClass = [
    fullscreen ? resolvedTheme.rootFullscreen : resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div className={rootClass} data-uid={resolvedUid}>
      <div
        className={resolvedTheme.toolbar}
        role="toolbar"
        aria-label={translate("scanner.preview")}
      >
        <button
          type="button"
          data-action="switch-camera"
          className={resolvedTheme.iconButton}
          disabled={!canSwitchCamera}
          aria-label={translate("scanner.actions.switchCamera")}
          onClick={handleSwitchCamera}
        >
          <DecafIcon name="ti-camera-rotate" />
        </button>
        <button
          type="button"
          data-action="torch"
          className={resolvedTheme.iconButton}
          disabled={!canToggleTorch}
          aria-pressed={torch}
          aria-label={translate(
            torch ? "scanner.actions.torchOff" : "scanner.actions.torchOn"
          )}
          onClick={handleToggleTorch}
        >
          <DecafIcon name={torch ? "ti-bolt-off" : "ti-bolt"} />
        </button>
        {allowManualInput ? (
          <button
            ref={manualOpenerRef}
            type="button"
            data-action="manual"
            className={resolvedTheme.textButton}
            onClick={openManual}
          >
            <DecafIcon name="ti-keyboard" />
            <span>{translate("scanner.manual.open")}</span>
          </button>
        ) : null}
        {showClose ? (
          <button
            type="button"
            data-action="close"
            className={resolvedTheme.iconButton}
            aria-label={translate("scanner.actions.close")}
            onClick={handleClose}
          >
            <DecafIcon name="ti-x" />
          </button>
        ) : null}
      </div>

      <div className={resolvedTheme.frame}>
        {!errorReason ? (
          <>
            <video
              ref={videoRef}
              className={`${resolvedTheme.preview} object-cover`}
              muted
              autoPlay
              playsInline
              aria-label={translate("scanner.preview")}
            />
            {showCropMask ? (
              <div className={resolvedTheme.mask} aria-hidden="true">
                <div className={resolvedTheme.maskArea} />
              </div>
            ) : null}
            {permission !== true ? (
              <div
                className={resolvedTheme.status}
                role="status"
                aria-busy="true"
                aria-label={translate("scanner.loading")}
              >
                <IonSpinner
                  className={resolvedTheme.spinner}
                  name="crescent"
                  aria-hidden="true"
                />
                <span className={resolvedTheme.srOnly}>
                  {translate("scanner.loading")}
                </span>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {clientReady ? (
        <>
          <IonModal
            ref={errorModalRef as never}
            id={`${resolvedUid}-error-modal`}
            isOpen={errorModalOpen}
            backdropDismiss={true}
            onDidPresent={() => handleModalPresented()}
            onDidDismiss={() => handleErrorModalDismiss()}
          >
        <section
          className={resolvedTheme.dialog}
          data-modal="error"
          aria-labelledby={`${resolvedUid}-error-title`}
        >
          <h2
            id={`${resolvedUid}-error-title`}
            className={resolvedTheme.dialogTitle}
          >
            {translate("scanner.errors.title")}
          </h2>
          {errorReason ? (
            <p className={resolvedTheme.dialogText} data-error-message>
              {translate(`scanner.errors.${errorReason}`)}
            </p>
          ) : null}
          <div className={resolvedTheme.dialogActions}>
            <button
              ref={(element) => {
                errorFocusTargetRef.current = element;
                if (element && errorModalOpenRef.current) element.focus();
              }}
              type="button"
              data-action="error-close"
              className={resolvedTheme.secondaryButton}
              onClick={closeErrorModal}
            >
              {translate("scanner.errors.close")}
            </button>
            {errorReason !== "no-camera" ? (
              <button
                type="button"
                data-action="retry"
                className={resolvedTheme.primaryButton}
                onClick={handleRetry}
              >
                {translate("scanner.errors.retry")}
              </button>
            ) : null}
          </div>
        </section>
      </IonModal>

          <IonModal
            ref={manualModalRef as never}
            id={`${resolvedUid}-manual-modal`}
            isOpen={manualOpen}
            backdropDismiss={true}
            onDidPresent={() => handleModalPresented()}
            onDidDismiss={() => handleManualDismiss()}
          >
            <form
              className={resolvedTheme.dialog}
              data-modal="manual"
              aria-labelledby={`${resolvedUid}-manual-title`}
              onSubmit={handleManualConfirm}
            >
              <h2
                id={`${resolvedUid}-manual-title`}
                className={resolvedTheme.dialogTitle}
              >
                {translate("scanner.manual.title")}
              </h2>
              <label
                htmlFor={`${resolvedUid}-manual-input`}
                className={resolvedTheme.inputLabel}
              >
                {translate("scanner.manual.label")}
              </label>
              <input
                ref={(element) => {
                  manualInputRef.current = element;
                  if (element && manualOpenRef.current) element.focus();
                }}
                type="text"
                autoComplete="off"
                id={`${resolvedUid}-manual-input`}
                className={resolvedTheme.input}
                value={manualValue}
                maxLength={manualMaxLength}
                placeholder={translate("scanner.manual.placeholder")}
                onChange={handleManualInput}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleManualConfirm(event);
                }}
              />
              <div className={resolvedTheme.dialogActions}>
                <button
                  type="button"
                  data-action="manual-cancel"
                  className={resolvedTheme.secondaryButton}
                  onClick={closeManual}
                >
                  {translate("scanner.manual.cancel")}
                </button>
                <button
                  type="submit"
                  data-action="manual-confirm"
                  className={resolvedTheme.primaryButton}
                  disabled={!canConfirmManual}
                >
                  {translate("scanner.manual.confirm")}
                </button>
              </div>
            </form>
          </IonModal>
        </>
      ) : null}
    </div>
  );
}
