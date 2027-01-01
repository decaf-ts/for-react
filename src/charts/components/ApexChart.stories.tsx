/**
 * @module stories/apex-chart
 * @description Storybook stories for the ApexCharts chart family in the CSF3 meta pattern.
 * @summary Line, area, bar, pie/donut, radar, radial, scatter, funnel, heatmap and treemap charts
 * in their TailAdmin-like look, the `colors` prop (any CSS color or `var(--token)`; unset uses the
 * design tokens), the configuration form, the lone-point marker cases (several series, first and
 * last point next to a gap, one single point in the whole series), the accessible data table and
 * the local dark palette. Each chart renders its accessible figure/table contract in `READ`
 * operation; switch `operation` to `create` to show the decorated configuration form.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { fn } from "storybook/test";
import { registerDefaultComponents } from "../../lib/components/register-defaults.js";
import { ApexBarChart } from "./ApexChart.js";
import { ApexFunnelChart } from "./ApexChart.js";
import { ApexHeatmapChart } from "./ApexChart.js";
import { ApexLineChart } from "./ApexChart.js";
import { ApexPieChart } from "./ApexChart.js";
import { ApexRadialChart } from "./ApexChart.js";
import { ApexRadarChart } from "./ApexChart.js";
import { ApexScatterChart } from "./ApexChart.js";
import { ApexTreemapChart } from "./ApexChart.js";
import type { ApexChartProps } from "./ApexChart.js";

const monthly = [
  { month: "Jan", sales: 180, revenue: 40 },
  { month: "Feb", sales: 190, revenue: 30 },
  { month: "Mar", sales: 170, revenue: 50 },
  { month: "Apr", sales: 160, revenue: 40 },
  { month: "May", sales: 175, revenue: 55 },
  { month: "Jun", sales: 165, revenue: 40 },
];

const series = monthly.flatMap((row) => [
  { month: row.month, value: row.sales, kind: "Sales" },
  { month: row.month, value: row.revenue, kind: "Revenue" },
]);

/** Two series with gaps at both sides of a point, at the first and last points, and connected pairs. */
const loneRows = [
  { month: "Jan", value: 42, kind: "Sales" },
  { month: "Jan", value: 18, kind: "Revenue" },
  { month: "Feb", value: 24, kind: "Revenue" },
  { month: "Mar", value: 68, kind: "Sales" },
  { month: "Apr", value: 45, kind: "Revenue" },
  { month: "May", value: 35, kind: "Sales" },
  { month: "Jun", value: 52, kind: "Revenue" },
];

/** One single point in the whole series (ApexCharts draws no segment for it). */
const singlePointRows = [{ month: "Jan", value: 40 }];

const devices = [
  { name: "Desktop", value: 4800 },
  { name: "Mobile", value: 3300 },
  { name: "Tablet", value: 1900 },
];

const usage = [
  { name: "Active", value: 75.55 },
  { name: "Interview", value: 48 },
  { name: "Hired", value: 32 },
];

const stages = [
  { name: "Visits", value: 4800 },
  { name: "Sign-ups", value: 2100 },
  { name: "Trials", value: 900 },
  { name: "Purchases", value: 320 },
];

const visits = [
  { minutes: 2, pages: 3, device: "Desktop" },
  { minutes: 5, pages: 9, device: "Desktop" },
  { minutes: 9, pages: 14, device: "Desktop" },
  { minutes: 1, pages: 2, device: "Mobile" },
  { minutes: 4, pages: 5, device: "Mobile" },
  { minutes: 7, pages: 6, device: "Mobile" },
];

function ensureDefaults(): void {
  registerDefaultComponents();
}

const meta = {
  title: "Libraries/Charts/Apex",
  component: ApexLineChart,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      ensureDefaults();
      return <Story />;
    },
  ],
  args: {
    operation: OperationKeys.READ,
    config: {
      xField: "month",
      yField: "sales",
      seriesField: "kind",
      legend: true,
      tooltip: true,
    },
    data: series,
    colors: undefined,
    height: 320,
    className: "",
    onConfigChanged: fn(),
    onChartError: fn(),
    onSubmitEvent: fn(),
    onListenEvent: fn(),
  },
} satisfies Meta<ApexChartProps>;

export default meta;
type Story = StoryObj<ApexChartProps>;

/** Line chart over two series of monthly sales and revenue. */
export const Line: Story = {
  render: (args) => <ApexLineChart {...args} />,
};

/** Line chart with a filled area. */
export const Area: Story = {
  render: (args) => (
    <ApexLineChart {...args} config={{ ...(args.config as object), area: true }} />
  ),
};

