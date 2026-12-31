/**
 * @module stories/terminal/terminal-emulator
 * @description Storybook stories for {@link DecafTerminalEmulator} in the CSF3 meta pattern.
 * @summary Covers the real component driven by Controls (`Default`), the read-only state
 * (`ReadOnly`), the limits and typography inputs (`CustomLimits`), the streamed output and
 * snapshot restore methods through the React 19 ref handle (`StreamedOutput`) and the closing
 * `DarkMode` story. The emulator needs the optional peer packages `@xterm/xterm` and
 * `@xterm/addon-fit`; without them the translated unavailable status renders, which is also a
 * covered state.
 */
import React, { useRef } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  DecafTerminalEmulator,
  type DecafTerminalEmulatorHandle,
  type DecafTerminalEmulatorProps,
} from "./DecafTerminalEmulator.js";

const OUTPUT = "$ npm run test:fast\r\n12 passed\r\n";
const SNAPSHOT = { screen: "restored screen\r\n", cols: 80, rows: 24 };

function StreamedOutputStory(
  args: DecafTerminalEmulatorProps
): React.ReactElement {
  const terminal = useRef<DecafTerminalEmulatorHandle>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="h-(--dcf-control-height) cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-primary-500 dark:border-gray-700 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.05]"
          onClick={() => terminal.current?.write(OUTPUT)}
        >
          Write output
        </button>
        <button
          type="button"
          className="h-(--dcf-control-height) cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-primary-500 dark:border-gray-700 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.05]"
          onClick={() => terminal.current?.reset(SNAPSHOT)}
        >
          Restore snapshot
        </button>
      </div>
      <div className="h-72 w-full">
        <DecafTerminalEmulator {...args} ref={terminal} />
      </div>
      <button
        type="button"
        className="h-(--dcf-control-height) w-fit cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-primary-500 dark:border-gray-700 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.05]"
      >
        Following control
      </button>
    </div>
  );
}

const meta = {
  title: "Entries/Terminal/Emulator",
  component: DecafTerminalEmulator,
  parameters: { layout: "padded" },
  args: {
    writable: true,
    scrollback: 1000,
    maxCols: undefined,
    maxRows: undefined,
    ariaLabel: "",
    fontFamily: "",
    fontSize: undefined,
    className: "",
    uid: "terminal-emulator-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onData: fn(),
    onResize: fn(),
  },
  argTypes: {
    writable: {
      control: "boolean",
      description: "Allow typing; false disables stdin and skips focus",
    },
    scrollback: {
      control: "number",
      description: "xterm scrollback lines (clamped to zero)",
    },
    maxCols: { control: "number", description: "Optional fitted grid column clamp" },
    maxRows: { control: "number", description: "Optional fitted grid row clamp" },
    ariaLabel: {
      control: "text",
      description: "Accessible name; empty uses the translated fallback",
    },
    fontFamily: {
      control: "text",
      description: "Explicit font family; empty uses the screen node font",
    },
    fontSize: {
      control: "number",
      description: "Explicit font size in px; undefined uses the screen node size",
    },
    className: { control: "text", description: "Extra classes joined to the theme root" },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over terminalEmulatorTheme" },
  },
} satisfies Meta<typeof DecafTerminalEmulator>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description The emulator driven by Controls; without the optional xterm peers the
 * translated unavailable status renders, which is a covered state.
 */
const frame = (args: DecafTerminalEmulatorProps): React.ReactElement => (
  <div className="h-72 w-full">
    <DecafTerminalEmulator {...args} />
  </div>
);

export const Default: Story = {
  render: (args) => frame(args),
};

/**
 * @description Read-only terminal: stdin disabled and the component does not take focus.
 */
export const ReadOnly: Story = {
  name: "Read only",
  args: { writable: false },
  render: (args) => frame(args),
};

/**
 * @description Explicit limits, scrollback, accessible name and typography.
 */
export const CustomLimits: Story = {
  name: "Custom limits and typography",
  args: {
    scrollback: 200,
    maxCols: 80,
    maxRows: 20,
    ariaLabel: "Build shell",
    fontFamily: "ui-monospace",
    fontSize: 15,
  },
  render: (args) => frame(args),
};

/**
 * @description Streamed output and snapshot restore through the public `write()` and
 * `reset(snapshot)` handle methods.
 */
export const StreamedOutput: Story = {
  name: "Streamed output",
  args: { ariaLabel: "Build shell", className: "" },
  render: (args) => <StreamedOutputStory {...args} />,
};

/**
 * @description Dark palette rendering with the `dcf-palette-dark` root class.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { ariaLabel: "Build shell" },
  render: (args) => frame(args),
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
};
