/**
 * @module tests/unit/components/kanban-board.spec
 * @description Proves the `DecafKanbanBoard` contract: labelled region and catalog copy, theme
 * slots and caller classes, loading, error and empty states, keyboard state machine, move
 * validation and rejection reasons, focus restoration, outputs and node.emit, read-only and
 * disabled gating, dark palette, id prefixes and grouping order.
 */
import React, { useState } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import {
  DecafKanbanBoard,
  type DecafKanbanBoardProps,
} from "../../../src/kanban/components/kanban-board/DecafKanbanBoard";
import { kanbanBoardTheme } from "../../../src/kanban/components/kanban-board/theme";
import type {
  KanbanCardTemplateContext,
  KanbanColumnConfig,
  KanbanColumnHeaderTemplateContext,
  KanbanConfig,
  KanbanEmptyTemplateContext,
  TaskMoveRejectedEvent,
} from "../../../src/kanban";

interface Task {
  id: string;
  title: string;
  status: string;
}

const COLUMNS: readonly KanbanColumnConfig[] = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing" },
  { id: "review", title: "Review" },
  { id: "done", title: "Done" },
];

const ITEMS: readonly Task[] = [
  { id: "a", title: "A task", status: "todo" },
  { id: "b", title: "B task", status: "todo" },
  { id: "c", title: "C task", status: "doing" },
  { id: "d", title: "D task", status: "done" },
  { id: "e", title: "E task", status: "other" },
  { id: "f", title: "F task", status: "done" },
  { id: "g", title: "G task", status: "todo" },
];

const WIP_COLUMNS: readonly KanbanColumnConfig[] = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing", wipLimit: 1 },
];

function makeConfig(
  columns: readonly KanbanColumnConfig[] = COLUMNS
): KanbanConfig<Task> {
  return {
    id: (task) => task.id,
    title: (task) => task.title,
    status: (task) => task.status,
    columns,
  };
}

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

function renderBoard(
  props: Partial<DecafKanbanBoardProps<Task>> = {},
  options: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
    items?: readonly Task[];
    columns?: readonly KanbanColumnConfig[];
  } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const base: DecafKanbanBoardProps<Task> = {
    items: options.items ?? ITEMS,
    config: makeConfig(options.columns ?? COLUMNS),
    instanceId: "board",
    ...props,
  };
  const wrap = (next: DecafKanbanBoardProps<Task>) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafKanbanBoard<Task> {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafKanbanBoardProps<Task>> = {}) =>
    result.rerender(wrap({ ...base, ...next }));
  return { ...result, rerender, translate };
}

function card(container: HTMLElement, taskId: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `[data-kanban-task-id="${taskId}"]`
  );
  if (!element) throw new Error(`No card rendered for ${taskId}`);
  return element;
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

