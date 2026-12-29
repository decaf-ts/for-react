/**
 * @module stories/text
 * @description Storybook stories for DecafText in the CSF3 meta pattern.
 * @summary Covers the default text through Controls, every color, size and transform value,
 * a per-slot theme override and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafText } from "./DecafText.js";
import type { TextColor, TextSize, TextTransform } from "./theme.js";

const meta = {
  title: "Primitives/Text",
  component: DecafText,
  parameters: { layout: "centered" },
  args: {
    color: "primary",
    size: "none",
    transform: "none",
    content: "The quick brown fox",
    className: "",
    enableDarkMode: true,
    theme: undefined,
  },
  argTypes: {
    color: {
      control: "select",
      options: ["primary", "success", "error", "warning", "info", "light", "dark"],
      description: "Semantic text color",
    },
    size: {
      control: "inline-radio",
      options: ["none", "small", "medium", "large"],
      description: "Text size preset",
    },
    transform: {
      control: "inline-radio",
      options: ["none", "lowercase", "uppercase"],
      description: "Text case transform",
    },
    content: { control: "text", description: "Text content" },
    enableDarkMode: { control: "boolean", description: "Follow the active palette" },
  },
} satisfies Meta<typeof DecafText>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default text driven by Controls.
 */
export const Default: Story = {};

const colors: TextColor[] = [
  "primary",
  "success",
  "error",
  "warning",
  "info",
  "light",
  "dark",
];

/**
 * @description Gallery rendering every semantic text color.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {colors.map((color) => (
        <DecafText key={color} color={color} size="medium">
          {color}
        </DecafText>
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
        <DecafText key={size} size={size}>
          Size: {size}
        </DecafText>
      ))}
    </div>
  ),
};

const transforms: TextTransform[] = ["none", "lowercase", "uppercase"];

/**
 * @description Gallery rendering every case transform.
 */
export const Transforms: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {transforms.map((transform) => (
        <DecafText key={transform} size="medium" transform={transform}>
          Transform: {transform}
        </DecafText>
      ))}
    </div>
  ),
};

/**
 * @description Text with a per-slot theme override.
 */
export const ThemeOverride: Story = {
  args: {
    size: "large",
    theme: {
      base: "block font-semibold",
      color: { primary: "text-indigo-600 dark:text-indigo-300" },
    },
  },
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
        {colors.map((color) => (
          <div key={color}>
            <DecafText color={color} size="medium">
              {color}
            </DecafText>
          </div>
        ))}
      </div>
    );
  },
};
