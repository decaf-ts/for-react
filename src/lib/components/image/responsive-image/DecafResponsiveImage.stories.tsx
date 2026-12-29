/**
 * @module stories/responsive-image
 * @description Storybook stories for DecafResponsiveImage in the CSF3 meta pattern.
 * @summary Covers the fixed responsive image with its theme slots, dark mode and the theme
 * override over the local grid asset.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafResponsiveImage } from "./DecafResponsiveImage.js";

const meta = {
  title: "Surfaces/Image/Responsive",
  component: DecafResponsiveImage,
  parameters: { layout: "padded" },
  args: { theme: undefined },
} satisfies Meta<typeof DecafResponsiveImage>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Fixed responsive image.
 */
export const Default: Story = {
  render: (args) => (
    <div className="max-w-xl">
      <DecafResponsiveImage {...args} />
    </div>
  ),
};

/**
 * @description Dark mode responsive image.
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
    <div className="max-w-xl">
      <DecafResponsiveImage {...args} />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { frame: "overflow-hidden rounded-xl" } },
};
