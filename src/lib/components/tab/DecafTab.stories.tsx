/**
 * @module stories/tab
 * @description Storybook stories for DecafTab in the CSF3 meta pattern.
 * @summary Covers default selection, positions, all three visual modes, disabled items, the
 * renderPanel mode, projected content, dark mode and the theme override.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTab, type DecafTabProps } from "./DecafTab.js";
import type { ITabItem } from "./theme.js";

const tabItems: ITabItem[] = [
  { title: "Overview", icon: "layout-dashboard", value: "overview" },
  { title: "Details", icon: "info-circle", value: "details" },
  { title: "Unavailable", disabled: true },
];

const meta = {
  title: "Layout/Tab",
  component: DecafTab,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    items: tabItems,
    activeIndex: 0,
    position: "top",
    mode: "default",
    className: "",
    uid: "story-tab",
    onActiveIndexChange: fn(),
    onTabChange: fn(),
  },
  render: (args: DecafTabProps) => {
    const [activeIndex, setActiveIndex] = useState(args.activeIndex ?? 0);
    return (
      <DecafTab
        {...args}
        activeIndex={activeIndex}
        onActiveIndexChange={(index) => {
          args.onActiveIndexChange?.(index);
          setActiveIndex(index);
        }}
      >
        {args.children ?? (
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Projected panel content for the selected tab.
          </p>
        )}
      </DecafTab>
    );
  },
  argTypes: {
    position: { control: "inline-radio", options: ["top", "left"] },
    mode: { control: "inline-radio", options: ["default", "toggle", "button"] },
  },
} satisfies Meta<typeof DecafTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default selection with a disabled item.
 */
export const Default: Story = {};

/**
 * @description Both positions side by side.
 */
export const Positions: Story = {
  render: () => (
    <div className="space-y-6">
      <DecafTab items={[{ title: "Overview" }, { title: "Details" }]} position="top" />
      <DecafTab items={[{ title: "Overview" }, { title: "Details" }]} position="left" />
    </div>
  ),
};

/**
 * @description All three visual modes.
 */
export const Modes: Story = {
  render: () => (
    <div className="space-y-6">
      <DecafTab items={[{ title: "Overview" }, { title: "Details" }]} mode="default" />
      <DecafTab items={[{ title: "Overview" }, { title: "Details" }]} mode="toggle" />
      <DecafTab items={[{ title: "Overview" }, { title: "Details" }]} mode="button" />
    </div>
  ),
};

/**
 * @description One panel rendered per item through the renderPanel prop.
 */
export const RenderPanel: Story = {
  name: "Render panel",
  args: {
    items: [{ title: "Summary" }, { title: "Activity" }],
    renderPanel: (item, index) => (
      <div>
        <h3 className="font-semibold">{item.title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Panel {index + 1} content.
        </p>
      </div>
    ),
  },
};

/**
 * @description Disabled tab next to an enabled one.
 */
export const Disabled: Story = {
  args: { items: [{ title: "Available" }, { title: "Disabled", disabled: true }] },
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
  args: { items: [{ title: "Overview" }, { title: "Details" }] },
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    items: [{ title: "Overview" }, { title: "Details" }],
    theme: { root: "flex flex-col gap-2" },
  },
};
