/**
 * @module stories/range
 * @description Storybook stories for DecafRange in the CSF3 meta pattern.
 * @summary Covers the default range through Controls, every size, the value readout, states,
 * dark mode and the theme override. Imports `range.css` for the track gradient and thumbs.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafRange } from "./DecafRange.js";
import "./range.css";

const meta = {
  title: "Form Elements/Range",
  component: DecafRange,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "volume",
    label: "Volume",
    min: 0,
    max: 100,
    step: 1,
    value: 35,
    size: "default",
    showValue: false,
    valueSuffix: "",
    disabled: false,
    required: false,
    hint: "",
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Track height preset",
    },
    showValue: { control: "boolean", description: "Shows the live value readout" },
    disabled: { control: "boolean", description: "Disabled track and thumb" },
    required: { control: "boolean", description: "Required mark on the inline label" },
  },
} satisfies Meta<typeof DecafRange>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default range driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every supported size.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <DecafRange name="small" label="Small" size="small" value={25} />
      <DecafRange name="default" label="Default" size="default" value={50} />
      <DecafRange name="large" label="Large" size="large" value={75} />
    </div>
  ),
};

/**
 * @description Live value readout with suffix.
 */
export const Readout: Story = {
  args: {
    showValue: true,
    valueSuffix: "%",
    value: 40,
  },
};

/**
 * @description Disabled, error and required states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <DecafRange name="required" label="Volume" required value={30} hint="Choose a volume" />
      <DecafRange name="error" label="Error" error hint="Pick a valid value" />
      <DecafRange name="disabled" label="Disabled" disabled value={80} />
    </div>
  ),
};

/**
 * @description Dark mode gallery.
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
  render: () => (
    <div className="flex flex-col gap-6 bg-gray-950 p-4">
      <DecafRange name="dark" label="Volume" value={35} />
      <DecafRange name="dark-disabled" label="Disabled" disabled value={80} />
      <DecafRange name="dark-error" label="Error" error showValue valueSuffix="%" />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { disabled: "cursor-not-allowed bg-gray-100" } },
};
