/**
 * @module stories/dropdown
 * @description Storybook stories for DecafDropdown and DecafDropdownItem in the CSF3 meta pattern.
 * @summary Covers the open and closed panel, plain, radio and disabled items, the outside-click
 * toggle interaction, route navigation, dark mode and the theme override.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafDropdown, type DecafDropdownProps } from "./DecafDropdown.js";
import { DecafDropdownItem } from "./item/DecafDropdownItem.js";

const triggerClass =
  "dropdown-toggle cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-theme-xs transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700";

const meta = {
  title: "Layout/Dropdown",
  component: DecafDropdown,
  parameters: { layout: "padded" },
  args: {
    isOpen: true,
    theme: undefined,
    className: "",
    baseClassName: "",
    enableDarkMode: true,
    id: undefined,
    ariaLabel: "Account",
    ariaLabelledBy: undefined,
    anchor: null,
    onClose: fn(),
  },
  argTypes: {
    isOpen: { control: "boolean", description: "Renders the panel only while true" },
    ariaLabel: { control: "text", description: "Accessible name of the menu panel" },
    ariaLabelledBy: { control: "text", description: "Id of the element naming the menu" },
  },
} satisfies Meta<typeof DecafDropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Open panel positioned against the previous sibling trigger.
 */
export const Default: Story = {
  render: (args) => (
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <button type="button" className={triggerClass}>
          Account menu
        </button>
        <DecafDropdown {...args}>
          <DecafDropdownItem onClick={fn()}>Profile</DecafDropdownItem>
          <DecafDropdownItem onClick={fn()}>Billing</DecafDropdownItem>
          <DecafDropdownItem onClick={fn()}>Sign out</DecafDropdownItem>
        </DecafDropdown>
      </div>
    </div>
  ),
};

/**
 * @description Closed panel: renders nothing.
 */
export const Closed: Story = {
  args: { isOpen: false },
  render: (args) => (
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <button type="button" className={triggerClass}>
          Account menu
        </button>
        <DecafDropdown {...args}>
          <DecafDropdownItem>Profile</DecafDropdownItem>
        </DecafDropdown>
      </div>
    </div>
  ),
};

/**
 * @description Keyboard-operable menu with a disabled item.
 */
export const KeyboardMenu: Story = {
  name: "Keyboard menu",
  render: (args) => (
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <span id="actions-trigger-label" className={triggerClass}>
          Actions
        </span>
        <DecafDropdown {...args} ariaLabel={undefined} ariaLabelledBy="actions-trigger-label">
          <DecafDropdownItem>First action</DecafDropdownItem>
          <DecafDropdownItem disabled>Disabled action</DecafDropdownItem>
          <DecafDropdownItem>Last action</DecafDropdownItem>
        </DecafDropdown>
      </div>
    </div>
  ),
};

/**
 * @description Menu radio group with `checked`, `ariaLabel`, panel `id` and `aria-controls`.
 */
export const RadioItems: Story = {
  name: "Radio items",
  render: (args) => {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex min-h-64 items-start justify-end">
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-controls="dropdown-radio-menu"
            aria-expanded={open}
            className={triggerClass}
            onClick={() => setOpen(!open)}
          >
            Position
          </button>
          <DecafDropdown
            {...args}
            id="dropdown-radio-menu"
            ariaLabel="Position"
            isOpen={open}
            onClose={() => setOpen(false)}
          >
            <DecafDropdownItem checked ariaLabel="Top left (current)" onClick={() => setOpen(false)}>
              Top left
            </DecafDropdownItem>
            <DecafDropdownItem checked={false} ariaLabel="Top right" onClick={() => setOpen(false)}>
              Top right
            </DecafDropdownItem>
          </DecafDropdown>
        </div>
      </div>
    );
  },
};

/**
 * @description Toggle interaction: open, then click outside to close through `onClose`.
 */
export const ToggleInteraction: Story = {
  name: "Toggle interaction",
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex flex-col gap-3">
        <div className="flex min-h-64 items-start justify-end">
          <div className="relative">
            <button type="button" className={triggerClass} onClick={() => setOpen(!open)}>
              {open ? "Close menu" : "Open menu"}
            </button>
            <DecafDropdown
              {...args}
              isOpen={open}
              onClose={() => {
                args.onClose?.();
                setOpen(false);
              }}
            >
              <DecafDropdownItem onClick={() => setOpen(false)}>Profile</DecafDropdownItem>
              <DecafDropdownItem onClick={() => setOpen(false)}>Sign out</DecafDropdownItem>
            </DecafDropdown>
          </div>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Open, then click anywhere outside the panel.
        </p>
      </div>
    );
  },
};

/**
 * @description Route item versus plain item dispatch.
 */
export const RouteNavigation: Story = {
  name: "Route navigation",
  render: (args) => (
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <button type="button" className={triggerClass}>
          Workspace menu
        </button>
        <DecafDropdown {...args}>
          <DecafDropdownItem route="/invoices">Go to invoices</DecafDropdownItem>
          <DecafDropdownItem onClick={fn()}>Plain item</DecafDropdownItem>
        </DecafDropdown>
      </div>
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
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <button type="button" className={triggerClass}>
          Account menu
        </button>
        <DecafDropdown {...args}>
          <DecafDropdownItem>Profile</DecafDropdownItem>
          <DecafDropdownItem>Billing</DecafDropdownItem>
        </DecafDropdown>
      </div>
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  render: (args: DecafDropdownProps) => (
    <div className="flex min-h-64 items-start justify-end">
      <div className="relative">
        <button type="button" className={triggerClass}>
          Styled menu
        </button>
        <DecafDropdown
          {...args}
          theme={{ base: "absolute z-40 right-0 mt-2 rounded-xl border border-primary-500 bg-white shadow-lg overflow-hidden" }}
        >
          <DecafDropdownItem>Profile</DecafDropdownItem>
          <DecafDropdownItem>Sign out</DecafDropdownItem>
        </DecafDropdown>
      </div>
    </div>
  ),
};
