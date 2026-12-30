/**
 * @module stories/gantt
 * @description Storybook stories for DecafGantt in the CSF3 meta pattern.
 * @summary Covers the reference story set (states, scales, groups, autoHeight, detail panel,
 * locales, dark palette, custom templates) plus the five verification states.
 */
import React, { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  DecafGantt,
  type DecafGanttHandle,
  type DecafGanttProps,
} from "./DecafGantt.js";
import { registerDefaultComponents } from "../../../lib/components/register-defaults.js";
import type { GanttConfig, GanttTaskDateChangeEvent } from "./theme.js";

registerDefaultComponents();

interface Task {
  id: string;
  title: string;
  start: string;
  end: string;
  progress?: number;
  dependency?: string;
  milestone?: boolean;
  editable?: boolean;
  group?: string;
}

const TASKS: Task[] = [
  { id: "a", title: "Alpha", start: "2024-03-01", end: "2024-03-03", progress: 0.4 },
  { id: "b", title: "Beta", start: "2024-03-05", end: "2024-03-07", progress: 0.8, dependency: "a" },
  { id: "m", title: "Milestone", start: "2024-03-09", end: "2024-03-09", progress: 0, milestone: true },
  { id: "locked", title: "Locked", start: "2024-03-11", end: "2024-03-12", progress: 0.2, editable: false },
];

const CONFIG: GanttConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
  progress: (task) => task.progress,
  dependencies: (task) => (task.dependency ? [task.dependency] : []),
  milestone: (task) => Boolean(task.milestone),
  editable: (task) => task.editable ?? true,
  tooltip: (task) => `${task.title} details`,
};

const GROUPED_TASKS: Task[] = TASKS.map((task) =>
  task.id === "locked" ? task : { ...task, group: task.id === "m" ? "release" : "design" }
);
const GROUPED_CONFIG: GanttConfig<Task> = { ...CONFIG, group: (task) => task.group };

type GanttStoryArgs = Omit<DecafGanttProps<Task>, "config"> & { config?: GanttConfig<Task> };

function ControlledGantt(args: GanttStoryArgs): React.ReactElement {
  const [viewType, setViewType] = useState(args.viewType ?? "week");
  const [selectedId, setSelectedId] = useState<string | null>(args.selectedId ?? null);
  return (
    <DecafGantt<Task>
      start="2024-03-01"
      end="2024-04-01"
      items={TASKS}
      {...args}
      config={args.config ?? CONFIG}
      viewType={viewType}
      selectedId={selectedId}
      onViewTypeChange={(scale) => {
        args.onViewTypeChange?.(scale);
        setViewType(scale);
      }}
      onSelectedIdChange={(id) => {
        args.onSelectedIdChange?.(id);
        setSelectedId(id);
      }}
    />
  );
}

function DetailStory(args: GanttStoryArgs): React.ReactElement {
  const ref = useRef<DecafGanttHandle>(null);
  useEffect(() => {
    ref.current?.requestTaskEdit(args.items?.[0]?.id ?? "a");
  }, []);
  return <ControlledGantt {...args} ref={ref} />;
}

function DarkHost({ children }: { children: React.ReactNode }): React.ReactElement {
  return <div className="dark bg-gray-900 p-4">{children}</div>;
}

const meta: Meta<GanttStoryArgs> = {
  title: "Entries/Gantt",
  component: DecafGantt as unknown as React.ComponentType<GanttStoryArgs>,
  parameters: { layout: "padded" },
  args: {
    items: TASKS,
    config: CONFIG,
    viewType: "week",
    selectedId: null,
    onTaskSelected: fn(),
    onTaskEditRequested: fn(),
    onTaskDateChanged: fn(),
    onTaskDateChangeRejected: fn(),
    onTaskProgressChanged: fn(),
    onTaskProgressChangeRejected: fn(),
    onModelIssuesChange: fn(),
    onRetryRequested: fn(),
    onSelectedIdChange: fn(),
    onViewTypeChange: fn(),
  },
  render: (args) => <ControlledGantt {...args} />,
} satisfies Meta<GanttStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { items: [] } };
export const ReadOnly: Story = { args: { readOnly: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };
export const ErrorState: Story = { args: { error: "Failed to load the timeline" } };
export const Milestones: Story = { args: { items: [TASKS[2]] } };
export const Dependencies: Story = { args: { items: [TASKS[0], TASKS[1]] } };
export const DayScale: Story = { args: { viewType: "day" } };
export const HourScale: Story = { args: { viewType: "hour" } };
export const GroupedRows: Story = { args: { items: GROUPED_TASKS, config: GROUPED_CONFIG } };
export const ReadOnlyAutoHeight: Story = { args: { readOnly: true, autoHeight: true } };
export const AutoHeightMaximum: Story = {
  args: {
    autoHeight: true,
    items: Array.from({ length: 40 }, (_, index) => ({ ...TASKS[0], id: `t${index}`, title: `Task ${index + 1}` })),
  },
};
export const ThemeAndHiddenHelp: Story = {
  args: { showHelp: false, theme: { title: "text-lg font-bold" } },
};
export const TodayMarkerOff: Story = { args: { showTodayMarker: false } };
export const CustomTemplates: Story = {
  args: {
    renderBar: (context) => `${context.title} · ${context.progressPercent}%`,
    renderEmpty: () => <p>Projected empty timeline</p>,
  },
};
export const TaskDetail: Story = { render: (args) => <DetailStory {...args} /> };
export const TaskDetailMilestone: Story = {
  render: (args) => <DetailStory {...args} items={[TASKS[2]]} />,
};
export const TaskDetailReadOnly: Story = {
  render: (args) => <DetailStory {...args} readOnly />,
};
export const TaskDetailRejected: Story = {
  render: (args) => <DetailStory {...args} items={[TASKS[1]]} />,
};
export const Locales: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <ControlledGantt {...args} locale="pt" />
      <ControlledGantt {...args} locale="de" />
    </div>
  ),
};
export const CallerClasses: Story = { args: { className: "rounded-xl border border-dashed p-2" } };
export const DarkMode: Story = {
  render: (args) => (
    <DarkHost>
      <ControlledGantt {...args} />
    </DarkHost>
  ),
};
export const DarkModeTodayMarkerOff: Story = {
  render: (args) => (
    <DarkHost>
      <ControlledGantt {...args} showTodayMarker={false} />
    </DarkHost>
  ),
};
export const Verification: Story = {
  args: { onTaskDateChanged: fn(() => undefined) as (event: GanttTaskDateChangeEvent<Task>) => void },
};
export const VerificationReadOnly: Story = { args: { readOnly: true } };
export const VerificationDisabled: Story = { args: { disabled: true } };
export const VerificationLoading: Story = { args: { loading: true } };
export const VerificationError: Story = { args: { error: "Timeline unavailable" } };
