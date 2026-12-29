/**
 * @module stories/pin
 * @description Storybook stories for DecafPin in the CSF3 meta pattern.
 * @summary Covers the default pin through Controls, the fill/type/length galleries, state
 * galleries, the confirm flow, dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafPin } from "./DecafPin.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/Pin",
  component: DecafPin,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    label: "PIN",
    name: "pin",
    length: 4,
    type: "tel",
    inputMode: "numeric",
    onlyNumbers: true,
    isCodeHidden: true,
    mustConfirmCode: false,
    resetOnMismatch: false,
    reasonText: "",
    reasonPosition: "above",
    showIcon: false,
    fill: "outline",
    code: undefined,
    initialFocusField: 0,
    isPrevFocusableAfterClearing: true,
    isFocusingOnLastByClickIfFilled: false,
    disabled: false,
    readonly: false,
    required: false,
    autocapitalize: "off",
    introText: "component.pin.intro",
    confirmText: "component.pin.confirm",
    hint: "",
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
    onCodeChange: fn(),
    onCodeComplete: fn(),
  },
  argTypes: {
    length: { control: "number", description: "Number of one-digit boxes" },
    type: {
      control: "inline-radio",
      options: ["tel", "number", "text", "password"],
      description: "HTML input type of each box",
    },
    inputMode: { control: "text", description: "inputmode attribute for mobile keyboards" },
    onlyNumbers: { control: "boolean", description: "Restricts input to digits" },
    isCodeHidden: { control: "boolean", description: "Masks filled boxes" },
    mustConfirmCode: { control: "boolean", description: "Enables the two-step confirm flow" },
    resetOnMismatch: { control: "boolean", description: "Clears the confirm entry on a mismatch" },
    reasonText: { control: "text", description: "Translation key for the reason text" },
    reasonPosition: {
      control: "inline-radio",
      options: ["above", "below"],
      description: "Reason text placement",
    },
    showIcon: { control: "boolean", description: "Shows the optional lock icon" },
    fill: { control: "inline-radio", options: ["outline", "solid"], description: "Box border style" },
    code: { control: "text", description: "Initial or controlled pin code" },
    disabled: { control: "boolean", description: "Disables all boxes" },
    readonly: { control: "boolean", description: "Renders the read-only masked branch" },
    required: { control: "boolean", description: "Renders the required marker on the label" },
    hint: { control: "text", description: "Helper text under the field" },
  },
} satisfies Meta<typeof DecafPin>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default pin driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every fill treatment.
 */
export const Fills: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      <DecafPin name="fillOutline" label="Outline" fill="outline" />
      <DecafPin name="fillSolid" label="Solid" fill="solid" />
    </div>
  ),
};

/**
 * @description Every box input type.
 */
export const Types: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      <DecafPin name="typeTel" label="tel" type="tel" />
      <DecafPin name="typeNumber" label="number" type="number" />
      <DecafPin name="typeText" label="text" type="text" onlyNumbers={false} />
      <DecafPin name="typePassword" label="password" type="password" />
    </div>
  ),
};

/**
 * @description Box count presets.
 */
export const Lengths: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      <DecafPin name="length4" label="4 digits" length={4} />
      <DecafPin name="length6" label="6 digits" length={6} />
    </div>
  ),
};

/**
 * @description Masked, visible, disabled, error, success, icon, reason and readonly states.
 */
export const States: Story = {
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <DecafPin name="stateMasked" label="Masked (default)" code="12" />
      <DecafPin name="stateVisible" label="Visible" code="12" isCodeHidden={false} />
      <DecafPin name="stateDisabled" label="Disabled" disabled />
      <DecafPin name="stateError" label="Error" error hint="Invalid code" />
      <DecafPin name="stateSuccess" label="Success" code="1234" success />
      <DecafPin name="stateIcon" label="With icon" showIcon />
      <DecafPin name="stateReasonAbove" label="Reason above" reasonText="We sent a code to your email" />
      <DecafPin
        name="stateReasonBelow"
        label="Reason below"
        reasonText="We sent a code to your email"
        reasonPosition="below"
      />
      <DecafPin name="stateAlphanumeric" label="Alphanumeric" onlyNumbers={false} hint="Letters and digits allowed" />
      <DecafPin name="stateRequired" label="Required" required hint="4 digit code" />
      <DecafPin name="stateReadonly" label="Read only" code="1234" readonly />
      <DecafPin
        name="stateFocusLast"
        label="Click focuses last"
        code="1234"
        isFocusingOnLastByClickIfFilled
      />
    </div>
  ),
};

/**
 * @description Entry/confirm stage variations.
 */
export const Confirm: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      <DecafPin
        name="confirmPin"
        label="Confirm PIN"
        mustConfirmCode
        showIcon
        reasonText="Enter the code twice to confirm"
      />
      <DecafPin name="confirmResetOnMismatch" label="Reset on mismatch" mustConfirmCode resetOnMismatch />
    </div>
  ),
};

/**
 * @description Dark mode gallery.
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
    <div className="space-y-6 bg-gray-950 p-4">
      <DecafPin name="darkDefault" label="Default" />
      <DecafPin name="darkFilled" label="With value" code="1234" />
      <DecafPin name="darkSolid" label="Solid" fill="solid" />
      <DecafPin name="darkError" label="Error" error />
      <DecafPin name="darkDisabled" label="Disabled" disabled />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { title: "mb-1 text-center text-base font-semibold" } },
};
