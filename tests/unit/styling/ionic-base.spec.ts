/**
 * @module tests/unit/styling/ionic-base.spec
 * @description Proves the R05 Ionic boot helper: `setupDecafIonic` forwards the
 * config to Ionic's `setupIonicReact`, tolerates repeated calls, does not run at
 * import time, is exported from the package root and keeps the theme helper
 * internal.
 */
import { setupIonicReact } from "@ionic/react";
import type { IonicConfig } from "../../../src/lib/shared/ionic";

jest.mock("@ionic/react", () => {
  const actual = jest.requireActual("@ionic/react");
  return {
    ...actual,
    setupIonicReact: jest.fn(),
  };
});

describe("ionic base", () => {
  it("does not call setupIonicReact on import", async () => {
    const mockedSetup = setupIonicReact as jest.Mock;
    mockedSetup.mockClear();
    await import("../../../src/lib/shared/ionic");
    expect(mockedSetup).not.toHaveBeenCalled();
  });

  it("calls setupIonicReact with the supplied config and tolerates repeated calls", async () => {
    const mockedSetup = setupIonicReact as jest.Mock;
    mockedSetup.mockClear();
    const { setupDecafIonic } = await import("../../../src/lib/shared/ionic");
    const config: IonicConfig = { mode: "md", animated: false };

    expect(() => setupDecafIonic(config)).not.toThrow();
    expect(mockedSetup).toHaveBeenLastCalledWith(config);
    expect(() => setupDecafIonic()).not.toThrow();
    expect(() => setupDecafIonic(config)).not.toThrow();
    expect(mockedSetup).toHaveBeenCalledTimes(3);
  });

  it("exports setupDecafIonic from the root and keeps theme-testing internal", async () => {
    jest.resetModules();
    const root = (await import("../../../src/index")) as Record<
      string,
      unknown
    >;
    expect(typeof root.setupDecafIonic).toBe("function");
    expect(root.expectThemeOverrideRendered).toBeUndefined();
  });
});
