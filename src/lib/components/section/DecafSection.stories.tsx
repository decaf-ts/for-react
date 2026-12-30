/**
 * @module stories/section
 * @description Storybook stories for DecafSection in the CSF3 meta pattern.
 * @summary Covers the default unframed section, the framed variants, every padding scale, the
 * flex mode, the theme override and the dark mode gallery.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafSection } from "./DecafSection.js";
import { sectionTheme } from "./theme.js";

const meta = {
  title: "Layout/Section",
  component: DecafSection,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    framed: false,
    centered: true,
    match: false,
    borders: false,
    gap: "small",
    flexMode: false,
  },
  argTypes: {
    padding: {
      control: "select",
      options: [undefined, "blank", "small", "default", "large"],
      description: "Padding scale",
    },
    gap: {
      control: "select",
      options: ["default", "small", "medium", "large", "none"],
      description: "Grid gap preset",
    },
  },
} satisfies Meta<typeof DecafSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default unframed section driven by Controls.
 */
export const Default: Story = {
  render: (args) => (
    <DecafSection {...args}>
      <p className="text-sm">Section content</p>
    </DecafSection>
  ),
};

/**
 * @description Framed section with its frame parts forced off individually.
 */
export const Framed: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafSection framed>
        <p className="text-sm">Framed</p>
      </DecafSection>
      <DecafSection framed outline={false} rounded={false} padding="blank">
        <p className="text-sm">Unframed parts</p>
      </DecafSection>
    </div>
  ),
};

/**
 * @description Every padding scale.
 */
export const Padding: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["blank", "small", "default", "large"] as const).map((padding) => (
        <DecafSection key={padding} framed padding={padding}>
          <p className="text-sm">{padding}</p>
        </DecafSection>
      ))}
    </div>
  ),
};

/**
 * @description Grid and flex layout modes.
 */
export const FlexMode: Story = {
  name: "Flex mode",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafSection flexMode>
        <p className="text-sm">Flex mode</p>
      </DecafSection>
      <DecafSection flexMode={false}>
        <p className="text-sm">Grid mode</p>
      </DecafSection>
    </div>
  ),
};

/**
 * @description Theme override replacing the root slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    framed: true,
    theme: { root: `${sectionTheme.root} shadow-sm` },
  },
  render: (args) => (
    <DecafSection {...args}>
      <p className="text-sm">Overridden section</p>
    </DecafSection>
  ),
};

/**
 * @description Dark mode gallery.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <div className="dcf-palette-dark rounded-md bg-gray-900 p-6">
      <DecafSection framed>
        <p className="text-sm text-white">Dark section</p>
      </DecafSection>
    </div>
  ),
};
