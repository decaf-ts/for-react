/**
 * @module stories/image
 * @description Storybook stories for DecafImage in the CSF3 meta pattern.
 * @summary Covers the fluid default, the explicit width contract, the className contract, the
 * caption figure contract, dark mode and the theme override over the local grid assets.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafImage } from "./DecafImage.js";

const meta = {
  title: "Surfaces/Image",
  component: DecafImage,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    src: "/assets/images/grid-image/image-01.svg",
    alt: "Deterministic demo placeholder",
    className: "",
    caption: "",
  },
  argTypes: {
    loading: {
      control: "inline-radio",
      options: ["lazy", "eager"],
      description: "Native loading attribute of the image",
    },
    src: {
      control: "text",
      description: "Image URL (local placeholder assets under src/assets)",
    },
    alt: {
      control: "text",
      description: "Alternative text rendered on the img element",
    },
    className: {
      control: "text",
      description: "Extra classes appended to the img element",
    },
    width: {
      control: "number",
      description: "Explicit pixel width (drops the fluid full-width class)",
    },
    caption: {
      control: "text",
      description: "Caption rendered in a figcaption under the image (empty = no figure)",
    },
  },
} satisfies Meta<typeof DecafImage>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default fluid image.
 */
export const Default: Story = {
  render: (args) => (
    <div className="max-w-xl">
      <DecafImage {...args} />
    </div>
  ),
};

/**
 * @description Explicit width: the fluid fallback is dropped.
 */
export const ExplicitWidth: Story = {
  name: "Explicit width",
  args: {
    loading: "lazy",
    src: "/assets/images/grid-image/image-02.svg",
    alt: "Same placeholder at an explicit width",
    width: 320,
  },
  render: (args) => (
    <div className="max-w-xl space-y-3">
      <DecafImage {...args} />
      <p className="text-xs text-gray-500 dark:text-gray-400">
        The 320px image above no longer stretches to the wrapper width.
      </p>
    </div>
  ),
};

/**
 * @description `className` lands on the img element.
 */
export const CustomClass: Story = {
  name: "Custom class",
  args: {
    src: "/assets/images/grid-image/image-03.svg",
    alt: "Squared placeholder rounded into a circle",
    className: "rounded-full aspect-square object-cover",
  },
  render: (args) => (
    <div className="max-w-xs">
      <DecafImage {...args} />
    </div>
  ),
};

/**
 * @description Captioned single image wrapped in a figure.
 */
export const Captioned: Story = {
  name: "Caption",
  args: {
    src: "/assets/images/grid-image/image-01.svg",
    alt: "Placeholder with a caption",
    caption: "Figure 1. A placeholder with a caption under it.",
  },
  render: (args) => (
    <div className="max-w-xl">
      <DecafImage {...args} />
    </div>
  ),
};

/**
 * @description Dark mode image under the dark palette.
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
  args: {
    caption: "Dark mode caption",
  },
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { figure: "m-0 flex flex-col gap-4" } },
};
