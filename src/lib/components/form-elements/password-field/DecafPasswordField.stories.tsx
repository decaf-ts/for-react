/**
 * @module stories/password-field
 * @description Storybook stories for DecafPasswordField in the CSF3 meta pattern.
 * @summary Covers the default masked password through Controls, the visibility toggle states,
 * the read-only branch, disabled state, hints/error, dark mode and the theme override.
 * Imports the shared error stylesheet for the rendered error message.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafPasswordField } from "./DecafPasswordField.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/Password Field",
  component: DecafPasswordField,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "password",
    label: "Password",
    placeholder: "Your password",
    required: false,
    disabled: false,
    readonly: false,
    showToggle: true,
    size: "default",
    autocomplete: "current-password",
    value: "",
    hint: "",
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    showToggle: { control: "boolean", description: "Shows the eye/eye-off toggle" },
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Control height and font size preset",
    },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disabled state classes" },
    readonly: { control: "boolean", description: "Masked read-only branch" },
  },
} satisfies Meta<typeof DecafPasswordField>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default password field driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Visibility toggle toggles the masked and plain states.
 */
export const ToggleStates: Story = {
  name: "Toggle states",
  render: () => {
    const States = () => {
      const [visible, setVisible] = React.useState(false);
      return (
        <div className="flex flex-col gap-4">
          <DecafPasswordField
            name="toggle-demo"
            label="Password"
            value="Secret123!"
            showToggle
          />
          <button
            type="button"
            className="rounded border border-gray-300 px-3 py-1 text-gray-700 dark:border-gray-600 dark:text-gray-200"
            onClick={() => setVisible(!visible)}
          >
            {visible ? "Hide value preview" : "Show value preview"}
          </button>
          {visible ? <span className="text-sm">Secret123!</span> : null}
        </div>
      );
    };
    return <States />;
  },
};

/**
 * @description Read-only masked branch.
 */
export const Readonly: Story = {
  name: "Read-only",
  args: {
    name: "readonly-password",
    label: "Password",
    value: "Secret123!",
    readonly: true,
  },
};

/**
 * @description Error, hint and disabled states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafPasswordField
        name="error"
        label="Password"
        error
        hint="Minimum 8 characters"
      />
      <DecafPasswordField name="disabled" label="Disabled" disabled value="Secret123!" />
      <DecafPasswordField
        name="no-toggle"
        label="No toggle"
        showToggle={false}
        value="Secret123!"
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
    <div className="flex flex-col gap-4 bg-gray-950 p-4">
      <DecafPasswordField name="dark" label="Password" placeholder="Your password" />
      <DecafPasswordField name="dark-error" label="Error" error hint="Hint text" />
      <DecafPasswordField name="dark-disabled" label="Disabled" disabled value="Secret123!" />
      <DecafPasswordField name="dark-readonly" label="Read-only" value="Secret123!" readonly />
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
