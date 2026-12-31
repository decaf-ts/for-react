/**
 * @module stories/skeleton
 * @description Storybook stories for DecafSkeleton in the CSF3 meta pattern.
 * @summary Covers the default text skeleton through Controls, every shape, the line count,
 * dimensions, animation toggle, dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafSkeleton } from "./DecafSkeleton.js";

const meta = {
  title: "Primitives/Skeleton",
  component: DecafSkeleton,
  parameters: { layout: "padded" },
  args: {
    shape: "text",
    lines: 1,
    animated: true,
    enableDarkMode: true,
  },
  argTypes: {
    shape: {
      control: "inline-radio",
      options: ["text", "rect", "circle"],
      description: "Placeholder shape",
    },
    lines: { control: "number", description: "Number of text lines" },
    width: { control: "text", description: "CSS length or pixel width" },
    height: { control: "text", description: "CSS length or pixel height" },
    animated: { control: "boolean", description: "Pulse animation toggle" },
    label: { control: "text", description: "Screen-reader loading label" },
  },
} satisfies Meta<typeof DecafSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default text skeleton driven by Controls. */
export const Default: Story = {};

/** @description Mixed skeleton gallery with text lines, rectangle and circle shapes. */
export const Shapes: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <DecafSkeleton {...args} shape="text" lines={3} />
      <DecafSkeleton {...args} shape="rect" height={96} />
      <DecafSkeleton {...args} shape="circle" />
    </div>
  ),
};

/** @description Non-animated skeleton for static placeholders. */
export const Static: Story = {
  args: { shape: "text", lines: 2, animated: false },
};

/** @description Circle skeleton with explicit pixel dimensions. */
export const Circle: Story = {
  args: { shape: "circle", width: 48, height: 48 },
};

/** @description Dark mode variant. */
export const DarkMode: Story = {
  args: { shape: "rect", height: 64 },
  parameters: { backgrounds: { default: "dark" } },
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark bg-gray-900 p-6">
        <Story />
      </div>
    ),
  ],
};

/** @description Theme override on the wrapper and fill slots. */
export const ThemeOverride: Story = {
  args: {
    shape: "rect",
    height: 64,
    theme: {
      wrapper: "flex flex-col gap-2 w-64",
      fill: "bg-primary-200 dark:bg-primary-800",
    },
  },
};
