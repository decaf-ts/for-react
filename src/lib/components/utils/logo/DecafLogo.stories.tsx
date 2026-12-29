/**
 * @module stories/logo
 * @description Storybook stories for DecafLogo in the CSF3 meta pattern.
 * @summary Covers the expanded default, the collapsed rail, the title and subtitle block,
 * custom sources, window.ENV sources, custom dimensions and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafLogo } from "./DecafLogo.js";

const meta = {
  title: "Primitives/Logo",
  component: DecafLogo,
  parameters: { layout: "centered" },
  args: {
    collapsed: false,
    title: "Decaf",
    subtitle: "",
    alt: undefined,
    iconSrc: undefined,
    logoSrc: undefined,
    logoSrcDark: undefined,
    logoWidth: undefined,
    logoHeight: undefined,
    iconSize: undefined,
    className: "group",
    theme: undefined,
  },
  argTypes: {
    collapsed: { control: "boolean", description: "Host menu rail state" },
    title: { control: "text", description: "Visible brand title" },
    subtitle: { control: "text", description: "Optional muted subtitle" },
    alt: { control: "text", description: "Image alternative text" },
    logoWidth: { control: "text", description: "Full logo width (px number or CSS length)" },
    logoHeight: { control: "text", description: "Full logo height (px number or CSS length)" },
    iconSize: { control: "text", description: "Square icon size (px number or CSS length)" },
  },
} satisfies Meta<typeof DecafLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default expanded logo driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Collapsed rail logo with the group hover reveal.
 */
export const Collapsed: Story = {
  args: { collapsed: true },
};

/**
 * @description Expanded logo with the brand title and subtitle.
 */
export const WithTitleAndSubtitle: Story = {
  args: { title: "Decaf App", subtitle: "v1.0.0" },
};

/**
 * @description Logo with custom image sources.
 */
export const CustomSources: Story = {
  args: {
    iconSrc: "assets/images/decaf-logo-icon.svg",
    logoSrc: "assets/images/decaf-logo.svg",
    logoSrcDark: "assets/images/decaf-logo-white.svg",
  },
};

/**
 * @description Logo resolved from `window.ENV.logo`.
 */
export const FromEnvironment: Story = {
  decorators: [
    (Story) => {
      React.useEffect(() => {
        const win = window as unknown as Record<string, unknown>;
        const previous = win["ENV"];
        win["ENV"] = {
          logo: {
            icon: "assets/images/decaf-logo-icon.svg",
            src: "assets/images/decaf-logo.svg",
            srcDark: "assets/images/decaf-logo-white.svg",
          },
        };
        return () => {
          win["ENV"] = previous;
        };
      }, []);
      return <Story />;
    },
  ],
  args: {
    iconSrc: undefined,
    logoSrc: undefined,
    logoSrcDark: undefined,
  },
};

/**
 * @description Logo with explicit pixel dimensions and icon size.
 */
export const CustomDimensions: Story = {
  args: { logoWidth: 150, logoHeight: 69, iconSize: 48 },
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
  render: (args) => {
    const [dark, setDark] = React.useState(true);
    const toggle = () => {
      setDark((value) => {
        document.documentElement.classList.toggle("dcf-palette-dark", !value);
        return !value;
      });
    };
    return (
      <div className="space-y-6 bg-white p-6 dark:bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        <div className="w-56">
          <DecafLogo {...args} title="Decaf App" subtitle="v1.0.0" />
        </div>
        <div className="group w-14">
          <DecafLogo {...args} collapsed title="Decaf App" />
        </div>
      </div>
    );
  },
};
