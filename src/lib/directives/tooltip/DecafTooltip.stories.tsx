/**
 * @module stories/tooltip
 * @description Storybook stories for DecafTooltip in the CSF3 meta pattern.
 * @summary Covers hover and keyboard surfaces, every color, positions, the always-on limit
 * zero bubble, truncation, announce false, a plain nameless host and the dark scheme. Imports
 * the ported `tooltip.css` sheet.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafTooltip } from "./DecafTooltip.js";
import { tooltipTheme } from "./config.js";
import type { TooltipColor } from "../../shared/types.js";
import "./tooltip.css";

const COLORS = Object.keys(tooltipTheme.color) as TooltipColor[];

const helpText = "Helpful explanation exceeding thirty characters";

const meta = {
  title: "Layout/Tooltip",
  component: DecafTooltip,
  parameters: { layout: "padded" },
  args: {
    options: { text: helpText, position: "top", limit: 0 },
    theme: undefined,
    className: "",
  },
  render: (args) => (
    <div className="flex min-h-40 items-center justify-center gap-6 p-16">
      <DecafTooltip {...args}>
        <span
          tabIndex={0}
          className="cursor-pointer rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600"
        >
          Hover or focus me
        </span>
      </DecafTooltip>
    </div>
  ),
  argTypes: {
    options: { control: "object", description: "string | ITooltipConfig" },
  },
} satisfies Meta<typeof DecafTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default hover and keyboard surface.
 */
export const Default: Story = {};

/**
 * @description Every tooltip color side by side.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6 p-16">
      {COLORS.map((color) => (
        <DecafTooltip key={color} options={{ text: `${color} tooltip`, limit: 0, color }}>
          <span
            tabIndex={0}
            className="cursor-pointer rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600"
          >
            {color}
          </span>
        </DecafTooltip>
      ))}
    </div>
  ),
};

/**
 * @description Top, bottom and over placements.
 */
export const Positions: Story = {
  render: () => (
    <div className="flex flex-wrap gap-8 p-16">
      {(["top", "bottom", "over"] as const).map((position) => (
        <DecafTooltip key={position} options={{ text: `${position} tooltip`, limit: 0, position }}>
          <span
            tabIndex={0}
            className="cursor-pointer rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600"
          >
            {position}
          </span>
        </DecafTooltip>
      ))}
    </div>
  ),
};

/**
 * @description Host visible content truncated when requested.
 */
export const TruncatedHost: Story = {
  name: "Truncated host",
  render: () => (
    <div className="p-16">
      <DecafTooltip
        options={{
          text: "Very long text requiring truncation in the host container element",
          truncate: true,
          limit: 15,
          trail: "...",
        }}
      >
        <span className="rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600">
          Long original content to be truncated
        </span>
      </DecafTooltip>
    </div>
  ),
};

/**
 * @description `announce: false` keeps the host untouched.
 */
export const SilentHost: Story = {
  name: "Silent host",
  render: () => (
    <div className="p-16">
      <DecafTooltip options={{ text: "Hidden balloon text long enough to render", limit: 0, announce: false }}>
        <button
          type="button"
          className="rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600"
        >
          Silent action
        </button>
      </DecafTooltip>
    </div>
  ),
};

/**
 * @description Plain nameless host named with role img and aria-label.
 */
export const PlainHost: Story = {
  name: "Plain host",
  render: () => (
    <div className="p-16">
      <DecafTooltip options={{ text: helpText, limit: 0 }}>
        <span
          tabIndex={0}
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 text-sm dark:border-gray-600"
        />
      </DecafTooltip>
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
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: { color: { dark: "bg-primary-700 text-white" } },
  },
};
