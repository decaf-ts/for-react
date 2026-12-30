/**
 * @module stories/list-item
 * @description Storybook stories for the default list item in the CSF3 meta pattern.
 * @summary Covers mapped display positions, line variants, row READ navigation, operation
 * gating, modal event behavior, inline and popover actions, projected content and the theme
 * override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { fn } from "storybook/test";
import { DecafListItem, type DecafListItemProps } from "./DecafListItem.js";

const meta = {
  title: "Lists/List Item",
  component: DecafListItem,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    item: {
      uid: 42,
      title: "Category name",
      description: "A category row",
      info: "Active",
      subinfo: "Updated today",
    },
    model: { id: 42, name: "Category name" },
    pk: "id",
    operations: [OperationKeys.READ],
    button: true,
    lines: "full",
    actions: "inline",
    route: "",
    emitEvent: false,
    isModalChild: false,
    translatable: false,
    locale: "component.list_item",
    className: "",
    option: undefined,
    icon: "",
    iconSlot: "start",
    title: undefined,
    description: undefined,
    info: undefined,
    subinfo: undefined,
    mapper: {},
    uid: "story-row-42",
    onClick: fn(),
  },
  argTypes: {
    lines: {
      control: "inline-radio",
      options: ["inset", "full", "none"],
      description: "Dividing lines style around the item",
    },
    actions: {
      control: "inline-radio",
      options: ["inline", "popover"],
      description: "How the UPDATE/DELETE actions render",
    },
    iconSlot: {
      control: "inline-radio",
      options: ["start", "end"],
      description: "Position of the icon within the item",
    },
    operations: {
      control: "object",
      description: "Allowed CRUD operations gating row click and action controls",
    },
  },
} satisfies Meta<typeof DecafListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default mapped row with READ enabled.
 */
export const Default: Story = {};

/**
 * @description Row click navigates to the READ route when route is set.
 */
export const ReadNavigation: Story = {
  args: { route: "Categories" },
};

/**
 * @description Read action emits instead of navigating for modal children.
 */
export const ModalChild: Story = {
  args: { route: "Categories", isModalChild: true },
};

/**
 * @description Row is not clickable when READ is absent.
 */
export const ReadDisabled: Story = {
  args: { operations: [OperationKeys.CREATE] },
};

/**
 * @description Inline UPDATE and DELETE action controls.
 */
export const MutableActions: Story = {
  args: {
    operations: [
      OperationKeys.READ,
      OperationKeys.UPDATE,
      OperationKeys.DELETE,
    ],
  },
};

/**
 * @description Popover UPDATE and DELETE action menu.
 */
export const PopoverActions: Story = {
  args: {
    operations: [
      OperationKeys.READ,
      OperationKeys.UPDATE,
      OperationKeys.DELETE,
    ],
    actions: "popover",
  },
};

/**
 * @description Bare projected content when no title or description is available.
 */
export const ProjectedContent: Story = {
  args: { item: undefined, title: undefined, description: undefined },
  render: (args: DecafListItemProps) => (
    <DecafListItem
      {...args}
      item={undefined}
      title={undefined}
      description={undefined}
    >
      <span>Projected row content</span>
    </DecafListItem>
  ),
};

/**
 * @description Line style variants side by side.
 */
export const LineVariants: Story = {
  render: (args: DecafListItemProps) => (
    <div className="space-y-2">
      <DecafListItem {...args} lines="full" />
      <DecafListItem {...args} lines="inset" />
      <DecafListItem {...args} lines="none" />
    </div>
  ),
};

/**
 * @description Consumer theme override replacing the base slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "dcf-list-item custom-theme-row" } },
};
