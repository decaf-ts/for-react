/**
 * @module stories/checkbox
 * @description Storybook stories for DecafCheckbox in the CSF3 meta pattern.
 * @summary Covers the default checkbox through Controls, the color, label placement, justify and
 * alignment galleries, the switch gallery, the state gallery, the options group, dark mode and
 * the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafCheckbox } from "./DecafCheckbox.js";
import "../error-message/error-message.css";

const groupOptions = [
  { value: "email", text: "Email notification" },
  { value: "sms", text: "SMS notification" },
  { value: "push", text: "Push notification" },
];

const meta = {
  title: "Form Elements/Checkbox",
  component: DecafCheckbox,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    label: "Check me",
    name: "agree",
    checked: false,
    indeterminate: false,
    switcher: false,
    color: "blue",
    labelPlacement: "end",
    justify: "start",
    alignment: "center",
    required: false,
    disabled: false,
    readonly: false,
    error: false,
    hint: "",
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    label: { control: "text", description: "Label rendered beside the control" },
    checked: { control: "boolean", description: "Checked state" },
    indeterminate: { control: "boolean", description: "Draws the minus mark" },
    switcher: { control: "boolean", description: "Render the switch appearance" },
    color: {
      control: "radio",
      options: ["blue", "gray"],
      description: "Active palette",
    },
    labelPlacement: {
      control: "radio",
      options: ["start", "end", "fixed", "stacked"],
      description: "Where the label sits relative to the control",
    },
    justify: {
      control: "radio",
      options: ["start", "end", "space-between"],
      description: "Main-axis distribution of the control row",
    },
    alignment: {
      control: "radio",
      options: ["start", "center", "end"],
      description: "Cross-axis alignment of the control row",
    },
    options: {
      control: "object",
      description: "Renders the group form when non-empty",
    },
    required: { control: "boolean", description: "Renders the required marker" },
    disabled: { control: "boolean", description: "Disables the control" },
    readonly: { control: "boolean", description: "Renders the read-only badge" },
    error: { control: "boolean", description: "Applies the error hint palette" },
    hint: { control: "text", description: "Helper text under the control" },
  },
} satisfies Meta<typeof DecafCheckbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default checkbox driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Color gallery on the checked box palette.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      <DecafCheckbox name="c-blue-checked" label="Blue checked" color="blue" checked />
      <DecafCheckbox name="c-gray-checked" label="Gray checked" color="gray" checked />
      <DecafCheckbox name="c-blue-unchecked" label="Blue unchecked" color="blue" />
      <DecafCheckbox name="c-gray-unchecked" label="Gray unchecked" color="gray" />
    </div>
  ),
};

/**
 * @description Label placement gallery.
 */
export const LabelPlacement: Story = {
  name: "Label placement",
  render: () => (
    <div className="space-y-4">
      <DecafCheckbox name="lp-end" label="End (default)" labelPlacement="end" />
      <DecafCheckbox name="lp-start" label="Start" labelPlacement="start" />
      <DecafCheckbox name="lp-fixed" label="Fixed-width label" labelPlacement="fixed" />
      <DecafCheckbox name="lp-stacked" label="Stacked above" labelPlacement="stacked" />
    </div>
  ),
};

/**
 * @description Justify gallery.
 */
export const Justify: Story = {
  name: "Justify",
  render: () => (
    <div className="w-80 space-y-4">
      <DecafCheckbox name="j-start" label="Justify start" justify="start" />
      <DecafCheckbox name="j-end" label="Justify end" justify="end" />
      <DecafCheckbox name="j-between" label="Space between" justify="space-between" />
    </div>
  ),
};

/**
 * @description Alignment gallery.
 */
export const Alignment: Story = {
  name: "Alignment",
  render: () => (
    <div className="space-y-4">
      <DecafCheckbox name="a-start" label="Align start with a label long enough to wrap onto a second line" alignment="start" />
      <DecafCheckbox name="a-center" label="Align center with a label long enough to wrap onto a second line" alignment="center" />
      <DecafCheckbox name="a-end" label="Align end with a label long enough to wrap onto a second line" alignment="end" />
    </div>
  ),
};

/**
 * @description Switch appearance gallery.
 */
export const Switches: Story = {
  name: "Switches",
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      <DecafCheckbox name="s-blue-off" label="Blue off" switcher />
      <DecafCheckbox name="s-blue-on" label="Blue on" switcher checked />
      <DecafCheckbox name="s-gray-off" label="Gray off" switcher color="gray" />
      <DecafCheckbox name="s-gray-on" label="Gray on" switcher color="gray" checked />
      <DecafCheckbox name="s-disabled" label="Disabled" switcher checked disabled />
    </div>
  ),
};

/**
 * @description State gallery.
 */
export const States: Story = {
  name: "States",
  render: () => (
    <div className="space-y-4">
      <DecafCheckbox name="st-disabled" label="Disabled" disabled />
      <DecafCheckbox name="st-error" label="Error" error hint="This field is invalid" />
      <DecafCheckbox name="st-ro-on" label="Read only, checked" checked readonly />
      <DecafCheckbox name="st-ro-off" label="Read only, unchecked" readonly />
      <DecafCheckbox name="st-ro-switch" label="Read-only switch" switcher checked readonly />
      <DecafCheckbox name="st-indeterminate" label="Indeterminate" checked indeterminate />
      <DecafCheckbox name="st-required" label="Required" required />
      <DecafCheckbox name="st-helper" label="With helper text" helperText="Useful explanation" />
    </div>
  ),
};

/**
 * @description Options group variations.
 */
export const OptionsGroup: Story = {
  name: "Options group",
  render: () => (
    <div className="space-y-6">
      <DecafCheckbox
        name="og-channels"
        label="Notification channels"
        options={groupOptions}
        value={["email"]}
      />
      <DecafCheckbox
        name="og-disabled"
        label="With disabled option"
        options={[
          { value: "a", text: "Available option" },
          { value: "b", text: "Unavailable option", disabled: true },
          { value: "c", text: "Another available option" },
        ]}
        hint="One option cannot be picked"
      />
      <DecafCheckbox
        name="og-required"
        label="Required group"
        options={groupOptions}
        required
      />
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
    <div className="space-y-6 bg-gray-950 p-4">
      <div className="flex flex-wrap items-center gap-6">
        <DecafCheckbox name="dark-blue" label="Blue checked" checked />
        <DecafCheckbox name="dark-gray" label="Gray checked" color="gray" checked />
        <DecafCheckbox name="dark-indeterminate" label="Indeterminate" checked indeterminate />
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <DecafCheckbox name="dark-switch-on" label="Blue on" switcher checked />
        <DecafCheckbox name="dark-switch-off" label="Blue off" switcher />
        <DecafCheckbox name="dark-switch-gray" label="Gray on" switcher color="gray" checked />
      </div>
      <DecafCheckbox
        name="dark-group"
        label="Notification channels"
        options={groupOptions}
        value={["push"]}
      />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { group: "flex flex-col gap-2" } },
};
