/**
 * @module stories/file-input
 * @description Storybook stories for DecafFileInput in the CSF3 meta pattern.
 * @summary Covers the default file picker, the preview states, the read-only branch, dark mode
 * and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafFileInput } from "./DecafFileInput.js";
import "../error-message/error-message.css";

const meta = {
  title: "Form Elements/File Input",
  component: DecafFileInput,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "document",
    label: "Document",
    accept: ["image/*", ".pdf"],
    valueType: "base64",
    maxFileSize: 2,
    selectionPreview: true,
    required: false,
    disabled: false,
    hint: "",
    error: undefined,
    onValueChange: fn(),
    onChange: fn(),
    onBlur: fn(),
  },
} satisfies Meta<typeof DecafFileInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default file input driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Chosen preview, error, disabled and hint states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFileInput
        name="s1"
        label="Chosen image"
        value="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
      />
      <DecafFileInput
        name="s2"
        label="Error"
        error
        value="data:text/plain;base64,aGVsbG8="
        hint="Hint stays visible beside the error."
      />
      <DecafFileInput
        name="s3"
        label="Chosen pdf"
        value="/files/manual.pdf"
      />
      <DecafFileInput name="s4" label="Disabled" disabled />
    </div>
  ),
};

/**
 * @description Read-only branch.
 */
export const Readonly: Story = {
  name: "Read-only",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFileInput
        name="r1"
        label="Read-only file"
        value="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
        operation="read"
      />
      <DecafFileInput name="r2" label="Empty read-only" operation="read" />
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
    <div
      className="flex flex-col gap-4 p-4"
      style={{ backgroundColor: "#030712", minHeight: "100vh" }}
    >
      <DecafFileInput name="d1" label="Document" />
      <DecafFileInput name="d2" label="Chosen" value="/files/manual.pdf" />
      <DecafFileInput name="d3" label="Disabled" disabled />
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
