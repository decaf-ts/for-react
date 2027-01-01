/**
 * @module tests/unit/components/apex-chart.spec
 * @description Contract spec of the ApexCharts-backed chart components.
 * @summary Proves the React port of `DcfApexChartComponent`: lazy `apexcharts` loading with the
 * family options, the accessible figure/table/status contract, the empty and load-error states,
 * error event emission, family wrappers, in-place option updates, table truncation, the CREATE
 * form and the theme override. `apexcharts` itself is mocked through `jest.mock`.
 */
import React from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { I18nLoader, RgxComponentRegistry } from "../../../src/lib";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import {
  ApexBarChart,
  ApexChart,
  ApexFunnelChart,
  ApexHeatmapChart,
  ApexLineChart,
  ApexPieChart,
  ApexRadarChart,
  ApexRadialChart,
  ApexScatterChart,
  ApexTreemapChart,
  CHART_TABLE_ROW_LIMIT,
  type IChartTheme,
} from "../../../src/charts";
import { apexChartTheme } from "../../../src/charts/components/theme";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";

interface MockApexInstance {
  el: HTMLElement;
  options: Record<string, any>;
  render: jest.Mock;
  updateOptions: jest.Mock;
  destroy: jest.Mock;
}

const globalMock = globalThis as unknown as {
  __apexInstances: MockApexInstance[];
  __apexRenderError: unknown;
  __apexConstructorError: unknown;
};

jest.mock("apexcharts", () => {
  return {
    __esModule: true,
    default: class MockApexCharts {
      options: Record<string, any>;
      render: jest.Mock;
      updateOptions: jest.Mock;
      destroy: jest.Mock;
      constructor(el: HTMLElement, options: Record<string, any>) {
        const state = globalThis as unknown as {
          __apexConstructorError: unknown;
        };
        if (state.__apexConstructorError) throw state.__apexConstructorError;
        this.options = options;
        this.render = jest.fn(async () => {
          const error = (globalThis as any).__apexRenderError;
          if (error) throw error;
        });
        this.updateOptions = jest.fn(async () => undefined);
        this.destroy = jest.fn(async () => undefined);
        (globalThis as any).__apexInstances.push({
          el,
          options,
          render: this.render,
          updateOptions: this.updateOptions,
          destroy: this.destroy,
        });
      }
    },
  };
});

const originalCache = I18nLoader.cache;

const CARTESIAN = [
  { category: "Jan", value: 10, series: "Revenue" },
  { category: "Feb", value: 20, series: "Revenue" },
  { category: "Jan", value: 5, series: "Cost" },
];

const SLICES = [
  { name: "Desktop", value: 48 },
  { name: "Mobile", value: 33 },
];

function instances(): MockApexInstance[] {
  return globalMock.__apexInstances;
}

function lastInstance(): MockApexInstance {
  const list = instances();
  if (!list.length) throw new Error("no ApexCharts instance created");
  return list[list.length - 1];
}

