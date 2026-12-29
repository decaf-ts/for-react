/**
 * @module stories/radio
 * @description Storybook stories for DecafRadio in the CSF3 meta pattern.
 * @summary Covers the default radio group through Controls, the color, size, mode, label
 * placement, justify and alignment galleries, the state gallery, the options group variations,
 * the single-box branch, dark mode and the theme override. Imports `radio.css`.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafRadio } from "./DecafRadio.js";
import "../error-message/error-message.css";
import "./radio.css";

const radioOptions = [
  { value: "1", text: "Option 1" },
  { value: "2", text: "Option 2" },
];

const meta = {
  title: "Form Elements/Radio",
  component: DecafRadio,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    label: "Radio Button",
    name: "radio-default",
    options: radioOptions,
    value: "1",
    size: "md",
    color: "blue",
    mode: "default",
    labelPlacement: "end",
    justify: "start",
    alignment: "center",
    allowEmptySelection: false,
    required: false,
    disabled: false,
    readonly: false,
    error: false,
    hint: "",
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    label: { control: "text", description: "Group label or single radio label" },
    name: { control: "text", description: "Native radio-group name" },
    options: {
      control: "object",
      description: "Renders the options group when non-empty",
    },
    size: {
      control: "radio",
      options: ["md", "sm"],
      description: "Control and text size preset",
    },
    mode: {
      control: "radio",
      options: ["default", "checkbox", "switcher"],
      description: "Visual mode of the drawn control",
    },
    color: {
      control: "radio",
      options: ["blue", "gray"],
      description: "Active palette of the control ring and dot",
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
    allowEmptySelection: {
      control: "boolean",
      description: "Clicking the selected option deselects it",
    },
    required: { control: "boolean", description: "Renders the required marker" },
    disabled: { control: "boolean", description: "Disables the controls" },
    readonly: { control: "boolean", description: "Renders the read-only branch" },
    error: { control: "boolean", description: "Applies the error hint palette" },
    hint: { control: "text", description: "Helper text under the group" },
  },
} satisfies Meta<typeof DecafRadio>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default radio group driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Color gallery.
 */
export const Colors: Story = {
  name: "Colors",
  render: () => (
    <div className="flex flex-wrap items-center gap-8">
      <DecafRadio name="colors-blue-off" label="Blue, unchecked" options={radioOptions} color="blue" />
      <DecafRadio name="colors-blue-on" label="Blue, checked" options={radioOptions} color="blue" value="1" />
      <DecafRadio name="colors-gray-off" label="Gray, unchecked" options={radioOptions} color="gray" />
      <DecafRadio name="colors-gray-on" label="Gray, checked" options={radioOptions} color="gray" value="1" />
    </div>
  ),
};

/**
 * @description Size gallery.
 */
export const Sizes: Story = {
  name: "Sizes",
  render: () => (
    <div className="flex flex-wrap items-center gap-8">
      <DecafRadio name="sizes-md" label="Medium (default)" options={radioOptions} size="md" value="1" />
      <DecafRadio name="sizes-sm" label="Small" options={radioOptions} size="sm" value="1" />
    </div>
  ),
};

/**
 * @description Mode gallery: default radio circle, checkbox box and switcher toggle.
 */
export const Mode: Story = {
  name: "Mode",
  render: () => (
    <div className="space-y-4">
      <DecafRadio name="mode-default" label="Default (radio circle)" options={radioOptions} mode="default" value="1" />
      <DecafRadio name="mode-checkbox" label="Checkbox box appearance" options={radioOptions} mode="checkbox" value="1" />
      <DecafRadio name="mode-switcher" label="Switcher appearance" options={radioOptions} mode="switcher" value="1" />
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
      <DecafRadio name="placement-end" label="End (default)" options={radioOptions} labelPlacement="end" value="1" />
      <DecafRadio name="placement-start" label="Start" options={radioOptions} labelPlacement="start" value="1" />
      <DecafRadio name="placement-fixed" label="Fixed-width label" options={radioOptions} labelPlacement="fixed" value="1" />
      <DecafRadio name="placement-stacked" label="Stacked above" options={radioOptions} labelPlacement="stacked" value="1" />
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
      <DecafRadio name="justify-start" label="Justify start" options={radioOptions} justify="start" />
      <DecafRadio name="justify-end" label="Justify end" options={radioOptions} justify="end" />
      <DecafRadio name="justify-between" label="Space between" options={radioOptions} justify="space-between" />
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
      <DecafRadio name="align-start" label="Align start with a label long enough to wrap onto a second line" options={radioOptions} alignment="start" />
      <DecafRadio name="align-center" label="Align center with a label long enough to wrap onto a second line" options={radioOptions} alignment="center" />
      <DecafRadio name="align-end" label="Align end with a label long enough to wrap onto a second line" options={radioOptions} alignment="end" />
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
      <DecafRadio name="state-checked" label="Checked" options={radioOptions} value="1" />
      <DecafRadio name="state-disabled" label="Disabled" options={radioOptions} disabled />
      <DecafRadio name="state-readonly" label="Read only" options={radioOptions} value="2" readonly />
      <DecafRadio name="state-error" label="Error" options={radioOptions} error hint="This field is invalid" />
      <DecafRadio name="state-required" label="Required" options={radioOptions} required />
      <DecafRadio name="state-hint" label="With helper text" options={radioOptions} helperText="Useful explanation" />
    </div>
  ),
};

/**
 * @description Options group variations with a disabled option and the empty-selection guard.
 */
export const OptionsGroup: Story = {
  name: "Options group",
  render: () => (
    <div className="space-y-6">
      <DecafRadio
        name="group-disabled-option"
        label="With disabled option"
        options={[
          { value: "a", text: "Available option" },
          { value: "b", text: "Unavailable option", disabled: true },
        ]}
        value="a"
        hint="One option cannot be picked"
      />
      <DecafRadio
        name="group-empty-selection"
        label="Deselect allowed"
        options={[{ value: "a", text: "Click me twice to clear" }]}
        value="a"
        allowEmptySelection
      />
    </div>
  ),
};

/**
 * @description Single radio branch (no options) bound to checked.
 */
export const SingleBox: Story = {
  name: "Single box",
  render: () => (
    <div className="space-y-4">
      <DecafRadio name="single-checked" label="Standalone radio, checked" checked />
      <DecafRadio name="single-unchecked" label="Standalone radio, unchecked" hint="blur and focus events fire from this branch" />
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
        <DecafRadio name="dark-blue-on" label="Blue checked" options={radioOptions} color="blue" value="1" />
        <DecafRadio name="dark-gray-on" label="Gray checked" options={radioOptions} color="gray" value="1" />
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <DecafRadio name="dark-md" label="Medium" options={radioOptions} size="md" value="1" />
        <DecafRadio name="dark-sm" label="Small" options={radioOptions} size="sm" value="1" />
      </div>
      <DecafRadio name="dark-readonly" label="Read only" options={radioOptions} value="2" readonly />
      <DecafRadio name="dark-single" label="Standalone radio, checked" checked />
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
