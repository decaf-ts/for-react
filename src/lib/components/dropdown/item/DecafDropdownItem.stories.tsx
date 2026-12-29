/**
 * @module stories/dropdown-item
 * @description Storybook stories for DecafDropdownItem in the CSF3 meta pattern.
 * @summary Covers the plain menuitem, the checked radio item, disabled, icon-only, style
 * variants, dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafDropdownItem } from "./DecafDropdownItem.js";
import { DecafIcon } from "../../icon/DecafIcon.js";

const meta = {
  title: "Layout/Dropdown Item",
  component: DecafDropdownItem,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    disabled: false,
    checked: undefined,
    route: "",
    ariaLabel: undefined,
    className: "",
    baseClassName: "",
    onClick: fn(),
    children: "Profile",
  },
  argTypes: {
    checked: {
      control: "select",
      options: [undefined, true, false],
      description: "Turns the item into a menuitemradio with aria-checked",
    },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof DecafDropdownItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default plain menuitem.
 */
export const Default: Story = {};

/**
 * @description Checked and unchecked radio items.
 */
export const RadioItems: Story = {
  name: "Radio items",
  render: (args) => (
    <div className="w-64 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <DecafDropdownItem {...args} checked ariaLabel="Top left (current)">
        Top left
      </DecafDropdownItem>
      <DecafDropdownItem {...args} checked={false} ariaLabel="Top right">
        Top right
      </DecafDropdownItem>
    </div>
  ),
};

/**
 * @description Disabled item next to an enabled one.
 */
export const Disabled: Story = {
  render: (args) => (
    <div className="w-64 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <DecafDropdownItem {...args}>Enabled item</DecafDropdownItem>
      <DecafDropdownItem {...args} disabled>
        Disabled item
      </DecafDropdownItem>
    </div>
  ),
};

/**
 * @description Icon-only items named through `ariaLabel`.
 */
export const IconOnly: Story = {
  name: "Icon only",
  render: (args) => (
    <div className="w-64 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <DecafDropdownItem {...args} ariaLabel="Align left" checked>
        <DecafIcon name="check" size={16} />
      </DecafDropdownItem>
      <DecafDropdownItem {...args} ariaLabel="Align right">
        <DecafIcon name="language" size={16} />
      </DecafDropdownItem>
    </div>
  ),
};

/**
 * @description Caller `className` and full `baseClassName` replacement.
 */
export const StyleVariants: Story = {
  name: "Style variants",
  render: (args) => (
    <div className="w-64 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <DecafDropdownItem {...args}>Default skin</DecafDropdownItem>
      <DecafDropdownItem {...args} className="font-semibold text-primary-700 dark:text-primary-300">
        Appended className
      </DecafDropdownItem>
      <DecafDropdownItem
        {...args}
        baseClassName="block w-full text-left px-4 py-2 text-sm text-white bg-primary-600 hover:bg-primary-700"
      >
        Replaced baseClassName
      </DecafDropdownItem>
    </div>
  ),
};

/**
 * @description Dark scheme with the palette class on the document root.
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
  render: (args) => (
    <div className="w-64 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
      <DecafDropdownItem {...args}>Profile</DecafDropdownItem>
      <DecafDropdownItem {...args}>Sign out</DecafDropdownItem>
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      base: "block w-full text-left px-4 py-2 text-sm text-primary-700 hover:bg-primary-50",
    },
  },
};
