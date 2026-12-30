/**
 * @module stories/lang-toggle
 * @description Storybook stories for DecafLangToggleButton in the CSF3 meta pattern.
 * @summary Covers the default icon-only toggle, the bordered icon toggle, the full-label mode,
 * the header placement and the closing DarkMode and ThemeOverride stories. Selecting a language
 * calls the translate service `use` and persists the choice under `dcf-lang`.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../../services/RgxContext.js";
import { DecafHeader } from "../../structure/header/DecafHeader.js";
import { DecafLangToggleButton } from "./DecafLangToggleButton.js";

const meta = {
  title: "Utils/Lang Toggle",
  component: DecafLangToggleButton,
  parameters: { layout: "centered" },
  args: {
    theme: undefined,
    mode: "icon",
    borders: false,
    size: "default",
    shape: "round",
  },
  argTypes: {
    mode: {
      control: "inline-radio",
      options: ["icon", "full"],
      description: "Icon-only button or the active language label",
    },
    borders: { control: "boolean", description: "Adds the border treatment" },
  },
} satisfies Meta<typeof DecafLangToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Dark-palette frame used by the dark stories. */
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

export const Icon: Story = {
  args: { mode: "icon", borders: true },
};

export const Full: Story = {
  args: { mode: "full", borders: true },
};

export const InHeader: Story = {
  name: "In header",
  parameters: { layout: "fullscreen" },
  render: () => (
    <div style={{ width: "100%" }}>
      <DecafHeader title="Dashboard" />
    </div>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <DarkFrame>
      <div className="flex flex-wrap items-center gap-6">
        <DecafLangToggleButton mode="icon" borders />
        <DecafLangToggleButton mode="full" borders />
        <DecafLangToggleButton mode="full" />
      </div>
    </DarkFrame>
  ),
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: { mode: "full", theme: { full: "rounded-full px-4 text-primary-500" } },
};
