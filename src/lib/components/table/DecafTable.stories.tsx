/**
 * @module stories/table
 * @description Storybook stories for the model data table in the CSF3 meta pattern.
 * @summary Covers the default data view, empty state, read-only actions, truncated content,
 * the filter select, infinite scroll, dark mode and a theme override.
 */
import React from "react";
import "./table.css";
import "../pagination/pagination.css";
import "../searchbar/searchbar.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { fn } from "storybook/test";
import type { KeyValue } from "../../engine/types.js";
import { DecafTable, type DecafTableProps } from "./DecafTable.js";

const TABLE_MAPPER: KeyValue = {
  id: { sequence: 0 },
  name: { sequence: 1 },
  email: { sequence: 2 },
  role: { sequence: 3 },
  status: { sequence: 4 },
  lastLogin: { sequence: 5 },
};

const TABLE_DATA: KeyValue[] = [
  {
    id: 1,
    name: "Ada Lovelace",
    email: "ada.lovelace@example.com",
    role: "Admin",
    status: "Active",
    lastLogin: "2026-09-21 08:14",
  },
  {
    id: 2,
    name: "Grace Hopper",
    email: "grace.hopper@example.com",
    role: "Maintainer",
    status: "Active",
    lastLogin: "2026-09-20 17:42",
  },
  {
    id: 3,
    name: "Alan Turing",
    email: "alan.turing@example.com",
    role: "Maintainer",
    status: "Inactive",
    lastLogin: "2026-08-30 09:05",
  },
  {
    id: 4,
    name: "Katherine Johnson",
    email: "katherine.johnson@example.com",
    role: "Contributor",
    status: "Active",
    lastLogin: "2026-09-19 11:27",
  },
  {
    id: 5,
    name: "Margaret Hamilton",
    email: "margaret.hamilton@example.com",
    role: "Contributor",
    status: "Inactive",
    lastLogin: "2026-07-12 14:58",
  },
  {
    id: 6,
    name: "Edsger Dijkstra",
    email: "edsger.dijkstra@example.com",
    role: "Viewer",
    status: "Active",
    lastLogin: "2026-09-22 07:31",
  },
];

const STATUS_OPTIONS = [
  { value: "", text: "All" },
  { value: "Active", text: "Active" },
  { value: "Inactive", text: "Inactive" },
];

const meta = {
  title: "Lists/Table",
  component: DecafTable,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    data: TABLE_DATA,
    customSource: true,
    pk: "id",
    mapper: TABLE_MAPPER,
    operations: [
      OperationKeys.READ,
      OperationKeys.UPDATE,
      OperationKeys.DELETE,
    ],
    allowOperations: true,
    showSearchbar: true,
    type: "paginated",
    limit: 10,
    filterBy: "status",
    filterLabel: "",
    maxContentLength: -1,
    preserve: ["userId"],
    route: "",
    locale: "component.list",
    className: "",
    onClick: fn(),
    onSearch: fn(),
    onFilter: fn(),
  },
  argTypes: {
    type: {
      control: "inline-radio",
      options: ["paginated", "infinite"],
      description: "List rendering mode",
    },
    allowOperations: {
      control: "boolean",
      description: "Renders the row actions column",
    },
  },
} satisfies Meta<typeof DecafTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default paginated table with operations and filter select disabled.
 */
export const Default: Story = {};

/**
 * @description Empty data set showing the empty state.
 */
export const Empty: Story = {
  args: { data: [] },
};

/**
 * @description Read-only table without the row actions column.
 */
export const ReadOnly: Story = {
  args: { operations: [OperationKeys.READ], allowOperations: false },
};

/**
 * @description Single READ operation renders the eye action icon.
 */
export const ReadOnlyActions: Story = {
  args: { operations: [OperationKeys.READ], allowOperations: true },
};

/**
 * @description Long cells truncated through the visual tooltip.
 */
export const TruncatedContent: Story = {
  args: {
    maxContentLength: 6,
    data: [
      {
        id: 1,
        name: "Extra long quarterly platform migration report",
        email: "quarterly.platform.migration@example.com",
        role: "Admin",
        status: "Active",
        lastLogin: "2026-09-21 08:14",
      },
      {
        id: 2,
        name: "Ada Lovelace",
        email: "ada.lovelace@example.com",
        role: "Admin",
        status: "Active",
        lastLogin: "2026-09-21 08:14",
      },
    ],
  },
};

/**
 * @description Table with the filter select resolved from an async loader.
 */
export const WithFilter: Story = {
  args: {
    filterModel: () => Promise.resolve(STATUS_OPTIONS),
  },
};

/**
 * @description Infinite scroll mode over six records in pages of two.
 */
export const Infinite: Story = {
  args: { type: "infinite", limit: 2 },
};

/**
 * @description Table rendered under the dark palette.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
};

/**
 * @description Consumer theme override replacing the table container slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { tableContainer: "dcf-table-container custom-theme-table" } },
};

/** @description Type helper preserving the story args contract. */
export type DecafTableStory = StoryObj<DecafTableProps>;
