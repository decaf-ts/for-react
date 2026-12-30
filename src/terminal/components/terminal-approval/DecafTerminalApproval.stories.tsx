/**
 * @module stories/terminal/terminal-approval
 * @description Storybook stories for {@link DecafTerminalApproval} in the CSF3 meta pattern.
 * @summary Covers the approval card with a shell command and arguments (`Default`), the
 * tool-only payload without arguments (`NoArguments`), the "Allow and switch to" row with its
 * choices dropdown (`OperationChoices`), the card without the "Always allow" row
 * (`WithoutAlways`), the disabled state (`Disabled`), a large arguments block (`LongContent`)
 * and the closing `DarkMode` story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTerminalApproval } from "./DecafTerminalApproval.js";
import type { TerminalApprovalPayload } from "../../types.js";

const PAYLOAD: TerminalApprovalPayload = {
  toolName: "shell.exec",
  toolDescription: "Run a shell command in the workspace",
  arguments: { command: "npm run test:fast", timeout: 600 },
  reason: "Command execution requires explicit approval",
};

const LONG_ARGUMENTS = {
  command: 'npm run test:fast -- --include="**/terminal-*.spec.ts"',
  timeout: 600000,
  cwd: "/workspace/for-react",
  env: {
    NODE_ENV: "test",
    CI: "true",
    LOG_LEVEL: "debug",
    SOURCE_MAP: "inline",
  },
  files: [
    "src/terminal/components/terminal-approval/DecafTerminalApproval.tsx",
    "src/terminal/components/terminal-question/DecafTerminalQuestion.tsx",
  ],
};

const meta = {
  title: "Entries/Terminal/Approval",
  component: DecafTerminalApproval,
  parameters: { layout: "padded" },
  args: {
    payload: PAYLOAD,
    reason: null,
    disabled: false,
    className: "",
    uid: "terminal-approval-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onDecide: fn(),
    onCancel: fn(),
  },
  argTypes: {
    payload: { control: "object", description: "Approval payload of the pending tool call" },
    reason: { control: "text", description: "Host reason overriding the payload reason" },
    disabled: { control: "boolean", description: "Blocks every decision, choice and cancel" },
    className: { control: "text", description: "Extra classes joined to the theme root" },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over terminalApprovalTheme" },
  },
} satisfies Meta<typeof DecafTerminalApproval>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Approval card with a shell command, description, reason and arguments.
 */
export const Default: Story = {};

/**
 * @description "Allow and switch to" row with the choices dropdown and a default choice.
 */
export const OperationChoices: Story = {
  name: "Operation choices",
  args: {
    payload: {
      ...PAYLOAD,
      defaultChoice: "plan",
      choices: [
        { value: "auto", label: "Auto edit", icon: "edit", tone: "primary" },
        { value: "plan", label: "Plan mode", icon: "list" },
        {
          value: "bypass",
          label: "Bypass permissions",
          icon: "alert-triangle",
          tone: "warning",
        },
        { value: "lock", label: "Read only", icon: "lock", tone: "danger" },
      ],
    },
  },
};

/**
 * @description Approval card without the "Always allow this command" row.
 */
export const WithoutAlways: Story = {
  name: "Without always allow",
  args: { payload: { ...PAYLOAD, disableAlways: true } },
};

/**
 * @description Tool-only payload without description, reason or arguments.
 */
export const NoArguments: Story = {
  name: "No arguments",
  args: { payload: { toolName: "shell.exec" } },
};

/**
 * @description Disabled card with every control blocked.
 */
export const Disabled: Story = {
  name: "Disabled",
  args: { disabled: true },
};

/**
 * @description Large arguments block exercising the scrollable JSON area.
 */
export const LongContent: Story = {
  name: "Long content",
  args: { payload: { ...PAYLOAD, arguments: LONG_ARGUMENTS } },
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
