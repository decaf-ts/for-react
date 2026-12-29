/**
 * @module stories/spinner
 * @description Storybook stories for DecafSpinner in the CSF3 meta pattern.
 * @summary Covers the default spinner through Controls, the semantic color palette, the three
 * spinner designs, the paused state with a custom duration, the size and stroke options and
 * the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafSpinner } from "./DecafSpinner.js";
import type { ElementColor } from "../../shared/types.js";

const meta = {
  title: "Primitives/Spinner",
  component: DecafSpinner,
  parameters: { layout: "centered" },
  args: {
    name: "crescent",
    color: "primary",
    duration: undefined,
    paused: false,
    label: undefined,
    stroke: 2,
    enableDarkMode: true,
    className: "",
    theme: undefined,
  },
  argTypes: {
    name: {
      control: "select",
      options: ["crescent", "dots", "pulse"],
      description: "Spinner design to render",
    },
    color: { control: "text", description: "Semantic palette color" },
    duration: { control: "number", description: "Animation duration in ms" },
    paused: { control: "boolean", description: "Pause the animation" },
    size: { control: "text", description: "'small' | 'default' | 'large' | number" },
    stroke: { control: "number", description: "Crescent stroke width and dot radius" },
    label: { control: "text", description: "Screen-reader announcement" },
  },
} satisfies Meta<typeof DecafSpinner>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default crescent spinner driven by Controls.
 */
export const Default: Story = {};

const colors: ElementColor[] = [
  "transparent",
  "default",
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "info",
  "danger",
  "light",
  "medium",
  "dark",
  "error",
];

/**
 * @description Gallery rendering every semantic color from the spinner theme.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {colors
        .filter((color) => color !== "transparent")
        .map((color) => (
          <DecafSpinner key={color} color={color} label={color} />
        ))}
    </div>
  ),
};

/**
 * @description Gallery rendering the three spinner designs side by side.
 */
export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      <DecafSpinner name="crescent" label="Crescent" />
      <DecafSpinner name="dots" label="Dots" />
      <DecafSpinner name="pulse" label="Pulse" />
    </div>
  ),
};

/**
 * @description Spinner with a custom duration and the paused state.
 */
export const Paused: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      <DecafSpinner name="crescent" duration={2000} label="Two second crescent" />
      <DecafSpinner name="crescent" duration={2000} paused label="Paused crescent" />
      <DecafSpinner name="dots" duration={1200} label="Dots" />
    </div>
  ),
};

/**
 * @description Gallery rendering the named sizes, a pixel size and two strokes.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <DecafSpinner size="small" label="Small" />
      <DecafSpinner size="default" label="Default" />
      <DecafSpinner size="large" label="Large" />
      <DecafSpinner size={40} label="40 pixels" />
      <DecafSpinner stroke={1} label="Thin stroke" />
      <DecafSpinner stroke={4} label="Thick stroke" />
    </div>
  ),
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
  render: () => {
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
        <div className="flex flex-wrap items-center gap-4">
          <DecafSpinner name="crescent" color="primary" label="Primary crescent" />
          <DecafSpinner name="dots" color="success" label="Success dots" />
          <DecafSpinner name="pulse" color="warning" label="Warning pulse" />
          <DecafSpinner name="crescent" color="light" label="Light crescent" />
          <DecafSpinner name="crescent" color="dark" label="Dark crescent" />
        </div>
      </div>
    );
  },
};

/**
 * @description Spinner with a per-slot theme override.
 */
export const ThemeOverride: Story = {
  args: {
    theme: { base: "rounded-full bg-gray-100 p-2 dark:bg-gray-800" },
  },
};
