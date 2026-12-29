/**
 * @module stories/progress
 * @description Storybook stories for DecafProgress in the CSF3 meta pattern.
 * @summary Covers the default determinate bar, the indeterminate bar, the empty label, the
 * label positions, the track sizes, the gradient and palette fills, the closing Dark mode
 * story and a per-slot theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafProgress } from "./DecafProgress.js";
import type { ProgressSize } from "./theme.js";

const meta = {
  title: "Primitives/Progress",
  component: DecafProgress,
  parameters: { layout: "padded" },
  args: {
    value: 40,
    max: 100,
    indeterminate: false,
    label: "Upload progress",
    gradient: false,
    palette: [],
    labelPosition: "above",
    size: "default",
    className: "",
    enableDarkMode: true,
    theme: undefined,
  },
  argTypes: {
    value: { control: "number", description: "Current value" },
    max: { control: "number", description: "Upper bound" },
    indeterminate: { control: "boolean", description: "Unknown total progress" },
    label: { control: "text", description: "Visible label above the bar" },
    gradient: { control: "boolean", description: "Two-tone determinate fill" },
    labelPosition: {
      control: "inline-radio",
      options: ["above", "outside", "inside"],
      description: "Percent label placement",
    },
    size: {
      control: "select",
      options: ["small", "default", "medium", "large", "xlarge"],
      description: "Track height",
    },
    enableDarkMode: { control: "boolean", description: "Follow the active palette" },
  },
} satisfies Meta<typeof DecafProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default determinate progress bar driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Animated indeterminate progress bar.
 */
export const Indeterminate: Story = {
  args: { indeterminate: true, ariaLabel: "Loading results", label: undefined },
};

/**
 * @description Progress bar with no visible label and only the accessible name.
 */
export const EmptyLabel: Story = {
  args: { label: undefined, ariaLabel: "Upload progress" },
};

/**
 * @description Determinate bar with the percent label at the end of the row.
 */
export const LabelOutside: Story = {
  args: { labelPosition: "outside", value: 7, max: 10 },
};

/**
 * @description Determinate bar with the percent label centered inside the fill.
 */
export const LabelInside: Story = {
  args: { labelPosition: "inside", gradient: true },
};

const sizes: ProgressSize[] = ["small", "default", "medium", "large", "xlarge"];

/**
 * @description Gallery rendering every track height.
 */
export const Sizes: Story = {
  render: (args) => (
    <div className="space-y-4">
      {sizes.map((size) => (
        <DecafProgress key={size} {...args} size={size} label={`Size ${size}`} />
      ))}
    </div>
  ),
};

/**
 * @description Determinate bar with the two-tone gradient fill.
 */
export const Gradient: Story = {
  args: { gradient: true, labelPosition: "inside" },
};

/**
 * @description Determinate bar coloured by ordered palette rules.
 */
export const Palette: Story = {
  args: {
    value: 40,
    palette: [
      { rule: "< 25", color: "bg-error-500" },
      { rule: "< 50", color: "bg-warning-500" },
      { rule: ">= 50", color: "bg-success-500" },
    ],
  },
};

/**
 * @description Dark mode gallery with an in-canvas theme toggle.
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
  render: (args) => {
    const [dark, setDark] = React.useState(true);
    const toggle = () => {
      setDark((value) => {
        document.documentElement.classList.toggle("dcf-palette-dark", !value);
        return !value;
      });
    };
    return (
      <div className="space-y-4 bg-white p-4 dark:bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        <DecafProgress {...args} value={20} label="Low" />
        <DecafProgress {...args} value={50} label="Half" />
        <DecafProgress {...args} value={80} gradient labelPosition="inside" label="High" />
        <DecafProgress {...args} indeterminate ariaLabel="Indeterminate" />
      </div>
    );
  },
};

/**
 * @description Progress bar with a per-slot theme override.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      base: "rounded-lg border border-gray-200 p-3 dark:border-gray-700",
      track: "relative w-full flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800",
    },
  },
};
