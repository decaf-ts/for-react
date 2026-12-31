/**
 * @module stories/dialog
 * @description Storybook stories for DecafDialog in the CSF3 meta pattern.
 * @summary Covers the default dialog with header, body and footer through Controls, the size
 * presets, fullscreen toggle, resize handle, blank body, headless mode, dark mode and the
 * theme override.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafButton } from "../button/DecafButton.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafDialog, type DecafDialogProps } from "./DecafDialog.js";

function DialogDemo(props: DecafDialogProps) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <DecafButton onClick={() => setOpen(true)}>Open dialog</DecafButton>
      <DecafDialog
        {...props}
        open={open}
        onOpenChange={setOpen}
        onClose={() => undefined}
        titleIcon={<DecafIcon name="folder" />}
        footer={
          <>
            <DecafButton fill="clear" color="default" onClick={() => setOpen(false)}>
              Cancel
            </DecafButton>
            <DecafButton onClick={() => setOpen(false)}>Confirm</DecafButton>
          </>
        }
      >
        {props.children ?? (
          <p>
            Dialog body content. The dialog keeps the header, body and footer regions framed
            with the library tokens.
          </p>
        )}
      </DecafDialog>
    </div>
  );
}

const meta = {
  title: "Overlays/Dialog",
  component: DecafDialog,
  parameters: { layout: "fullscreen" },
  args: {
    title: "Dialog title",
    description: "Short description under the title",
    size: "default",
    bodySize: "default",
    maxHeight: "inherit",
    fullscreenToggle: false,
    resizable: false,
    backdropBlur: true,
    closeOnEscape: true,
    closeDisabled: false,
    headless: false,
  },
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["small", "default", "large", "xlarge", "expand", "full"],
      description: "Width preset of the dialog",
    },
    bodySize: {
      control: "inline-radio",
      options: ["default", "blank"],
      description: "Body padding preset",
    },
    maxHeight: {
      control: "inline-radio",
      options: ["inherit", "auto"],
      description: "Height limit preset",
    },
    fullscreenToggle: { control: "boolean" },
    resizable: { control: "boolean" },
    backdropBlur: { control: "boolean" },
    closeOnEscape: { control: "boolean" },
    closeDisabled: { control: "boolean" },
    headless: { control: "boolean" },
  },
  render: (args) => <DialogDemo {...args} />,
} satisfies Meta<typeof DecafDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default windowed dialog. */
export const Default: Story = {};

/** @description Large width preset. */
export const Large: Story = { args: { size: "large" } };

/** @description Fullscreen toggle in the header. */
export const FullscreenToggle: Story = {
  args: { fullscreenToggle: true, title: "Fullscreen toggle" },
};

/** @description Resize handle in the bottom-end corner. */
export const Resizable: Story = {
  args: { resizable: true, title: "Resizable dialog" },
};

/** @description Blank body padding. */
export const BlankBody: Story = {
  args: { bodySize: "blank", title: "Blank body" },
};

/** @description Headless dialog with only the projected content. */
export const Headless: Story = {
  args: { headless: true, title: "Headless" },
  render: (args) => (
    <DialogDemo {...args}>
      <p>Headless content alone in the dialog.</p>
    </DialogDemo>
  ),
};

/** @description Dark mode variant. */
export const DarkMode: Story = {
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark">
        <Story />
      </div>
    ),
  ],
};

/** @description Theme override on the dialog surface classes. */
export const ThemeOverride: Story = {
  args: { theme: { dialog: "bg-primary-50 text-primary-900" } },
};
