/**
 * @module tests/unit/gantt-utils.spec
 * @description Contract for the pure Gantt helpers: date normalization, range labels, duration
 * parts and bar tags, tag side, dependency normalization, field-map configuration, model
 * validation and the entry's public helper surface.
 */
import * as entry from "../../src/gantt";
import {
  GANTT_DEPENDENCY_TYPES,
  GANTT_VIEW_SCALES,
  type GanttConfig,
} from "../../src/gantt/components/gantt/theme";
import {
  addGanttDays,
  ganttBarTag,
  ganttBarTagSide,
  ganttConfigFromFields,
  ganttDateOnly,
  ganttDependencyType,
  ganttDurationParts,
  ganttRangeLabel,
  normalizeGanttDate,
  sameGanttInstant,
  startOfGanttDay,
  toGanttDateRange,
  validateGanttModel,
} from "../../src/gantt/components/gantt/gantt.utils";

const LABELS = {
  days: (value: number): string => `${value} d`,
  hours: (hours: number, minutes: number): string => `${hours}h ${minutes}m`,
  percent: (value: number): string => `${value}%`,
};

describe("gantt.utils", () => {
  it("exports only the nine public helper names through the entry barrel", () => {
    for (const name of [
      "ganttConfigFromFields",
      "normalizeGanttDate",
      "ganttDateOnly",
      "toGanttDateRange",
      "addGanttDays",
      "startOfGanttDay",
      "sameGanttInstant",
      "ganttDependencyType",
      "validateGanttModel",
    ]) {
      expect(typeof (entry as Record<string, unknown>)[name]).toBe("function");
    }
    for (const name of [
      "ganttRangeLabel",
      "ganttDurationParts",
      "ganttBarTag",
      "ganttBarTagSide",
      "buildGanttMapping",
      "ganttScales",
      "ganttLinkCode",
      "GANTT_UNGROUPED_GROUP_ID",
    ]) {
      expect((entry as Record<string, unknown>)[name]).toBeUndefined();
    }
    expect(GANTT_VIEW_SCALES).toEqual(["day", "week", "month", "quarter", "year", "hour"]);
    expect(GANTT_DEPENDENCY_TYPES).toEqual(["fs", "ff", "ss", "sf"]);
  });

  it("accepts dates ISO strings and timestamps and rejects impossible input", () => {
    expect(normalizeGanttDate(new Date(2024, 0, 2))?.getDate()).toBe(2);
    expect(normalizeGanttDate("2024-02-29")?.getMonth()).toBe(1);
    expect(normalizeGanttDate("2024-02-31")).toBeNull();
    expect(normalizeGanttDate("2024-03-01T12:00:00Z")).toBeInstanceOf(Date);
    expect(normalizeGanttDate(1_700_000_000)).toBeInstanceOf(Date);
    expect(normalizeGanttDate(1_700_000_000_000)).toBeInstanceOf(Date);
    expect(normalizeGanttDate("")).toBeNull();
    expect(normalizeGanttDate(Number.NaN)).toBeNull();
    expect(normalizeGanttDate(null)).toBeNull();
  });

  it("treats date-only strings as local midnight and ignores invalid locale tags", () => {
    const local = normalizeGanttDate("2024-05-08");
    expect(local?.getFullYear()).toBe(2024);
    expect(local?.getMonth()).toBe(4);
    expect(local?.getDate()).toBe(8);
    expect(local?.getHours()).toBe(0);
    expect(local?.getMinutes()).toBe(0);
    const start = new Date(2024, 2, 1);
    const end = new Date(2024, 2, 3);
    expect(ganttRangeLabel(start, end, "xx")).toBe(ganttRangeLabel(start, end, "en-US"));
  });

  it("builds ranges adds days across month and year boundaries and compares instants", () => {
    const range = toGanttDateRange("2024-12-31", "2025-01-02");
    expect(range.startDate).toBe("2024-12-31");
    expect(range.endDate).toBe("2025-01-02");
    expect(ganttDateOnly(addGanttDays(new Date(2024, 11, 31), 1))).toBe("2025-01-01");
    expect(ganttDateOnly(addGanttDays(new Date(2024, 0, 31), 1))).toBe("2024-02-01");
    expect(startOfGanttDay(new Date(2024, 4, 8, 18)).getHours()).toBe(0);
    expect(sameGanttInstant(range.start, new Date(range.start!.getTime()))).toBe(true);
    expect(sameGanttInstant(range.start, range.end)).toBe(false);
    expect(sameGanttInstant(null, null)).toBe(true);
  });

  it("formats the locale range for a task and the single date of a milestone", () => {
    const start = new Date(2024, 2, 1);
    const end = new Date(2024, 2, 3);
    const range = ganttRangeLabel(start, end, "en-US");
    expect(range).toContain("–");
    expect(range).toContain("Mar 1");
    expect(range).toContain("Mar 3");
    expect(ganttRangeLabel(start, end, "pt-BR")).toContain("–");
    expect(ganttRangeLabel(start, start, "en-US", true)).toBe("Mar 1");
    expect(ganttRangeLabel(null, end, "en-US")).toBe("");
  });

  it("computes inclusive day durations and hour precision durations", () => {
    const start = new Date(2024, 2, 1);
    expect(ganttDurationParts(start, new Date(2024, 2, 2), "day")).toEqual({ unit: "days", days: 2 });
    expect(ganttDurationParts(start, new Date(2024, 2, 1), "week")).toEqual({ unit: "days", days: 1 });
    expect(ganttDurationParts(start, new Date(2024, 2, 1, 1, 30), "hour")).toEqual({
      unit: "hours",
      hours: 1,
      minutes: 30,
    });
    expect(ganttDurationParts(start, new Date(2024, 2, 1, 2, 0), "hour")).toEqual({
      unit: "hours",
      hours: 2,
      minutes: 0,
    });
    expect(ganttDurationParts(start, null, "day")).toBeNull();
    expect(ganttDurationParts(new Date(2024, 2, 2), start, "day")).toBeNull();
  });

  it("renders duration and progress duration alone and hour precision in the bar tag", () => {
    const start = new Date(2024, 2, 1);
    const twoDays = new Date(2024, 2, 2);
    expect(ganttBarTag(start, twoDays, "day", 55, LABELS)).toBe("2 d · 55%");
    expect(ganttBarTag(start, twoDays, "day", null, LABELS)).toBe("2 d");
    expect(ganttBarTag(start, twoDays, "month", 10, LABELS)).toBe("2 d · 10%");
    expect(ganttBarTag(start, null, "day", 10, LABELS)).toBeNull();
    expect(ganttBarTag(start, new Date(2024, 2, 1, 1, 30), "hour", 30, LABELS)).toBe("1h 30m · 30%");
    expect(ganttBarTag(start, new Date(2024, 2, 1, 2, 0), "hour", null, LABELS)).toBe("2h 0m");
  });

  it("flips the bar tag side when the bar ends in the right third", () => {
    expect(ganttBarTagSide({ x: 10, width: 40 }, 300)).toBe("right");
    expect(ganttBarTagSide({ x: 200, width: 50 }, 300)).toBe("left");
    expect(ganttBarTagSide({ x: 220, width: 80 }, 300)).toBe("left");
    expect(ganttBarTagSide(undefined, 300)).toBe("right");
    expect(ganttBarTagSide({ x: 10, width: 40 }, 0)).toBe("right");
  });

  it("resolves the four dependency types and falls back for an unknown one", () => {
    expect(ganttDependencyType("task")).toEqual({ id: "task", type: "fs" });
    for (const type of ["fs", "ff", "ss", "sf"] as const) {
      expect(ganttDependencyType({ id: "task", type })).toEqual({ id: "task", type });
    }
    expect(ganttDependencyType({ id: "task" })).toEqual({ id: "task", type: "fs" });
    expect(ganttDependencyType({ id: "" })).toBeNull();
    expect(ganttDependencyType("  ")).toBeNull();
  });

  it("builds accessors from a field map including group and defaults editable to true", () => {
    const task = { id: 7, name: "Task", from: "2024-01-01", to: "2024-01-02", percent: 0.5, team: "alpha" };
    const config = ganttConfigFromFields({
      id: "id",
      title: "name",
      start: "from",
      end: "to",
      progress: "percent",
      group: "team",
    } as const);
    expect(config.id(task)).toBe("7");
    expect(config.title(task)).toBe("Task");
    expect(config.start(task)).toBe("2024-01-01");
    expect(config.end(task)).toBe("2024-01-02");
    expect(config.progress?.(task)).toBe(0.5);
    expect(config.group?.(task)).toBe("alpha");
    expect(config.editable?.(task)).toBe(true);

    const locked = ganttConfigFromFields({
      id: "id",
      title: "name",
      start: "from",
      end: "to",
      editable: "locked",
    } as const);
    expect(locked.editable?.({ id: "1", name: "x", from: "a", to: "b", locked: false } as never)).toBe(false);
  });

  it("reads absent optional fields without throwing", () => {
    const config = ganttConfigFromFields({
      id: "id",
      title: "name",
      start: "from",
      end: "to",
    } as const);
    const task = { id: "1", name: "Only required", from: "2024-01-01", to: "2024-01-02" };
    expect(config.progress?.(task)).toBeUndefined();
    expect(config.parent?.(task)).toBeUndefined();
    expect(config.group?.(task)).toBeUndefined();
    expect(config.dependencies?.(task)).toBeUndefined();
    expect(config.milestone?.(task)).toBe(false);
    expect(config.color?.(task)).toBeUndefined();
    expect(config.tooltip?.(task)).toBeUndefined();
    expect(config.editable?.(task)).toBe(true);
  });

  it("reports each of the eleven issue codes in stable order", () => {
    interface Task {
      id: string;
      start: string;
      end: string;
      progress?: number;
      parent?: string;
      dependencies?: unknown[];
    }
    const rows: Task[] = [
      { id: "", start: "2024-01-01", end: "2024-01-02" },
      { id: "dup", start: "2024-01-01", end: "2024-01-02" },
      { id: "dup", start: "2024-01-01", end: "2024-01-02" },
      { id: "bad-date", start: "bad", end: "2024-01-02" },
      { id: "bad-progress", start: "2024-01-01", end: "2024-01-02", progress: 2 },
      { id: "bad-type", start: "2024-01-01", end: "2024-01-02", dependencies: [{ id: "dup", type: "bad" }] },
      { id: "unknown-parent", start: "2024-01-01", end: "2024-01-02", parent: "missing" },
      { id: "parent-a", start: "2024-01-01", end: "2024-01-02", parent: "parent-b" },
      { id: "parent-b", start: "2024-01-01", end: "2024-01-02", parent: "parent-a" },
      { id: "unknown-dep", start: "2024-01-01", end: "2024-01-02", dependencies: ["missing"] },
      { id: "self-dep", start: "2024-01-01", end: "2024-01-02", dependencies: ["self-dep"] },
      { id: "cycle-a", start: "2024-01-01", end: "2024-01-02", dependencies: ["cycle-b"] },
      { id: "cycle-b", start: "2024-01-01", end: "2024-01-02", dependencies: ["cycle-a"] },
      { id: "predecessor", start: "2024-01-01", end: "2024-01-05" },
      { id: "successor", start: "2024-01-03", end: "2024-01-07", dependencies: ["predecessor"] },
    ];
    const config: GanttConfig<Task> = {
      id: (task) => task.id,
      title: (task) => task.id,
      start: (task) => task.start,
      end: (task) => task.end,
      progress: (task) => task.progress,
      parent: (task) => task.parent,
      dependencies: (task) => task.dependencies as never,
    };
    const issues = validateGanttModel(rows, config);
    expect(new Set(issues.map(({ code }) => code))).toEqual(
      new Set([
        "invalid-id",
        "duplicate-id",
        "invalid-date",
        "invalid-progress",
        "invalid-dependency-type",
        "unknown-parent",
        "parent-cycle",
        "unknown-dependency",
        "self-dependency",
        "dependency-cycle",
        "dependency-violation",
      ])
    );
    const order = ["", ...rows.map((row) => row.id)];
    const severity = [
      "invalid-id",
      "duplicate-id",
      "invalid-date",
      "invalid-progress",
      "invalid-dependency-type",
      "unknown-parent",
      "parent-cycle",
      "unknown-dependency",
      "self-dependency",
      "dependency-cycle",
      "dependency-violation",
    ];
    const expectedOrder = [...issues].sort((left, right) => {
      const taskDelta = order.indexOf(left.taskId) - order.indexOf(right.taskId);
      if (taskDelta !== 0) return taskDelta;
      const codeDelta = severity.indexOf(left.code) - severity.indexOf(right.code);
      if (codeDelta !== 0) return codeDelta;
      return left.detail.localeCompare(right.detail);
    });
    expect(issues).toEqual(expectedOrder);
    expect(validateGanttModel(rows, config)).toEqual(issues);
  });
});
