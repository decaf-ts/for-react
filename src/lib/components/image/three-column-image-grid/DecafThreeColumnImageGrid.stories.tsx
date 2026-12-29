/**
 * @module stories/three-column-image-grid
 * @description Storybook stories for DecafThreeColumnImageGrid in the CSF3 meta pattern.
 * @summary Covers the fixed three-column grid with its theme slots, dark mode and the theme
 * override over the local grid assets.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafThreeColumnImageGrid } from "./DecafThreeColumnImageGrid.js";

const meta = {
  title: "Surfaces/Image/Three Column Grid",
  component: DecafThreeColumnImageGrid,
  parameters: { layout: "padded" },
  args: { theme: undefined },
} satisfies Meta<typeof DecafThreeColumnImageGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Fixed three-column image grid.
 */
export const Default: Story = {
  render: (args) => (
    <div className="max-w-5xl">
      <DecafThreeColumnImageGrid {...args} />
    </div>
  ),
};

/**
 * @description Dark mode three-column grid.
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
  render: (args) => (
    <div className="max-w-5xl">
      <DecafThreeColumnImageGrid {...args} />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { grid: "grid grid-cols-1 gap-3 sm:grid-cols-3" } },
};
