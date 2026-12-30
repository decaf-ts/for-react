/**
 * @module for-react/kanban-dnd-rejections.spec
 * @description Board-level assertions for pointer drag-end rejection branches: the same-position
 * `unchanged` drop, a drop on a target bucket that does not exist, an over id that cannot be
 * mapped back to a column and an over-null drop replayed through dnd-kit's real dispatch order
 * (`DndContext.onDragEnd` prop first, then every `useDndMonitor` listener). Also asserts the
 * `DndContext` sensor wiring (`PointerSensor` distance 4, no `KeyboardSensor`). Captures the
 * `DndContext` props and the column drop monitors registered through `@dnd-kit/core`'s
 * `useDndMonitor` and invokes them against the real board drop path (`cardDroppedEvent` ->
 * `handleCardDrop`).
 */
import React from "react";
import { act, render } from "@testing-library/react";

jest.mock("@dnd-kit/core", () => {
  const actual = jest.requireActual("@dnd-kit/core");
  const react = jest.requireActual("react");
  return {
    ...actual,
    DndContext: (props: Record<string, unknown>) => {
      (globalThis as Record<string, unknown>).__kanbanDndProps = props;
      return react.createElement("div", null, props.children as React.ReactNode);
    },
    useDndMonitor: (listener: unknown) => {
      const store = ((globalThis as Record<string, unknown>).__kanbanMonitors ??=
        new Set()) as Set<unknown>;
      react.useEffect(() => {
        store.add(listener);
        return () => {
          store.delete(listener);
        };
      }, [listener]);
    },
  };
});

import { KeyboardSensor, PointerSensor } from "@dnd-kit/core";
import { RgxServicesProvider } from "../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import en from "../../src/lib/i18n/data/en.json";
import pt from "../../src/lib/i18n/data/pt.json";
import {
  DecafKanbanBoard,
  type KanbanColumnConfig,
  type KanbanConfig,
  type TaskMoveRejectedEvent,
} from "../../src/kanban";

interface Task {
  id: string;
  title: string;
  status: string;
}

const COLUMNS: readonly KanbanColumnConfig[] = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing" },
];

const ITEMS: readonly Task[] = [
  { id: "a", title: "A task", status: "todo" },
  { id: "b", title: "B task", status: "todo" },
  { id: "c", title: "C task", status: "doing" },
];

const CONFIG: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: COLUMNS,
};

const originalCache = I18nLoader.cache;

interface MonitorListener {
  onDragEnd?: (event: unknown) => void;
}

function dragEnd(payload: unknown): void {
  const store = (globalThis as Record<string, unknown>).__kanbanMonitors as Set<
    MonitorListener
  >;
  const listeners = Array.from(store);
  act(() => {
    for (const listener of listeners) {
      listener.onDragEnd?.(payload);
    }
  });
}

function dndProps(): Record<string, unknown> {
  return (globalThis as Record<string, unknown>).__kanbanDndProps as Record<
    string,
    unknown
  >;
}

/** Replays dnd-kit's real drag-end dispatch: `DndContext.onDragEnd` prop, then monitor listeners. */
function dispatchDragEnd(payload: unknown): void {
  const store = (globalThis as Record<string, unknown>).__kanbanMonitors as Set<
    MonitorListener
  >;
  const listeners = Array.from(store);
  act(() => {
    (dndProps().onDragEnd as (event: unknown) => void)(payload);
    for (const listener of listeners) {
      listener.onDragEnd?.(payload);
    }
  });
}

function renderBoard(
  onTaskMoveRejected: jest.Mock<void, [TaskMoveRejectedEvent<Task>]>
): ReturnType<typeof render> {
  return render(
    <RgxServicesProvider
      translateService={new RgxTranslateService("en", "en")}
    >
      <DecafKanbanBoard<Task>
        instanceId="probe"
        items={ITEMS}
        config={CONFIG}
        onTaskMoveRejected={onTaskMoveRejected}
      />
    </RgxServicesProvider>
  );
}

function cardIds(container: HTMLElement, columnId: string): string[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      `[data-column-id="${columnId}"] [data-kanban-task-id]`
    )
  ).map((element) => element.dataset.kanbanTaskId as string);
}

