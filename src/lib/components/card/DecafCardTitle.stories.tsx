/**
 * @module stories/card-title
 * @description Storybook stories for DecafCardTitle in the CSF3 meta pattern.
 * @summary Covers the default title, aria levels, translated content and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafCardTitle } from "./DecafCardTitle.js";

const meta = {
  title: "Surfaces/Card/Title",
  component: DecafCardTitle,
  parameters: { layout: "centered" },
  args: {
    content: "Weekly report",
    ariaLevel: "1",
    translatable: false,
    className: "",
    theme: undefined,
  },
  argTypes: {
    ariaLevel: {
      control: "select",
      options: ["1", "2", "3", "4", "5", "6"],
      description: "ARIA heading level",
    },
    translatable: { control: "boolean", description: "Translate content as a dictionary key" },
  },
} satisfies Meta<typeof DecafCardTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default title.
 */
export const Default: Story = {};

/**
 * @description Configured aria level.
 */
export const AriaLevel: Story = {
  name: "Aria level",
  args: { ariaLevel: "2", content: "Section title" },
};

/**
 * @description Translation contract and children.
 */
export const WithChildren: Story = {
  name: "With children",
  args: { content: "Title", children: <span className="text-sm text-gray-500"> · extra</span> },
};

/**
 * @description Dark mode title.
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
