/**
 * @module tests/unit/utils/overlay-spinner.spec
 * @description Proves the `RgxSpinner` service contract: component-backed loading overlay over
 * `DecafLoading`, serialized shows, option forwarding, progress updates, cleanup, singleton
 * seeding and the server-safe path.
 */
import { act, waitFor } from "@testing-library/react";
import * as common from "../../../src/lib/for-react-common";
import * as overlayHost from "../../../src/lib/utils/overlay-host";
import { RgxSpinner, getRgxSpinner } from "../../../src/lib/utils/RgxSpinner";

function createSpinner(): RgxSpinner {
  return new RgxSpinner({
    animated: false,
    duration: 0,
    showBackdrop: false,
  });
}

async function removeQuietly(spinner: RgxSpinner): Promise<void> {
  await act(async () => {
    await spinner.remove();
  });
}

function overlayText(): string {
  return document.querySelector(".dcf-loading")?.textContent ?? "";
}

describe("RgxSpinner service", () => {
  it("mounts one loading overlay updates it and removes it", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Loading");
    });
    expect(spinner.isVisible()).toBe(true);
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    expect(overlayText()).toContain("Loading");

    await act(async () => {
      await spinner.update("Half", 50);
    });
    expect(overlayText()).toContain("Half (50%)");

    await act(async () => {
      await spinner.remove();
    });
    expect(spinner.isVisible()).toBe(false);
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeNull()
    );
  });

  it("does not stack overlays when show calls overlap", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await Promise.all([spinner.show("First"), spinner.show("Second")]);
    });
    await waitFor(() =>
      expect(document.querySelectorAll(".dcf-loading").length).toBe(1)
    );
    expect(overlayText()).toContain("Second");
    await removeQuietly(spinner);
  });

  it("accepts an options object as the show message overload", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show({ message: "From options", spinner: "dots", duration: 0 });
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    expect(overlayText()).toContain("From options");
    expect(document.querySelectorAll(".dcf-spinner-dot").length).toBe(3);
    await removeQuietly(spinner);
  });

  it("maps cssClass to className and forwards only the enumerated loading keys", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Mapped", {
        cssClass: "mapped-class",
        id: "mapped-id",
        showBackdrop: false,
        spinner: "dots",
        overlayIndex: 2,
        bogus: "not-forwarded",
      });
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    const overlay = document.querySelector(".dcf-loading") as HTMLElement;
    expect(overlay.classList.contains("mapped-class")).toBe(true);
    expect(overlay.id).toBe("mapped-id");
    expect(overlay.querySelector(".dcf-loading-backdrop")).toBeNull();
    expect(document.querySelectorAll(".dcf-spinner-dot").length).toBe(3);
    expect(overlay.outerHTML).not.toContain("not-forwarded");
    await removeQuietly(spinner);
  });

  it("destroys the host after didDismiss and stays inert on the server", async () => {
    const spinner = createSpinner();
    const before = document.body.children.length;
    await act(async () => {
      await spinner.show("Dispose");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    const host = document.querySelector(".dcf-loading")?.parentElement;
    expect(document.body.children.length).toBe(before + 1);
    await act(async () => {
      await spinner.remove();
    });
    await waitFor(() => expect(host?.isConnected).toBe(false));

    const mountSpy = jest
      .spyOn(overlayHost, "mountOverlay")
      .mockReturnValue(undefined);
    try {
      const server = new RgxSpinner({ animated: false, duration: 0 });
      await expect(server.show("Server")).resolves.toBeUndefined();
      expect(server.isVisible()).toBe(false);
      await expect(server.update("Server", 20)).resolves.toBeUndefined();
      await expect(server.remove()).resolves.toBeUndefined();
    } finally {
      mountSpy.mockRestore();
    }
  });

  it("seeds the singleton with the first call options only", async () => {
    const first = getRgxSpinner({ message: "Seeded", spinner: "dots" });
    const second = getRgxSpinner({ message: "Ignored", spinner: "pulse" });
    expect(second).toBe(first);
    const options = await first.getOptions();
    expect(options.message).toBe("Seeded");
    expect(options.spinner).toBe("dots");
  });

  it("logs a mount failure through the logger", async () => {
    const error = jest.fn();
    const loggerSpy = jest
      .spyOn(common, "getLogger")
      .mockReturnValue({ error } as never);
    const appendSpy = jest
      .spyOn(document.body, "appendChild")
      .mockImplementation(() => {
        throw new Error("mount failed");
      });
    try {
      const spinner = new RgxSpinner({ animated: false, duration: 0 });
      await expect(spinner.show("Boom")).resolves.toBeUndefined();
      expect(error).toHaveBeenCalledWith(expect.stringContaining("mount failed"));
      expect(spinner.isVisible()).toBe(false);
    } finally {
      appendSpy.mockRestore();
      loggerSpy.mockRestore();
    }
  });

  it("opens an overlay when update runs before show", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.update("Starting", 10);
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    expect(spinner.isVisible()).toBe(true);
    expect(overlayText()).toContain("Starting");
    await removeQuietly(spinner);
  });

  it("advances numeric progress without regressing and caps it at 99", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Work");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update("Work", 40);
    });
    expect(overlayText()).toContain("Work (40%)");
    await act(async () => {
      await spinner.update("Work", 20);
    });
    expect(overlayText()).toContain("Work (50%)");
    await act(async () => {
      await spinner.update("Work", 150);
    });
    expect(overlayText()).toContain("Work (99%)");
    await act(async () => {
      await spinner.update("Work", 200);
    });
    expect(overlayText()).toContain("Work (99%)");
    await removeQuietly(spinner);
  });

  it("uses the tracked message when true marks a percentage update", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Tracked");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update("30", true);
    });
    expect(overlayText()).toContain("Tracked (30%)");
    await removeQuietly(spinner);
  });

  it("uses a progress label when a numeric progress update has no message", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Work");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update("", 50);
    });
    expect(overlayText()).toContain("Progress (50%)");
    await removeQuietly(spinner);
  });

  it("keeps a sensible label when a percentage-mode update has no message", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show(undefined, { duration: 0 });
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update(undefined, true);
    });
    expect(overlayText()).toContain("Progress");
    await removeQuietly(spinner);
  });

  it("removes the overlay resets progress and avoids numeric regressions", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Work");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update("Work", 80);
    });
    expect(overlayText()).toContain("Work (80%)");
    await act(async () => {
      await spinner.remove();
    });
    await act(async () => {
      await spinner.show("Again");
    });
    await waitFor(() =>
      expect(document.querySelector(".dcf-loading")).toBeTruthy()
    );
    await act(async () => {
      await spinner.update("Again", 30);
    });
    expect(overlayText()).toContain("Again (30%)");
    await removeQuietly(spinner);
  });

  it("reports the tracked message through getMessage", async () => {
    const spinner = createSpinner();
    await act(async () => {
      await spinner.show("Status text");
    });
    expect(await spinner.getMessage()).toBe("Status text");
    const options = await spinner.getOptions({ message: "   " });
    expect(options.message).toBeUndefined();
    await removeQuietly(spinner);
  });
});
