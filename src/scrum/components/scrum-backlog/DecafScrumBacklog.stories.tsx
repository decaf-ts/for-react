/**
 * @module stories/scrum-backlog
 * @description Storybook stories for DecafScrumBacklog in the CSF3 meta pattern.
 * @summary Covers the default backlog, empty, loading, error, read-only, disabled, caller classes,
 * dark mode and theme override states with controlled host tasks.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafScrumBacklog } from "./DecafScrumBacklog.js";
import type { DecafScrumBacklogProps } from "./DecafScrumBacklog.js";
import { scrumBacklogTheme } from "./theme.js";
import type {
  BacklogReorderEvent,
  ScrumConfig,
  ScrumSprint,
  SprintAssignmentRequestedEvent,
} from "../../interfaces.js";

interface Task {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
}

const tasks: readonly Task[] = [
  { id: "t-1", title: "Refine backlog ordering rules", status: "todo", sprintId: null },
  { id: "t-2", title: "Document sprint scoping contract", status: "todo", sprintId: null },
  { id: "t-3", title: "Triage sprint assignment feedback", status: "todo", sprintId: null },
  { id: "t-4", title: "Sequence release checklist", status: "done", sprintId: "sprint-1" },
];

const sprints: readonly ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint 1 — Now" },
  { id: "sprint-2", title: "Sprint 2 — Next" },
  { id: "sprint-3", title: "Sprint 3 — Later" },
];

const config: ScrumConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: [
    { id: "todo", title: "To do" },
    { id: "done", title: "Done" },
  ],
};

function reorder(items: readonly Task[], event: BacklogReorderEvent<Task>): Task[] {
  const next = [...items];
  const index = next.findIndex((item) => item.id === event.task.id);
  if (index < 0) return next;
  const [task] = next.splice(index, 1);
  next.splice(Math.max(0, Math.min(event.currentIndex, next.length)), 0, task);
  return next;
}

/**
 * @description Controlled harness that applies accepted assignment requests and reorders.
 * @param {DecafScrumBacklogProps<Task>} props - backlog component props under test.
 * @returns {React.ReactElement} The controlled backlog.
 * @function BacklogHarness
 */
function BacklogHarness(
  props: DecafScrumBacklogProps<Task>
): React.ReactElement {
  const [items, setItems] = useState<readonly Task[]>(props.items ?? tasks);
  const handleAssignment = (
    event: SprintAssignmentRequestedEvent<Task>
  ): void => {
    props.onSprintAssignmentRequested?.(event);
    setItems((all) =>
      all.map((task) =>
        task.id === event.task.id
          ? { ...task, sprintId: event.sprintId }
          : task
      )
    );
  };
  const handleReordered = (event: BacklogReorderEvent<Task>): void => {
    props.onBacklogReordered?.(event);
    setItems((all) => reorder(all, event));
  };
  return (
    <DecafScrumBacklog<Task>
      {...props}
      items={items}
      onSprintAssignmentRequested={handleAssignment}
      onBacklogReordered={handleReordered}
    />
  );
}

const meta = {
  title: "Scrum/DecafScrumBacklog",
  component: DecafScrumBacklog<Task>,
  parameters: { layout: "padded" },
  args: {
    items: tasks,
    config,
    sprints,
    selectedId: null,
    readonly: false,
    disabled: false,
    loading: false,
    error: null,
    filter: null,
    label: "",
    columnTitle: "",
    emptyMessage: "",
    loadingMessage: "",
    errorMessage: "",
    retryLabel: "",
    assignmentLabel: "",
    assignmentPlaceholder: "",
    showDragHandles: true,
    instanceId: "scrum-backlog-story",
    className: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    theme: undefined,
  },
} satisfies Meta<DecafScrumBacklogProps<Task>>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default backlog driven by Controls.
 */
export const Default: Story = {
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description The backlog with no unassigned tasks.
 */
export const Empty: Story = {
  args: {
    items: tasks.filter((task) => task.sprintId !== null),
  },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description The backlog showing the translated loading state.
 */
export const Loading: Story = {
  args: { loading: true },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description The backlog showing the error alert and retry action.
 */
export const ErrorState: Story = {
  args: { error: "The backlog could not be loaded." },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description Read-only backlog: selection works, reorder and assignment do not.
 */
export const ReadOnly: Story = {
  args: { readonly: true, selectedId: "t-1" },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description Disabled backlog: no card or assignment control is interactive.
 */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description Consumer classes appended to the merged backlog root.
 */
export const CallerClasses: Story = {
  args: { className: "rounded-xl border border-gray-200 p-3 dark:border-gray-700" },
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description The backlog following the dark palette.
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
  render: (args) => <BacklogHarness {...args} />,
};

/**
 * @description Partial theme override merged over the backlog theme.
 */
export const ThemeOverride: Story = {
  args: {
    theme: {
      root: `${scrumBacklogTheme.root} rounded-2xl bg-gray-50 p-3`,
    },
  },
  render: (args) => <BacklogHarness {...args} />,
};
