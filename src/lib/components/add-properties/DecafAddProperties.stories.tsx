/**
 * @module stories/add-properties
 * @description Storybook stories for DecafAddProperties in the CSF3 meta pattern.
 * @summary Covers the default editable properties object, the `readonlyProperties` state,
 * the empty base object, the new-property add and discard flows, the theme override and the
 * dark mode gallery.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafAddProperties } from "./DecafAddProperties.js";
import { addPropertiesTheme } from "./theme.js";

const meta = {
  title: "CRUD/Add Properties",
  component: DecafAddProperties,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    className: "",
    enableDarkMode: true,
    uid: "",
    locale: "",
    refreshing: false,
    inputObject: { name: "Alice", role: "admin" },
    readonlyProperties: ["name"],
    onObjectBuild: fn(),
    onLocaleChange: fn(),
    onRefreshingChange: fn(),
    onListen: fn(),
  },
  argTypes: {
    className: { control: "text", description: "Additional root wrapper classes" },
    enableDarkMode: { control: "boolean", description: "Follows the active palette when enabled" },
    inputObject: { control: "object", description: "Base properties rendered and merged into outputs" },
    readonlyProperties: { control: "object", description: "Property keys that cannot be edited or deleted" },
    uid: { control: "text", description: "Optional root wrapper identifier" },
    locale: { control: "text", description: "Component locale identifier" },
    refreshing: { control: "boolean", description: "Component refresh state" },
  },
} satisfies Meta<typeof DecafAddProperties>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default canvas: all content comes from props, so Controls drive it live.
 */
export const Default: Story = {};

/**
 * @description Keys listed in `readonlyProperties` render read-only with disabled actions.
 */
export const ReadonlyProperties: Story = {
  name: "Readonly properties",
  args: {
    inputObject: { id: "42", name: "Alice", role: "admin" },
    readonlyProperties: ["id", "name"],
  },
};

/**
 * @description Empty base object: only the new-property row renders.
 */
export const Empty: Story = {
  name: "Empty",
  args: {
    inputObject: {},
    readonlyProperties: [],
  },
};

/**
 * @description New-property flow: typing a name reveals the add and discard actions; adding
 * emits the merged object and appends the new row.
 */
export const AddProperty: Story = {
  name: "Add property",
  args: {
    inputObject: { name: "Alice" },
    readonlyProperties: [],
  },
};

/**
 * @description Discard the draft from the new-property row, leaving existing rows untouched.
 */
export const DiscardDraft: Story = {
  name: "Discard draft",
  args: {
    inputObject: { name: "Alice" },
    readonlyProperties: [],
  },
};

/**
 * @description Theme override replacing the root slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: { root: `${addPropertiesTheme.root} shadow-sm` },
  },
};

/**
 * @description Dark mode gallery.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <div className="dcf-palette-dark rounded-md bg-gray-900 p-6">
      <div className="space-y-5">
        <DecafAddProperties
          inputObject={{ name: "Alice", role: "admin" }}
          readonlyProperties={["name"]}
          onObjectBuild={fn()}
        />
        <DecafAddProperties inputObject={{}} onObjectBuild={fn()} />
      </div>
    </div>
  ),
};