describe("ApexChart components", () => {
  beforeAll(() => {
    RgxComponentRegistry.clear();
    registerDefaultComponents();
  });

  beforeEach(() => {
    globalMock.__apexInstances = [];
    globalMock.__apexRenderError = undefined;
    globalMock.__apexConstructorError = undefined;
    I18nLoader.cache = {
      ...originalCache,
      en: JSON.parse(JSON.stringify(enCatalog)),
      pt: JSON.parse(JSON.stringify(ptCatalog)),
    };
    jest
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
    I18nLoader.cache = originalCache;
  });

  it("renders the figure, accessible table and status region and creates the bar chart", async () => {
    const { container } = render(
      <ApexBarChart
        data={CARTESIAN}
        config={{ xField: "category", yField: "value", seriesField: "series" }}
        height={300}
      />
    );
    await waitFor(() => expect(instances()).toHaveLength(1));
    const root = container.querySelector("div") as HTMLElement;
    for (const token of apexChartTheme.root.split(/\s+/)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    expect(root.style.height).toBe("300px");
    const figure = container.querySelector('[role="figure"]') as HTMLElement;
    expect(figure).toBeTruthy();
    expect(figure.getAttribute("aria-label")).toBe("Bar chart");
    expect(figure.classList.contains("dcf-chart__canvas")).toBe(true);
    const table = container.querySelector("table.dcf-chart__table") as HTMLTableElement;
    expect(table).toBeTruthy();
    expect(figure.getAttribute("aria-details")).toBe(table.id);
    expect(table.querySelector("caption")?.textContent).toContain("Bar chart");
    const headers = Array.from(table.querySelectorAll("th")).map(
      (cell) => cell.textContent
    );
    expect(headers).toEqual(["category", "value", "series"]);
    const rows = Array.from(table.querySelectorAll("tbody tr")).map((row) =>
      Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent)
    );
    expect(rows).toEqual([
      ["Jan", "10", "Revenue"],
      ["Feb", "20", "Revenue"],
      ["Jan", "5", "Cost"],
    ]);
    expect(container.querySelector(".dcf-chart__table-wrapper")?.classList.contains("sr-only")).toBe(true);
    const status = container.querySelector("[data-chart-status]") as HTMLElement;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("");
    const instance = lastInstance();
    expect(instance.options.chart?.type).toBe("bar");
    expect(instance.options.chart?.height).toBe(300);
    expect(instance.options.chart?.defaultLocale).toBe("en");
    expect(instance.options.chart?.accessibility?.description).toBe("Bar chart");
    await waitFor(() =>
      expect(
        instance.updateOptions.mock.calls[
          instance.updateOptions.mock.calls.length - 1
        ]?.[0]?.series
      ).toEqual([
        { name: "Revenue", data: [10, 20] },
        { name: "Cost", data: [5, null] },
      ])
    );
    const applied =
      instance.updateOptions.mock.calls[
        instance.updateOptions.mock.calls.length - 1
      ][0];
    expect(applied.xaxis?.categories).toEqual(["Jan", "Feb"]);
    expect(instance.render).toHaveBeenCalledTimes(1);
  });

  it("uses the configured title as the accessible name and caption", async () => {
    const { container } = render(
      <ApexBarChart
        data={CARTESIAN}
        config={{ title: "Sales", xField: "category", yField: "value" }}
      />
    );
    await waitFor(() => expect(instances()).toHaveLength(1));
    expect(container.querySelector('[role="figure"]')?.getAttribute("aria-label")).toBe(
      "Sales"
    );
    expect(container.querySelector("caption")?.textContent).toContain("Sales");
  });

  it("shows the empty state and announces it when there are no rows", async () => {
    const { container } = render(<ApexBarChart data={[]} />);
    await waitFor(() =>
      expect(container.textContent).toContain("No data to display")
    );
    expect(container.querySelector("table")).toBeNull();
    expect(
      container.querySelector('[role="figure"]')?.getAttribute("aria-details")
    ).toBeNull();
    expect(
      container.querySelector("[data-chart-status]")?.textContent
    ).toBe("No data to display");
    const empty = container.querySelector(".dcf-chart__empty");
    expect(empty?.classList.contains("dcf-chart__empty")).toBe(true);
    expect(lastInstance().options.chart?.type).toBe("bar");
  });

  it("reports a dataset load failure through the callback, the event and the UI", async () => {
    const error = new Error("dataset failed");
    const onChartError = jest.fn();
    const emit = jest.fn();
    const node = {
      tag: "ngx-decaf-apex-bar-chart",
      props: {},
      emit,
      setInput: jest.fn(),
      handlers: { get: () => undefined },
      events: { get: () => undefined },
      subscribe: () => () => undefined,
      getSnapshot: () => ({}),
      session: { nodes: [], destroyed: false },
    } as never;
    const { container } = render(
      <ApexBarChart
        node={node}
        dataset={{ execute: () => Promise.reject(error) } as never}
        onChartError={onChartError}
      />
    );
    await waitFor(() => expect(onChartError).toHaveBeenCalledWith(error));
    expect(emit).toHaveBeenCalledWith("chartErrorEvent", error);
    await waitFor(() =>
      expect(container.textContent).toContain("Chart data could not be loaded.")
    );
    expect(
      container.querySelector("[data-chart-status]")?.textContent
    ).toBe("Chart data could not be loaded.");
  });

  it("reports a chart rendering failure through the callback and the event", async () => {
    const error = new Error("render failed");
    globalMock.__apexRenderError = error;
    const onChartError = jest.fn();
    const emit = jest.fn();
    const node = {
      tag: "ngx-decaf-apex-bar-chart",
      props: {},
      emit,
      setInput: jest.fn(),
      handlers: { get: () => undefined },
      events: { get: () => undefined },
      subscribe: () => () => undefined,
      getSnapshot: () => ({}),
      session: { nodes: [], destroyed: false },
    } as never;
    render(
      <ApexBarChart node={node} data={CARTESIAN} onChartError={onChartError} />
    );
    await waitFor(() => expect(onChartError).toHaveBeenCalledWith(error));
    expect(emit).toHaveBeenCalledWith("chartErrorEvent", error);
  });

  it("mounts every family wrapper with its own Apex chart type and destroys on unmount", async () => {
    const families: Array<[React.ComponentType<any>, string, readonly unknown[]]> = [
      [ApexChart, "bar", CARTESIAN],
      [ApexBarChart, "bar", CARTESIAN],
      [ApexLineChart, "area", CARTESIAN],
      [ApexPieChart, "donut", SLICES],
      [ApexRadarChart, "radar", CARTESIAN],
      [ApexRadialChart, "radialBar", SLICES],
      [ApexScatterChart, "scatter", CARTESIAN],
      [ApexFunnelChart, "bar", SLICES],
      [ApexHeatmapChart, "heatmap", CARTESIAN],
      [ApexTreemapChart, "treemap", SLICES],
    ];
    for (const [Component, type, data] of families) {
      globalMock.__apexInstances = [];
      const view = render(<Component data={data} />);
      await waitFor(() => expect(instances()).toHaveLength(1));
      expect(lastInstance().options.chart?.type).toBe(type);
      const destroy = lastInstance().destroy;
      view.unmount();
      await waitFor(() => expect(destroy).toHaveBeenCalled());
      expect(instances()).toHaveLength(1);
    }
  });

  it("updates the chart in place when data changes instead of recreating the instance", async () => {
    const { rerender } = render(<ApexBarChart data={CARTESIAN} />);
    await waitFor(() => expect(instances()).toHaveLength(1));
    const instance = lastInstance();
    rerender(
      <ApexBarChart
        config={{ xField: "category", yField: "value", seriesField: "series" }}
        data={[
          { category: "Jan", value: 99, series: "Revenue" },
          { category: "Feb", value: 100, series: "Revenue" },
        ]}
      />
    );
    await waitFor(() =>
      expect(
        instance.updateOptions.mock.calls[
          instance.updateOptions.mock.calls.length - 1
        ]?.[0]?.series
      ).toEqual([{ name: "Revenue", data: [99, 100] }])
    );
    expect(instances()).toHaveLength(1);
  });

  it("passes explicit colors to the options", async () => {
    render(<ApexBarChart data={CARTESIAN} colors={["#112233", "#445566"]} />);
    await waitFor(() => expect(instances()).toHaveLength(1));
    expect(lastInstance().options.colors).toEqual(["#112233", "#445566"]);
  });

  it("truncates the accessible table to the row limit and announces the total", async () => {
    const rows = Array.from({ length: CHART_TABLE_ROW_LIMIT + 1 }, (_, index) => ({
      x: `Day ${index + 1}`,
      y: index,
    }));
    const { container } = render(
      <ApexLineChart data={rows} config={{ xField: "x", yField: "y" }} />
    );
    await waitFor(() =>
      expect(container.querySelectorAll("tbody tr")).toHaveLength(
        CHART_TABLE_ROW_LIMIT
      )
    );
    expect(container.querySelector("caption")?.textContent).toContain(
      `Showing ${CHART_TABLE_ROW_LIMIT} of ${CHART_TABLE_ROW_LIMIT + 1} rows.`
    );
  });

  it("renders the configuration form in CREATE operation", async () => {
    const { container } = render(
      <ApexBarChart
        operation={OperationKeys.CREATE}
        data={CARTESIAN}
        config={{ xField: "category", yField: "value" }}
      />
    );
    await waitFor(() =>
      expect(container.querySelector(".dcf-chart__form")).toBeTruthy()
    );
    expect(container.querySelectorAll("input").length).toBeGreaterThan(0);
  });

  it("applies a consumer theme override to the slots that render", async () => {
    const theme: Partial<IChartTheme> = {
      root: "theme-probe-root",
      canvas: "theme-probe-canvas",
      tableWrapper: "theme-probe-table",
      table: "theme-probe-table-el",
      caption: "theme-probe-caption",
    };
    const { container } = render(
      <ApexBarChart data={CARTESIAN} theme={theme as never} />
    );
    await waitFor(() => expect(instances()).toHaveLength(1));
    expect(container.querySelector(".theme-probe-root")).toBeTruthy();
    expect(container.querySelector(".theme-probe-canvas")).toBeTruthy();
    expect(container.querySelector(".theme-probe-table")).toBeTruthy();
    expect(container.querySelector(".theme-probe-table-el")).toBeTruthy();
    expect(container.querySelector(".theme-probe-caption")).toBeTruthy();
  });
});
