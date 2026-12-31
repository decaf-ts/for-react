/**
 * @module tests/unit/components/progress.spec
 * @description Proves the `DecafProgress` contract: progressbar semantics, value clamping,
 * labelling, percent placement, sizes, gradient slot, palette parsing and precedence, hex
 * versus class application, indeterminate behaviour, every theme slot, dark palette class
 * and theme overrides.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafProgress,
  type DecafProgressProps,
} from "../../../src/lib/components/progress/DecafProgress";
import {
  progressSizes,
  progressTheme,
  type IProgressPaletteEntry,
  type ProgressLabelPosition,
  type ProgressSize,
} from "../../../src/lib/components/progress/theme";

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

function renderProgress(props: DecafProgressProps = {}, media?: RgxMediaService) {
  const result = render(
    <RgxServicesProvider mediaService={media}>
      <DecafProgress {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafProgressProps = {}) =>
    result.rerender(
      <RgxServicesProvider mediaService={media}>
        <DecafProgress {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender };
}

describe("DecafProgress", () => {
  const progressbar = (container: HTMLElement): HTMLElement =>
    container.querySelector('[role="progressbar"]') as HTMLElement;
  const fill = (container: HTMLElement): HTMLElement =>
    container.querySelector('[aria-hidden="true"]') as HTMLElement;
  const classTokens = (value: string): string[] =>
    value.split(/\s+/).filter(Boolean);
  const expectSlotRendered = (container: HTMLElement, classes: string): void => {
    const tokens = classTokens(classes);
    const elements = Array.from(container.querySelectorAll("*")) as HTMLElement[];
    const element = elements.find((candidate) =>
      tokens.every((token) => candidate.classList.contains(token))
    );
    expect([`slot not rendered: "${classes}"`, !!element]).toEqual([
      `slot not rendered: "${classes}"`,
      true,
    ]);
  };
  const percentLabelText = (container: HTMLElement): string | undefined => {
    const labels = Array.from(container.querySelectorAll("span")) as HTMLElement[];
    return (
      labels
        .find((span) => span.textContent?.includes("%"))
        ?.textContent?.trim() ?? undefined
    );
  };

  it("exposes the progressbar role with min max now and rounded valuetext when determinate", () => {
    const { container, rerender } = renderProgress({ value: 5, max: 10 });
    const bar = progressbar(container);
    expect(bar.getAttribute("role")).toBe("progressbar");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("10");
    expect(bar.getAttribute("aria-valuenow")).toBe("5");
    expect(bar.getAttribute("aria-valuetext")).toBe("50%");

    rerender({ value: 49.4, max: 100 });
    expect(progressbar(container).getAttribute("aria-valuetext")).toBe("49%");
  });

  it("omits aria-valuenow and aria-valuetext when indeterminate", () => {
    const { container } = renderProgress({ indeterminate: true });
    const bar = progressbar(container);
    expect(bar.hasAttribute("aria-valuenow")).toBe(false);
    expect(bar.hasAttribute("aria-valuetext")).toBe(false);
  });

  it("names the progressbar from ariaLabel or ariaLabelledBy and falls back to the visible label", () => {
    const { container, rerender } = renderProgress({
      ariaLabel: "Upload progress",
      label: "Visible label",
    });
    const bar = () => progressbar(container);
    expect(bar().getAttribute("aria-label")).toBe("Upload progress");

    rerender({ ariaLabelledBy: "progress-heading", label: "Visible label" });
    expect(bar().getAttribute("aria-labelledby")).toBe("progress-heading");
    expect(bar().hasAttribute("aria-label")).toBe(false);

    rerender({ label: "Visible label" });
    expect(bar().getAttribute("aria-label")).toBe("Visible label");
    expect(bar().hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders every theme slot and union key from the progress theme", () => {
    const { container, rerender } = renderProgress({ label: "Upload progress" });
    expect(container.querySelector("span")?.textContent).toBe("Upload progress");
    expectSlotRendered(container, progressTheme.base);
    expectSlotRendered(container, progressTheme.label);
    expectSlotRendered(container, progressTheme.row);
    expectSlotRendered(container, progressTheme.track);
    expectSlotRendered(container, progressTheme.fill);
    expectSlotRendered(container, progressTheme.fillColor);

    rerender({ label: "Upload progress", gradient: true });
    expectSlotRendered(container, progressTheme.gradient);

    rerender({ label: "Upload progress", gradient: false, labelPosition: "outside" });
    expectSlotRendered(container, progressTheme.percentLabel);

    rerender({ label: "Upload progress", labelPosition: "inside" });
    expectSlotRendered(container, progressTheme.innerLabel);

    rerender({ label: "Upload progress", labelPosition: "above", indeterminate: true });
    expectSlotRendered(container, progressTheme.indeterminate);

    for (const size of Object.keys(progressSizes) as ProgressSize[]) {
      rerender({ size });
      expect(progressbar(container).classList.contains(progressSizes[size])).toBe(true);
    }
  });

  it("clamps values into the range and resolves invalid value and max", () => {
    const { container, rerender } = renderProgress({ max: 10, value: 15 });
    expect(progressbar(container).getAttribute("aria-valuenow")).toBe("10");
    expect(fill(container).style.width).toBe("100%");

    rerender({ max: 10, value: -2 });
    expect(progressbar(container).getAttribute("aria-valuenow")).toBe("0");

    rerender({ max: 10, value: "invalid" as unknown as number });
    expect(progressbar(container).getAttribute("aria-valuenow")).toBe("0");

    rerender({ max: 0, value: 5 });
    expect(progressbar(container).getAttribute("aria-valuemax")).toBe("100");
    expect(progressbar(container).getAttribute("aria-valuenow")).toBe("5");

    rerender({ max: Number.NaN, value: 5 });
    expect(progressbar(container).getAttribute("aria-valuemax")).toBe("100");

    rerender({ max: 10, value: Number.POSITIVE_INFINITY });
    expect(progressbar(container).getAttribute("aria-valuenow")).toBe("0");
  });

  it("renders the percent at the end and inside the fill by labelPosition and never when indeterminate", () => {
    const { container, rerender } = renderProgress({
      labelPosition: "outside",
      value: 40,
      max: 100,
    });
    expect(percentLabelText(container)).toBe("40%");
    expectSlotRendered(container, progressTheme.percentLabel);
    expect(progressbar(container).querySelector("span")).toBeNull();

    rerender({ value: 7, max: 10, labelPosition: "outside" });
    expect(percentLabelText(container)).toBe("70%");

    rerender({ labelPosition: "inside", gradient: true, value: 40, max: 100 });
    const inner = fill(container).querySelector("span") as HTMLElement;
    expect(inner).toBeTruthy();
    expect(inner.textContent?.trim()).toBe("40%");
    expect(inner.classList.contains("text-white")).toBe(true);
    expect(fill(container).classList.contains("bg-linear-to-r")).toBe(true);

    rerender({ labelPosition: "outside", indeterminate: true, value: 40 });
    expect(percentLabelText(container)).toBeUndefined();

    rerender({ labelPosition: "inside", indeterminate: true });
    expect(percentLabelText(container)).toBeUndefined();
  });

  it("keeps the visible label above the bar for every position", () => {
    const { container, rerender } = renderProgress();
    for (const position of ["above", "outside", "inside"] as ProgressLabelPosition[]) {
      rerender({ labelPosition: position, label: "Upload progress", value: 40 });
      expect(container.querySelector("span")?.textContent).toBe("Upload progress");
    }
  });

  it("maps every size to its track height and falls back to default for an unknown size", () => {
    const { container, rerender } = renderProgress();
    for (const size of Object.keys(progressSizes) as ProgressSize[]) {
      rerender({ size });
      expect([
        `size ${size} missing ${progressSizes[size]}`,
        progressbar(container).classList.contains(progressSizes[size]),
      ]).toEqual([`size ${size} missing ${progressSizes[size]}`, true]);
    }
    expect(progressSizes.default).toBe("h-2");
    rerender({ size: "huge" as unknown as ProgressSize });
    expect(progressbar(container).classList.contains("h-2")).toBe(true);
  });

  it("renders the gradient slot only when enabled", () => {
    const { container, rerender } = renderProgress();
    expectSlotRendered(container, `${progressTheme.fill} ${progressTheme.fillColor}`);
    expect(fill(container).classList.contains("bg-linear-to-r")).toBe(false);

    rerender({ gradient: true });
    expect(fill(container).classList.contains("bg-linear-to-r")).toBe(true);
    expect(fill(container).classList.contains("from-primary-500")).toBe(true);
    expect(fill(container).classList.contains("to-primary-700")).toBe(true);
    expect(fill(container).classList.contains("bg-primary-500")).toBe(false);
  });

  it("matches every palette operator at its boundary against the rounded percent", () => {
    const { container, rerender } = renderProgress({ value: 49, max: 100 });
    const cases: Array<[string, boolean]> = [
      ["< 50", true],
      ["> 48", true],
      ["<= 49", true],
      [">= 49", true],
      ["> 49.5", false],
    ];
    for (const [rule, matches] of cases) {
      rerender({ value: 49, max: 100, palette: [{ rule, color: "bg-error-500" }] });
      expect([`rule ${rule}`, fill(container).classList.contains("bg-error-500")]).toEqual([
        `rule ${rule}`,
        matches,
      ]);
    }

    rerender({ value: 49.6, max: 100, palette: [{ rule: "< 50", color: "bg-error-500" }] });
    expect(fill(container).classList.contains("bg-error-500")).toBe(false);
    rerender({ value: 49.4, max: 100, palette: [{ rule: "< 50", color: "bg-error-500" }] });
    expect(fill(container).classList.contains("bg-error-500")).toBe(true);
  });

  it("lets the first matching palette entry win and skips unparsable rules and empty colors", () => {
    const { container, rerender } = renderProgress({ value: 40, max: 100 });
    const ordered: IProgressPaletteEntry[] = [
      { rule: "< 80", color: "bg-error-500" },
      { rule: "<= 100", color: "bg-success-500" },
    ];
    rerender({ value: 40, max: 100, palette: ordered });
    expect(fill(container).classList.contains("bg-error-500")).toBe(true);
    expect(fill(container).classList.contains("bg-success-500")).toBe(false);

    rerender({
      value: 40,
      max: 100,
      palette: [
        { rule: "below 50", color: "bg-error-500" },
        { rule: "", color: "bg-error-500" },
        { rule: ">= 10", color: "bg-success-500" },
      ],
    });
    expect(fill(container).classList.contains("bg-success-500")).toBe(true);

    rerender({
      value: 40,
      max: 100,
      palette: [{ rule: ">= 10", color: "   " }],
    });
    expect(fill(container).classList.contains("bg-primary-500")).toBe(true);

    rerender({ value: 40, max: 100, palette: [] });
    expect(fill(container).classList.contains("bg-primary-500")).toBe(true);

    rerender({
      value: 40,
      max: 100,
      palette: [{ rule: "> 90", color: "bg-error-500" }],
    });
    expect(fill(container).classList.contains("bg-primary-500")).toBe(true);
  });

  it("applies hex colours inline and class colours as tokens with one colour source", () => {
    const { container, rerender } = renderProgress({
      gradient: true,
      value: 40,
      max: 100,
      palette: [{ rule: ">= 10", color: "#dc2626" }],
    });
    expect(fill(container).style.backgroundColor).toBe("rgb(220, 38, 38)");
    expect(fill(container).classList.contains("bg-primary-500")).toBe(false);
    expect(fill(container).classList.contains("bg-linear-to-r")).toBe(false);
    expect(fill(container).classList.contains("bg-error-500")).toBe(false);

    rerender({
      gradient: true,
      value: 40,
      max: 100,
      palette: [{ rule: ">= 10", color: "#f00" }],
    });
    expect(fill(container).style.backgroundColor).toBe("rgb(255, 0, 0)");

    rerender({
      gradient: true,
      value: 40,
      max: 100,
      palette: [{ rule: ">= 10", color: "bg-error-500" }],
    });
    expect(fill(container).classList.contains("bg-error-500")).toBe(true);
    expect(fill(container).classList.contains("bg-primary-500")).toBe(false);
    expect(fill(container).classList.contains("bg-linear-to-r")).toBe(false);
    expect(fill(container).style.backgroundColor).toBe("");
  });

  it("leaves indeterminate progress on its own slot", () => {
    const { container } = renderProgress({
      indeterminate: true,
      value: 10,
      palette: [{ rule: ">= 5", color: "bg-error-500" }],
    });
    expect(fill(container).classList.contains("animate-pulse")).toBe(true);
    expect(fill(container).classList.contains("bg-error-500")).toBe(false);
    expectSlotRendered(container, progressTheme.indeterminate);
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderProgress({}, media);
      const root = () => container.firstElementChild as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("accepts the contract-only refreshing prop without changing the output", () => {
    const plain = renderProgress({ label: "Upload progress" });
    const plainHtml = plain.container.innerHTML;
    plain.unmount();
    const refreshing = renderProgress({ label: "Upload progress", refreshing: true });
    expect(refreshing.container.innerHTML).toBe(plainHtml);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafProgress label="Upload progress" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafProgressProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafProgress label="Upload progress" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered({
      theme: progressTheme,
      rerender,
      container: result.container,
    });
  });
});
