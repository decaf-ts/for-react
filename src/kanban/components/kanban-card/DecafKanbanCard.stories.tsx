/**
 * @module stories/kanban-card
 * @description Storybook stories for DecafKanbanCard in the CSF3 meta pattern.
 * @summary Covers the default card, every state, both move-action sets, dark mode and theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafKanbanCard } from "./DecafKanbanCard.js";
import type { DecafKanbanCardProps } from "./DecafKanbanCard.js";
import { kanbanCardTheme } from "./theme.js";
import type { KanbanColumnConfig, KanbanConfig } from "../../interfaces.js";

interface Task {
  id: string;
  title: string;
  status: string;
}

const column: KanbanColumnConfig = { id: "todo", title: "To do" };

const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [column, { id: "done", title: "Done" }],
};

const task: Task = { id: "1", title: "Write project brief", status: "todo" };

const meta = {
  title: "Kanban/Card",
  component: DecafKanbanCard<Task>,
  parameters: { layout: "centered" },
  args: {
    task,
    config,
    column,
    index: 0,
    count: 3,
    selected: false,
    grabbed: false,
    readOnly: false,
    disabled: false,
    showHandle: true,
    columnMoves: true,
    helpId: null,
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafKanbanCardProps<Task>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default card driven by Controls.
 */
export const Default: Story = {
  render: (args) => <DecafKanbanCard<Task> {...args} />,
};

/**
 * @description Gallery of the default, selected, grabbed, read-only and disabled states.
 */
export const States: Story = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      <DecafKanbanCard<Task> {...args} />
      <DecafKanbanCard<Task> {...args} selected />
      <DecafKanbanCard<Task> {...args} grabbed />
      <DecafKanbanCard<Task> {...args} readOnly />
      <DecafKanbanCard<Task> {...args} disabled />
    </div>
  ),
};

/**
 * @description Gallery of the multi-column (previous/next) and single-column (up/down) move buttons.
 */
export const MoveActions: Story = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      <DecafKanbanCard<Task> {...args} columnMoves index={1} />
      <DecafKanbanCard<Task> {...args} columnMoves={false} index={1} />
    </div>
  ),
};

/**
 * @description Card following the dark palette.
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
  render: (args) => <DecafKanbanCard<Task> {...args} />,
};

/**
 * @description Partial theme override merged over the card theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${kanbanCardTheme.root} rounded-xl bg-gray-50`,
    },
  },
  render: (args) => <DecafKanbanCard<Task> {...args} />,
};
