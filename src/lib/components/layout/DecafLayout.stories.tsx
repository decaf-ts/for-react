/**
 * @module stories/layout
 * @description Storybook stories for DecafLayout in the CSF3 meta pattern.
 * @summary Covers grid rows with titles, the flex mode, plain row blocks, borders, wrapItems,
 * dark mode, theme override and the ported `layout.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafLayout } from "./DecafLayout.js";
import { registerDefaultComponents } from "../register-defaults.js";
import "./layout.css";
import "./width.css";
import "./visibility.css";
import "./grid.css";
import "./flex.css";

const DEFINITIONS = [
  { tag: "ngx-decaf-card", props: { row: 1, col: 1, title: "First card" } },
  { tag: "ngx-decaf-card", props: { row: 1, col: 2, title: "Second card" } },
  { tag: "ngx-decaf-card", props: { row: 2, col: 1, title: "Third card" } },
];

const meta = {
  title: "Layout/Layout",
  component: DecafLayout,
  args: {
    rows: 2,
    cols: 2,
    gap: "small",
    grid: true,
    flexMode: false,
    borders: false,
    match: false,
    wrapItems: false,
    className: "",
    theme: undefined,
    childrenDefinitions: DEFINITIONS,
  },
  render: (args) => {
    registerDefaultComponents();
    return <DecafLayout {...args} />;
  },
  argTypes: {
    rows: { control: "number" },
    cols: { control: "number" },
    gap: {
      control: "select",
      options: ["collapse", "small", "medium", "large", ""],
    },
    grid: { control: "boolean" },
    flexMode: { control: "boolean" },
    borders: { control: "boolean" },
    match: { control: "boolean" },
    wrapItems: { control: "boolean" },
  },
} satisfies Meta<typeof DecafLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default grid layout driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Titled rows with the grid borders and match modifiers.
 */
export const TitledRows: Story = {
  name: "Titled rows",
  args: {
    rows: ["Identity", "Details"],
    cols: 2,
    borders: true,
    match: true,
    childrenDefinitions: DEFINITIONS,
  },
};

/**
 * @description Flex mode with row-weight widths.
 */
export const FlexMode: Story = {
  name: "Flex mode",
  args: {
    rows: 1,
    cols: 1,
    flexMode: true,
    gap: "small",
    childrenDefinitions: [
      { tag: "ngx-decaf-card", props: { row: 1, col: 1, title: "Weight 1" } },
      { tag: "ngx-decaf-card", props: { row: 1, col: 2, title: "Weight 2" } },
      { tag: "ngx-decaf-card", props: { row: 1, col: 3, title: "Weight 3" } },
    ],
  },
};

/**
 * @description Plain row blocks with the grid disabled.
 */
export const PlainRows: Story = {
  name: "Plain rows",
  args: { grid: false, flexMode: false, rows: 2 },
};

/**
 * @description Wrapped cell items.
 */
export const WrapItems: Story = {
  name: "Wrap items",
  args: { wrapItems: true, rows: 1, cols: 2 },
};

/**
 * @description Dark mode layout with the palette class on the document root.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { borders: true },
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { grid: false, flexMode: true, theme: { row: "dcf-layout-row custom-row" } },
};
