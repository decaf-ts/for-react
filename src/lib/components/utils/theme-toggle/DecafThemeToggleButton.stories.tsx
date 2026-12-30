/**
 * @module stories/theme-toggle
 * @description Storybook stories for DecafThemeToggleButton in the CSF3 meta pattern.
 * @summary Covers the default toggle, the bordered toggle, a theme-reaction showcase with
 * sibling primitives, the dark mode variants and the theme override story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../../services/RgxContext.js";
import { DecafBadge } from "../../badge/DecafBadge.js";
import { DecafButton } from "../../button/DecafButton.js";
import { DecafThemeToggleButton } from "./DecafThemeToggleButton.js";

const meta = {
  title: "Utils/Theme Toggle",
  component: DecafThemeToggleButton,
  parameters: { layout: "centered" },
  args: {
    theme: undefined,
    borders: false,
    size: "default",
    shape: "round",
    lightIcon: "sun",
    darkIcon: "moon",
  },
  argTypes: {
    borders: { control: "boolean", description: "Adds the border treatment" },
    fill: {
      control: "select",
      options: [undefined, "clear", "outline", "solid"],
      description: "Button fill; defaults to outline with a border and clear without one",
    },
    size: { control: "select", options: ["small", "default", "large"] },
  },
} satisfies Meta<typeof DecafThemeToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Dark-palette frame used by the dark story. */
function DarkFrame({ children }: { children: React.ReactNode }): React.ReactElement {
  const { media } = useRgxBase();
  React.useEffect(() => {
    const previous = media.getColorScheme();
    void media.setColorScheme("dark");
    return () => {
      void media.setColorScheme(previous);
    };
  }, [media]);
  return (
    <div className="dcf-palette-dark rounded-lg bg-gray-900 p-6 text-white">
      <RgxServicesProvider>{children}</RgxServicesProvider>
    </div>
  );
}

export const Default: Story = {};

export const WithBorder: Story = {
  args: { borders: true },
};

export const ThemeReactionShowcase: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-3">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Toggle Theme:
        </span>
        <DecafThemeToggleButton borders />
      </div>
      <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <DecafButton color="primary" fill="solid">
          Primary
        </DecafButton>
        <DecafButton color="secondary" fill="solid">
          Secondary
        </DecafButton>
        <DecafButton color="danger" fill="outline">
          Danger
        </DecafButton>
        <DecafBadge color="success" fill="light">
          Online
        </DecafBadge>
      </div>
    </div>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <DarkFrame>
      <div className="flex flex-wrap items-center justify-center gap-6">
        <DecafThemeToggleButton borders />
        <DecafThemeToggleButton />
        <DecafThemeToggleButton fill="solid" borders />
        <DecafThemeToggleButton size="small" borders />
      </div>
    </DarkFrame>
  ),
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: { borders: true, theme: { base: "text-primary-500" } },
};
