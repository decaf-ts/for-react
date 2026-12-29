/**
 * @module stories/toast
 * @description Storybook stories for `DecafToast` in the CSF3 meta pattern.
 * @summary Covers the full color gallery and one story per color, action-button pairs, the
 * color-matching border treatment, the stacked layout, the message-only edge case, a custom
 * icon, the translucent treatment, the three positions, duration auto-dismiss, dark mode and a
 * theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafToast } from "./DecafToast.js";
import type { ToastColor } from "../../shared/types.js";
import "./toast.css";

const COLORS: ToastColor[] = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "danger",
  "info",
  "light",
  "medium",
  "dark",
];

const meta = {
  title: "Overlays/Toast",
  component: DecafToast,
  args: {
    uid: "storybook-toast",
    isOpen: true,
    message: "This is a toast notification message.",
    header: "Notification",
    color: "primary",
    duration: 0,
    position: "bottom",
    animated: true,
    layout: "baseline",
    translucent: false,
    onWillPresent: fn(),
    onPresent: fn(),
    onWillDismiss: fn(),
    onDidDismiss: fn(),
  },
  argTypes: {
    color: {
      control: "select",
      options: [...COLORS, ""],
    },
    position: { control: "inline-radio", options: ["top", "middle", "bottom"] },
    layout: { control: "inline-radio", options: ["baseline", "stacked"] },
    translucent: { control: "boolean" },
    animated: { control: "boolean" },
  },
} satisfies Meta<typeof DecafToast>;

export default meta;
type Story = StoryObj<typeof meta>;

function InlineGallery({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="dcf-toast-inline flex max-w-md flex-col gap-3 p-4">
      {children}
    </div>
  );
}

/** @description Default open toast driven by Controls. */
export const Default: Story = {};

/** @description Gallery of every color variant token. */
export const AllColorVariants: Story = {
  render: () => (
    <InlineGallery>
      {COLORS.map((color) => (
        <DecafToast
          key={color}
          uid={`storybook-toast-${color}`}
          isOpen
          animated={false}
          duration={0}
          color={color}
          header={color}
          message={`Toast using the ${color} color token.`}
        />
      ))}
      <DecafToast
        uid="storybook-toast-default"
        isOpen
        animated={false}
        duration={0}
        header="Default (No Color)"
        message="Neutral Flowbite card with default icon."
      />
    </InlineGallery>
  ),
  args: { animated: false },
};

export const Primary: Story = {
  args: { color: "primary", header: "Primary Variant", message: "Using project primary brand token." },
};
export const Secondary: Story = {
  args: { color: "secondary", header: "Secondary Variant", message: "Using project secondary color token." },
};
export const Tertiary: Story = {
  args: { color: "tertiary", header: "Tertiary Variant", message: "Using project tertiary color token." },
};
export const Success: Story = {
  args: { color: "success", header: "Success", message: "Item has been saved successfully!" },
};
export const Warning: Story = {
  args: { color: "warning", header: "Warning", message: "Your storage limit is nearing capacity." },
};
export const Danger: Story = {
  args: { color: "danger", header: "Error Occurred", message: "Could not connect to the remote server." },
};
export const Info: Story = {
  args: { color: "info", header: "Information", message: "A new version of the app is available." },
};
export const Light: Story = {
  args: { color: "light", header: "Light Variant", message: "Clean light neutral appearance." },
};
export const Medium: Story = {
  args: { color: "medium", header: "Medium Variant", message: "Subtle medium-contrast neutral styling." },
};
export const Dark: Story = {
  args: { color: "dark", header: "Dark Variant", message: "High-contrast dark badge styling." },
};
export const DefaultCard: Story = {
  args: { color: undefined, header: "Default Card", message: "Standard neutral card without a specific status color." },
};

export const WithActionButtons: Story = {
  args: {
    color: "primary",
    header: "Message Archived",
    message: "Conversation has been moved to archive.",
    buttons: [
      { text: "Undo", role: "confirm" },
      { text: "Dismiss", role: "cancel" },
    ],
  },
};

