import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { VirtualDataset } from "../../src/charts/virtual-dataset";
import {
  BarChart,
  BaseChart,
  LineChart,
  PieChart,
  ScatterChart,
} from "../../src/charts/components/BaseChart";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { getRgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { defaultMediaService } from "../../src/lib/services/RgxMediaService";
import enCatalog from "../../src/lib/i18n/data/en.json";

jest.mock("echarts", () => {
  const chart = {
    setOption: jest.fn(),
    resize: jest.fn(),
    dispose: jest.fn(),
    convertToPixel: jest.fn(
      (_finder: unknown, point: [number, number]) => point
    ),
    convertFromPixel: jest.fn(
      (_finder: unknown, pixel: [number, number]) => pixel
    ),
  };
  return { init: jest.fn(() => chart), __chart: chart };
});

import * as echarts from "echarts";

interface MockChart {
  setOption: jest.Mock;
  resize: jest.Mock;
  dispose: jest.Mock;
  convertToPixel: jest.Mock;
  convertFromPixel: jest.Mock;
}

interface ChartOption {
  xAxis?: {
    data?: unknown[];
    type?: string;
    axisLabel?: { color?: string };
    axisLine?: { lineStyle?: { color?: string } };
    splitLine?: { lineStyle?: { color?: string } };
  };
  yAxis?: { data?: unknown[]; type?: string };
  title?: { text?: string; textStyle?: { color?: string } };
  textStyle?: { color?: string };
  backgroundColor?: string;
  color?: string[];
  animation?: boolean;
  aria?: { decal?: { show?: boolean } };
  series?: {
    type: string;
    name?: string;
    data: unknown[];
    symbol?: string;
    lineStyle?: { type?: unknown };
    itemStyle?: { decal?: { symbol?: string; color?: string } };
  }[];
}

const chart = (echarts as unknown as { __chart: MockChart }).__chart;

function lastOption(): ChartOption {
  const calls = chart.setOption.mock.calls;
  return calls[calls.length - 1][0] as ChartOption;
}

async function waitForSeriesData(data: unknown[]): Promise<void> {
  await waitFor(() => {
    expect(lastOption()?.series?.[0]?.data).toEqual(data);
  });
}

const FAMILIES = [
  {
    name: "BaseChart",
    Component: BaseChart,
    config: { xField: "x", yField: "y" },
    data: [
      { x: "jan", y: 10 },
      { x: "feb", y: 20 },
    ],
    seriesType: "line",
    expected: [10, 20],
  },
  {
    name: "LineChart",
    Component: LineChart,
    config: { xField: "x", yField: "y" },
    data: [
      { x: "jan", y: 10 },
      { x: "feb", y: 20 },
    ],
    seriesType: "line",
    expected: [10, 20],
  },
  {
    name: "BarChart",
    Component: BarChart,
    config: { xField: "x", yField: "y" },
    data: [
      { x: "jan", y: 4 },
      { x: "feb", y: 6 },
    ],
    seriesType: "bar",
    expected: [4, 6],
  },
  {
    name: "PieChart",
    Component: PieChart,
    config: { nameField: "name", valueField: "value" },
    data: [
      { name: "a", value: 1 },
      { name: "b", value: 2 },
    ],
    seriesType: "pie",
    expected: [
      { name: "a", value: 1 },
      { name: "b", value: 2 },
    ],
  },
  {
    name: "ScatterChart",
    Component: ScatterChart,
    config: { xField: "x", yField: "y" },
    data: [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ],
    seriesType: "scatter",
    expected: [
      [1, 2],
      [3, 4],
    ],
  },
];

describe("chart wrappers", () => {
  beforeAll(async () => {
    registerDefaultComponents();
    await getRgxRenderingEngine().initialize();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(FAMILIES)("renders the $name family option graph", async (family) => {
    const { unmount } = render(
      <family.Component
        operation={OperationKeys.READ}
        config={family.config as never}
        data={family.data}
      />
    );

    await waitForSeriesData(family.expected);
    expect(lastOption().series?.[0]?.type).toBe(family.seriesType);

    unmount();
  });

  it("prefers the data prop over a dataset binding", async () => {
    const execute = jest.fn(async () => [{ x: "dataset", y: 99 }]);
    const dataset = { execute };

    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        data={[{ x: "data", y: 1 }]}
        dataset={dataset}
      />
    );

    await waitForSeriesData([1]);
    expect(execute).not.toHaveBeenCalled();
  });

  it("sub-queries a VirtualDataset source with datasetQuery", async () => {
    const load = jest.fn(() => [
      { x: "jan", y: 10 },
      { x: "feb", y: 20 },
    ]);
    const dataset = new VirtualDataset({
      model: "Sale",
      query: { limit: 100, offset: 2 },
      load: load as never,
    });
    const datasetQuery = { limit: 5, offset: 3 };

    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        dataset={dataset}
        datasetQuery={datasetQuery}
      />
    );

    await waitForSeriesData([10, 20]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0][0]).toMatchObject({
      action: "find",
      limit: 5,
      offset: 5,
    });
  });

  it("executes an already narrowed view without applying datasetQuery", async () => {
    const load = jest.fn(() => [{ x: "jan", y: 3 }]);
    const dataset = new VirtualDataset({
      model: "Sale",
      query: { limit: 100 },
      load: load as never,
    });
    const view = dataset.subQuery({ limit: 2 });

    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        dataset={view}
        datasetQuery={{ limit: 9, offset: 4 }}
      />
    );

    await waitForSeriesData([3]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0][0]).toMatchObject({ action: "find", limit: 2 });
    expect(load.mock.calls[0][0]).not.toMatchObject({ limit: 9, offset: 4 });
  });

  it("reports dataset rejections through onChartError", async () => {
    const error = new Error("dataset failed");
    const view = { execute: jest.fn(() => Promise.reject(error)) };
    const onChartError = jest.fn();

    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        dataset={view}
        onChartError={onChartError}
      />
    );

    await waitFor(() => expect(onChartError).toHaveBeenCalledWith(error));
  });

  it("renders the config form for CREATE and reports the merged submit", async () => {
    const onConfigChanged = jest.fn();
    const onSubmitEvent = jest.fn();

    render(
      <LineChart
        operation={OperationKeys.CREATE}
        config={{ title: "Sales" }}
        onConfigChanged={onConfigChanged}
        onSubmitEvent={onSubmitEvent}
      />
    );

    const submit = await screen.findByRole("button", {
      name: /create|submit/i,
    });
    fireEvent.click(submit);

    await waitFor(() => expect(onConfigChanged).toHaveBeenCalledTimes(1));
    expect(onConfigChanged.mock.calls[0][0]).toMatchObject({
      title: "Sales",
      xField: "x",
      yField: "y",
      legend: true,
    });
    expect(onSubmitEvent).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Sales", xField: "x", yField: "y" }),
      "ngx-decaf-line-chart"
    );
  });

  it("coerces the scatter symbol size to a number on submit", async () => {
    const onConfigChanged = jest.fn();

    render(
      <ScatterChart
        operation={OperationKeys.CREATE}
        config={{ xField: "x", yField: "y" }}
        onConfigChanged={onConfigChanged}
      />
    );

    const symbolSize = await screen.findByLabelText(/Symbol size/i);
    fireEvent.change(symbolSize, { target: { value: "24" } });
    fireEvent.click(screen.getByRole("button", { name: /create|submit/i }));

    await waitFor(() => expect(onConfigChanged).toHaveBeenCalledTimes(1));
    expect(onConfigChanged.mock.calls[0][0]).toMatchObject({ symbolSize: 24 });
  });

  it("disposes the ECharts instance on unmount", async () => {
    const { unmount } = render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        data={[{ x: "a", y: 1 }]}
      />
    );

    await waitForSeriesData([1]);
    unmount();

    expect(chart.dispose).toHaveBeenCalled();
  });
});

