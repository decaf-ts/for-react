/**
 * @module stories/label
 * @description Storybook stories for DecafLabel in the CSF3 meta pattern.
 * @summary Covers the default label through Controls, the required state, projected content,
 * dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafLabel } from "./DecafLabel.js";

const meta = {
  title: "Form Elements/Label",
  component: DecafLabel,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    label: "Username",
    text: "",
    for: "username-input",
    required: false,
    className: "",
    children: undefined,
  },
  argTypes: {
    label: {
      control: "text",
      description: "Label text or translation key rendered inside the label",
    },
    text: {
      control: "text",
      description: "Fallback label text used when label is not set",
    },
    for: {
      control: "text",
      description: "HTML for attribute linking the label to a form control id",
    },
    required: {
      control: "boolean",
      description: "Renders the required asterisk after the label",
    },
    className: {
      control: "text",
      description: "Additional classes appended to the label element",
    },
  },
} satisfies Meta<typeof DecafLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default label driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Required marker rendered after the label text.
 */
export const Required: Story = {
  args: {
    label: "Email Address",
    for: "email-input",
    required: true,
  },
};

/**
 * @description Projected content beside the display label span.
 */
export const ProjectedContent: Story = {
  name: "Projected content",
  args: {
    label: "",
    children: <span className="italic font-semibold">Custom projected label</span>,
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
      <DecafLabel label="Username" for="username-input" />
      <DecafLabel label="Email Address" for="email-input" required />
      <DecafLabel label="Api Key" for="api-key-input" className="uppercase tracking-wide" required />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { required: true, theme: { requiredMark: "text-error-700 ml-1" } },
};
