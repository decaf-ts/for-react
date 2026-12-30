/**
 * @module tests/unit/camera-helpers.spec
 * @description Helper contract for the R30 camera: the four framework-neutral helpers exported by
 * `src/camera/camera.helpers.ts` (error mapping, mirroring, device wrapping and capture sizing).
 */
import {
  captureSize,
  mapCameraError,
  nextDeviceIndex,
  resolveMirrored,
} from "../../src/camera/camera.helpers";
import * as helpers from "../../src/camera/camera.helpers";
import type { CameraErrorReason } from "../../src/camera/components/camera/theme";

describe("camera helpers", () => {
  it("exports only the four reference helpers", () => {
    expect(Object.keys(helpers).sort()).toEqual([
      "captureSize",
      "mapCameraError",
      "nextDeviceIndex",
      "resolveMirrored",
    ]);
    expect(Object.keys(helpers)).toHaveLength(4);
  });

  it("maps getUserMedia rejection names to camera error reasons", () => {
    const cases: Array<[string, CameraErrorReason]> = [
      ["NotAllowedError", "permission-denied"],
      ["SecurityError", "permission-denied"],
      ["NotFoundError", "no-camera"],
      ["OverconstrainedError", "no-camera"],
      ["NotReadableError", "in-use"],
      ["AbortError", "unknown"],
      ["NotSupportedError", "unknown"],
    ];
    for (const [name, reason] of cases) {
      expect({ name, value: mapCameraError(new DOMException("refused", name)) }).toEqual(
        { name, value: reason }
      );
      expect({ name, value: mapCameraError({ name }) }).toEqual({ name, value: reason });
    }
  });

  it("falls back to unknown for non-error rejection values", () => {
    for (const value of [
      null,
      undefined,
      "",
      "NotAllowedError",
      42,
      true,
      {},
      new Error("boom"),
    ]) {
      expect(mapCameraError(value)).toBe("unknown");
    }
  });

  it("resolves mirroring from explicit mirrored and facing", () => {
    expect(resolveMirrored(undefined, "user")).toBe(true);
    expect(resolveMirrored(undefined, "environment")).toBe(false);
    expect(resolveMirrored(true, "environment")).toBe(true);
    expect(resolveMirrored(false, "user")).toBe(false);
    expect(resolveMirrored(true, "user")).toBe(true);
    expect(resolveMirrored(false, "environment")).toBe(false);
  });

  it("wraps the next device index and returns null for one or no devices", () => {
    expect(nextDeviceIndex(0, 3)).toBe(1);
    expect(nextDeviceIndex(1, 3)).toBe(2);
    expect(nextDeviceIndex(2, 3)).toBe(0);
    expect(nextDeviceIndex(-1, 3)).toBe(0);
    expect(nextDeviceIndex(-1, 2)).toBe(0);
    expect(nextDeviceIndex(0, 1)).toBeNull();
    expect(nextDeviceIndex(0, 0)).toBeNull();
    expect(nextDeviceIndex(-1, 1)).toBeNull();
  });

  it("captures at the requested width preserving the video aspect ratio", () => {
    expect(captureSize(1280, 720, 480)).toEqual({ width: 480, height: 270 });
    expect(captureSize(1920, 1080, 240)).toEqual({ width: 240, height: 135 });
    expect(captureSize(1000, 333, 500)).toEqual({ width: 500, height: 167 });
    expect(captureSize(0, 720, 480)).toEqual({ width: 480, height: 0 });
  });
});
