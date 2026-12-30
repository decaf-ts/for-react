/**
 * @module stories/scanner
 * @description Storybook stories for DecafScanner in the CSF3 meta pattern.
 * @summary Covers the default format set, a retail format set (`ean_13`, `upc_a`), the close button, the scanner
 * without crop mask or manual entry, a short manual-entry limit, the fullscreen scanner, the dark palette and a theme
 * override. The hardware canvas needs a real camera, browser permission and the optional ZXing browser and library
 * peer packages installed; without them or without a camera the translated error state opens, which is also a
 * covered state.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafScanner } from "./DecafScanner.js";
import { SCANNER_FORMATS, scannerTheme } from "./theme.js";

const meta = {
  title: "Entries/Scanner",
  component: DecafScanner,
  parameters: { layout: "padded" },
  args: {
    formats: undefined,
    pauseAfterScan: 2000,
    showCropMask: true,
    allowManualInput: true,
    manualMaxLength: 256,
    showClose: false,
    fullscreen: false,
    className: "max-w-md",
    uid: "scanner-story-uid",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onScanned: fn(),
    onFailed: fn(),
    onClosed: fn(),
  },
  argTypes: {
    formats: {
      control: "check",
      options: [...SCANNER_FORMATS],
      description:
        "Accepted formats; unset accepts data_matrix, code_128 and qr_code",
    },
    pauseAfterScan: {
      control: "number",
      description: "Milliseconds during which reads are ignored after an emission",
    },
    showCropMask: {
      control: "boolean",
      description: "Draws the decorative scan-area overlay",
    },
    allowManualInput: {
      control: "boolean",
      description: "Shows the manual-entry toolbar button",
    },
    manualMaxLength: {
      control: "number",
      description: "Maximum number of characters of a manual entry",
    },
    showClose: {
      control: "boolean",
      description: "Shows a close button that emits closedEvent",
    },
    fullscreen: {
      control: "boolean",
      description: "Covers the whole viewport instead of the embedded frame",
    },
    className: {
      control: "text",
      description: "Extra classes joined to the root slot",
    },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: {
      control: "object",
      description: "Theme override merged over scannerTheme",
    },
  },
} satisfies Meta<typeof DecafScanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default scanner driven by Controls. Needs a real camera, browser permission and the optional zxing
 * peer packages installed in the host.
 */
export const Default: Story = {};

/**
 * @description Retail barcode formats (`ean_13`, `upc_a`).
 */
export const RetailFormats: Story = {
  name: "Retail formats",
  args: { formats: ["ean_13", "upc_a"] },
};

/**
 * @description Scanner with a close button that emits `onClosed`.
 */
export const WithClose: Story = {
  name: "With close button",
  args: { showClose: true },
};

/**
 * @description Scanner without the crop mask or manual-entry button.
 */
export const Minimal: Story = {
  name: "No crop mask, no manual entry",
  args: { showCropMask: false, allowManualInput: false },
};

/**
 * @description Manual entry limited to 13 characters.
 */
export const ShortManualEntry: Story = {
  name: "Manual entry limited to 13 characters",
  args: { manualMaxLength: 13 },
};

/**
 * @description Fullscreen scanner with a close button.
 */
export const Fullscreen: Story = {
  args: { fullscreen: true, showClose: true },
};

/**
 * @description Scanner rendered with the dark palette active.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return (
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
  args: { showClose: true },
};

/**
 * @description Theme override replacing the root, toolbar and dialog slots through `theme`.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      root: `${scannerTheme.root} max-w-sm rounded-xl`,
      toolbar: `${scannerTheme.toolbar} justify-between`,
      dialog: `${scannerTheme.dialog} rounded-xl`,
    },
  },
};
