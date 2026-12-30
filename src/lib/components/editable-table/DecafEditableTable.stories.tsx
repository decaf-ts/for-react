/**
 * @module stories/editable-table
 * @description Storybook stories for the inline editable table in the CSF3 meta pattern.
 * @summary Covers the default 4-column charts dataset with live row add/remove, the empty state
 * preserving headers, readonly and disabled variants, hidden add/remove controls, searchbar +
 * pagination mode, dark mode and a theme override.
 */
import React from "react";
import "../table/table.css";
import "../pagination/pagination.css";
import "../searchbar/searchbar.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafEditableTable } from "./DecafEditableTable.js";
import type { IEditableTableColumn } from "./theme.js";

const CHART_COLUMNS: IEditableTableColumn[] = [
  { key: "category", labelKey: "component.list.name.label", type: "text" },
  { key: "value", labelKey: "component.table.id.label", type: "number" },
  { key: "weight", labelKey: "component.table.name.label", type: "number" },
  { key: "series", labelKey: "component.table.description.label", type: "text" },
];

const INITIAL_ROWS: Record<string, unknown>[] = [
  { category: "Week 1", value: 18, weight: 4, series: "Revenue" },
  { category: "Week 2", value: 26, weight: 6, series: "Revenue" },
  { category: "Week 3", value: 21, weight: 5, series: "Revenue" },
  { category: "Week 4", value: 34, weight: 8, series: "Revenue" },
  { category: "Week 5", value: 30, weight: 7, series: "Revenue" },
];

const DEFAULT_ROW_FACTORY = (
  rows: Record<string, unknown>[]
): Record<string, unknown> => ({
  category: `Week ${rows.length + 1}`,
  value: 0,
  weight: 0,
  series: "Revenue",
});

const meta = {
  title: "Lists/Editable Table",
  component: DecafEditableTable,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    columns: CHART_COLUMNS,
    rows: INITIAL_ROWS,
    newRowFactory: DEFAULT_ROW_FACTORY,
    allowAdd: true,
    allowRemove: true,
    readonly: false,
    disabled: false,
    required: true,
    showSearchbar: false,
    allowOperations: false,
    onCellEdit: fn(),
    onRowAdded: fn(),
    onRowRemoved: fn(),
  },
  argTypes: {
    allowAdd: {
      control: "boolean",
      description: "Show the add-row button below the table",
    },
    allowRemove: {
      control: "boolean",
      description: "Show the per-row remove icon column",
    },
    readonly: {
      control: "boolean",
      description: "Render cells read-only and hide mutation controls",
    },
    disabled: {
      control: "boolean",
      description: "Disable all cell inputs and row mutation controls",
    },
    required: {
      control: "boolean",
      description: "Forwarded to cell inputs as the required flag",
    },
    showSearchbar: {
      control: "boolean",
      description: "Show the inherited searchbar above the table",
    },
  },
} satisfies Meta<typeof DecafEditableTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  name: "Empty",
  args: {
    rows: [],
  },
};

export const Readonly: Story = {
  name: "Read-only",
  args: {
    readonly: true,
  },
};

export const Disabled: Story = {
  name: "Disabled",
  args: {
    disabled: true,
  },
};

export const WithoutAddRemove: Story = {
  name: "Without add / remove",
  args: {
    allowAdd: false,
    allowRemove: false,
  },
};

export const WithSearchAndPagination: Story = {
  name: "With search & pagination",
  args: {
    showSearchbar: true,
    limit: 3,
  },
};

export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (StoryComponent) => {
      document.documentElement.classList.add("dcf-palette-dark");
      return (
        <div className="dcf-palette-dark bg-gray-900 p-4">
          <StoryComponent />
        </div>
      );
    },
  ],
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      bodyCell: "bg-primary-50",
    },
  },
};
