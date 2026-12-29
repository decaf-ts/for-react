/**
 * @module stories/select
 * @description Storybook stories for DecafSelect in the CSF3 meta pattern.
 * @summary Covers the default combobox, the Ionic branch, states, the read-only branch, dark mode
 * and the theme override. Imports the shared error stylesheet for the rendered error message.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafSelect } from "./DecafSelect.js";
import "../error-message/error-message.css";

const OPTIONS = [
  { value: "us", text: "United States" },
  { value: "br", text: "Brazil" },
  { value: "pt", text: "Portugal" },
];

const MANY = Array.from({ length: 12 }, (_, index) => ({
  value: `v${index}`,
  text: `Option ${index + 1}`,
}));

const meta = {
  title: "Form Elements/Select",
  component: DecafSelect,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "country",
    label: "Country",
    options: OPTIONS,
    value: "br",
    placeholder: "Select a country",
    required: false,
    disabled: false,
    readonly: false,
    native: true,
    controlled: false,
    interface: "popover",
    clearInput: false,
    disableClear: false,
    hint: "",
    error: undefined,
    success: undefined,
    onValueChange: fn(),
    onChange: fn(),
    onOpen: fn(),
    onCancel: fn(),
    onDismiss: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    native: { control: "boolean", description: "Custom combobox or Ionic IonSelect" },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disabled state" },
    readonly: { control: "boolean", description: "Read-only branch" },
  },
} satisfies Meta<typeof DecafSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default combobox driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every branch state.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafSelect name="s1" label="Required" options={OPTIONS} required />
      <DecafSelect
        name="s2"
        label="Error"
        options={OPTIONS}
        error
        hint="Hint stays visible beside the error."
      />
      <DecafSelect name="s3" label="Disabled" options={OPTIONS} disabled value="br" />
      <DecafSelect name="s4" label="Searchable" options={MANY} />
    </div>
  ),
};

/**
 * @description Ionic select branch.
 */
export const Ionic: Story = {
  name: "Ionic select",
  args: { native: false, name: "ionic-country" },
};

/**
 * @description Read-only branch.
 */
export const Readonly: Story = {
  name: "Read-only",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafSelect name="r1" label="Read-only" options={OPTIONS} value="br" operation="read" />
      <DecafSelect name="r2" label="Empty read-only" options={OPTIONS} operation="read" />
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
      <DecafSelect name="d1" label="Country" options={OPTIONS} value="br" />
      <DecafSelect name="d2" label="Error" options={OPTIONS} error hint="Hint text" />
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
