/**
 * @jest-environment node
 * @module tests/unit/gantt-ssr.spec
 * @description Server-render coverage for the `./gantt` subpath: the component renders a
 * placeholder without evaluating the vendor renderer, and the empty state instead of a
 * renderer when no task maps.
 */
import React from "react";
import { renderToString } from "react-dom/server";
import { DecafGantt, ganttTheme, type GanttConfig } from "../../src/gantt";

jest.mock("dhtmlx-gantt", () => {
  (globalThis as { __r28VendorEvaluated?: boolean }).__r28VendorEvaluated = true;
  return {
    __esModule: true,
    Gantt: { getGanttInstance: () => ({}) },
  };
});

interface Task {
  id: string;
  title: string;
  start: string;
  end: string;
  progress: number;
}

const CONFIG: GanttConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
  progress: (task) => task.progress,
};

const ITEMS: Task[] = [
  { id: "a", title: "Alpha", start: "2024-03-01", end: "2024-03-03", progress: 0.4 },
  { id: "b", title: "Beta", start: "2024-03-05", end: "2024-03-07", progress: 0.8 },
];

describe("DecafGantt SSR", () => {
  it("renders a placeholder and never evaluates the vendor renderer", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    (globalThis as { __r28VendorEvaluated?: boolean }).__r28VendorEvaluated = false;

    const html = renderToString(<DecafGantt<Task> items={ITEMS} config={CONFIG} />);

    expect(html).toContain("dcf-gantt-ssr-placeholder");
    expect(html).toContain(ganttTheme.ssrPlaceholder);
    expect(html).toContain("dcf-gantt-toolbar");
    expect(html).toContain("dcf-gantt-canvas");
    expect(html).not.toContain("gantt_grid");
    expect(html).not.toContain("gantt_task_line");
    expect(html).not.toContain("gantt_task_content");
    expect((globalThis as { __r28VendorEvaluated?: boolean }).__r28VendorEvaluated).toBe(false);
  });

  it("renders the empty state instead of a renderer during SSR", () => {
    const html = renderToString(<DecafGantt<Task> items={[]} config={CONFIG} />);

    expect(html).toContain("dcf-gantt-state-empty");
    expect(html).not.toContain("dcf-gantt-ssr-placeholder");
    expect(html).not.toContain("dcf-gantt-canvas");
    expect(html).not.toContain("gantt_grid");
  });
});
