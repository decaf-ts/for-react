/**
 * @module stories/alert
 * @description Storybook stories for DecafAlert in the CSF3 meta pattern.
 * @summary Covers the default alert through Controls, the color gallery, layouts, action buttons,
 * non-closable and custom-icon states, close and reopen, translation, dark mode and theme override.
 * Imports `alert.css` for the enter/leave keyframes.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafAlert } from "./DecafAlert.js";
import "./alert.css";

const meta = {
  title: "Surfaces/Alert",
  component: DecafAlert,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    visible: true,
    message: "This is an alert message that stays in the page flow.",
    header: "Notice",
    color: "primary",
    layout: "baseline",
    closable: true,
    borders: false,
    animated: true,
    translatable: true,
    onClose: fn(),
    onVisibleChange: fn(),
  },
  argTypes: {
    color: {
      control: "select",
      options: [
        undefined,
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
      ],
      description: "Color token for the badge, accents and live-region role",
    },
    layout: {
      control: "inline-radio",
      options: ["baseline", "stacked"],
      description: "Content and action buttons layout",
    },
    closable: { control: "boolean", description: "Shows the close button" },
    borders: { control: "boolean", description: "Border takes the color" },
    animated: {
      control: "boolean",
      description: "Runs the enter/leave animations (close still emits onClose immediately)",
    },
  },
} satisfies Meta<typeof DecafAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default alert driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Every color token side by side (danger and warning use role alert).
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {(
        [
          ["primary", "Brand primary token"],
          ["secondary", "Secondary token"],
          ["tertiary", "Tertiary token"],
          ["success", "Item has been saved successfully!"],
          ["warning", "Your storage limit is nearing capacity."],
          ["danger", "Could not connect to the remote server."],
          ["info", "A new version is available."],
        ] as const
      ).map(([color, message]) => (
        <DecafAlert key={color} color={color} header={color} message={message} />
      ))}
      <DecafAlert color="light" icon="info-circle" header="Light" message="Neutral light token" />
      <DecafAlert color="medium" icon="info-circle" header="Medium" message="Neutral medium token" />
      <DecafAlert color="dark" icon="info-circle" header="Dark" message="Neutral dark token" />
      <DecafAlert header="Default" message="No color, neutral card" />
    </div>
  ),
};

/**
 * @description Color-matching border.
 */
export const Borders: Story = {
  args: {
    color: "success",
    borders: true,
    header: "Saved",
    message: "The border takes the success color.",
  },
};

/**
 * @description Stacked layout with action buttons on both sides.
 */
export const Stacked: Story = {
  args: {
    layout: "stacked",
    color: "warning",
    header: "Unsaved changes",
    message: "Leave this page and your changes are lost.",
    buttons: [
      { text: "Review", side: "start" },
      { text: "Discard", color: "danger" },
    ],
  },
};

/**
 * @description Baseline layout with action buttons.
 */
export const WithButtons: Story = {
  name: "With buttons",
  args: {
    color: "info",
    header: "Update available",
    message: "Restart to apply the update.",
    buttons: [{ text: "Restart", color: "info" }, "Later"],
  },
};

/**
 * @description Message only with a custom icon.
 */
export const CustomIcon: Story = {
  name: "Custom icon",
  args: { header: undefined, icon: "star", message: "Message only with a custom icon." },
};

/**
 * @description Permanent block without a close button.
 */
export const NotClosable: Story = {
  name: "Not closable",
  args: {
    closable: false,
    color: "danger",
    header: "Maintenance",
    message: "This notice cannot be closed.",
  },
};

/**
 * @description Long content wrapping inside the block.
 */
export const LongContent: Story = {
  name: "Long content",
  args: {
    color: "info",
    header: "A rather long header that keeps going to prove the block wraps correctly",
    message:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ".repeat(
        3
      ),
  },
};

/**
 * @description Translation contract with translatable true and false.
 */
export const TranslatableContent: Story = {
  name: "Translatable content",
  render: () => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <DecafAlert color="info" header="menu.dashboard" message="menu.reports" />
      <DecafAlert
        color="info"
        header="menu.dashboard"
        message="menu.reports"
        translatable={false}
      />
    </div>
  ),
};

/**
 * @description Close and reopen through the onVisibleChange callback.
 */
export const CloseAndReopen: Story = {
  name: "Close and reopen",
  render: () => {
    const [visible, setVisible] = React.useState(true);
    return (
      <div className="space-y-3">
        <DecafAlert
          visible={visible}
          onVisibleChange={setVisible}
          color="success"
          header="Saved"
          message="Close me, then reopen me."
        />
        <button
          type="button"
          className="rounded border border-gray-300 px-3 py-1 text-gray-700 dark:border-gray-600 dark:text-gray-200"
          onClick={() => setVisible(true)}
        >
          Show alert
        </button>
      </div>
    );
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
    <div className="flex flex-col gap-3 bg-gray-950 p-4">
      <DecafAlert color="primary" header="Primary" message="Brand primary token" />
      <DecafAlert color="success" header="Success" message="Item has been saved successfully!" />
      <DecafAlert
        color="warning"
        header="Warning"
        message="Your storage limit is nearing capacity."
      />
      <DecafAlert
        color="danger"
        borders
        header="Error"
        message="Could not connect to the remote server."
      />
      <DecafAlert
        layout="stacked"
        color="info"
        header="Stacked"
        message="Stacked layout with a button."
        buttons={["Details"]}
      />
      <DecafAlert header="Default" message="No color, neutral card" />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "dcf-alert flex w-full p-2 rounded-lg border" } },
};
