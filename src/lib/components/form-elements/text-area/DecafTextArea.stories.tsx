/**
 * @module stories/text-area
 * @description Storybook stories for DecafTextArea in the CSF3 meta pattern.
 * @summary Covers the default text area through Controls, sizing, states, the read-only
 * branch, dark mode and the theme override. Imports the shared error stylesheet.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTextArea } from "./DecafTextArea.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/Text Area",
  component: DecafTextArea,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "bio",
    label: "Bio",
    placeholder: "Tell us about yourself",
    rows: 3,
    required: false,
    disabled: false,
    readonly: false,
    spellcheck: false,
    inputmode: "text",
    value: "",
    hint: "",
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    rows: { control: "number", description: "Visible text lines" },
    cols: { control: "number", description: "Visible text columns" },
    autoGrow: { control: "boolean", description: "Declared flag; no template effect" },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disabled state classes" },
    readonly: { control: "boolean", description: "Read-only branch" },
  },
} satisfies Meta<typeof DecafTextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default text area driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Rows and columns sizing.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafTextArea name="small" label="Rows 2" rows={2} />
      <DecafTextArea name="default" label="Rows 3" rows={3} />
      <DecafTextArea name="large" label="Rows 5 cols 40" rows={5} cols={40} />
    </div>
  ),
};

/**
 * @description Read-only branch preserving line breaks.
 */
export const Readonly: Story = {
  name: "Read-only",
  args: {
    name: "readonly-bio",
    label: "Bio",
    operation: "read",
    value: "First line\nSecond line",
  },
};

/**
 * @description Validation states, hint and disabled.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafTextArea name="required" label="Required" required hint="This hint stays visible." />
      <DecafTextArea name="error" label="Error" error hint="Hint text" />
      <DecafTextArea name="disabled" label="Disabled" disabled value="Locked value" />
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
    <div className="flex flex-col gap-4 bg-gray-950 p-4">
      <DecafTextArea name="dark" label="Bio" placeholder="Tell us about yourself" />
      <DecafTextArea name="dark-error" label="Error" error hint="Hint text" />
      <DecafTextArea name="dark-disabled" label="Disabled" disabled value="Locked" />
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