function liveText(container: HTMLElement): string {
  return (
    container.querySelector<HTMLElement>(".dcf-kanban__live")?.textContent ?? ""
  );
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
  (globalThis as Record<string, unknown>).__kanbanMonitors = new Set();
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafKanbanBoard — pointer drag-end rejection reasons", () => {
  it("rejects dropping a card back on itself with the unchanged reason", () => {
    const onTaskMoveRejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    const { container } = renderBoard(onTaskMoveRejected);
    const activeData = {
      type: "card",
      task: ITEMS[0],
      columnId: "todo",
      index: 0,
    };

    dragEnd({
      active: { id: "probe-a-card", data: { current: activeData } },
      over: { id: "probe-a-card", data: { current: activeData } },
    });

    expect(onTaskMoveRejected).toHaveBeenCalledTimes(1);
    expect(onTaskMoveRejected).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "todo",
      previousIndex: 0,
      currentIndex: 0,
      reason: "unchanged",
    });
    expect(liveText(container)).toBe("A task was not moved");
    expect(cardIds(container, "todo")).toEqual(["a", "b"]);
  });

  it("rejects a drop on a target bucket that does not exist", () => {
    const onTaskMoveRejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    const { container } = renderBoard(onTaskMoveRejected);

    dragEnd({
      active: {
        id: "probe-a-card",
        data: {
          current: {
            type: "card",
            task: ITEMS[0],
            columnId: "todo",
            index: 0,
          },
        },
      },
      over: {
        id: "probe-ghost-drop",
        data: { current: { type: "column", columnId: "ghost" } },
      },
    });

    expect(onTaskMoveRejected).toHaveBeenCalledTimes(1);
    expect(onTaskMoveRejected).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "ghost",
      previousIndex: 0,
      currentIndex: -1,
      reason: "unknown-column",
    });
    expect(liveText(container)).toBe(
      "Cannot move A task: column is unavailable"
    );
    expect(cardIds(container, "todo")).toEqual(["a", "b"]);
  });

  it("rejects an over id that cannot be mapped back to a column", () => {
    const onTaskMoveRejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    const { container } = renderBoard(onTaskMoveRejected);

    dragEnd({
      active: {
        id: "probe-a-card",
        data: {
          current: {
            type: "card",
            task: ITEMS[0],
            columnId: "todo",
            index: 0,
          },
        },
      },
      over: { id: "foreign-drop", data: { current: undefined } },
    });

    expect(onTaskMoveRejected).toHaveBeenCalledTimes(1);
    expect(onTaskMoveRejected).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "",
      previousIndex: 0,
      currentIndex: -1,
      reason: "unknown-column",
    });
    expect(liveText(container)).toBe(
      "Cannot move A task: column is unavailable"
    );
    expect(cardIds(container, "todo")).toEqual(["a", "b"]);
  });

  it("rejects an over-null drag end exactly once across prop and monitor dispatch", () => {
    const onTaskMoveRejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    const { container } = renderBoard(onTaskMoveRejected);

    dispatchDragEnd({
      active: {
        id: "probe-a-card",
        data: {
          current: {
            type: "card",
            task: ITEMS[0],
            columnId: "todo",
            index: 0,
          },
        },
      },
      over: null,
    });

    expect(onTaskMoveRejected).toHaveBeenCalledTimes(1);
    expect(onTaskMoveRejected).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "todo",
      previousIndex: 0,
      currentIndex: -1,
      reason: "cancelled",
    });
    expect(liveText(container)).toBe("Move cancelled for A task");
    expect(cardIds(container, "todo")).toEqual(["a", "b"]);
  });

  it("wires only a PointerSensor with distance 4 and no KeyboardSensor", () => {
    const onTaskMoveRejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    renderBoard(onTaskMoveRejected);
    const sensors = dndProps().sensors as {
      sensor: unknown;
      options?: { activationConstraint?: { distance?: number } };
    }[];

    expect(sensors).toHaveLength(1);
    expect(sensors[0].sensor).toBe(PointerSensor);
    expect(sensors[0].options?.activationConstraint?.distance).toBe(4);
    expect(sensors.some((descriptor) => descriptor.sensor === KeyboardSensor)).toBe(
      false
    );
  });
});
