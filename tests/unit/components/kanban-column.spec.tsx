/**
 * @module tests/unit/components/kanban-column.spec
 * @description Proves the `DecafKanbanColumn` contract: data hooks, DecafCard composition,
 * count badge and WIP limit, catalog count names, empty dropzone, forwarded card events and
 * drop-list ids, render props, theme slots, node outputs and dark palette reaction.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";

jest.mock("@dnd-kit/core", () => {
  const actual = jest.requireActual("@dnd-kit/core");
  const react = jest.requireActual("react");
  return {
    ...actual,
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
    useDroppable: () => ({ setNodeRef: () => undefined, isOver: false }),
    useDndContext: () => ({ active: null }),
  };
});

jest.mock("@dnd-kit/sortable", () => {
  const actual = jest.requireActual("@dnd-kit/sortable");
  const react = jest.requireActual("react");
  return {
    ...actual,
    SortableContext: ({ children }: { children?: React.ReactNode }) =>
      react.createElement(react.Fragment, null, children),
    useSortable: () => ({
      setNodeRef: () => undefined,
      setActivatorNodeRef: () => undefined,
      attributes: {},
      listeners: {},
      transform: null,
      transition: undefined,
    }),
  };
});

import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import {
  DecafKanbanColumn,
  type DecafKanbanColumnProps,
} from "../../../src/kanban/components/kanban-column/DecafKanbanColumn";
import { kanbanColumnTheme } from "../../../src/kanban/components/kanban-column/theme";
import { KanbanDndActiveContext } from "../../../src/kanban/components/kanban-board/kanban-dnd-context";
import type {
  KanbanCardKeyboardEvent,
  KanbanColumnConfig,
  KanbanConfig,
  KanbanColumnDropEvent,
} from "../../../src/kanban";

interface Task {
  id: string;
  title: string;
  status: string;
}

const COL: KanbanColumnConfig = { id: "todo", title: "To do", wipLimit: 1 };
const UNLIMITED: KanbanColumnConfig = { id: "done", title: "Done" };
const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [COL, UNLIMITED],
};
const TASK_A: Task = { id: "a", title: "A task", status: "todo" };
const TASK_B: Task = { id: "b", title: "B task", status: "todo" };

const originalCache = I18nLoader.cache;

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

interface RenderOptions {
  dnd?: boolean;
  translate?: RgxTranslateService;
  media?: RgxMediaService;
}

function renderColumn(
  props: Partial<DecafKanbanColumnProps<Task>> = {},
  options: RenderOptions = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const base: DecafKanbanColumnProps<Task> = {
    column: COL,
    config,
    items: [TASK_A],
    instanceId: "x",
    ...props,
  };
  const wrap = (next: DecafKanbanColumnProps<Task>) => {
    const content = (
      <RgxServicesProvider
        translateService={translate}
        mediaService={options.media}
      >
        <DecafKanbanColumn<Task> {...next} />
      </RgxServicesProvider>
    );
    return options.dnd ? (
      <KanbanDndActiveContext.Provider value={true}>
        {content}
      </KanbanDndActiveContext.Provider>
    ) : (
      content
    );
  };
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafKanbanColumnProps<Task>> = {}) =>
    result.rerender(wrap({ ...base, ...next }));
  return { ...result, rerender, translate };
}

function groupOf(container: HTMLElement): HTMLElement {
  return container.querySelector('[role="group"]') as HTMLElement;
}

function slotRendered(root: Element, classes: string): boolean {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const elements = [
    root,
    ...Array.from(root.querySelectorAll<HTMLElement>("*")),
  ];
  return elements.some((element) =>
    tokens.every((token) => element.classList.contains(token))
  );
}

function monitorListeners(): Array<{
  onDragEnd?: (event: unknown) => void;
}> {
  return Array.from(
    ((globalThis as Record<string, unknown>).__kanbanMonitors ??
      new Set()) as Set<{ onDragEnd?: (event: unknown) => void }>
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

describe("DecafKanbanColumn", () => {
  it("exposes the column id and title data attributes on the named group", () => {
    const { container } = renderColumn();
    const group = groupOf(container);
    expect(group.getAttribute("data-column-id")).toBe("todo");
    expect(group.getAttribute("data-column-title")).toBe("To do");
    expect(group.getAttribute("aria-labelledby")).toBe("x-todo-heading");
    expect(container.querySelector("h2")?.id).toBe("x-todo-heading");
  });

  it("composes DecafCard and renders the heading badge list and empty state slots", () => {
    const { container } = renderColumn({ items: [] });
    expect(groupOf(container).querySelector(".dcf-card")).not.toBeNull();
    expect(container.querySelector("h2")?.textContent).toBe("To do");
    expect(
      groupOf(container).querySelector(".dcf-kanban-column-count")
    ).not.toBeNull();
    const list = groupOf(container).querySelector('ul[role="list"]');
    expect(list).not.toBeNull();
    expect(
      groupOf(container).querySelector('[role="listitem"]')
    ).toBeNull();
    const empty = groupOf(container).querySelector(".dcf-kanban-column-empty");
    expect(empty).not.toBeNull();
    expect(empty?.textContent).toContain("No tasks");
  });

  it("shows the count and the count over the wip limit and marks an over-limit column", () => {
    const { container } = renderColumn({ items: [TASK_A, TASK_B] });
    const root = groupOf(container);
    expect(root.querySelector(".dcf-kanban-column--over-limit")).not.toBeNull();
    const count = root.querySelector(".dcf-kanban-column-count") as HTMLElement;
    expect(count.textContent?.replace(/\s+/g, " ")).toContain("2 / 1");
    expect(count.querySelector(".sr-only")?.textContent).toBe(
      "To do: 2 tasks, WIP limit 1"
    );
    const items = root.querySelectorAll('li[role="listitem"]');
    expect(items).toHaveLength(2);
  });

  it("names the count from the catalog for unlimited and limited columns", () => {
    const translate = new RgxTranslateService("en", "en");
    const limited = renderColumn(
      { items: [TASK_A, TASK_B] },
      { translate }
    );
    expect(
      limited.container.querySelector(".dcf-kanban-column-count .sr-only")
        ?.textContent
    ).toBe("To do: 2 tasks, WIP limit 1");

    const unlimited = renderColumn(
      { column: UNLIMITED, items: [TASK_A] },
      { translate }
    );
    expect(
      unlimited.container.querySelector(".dcf-kanban-column-count .sr-only")
        ?.textContent
    ).toBe("Done: 1 tasks");
    expect(
      unlimited.container.querySelector(".dcf-kanban-column-count")
        ?.textContent
    ).not.toContain("/");
    act(() => {
      translate.use("pt");
    });
    expect(
      unlimited.container.querySelector(".dcf-kanban-column-count .sr-only")
        ?.textContent
    ).toBe("Done: 1 tarefas");
  });

  it("keeps the drop list laid out and droppable when the column is empty", () => {
    const { container } = renderColumn({ items: [] });
    const list = container.querySelector(
      "ul.dcf-kanban-column-dropzone"
    ) as HTMLElement;
    expect(list).not.toBeNull();
    expect(list.id).toBe("x-todo-drop");
    expect(list.getAttribute("role")).toBe("list");
    expect(list.getAttribute("aria-labelledby")).toBe("x-todo-heading");
    for (const token of [
      ...kanbanColumnTheme.dropzone.split(/\s+/),
      ...kanbanColumnTheme.dropzoneEmpty.split(/\s+/),
    ]) {
      expect([token, list.classList.contains(token)]).toEqual([token, true]);
    }
    expect(list.classList.contains("dcf-hidden")).toBe(false);
    expect(
      kanbanColumnTheme.dropzoneEmpty.split(/\s+/)
    ).not.toContain("dcf-hidden");
  });

  it("forwards card selection edit keyboard and action events and emits onCardDropped with drop-list ids", () => {
    const onCardSelected = jest.fn();
    const onCardEditRequested = jest.fn();
    const onCardKeydown = jest.fn();
    const onCardAction = jest.fn();
    const onCardDropped = jest.fn<
      void,
      [KanbanColumnDropEvent<Task>]
    >();
    const emit = jest.fn();
    const { container, unmount } = renderColumn({
      items: [TASK_A],
      node: { emit } as unknown as IRgxNode,
      onCardSelected,
      onCardEditRequested,
      onCardKeydown,
      onCardAction,
      onCardDropped,
    });
    const card = container.querySelector(
      '[data-kanban-task-id="a"]'
    ) as HTMLElement;
    fireEvent.click(card);
    fireEvent.doubleClick(card);
    fireEvent.keyDown(card, { key: "Enter" });
    const button = card.querySelector("button") as HTMLButtonElement;
    fireEvent.click(button);
    expect(onCardSelected).toHaveBeenCalledWith({
      task: TASK_A,
      column: "todo",
    });
    expect(onCardEditRequested).toHaveBeenCalledWith({
      task: TASK_A,
      column: "todo",
    });
    const keydownPayload = onCardKeydown.mock.calls[0][0] as KanbanCardKeyboardEvent<Task>;
    expect(keydownPayload.task).toBe(TASK_A);
    expect(keydownPayload.column).toBe("todo");
    expect(keydownPayload.index).toBe(0);
    expect(keydownPayload.event.key).toBe("Enter");
    expect(onCardAction).toHaveBeenCalledWith({
      task: TASK_A,
      column: "todo",
      index: 0,
      action: "previous",
    });
    unmount();

    (globalThis as Record<string, unknown>).__kanbanMonitors = new Set();
    const dropEmit = jest.fn();
    const dropped = renderColumn(
      {
        items: [TASK_A],
        node: { emit: dropEmit } as unknown as IRgxNode,
        onCardDropped,
      },
      { dnd: true }
    );
    const listeners = monitorListeners();
    expect(listeners.length).toBeGreaterThan(0);
    act(() => {
      for (const listener of listeners) {
        listener.onDragEnd?.({
          active: {
            data: {
              current: {
                type: "card",
                task: TASK_A,
                columnId: "done",
                index: 0,
              },
            },
          },
          over: {
            id: "x-todo-drop",
            data: { current: { type: "column", columnId: "todo" } },
          },
        });
      }
    });
    const expectedDrop: KanbanColumnDropEvent<Task> = {
      previousDropListId: "x-done-drop",
      dropListId: "x-todo-drop",
      previousIndex: 0,
      currentIndex: 1,
      task: TASK_A,
    };
    expect(onCardDropped).toHaveBeenCalledWith(expectedDrop);
    expect(dropEmit).toHaveBeenCalledWith("cardDroppedEvent", expectedDrop);
    dropped.unmount();
  });

  it("renders the projected card column header and empty templates with their contexts", () => {
    const cardContexts: unknown[] = [];
    const headerContexts: unknown[] = [];
    const emptyContexts: unknown[] = [];
    const { container, unmount } = renderColumn({
      items: [TASK_A],
      renderCard: (context) => {
        cardContexts.push(context);
        return <b>{context.task.title}</b>;
      },
      renderColumnHeader: (context) => {
        headerContexts.push(context);
        return <span>Header {context.column.title}</span>;
      },
      renderEmpty: (context) => {
        emptyContexts.push(context);
        return <span>Empty {context.column?.title}</span>;
      },
    });
    expect(cardContexts[0]).toEqual({
      $implicit: TASK_A,
      task: TASK_A,
      column: COL,
      index: 0,
      selected: false,
      readOnly: false,
    });
    expect(headerContexts[0]).toEqual({
      $implicit: COL,
      column: COL,
      count: 1,
      wipLimit: 1,
      readOnly: false,
    });
    expect(container.querySelector("h2")?.textContent).toBe("Header To do");
    expect(emptyContexts).toHaveLength(0);
    unmount();

    const empty = renderColumn({
      items: [],
      renderEmpty: (context) => {
        emptyContexts.push(context);
        return <span>Empty {context.column?.title}</span>;
      },
    });
    expect(emptyContexts[0]).toEqual({
      $implicit: COL,
      column: COL,
      count: 0,
      board: false,
    });
    expect(
      empty.container.querySelector(".dcf-kanban-column-empty")?.textContent
    ).toBe("Empty To do");
  });

  it("renders every theme slot including the over-limit read-only and empty states", () => {
    const normal = renderColumn().container;
    for (const slot of [
      "root",
      "header",
      "title",
      "count",
      "dropzone",
    ] as const) {
      expect([slot, slotRendered(normal, kanbanColumnTheme[slot])]).toEqual([
        slot,
        true,
      ]);
    }
    const empty = renderColumn({ items: [] }).container;
    expect(slotRendered(empty, kanbanColumnTheme.dropzoneEmpty)).toBe(true);
    expect(slotRendered(empty, kanbanColumnTheme.empty)).toBe(true);
    const limited = renderColumn({
      items: [TASK_A, TASK_B],
      readOnly: true,
    }).container;
    expect(slotRendered(limited, kanbanColumnTheme.overLimit)).toBe(true);
    expect(slotRendered(limited, kanbanColumnTheme.readOnly)).toBe(true);
    expect(
      slotRendered(
        limited,
        kanbanColumnTheme.root + " " + kanbanColumnTheme.overLimit
      )
    ).toBe(true);
  });

  it("emits the reference output names through node.emit alongside each callback", () => {
    const emit = jest.fn();
    const { container, unmount } = renderColumn({
      items: [TASK_A],
      node: { emit } as unknown as IRgxNode,
      onCardSelected: jest.fn(),
      onCardEditRequested: jest.fn(),
      onCardKeydown: jest.fn(),
      onCardAction: jest.fn(),
      onCardDropped: jest.fn(),
    });
    const card = container.querySelector(
      '[data-kanban-task-id="a"]'
    ) as HTMLElement;
    fireEvent.click(card);
    fireEvent.doubleClick(card);
    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.click(card.querySelector("button") as HTMLButtonElement);
    expect(emit).toHaveBeenCalledWith(
      "cardSelectedEvent",
      expect.objectContaining({ task: TASK_A, column: "todo" })
    );
    expect(emit).toHaveBeenCalledWith(
      "cardEditRequestedEvent",
      expect.objectContaining({ task: TASK_A, column: "todo" })
    );
    expect(emit).toHaveBeenCalledWith(
      "cardKeydownEvent",
      expect.objectContaining({ task: TASK_A, column: "todo", index: 0 })
    );
    expect(emit).toHaveBeenCalledWith(
      "cardActionEvent",
      expect.objectContaining({
        task: TASK_A,
        column: "todo",
        index: 0,
        action: "previous",
      })
    );
    unmount();

    (globalThis as Record<string, unknown>).__kanbanMonitors = new Set();
    const dropEmit = jest.fn();
    const dropped = renderColumn(
      {
        items: [TASK_A],
        node: { emit: dropEmit } as unknown as IRgxNode,
        onCardDropped: jest.fn(),
      },
      { dnd: true }
    );
    act(() => {
      for (const listener of monitorListeners()) {
        listener.onDragEnd?.({
          active: {
            data: {
              current: {
                type: "card",
                task: TASK_A,
                columnId: "todo",
                index: 0,
              },
            },
          },
          over: {
            id: "x-todo-drop",
            data: { current: { type: "column", columnId: "todo" } },
          },
        });
      }
    });
    expect(dropEmit).toHaveBeenCalledWith(
      "cardDroppedEvent",
      expect.objectContaining({
        previousDropListId: "x-todo-drop",
        dropListId: "x-todo-drop",
        task: TASK_A,
      })
    );
    dropped.unmount();
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderColumn({}, { media });
      expect(groupOf(container).classList.contains("dcf-palette-dark")).toBe(
        false
      );
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(groupOf(container).classList.contains("dcf-palette-dark")).toBe(
        true
      );
      rerender({ enableDarkMode: false });
      expect(groupOf(container).classList.contains("dcf-palette-dark")).toBe(
        false
      );
      rerender({ enableDarkMode: true });
      expect(groupOf(container).classList.contains("dcf-palette-dark")).toBe(
        true
      );
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });
});
