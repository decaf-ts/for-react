/**
 * @module tests/unit/gantt-mapping.spec
 * @description Contract for the internal dhtmlx Gantt projection: parents, milestones,
 * dependencies and cycle filtering, invalid rows, progress clamping, timeline bounds, groups
 * and the scale configuration conversion.
 */
import {
  GANTT_UNGROUPED_GROUP_ID,
  buildGanttMapping,
  ganttScaleFromConfig,
  ganttScales,
} from "../../src/gantt/components/gantt/gantt-mapping";
import { GANTT_VIEW_SCALES, type GanttConfig } from "../../src/gantt/components/gantt/theme";

interface Task {
  id: string;
  title: string;
  start: string;
  end: string;
  progress?: number;
  parent?: string;
  dependency?: string | { id: string; type?: "fs" | "ff" | "ss" | "sf" | string };
  dependencies?: (string | { id: string; type?: string })[];
  milestone?: boolean;
  locked?: boolean;
  group?: string;
}

const BASE_CONFIG = (task: Task): GanttConfig<Task> => ({
  id: (row) => row.id,
  title: (row) => row.title,
  start: (row) => row.start,
  end: (row) => row.end,
  progress: (row) => row.progress,
  parent: (row) => row.parent,
  group: (row) => row.group,
  dependencies: (row) =>
    row.dependencies ??
    (row.dependency ? [task === row ? row.dependency : row.dependency] : []),
  milestone: (row) => Boolean(row.milestone),
  editable: (row) => !row.locked,
});

