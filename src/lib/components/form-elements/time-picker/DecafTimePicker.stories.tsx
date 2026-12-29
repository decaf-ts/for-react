/**
 * @module stories/time-picker
 * @description Storybook stories for DecafTimePicker in the CSF3 meta pattern.
 * @summary Covers the default time picker, states, the read-only branch, dark mode and the
 * theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTimePicker } from "./DecafTimePicker.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/Time Picker",
  component: DecafTimePicker,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "start",
    label: "Start time",
    defaultTime: "09:00",
    placeholder: "Pick a time",
    required: false,
    disabled: false,
    readonly: false,
    clearInput: false,
    disableClear: false,
    hint: "",
    error: undefined,
    onValueChange: fn(),
    onChange: fn(),
    onTimeChange: fn(),
  },
} satisfies Meta<typeof DecafTimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default time picker driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Error, required and disabled states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafTimePicker name="s1" label="Required" required />
      <DecafTimePicker
        name="s2"
        label="Error"
        value="09:30"
        error
        hint="Hint stays visible beside the error."
      />
      <DecafTimePicker name="s3" label="Disabled" value="09:30" disabled />
    </div>
  ),
};

/**
 * @description Read-only branch.
 */
export const Readonly: Story = {
  name: "Read-only",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafTimePicker
        name="r1"
        label="Read-only"
        value="09:30"
        operation="read"
      />
      <DecafTimePicker name="r2" label="Empty read-only" operation="read" />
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
    <div
      className="flex flex-col gap-4 p-4"
      style={{ backgroundColor: "#030712", minHeight: "100vh" }}
    >
      <DecafTimePicker name="d1" label="Start time" value="09:30" />
      <DecafTimePicker name="d2" label="Error" error hint="Hint text" />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { hint: "mt-1 text-xs text-gray-500" } },
};
