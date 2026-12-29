/**
 * @module stories/link
 * @description Storybook stories for DecafLink in the CSF3 meta pattern.
 * @summary Covers the default link through Controls, every color and size value, the three
 * modes, the disabled state and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafLink } from "./DecafLink.js";
import type { LinkColor } from "./theme.js";
import type { TextSize } from "../text/theme.js";

const meta = {
  title: "Primitives/Link",
  component: DecafLink,
  parameters: { layout: "centered" },
  args: {
    color: "primary",
    size: "none",
    mode: "text",
    href: "#docs",
    target: undefined,
    rel: undefined,
    disabled: false,
    className: "",
    theme: undefined,
    children: "Documentation link",
  },
  argTypes: {
    color: {
      control: "select",
      options: ["primary", "success", "error", "warning", "info", "light", "dark"],
      description: "Semantic link color",
    },
    size: {
      control: "inline-radio",
      options: ["none", "small", "medium", "large"],
      description: "Text size preset",
    },
    mode: {
      control: "inline-radio",
      options: ["text", "none", "button"],
      description: "Rendering mode",
    },
    href: { control: "text", description: "Destination URL" },
    disabled: { control: "boolean", description: "Prevent navigation" },
  },
} satisfies Meta<typeof DecafLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default text-mode link driven by Controls.
 */
export const Default: Story = {};

const colors: LinkColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];

/**
 * @description Gallery rendering every semantic link color.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {colors.map((color) => (
        <DecafLink key={color} color={color} size="medium" mode="text" href="#docs">
          {color}
        </DecafLink>
      ))}
    </div>
  ),
};

const sizes: TextSize[] = ["none", "small", "medium", "large"];

/**
 * @description Gallery rendering every text size preset.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {sizes.map((size) => (
        <DecafLink key={size} size={size} mode="text" href="#docs">
          Size: {size}
        </DecafLink>
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering the text, none and button modes side by side.
 */
export const Modes: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      <DecafLink mode="text" href="#docs">
        Text mode
      </DecafLink>
      <DecafLink mode="none" href="#docs">
        None mode
      </DecafLink>
      <DecafLink mode="button" href="#docs" color="success">
        Button mode
      </DecafLink>
    </div>
  ),
};

/**
 * @description Disabled link states in every mode.
 */
export const Disabled: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      <DecafLink mode="text" href="#docs" disabled>
        Disabled text
      </DecafLink>
      <DecafLink mode="none" href="#docs" disabled>
        Disabled none
      </DecafLink>
      <DecafLink mode="button" href="#docs" color="success" disabled>
        Disabled button
      </DecafLink>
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
      <div className="space-y-3 bg-white p-4 dark:bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        <div className="flex flex-col gap-2">
          {colors.map((color) => (
            <DecafLink key={color} color={color} size="medium" mode="text" href="#docs">
              {color}
            </DecafLink>
          ))}
        </div>
      </div>
    );
  },
};
