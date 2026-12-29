/**
 * @module stories/container
 * @description Storybook stories for DecafContainer in the CSF3 meta pattern.
 * @summary Covers the default container through Controls, the size presets, flex and position
 * variants, the vertical padding modes, the fullscreen mode, theme override, dark mode and the
 * ported `container.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafContainer } from "./DecafContainer.js";
import "./container.css";

const meta = {
  title: "Surfaces/Container",
  component: DecafContainer,
  parameters: { layout: "fullscreen" },
  args: {
    size: "expand",
    flex: true,
    position: "center",
    verticalPadding: "small",
    fullscreen: false,
    className: "",
    theme: undefined,
    children: (
      <div className="w-full border border-dashed border-gray-400 p-4 dark:border-gray-600">
        Container content
      </div>
    ),
  },
  argTypes: {
    size: {
      control: "select",
      options: ["xsmall", "small", "large", "xlarge", "expand"],
      description: "Width size modifier",
    },
    position: {
      control: "select",
      options: ["left", "center", "right", "top", "bottom", "stretch", "middle", "around", "between"],
      description: "Flex positioning of the content",
    },
    verticalPadding: {
      control: "select",
      options: [true, false, "xsmall", "small", "large", "xlarge", "expand"],
      description: "Vertical padding mode",
    },
    flex: { control: "boolean", description: "Flex layout" },
    fullscreen: { control: "boolean", description: "Viewport-height container" },
  },
} satisfies Meta<typeof DecafContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default container driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every size preset stacked for comparison.
 */
export const Sizes: Story = {
  render: () => (
    <div className="space-y-2">
      {(["xsmall", "small", "large", "xlarge", "expand"] as const).map((size) => (
        <DecafContainer key={size} size={size} verticalPadding={false}>
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            size: {size}
          </div>
        </DecafContainer>
      ))}
    </div>
  ),
};

/**
 * @description Vertical padding modes side by side.
 */
export const Padding: Story = {
  name: "Vertical padding",
  render: () => (
    <div className="space-y-2">
      {([true, false, "xsmall", "small", "large", "xlarge", "expand"] as const).map((value) => (
        <DecafContainer key={String(value)} verticalPadding={value}>
          <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            verticalPadding: {String(value)}
          </div>
        </DecafContainer>
      ))}
    </div>
  ),
};

/**
 * @description Flex disabled and alternative positions.
 */
export const Positions: Story = {
  render: () => (
    <div className="space-y-2">
      <DecafContainer flex={false} verticalPadding="small">
        <div className="border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
          flex: false
        </div>
      </DecafContainer>
      {(["left", "center", "right", "between"] as const).map((position) => (
        <DecafContainer key={position} position={position} verticalPadding="small">
          <div className="w-32 border border-dashed border-gray-400 p-2 text-sm dark:border-gray-600">
            {position}
          </div>
        </DecafContainer>
      ))}
    </div>
  ),
};

/**
 * @description Fullscreen container.
 */
export const Fullscreen: Story = {
  args: { fullscreen: true, flex: false },
};

/**
 * @description Dark mode container with an in-canvas palette toggle.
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
  render: () => (
    <DecafContainer className="bg-gray-900">
      <div className="w-full border border-dashed border-gray-600 p-4 text-gray-200">
        Container content in dark mode
      </div>
    </DecafContainer>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: { size: { expand: "dcf-container-small" } },
  },
};
