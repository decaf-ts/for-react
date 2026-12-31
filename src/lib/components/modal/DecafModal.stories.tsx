/**
 * @module stories/modal
 * @description Storybook stories for `DecafModal` in the CSF3 meta pattern.
 * @summary Covers the default open modal, expandable and fullscreen variants, lightbox, blank
 * and transparent header variants, the loading state, dark mode and a theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafModal } from "./DecafModal.js";
import "./modal.css";

const meta = {
  title: "Overlays/Modal",
  component: DecafModal,
  parameters: { layout: "fullscreen" },
  args: {
    uid: "storybook-modal",
    isOpen: true,
    title: "Modal title",
    inlineContent: "<p>Inline content rendered inside the modal.</p>",
    inlineContentPosition: "bottom",
    fullscreen: false,
    expandable: false,
    lightBox: false,
    blank: false,
    headerTransparent: false,
    headerBackground: "transparent",
    showHeader: true,
    showCloseButton: true,
    borders: true,
    className: "",
    onWillDismiss: fn(),
    onDidDismiss: fn(),
    onIsOpenChange: fn(),
  },
  argTypes: {
    inlineContentPosition: {
      control: "inline-radio",
      options: ["top", "bottom"],
    },
    headerBackground: {
      control: "select",
      options: ["transparent", "primary", "secondary", "success", "danger", "dark"],
    },
  },
} satisfies Meta<typeof DecafModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default open modal with inline content. */
export const Default: Story = {};

/** @description Expandable panel with the header expand toggle. */
export const Expandable: Story = {
  args: { expandable: true },
};

/** @description Fullscreen panel without the expand toggle. */
export const Fullscreen: Story = {
  args: { fullscreen: true, title: "Fullscreen modal" },
};

/** @description Lightbox panel with a colored transparent header. */
export const LightBox: Story = {
  args: {
    lightBox: true,
    headerBackground: "primary",
    title: "Lightbox title",
    inlineContent: "<p>Lightbox content with a floating header.</p>",
  },
};

/** @description Blank fullscreen lightbox: content over the backdrop without a panel surface. */
export const Blank: Story = {
  name: "Blank",
  args: {
    lightBox: true,
    fullscreen: true,
    blank: true,
    title: "",
    inlineContent: '<img src="assets/icons/icon-512.webp" alt="" />',
  },
};

/** @description Transparent header over the panel body. */
export const TransparentHeader: Story = {
  args: { headerTransparent: true, title: "Transparent header" },
};

/** @description Loading state shown when no content source is provided. */
export const Loading: Story = {
  args: { inlineContent: undefined, title: "Loading content" },
};

/** @description Dark palette rendering with the palette class on the host. */
export const DarkMode: Story = {
  render: (args) => (
    <div className="dcf-palette-dark flex min-h-[500px] items-center justify-center bg-gray-900">
      <DecafModal {...args} />
    </div>
  ),
  args: { title: "Dark modal", uid: "storybook-modal-dark" },
};

/** @description Theme override on the panel slot. */
export const ThemeOverride: Story = {
  args: {
    theme: { panel: "shadow-2xl" },
    title: "Theme override",
  },
};