export const DangerWithRetryButton: Story = {
  args: {
    color: "danger",
    header: "Upload Failed",
    message: "Failed to upload attachment.",
    buttons: [
      { text: "Retry", role: "retry" },
      { text: "Cancel", role: "cancel" },
    ],
  },
};

/** @description Border matches the icon color when `borders` is on. */
export const BorderColors: Story = {
  render: () => (
    <InlineGallery>
      {(["primary", "success", "warning", "danger", "info"] as ToastColor[]).map(
        (color) => (
          <DecafToast
            key={color}
            uid={`storybook-toast-border-${color}`}
            isOpen
            animated={false}
            duration={0}
            color={color}
            borders
            header={`${color} border`}
            message="Border input set to true — border takes the icon color."
          />
        )
      )}
    </InlineGallery>
  ),
  args: { animated: false },
};

export const StackedLayout: Story = {
  render: () => (
    <InlineGallery>
      {(["warning", "danger", "success", "primary", "info", "dark"] as ToastColor[]).map(
        (color) => (
          <DecafToast
            key={color}
            uid={`storybook-toast-stacked-${color}`}
            isOpen
            animated={false}
            duration={0}
            layout="stacked"
            color={color}
            header={`${color} stacked`}
            message="A stacked toast using the column layout."
            buttons={[
              { text: "Restart Now", role: "confirm" },
              { text: "Later", role: "cancel" },
            ]}
          />
        )
      )}
    </InlineGallery>
  ),
  args: { animated: false },
};

export const MessageOnly: Story = {
  args: { color: "success", header: undefined, message: "Changes saved in real-time." },
};

export const CustomIcon: Story = {
  args: {
    color: "primary",
    icon: "rocket",
    header: "Deployment Ready",
    message: "Your branch has passed all checks and is ready to deploy.",
  },
};

export const TranslucentBackdrop: Story = {
  args: { color: "primary", translucent: true, header: "Translucent Toast", message: "Renders with backdrop blur effect." },
};

export const PositionTop: Story = {
  args: { color: "info", position: "top", header: "Top Position", message: "Anchored to the top of the viewport." },
};
export const PositionMiddle: Story = {
  args: { color: "primary", position: "middle", header: "Middle Position", message: "Centered in the middle of the viewport." },
};
export const PositionBottom: Story = {
  args: { color: "primary", position: "bottom", header: "Bottom Position", message: "Anchored to the bottom of the viewport." },
};

/** @description A positive duration auto-dismisses the toast after 3 seconds. */
export const AutoDismiss: Story = {
  name: "Auto dismiss",
  args: {
    color: "success",
    header: "Auto Dismiss",
    message: "This toast dismisses itself after 3 seconds.",
    duration: 3000,
  },
};

/** @description Dark palette rendering of the status toasts. */
export const DarkMode: Story = {
  render: () => (
    <div className="dcf-palette-dark min-h-[400px] bg-gray-900">
      <InlineGallery>
        {(
          [
            ["primary", "Brand primary token"],
            ["success", "Item has been saved successfully!"],
            ["warning", "Your storage limit is nearing capacity."],
            ["danger", "Could not connect to the remote server."],
            ["info", "A new version of the app is available."],
          ] as Array<[ToastColor, string]>
        ).map(([color, message]) => (
          <DecafToast
            key={color}
            uid={`storybook-toast-dark-${color}`}
            isOpen
            animated={false}
            duration={0}
            color={color}
            header={color}
            message={message}
          />
        ))}
      </InlineGallery>
    </div>
  ),
  args: { animated: false },
};

/** @description Theme override on the base slot. */
export const ThemeOverride: Story = {
  args: {
    uid: "storybook-toast-theme",
    theme: { base: "dcf-toast-wrapper flex items-center w-full max-w-sm p-4 bg-white rounded-lg shadow-lg border" },
    header: "Theme override",
    message: "The base slot classes were replaced through the theme prop.",
  },
};
