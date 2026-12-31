/**
 * @module stories/kanban-column
 * @description Storybook stories for DecafKanbanColumn in the CSF3 meta pattern.
 * @summary Covers the default column, over-limit, read-only, custom templates, dark mode and
 * theme override states.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafKanbanColumn } from "./DecafKanbanColumn.js";
import type { DecafKanbanColumnProps } from "./DecafKanbanColumn.js";
import { kanbanColumnTheme } from "./theme.js";
import type { KanbanColumnConfig, KanbanConfig } from "../../interfaces.js";

interface Task {
  id: string;
  title: string;
  status: string;
}

const column: KanbanColumnConfig = { id: "todo", title: "To do", wipLimit: 2 };

const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [column],
};

const items: readonly Task[] = [
  { id: "1", title: "Write project brief", status: "todo" },
  { id: "2", title: "Review requirements", status: "todo" },
];

const meta = {
  title: "Kanban/Column",
  component: DecafKanbanColumn<Task>,
  parameters: { layout: "padded" },
  args: {
    column,
    config,
    items,
    instanceId: "kanban-story",
    selectedId: null,
    grabbedId: null,
    readOnly: false,
    disabled: false,
    showDragHandles: true,
    columnMoves: true,
    emptyMessage: "",
    helpId: "kanban-story-keyboard-help",
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafKanbanColumnProps<Task>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default column driven by Controls.
 */
export const Default: Story = {
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};

/**
 * @description Column rendered over its WIP limit.
 */
export const OverLimit: Story = {
  args: {
    items: [...items, { id: "3", title: "Extra work", status: "todo" }],
  },
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};

/**
 * @description Read-only column: selection works, editing and moving do not.
 */
export const ReadOnly: Story = {
  args: { readOnly: true, selectedId: "1" },
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};

/**
 * @description Custom card, column header and empty-state render props.
 */
export const Templates: Story = {
  args: {
    items: [],
    renderCard: ({ task }) => <strong>{task.title}</strong>,
    renderColumnHeader: ({ column: current, count }) => (
      <span>
        {current.title} ({count})
      </span>
    ),
    renderEmpty: ({ column: current, count }) => (
      <span>
        {current?.title}: {count}
      </span>
    ),
  },
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};

/**
 * @description Column following the dark palette.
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
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};

/**
 * @description Partial theme override merged over the column theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${kanbanColumnTheme.root} rounded-xl`,
    },
  },
  render: (args) => <DecafKanbanColumn<Task> {...args} />,
};
