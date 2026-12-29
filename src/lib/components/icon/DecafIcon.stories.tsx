/**
 * @module stories/icon
 * @description Storybook stories for DecafIcon in the CSF3 meta pattern.
 * @summary Covers the default icon through Controls, every fill, color, size and shape value in
 * galleries, the button, border, labelled and RTL states and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafIcon } from "./DecafIcon.js";
import type { ElementFill } from "../../shared/types.js";
import type { IconColor } from "./theme.js";

const meta = {
  title: "Primitives/Icon",
  component: DecafIcon,
  parameters: { layout: "centered" },
  args: {
    name: "home",
    spritePath: "assets/icons-sprites.svg",
    color: "primary",
    stroke: 1.5,
    flipRtl: false,
    borders: false,
    ariaLabel: "",
    button: false,
    disabled: false,
    type: "button",
    className: "",
    theme: undefined,
    onClick: fn(),
  },
  argTypes: {
    color: { control: "text", description: "Palette color name or CSS color" },
    size: { control: "text", description: "'small' | 'large' | number | numeric string" },
    fill: {
      control: "inline-radio",
      options: ["clear", "outline", "light", "solid"],
      description: "Fill treatment around the glyph",
    },
    shape: { control: "inline-radio", options: ["circled", "rounded"], description: "Fill container shape" },
    stroke: { control: "number", description: "Stroke width" },
    flipRtl: { control: "boolean", description: "Mirror horizontally for RTL" },
    borders: { control: "boolean", description: "Draw the outline border alias" },
    button: { control: "boolean", description: "Render as an interactive button" },
    disabled: { control: "boolean", description: "Disable the button state" },
  },
} satisfies Meta<typeof DecafIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default icon driven by Controls.
 */
export const Default: Story = {};

const fills: ElementFill[] = ["clear", "outline", "light", "solid"];
const colors: IconColor[] = ["primary", "success", "error", "warning", "info", "light", "dark"];

/**
 * @description Gallery rendering every fill value side by side.
 */
export const Fills: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {fills.map((fill) => (
        <DecafIcon key={fill} name="star" fill={fill} color="primary" ariaLabel={fill} />
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering every fill color side by side.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((color) => (
        <DecafIcon key={color} name="star" color={color} fill="light" ariaLabel={color} />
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
      <DecafIcon name="star" size="small" />
      <DecafIcon name="star" />
      <DecafIcon name="star" size="large" />
      <DecafIcon name="star" size={48} />
    </div>
  ),
};

/**
 * @description Gallery rendering the fill shapes side by side.
 */
export const Shapes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafIcon name="star" fill="solid" color="primary" shape="circled" />
      <DecafIcon name="star" fill="solid" color="primary" shape="rounded" />
    </div>
  ),
};

/**
 * @description Gallery covering the button, disabled, bordered, labelled and RTL states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafIcon name="trash" button ariaLabel="Delete" onClick={fn()} />
      <DecafIcon name="trash" button disabled ariaLabel="Delete disabled" />
      <DecafIcon name="trash" button fill="solid" color="error" ariaLabel="Delete filled" />
      <DecafIcon name="star" borders color="primary" ariaLabel="Starred" />
      <DecafIcon name="arrow-right" flipRtl ariaLabel="Next" />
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
                <DecafIcon key={color} name="star" fill={fill} color={color} ariaLabel={color} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  },
};
