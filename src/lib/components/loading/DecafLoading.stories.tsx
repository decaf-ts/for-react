/**
 * @module stories/loading
 * @description Storybook stories for DecafLoading in the CSF3 meta pattern.
 * @summary Covers the default overlay, the spinner variants, the no-spinner and no-backdrop
 * options, backdrop dismissal, auto-dismiss, translucent treatment, long content, lifecycle
 * events, progressive message updates, the no-message case and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  DecafLoading,
  type DecafLoadingHandle,
  type DecafLoadingProps,
} from "./DecafLoading.js";

const meta = {
  title: "Primitives/Loading",
  component: DecafLoading,
  parameters: { layout: "fullscreen" },
  args: {
    isOpen: true,
    spinner: undefined,
    spinnerColor: "primary",
    message: "Loading records...",
    showBackdrop: true,
    backdropDismiss: false,
    duration: 0,
    translucent: false,
    animated: true,
    keyboardClose: true,
    overlayIndex: 0,
    className: "",
    theme: undefined,
    onWillPresent: fn(),
    onPresent: fn(),
    onWillDismiss: fn(),
    onDidDismiss: fn(),
    onIsOpenChange: fn(),
  },
  argTypes: {
    spinner: {
      control: "inline-radio",
      options: ["crescent", "dots", "pulse", null],
      description: "Spinner design or null for no spinner",
    },
    spinnerColor: { control: "text", description: "Semantic palette color" },
    message: { control: "text", description: "Message shown beside the spinner" },
    duration: { control: "number", description: "Auto-dismiss duration in ms" },
    showBackdrop: { control: "boolean", description: "Render the dimmed backdrop" },
    backdropDismiss: { control: "boolean", description: "Dismiss on backdrop activation" },
    translucent: { control: "boolean", description: "Translucent blurred card" },
    animated: { control: "boolean", description: "Bind the transition classes" },
    keyboardClose: { control: "boolean", description: "Blur the active element on present" },
  },
} satisfies Meta<typeof DecafLoading>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default overlay driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Gallery of the three spinner designs inside the card.
 */
export const SpinnerVariants: Story = {
  render: (args) => (
    <div className="space-y-4">
      {(["crescent", "dots", "pulse"] as const).map((spinner) => (
        <DecafLoading
          key={spinner}
          {...args}
          overlayIndex={0}
          spinner={spinner}
          message={`Spinner: ${spinner}`}
        />
      ))}
    </div>
  ),
};

/**
 * @description Overlay with the spinner slot removed.
 */
export const NoSpinner: Story = {
  args: { spinner: null, message: "Almost there" },
};

/**
 * @description Overlay without the dimmed backdrop.
 */
export const NoBackdrop: Story = {
  args: { showBackdrop: false },
};

/**
 * @description Overlay that dismisses on backdrop click, Enter or Space.
 */
export const BackdropDismiss: Story = {
  args: { backdropDismiss: true },
};

/**
 * @description Overlay that auto-dismisses after three seconds.
 */
export const AutoDismiss: Story = {
  args: { duration: 3000, message: "Closing in three seconds" },
};

/**
 * @description Overlay with the translucent blurred card treatment.
 */
export const Translucent: Story = {
  args: { translucent: true },
};

/**
 * @description Overlay hosting a longer message wrapping inside the card.
 */
export const LongContent: Story = {
  args: {
    message:
      "Importing the selected records and validating every column against the model metadata before writing.",
  },
};

/**
 * @description Imperative presentation through the ref handle with a live event log.
 */
export const Events: Story = {
  render: (args) => {
    const ref = React.useRef<DecafLoadingHandle>(null);
    const [log, setLog] = React.useState<string[]>([]);
    const push = (entry: string) =>
      setLog((entries) => [...entries.slice(-6), entry]);
    return (
      <div className="p-4">
        <button
          type="button"
          className="rounded border border-gray-300 px-3 py-1 text-sm dark:border-gray-700 dark:text-white"
          onClick={() => void ref.current?.present()}
        >
          Present overlay
        </button>
        <pre className="mt-3 text-xs text-gray-600 dark:text-gray-300">
          {log.join("\n") || "No events yet"}
        </pre>
        <DecafLoading
          {...args}
          ref={ref}
          onWillPresent={() => push("willPresent")}
          onPresent={() => push("present")}
          onWillDismiss={(detail) => push(`willDismiss:${detail.role}`)}
          onDidDismiss={(detail) => push(`didDismiss:${detail.role}`)}
        />
      </div>
    );
  },
};

/**
 * @description Overlay without a message; the spinner stays and aria-labelledby drops.
 */
export const NoMessage: Story = {
  args: { message: undefined },
};

/**
 * @description Overlay whose message updates while presented.
 */
export const ProgressUpdate: Story = {
  render: (args) => {
    const [step, setStep] = React.useState(0);
    React.useEffect(() => {
      const id = setInterval(() => setStep((value) => (value + 1) % 4), 1200);
      return () => clearInterval(id);
    }, []);
    return <DecafLoading {...args} message={`Processing ${step + 1} of 4`} />;
  },
};

/**
 * @description Dark mode overlay gallery with an in-canvas theme toggle.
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
  render: (args: DecafLoadingProps) => {
    const [dark, setDark] = React.useState(true);
    const toggle = () => {
      setDark((value) => {
        document.documentElement.classList.toggle("dcf-palette-dark", !value);
        return !value;
      });
    };
    return (
      <div className="relative h-64 bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="absolute left-4 top-4 z-[40001] rounded border border-gray-700 px-2 py-1 text-xs text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        <DecafLoading {...args} message="Dark overlay" />
      </div>
    );
  },
};
