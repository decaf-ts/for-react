/**
 * @module tests/unit/scanner/zxing-engine.stub
 * @description Test double of the lazy scanner engine for the scanner component spec. Not exported by the entry.
 * @summary Mirrors the reference `zxing-scanner` stub inputs/outputs plus `stopCalls` and static `instances`: the spec
 * replaces `zxing-engine.ts` with this module through `jest.mock`, drives the engine callbacks by hand and reads the
 * recorded options and `stopCalls`.
 */
import type {
  IScannerControls,
  IScannerEngine,
  IScannerEngineOptions,
} from "../../../src/scanner/zxing-engine";

/**
 * @description Stand-in for the lazy scanner engine: records options and stop calls, no camera and no decoder.
 * @class ScannerEngineStub
 * @memberOf module:for-react.scanner.testing
 */
export class ScannerEngineStub implements IScannerEngine {
  /** Every instance created, in creation order. */
  static instances: ScannerEngineStub[] = [];
  /** Options passed to the last `start` call. */
  options: IScannerEngineOptions | undefined;
  /** Number of `stop` calls on the controls returned by `start`. */
  stopCalls = 0;

  constructor() {
    ScannerEngineStub.instances.push(this);
  }

  /**
   * @description Records the options and returns controls that count stop calls.
   * @param {IScannerEngineOptions} options - Video element, converted formats, device, torch state and callbacks.
   * @return {Promise<IScannerControls>} Controls whose stop increments {@link stopCalls}.
   * @memberOf module:for-react.scanner.testing
   */
  async start(options: IScannerEngineOptions): Promise<IScannerControls> {
    this.options = options;
    return {
      stop: (): void => {
        this.stopCalls += 1;
      },
    };
  }
}

/**
 * @description Creates a new recorded engine stub.
 * @return {IScannerEngine} A fresh {@link ScannerEngineStub}.
 * @function createScannerEngine
 */
export function createScannerEngine(): IScannerEngine {
  return new ScannerEngineStub();
}

/**
 * @description Starts a fresh recorded engine stub.
 * @param {IScannerEngineOptions} options - Video element, converted formats, device, torch state and callbacks.
 * @return {Promise<IScannerControls>} Controls whose stop increments {@link ScannerEngineStub.stopCalls}.
 * @function startScannerEngine
 */
export function startScannerEngine(
  options: IScannerEngineOptions
): Promise<IScannerControls> {
  return createScannerEngine().start(options);
}
