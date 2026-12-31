/**
 * @module stories/dialog-section
 * @description Storybook stories for DecafDialogSection in the CSF3 meta pattern.
 * @summary Covers the default wrapping block, the height limit through `className`, dark mode
 * and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafDialogSection } from "./DecafDialogSection.js";

const longPath =
  "/home/demerson/development/pdm/decaf/decaf-ts/for-react/src/lib/components/dialog-section/very/long/path/that/must/wrap/inside/the/dialog/body/without/widening/the/dialog";

const meta = {
  title: "Overlays/Dialog Section",
  component: DecafDialogSection,
  parameters: { layout: "padded" },
  args: {
    className: "",
  },
} satisfies Meta<typeof DecafDialogSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default wrapping block. */
export const Default: Story = {
  render: (args) => (
    <div className="w-80 border border-gray-200 p-2 dark:border-gray-700">
      <DecafDialogSection {...args}>{longPath}</DecafDialogSection>
    </div>
  ),
};

/** @description Height limit through className so the block scrolls alone. */
export const HeightLimit: Story = {
  args: { className: "max-h-20" },
  render: (args) => (
    <div className="w-80 border border-gray-200 p-2 dark:border-gray-700">
      <DecafDialogSection {...args}>
        {Array.from({ length: 8 }, (_, index) => (
          <p key={index}>Line {index + 1}: {longPath}</p>
        ))}
      </DecafDialogSection>
    </div>
  ),
};

/** @description Dark mode variant. */
export const DarkMode: Story = {
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark bg-gray-900 p-4">
        <Story />
      </div>
    ),
  ],
  args: { className: "max-h-20" },
  render: (args) => (
    <div className="w-80 border border-gray-700 p-2">
      <DecafDialogSection {...args}>
        {Array.from({ length: 6 }, (_, index) => (
          <p key={index}>Line {index + 1}: {longPath}</p>
        ))}
      </DecafDialogSection>
    </div>
  ),
};

/** @description Theme override on the section slot. */
export const ThemeOverride: Story = {
  args: { theme: { section: "min-w-0 overflow-y-auto text-sm" } },
  render: (args) => (
    <div className="w-80 border border-gray-200 p-2 dark:border-gray-700">
      <DecafDialogSection {...args}>{longPath}</DecafDialogSection>
    </div>
  ),
};
