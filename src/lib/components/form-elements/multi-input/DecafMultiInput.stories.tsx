/**
 * @module stories/multi-input
 * @description Storybook stories for DecafMultiInput in the CSF3 meta pattern.
 * @summary Covers the default repeatable rows, the maxItems cap, the read-only branch, dark
 * mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafMultiInput } from "./DecafMultiInput.js";
import "../error-message/error-message.css";
import "./multi-input.css";

const meta = {
  title: "Form Elements/Multi Input",
  component: DecafMultiInput,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "tags",
    label: "Tags",
    value: ["alpha", "beta"],
    placeholder: "Tag",
    required: false,
    disabled: false,
    ordenable: true,
    maxItems: 5,
    hint: "",
    error: undefined,
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
  },
} satisfies Meta<typeof DecafMultiInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default repeatable input driven by Controls.
 */
export const Default: Story = {};

/**
 * @description States and affordances.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafMultiInput name="s1" label="Required" required value={["one"]} maxItems={3} />
      <DecafMultiInput
        name="s2"
        label="Error"
        error
        value={["one", "two"]}
        hint="Hint stays visible beside the error."
      />
      <DecafMultiInput name="s3" label="Disabled" disabled value={["one", "two"]} />
      <DecafMultiInput name="s4" label="Not ordenable" ordenable={false} value={["one", "two"]} />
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
      <DecafMultiInput name="r1" label="Read-only" value={["alpha", "beta"]} operation="read" />
      <DecafMultiInput name="r2" label="Empty read-only" operation="read" />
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
      <DecafMultiInput name="d1" label="Tags" value={["alpha", "beta"]} maxItems={4} />
      <DecafMultiInput name="d2" label="Error" error value={["alpha"]} hint="Hint text" />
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
