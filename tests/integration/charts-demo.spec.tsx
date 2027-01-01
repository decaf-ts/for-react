/**
 * @module tests/integration/charts-demo.spec
 * @description End-to-end coverage of the charts demo route model
 * (`demo/models/ChartsPageModel.ts`) rendered through the library renderer: the family select
 * and option checkboxes, the editable dataset rows, the ECharts family host, the Apex family
 * charts and the curve editor with its formula/point-count controls. `echarts`, `apexcharts`
 * and the compute engine run mocked so the test settles deterministically in jsdom.
 * @summary Mirrors the for-angular charts model route end to end.
 */
import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { ChartsHandler } from "../../demo/handlers/ChartsHandler";
import {
  CHARTS_INITIAL_ROWS,
  ChartsPageModel,
} from "../../demo/models/ChartsPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const chartState = { instances: 0, options: [] as Record<string, any>[] };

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
  return {
    init: jest.fn(() => {
      chartState.instances += 1;
      return chart;
    }),
    __chart: chart,
  };
});

jest.mock("apexcharts", () => {
  return {
    __esModule: true,
    default: class MockApexCharts {
      options: Record<string, any>;
      render: jest.Mock;
      updateOptions: jest.Mock;
      destroy: jest.Mock;
      constructor(_el: HTMLElement, options: Record<string, any>) {
        this.options = options;
        chartState.instances += 1;
        chartState.options.push(options);
        this.render = jest.fn(async () => undefined);
        this.updateOptions = jest.fn(async (next: Record<string, any>) => {
          this.options = next;
          chartState.options.push(next);
        });
        this.destroy = jest.fn(async () => undefined);
      }
    },
  };
});

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
});

beforeEach(() => {
  chartState.instances = 0;
  chartState.options = [];
  ChartsHandler.session = undefined;
  ChartsHandler.rows = CHARTS_INITIAL_ROWS.map((row) => ({ ...row }));
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: {
      ...(JSON.parse(JSON.stringify(en)) as Record<string, unknown>),
      ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
      component: {
        ...((
          JSON.parse(JSON.stringify(en)) as {
            component?: Record<string, unknown>;
          }
        ).component ?? {}),
        ...((
          JSON.parse(JSON.stringify(enDemo)) as {
            component?: Record<string, unknown>;
          }
        ).component ?? {}),
      },
    },
  };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new ChartsPageModel()} />);
  await waitFor(() =>
    expect(
      document.querySelector('[data-testid="charts-chart"]')
    ).not.toBeNull()
  );
  await waitFor(() =>
    expect(
      document.querySelectorAll(
        '[data-testid="charts-chart"] .dcf-chart__table'
      )
    ).toHaveLength(1)
  );
}

describe("Charts demo route model — end to end", () => {
  it("renders the controls, dataset rows, ECharts host, apex charts and curve editor", async () => {
    await renderPage();

    expect(screenText()).toContain("Chart family");
    expect(screenText()).toContain("Smooth line");
    expect(screenText()).toContain("Fill area");
    expect(screenText()).toContain("Show legend");
    expect(screenText()).toContain("Show tooltip");

    const table = document.querySelector("table") as HTMLElement;
    expect(table).not.toBeNull();
    expect(table.querySelectorAll("tbody tr")).toHaveLength(5);
    expect(
      (document.querySelector("tbody input") as HTMLInputElement).value
    ).toBe("Week 1");

    const family = document.querySelector(
      '[data-testid="charts-chart"]'
    ) as HTMLElement;
    expect(family.getAttribute("data-chart-family")).toBe("line");
    expect(
      document.querySelectorAll(
        '[data-testid="charts-chart"] .dcf-chart__table'
      )
    ).toHaveLength(1);
    expect(document.querySelectorAll(".dcf-chart__table")).toHaveLength(6);
    expect(document.querySelector(".dcf-curve-editor")).not.toBeNull();
    expect(document.querySelector(".dcf-chart__canvas")).not.toBeNull();
    expect(screenText()).toContain("5 control points");
    expect(chartState.instances).toBeGreaterThanOrEqual(6);
  });

  it("switches the ECharts family and swaps the family-specific option switches", async () => {
    await renderPage();

    const trigger = document
      .querySelector('[data-testid="charts-chart"]')
      ?.parentElement?.querySelector('[role="combobox"]') as
      HTMLElement | undefined;
    const familySelect = document.querySelectorAll(
      '[role="combobox"]'
    )[0] as HTMLElement;
    expect(familySelect ?? trigger).toBeTruthy();
    fireEvent.click(familySelect);

    await waitFor(() =>
      expect(
        document.querySelectorAll('[role="option"]').length
      ).toBeGreaterThan(0)
    );
    const bar = Array.from(document.querySelectorAll('[role="option"]')).find(
      (option) => option.textContent?.trim() === "Bar"
    ) as HTMLElement;
    expect(bar).toBeTruthy();
    fireEvent.click(bar);

    await waitFor(() =>
      expect(
        document
          .querySelector('[data-testid="charts-chart"]')
          ?.getAttribute("data-chart-family")
      ).toBe("bar")
    );
    expect(ChartsHandler.family).toBe("bar");
    expect(screenText()).toContain("Stack series");
    expect(screenText()).not.toContain("Smooth line");
  });

  it("propagates checkbox, cell edit, add-row and remove-row interactions", async () => {
    await renderPage();

    const smooth = document.querySelector(
      'input[type="checkbox"][id*="smooth"]'
    ) as HTMLInputElement | null;
    const checkboxes = Array.from(
      document.querySelectorAll<HTMLInputElement>(
        '[data-app-chart-controls] input[type="checkbox"]'
      )
    );
    expect(checkboxes.length).toBe(4);
    if (smooth) fireEvent.click(smooth);
    else fireEvent.click(checkboxes[0]);
    await waitFor(() => expect(ChartsHandler.smooth).toBe(false));

    const category = document.querySelector("tbody input") as HTMLInputElement;
    fireEvent.input(category, { target: { value: "East" } });
    await waitFor(() => expect(ChartsHandler.rows[0].category).toBe("East"));

    const addRow = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("Add row")
    ) as HTMLButtonElement;
    expect(addRow).toBeTruthy();
    fireEvent.click(addRow);
    await waitFor(() => expect(ChartsHandler.rows).toHaveLength(6));
    await waitFor(() =>
      expect(
        document.querySelector("table")?.querySelectorAll("tbody tr")
      ).toHaveLength(6)
    );

    const removeRow = document.querySelector(
      '[aria-label="Remove row 6"]'
    ) as HTMLElement;
    expect(removeRow).not.toBeNull();
    fireEvent.click(removeRow);
    await waitFor(() => expect(ChartsHandler.rows).toHaveLength(5));
  });

  it("samples a typed curve formula into 21 points and updates the count badge", async () => {
    await renderPage();

    const formula = document.querySelector(
      'input[id="charts-model-formula"]'
    ) as HTMLInputElement;
    expect(formula).not.toBeNull();
    fireEvent.input(formula, { target: { value: "x^2" } });

    await waitFor(() => expect(screenText()).toContain("21 control points"), {
      timeout: 3000,
    });
    expect(ChartsHandler.points).toHaveLength(21);
  });
});

function screenText(): string {
  return document.body.textContent ?? "";
}
