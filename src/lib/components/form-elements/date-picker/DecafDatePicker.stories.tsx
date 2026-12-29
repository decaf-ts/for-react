/**
 * @module stories/date-picker
 * @description Storybook stories for DecafDatePicker in the CSF3 meta pattern.
 * @summary Covers the default picker, the modes, states, the read-only branch, dark mode and the
 * theme override. Imports the Flatpickr vendor stylesheet required by the picker.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import "flatpickr/dist/flatpickr.min.css";
import { DecafDatePicker } from "./DecafDatePicker.js";
import "../error-message/error-message.css";
import "./date-picker.css";

const meta = {
  title: "Form Elements/Date Picker",
  component: DecafDatePicker,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "dob",
    label: "Date of birth",
    mode: "single",
    value: "2024-06-15",
    placeholder: "Pick a date",
    required: false,
    disabled: false,
    readonly: false,
    clearInput: false,
    disableClear: false,
    hint: "",
    error: undefined,
    onValueChange: fn(),
    onChange: fn(),
    onDateChange: fn(),
  },
  argTypes: {
    mode: {
      control: "inline-radio",
      options: ["single", "multiple", "range", "time"],
      description: "Flatpickr selection mode",
    },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disabled state" },
    readonly: { control: "boolean", description: "Read-only branch" },
  },
} satisfies Meta<typeof DecafDatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default date picker driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Selection modes.
 */
export const Modes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafDatePicker name="m1" label="Single" mode="single" />
      <DecafDatePicker name="m2" label="Multiple" mode="multiple" />
      <DecafDatePicker name="m3" label="Range" mode="range" />
      <DecafDatePicker name="m4" label="Time mode" mode="time" />
    </div>
  ),
};

/**
 * @description Error, required and disabled states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafDatePicker name="s1" label="Required" required />
      <DecafDatePicker
        name="s2"
        label="Error"
        value="2024-06-15"
        error
        hint="Hint stays visible beside the error."
      />
      <DecafDatePicker name="s3" label="Disabled" value="2024-06-15" disabled />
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
      <DecafDatePicker
        name="r1"
        label="Read-only"
        value="2024-06-15"
        operation="read"
      />
      <DecafDatePicker name="r2" label="Empty read-only" operation="read" />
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
      <DecafDatePicker name="d1" label="Date of birth" value="2024-06-15" />
      <DecafDatePicker name="d2" label="Error" error hint="Hint text" />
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
