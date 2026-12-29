/**
 * @module stories/card-subtitle
 * @description Storybook stories for DecafCardSubtitle in the CSF3 meta pattern.
 * @summary Covers the default subtitle, caller classes, dark mode and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafCardSubtitle } from "./DecafCardSubtitle.js";

const meta = {
  title: "Surfaces/Card/Subtitle",
  component: DecafCardSubtitle,
  parameters: { layout: "centered" },
  args: {
    className: "",
    theme: undefined,
    children: "Last 7 days",
  },
} satisfies Meta<typeof DecafCardSubtitle>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default subtitle.
 */
export const Default: Story = {};

/**
 * @description Caller classes appended to the base classes.
 */
export const WithClassName: Story = {
  name: "With className",
  args: { className: "font-semibold" },
};

/**
 * @description Dark mode subtitle.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => (
      <div className="bg-gray-950 p-4">
        <Story />
      </div>
    ),
  ],
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "text-blue-600 " } },
};
