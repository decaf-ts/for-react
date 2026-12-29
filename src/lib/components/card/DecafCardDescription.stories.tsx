/**
 * @module stories/card-description
 * @description Storybook stories for DecafCardDescription in the CSF3 meta pattern.
 * @summary Covers projected children, string and array content, sanitized markup, translation
 * and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafCardDescription } from "./DecafCardDescription.js";

const meta = {
  title: "Surfaces/Card/Description",
  component: DecafCardDescription,
  parameters: { layout: "centered" },
  args: {
    content: "Summarized activity for the current week.",
    translatable: false,
    className: "",
    theme: undefined,
  },
} satisfies Meta<typeof DecafCardDescription>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default description.
 */
export const Default: Story = {};

/**
 * @description Array content with one line per item.
 */
export const Lines: Story = {
  args: { content: ["First line", "Second <b>bold</b> line"] },
};

/**
 * @description Projected children when content is empty.
 */
export const Projected: Story = {
  render: () => <DecafCardDescription>Projected description text.</DecafCardDescription>,
};

/**
 * @description Translation contract with translatable true.
 */
export const Translatable: Story = {
  args: { content: "empty.subtitle", translatable: true },
};

/**
 * @description Dark mode description.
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
