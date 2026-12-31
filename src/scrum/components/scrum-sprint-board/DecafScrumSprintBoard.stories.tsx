/**
 * @module stories/scrum-sprint-board
 * @description Storybook stories for DecafScrumSprintBoard in the CSF3 meta pattern.
 * @summary Covers the default board, empty, loading, error, read-only, caller classes, dark mode
 * and theme override states with controlled host tasks.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafScrumSprintBoard } from "./DecafScrumSprintBoard.js";
import type { DecafScrumSprintBoardProps } from "./DecafScrumSprintBoard.js";
import { scrumSprintBoardTheme } from "./theme.js";
import type {
  ScrumConfig,
  SprintBoardMoveEvent,
  SprintBoardReorderEvent,
} from "../../interfaces.js";

interface Task {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
}

const tasks: readonly Task[] = [
  { id: "t-1", title: "Compose sprint board from Kanban", status: "done", sprintId: "sprint-1" },
  { id: "t-2", title: "Reuse Kanban drag/drop mechanics", status: "doing", sprintId: "sprint-1" },
  { id: "t-3", title: "Typed sprint assignment events", status: "todo", sprintId: "sprint-1" },
  { id: "t-4", title: "Grooming unassigned tasks", status: "todo", sprintId: null },
];

const config: ScrumConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: [
    { id: "todo", title: "To do", wipLimit: 4 },
    { id: "doing", title: "In progress", wipLimit: 2 },
    { id: "done", title: "Done" },
  ],
};

function reorder(items: readonly Task[], event: SprintBoardReorderEvent<Task>): Task[] {
  const next = [...items];
  const index = next.findIndex((item) => item.id === event.task.id);
  if (index < 0) return next;
  const [task] = next.splice(index, 1);
  next.splice(Math.max(0, Math.min(event.currentIndex, next.length)), 0, task);
  return next;
}

/**
 * @description Controlled harness that applies accepted moves and reorders to local state.
 * @param {DecafScrumSprintBoardProps<Task>} props - Board props under test.
 * @returns {React.ReactElement} The controlled sprint board.
 * @function SprintBoardHarness
 */
function SprintBoardHarness(
  props: DecafScrumSprintBoardProps<Task>
): React.ReactElement {
  const [items, setItems] = useState<readonly Task[]>(props.items ?? tasks);
  const handleMoved = (event: SprintBoardMoveEvent<Task>): void => {
    props.onTaskMoved?.(event);
    setItems((all) =>
      all.map((task) =>
        task.id === event.task.id ? { ...task, status: event.toColumn } : task
      )
    );
  };
  const handleReordered = (event: SprintBoardReorderEvent<Task>): void => {
    props.onTaskReordered?.(event);
    setItems((all) => reorder(all, event));
  };
  return (
    <DecafScrumSprintBoard<Task>
      {...props}
      items={items}
      onTaskMoved={handleMoved}
      onTaskReordered={handleReordered}
    />
  );
}

const meta = {
  title: "Scrum/DecafScrumSprintBoard",
  component: DecafScrumSprintBoard<Task>,
  parameters: { layout: "padded" },
  args: {
    items: tasks,
    config,
    sprintId: "sprint-1",
    selectedId: null,
    readonly: false,
    disabled: false,
    loading: false,
    error: null,
    filter: null,
    label: "",
    emptyMessage: "",
    loadingMessage: "",
    errorMessage: "",
    retryLabel: "",
    showDragHandles: true,
    instanceId: "sprint-board-story",
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafScrumSprintBoardProps<Task>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default sprint board driven by Controls.
 */
export const Default: Story = {
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Sprint board with no tasks in the selected sprint.
 */
export const Empty: Story = {
  args: { items: [] },
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Sprint board showing the translated loading state.
 */
export const Loading: Story = {
  args: { loading: true },
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Sprint board showing the error alert and retry action.
 */
export const ErrorState: Story = {
  args: { error: "The sprint could not be loaded." },
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Read-only sprint board: selection works, editing and moving do not.
 */
export const ReadOnly: Story = {
  args: { readonly: true, selectedId: "t-2" },
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Consumer classes appended to the merged sprint-board root.
 */
export const CallerClasses: Story = {
  args: { className: "rounded-xl border border-gray-200 p-3 dark:border-gray-700" },
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Sprint board following the dark palette.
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
  render: (args) => <SprintBoardHarness {...args} />,
};

/**
 * @description Partial theme override merged over the sprint-board theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${scrumSprintBoardTheme.root} rounded-2xl bg-gray-50 p-3`,
    },
  },
  render: (args) => <SprintBoardHarness {...args} />,
};