function matchMediaSpy(matches: (query: string) => boolean): void {
  jest.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: matches(query),
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      }) as unknown as MediaQueryList
  );
}

function stubComputedTokens(tokens: Record<string, string>): void {
  const original = window.getComputedStyle.bind(window);
  jest
    .spyOn(window, "getComputedStyle")
    .mockImplementation((element, pseudo) => {
      const actual = original(element, pseudo);
      return Object.assign(Object.create(actual) as CSSStyleDeclaration, {
        getPropertyValue: (name: string) =>
          tokens[name] ?? actual.getPropertyValue(name),
      });
    });
}

function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: string): number => {
    const channels =
      color.match(/[\da-f]{2}/gi)?.map((part) => parseInt(part, 16) / 255) ??
      [];
    const linear = channels.map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return (
      0.2126 * (linear[0] ?? 0) +
      0.7152 * (linear[1] ?? 0) +
      0.0722 * (linear[2] ?? 0)
    );
  };
  const values = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a
  );
  return ((values[0] ?? 0) + 0.05) / ((values[1] ?? 0) + 0.05);
}

describe("chart accessible contract and palette", () => {
  const originalCache = I18nLoader.cache;
  const CATALOG = JSON.parse(JSON.stringify(enCatalog)) as Record<
    string,
    unknown
  >;

  beforeAll(async () => {
    registerDefaultComponents();
    await getRgxRenderingEngine().initialize();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    I18nLoader.cache = { ...originalCache, en: CATALOG };
    await defaultMediaService.setColorScheme("light");
  });

  afterEach(() => {
    jest.restoreAllMocks();
    I18nLoader.cache = originalCache;
    document
      .querySelectorAll("[data-chart-test-style]")
      .forEach((style) => style.remove());
    void defaultMediaService.setColorScheme("light");
  });

  it("renders the visually hidden table, aria-details link and live status region", async () => {
    const { container } = render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ title: "Sales", xField: "month", yField: "revenue" }}
        data={[
          { month: "jan", revenue: 10 },
          { month: "feb", revenue: 20 },
        ]}
      />
    );
    await waitFor(() =>
      expect(container.querySelector("table")).not.toBeNull()
    );

    const canvas = container.querySelector('[role="img"]') as HTMLElement;
    expect(canvas.getAttribute("aria-label")).toBe("Sales");
    const details = canvas.getAttribute("aria-details");
    expect(details).toBeTruthy();
    const table = container.querySelector("table") as HTMLTableElement;
    expect(table.id).toBe(details);
    expect(table.querySelector("caption")?.textContent?.trim()).toBe("Sales");
    expect(
      Array.from(table.querySelectorAll("th")).map(
        (header) => header.textContent
      )
    ).toEqual(["month", "revenue"]);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(table.textContent).toContain("jan");
    expect(table.textContent).toContain("20");
    expect(table.querySelector("[tabindex]")).toBeNull();
    expect(
      container.querySelector("[data-chart-status]")?.textContent?.trim()
    ).toBe("");
  });

  it("updates the table when data or configuration change", async () => {
    const { container, rerender } = render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ title: "Sales", xField: "month", yField: "revenue" }}
        data={[{ month: "jan", revenue: 10 }]}
      />
    );
    await waitFor(() =>
      expect(container.querySelector("table")).not.toBeNull()
    );

    rerender(
      <LineChart
        operation={OperationKeys.READ}
        config={{ title: "Amounts", xField: "label", yField: "amount" }}
        data={[{ label: "alpha", amount: 7 }]}
      />
    );
    await waitFor(() =>
      expect(container.querySelector("table caption")?.textContent).toContain(
        "Amounts"
      )
    );
    expect(
      Array.from(container.querySelectorAll("table th")).map(
        (header) => header.textContent
      )
    ).toEqual(["label", "amount"]);
    expect(container.querySelector("table tbody")?.textContent).toContain(
      "alpha"
    );
  });

  it("shows the translated empty state and status text when there is no row", async () => {
    const { container } = render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        data={[]}
      />
    );
    await waitFor(() =>
      expect(
        container.querySelector("[data-chart-status]")?.textContent?.trim()
      ).toBe("No data to display")
    );
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".dcf-chart__empty")).not.toBeNull();
  });

  it("renders at most two hundred rows and states the total in the caption when truncated", async () => {
    const rows = Array.from({ length: 205 }, (_, index) => ({
      month: `m${index}`,
      revenue: index,
    }));
    const { container } = render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "month", yField: "revenue" }}
        data={rows}
      />
    );
    await waitFor(() =>
      expect(container.querySelector("table")).not.toBeNull()
    );
    const table = container.querySelector("table") as HTMLTableElement;
    expect(table.querySelectorAll("tbody tr")).toHaveLength(200);
    expect(table.querySelector("caption")?.textContent).toContain(
      "Showing 200 of 205 rows."
    );
  });

  it("gives every series a distinct dash, symbol and decal in forced-colors mode", async () => {
    matchMediaSpy((query) => query === "(forced-colors: active)");
    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "month", yField: "revenue", seriesField: "region" }}
        data={[
          { month: "jan", revenue: 10, region: "north" },
          { month: "jan", revenue: 15, region: "south" },
          { month: "jan", revenue: 20, region: "west" },
        ]}
      />
    );
    await waitForSeriesData([10]);
    const option = lastOption();
    const series = option.series ?? [];
    expect(series).toHaveLength(3);
    expect(
      new Set(series.map((item) => JSON.stringify(item.lineStyle?.type))).size
    ).toBe(3);
    expect(new Set(series.map((item) => item.symbol)).size).toBe(3);
    expect(series.every((item) => item.itemStyle?.decal?.symbol)).toBe(true);
    expect(
      series.every((item) => item.itemStyle?.decal?.color === "Canvas")
    ).toBe(true);
    expect(option.aria?.decal?.show).toBe(true);
    const grid = option.xAxis?.splitLine?.lineStyle?.color;
    expect(grid).toBe("GrayText");
    expect(grid).not.toBe(option.textStyle?.color);
    expect(option.color?.includes(grid ?? "")).toBe(false);
  });

  it("keeps dark series at 3:1 against the background with patterned series", async () => {
    stubComputedTokens({
      "--dcf-background-color": "#111827",
      "--dcf-border-color": "#374151",
      "--dcf-text-color": "#ffffff",
      "--dcf-color-primary": "#5b2ecc",
      "--dcf-color-secondary": "#2563eb",
      "--dcf-color-tertiary": "#0891b2",
      "--dcf-color-danger": "#eb445a",
      "--dcf-color-warning": "#ffa420",
    });
    await defaultMediaService.setColorScheme("dark");
    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "month", yField: "revenue", seriesField: "region" }}
        data={[
          { month: "jan", revenue: 10, region: "north" },
          { month: "jan", revenue: 15, region: "south" },
          { month: "feb", revenue: 20, region: "north" },
          { month: "feb", revenue: 25, region: "south" },
        ]}
      />
    );
    await waitFor(() => {
      const current = lastOption();
      expect(current?.series?.length).toBe(2);
      expect(current?.backgroundColor).toBe("#111827");
    });
    const option = lastOption();
    const series = option.series ?? [];
    expect(series).toHaveLength(2);
    expect(option.xAxis?.splitLine?.lineStyle?.color).toBe("#374151");
    expect(option.xAxis?.splitLine?.lineStyle?.color).not.toBe(
      option.textStyle?.color
    );
    expect(option.color?.length).toBe(5);
    expect(option.color?.every((color) => /^#[\da-f]{6}$/i.test(color))).toBe(
      true
    );
    expect(
      option.color?.every((color) => contrastRatio(color, "#111827") >= 3)
    ).toBe(true);
    expect(
      series.every((item) => item.itemStyle?.decal?.color === "#111827")
    ).toBe(true);
    expect(JSON.stringify(series[0].lineStyle?.type)).not.toBe(
      JSON.stringify(series[1].lineStyle?.type)
    );
  });

  it("disables animation when reduced motion is preferred", async () => {
    matchMediaSpy((query) => query === "(prefers-reduced-motion: reduce)");
    render(
      <LineChart
        operation={OperationKeys.READ}
        config={{ xField: "x", yField: "y" }}
        data={[{ x: "a", y: 1 }]}
      />
    );
    await waitForSeriesData([1]);
    expect(lastOption().animation).toBe(false);
  });

  it("renders a consumer theme override on the root container", () => {
    const { container } = render(
      <LineChart
        operation={OperationKeys.READ}
        theme={{ root: "theme-probe-root" }}
        data={[{ x: "a", y: 1 }]}
      />
    );
    expect(container.querySelector(".theme-probe-root")).not.toBeNull();
  });
});