describe("gantt-mapping", () => {
  it("maps tasks parents milestones dependencies and editability", () => {
    const parent: Task = { id: "parent", title: "Parent", start: "2024-01-01", end: "2024-01-05" };
    const child: Task = {
      id: "child",
      title: "Child",
      start: "2024-01-02",
      end: "2024-01-03",
      parent: "parent",
      dependency: "parent",
      locked: true,
    };
    const milestone: Task = {
      id: "release",
      title: "Release",
      start: "2024-01-08",
      end: "2024-01-09",
      milestone: true,
    };
    const result = buildGanttMapping([parent, child, milestone], BASE_CONFIG(parent), { draggable: true });
    expect(result.items).toHaveLength(2);
    expect(result.items[0].children?.[0].id).toBe("child");
    expect(result.byId.get("child")?.task).toBe(child);
    expect(result.byId.get("child")?.editable).toBe(false);
    expect(result.byId.get("child")?.data.parent).toBe("parent");
    expect(result.byId.get("child")?.data.type).toBe("task");
    expect(result.byId.get("parent")?.data.type).toBe("task");
    expect(result.dependencies.get("child")).toEqual([{ id: "parent", type: "fs" }]);
    expect(result.links).toEqual([
      expect.objectContaining({ source: "parent", target: "child", type: "fs" }),
    ]);
    expect(result.byId.get("release")?.milestone).toBe(true);
    expect(result.byId.get("release")?.data.type).toBe("milestone");
    expect(result.hasValidTasks).toBe(true);
  });

  it("drops unknown and cyclic parents so those tasks stay as roots", () => {
    const rows: Task[] = [
      { id: "unknown", title: "Unknown", start: "2024-01-01", end: "2024-01-02", parent: "missing" },
      { id: "a", title: "A", start: "2024-01-01", end: "2024-01-02", parent: "b" },
      { id: "b", title: "B", start: "2024-01-01", end: "2024-01-02", parent: "a" },
      { id: "self", title: "Self", start: "2024-01-01", end: "2024-01-02", parent: "self" },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.items.map((item) => item.id).sort()).toEqual(["a", "b", "self", "unknown"]);
    for (const id of ["unknown", "a", "b", "self"]) {
      expect(result.byId.get(id)?.data.parent).toBeUndefined();
    }
  });

  it("collapses milestones to a single-day instant", () => {
    const milestone: Task = {
      id: "m",
      title: "Milestone",
      start: "2024-03-09",
      end: "2024-03-12",
      milestone: true,
    };
    const result = buildGanttMapping([milestone], BASE_CONFIG(milestone), { draggable: true });
    const mapped = result.byId.get("m")!;
    expect(mapped.end?.getTime()).toBe(mapped.start?.getTime());
    expect(mapped.data.start_date?.getTime()).toBe(mapped.start?.getTime());
    expect(mapped.data.end_date?.getTime()).toBe(mapped.start?.getTime());
    expect(mapped.data.duration).toBe(0);
  });

  it("emits predecessor links with the configured type", () => {
    const rows: Task[] = [
      { id: "pre", title: "Pre", start: "2024-01-01", end: "2024-01-02" },
      { id: "a", title: "A", start: "2024-01-03", end: "2024-01-04", dependencies: [{ id: "pre", type: "ss" }] },
      { id: "b", title: "B", start: "2024-01-05", end: "2024-01-06", dependencies: [{ id: "pre", type: "ff" }] },
      { id: "c", title: "C", start: "2024-01-07", end: "2024-01-08", dependencies: [{ id: "pre", type: "sf" }] },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.links.map((link) => [link.target, link.type])).toEqual([
      ["a", "ss"],
      ["b", "ff"],
      ["c", "sf"],
    ]);
  });

  it("ignores duplicate ids self links unknown dependencies and invalid types", () => {
    const rows: Task[] = [
      { id: "a", title: "A", start: "2024-01-01", end: "2024-01-02" },
      { id: "a", title: "Duplicate", start: "2024-01-01", end: "2024-01-02" },
      {
        id: "b",
        title: "B",
        start: "2024-01-03",
        end: "2024-01-04",
        dependencies: ["b", "missing", { id: "a", type: "bogus" }],
      },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.tasks.map((task) => task.id)).toEqual(["a", "b"]);
    expect(result.tasks[0].text).toBe("A");
    expect(result.byId.get("a")?.task).toBe(rows[0]);
    expect(result.dependencies.get("b")).toEqual([]);
    expect(result.links).toEqual([]);
  });

  it("filters dependency cycles out of renderer links", () => {
    const rows: Task[] = [
      { id: "a", title: "A", start: "2024-01-01", end: "2024-01-02", dependencies: ["b"] },
      { id: "b", title: "B", start: "2024-01-03", end: "2024-01-04", dependencies: ["a"] },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.links).toHaveLength(1);
    expect(result.links[0]).toMatchObject({ source: "b", target: "a" });
    expect(result.dependencies.get("b")).toEqual([]);
  });

  it("keeps invalid-date tasks in the table without a bar and reports them", () => {
    const rows: Task[] = [
      { id: "bad", title: "Bad", start: "not-a-date", end: "2024-01-02" },
      { id: "inverted", title: "Inverted", start: "2024-01-05", end: "2024-01-01" },
      { id: "ok", title: "Ok", start: "2024-01-01", end: "2024-01-02" },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.tasks.map((task) => task.id)).toEqual(["bad", "inverted", "ok"]);
    expect(result.byId.get("bad")?.data.hide_bar).toBe(true);
    expect(result.byId.get("inverted")?.data.hide_bar).toBe(true);
    expect(result.byId.get("bad")?.start).toBeNull();
    expect(result.issues.filter((issue) => issue.code === "invalid-date").map((issue) => issue.taskId)).toEqual([
      "bad",
      "inverted",
    ]);
    expect(result.links).toEqual([]);
  });

  it("clamps unusable progress to null and reports the invalid value", () => {
    const rows: Task[] = [{ id: "p", title: "P", start: "2024-01-01", end: "2024-01-02", progress: 3 }];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.byId.get("p")?.progress).toBeNull();
    expect(result.byId.get("p")?.data.progress).toBeUndefined();
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "invalid-progress", taskId: "p" })
    );
  });

  it("derives a padded timeline from the valid task range and returns empty when none are usable", () => {
    const rows: Task[] = [
      { id: "a", title: "A", start: "2024-03-02", end: "2024-03-04" },
      { id: "b", title: "B", start: "2024-03-06", end: "2024-03-08" },
    ];
    const result = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(result.timelineStart?.getDate()).toBe(1);
    expect(result.timelineStart?.getMonth()).toBe(2);
    expect(result.timelineEnd?.getDate()).toBe(9);
    expect(result.timelineEnd?.getMonth()).toBe(2);
    const invalid = buildGanttMapping(
      [{ id: "x", title: "X", start: "bad", end: "bad" }],
      BASE_CONFIG(rows[0]),
      { draggable: true }
    );
    expect(invalid.hasValidTasks).toBe(false);
    expect(invalid.timelineStart).toBeNull();
    expect(invalid.timelineEnd).toBeNull();
  });

  it("maps declared groups in first-appearance order assigns group ids and counts", () => {
    const rows: Task[] = [
      { id: "a", title: "A", start: "2024-01-01", end: "2024-01-02", group: "design" },
      { id: "b", title: "B", start: "2024-01-02", end: "2024-01-03", group: "build" },
      { id: "c", title: "C", start: "2024-01-03", end: "2024-01-04", group: "design" },
      { id: "d", title: "D", start: "2024-01-04", end: "2024-01-05" },
    ];
    const grouped = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(grouped.groups.map((group) => group.id)).toEqual(["design", "build", GANTT_UNGROUPED_GROUP_ID]);
    expect(grouped.groups.map((group) => group.title)).toEqual(["design", "build", ""]);
    expect(grouped.groupCounts.get("design")).toBe(2);
    expect(grouped.groupCounts.get(GANTT_UNGROUPED_GROUP_ID)).toBe(1);
    expect(grouped.items.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
    expect(grouped.items.map((item) => item.group_id)).toEqual([
      "design",
      "build",
      "design",
      GANTT_UNGROUPED_GROUP_ID,
    ]);
    expect(grouped.items.every((item) => (item.children?.length ?? 0) === 0)).toBe(true);
  });

  it("puts ungrouped tasks in the fallback group when groups are declared and leaves tree output unchanged without groups", () => {
    const rows: Task[] = [
      { id: "a", title: "A", start: "2024-01-01", end: "2024-01-02", group: "design" },
      { id: "b", title: "B", start: "2024-01-02", end: "2024-01-03" },
    ];
    const grouped = buildGanttMapping(rows, BASE_CONFIG(rows[0]), { draggable: true });
    expect(grouped.byId.get("b")?.groupId).toBe(GANTT_UNGROUPED_GROUP_ID);
    expect(grouped.tasks.find((task) => task.id === "b")?.group_id).toBe(GANTT_UNGROUPED_GROUP_ID);
    expect(grouped.groupCounts.get(GANTT_UNGROUPED_GROUP_ID)).toBe(1);
    const plain = buildGanttMapping(rows, { ...BASE_CONFIG(rows[0]), group: undefined }, { draggable: true });
    expect(plain.groups).toEqual([]);
    expect(plain.groupCounts.size).toBe(0);
    expect(plain.tasks.every((task) => task.group_id === undefined)).toBe(true);
  });

  it("converts between our scales and the dhtmlx scale configuration", () => {
    const expected: Record<string, string[]> = {
      day: ["week", "day"],
      week: ["week", "week"],
      month: ["quarter", "month"],
      quarter: ["year", "quarter"],
      year: ["year"],
      hour: ["day", "hour"],
    };
    const widths: Record<string, number> = {
      day: 35,
      week: 280,
      month: 280,
      quarter: 500,
      year: 480,
      hour: 80,
    };
    for (const scale of GANTT_VIEW_SCALES) {
      const config = ganttScales(scale);
      expect(config.map((entry) => entry.unit)).toEqual(expected[scale]);
      expect(config[config.length - 1].column_width).toBe(widths[scale]);
      expect(ganttScaleFromConfig(config)).toBe(scale);
    }
    const week = ganttScales("week");
    expect(week[0].format).toBe("%Y");
    expect((week[1].format as (date: Date) => string)(new Date(2026, 8, 28))).toBe("40th");
    expect((week[1].format as (date: Date) => string)(new Date(2026, 9, 5))).toBe("41st");
    expect(ganttScaleFromConfig(ganttScales("hour"))).toBe("hour");
    expect(ganttScaleFromConfig([{ unit: "minute" }])).toBeNull();
  });
});
