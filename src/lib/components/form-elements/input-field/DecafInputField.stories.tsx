/**
 * @module stories/input-field
 * @description Storybook stories for DecafInputField in the CSF3 meta pattern.
 * @summary Covers the default input through Controls, every size, the validation states, the
 * read-only branch, the clear button of the picker types, hints, dark mode and the theme
 * override. Imports the shared error stylesheet for the rendered error message.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafInputField } from "./DecafInputField.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/Input Field",
  component: DecafInputField,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "email",
    type: "text",
    label: "Email",
    placeholder: "you@example.com",
    required: false,
    disabled: false,
    readonly: false,
    size: "default",
    value: "",
    hint: "",
    error: undefined,
    success: undefined,
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    type: {
      control: "select",
      options: [
        "text",
        "number",
        "email",
        "tel",
        "url",
        "search",
        "date",
        "time",
        "datetime-local",
        "month",
        "week",
        "password",
      ],
      description: "Native input type; date/time picker types keep the clear button",
    },
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Control height and font size preset",
    },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disabled state classes" },
    readonly: { control: "boolean", description: "Read-only branch" },
  },
} satisfies Meta<typeof DecafInputField>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default input field driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every supported size.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafInputField name="small" label="Small" size="small" />
      <DecafInputField name="default" label="Default" size="default" />
      <DecafInputField name="large" label="Large" size="large" />
    </div>
  ),
};

/**
 * @description Validation states and hints.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafInputField
        name="required"
        label="Required"
        required
        hint="This field accepts the required announcement."
      />
      <DecafInputField
        name="error"
        label="Error"
        error
        hint="Hint stays visible beside the error."
      />
      <DecafInputField name="disabled" label="Disabled" disabled value="Locked value" />
    </div>
  ),
};

/**
 * @description Read-only branch for text and password types.
 */
export const Readonly: Story = {
  name: "Read-only",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafInputField name="readonly" label="Read-only" value="Display value" operation="read" />
      <DecafInputField
        name="readonly-password"
        label="Read-only password"
        type="password"
        value="secret"
        operation="read"
      />
      <DecafInputField name="readonly-empty" label="Empty read-only" operation="read" />
    </div>
  ),
};

/**
 * @description Clear button on the browser date and time picker types.
 */
export const ClearButton: Story = {
  name: "Clear button",
  args: {
    name: "birthday",
    type: "date",
    label: "Birthday",
    value: "2026-12-29",
  },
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
    <div className="flex flex-col gap-4 bg-gray-950 p-4">
      <DecafInputField name="dark" label="Email" placeholder="you@example.com" />
      <DecafInputField name="dark-error" label="Error" error hint="Hint text" />
      <DecafInputField name="dark-disabled" label="Disabled" disabled value="Locked" />
      <DecafInputField name="dark-date" label="Birthday" type="date" value="2026-12-29" />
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
