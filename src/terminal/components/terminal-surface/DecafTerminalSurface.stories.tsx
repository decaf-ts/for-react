/**
 * @module stories/terminal/terminal-surface
 * @description Storybook stories for {@link DecafTerminalSurface} in the CSF3 meta pattern.
 * @summary Covers the terminal surface composition: a single-select question (`Question`), a
 * multi-select question plus a secret free-text answer (`MultiAndSecret`), the approval card
 * (`Approval`), two queued interactions with the first selected (`QueueSelection`), the empty
 * rail state (`Empty`), the `Default` story and the closing `DarkMode` story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTerminalSurface } from "./DecafTerminalSurface.js";
import type { TerminalInteractionSnapshot } from "../../types.js";

function interaction(
  overrides: Partial<TerminalInteractionSnapshot> &
    Pick<TerminalInteractionSnapshot, "kind" | "payload">
): TerminalInteractionSnapshot {
  return {
    id: "i-1",
    sessionId: "story",
    status: "pending",
    createdAt: 1765300000000,
    updatedAt: 1765300000000,
    ...overrides,
  };
}

const OPTION_QUESTION: TerminalInteractionSnapshot = interaction({
  kind: "question",
  payload: {
    questions: [
      {
        header: "Deploy target",
        question: "Where should the build be deployed?",
        options: [
          { label: "Staging", description: "Ephemeral environment, reset nightly" },
          { label: "Production", description: "Customer-facing cluster" },
        ],
      },
    ],
  },
});

const MULTI_SECRET_QUESTION: TerminalInteractionSnapshot = interaction({
  id: "i-2",
  kind: "question",
  payload: {
    questions: [
      {
        header: "Test suites",
        question: "Which suites should run before the merge?",
        multiSelect: true,
        options: [
          { label: "Unit" },
          { label: "Integration" },
          { label: "End to end" },
        ],
      },
      {
        header: "Credentials",
        question: "Deploy token for the target cluster",
        secret: true,
      },
    ],
  },
});

const APPROVAL: TerminalInteractionSnapshot = interaction({
  id: "i-3",
  kind: "approval",
  payload: {
    toolName: "shell.exec",
    toolDescription: "Run a shell command in the workspace",
    arguments: { command: "npm run test:all", timeout: 600 },
    reason: "Command execution requires explicit approval",
  },
});

const meta = {
  title: "Entries/Terminal/Surface",
  component: DecafTerminalSurface,
  parameters: { layout: "padded" },
  args: {
    interactions: [OPTION_QUESTION],
    title: "",
    disabled: false,
    activeId: null,
    className: "",
    uid: "terminal-surface-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onSelect: fn(),
    onAnswer: fn(),
    onCancel: fn(),
  },
  argTypes: {
    interactions: { control: "object", description: "Interactions to render" },
    activeId: { control: "text", description: "Requested active interaction id" },
    title: { control: "text", description: "Heading; empty uses the translated default" },
    disabled: { control: "boolean", description: "Blocks every action" },
    className: { control: "text", description: "Extra classes joined to the theme root" },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over terminalSurfaceTheme" },
  },
} satisfies Meta<typeof DecafTerminalSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default surface driven by Controls with a single pending question.
 */
export const Default: Story = {};

/**
 * @description One pending single-select question with descriptions.
 */
export const Question: Story = {
  args: { interactions: [OPTION_QUESTION] },
};

/**
 * @description A multi-select question plus a secret free-text answer.
 */
export const MultiAndSecret: Story = {
  name: "Multi-select and secret",
  args: { interactions: [MULTI_SECRET_QUESTION] },
};

/**
 * @description A pending approval card with the command and remaining arguments.
 */
export const Approval: Story = {
  args: { interactions: [APPROVAL] },
};

/**
 * @description Two pending interactions with the first one selected.
 */
export const QueueSelection: Story = {
  name: "Queue selection",
  args: { interactions: [OPTION_QUESTION, APPROVAL], activeId: "i-1" },
};

/**
 * @description No pending interactions: the empty rail state and select prompt.
 */
export const Empty: Story = {
  args: { interactions: [] },
};

/**
 * @description Dark palette rendering with the `dcf-palette-dark` root class.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { interactions: [APPROVAL] },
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
