/**
 * @module stories/kanban-board
 * @description Storybook stories for DecafKanbanBoard in the CSF3 meta pattern.
 * @summary Covers the default board, empty, read-only, disabled, loading, error, WIP limit,
 * filtered, custom templates, caller classes, dark mode and theme override states.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafKanbanBoard } from "./DecafKanbanBoard.js";
import type { DecafKanbanBoardProps } from "./DecafKanbanBoard.js";
import { kanbanBoardTheme } from "./theme.js";
import type {
  KanbanColumnConfig,
  KanbanConfig,
  TaskMoveEvent,
  TaskReorderEvent,
} from "../../interfaces.js";

interface Task {
  id: string;
  title: string;
  status: string;
}

const columns: readonly KanbanColumnConfig[] = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress", wipLimit: 2 },
  { id: "review", title: "Review" },
  { id: "done", title: "Done" },
];

const items: readonly Task[] = [
  { id: "1", title: "Write project brief", status: "todo" },
  { id: "2", title: "Review requirements", status: "todo" },
  { id: "3", title: "Build navigation", status: "doing" },
  { id: "4", title: "Add keyboard support", status: "doing" },
  { id: "5", title: "Check contrast", status: "review" },
  { id: "6", title: "Update documentation", status: "review" },
  { id: "7", title: "Publish release", status: "done" },
];

const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns,
};

/**
 * @description Controlled harness that applies accepted moves to local state.
 * @param {object} props - Board props under test.
 * @returns {React.ReactElement} The controlled board.
 * @function BoardHarness
 */
function BoardHarness(
  props: DecafKanbanBoardProps<Task>
): React.ReactElement {
  const [tasks, setTasks] = useState<readonly Task[]>(props.items ?? items);
  const commit = (task: Task, column: string, index: number): void => {
    setTasks((all) => {
      const remaining = all.filter((entry) => entry.id !== task.id);
      const nextTask = { ...task, status: column };
      const destination = remaining.filter(
        (entry) => entry.status === column
      );
      destination.splice(Math.max(0, Math.min(index, destination.length)), 0, nextTask);
      const before = destination[destination.indexOf(nextTask) + 1];
      const insertAt = before
        ? remaining.indexOf(before)
        : remaining.reduce(
            (last, entry, position) =>
              entry.status === column ? position + 1 : last,
            remaining.length
          );
      remaining.splice(insertAt, 0, nextTask);
      return remaining;
    });
  };
  const onTaskMoved = (event: TaskMoveEvent<Task>): void => {
    props.onTaskMoved?.(event);
    commit(event.task, event.toColumn, event.currentIndex);
  };
  const onTaskReordered = (event: TaskReorderEvent<Task>): void => {
    props.onTaskReordered?.(event);
    commit(event.task, event.column, event.currentIndex);
  };
  return (
    <DecafKanbanBoard<Task>
      {...props}
      items={tasks}
      onTaskMoved={onTaskMoved}
      onTaskReordered={onTaskReordered}
    />
  );
}

const meta = {
  title: "Kanban/Board",
  component: DecafKanbanBoard<Task>,
  parameters: { layout: "padded" },
  args: {
    items,
    config,
    selectedId: null,
    readOnly: false,
    disabled: false,
    loading: false,
    error: null,
    filter: null,
    label: "",
    emptyMessage: "",
    loadingMessage: "",
    errorMessage: "",
    retryLabel: "",
    keyboardHelp: "",
    showDragHandles: true,
    instanceId: "kanban-story",
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafKanbanBoardProps<Task>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default board driven by Controls.
 */
export const Default: Story = {
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Empty board with the translated empty state.
 */
export const Empty: Story = {
  args: { items: [] },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Read-only board: selection works, editing and moving do not.
 */
export const ReadOnly: Story = {
  args: { readOnly: true, selectedId: "1" },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Disabled board: no card is focusable or interactive.
 */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Loading status with the spinner instead of columns.
 */
export const Loading: Story = {
  args: { loading: true },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Error alert with the retry action.
 */
export const ErrorState: Story = {
  args: { error: "The service is unavailable." },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Column rendered over its WIP limit.
 */
export const WipLimitReached: Story = {
  args: {
    items: [
      ...items,
      { id: "8", title: "Extra work", status: "doing" },
    ],
  },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Board with a host visibility filter hiding some tasks.
 */
export const Filtered: Story = {
  args: { filter: (task: Task) => task.status === "review" },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Custom card, column header and empty-state render props.
 */
export const CustomTemplates: Story = {
  args: {
    renderCard: ({ task }) => <strong>{task.title}</strong>,
    renderColumnHeader: ({ column, count }) => (
      <span>
        {column.title} ({count})
      </span>
    ),
    renderEmpty: ({ column, board, count }) => (
      <span>
        {board ? "Board" : column?.title}: {count}
      </span>
    ),
  },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Consumer classes appended to the merged board root.
 */
export const CallerClasses: Story = {
  args: { className: "rounded-xl ring-1 ring-gray-500" },
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Board following the dark palette.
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
  render: (args) => <BoardHarness {...args} />,
};

/**
 * @description Partial theme override merged over the board theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${kanbanBoardTheme.root} rounded-2xl bg-gray-50 p-3`,
    },
  },
  render: (args) => <BoardHarness {...args} />,
};
