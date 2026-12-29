/**
 * @module stories/grid
 * @description Storybook stories for DecafGrid in the CSF3 meta pattern.
 * @summary Covers the default grid through Controls, the gap, match, divider, bordered and
 * childWidth modifiers, responsive columns, dark mode, theme override and the ported
 * `grid.css`/`width.css`/`visibility.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafGrid } from "./DecafGrid.js";
import { DecafCol } from "../col/DecafCol.js";
import "../grid.css";
import "../width.css";
import "../visibility.css";

const meta = {
  title: "Layout/Grid",
  component: DecafGrid,
  args: {
    gap: "small",
    match: false,
    divider: false,
    bordered: false,
    className: "",
    theme: undefined,
    children: (
      <>
        <DecafCol width="1-2">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            Left · 1-2
          </div>
        </DecafCol>
        <DecafCol width="1-2">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            Right · 1-2
          </div>
        </DecafCol>
        <DecafCol width="full" breakpoint="large">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            Full at large
          </div>
        </DecafCol>
      </>
    ),
  },
  argTypes: {
    gap: {
      control: "select",
      options: ["collapse", "small", "medium", "large", ""],
      description: "Grid gap preset",
    },
    match: { control: "boolean", description: "Equal-height columns" },
    divider: { control: "boolean", description: "Vertical dividers between columns" },
    bordered: { control: "boolean", description: "Frame around each column content" },
    childWidth: {
      control: "select",
      options: ["1-2", "1-3", "1-4", "1-6", "auto", "expand"],
      description: "Width applied to direct children without a column class",
    },
  },
} satisfies Meta<typeof DecafGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default grid driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Bordered grid with dividers and equal-height columns.
 */
export const Bordered: Story = {
  args: { bordered: true, divider: true, match: true },
};

/**
 * @description Gap presets side by side.
 */
export const Gaps: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(["small", "medium", "large", "collapse"] as const).map((gap) => (
        <DecafGrid key={gap} gap={gap}>
          <DecafCol width="1-2">
            <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
              gap: {gap}
            </div>
          </DecafCol>
          <DecafCol width="1-2">
            <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
              gap: {gap}
            </div>
          </DecafCol>
        </DecafGrid>
      ))}
    </div>
  ),
};

/**
 * @description Child width modifier with plain children.
 */
export const ChildWidth: Story = {
  name: "Child width",
  args: {
    childWidth: "1-4",
    children: [1, 2, 3, 4].map((index) => (
      <div
        key={index}
        className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600"
      >
        Child {index}
      </div>
    )),
  },
};

/**
 * @description Dark mode grid with the palette class on the document root.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
  args: { bordered: true, divider: true },
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "dcf-grid dcf-grid-large" } },
};
