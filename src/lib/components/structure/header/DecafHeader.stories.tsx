/**
 * @module stories/header
 * @description Storybook stories for DecafHeader in the CSF3 meta pattern.
 * @summary Covers the default header, the back button, search variants, a bare header, the
 * start/end slots, the dark palette and the theme override story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../../services/RgxContext.js";
import { DecafHeader } from "./DecafHeader.js";
import "./header.css";

const meta = {
  title: "Structure/Header",
  component: DecafHeader,
  parameters: { layout: "fullscreen" },
  args: {
    title: "Dashboard",
    showMenuButton: true,
    showBackButton: false,
    showThemeButton: true,
    showLangButton: "icon",
    showSearch: true,
    searchBreakpoint: "xl",
  },
  argTypes: {
    showLangButton: {
      control: "select",
      options: [false, "icon", "full"],
    },
    searchBreakpoint: {
      control: "select",
      options: ["always", "lg", "xl"],
    },
  },
} satisfies Meta<typeof DecafHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Wraps a story in the services provider and a frame. */
function Frame({
  children,
  dark = false,
}: {
  children: React.ReactNode;
  dark?: boolean;
}): React.ReactElement {
  const { media } = useRgxBase();
  React.useEffect(() => {
    if (!dark) return;
    const previous = media.getColorScheme();
    void media.setColorScheme("dark");
    return () => {
      void media.setColorScheme(previous);
    };
  }, [dark, media]);
  return (
    <RgxServicesProvider>
      <div
        className={`min-h-40 w-full ${dark ? "dcf-palette-dark bg-gray-950" : "bg-gray-50"}`}
      >
        {children}
      </div>
    </RgxServicesProvider>
  );
}

export const Default: Story = {
  render: (args) => (
    <Frame>
      <DecafHeader {...args} />
    </Frame>
  ),
};

export const BackButton: Story = {
  args: { showBackButton: true, backButtonLink: "/" },
  render: (args) => (
    <Frame>
      <DecafHeader {...args} />
    </Frame>
  ),
};

export const WithSearch: Story = {
  args: { searchBreakpoint: "always" },
  render: (args) => (
    <Frame>
      <DecafHeader {...args} />
    </Frame>
  ),
};

export const Bare: Story = {
  args: {
    title: undefined,
    showMenuButton: false,
    showSearch: false,
    showThemeButton: false,
    showLangButton: false,
  },
  render: (args) => (
    <Frame>
      <DecafHeader {...args} />
    </Frame>
  ),
};

export const Slots: Story = {
  args: { showSearch: false },
  render: (args) => (
    <Frame>
      <DecafHeader
        {...args}
        start={
          <span className="rounded bg-primary-50 px-2 py-1 text-xs text-primary-600">
            Start
          </span>
        }
        end={
          <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            End
          </span>
        }
      />
    </Frame>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: (args) => (
    <Frame dark>
      <DecafHeader {...args} showBackButton backButtonLink="/" />
    </Frame>
  ),
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { header: "bg-gray-900 text-white" } },
  render: (args) => (
    <Frame>
      <DecafHeader {...args} />
    </Frame>
  ),
};