/** Smoothed line chart. */
export const Smooth: Story = {
  render: (args) => (
    <ApexLineChart {...args} config={{ ...(args.config as object), smooth: true }} />
  ),
};

/** Vertical bar chart over the same two series. */
export const Bar: Story = {
  render: (args) => (
    <ApexBarChart
      {...args}
      config={{
        xField: "month",
        yField: "value",
        seriesField: "kind",
        stack: false,
        horizontal: false,
        legend: true,
        tooltip: true,
      }}
    />
  ),
};

/** Stacked horizontal bar chart. */
export const StackedBar: Story = {
  render: (args) => (
    <ApexBarChart
      {...args}
      config={{
        xField: "month",
        yField: "value",
        seriesField: "kind",
        stack: true,
        horizontal: true,
        legend: true,
        tooltip: true,
      }}
    />
  ),
};

/** Donut pie chart. */
export const Pie: Story = {
  args: { data: devices },
  render: (args) => (
    <ApexPieChart
      {...args}
      config={{ nameField: "name", valueField: "value", donut: true }}
    />
  ),
};

/** Full pie chart without the donut hole. */
export const PieFull: Story = {
  args: { data: devices },
  render: (args) => (
    <ApexPieChart
      {...args}
      config={{ nameField: "name", valueField: "value", donut: false }}
    />
  ),
};

/** Filled radar chart. */
export const Radar: Story = {
  render: (args) => (
    <ApexRadarChart
      {...args}
      config={{
        xField: "month",
        yField: "value",
        seriesField: "kind",
        filled: true,
        legend: true,
        tooltip: true,
      }}
    />
  ),
};

/** Full radial rings. */
export const Radial: Story = {
  args: { data: usage },
  render: (args) => (
    <ApexRadialChart
      {...args}
      config={{ nameField: "name", valueField: "value", semi: false, legend: true }}
    />
  ),
};

/** Half radial gauges. */
export const RadialSemi: Story = {
  args: { data: usage },
  render: (args) => (
    <ApexRadialChart
      {...args}
      config={{ nameField: "name", valueField: "value", semi: true, legend: false }}
    />
  ),
};

/** Scatter plot. */
export const Scatter: Story = {
  args: { data: visits },
  render: (args) => (
    <ApexScatterChart
      {...args}
      config={{
        xField: "minutes",
        yField: "pages",
        seriesField: "device",
        legend: true,
        tooltip: true,
      }}
    />
  ),
};

/** Funnel chart. */
export const Funnel: Story = {
  args: { data: stages },
  render: (args) => (
    <ApexFunnelChart
      {...args}
      config={{ nameField: "name", valueField: "value", tooltip: true }}
    />
  ),
};

/** Heatmap with the value scale as legend. */
export const Heatmap: Story = {
  args: { data: visits },
  render: (args) => (
    <ApexHeatmapChart
      {...args}
      config={{
        xField: "minutes",
        yField: "pages",
        seriesField: "device",
        legend: true,
        tooltip: true,
      }}
    />
  ),
};

/** Treemap chart. */
export const Treemap: Story = {
  args: { data: stages },
  render: (args) => (
    <ApexTreemapChart
      {...args}
      config={{ nameField: "name", valueField: "value", tooltip: true }}
    />
  ),
};

/** Explicit series colors overriding the design token palette. */
export const Colors: Story = {
  args: { colors: ["#465fff", "#12b76a", "#f79009"] },
  render: (args) => <ApexBarChart {...args} />,
};

/** Lone-point marker cases: gaps at both sides, first and last point, and a single point. */
export const LonePoints: Story = {
  args: { data: loneRows },
  render: (args) => <ApexLineChart {...args} />,
};

/** One single point in the whole series. */
export const SinglePoint: Story = {
  args: { data: singlePointRows },
  render: (args) => <ApexLineChart {...args} />,
};

/** Decorated configuration form shown in CREATE operation. */
export const CreateForm: Story = {
  args: { operation: OperationKeys.CREATE },
  render: (args) => <ApexLineChart {...args} />,
};

/** Dark palette follow-up: the chart follows the `.dcf-palette-dark` host class. */
export const DarkMode: Story = {
  parameters: { backgrounds: { default: "dark" } },
  decorators: [
    (Story) => {
      ensureDefaults();
      return (
        <div className="dcf-palette-dark dark min-h-screen bg-gray-900 p-4">
          <Story />
        </div>
      );
    },
  ],
  render: (args) => <ApexLineChart {...args} />,
};
