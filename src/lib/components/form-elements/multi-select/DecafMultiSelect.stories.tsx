/**
 * @module stories/multi-select
 * @description Storybook stories for DecafMultiSelect in the CSF3 meta pattern.
 * @summary Covers the default selection, states, the read-only branch, dark mode and the theme
 * override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafMultiSelect } from "./DecafMultiSelect.js";
import "../error-message/error-message.css";

const OPTIONS = [
  { value: "a", text: "Alpha" },
  { value: "b", text: "Beta" },
  { value: "c", text: "Gamma" },
];

const MANY = Array.from({ length: 8 }, (_, index) => ({
  value: `v${index}`,
  text: `Option ${index + 1}`,
}));

const meta = {
  title: "Form Elements/Multi Select",
  component: DecafMultiSelect,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "tags",
    label: "Tags",
    options: OPTIONS,
    selected: ["a"],
    placeholder: "Select tags",
    required: false,
    disabled: false,
    readonly: false,
    hint: "",
    error: undefined,
    onSelectedChange: fn(),
    onValueChange: fn(),
    onSelectionChange: fn(),
    onOpen: fn(),
    onDismiss: fn(),
  },
} satisfies Meta<typeof DecafMultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default multi-select driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every branch state.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafMultiSelect name="s1" label="Required" options={OPTIONS} required />
      <DecafMultiSelect
        name="s2"
        label="Error"
        options={OPTIONS}
        error
        hint="Hint stays visible beside the error."
      />
      <DecafMultiSelect name="s3" label="Disabled" options={OPTIONS} disabled selected={["a"]} />
      <DecafMultiSelect name="s4" label="Searchable" options={MANY} />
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
      <DecafMultiSelect name="r1" label="Read-only" options={OPTIONS} selected={["a", "b"]} operation="read" />
      <DecafMultiSelect name="r2" label="Empty read-only" options={OPTIONS} operation="read" />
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
      <DecafMultiSelect name="d1" label="Tags" options={OPTIONS} selected={["a", "b"]} />
      <DecafMultiSelect name="d2" label="Error" options={OPTIONS} error hint="Hint text" />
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
