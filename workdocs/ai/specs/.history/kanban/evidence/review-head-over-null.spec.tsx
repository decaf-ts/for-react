/**
 * Reviewer probe for R26: reproduces the real dnd-kit drag-end dispatch order (DndContext
 * `onDragEnd` prop first, then every registered `useDndMonitor` listener) for a drop with
 * `over: null` and counts the rejection events the board emits.
 */
import React from "react";
import { act, render } from "@testing-library/react";

let capturedDndProps: Record<string, unknown> | null = null;
const monitorListeners = new Set<{ onDragEnd?: (event: unknown) => void }>();

jest.mock("@dnd-kit/core", () => {
  const actual = jest.requireActual("@dnd-kit/core");
  const react = jest.requireActual("react");
  return {
    ...actual,
    DndContext: (props: Record<string, unknown>) => {
      capturedDndProps = props;
      return react.createElement("div", null, props.children as React.ReactNode);
    },
    DragOverlay: () => null,
    useDndMonitor: (listener: { onDragEnd?: (event: unknown) => void }) => {
      react.useEffect(() => {
        monitorListeners.add(listener);
        return () => {
          monitorListeners.delete(listener);
        };
      }, [listener]);
    },
  };
});

import { RgxServicesProvider } from "../../../../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../../../../src/lib/i18n/Loader";
import en from "../../../../../../src/lib/i18n/data/en.json";
import pt from "../../../../../../src/lib/i18n/data/pt.json";
import {
  DecafKanbanBoard,
  type KanbanColumnConfig,
  type KanbanConfig,
  type TaskMoveRejectedEvent,
} from "../../../../../../src/kanban";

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

it("probe: drag end with over null emits rejection events", () => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
  const rejected = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
  render(
    <RgxServicesProvider
      translateService={new RgxTranslateService("en", "en")}
    >
      <DecafKanbanBoard<Task>
        instanceId="probe"
        items={ITEMS}
        config={CONFIG}
        onTaskMoveRejected={rejected}
      />
    </RgxServicesProvider>
  );
  const event = {
    active: {
      id: "probe-a-card",
      data: {
        current: { type: "card", task: ITEMS[0], columnId: "todo", index: 0 },
      },
    },
    over: null,
  };
  act(() => {
    (capturedDndProps?.onDragEnd as (e: unknown) => void)(event);
    for (const listener of Array.from(monitorListeners)) {
      listener.onDragEnd?.(event);
    }
  });
  // eslint-disable-next-line no-console
  console.log("PROBE_REJECTED_CALLS", rejected.mock.calls.length, JSON.stringify(rejected.mock.calls));
});
