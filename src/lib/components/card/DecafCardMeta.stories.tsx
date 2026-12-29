/**
 * @module stories/card-meta
 * @description Storybook stories for DecafCardMeta in the CSF3 meta pattern.
 * @summary Covers the default meta line, caller classes, dark mode and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafCardMeta } from "./DecafCardMeta.js";

const meta = {
  title: "Surfaces/Card/Meta",
  component: DecafCardMeta,
  parameters: { layout: "centered" },
  args: {
    className: "",
    theme: undefined,
    children: "Task",
  },
} satisfies Meta<typeof DecafCardMeta>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default meta line.
 */
export const Default: Story = {};

/**
 * @description Caller classes appended to the base classes.
 */
export const WithClassName: Story = {
  name: "With className",
  args: { className: "mb-1 uppercase" },
};

/**
 * @description Dark mode meta line.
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
