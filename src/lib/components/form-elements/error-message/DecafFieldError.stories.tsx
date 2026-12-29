/**
 * @module stories/error-message
 * @description Storybook stories for DecafFieldError in the CSF3 meta pattern.
 * @summary Covers the default error through Controls, the empty state, long wrapping content,
 * dark mode and the theme override. Imports `error-message.css` for the ported rule.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafFieldError } from "./DecafFieldError.js";
import "./error-message.css";

const meta = {
  title: "Form Elements/Field Error",
  component: DecafFieldError,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    error: "This field is required",
    errorId: "field-error",
    className: "",
  },
  argTypes: {
    error: {
      control: "text",
      description: "Validation error text; empty hides the component",
    },
    errorId: {
      control: "text",
      description: "DOM id of the alert element referenced by aria-describedby",
    },
    className: {
      control: "text",
      description: "Additional classes appended to the alert wrapper",
    },
  },
} satisfies Meta<typeof DecafFieldError>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default error driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Empty error renders nothing.
 */
export const Empty: Story = {
  args: { error: "" },
};

/**
 * @description Long error message wrapping inside the paragraph.
 */
export const LongContent: Story = {
  name: "Long content",
  args: {
    error:
      "This is a very long validation message that should wrap onto multiple lines instead of overflowing the field container, so the user can read the whole explanation of what went wrong.",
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
      <DecafFieldError error="This field is required" />
      <DecafFieldError error="Username must be lowercase" className="uppercase tracking-wide" />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { text: "text-error-500 text-sm" } },
};
