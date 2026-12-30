/**
 * @module stories/math-input
 * @description Storybook stories for the MathLive-backed math input component.
 * @summary Covers the default controlled value, the empty field, the disabled (read-only) field,
 * the `small`/`default`/`large` size gallery, the error/success/read-only state gallery, a caller
 * `className` extension, the dark palette and the theme override. Imports the math stylesheets
 * so the `math-field` parts and the body-level close button are styled in Storybook.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafMathInput } from "./DecafMathInput.js";
import "./math-input.css";
import "./math-keyboard.css";

const meta = {
  title: "Libraries/Math/Math Input",
  component: DecafMathInput,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "formula",
    label: "Formula",
    value: "\\frac{1}{2} x^{2}",
    placeholder: "Type a formula",
    disabled: false,
    readonly: false,
    required: false,
    size: "large",
    className: "",
    enableDarkMode: true,
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Math field size preset; defaults to large",
    },
    required: { control: "boolean", description: "Required mark on the label" },
    disabled: { control: "boolean", description: "Read-only disabled state" },
    readonly: { control: "boolean", description: "Read-only state" },
  },
} satisfies Meta<typeof DecafMathInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default math input driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Empty math field.
 */
export const Empty: Story = {
  args: {
    value: "",
  },
};

/**
 * @description Disabled (read-only) math field.
 */
export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

/**
 * @description Every supported field size.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafMathInput name="small" label="Small" size="small" value="\\frac{1}{2} x^{2}" />
      <DecafMathInput name="default" label="Default" size="default" value="\\frac{1}{2} x^{2}" />
      <DecafMathInput name="large" label="Large" size="large" value="\\frac{1}{2} x^{2}" />
    </div>
  ),
};

/**
 * @description Error, success and read-only states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafMathInput
        name="error"
        label="Error"
        value="\\frac{1}{2} x^{2}"
        error
        hint="Invalid formula"
      />
      <DecafMathInput name="success" label="Success" value="\\frac{1}{2} x^{2}" success />
      <DecafMathInput name="readonly" label="Read-only" value="\\frac{1}{2} x^{2}" readonly />
    </div>
  ),
};

/**
 * @description Caller classes appended to the math field.
 */
export const CallerClasses: Story = {
  name: "Caller classes",
  args: {
    className: "max-w-md border border-gray-200 rounded-lg dark:border-gray-700",
  },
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
    <div className="flex flex-col gap-4 bg-gray-950 p-4">
      <DecafMathInput name="dark" label="Formula" value="\\frac{1}{2} x^{2}" />
      <DecafMathInput name="dark-error" label="Error" value="\\frac{1}{2} x^{2}" error hint="Hint text" />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { hint: "mt-1 text-xs text-gray-500" } },
};
