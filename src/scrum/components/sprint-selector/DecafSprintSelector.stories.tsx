/**
 * @module stories/scrum-sprint-selector
 * @description Storybook stories for DecafSprintSelector in the CSF3 meta pattern.
 * @summary Covers the default selector, loading, empty, disabled, dark mode and theme override
 * states with a controlled host selection.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafSprintSelector } from "./DecafSprintSelector.js";
import type { DecafSprintSelectorProps } from "./DecafSprintSelector.js";
import { sprintSelectorTheme } from "./theme.js";
import type { ScrumSprint, SprintSelectionEvent } from "../../interfaces.js";

const sprints: readonly ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint 1 — Now" },
  { id: "sprint-2", title: "Sprint 2 — Next" },
  { id: "sprint-3", title: "Sprint 3 — Later" },
];

/**
 * @description Controlled harness that commits accepted selections to local state.
 * @param {DecafSprintSelectorProps} props - Selector props under test.
 * @returns {React.ReactElement} The controlled selector.
 * @function SelectorHarness
 */
function SelectorHarness(
  props: DecafSprintSelectorProps
): React.ReactElement {
  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(
    props.selectedSprintId ?? null
  );
  const handleSelected = (event: SprintSelectionEvent): void => {
    props.onSprintSelected?.(event);
    setSelectedSprintId(event.sprintId);
  };
  return (
    <DecafSprintSelector
      {...props}
      selectedSprintId={selectedSprintId}
      onSprintSelected={handleSelected}
    />
  );
}

const meta = {
  title: "Scrum/DecafSprintSelector",
  component: DecafSprintSelector,
  parameters: { layout: "padded" },
  args: {
    sprints,
    selectedSprintId: null,
    label: "",
    placeholder: "",
    disabled: false,
    loading: false,
    instanceId: "sprint-selector-story",
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafSprintSelectorProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default selector driven by Controls.
 */
export const Default: Story = {
  render: (args) => <SelectorHarness {...args} />,
};

/**
 * @description Loading selector with the translated polite status text.
 */
export const Loading: Story = {
  args: { loading: true },
  render: (args) => <SelectorHarness {...args} />,
};

/**
 * @description Selector with an empty sprint list and its empty status text.
 */
export const Empty: Story = {
  args: { sprints: [] },
  render: (args) => <SelectorHarness {...args} />,
};

/**
 * @description Disabled selector that cannot open its options.
 */
export const Disabled: Story = {
  args: { disabled: true, selectedSprintId: "sprint-1" },
  render: (args) => <SelectorHarness {...args} />,
};

/**
 * @description Selector following the dark palette.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { enableDarkMode: true },
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark">
        <Story />
      </div>
    ),
  ],
  render: (args) => <SelectorHarness {...args} />,
};

/**
 * @description Partial theme override merged over the selector theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${sprintSelectorTheme.root} rounded-xl bg-gray-50 p-3`,
    },
  },
  render: (args) => <SelectorHarness {...args} />,
};
