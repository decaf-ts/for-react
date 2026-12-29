/**
 * @module stories/col
 * @description Storybook stories for DecafCol in the CSF3 meta pattern.
 * @summary Covers the width aliases and fractions, named breakpoints, first, hidden, caller
 * classes, dark mode, theme override and the ported `width.css`, `visibility.css`, `grid.css`
 * and `flex.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafCol } from "./DecafCol.js";
import { DecafGrid } from "../grid/DecafGrid.js";
import "../width.css";
import "../visibility.css";
import "../grid.css";
import "../flex.css";

const meta = {
  title: "Layout/Col",
  component: DecafCol,
  args: {
    width: "1-2",
    breakpoint: "medium",
    hidden: false,
    first: false,
    className: "",
    theme: undefined,
    children: (
      <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
        Column content
      </div>
    ),
  },
  argTypes: {
    width: {
      control: "select",
      options: ["", "half", "full", "1-2", "1-3", "2-3", "1-4", "3-4"],
    },
    breakpoint: {
      control: "select",
      options: ["small", "medium", "large", "xlarge"],
    },
    hidden: { control: "boolean" },
    first: { control: "boolean" },
  },
} satisfies Meta<typeof DecafCol>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default column driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Width aliases and fractions inside a grid.
 */
export const Widths: Story = {
  render: () => (
    <DecafGrid gap="small">
      {(["half", "full", "1-3", "2-3", "1-4", "3-4"] as const).map((width) => (
        <DecafCol key={width} width={width}>
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            {width}
          </div>
        </DecafCol>
      ))}
    </DecafGrid>
  ),
};

/**
 * @description Named breakpoints and the hidden helper.
 */
export const Breakpoints: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["small", "medium", "large", "xlarge"] as const).map((breakpoint) => (
        <DecafCol key={breakpoint} width="1-2" breakpoint={breakpoint} first>
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            {breakpoint}
          </div>
        </DecafCol>
      ))}
      <DecafCol width="1-2" hidden>
        <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
          hidden
        </div>
      </DecafCol>
    </div>
  ),
};

/**
 * @description Dark mode column with the palette class on the document root.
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
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "dcf-col" } },
};
