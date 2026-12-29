/**
 * @module stories/modal-confirm
 * @description Storybook stories for `DecafModalConfirm` in the CSF3 meta pattern.
 * @summary Covers the plain confirm layout, the alert layout, the typed confirmation code gate,
 * custom button colors, dark mode and a theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafModalConfirm } from "./DecafModalConfirm.js";
import "./modal.css";

const meta = {
  title: "Overlays/ModalConfirm",
  component: DecafModalConfirm,
  parameters: { layout: "fullscreen" },
  args: {
    uid: "storybook-modal-confirm",
    isOpen: true,
    title: "Delete User",
    role: "delete",
    data: { uid: "42", item: "User", pk: "id" },
    alert: false,
    showCancelButton: true,
    showConfirmButton: true,
    requireConfirmCode: false,
    onWillDismiss: fn(),
    onDidDismiss: fn(),
    onIsOpenChange: fn(),
  },
  argTypes: {
    buttonColor: {
      control: "select",
      options: [
        "primary",
        "secondary",
        "tertiary",
        "success",
        "warning",
        "info",
        "danger",
        "light",
        "medium",
        "dark",
      ],
    },
  },
} satisfies Meta<typeof DecafModalConfirm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Plain confirmation dialog with cancel and confirm buttons. */
export const Default: Story = {};

/** @description Alert layout with the single OK button. */
export const Alert: Story = {
  args: { alert: true, title: "Alert", message: "Something needs your attention." },
};

/** @description Confirmation code gate that locks the confirm button until typed. */
export const ConfirmCode: Story = {
  args: { requireConfirmCode: true },
};

/** @description Custom confirm button and badge color. */
export const CustomButtonColor: Story = {
  args: { buttonColor: "primary", title: "Update User" },
};

/** @description Dark palette rendering. */
export const DarkMode: Story = {
  render: (args) => (
    <div className="dcf-palette-dark flex min-h-[500px] items-center justify-center bg-gray-900">
      <DecafModalConfirm {...args} />
    </div>
  ),
  args: { uid: "storybook-modal-confirm-dark" },
};

/** @description Theme override on the confirm body and button grid. */
export const ThemeOverride: Story = {
  args: {
    theme: {
      buttonsGrid: "justify-center",
      title: "text-danger",
    },
  },
};
