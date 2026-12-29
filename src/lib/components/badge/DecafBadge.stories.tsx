/**
 * @module stories/badge
 * @description Storybook stories for DecafBadge in the CSF3 meta pattern.
 * @summary Covers the default badge through Controls, every fill, color, size and shape value in
 * galleries, icons, content and live-region states and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafBadge } from "./DecafBadge.js";
import type { ElementFill } from "../../shared/types.js";
import type { BadgeColor } from "./theme.js";

const meta = {
  title: "Primitives/Badge",
  component: DecafBadge,
  parameters: { layout: "centered" },
  args: {
    fill: "light",
    shape: "circled",
    size: "default",
    color: "primary",
    className: "",
    theme: undefined,
    children: "Active",
  },
  argTypes: {
    fill: {
      control: "inline-radio",
      options: ["clear", "outline", "light", "solid"],
      description: "Visual fill style",
    },
    shape: {
      control: "inline-radio",
      options: ["circled", "rounded"],
      description: "Corner shape",
    },
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Label scale",
    },
    color: {
      control: "select",
      options: ["primary", "success", "error", "warning", "info", "light", "dark"],
      description: "Semantic palette color",
    },
    ariaLive: {
      control: "select",
      options: [undefined, "off", "polite", "assertive"],
      description: "Optional live-region behavior",
    },
    startIcon: { control: "text", description: "Tabler icon name or inline SVG markup" },
    endIcon: { control: "text", description: "Tabler icon name or inline SVG markup" },
    content: { control: "text", description: "Text label replacing children" },
  },
} satisfies Meta<typeof DecafBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default badge driven by Controls.
 */
export const Default: Story = {};

const fills: ElementFill[] = ["clear", "outline", "light", "solid"];
const colors: BadgeColor[] = ["primary", "success", "error", "warning", "info", "light", "dark"];

/**
 * @description Gallery rendering every fill value side by side.
 */
export const Fills: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {fills.map((fill) => (
        <DecafBadge key={fill} fill={fill}>
          {fill}
        </DecafBadge>
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering every color value side by side.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((color) => (
        <DecafBadge key={color} color={color}>
          {color}
        </DecafBadge>
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering the size presets side by side.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafBadge size="small">Small</DecafBadge>
      <DecafBadge size="default">Default</DecafBadge>
      <DecafBadge size="large">Large</DecafBadge>
    </div>
  ),
};

/**
 * @description Gallery rendering the shape presets side by side.
 */
export const Shapes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafBadge shape="circled">Circled</DecafBadge>
      <DecafBadge shape="rounded">Rounded</DecafBadge>
    </div>
  ),
};

/**
 * @description Gallery covering the icon, content and live-region states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafBadge startIcon="check" color="success">
        Verified
      </DecafBadge>
      <DecafBadge endIcon="close" color="error">
        Failed
      </DecafBadge>
      <DecafBadge
        startIcon='<svg viewBox="0 0 24 24" width="12" height="12"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>'
      >
        Inline svg
      </DecafBadge>
      <DecafBadge content="Content label" ariaLive="polite" />
    </div>
  ),
};

/**
 * @description Dark mode gallery with an in-canvas theme toggle.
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
  render: () => {
    const [dark, setDark] = React.useState(true);
    const toggle = () => {
      setDark((value) => {
        document.documentElement.classList.toggle("dcf-palette-dark", !value);
        return !value;
      });
    };
    return (
      <div className="space-y-4 bg-white p-4 dark:bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        {fills.map((fill) => (
          <div key={fill}>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
              {fill} fills
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {colors.map((color) => (
                <DecafBadge key={color} fill={fill} color={color}>
                  {color}
                </DecafBadge>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  },
};
