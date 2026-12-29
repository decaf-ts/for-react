/**
 * @module stories/flex
 * @description Storybook stories for DecafFlex in the CSF3 meta pattern.
 * @summary Covers the default flex through Controls, every direction/justify/align/wrap
 * modifier, gap presets, dark mode, theme override and the ported `flex.css`, `grid.css`,
 * `width.css` and `visibility.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafFlex } from "./DecafFlex.js";
import { DecafCol } from "../col/DecafCol.js";
import "../flex.css";
import "../grid.css";
import "../width.css";
import "../visibility.css";

const meta = {
  title: "Layout/Flex",
  component: DecafFlex,
  args: {
    justify: "between",
    align: "middle",
    direction: "row",
    wrap: "wrap",
    gap: "small",
    className: "",
    theme: undefined,
    children: (
      <>
        <DecafCol width="1-3">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            First · 1-3
          </div>
        </DecafCol>
        <DecafCol width="2-3">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            Second · 2-3
          </div>
        </DecafCol>
      </>
    ),
  },
  argTypes: {
    justify: {
      control: "select",
      options: ["left", "center", "right", "between", "around"],
    },
    align: { control: "select", options: ["stretch", "top", "middle", "bottom"] },
    direction: {
      control: "select",
      options: ["row", "row-reverse", "column", "column-reverse"],
    },
    wrap: { control: "select", options: ["wrap", "nowrap", "wrap-reverse"] },
    gap: { control: "select", options: ["collapse", "small", "medium", "large", ""] },
  },
} satisfies Meta<typeof DecafFlex>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default flex container driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Column direction with stretched children.
 */
export const Column: Story = {
  args: { direction: "column", align: "stretch" },
};

/**
 * @description All justification values in one gallery.
 */
export const Justify: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["left", "center", "right", "between", "around"] as const).map((justify) => (
        <DecafFlex key={justify} justify={justify} gap="small">
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            {justify}
          </div>
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            {justify}
          </div>
        </DecafFlex>
      ))}
    </div>
  ),
};

/**
 * @description Dark mode flex container with the palette class on the document root.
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
  args: { theme: { base: "dcf-flex dcf-flex-column" } },
};