function press(container: HTMLElement, taskId: string, key: string): void {
  const target = card(container, taskId);
  fireEvent.keyDown(target, {
    key: key === "Space" ? " " : key,
    code: key === "Space" ? "Space" : key,
  });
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

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafKanbanBoard", () => {
  it("renders the labelled region columns cards and keyboard help from the catalog", () => {
    const { container } = renderBoard();
    const section = container.querySelector("section") as HTMLElement;
    expect(section.getAttribute("aria-label")).toBe("Kanban board");
    const headings = Array.from(container.querySelectorAll("h2")).map(
      (heading) => heading.textContent
    );
    expect(headings).toEqual(["To do", "Doing", "Review", "Done"]);
    expect(card(container, "a").getAttribute("aria-label")).toBe(
      "A task, To do, position 1 of 3"
    );
    expect(container.querySelector(".dcf-kanban__help")?.textContent).toBe(
      "Tab to a task. Enter selects; press Enter again to edit. Space starts a move; arrows move; Enter drops; Escape cancels."
    );
  });

  it("renders every theme slot and merges the caller className", () => {
    const { container, rerender } = renderBoard({ className: "caller-class" });
    const section = container.querySelector("section") as HTMLElement;
    for (const token of kanbanBoardTheme.root.split(/\s+/)) {
      expect([token, section.classList.contains(token)]).toEqual([token, true]);
    }
    expect(section.classList.contains("caller-class")).toBe(true);
    expect(slotRendered(container, kanbanBoardTheme.board)).toBe(true);
    expect(slotRendered(container, kanbanBoardTheme.help)).toBe(true);
    expect(slotRendered(container, kanbanBoardTheme.live)).toBe(true);

    rerender({ loading: true });
    expect(slotRendered(container, kanbanBoardTheme.loading)).toBe(true);
    expect(slotRendered(container, kanbanBoardTheme.spinner)).toBe(true);
    rerender({ loading: false, error: "Boom" });
    expect(slotRendered(container, kanbanBoardTheme.error)).toBe(true);
    expect(slotRendered(container, kanbanBoardTheme.retry)).toBe(true);
    rerender({ error: null });
    const empty = renderBoard({}, { columns: [], items: [] });
    expect(
      slotRendered(empty.container, kanbanBoardTheme.emptyBoard)
    ).toBe(true);
  });

  it("shows the loading status with the spinner and hides the live region", () => {
    const { container } = renderBoard({ loading: true });
    expect(
      container.querySelector("section")?.getAttribute("aria-busy")
    ).toBe("true");
    const status = container.querySelector('[role="status"]') as HTMLElement;
    expect(status).not.toBeNull();
    expect(status.textContent).toContain("Loading tasks");
    expect(container.querySelector(".dcf-kanban__spinner")).not.toBeNull();
    expect(container.querySelector(".dcf-kanban__live")).toBeNull();
    expect(container.querySelector('[aria-atomic="true"]')).toBeNull();
    expect(container.querySelector(".dcf-kanban-board")).toBeNull();
    expect(container.querySelector('[data-column-id]')).toBeNull();
  });

  it("exposes loading as status error as alert and makes a zero-column board a focusable group", () => {
    const loading = renderBoard({ loading: true });
    expect(loading.container.querySelector('[role="status"]')).not.toBeNull();
    loading.unmount();

    const failed = renderBoard({ error: "Down" });
    expect(failed.container.querySelector('[role="alert"]')).not.toBeNull();
    failed.unmount();

    const empty = renderBoard({}, { columns: [], items: [] });
    const group = empty.container.querySelector(
      '[role="group"][tabindex="0"]'
    ) as HTMLElement;
    expect(group).not.toBeNull();
    expect(group.getAttribute("aria-label")).toBe("Kanban board");
    expect(group.textContent).toContain("No tasks");
  });

  it("shows the error alert and emits onRetryRequested from the retry button", () => {
    const onRetryRequested = jest.fn();
    const { container } = renderBoard({
      error: "Server offline",
      onRetryRequested,
    });
    const alert = container.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain("Server offline");
    const button = alert.querySelector("button") as HTMLButtonElement;
    expect(button.textContent).toBe("Retry");
    fireEvent.click(button);
    expect(onRetryRequested).toHaveBeenCalledTimes(1);
  });

  it("renders the projected card column header and empty templates with their contexts", () => {
    const cardContexts: KanbanCardTemplateContext<Task>[] = [];
    const headerContexts: KanbanColumnHeaderTemplateContext[] = [];
    const emptyContexts: KanbanEmptyTemplateContext[] = [];
    const { container, unmount } = renderBoard(
      {
        selectedId: "a",
        renderCard: (context) => {
          cardContexts.push(context);
          return <b className="projected-card">{context.task.title}</b>;
        },
        renderColumnHeader: (context) => {
          headerContexts.push(context);
          return (
            <span className="projected-header">
              {context.column.title} {context.count}
            </span>
          );
        },
        renderEmpty: (context) => {
          emptyContexts.push(context);
          return (
            <span className="projected-empty">
              {context.board ? "Board" : context.column?.title} {context.count}
            </span>
          );
        },
      }
    );
    expect(container.querySelectorAll(".projected-card")).toHaveLength(6);
    const firstCard = cardContexts[0];
    expect(firstCard).toEqual({
      $implicit: ITEMS[0],
      task: ITEMS[0],
      column: COLUMNS[0],
      index: 0,
      selected: true,
      readOnly: false,
    });
    expect(
      headerContexts.find((context) => context.column.id === "todo")
    ).toEqual({
      $implicit: COLUMNS[0],
      column: COLUMNS[0],
      count: 3,
      wipLimit: undefined,
      readOnly: false,
    });
    expect(
      headerContexts.some((context) => context.readOnly === false)
    ).toBe(true);
    expect(emptyContexts).toHaveLength(1);
    expect(emptyContexts[0]).toEqual({
      $implicit: COLUMNS[2],
      column: COLUMNS[2],
      count: 0,
      board: false,
    });
    expect(container.querySelector(".projected-empty")?.textContent).toBe(
      "Review 0"
    );
    unmount();

    const boardEmpty: KanbanEmptyTemplateContext[] = [];
    renderBoard(
      {
        renderEmpty: (context) => {
          boardEmpty.push(context);
          return <span className="board-empty">Board {context.count}</span>;
        },
      },
      { columns: [], items: [] }
    );
    expect(boardEmpty).toEqual([
      { $implicit: null, column: null, count: 0, board: true },
    ]);
  });

  it("keeps list listitem ownership unique ids and one polite live region without aria-grabbed", () => {
    const { container } = renderBoard();
    const lists = Array.from(container.querySelectorAll('ul[role="list"]'));
    expect(lists.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const element of Array.from(
      container.querySelectorAll<HTMLElement>("[id]")
    )) {
      const id = element.id;
      expect([id, ids.has(id)]).toEqual([id, false]);
      ids.add(id);
    }
    for (const cardElement of Array.from(
      container.querySelectorAll<HTMLElement>("[data-kanban-task-id]")
    )) {
      expect(cardElement.closest('li[role="listitem"]')).not.toBeNull();
    }
    for (const list of lists) {
      const labelledBy = list.getAttribute("aria-labelledby");
      expect(labelledBy).toBeTruthy();
      expect(container.querySelector(`[id="${labelledBy}"]`)).not.toBeNull();
    }
    const liveRegions = container.querySelectorAll(
      '[aria-live="polite"][aria-atomic="true"]'
    );
    expect(liveRegions).toHaveLength(1);
    expect(liveRegions[0].classList.contains("dcf-kanban__live")).toBe(true);
    expect(container.querySelector("[aria-grabbed]")).toBeNull();
  });

  it("emits onTaskMoved with full-list indices when a card is dropped on another column", () => {
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const { container } = renderBoard({ onTaskMoved, onTaskReordered });
    press(container, "a", "Space");
    press(container, "a", "ArrowRight");
    press(container, "a", "Enter");
    expect(onTaskMoved).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "doing",
      previousIndex: 0,
      currentIndex: 0,
    });
    expect(onTaskReordered).not.toHaveBeenCalled();
    expect(liveText(container)).toBe("A task moved to Doing, position 1");
  });

  it("emits onTaskReordered when a card is dropped in its own column at another index", () => {
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const { container } = renderBoard({ onTaskMoved, onTaskReordered });
    press(container, "a", "Space");
    press(container, "a", "ArrowDown");
    press(container, "a", "Enter");
    expect(onTaskReordered).toHaveBeenCalledWith({
      task: ITEMS[0],
      column: "todo",
      previousIndex: 0,
      currentIndex: 1,
    });
    expect(onTaskMoved).not.toHaveBeenCalled();
    expect(liveText(container)).toBe("A task moved to To do, position 2");
  });

  it("resolves indices against the unfiltered lists while a filter hides cards", () => {
    const onTaskReordered = jest.fn();
    const { container } = renderBoard({
      filter: (task) => task.id !== "b",
      onTaskReordered,
    });
    expect(cardIds(container, "todo")).toEqual(["a", "g"]);
    press(container, "a", "Space");
    press(container, "a", "ArrowDown");
    press(container, "a", "Enter");
    expect(onTaskReordered).toHaveBeenCalledWith({
      task: ITEMS[0],
      column: "todo",
      previousIndex: 0,
      currentIndex: 2,
    });
  });

  it("rejects with each rejection reason and emits no accepted move output", () => {
    const moved = jest.fn();
    const reordered = jest.fn();

    const disabledReject = jest.fn<
      void,
      [TaskMoveRejectedEvent<Task>]
    >();
    const disabledBoard = renderBoard({
      disabled: true,
      onTaskMoved: moved,
      onTaskReordered: reordered,
      onTaskMoveRejected: disabledReject,
    });
    press(disabledBoard.container, "a", "Space");
    expect(disabledReject).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "disabled" })
    );
    disabledBoard.unmount();

    const readOnlyReject = jest.fn<
      void,
      [TaskMoveRejectedEvent<Task>]
    >();
    const readOnly = renderBoard({
      readOnly: true,
      onTaskMoved: moved,
      onTaskReordered: reordered,
      onTaskMoveRejected: readOnlyReject,
    });
    press(readOnly.container, "a", "Space");
    expect(readOnlyReject).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "readonly" })
    );
    readOnly.unmount();

    const wipReject = jest.fn<void, [TaskMoveRejectedEvent<Task>]>();
    const wip = renderBoard(
      {
        onTaskMoved: moved,
        onTaskReordered: reordered,
        onTaskMoveRejected: wipReject,
      },
      { columns: WIP_COLUMNS }
    );
    press(wip.container, "a", "Space");
    press(wip.container, "a", "ArrowRight");
    expect(wipReject).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "wip-limit", wipLimit: 1 })
    );
    wip.unmount();

    const unchangedReject = jest.fn<
      void,
      [TaskMoveRejectedEvent<Task>]
    >();
    const unchanged = renderBoard({
      onTaskMoved: moved,
      onTaskReordered: reordered,
      onTaskMoveRejected: unchangedReject,
    });
    press(unchanged.container, "a", "Space");
    press(unchanged.container, "a", "Enter");
    expect(unchangedReject).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "todo",
      previousIndex: 0,
      currentIndex: 0,
      reason: "unchanged",
    });
    press(unchanged.container, "a", "Space");
    press(unchanged.container, "a", "Space");
    expect(unchangedReject).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: "cancelled" })
    );
    expect(moved).not.toHaveBeenCalled();
    expect(reordered).not.toHaveBeenCalled();
  });

  it("never mutates the items input across a move", () => {
    const snapshot = JSON.parse(JSON.stringify(ITEMS)) as readonly Task[];
    const input = ITEMS.map((task) => ({ ...task }));
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const { container } = renderBoard(
      { onTaskMoved, onTaskReordered },
      { items: input }
    );
    press(container, "a", "Space");
    press(container, "a", "ArrowRight");
    press(container, "a", "Enter");
    press(container, "b", "Space");
    press(container, "b", "ArrowDown");
    press(container, "b", "Enter");
    expect(onTaskMoved).toHaveBeenCalledTimes(1);
    expect(onTaskReordered).toHaveBeenCalledTimes(1);
    expect(input).toEqual(snapshot);
  });

  it("Space picks a card up Enter drops it at the previewed position and announces from the catalog", () => {
    const onTaskReordered = jest.fn();
    const { container } = renderBoard({ onTaskReordered });
    press(container, "a", "Space");
    expect(liveText(container)).toBe("A task picked up in To do");
    expect(
      card(container, "a").classList.contains("dcf-kanban-card--grabbed")
    ).toBe(true);
    press(container, "a", "ArrowDown");
    expect(liveText(container)).toBe("A task at position 2 in To do");
    expect(cardIds(container, "todo")).toEqual(["b", "a", "g"]);
    press(container, "a", "Enter");
    expect(onTaskReordered).toHaveBeenCalledWith({
      task: ITEMS[0],
      column: "todo",
      previousIndex: 0,
      currentIndex: 1,
    });
    expect(liveText(container)).toBe("A task moved to To do, position 2");
    expect(
      card(container, "a").classList.contains("dcf-kanban-card--grabbed")
    ).toBe(false);
  });

  it("arrow keys move the preview by position and by column and clamp at the edges", () => {
    const onTaskReordered = jest.fn();
    const onTaskMoved = jest.fn();
    const { container } = renderBoard({ onTaskMoved, onTaskReordered });
    press(container, "a", "Space");
    press(container, "a", "ArrowUp");
    expect(cardIds(container, "todo")).toEqual(["a", "b", "g"]);
    press(container, "a", "ArrowDown");
    expect(cardIds(container, "todo")).toEqual(["b", "a", "g"]);
    press(container, "a", "ArrowRight");
    expect(cardIds(container, "doing")).toEqual(["c", "a"]);
    expect(liveText(container)).toBe("A task at position 2 in Doing");
    press(container, "a", "ArrowDown");
    expect(cardIds(container, "doing")).toEqual(["c", "a"]);
    press(container, "a", "ArrowRight");
    expect(cardIds(container, "review")).toEqual(["a"]);
    expect(liveText(container)).toBe("A task at position 1 in Review");
    press(container, "a", "ArrowRight");
    expect(cardIds(container, "done")).toEqual(["a", "d", "f"]);
    press(container, "a", "ArrowRight");
    expect(cardIds(container, "done")).toEqual(["a", "d", "f"]);
    press(container, "a", "ArrowLeft");
    expect(cardIds(container, "review")).toEqual(["a"]);
    press(container, "a", "ArrowDown");
    press(container, "a", "Enter");
    expect(onTaskMoved).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "review",
      previousIndex: 0,
      currentIndex: 0,
    });
  });

  it("refuses to preview into a column at its wip limit", () => {
    const onTaskMoveRejected = jest.fn();
    const onTaskMoved = jest.fn();
    const { container } = renderBoard(
      { onTaskMoveRejected, onTaskMoved },
      { columns: WIP_COLUMNS }
    );
    press(container, "a", "Space");
    press(container, "a", "ArrowRight");
    expect(onTaskMoveRejected).toHaveBeenCalledWith({
      task: ITEMS[0],
      fromColumn: "todo",
      toColumn: "doing",
      previousIndex: -1,
      currentIndex: 0,
      reason: "wip-limit",
      wipLimit: 1,
    });
    expect(onTaskMoved).not.toHaveBeenCalled();
    expect(cardIds(container, "doing")).toEqual(["c"]);
  });

  it("Escape and Space cancel a grab and restore focus to the card", () => {
    const onTaskMoveRejected = jest.fn();
    const { container } = renderBoard({ onTaskMoveRejected });
    press(container, "a", "Space");
    expect(card(container, "a").classList.contains("dcf-kanban-card--grabbed")).toBe(true);
    press(container, "a", "Escape");
    expect(onTaskMoveRejected).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "cancelled" })
    );
    expect(card(container, "a").classList.contains("dcf-kanban-card--grabbed")).toBe(false);
    expect(document.activeElement).toBe(card(container, "a"));

    press(container, "a", "Space");
    press(container, "a", "Space");
    expect(onTaskMoveRejected).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(card(container, "a"));
  });

  it("Enter selects a second Enter requests edit and E or F2 request edit", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const { container } = renderBoard({
      onTaskSelected,
      onTaskEditRequested,
    });
    press(container, "a", "Enter");
    expect(onTaskSelected).toHaveBeenCalledWith({ task: ITEMS[0], column: "todo" });
    press(container, "a", "Enter");
    expect(onTaskEditRequested).toHaveBeenCalledWith({ task: ITEMS[0], column: "todo" });
    press(container, "a", "e");
    press(container, "a", "F2");
    expect(onTaskEditRequested).toHaveBeenCalledTimes(3);
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
  });

  it("Escape clears selection and arrow keys move focus between cards and columns", () => {
    const onSelectionCleared = jest.fn();
    const { container } = renderBoard({ onSelectionCleared });
    press(container, "a", "Enter");
    press(container, "a", "Escape");
    expect(onSelectionCleared).toHaveBeenCalledTimes(1);

    card(container, "a").focus();
    press(container, "a", "ArrowDown");
    expect(document.activeElement).toBe(card(container, "b"));
    press(container, "b", "ArrowDown");
    expect(document.activeElement).toBe(card(container, "g"));
    press(container, "g", "ArrowDown");
    expect(document.activeElement).toBe(card(container, "g"));
    press(container, "g", "ArrowUp");
    expect(document.activeElement).toBe(card(container, "b"));
    press(container, "b", "ArrowRight");
    expect(document.activeElement).toBe(card(container, "c"));
    press(container, "c", "ArrowRight");
    expect(document.activeElement).toBe(card(container, "c"));
    expect(liveText(container)).toBe("Review is empty");
    press(container, "c", "ArrowLeft");
    expect(document.activeElement).toBe(card(container, "a"));
  });

  it("emits the reference output names through node.emit alongside each callback and does not register on import", () => {
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-board")).toBeUndefined();
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-card")).toBeUndefined();
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-column")).toBeUndefined();

    const emit = jest.fn();
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onSelectionCleared = jest.fn();
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onTaskMoveRejected = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const { container, unmount } = renderBoard({
      node,
      onTaskSelected,
      onTaskEditRequested,
      onSelectionCleared,
      onTaskMoved,
      onTaskReordered,
      onTaskMoveRejected,
    });
    fireEvent.click(card(container, "a"));
    fireEvent.doubleClick(card(container, "a"));
    press(container, "a", "Escape");
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
    expect(onTaskEditRequested).toHaveBeenCalledTimes(1);
    expect(onSelectionCleared).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith("taskSelectedEvent", {
      task: ITEMS[0],
      column: "todo",
    });
    expect(emit).toHaveBeenCalledWith("taskEditRequestedEvent", {
      task: ITEMS[0],
      column: "todo",
    });
    expect(emit).toHaveBeenCalledWith("selectionClearedEvent");
    press(container, "a", "Space");
    press(container, "a", "ArrowDown");
    press(container, "a", "Enter");
    expect(onTaskReordered).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith(
      "taskReorderedEvent",
      expect.objectContaining({
        task: ITEMS[0],
        column: "todo",
        previousIndex: 0,
        currentIndex: 1,
      })
    );
    press(container, "b", "Space");
    press(container, "b", "ArrowRight");
    press(container, "b", "Enter");
    expect(onTaskMoved).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith(
      "taskMovedEvent",
      expect.objectContaining({
        task: ITEMS[1],
        fromColumn: "todo",
        toColumn: "doing",
      })
    );
    press(container, "a", "Space");
    press(container, "a", "Space");
    expect(onTaskMoveRejected).toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith(
      "taskMoveRejectedEvent",
      expect.objectContaining({ reason: "cancelled" })
    );
    unmount();

    const retryEmit = jest.fn();
    const onRetryRequested = jest.fn();
    const failed = renderBoard({
      error: "Down",
      node: { emit: retryEmit } as unknown as IRgxNode,
      onRetryRequested,
    });
    fireEvent.click(
      failed.container.querySelector('[role="alert"] button') as HTMLButtonElement
    );
    expect(onRetryRequested).toHaveBeenCalledTimes(1);
    expect(retryEmit).toHaveBeenCalledWith("retryRequestedEvent");
  });

  it("allows selection refuses edit and hides drag handles while readonly", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onTaskMoveRejected = jest.fn();
    const { container } = renderBoard({
      readOnly: true,
      onTaskSelected,
      onTaskEditRequested,
      onTaskMoveRejected,
    });
    const first = card(container, "a");
    fireEvent.click(first);
    fireEvent.doubleClick(first);
    press(container, "a", "e");
    press(container, "a", "F2");
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(container.querySelector(".dcf-kanban-card__handle")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(0);
    press(container, "a", "Space");
    expect(onTaskMoveRejected).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "readonly" })
    );
  });

  it("suppresses selection edit and drag while disabled", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onTaskMoveRejected = jest.fn();
    const { container } = renderBoard({
      disabled: true,
      onTaskSelected,
      onTaskEditRequested,
      onTaskMoveRejected,
    });
    const first = card(container, "a");
    expect(first.getAttribute("aria-disabled")).toBe("true");
    expect(first.getAttribute("tabindex")).toBeNull();
    fireEvent.click(first);
    fireEvent.doubleClick(first);
    press(container, "a", "Enter");
    press(container, "a", "e");
    expect(onTaskSelected).not.toHaveBeenCalled();
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(container.querySelector(".dcf-kanban-card__handle")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(0);
    press(container, "a", "Space");
    expect(onTaskMoveRejected).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "disabled" })
    );
  });

  it("restores focus to the moved card after a host commits the move", () => {
    function HostBoard(): React.ReactElement {
      const [tasks, setTasks] = useState<readonly Task[]>(ITEMS);
      return (
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafKanbanBoard<Task>
            items={tasks}
            config={makeConfig()}
            instanceId="host"
            onTaskMoved={(event) =>
              setTasks((all) =>
                all.map((task) =>
                  task.id === event.task.id
                    ? { ...task, status: event.toColumn }
                    : task
                )
              )
            }
          />
        </RgxServicesProvider>
      );
    }
    const { container } = render(<HostBoard />);
    press(container, "a", "Space");
    press(container, "a", "ArrowRight");
    press(container, "a", "Enter");
    expect(cardIds(container, "doing")).toEqual(["a", "c"]);
    expect(document.activeElement).toBe(card(container, "a"));
  });

  it("renders translated defaults overridable by each message prop", () => {
    const defaults = renderBoard();
    expect(
      defaults.container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Kanban board");
    expect(
      defaults.container.querySelector(".dcf-kanban__help")?.textContent
    ).toContain("Tab to a task.");
    defaults.unmount();

    const empty = renderBoard({}, { columns: [], items: [] });
    expect(empty.container.textContent).toContain("No tasks");
    empty.unmount();

    const loading = renderBoard({ loading: true });
    expect(loading.container.textContent).toContain("Loading tasks");
    loading.unmount();

    const error = renderBoard({ error: "Unable to load tasks" });
    expect(error.container.querySelector('[role="alert"]')?.textContent).toContain(
      "Unable to load tasks"
    );
    expect(
      error.container.querySelector('[role="alert"] button')?.textContent
    ).toBe("Retry");
    error.unmount();

    const overrides = renderBoard({
      label: "Custom board",
      keyboardHelp: "Custom help",
    });
    expect(
      overrides.container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Custom board");
    expect(
      overrides.container.querySelector(".dcf-kanban__help")?.textContent
    ).toBe("Custom help");
    overrides.unmount();

    const overriddenEmpty = renderBoard(
      { emptyMessage: "Nothing here" },
      { columns: [], items: [] }
    );
    expect(overriddenEmpty.container.textContent).toContain("Nothing here");
    overriddenEmpty.unmount();

    const overriddenLoading = renderBoard({
      loading: true,
      loadingMessage: "Fetching cards",
    });
    expect(overriddenLoading.container.textContent).toContain("Fetching cards");
    overriddenLoading.unmount();

    const overriddenError = renderBoard({
      error: "Custom error",
      errorMessage: "Unused fallback",
      retryLabel: "Try again",
    });
    expect(
      overriddenError.container.querySelector('[role="alert"]')?.textContent
    ).toContain("Custom error");
    expect(
      overriddenError.container.querySelector('[role="alert"] button')
        ?.textContent
    ).toBe("Try again");
    overriddenError.unmount();
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderBoard({}, { media });
      const section = () =>
        container.querySelector("section") as HTMLElement;
      expect(section().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(section().classList.contains("dcf-palette-dark")).toBe(true);
      rerender({ enableDarkMode: false });
      expect(section().classList.contains("dcf-palette-dark")).toBe(false);
      rerender({ enableDarkMode: true });
      expect(section().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("prefixes template ids with instanceId when set and with the stable uid otherwise", () => {
    const prefixed = renderBoard({ instanceId: "p1" });
    expect(prefixed.container.querySelector(".dcf-kanban__help")?.id).toBe(
      "p1-keyboard-help"
    );
    expect(
      prefixed.container.querySelector("ul#p1-todo-drop")
    ).not.toBeNull();
    expect(prefixed.container.querySelector("h2#p1-todo-heading")).not.toBeNull();
    prefixed.unmount();

    const custom = renderBoard({ instanceId: "", uid: "custom-uid" });
    expect(custom.container.querySelector(".dcf-kanban__help")?.id).toBe(
      "custom-uid-keyboard-help"
    );
    expect(
      custom.container.querySelector("ul#custom-uid-todo-drop")
    ).not.toBeNull();
    custom.unmount();

    const generated = renderBoard({ instanceId: "" });
    const helpId = generated.container.querySelector(".dcf-kanban__help")
      ?.id as string;
    expect(helpId.endsWith("-keyboard-help")).toBe(true);
    const instance = helpId.replace(/-keyboard-help$/, "");
    expect(instance.length).toBeGreaterThan(0);
    expect(
      generated.container.querySelector(`ul#${instance}-todo-drop`)
    ).not.toBeNull();
    generated.rerender({ selectedId: "a" });
    expect(generated.container.querySelector(".dcf-kanban__help")?.id).toBe(
      helpId
    );
  });

  it("groups seven items into four configured columns in order and omits unknown statuses", () => {
    const { container } = renderBoard();
    const groups = Array.from(
      container.querySelectorAll<HTMLElement>("[data-column-id]")
    );
    expect(groups.map((group) => group.dataset.columnId)).toEqual([
      "todo",
      "doing",
      "review",
      "done",
    ]);
    expect(groups.map((group) => group.dataset.columnTitle)).toEqual([
      "To do",
      "Doing",
      "Review",
      "Done",
    ]);
    expect(cardIds(container, "todo")).toEqual(["a", "b", "g"]);
    expect(cardIds(container, "doing")).toEqual(["c"]);
    expect(cardIds(container, "review")).toEqual([]);
    expect(cardIds(container, "done")).toEqual(["d", "f"]);
    expect(container.querySelector('[data-kanban-task-id="e"]')).toBeNull();
  });
});
