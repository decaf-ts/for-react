/**
 * @module stories/terminal/terminal-question
 * @description Storybook stories for {@link DecafTerminalQuestion} in the CSF3 meta pattern.
 * @summary Covers a single-select question with descriptions (`Default`), a multi-select
 * question (`MultiSelect`), a long wrapping option (`LongContent`), a free-text answer
 * (`FreeText`), a secret answer (`Secret`), the disabled state (`Disabled`) and the closing
 * `DarkMode` story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafTerminalQuestion } from "./DecafTerminalQuestion.js";
import type { TerminalQuestionItem } from "../../types.js";

const QUESTIONS: TerminalQuestionItem[] = [
  {
    header: "Deploy target",
    question: "Where should the build be deployed?",
    options: [
      {
        label: "Staging",
        description:
          "Ephemeral environment, reset nightly after the smoke checks finish",
      },
      { label: "Production", description: "Customer-facing cluster" },
    ],
  },
];

const meta = {
  title: "Entries/Terminal/Question",
  component: DecafTerminalQuestion,
  parameters: { layout: "padded" },
  args: {
    questions: QUESTIONS,
    disabled: false,
    className: "",
    uid: "terminal-question-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
    onAnswered: fn(),
    onCancel: fn(),
  },
  argTypes: {
    questions: { control: "object", description: "Questions to answer" },
    disabled: { control: "boolean", description: "Blocks every action" },
    className: { control: "text", description: "Extra classes joined to the theme root" },
    enableDarkMode: {
      control: "boolean",
      description: "Follows the dark palette signal when enabled",
    },
    theme: { control: "object", description: "Theme override merged over terminalQuestionTheme" },
  },
} satisfies Meta<typeof DecafTerminalQuestion>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Single-select question with option descriptions and an own-answer row.
 */
export const Default: Story = {};

/**
 * @description Multi-select question with checkbox rows.
 */
export const MultiSelect: Story = {
  name: "Multi select",
  args: {
    questions: [
      {
        header: "Test suites",
        question: "Which suites should run before the merge?",
        multiSelect: true,
        options: [
          { label: "Unit", description: "Fast checks for every component" },
          { label: "Integration" },
          { label: "End to end" },
        ],
      },
    ],
  },
};

/**
 * @description Long wrapping option labels and descriptions.
 */
export const LongContent: Story = {
  name: "Long content",
  args: {
    questions: [
      {
        header: "Release channel",
        question:
          "Which release channel should receive the build, and how long should it stay pinned?",
        options: [
          {
            label: "Canary",
            description:
              "Routes the build to the first internal cohort and keeps it pinned until the operators promote or roll it back manually",
          },
          {
            label: "General availability",
            description:
              "Supercalifragilisticexpialidociousunbreakableclusteridentifier",
          },
        ],
      },
    ],
  },
};

/**
 * @description Free-text question without options.
 */
export const FreeText: Story = {
  name: "Free text",
  args: {
    questions: [
      { header: "Release notes", question: "What changed in this release?" },
    ],
  },
};

/**
 * @description Secret free-text question rendered with a password input.
 */
export const Secret: Story = {
  name: "Secret",
  args: {
    questions: [
      {
        header: "Credentials",
        question: "Deploy token for the target cluster",
        secret: true,
      },
    ],
  },
};

/**
 * @description Disabled question form with every control blocked.
 */
export const Disabled: Story = {
  name: "Disabled",
  args: { disabled: true },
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
