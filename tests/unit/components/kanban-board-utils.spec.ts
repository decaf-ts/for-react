/**
 * @module tests/unit/components/kanban-board-utils.spec
 * @description Proves the internal Kanban board helpers and id round-trip without a browser.
 */
import {
  applyFilter,
  applyPreview,
  clamp,
  groupByStatus,
  kanbanCardDndId,
  kanbanColumnDroppableId,
  kanbanColumnIdFromDroppableId,
  resolveMoveIndices,
} from "../../../src/kanban/components/kanban-board/kanban-board.utils";
import { kanbanConfigFromFields } from "../../../src/kanban/helpers";
import type { KanbanConfig } from "../../../src/kanban/interfaces";

interface Task {
  id: string;
  title?: string | null;
  status: string;
}

const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title ?? task.id,
  status: (task) => task.status,
  columns: [
    { id: "a", title: "A" },
    { id: "b", title: "B" },
  ],
};

describe("kanban-board.utils", () => {
  it("clamps a value into the inclusive range", () => {
    expect(clamp(-3, 0, 5)).toBe(0);
    expect(clamp(0, 0, 5)).toBe(0);
    expect(clamp(3, 0, 5)).toBe(3);
    expect(clamp(5, 0, 5)).toBe(5);
    expect(clamp(9, 0, 5)).toBe(5);
  });

  it("keeps host order inside each column and drops unknown statuses", () => {
    const grouped = groupByStatus(
      [
        { id: "1", status: "a" },
        { id: "x", status: "unknown" },
        { id: "2", status: "a" },
        { id: "3", status: "b" },
      ],
      config
    );
    expect(grouped.get("a")?.map((task) => task.id)).toEqual(["1", "2"]);
    expect(grouped.get("b")?.map((task) => task.id)).toEqual(["3"]);
    expect([...grouped.keys()]).toEqual(["a", "b"]);
  });

  it("seeds an empty bucket for every configured column in order", () => {
    const grouped = groupByStatus([], config);
    expect([...grouped.entries()].map(([key, list]) => [key, list.length])).toEqual([
      ["a", 0],
      ["b", 0],
    ]);
  });

  it("filters into new arrays without mutating host lists", () => {
    const groups = groupByStatus(
      [
        { id: "1", status: "a" },
        { id: "2", status: "a" },
      ],
      config
    );
    const filtered = applyFilter(groups, (task) => task.id === "1");
    expect(filtered.get("a")?.map((task) => task.id)).toEqual(["1"]);
    expect(groups.get("a")).toHaveLength(2);
    const copies = applyFilter(groups, null);
    expect(copies.get("a")).toEqual(groups.get("a"));
    expect(copies.get("a")).not.toBe(groups.get("a"));
  });

  it("shows a keyboard preview within a column without changing the input groups", () => {
    const tasks = [
      { id: "1", status: "a" },
      { id: "2", status: "a" },
      { id: "3", status: "a" },
    ];
    const groups = new Map<string, readonly Task[]>([
      ["a", tasks],
      ["b", []],
    ]);
    const view = applyPreview(
      groups,
      {
        task: tasks[0],
        taskId: "1",
        fromColumn: "a",
        toColumn: "a",
        fromVisibleIndex: 0,
        toVisibleIndex: 2,
      },
      (task) => task.id
    );
    expect(view.get("a")?.map((task) => task.id)).toEqual(["2", "3", "1"]);
    expect(groups.get("a")?.map((task) => task.id)).toEqual(["1", "2", "3"]);
  });

  it("shows a keyboard preview across columns without changing the input groups", () => {
    const task = { id: "1", status: "a" };
    const other = { id: "2", status: "b" };
    const groups = new Map<string, readonly Task[]>([
      ["a", [task]],
      ["b", [other]],
    ]);
    const view = applyPreview(
      groups,
      {
        task,
        taskId: "1",
        fromColumn: "a",
        toColumn: "b",
        fromVisibleIndex: 0,
        toVisibleIndex: 0,
      },
      (item) => item.id
    );
    expect(view.get("a")).toEqual([]);
    expect(view.get("b")?.map((item) => item.id)).toEqual(["1", "2"]);
    expect(groups.get("a")).toEqual([task]);
    expect(groups.get("b")).toEqual([other]);
  });

  it("maps visible indices to full-list indices across columns", () => {
    const source: Task[] = [
      { id: "a", status: "a" },
      { id: "hidden", status: "a" },
      { id: "b", status: "a" },
    ];
    const target: Task[] = [
      { id: "c", status: "b" },
      { id: "d", status: "b" },
    ];
    const resolved = resolveMoveIndices(
      source[0],
      "a",
      "b",
      0,
      1,
      source,
      target,
      [source[0], source[2]],
      [target[0]],
      (task) => task.id
    );
    expect(resolved).toEqual({ previousIndex: 0, currentIndex: 1 });
    const appended = resolveMoveIndices(
      source[0],
      "a",
      "b",
      0,
      2,
      source,
      target,
      [source[0], source[2]],
      [],
      (task) => task.id
    );
    expect(appended).toEqual({ previousIndex: 0, currentIndex: 2 });
  });

  it("maps a same-column reorder to full-list indices and rejects an unchanged or invalid move", () => {
    const source: Task[] = [
      { id: "a", status: "a" },
      { id: "b", status: "a" },
      { id: "c", status: "a" },
    ];
    const moved = resolveMoveIndices(
      source[0],
      "a",
      "a",
      0,
      2,
      source,
      source,
      source,
      source,
      (task) => task.id
    );
    expect(moved).toEqual({ previousIndex: 0, currentIndex: 2 });
    const unchanged = resolveMoveIndices(
      source[0],
      "a",
      "a",
      0,
      0,
      source,
      source,
      source,
      source,
      (task) => task.id
    );
    expect(unchanged).toEqual({ previousIndex: 0, currentIndex: 0 });
    const invalid = resolveMoveIndices(
      { id: "missing", status: "a" },
      "a",
      "a",
      0,
      1,
      source,
      source,
      source,
      source,
      (task) => task.id
    );
    expect(invalid).toBeNull();
    const wrongIndex = resolveMoveIndices(
      source[1],
      "a",
      "a",
      0,
      1,
      source,
      source,
      source,
      source,
      (task) => task.id
    );
    expect(wrongIndex).toBeNull();
  });

  it("round-trips the instance column drop-list ids", () => {
    const dropId = kanbanColumnDroppableId("probe", "todo");
    expect(dropId).toBe("probe-todo-drop");
    expect(kanbanColumnIdFromDroppableId("probe", dropId)).toBe("todo");
    expect(kanbanColumnIdFromDroppableId("other", dropId)).toBeNull();
    expect(kanbanColumnIdFromDroppableId("probe", "probe-todo")).toBeNull();
    expect(kanbanColumnIdFromDroppableId("probe", "probe--drop")).toBeNull();
    expect(kanbanCardDndId("probe", "task-1")).toBe("probe-task-1-card");
  });

  it("builds accessors from the field map and stringifies values with optional swimlane", () => {
    const columns = [{ id: "todo", title: "To do" }];
    const plain = kanbanConfigFromFields<Task>(
      { id: "id", title: "title", status: "status" },
      columns
    );
    expect(plain.id({ id: "1", title: "One", status: "todo" })).toBe("1");
    expect(plain.title({ id: "1", title: null, status: "todo" })).toBe("");
    expect(plain.status({ id: "1", title: "One", status: "todo" })).toBe("todo");
    expect(plain.columns).toBe(columns);
    expect(plain.swimlane).toBeUndefined();
    const numeric = kanbanConfigFromFields<{ id: number; title: string; status: string }>(
      { id: "id", title: "title", status: "status" },
      columns
    );
    expect(numeric.id({ id: 42, title: "n", status: "todo" })).toBe("42");
    const withSwimlane = kanbanConfigFromFields<
      Task & { lane?: number | null }
    >(
      { id: "id", title: "title", status: "status", swimlane: "lane" },
      columns
    );
    expect(withSwimlane.swimlane?.({ id: "1", status: "todo", lane: 7 })).toBe("7");
    expect(withSwimlane.swimlane?.({ id: "1", status: "todo", lane: null })).toBeUndefined();
  });
});
