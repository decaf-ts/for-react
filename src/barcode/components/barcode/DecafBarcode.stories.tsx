/**
 * @module stories/barcode
 * @description Storybook stories for DecafBarcode in the CSF3 meta pattern.
 * @summary Covers the default payload through Controls, every supported symbology, a large
 * payload, an invalid payload, the empty and dark-mode states and a theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BarcodeTypes } from "../../barcode-renderer/constants.js";
import { DecafBarcode } from "./DecafBarcode.js";
import { barcodeTheme } from "./theme.js";

const meta = {
  title: "Entries/Barcode",
  component: DecafBarcode,
  parameters: { layout: "padded" },
  args: {
    value: "DECAF-1234-5678",
    type: BarcodeTypes.datamatrix,
    options: { scale: 4 },
    label: "component.barcode.label",
    className: "",
    enableDarkMode: true,
    theme: undefined,
    onRenderError: fn(),
  },
  argTypes: {
    value: { control: "text", description: "Payload encoded in the barcode" },
    type: {
      control: "select",
      options: Object.values(BarcodeTypes),
      description: "Supported barcode symbology",
    },
    options: { control: "object", description: "Validated renderer option overrides" },
    label: {
      control: "text",
      description: "Accessible label translation key or text; defaults to component.barcode.label",
    },
    className: { control: "text", description: "Extra root classes" },
    enableDarkMode: { control: "boolean", description: "Follow the dark palette signal" },
    theme: { control: "object", description: "Theme override merged over barcodeTheme" },
  },
} satisfies Meta<typeof DecafBarcode>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default Data Matrix barcode driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Gallery of every supported symbology.
 */
export const Symbologies: Story = {
  name: "Symbologies",
  render: () => (
    <div className="grid gap-6 sm:grid-cols-3">
      <DecafBarcode value="DECAF-1234-5678" type={BarcodeTypes.datamatrix} />
      <DecafBarcode
        value="(01)09501101530003(17)261231"
        type={BarcodeTypes.gs1datamatrix}
      />
      <DecafBarcode value="https://example.test/item/42" type={BarcodeTypes.qrcode} />
    </div>
  ),
};

/**
 * @description Large payload rendered as a QR code.
 */
export const LargePayload: Story = {
  name: "Large payload",
  args: { value: "A".repeat(1000), type: BarcodeTypes.qrcode },
};

/**
 * @description Payload over the 4096 character limit showing the error alert.
 */
export const InvalidPayload: Story = {
  name: "Invalid payload",
  args: { value: "x".repeat(4097) },
};

/**
 * @description Whitespace-only payload showing the empty state.
 */
export const Empty: Story = {
  args: { value: "   " },
};

/**
 * @description Dark palette rendering with the `dcf-palette-dark` root class.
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
    value: "(01)09501101530003(17)261231",
    type: BarcodeTypes.gs1datamatrix,
  },
};

/**
 * @description Theme override replacing every barcode slot through `theme`.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      root: `${barcodeTheme.root} rounded-xl border border-gray-200 p-4 dark:border-gray-700`,
      container: `${barcodeTheme.container} rounded-lg bg-white p-2`,
      empty: `${barcodeTheme.empty} text-sm`,
      error: `${barcodeTheme.error} text-error-700`,
    },
  },
};
