/**
 * @module tests/unit/components/scrum-sprint-board.spec
 * @description Proves the `DecafScrumSprintBoard` contract: reference props and defaults, sprint
 * scoping, root theme and `data-sprint-id`, card rendering and render prop, sprintId stamping on
 * the five task events, clear/retry passthrough, translated catalog defaults and overrides,
 * `node.emit`, dark palette, theme slots and override, exact filter forwarding, StrictMode and
 * server rendering, board accessibility and the `readonly` input.
 */
import React, { StrictMode } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { mergeTheme } from "../../../src/lib/utils/helpers";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafScrumSprintBoard,
  type DecafScrumSprintBoardProps,
} from "../../../src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard";
import {
  scrumSprintBoardTheme,
  type IScrumSprintBoardTheme,
} from "../../../src/scrum/components/scrum-sprint-board/theme";
import type { ScrumConfig } from "../../../src/scrum";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

interface Task {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
}

const items: readonly Task[] = [
  { id: "one", title: "Sprint one task", status: "todo", sprintId: "sprint-1" },
  { id: "two", title: "Second sprint task", status: "todo", sprintId: "sprint-1" },
  { id: "other", title: "Sprint two task", status: "todo", sprintId: "sprint-2" },
  { id: "backlog", title: "Backlog task", status: "todo", sprintId: null },
];

const config: ScrumConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: [
    { id: "todo", title: "To do" },
    { id: "doing", title: "Doing" },
  ],
};

const EN_CATALOG = {
  ...en,
  component: {
    ...en.component,
    scrum: {
      ...en.component.scrum,
      sprint_board: {
        label: "Translated sprint region",
        empty: "Translated sprint empty",
        loading: "Translated sprint loading",
        error: "Translated sprint error",
        retry: "Translated retry",
      },
    },
  },
};
const PT_CATALOG = {
  ...pt,
  component: {
    ...pt.component,
    scrum: {
      ...pt.component.scrum,
      sprint_board: {
        label: "Região da sprint",
        empty: "Sprint vazia",
        loading: "Carregando sprint",
        error: "Erro na sprint",
        retry: "Tentar novamente",
      },
    },
  },
};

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
  props: Partial<DecafScrumSprintBoardProps<Task>> = {},
  options: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const base: DecafScrumSprintBoardProps<Task> = {
    items,
    config,
    sprintId: "sprint-1",
    instanceId: "sprint-board",
    ...props,
  };
  const wrap = (next: DecafScrumSprintBoardProps<Task>) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafScrumSprintBoard<Task> {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafScrumSprintBoardProps<Task>> = {}) =>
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

function visibleIds(container: HTMLElement): Array<string | undefined> {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-kanban-task-id]")
  ).map((element) => element.dataset.kanbanTaskId);
}

function press(container: HTMLElement, taskId: string, key: string): void {
  fireEvent.keyDown(card(container, taskId), {
    key: key === "Space" ? " " : key,
    code: key === "Space" ? "Space" : key,
  });
}

function slotRendered(root: Element, classes: string): boolean {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  return elements.some((element) =>
    tokens.every((token) => element.classList.contains(token))
  );
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en: EN_CATALOG, pt: PT_CATALOG };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafScrumSprintBoard", () => {
  it("exposes the reference props and forwards them to the kanban board", () => {
    expect(typeof DecafScrumSprintBoard).toBe("function");
    const { container, rerender } = renderBoard({
      selectedId: "one",
      readonly: false,
      disabled: false,
      loading: false,
      error: null,
      filter: null,
      showDragHandles: true,
    });
    expect(card(container, "one").getAttribute("aria-current")).toBe("true");
    const help = container.querySelector<HTMLElement>(".dcf-kanban__help");
    expect(help?.id).toBe("sprint-board-keyboard-help");
    expect(card(container, "one").querySelector(".dcf-kanban-card__handle")).not.toBeNull();

    rerender({
      selectedId: null,
      readonly: true,
      disabled: true,
      loading: true,
      error: null,
      filter: null,
      showDragHandles: false,
      className: "caller-width",
    });
    expect(container.querySelector(".dcf-kanban__spinner")).not.toBeNull();
    expect(container.textContent).toContain("Translated sprint loading");
    rerender({ loading: false, error: "fault", readonly: false });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "fault"
    );
  });

  it("shows only the items of its sprint and none without a sprint", () => {
    const { container } = renderBoard();
    expect(visibleIds(container)).toEqual(["one", "two"]);
    expect(
      container.querySelector('[data-sprint-id="sprint-1"]')
    ).not.toBeNull();
  });

  it("exposes the sprint id on the root with the theme root and caller className", () => {
    const { container } = renderBoard({ className: "caller-width" });
    const root = container.querySelector<HTMLElement>("[data-sprint-id]");
    if (!root) throw new Error("Root data-sprint-id missing");
    expect(root.getAttribute("data-sprint-id")).toBe("sprint-1");
    for (const token of scrumSprintBoardTheme.root.split(/\s+/)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    expect(root.classList.contains("caller-width")).toBe(true);
  });

  it("renders the default card title and prefers a custom renderCard", () => {
    const titleClass = scrumSprintBoardTheme.title.split(/\s+/)[0];
    const first = renderBoard();
    const title = first.container.querySelector<HTMLElement>(`.${titleClass}`);
    expect(title?.textContent).toBe("Sprint one task");
    for (const token of scrumSprintBoardTheme.title.split(/\s+/)) {
      expect(title?.classList.contains(token)).toBe(true);
    }
    first.unmount();

    const custom = renderBoard({
      renderCard: ({ task }) => (
        <em className="custom-card">{task.title} custom</em>
      ),
    });
    expect(
      custom.container.querySelector(".custom-card")?.textContent
    ).toContain("Sprint one task custom");
    expect(custom.container.querySelector(`.${titleClass}`)).toBeNull();
  });

  it("adds sprintId to onTaskMoved onTaskReordered onTaskSelected onTaskEditRequested and onTaskMoveRejected", () => {
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onTaskMoveRejected = jest.fn();
    const { container } = renderBoard({
      onTaskMoved,
      onTaskReordered,
      onTaskSelected,
      onTaskEditRequested,
      onTaskMoveRejected,
    });
    fireEvent.click(card(container, "one"));
    expect(onTaskSelected).toHaveBeenCalledWith(
      expect.objectContaining({ task: items[0], column: "todo", sprintId: "sprint-1" })
    );
    fireEvent.doubleClick(card(container, "one"));
    expect(onTaskEditRequested).toHaveBeenCalledWith(
      expect.objectContaining({ task: items[0], column: "todo", sprintId: "sprint-1" })
    );
    press(container, "one", "Space");
    press(container, "one", "ArrowDown");
    press(container, "one", "Enter");
    expect(onTaskReordered).toHaveBeenCalledWith(
      expect.objectContaining({
        task: items[0],
        column: "todo",
        previousIndex: 0,
        currentIndex: 1,
        sprintId: "sprint-1",
      })
    );
    press(container, "one", "Space");
    press(container, "one", "ArrowRight");
    press(container, "one", "Enter");
    expect(onTaskMoved).toHaveBeenCalledWith(
      expect.objectContaining({
        task: items[0],
        fromColumn: "todo",
        toColumn: "doing",
        sprintId: "sprint-1",
      })
    );
    press(container, "one", "Space");
    press(container, "one", "Space");
    expect(onTaskMoveRejected).toHaveBeenCalledWith(
      expect.objectContaining({
        task: items[0],
        reason: "cancelled",
        sprintId: "sprint-1",
      })
    );
  });

  it("forwards selectionCleared and retryRequested without a sprint", () => {
    const onSelectionCleared = jest.fn();
    const onRetryRequested = jest.fn();
    const { container, rerender } = renderBoard({
      onSelectionCleared,
      onRetryRequested,
    });
    press(container, "one", "Escape");
    expect(onSelectionCleared).toHaveBeenCalledWith();
    rerender({ error: "Down", onSelectionCleared, onRetryRequested });
    fireEvent.click(
      container.querySelector<HTMLButtonElement>('[role="alert"] button') as HTMLButtonElement
    );
    expect(onRetryRequested).toHaveBeenCalledWith();
  });

  it("passes the translated defaults to the board and lets each input override them", () => {
    const { container, rerender } = renderBoard();
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Translated sprint region");
    rerender({
      label: "component.scrum.sprint_board.label",
      emptyMessage: "component.scrum.sprint_board.empty",
      loadingMessage: "component.scrum.sprint_board.loading",
      errorMessage: "component.scrum.sprint_board.error",
      retryLabel: "component.scrum.sprint_board.retry",
    });
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Translated sprint region");
    rerender({ items: [] });
    expect(container.textContent).toContain("Translated sprint empty");

    rerender({
      items,
      label: "Custom board",
      emptyMessage: "Custom empty",
      loadingMessage: "Custom loading",
      errorMessage: "Custom error",
      retryLabel: "Custom retry",
    });
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Custom board");
    rerender({ items: [], label: "Custom board", emptyMessage: "Custom empty" });
    expect(container.textContent).toContain("Custom empty");
    rerender({ loading: true, loadingMessage: "Custom loading", label: "Custom board" });
    expect(container.textContent).toContain("Custom loading");
    rerender({ error: "failed", retryLabel: "Custom retry", label: "Custom board" });
    expect(
      container.querySelector('[role="alert"] button')?.textContent
    ).toContain("Custom retry");
  });

  it("emits the reference output names through node.emit alongside each callback", () => {
    const emit = jest.fn();
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onSelectionCleared = jest.fn();
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onTaskMoveRejected = jest.fn();
    const onRetryRequested = jest.fn();
    const { container, rerender } = renderBoard({
      node: { emit } as unknown as IRgxNode,
      onTaskSelected,
      onTaskEditRequested,
      onSelectionCleared,
      onTaskMoved,
      onTaskReordered,
      onTaskMoveRejected,
      onRetryRequested,
    });
    fireEvent.click(card(container, "one"));
    fireEvent.doubleClick(card(container, "one"));
    press(container, "one", "Escape");
    expect(emit).toHaveBeenCalledWith("taskSelectedEvent", {
      task: items[0],
      column: "todo",
      sprintId: "sprint-1",
    });
    expect(emit).toHaveBeenCalledWith("taskEditRequestedEvent", {
      task: items[0],
      column: "todo",
      sprintId: "sprint-1",
    });
    expect(emit).toHaveBeenCalledWith("selectionClearedEvent");
    press(container, "one", "Space");
    press(container, "one", "ArrowDown");
    press(container, "one", "Enter");
    expect(emit).toHaveBeenCalledWith(
      "taskReorderedEvent",
      expect.objectContaining({
        task: items[0],
        column: "todo",
        sprintId: "sprint-1",
      })
    );
    press(container, "one", "Space");
    press(container, "one", "ArrowRight");
    press(container, "one", "Enter");
    expect(emit).toHaveBeenCalledWith(
      "taskMovedEvent",
      expect.objectContaining({
        task: items[0],
        fromColumn: "todo",
        toColumn: "doing",
        sprintId: "sprint-1",
      })
    );
    press(container, "one", "Space");
    press(container, "one", "Space");
    expect(emit).toHaveBeenCalledWith(
      "taskMoveRejectedEvent",
      expect.objectContaining({ reason: "cancelled", sprintId: "sprint-1" })
    );
    rerender({ error: "Down", node: { emit } as unknown as IRgxNode, onRetryRequested });
    fireEvent.click(
      container.querySelector<HTMLButtonElement>('[role="alert"] button') as HTMLButtonElement
    );
    expect(emit).toHaveBeenCalledWith("retryRequestedEvent");
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderBoard({}, { media });
      const root = () =>
        container.querySelector<HTMLElement>("[data-sprint-id]") as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
      rerender({ enableDarkMode: false });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("renders every theme slot and merges the theme override with undefined restoring defaults", () => {
    const base: DecafScrumSprintBoardProps<Task> = {
      items,
      config,
      sprintId: "sprint-1",
      instanceId: "theme-board",
    };
    const wrap = (theme?: DecafScrumSprintBoardProps<Task>["theme"]) => (
      <RgxServicesProvider
        translateService={new RgxTranslateService("en", "en")}
      >
        <DecafScrumSprintBoard<Task> {...base} theme={theme} />
      </RgxServicesProvider>
    );
    const result = render(wrap());
    const root = result.container.firstElementChild as HTMLElement;
    for (const slot of Object.values(scrumSprintBoardTheme)) {
      expect(slotRendered(root, slot)).toBe(true);
    }
    expectThemeOverrideRendered<IScrumSprintBoardTheme>({
      theme: mergeTheme(scrumSprintBoardTheme, undefined),
      rerender: (theme) => result.rerender(wrap(theme)),
      container: result.container,
    });
    result.unmount();
  });

  it("forwards the exact filter function to the board", () => {
    const filter = jest.fn(
      (task: Task) => task.id === "one"
    );
    const { container } = renderBoard({ filter });
    expect(visibleIds(container)).toEqual(["one"]);
    expect(filter.mock.calls.map((call) => call[0])).toEqual([
      items[0],
      items[1],
    ]);
  });

  it("renders under StrictMode and on the server without window", () => {
    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafScrumSprintBoard<Task>
            items={items}
            config={config}
            sprintId="sprint-1"
            instanceId="strict-board"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(visibleIds(strict.container)).toEqual(["one", "two"]);
    strict.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    let markup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      markup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafScrumSprintBoard<Task>
            items={items}
            config={config}
            sprintId="sprint-1"
            instanceId="server-board"
          />
        </RgxServicesProvider>
      );
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document =
        originalDocument;
    }
    expect(markup).toContain("dcf-scrum-sprint-board");
    expect(markup).toContain("data-sprint-id=\"sprint-1\"");
    expect(markup).toContain("Sprint one task");
  });

  it("accessibility contract > names the board region and exposes its sprint id on the root", () => {
    const { container } = renderBoard();
    const region = container.querySelector<HTMLElement>(
      "section[aria-label]"
    );
    const root = container.querySelector<HTMLElement>("[data-sprint-id]");
    expect(region?.getAttribute("aria-label")).toBe(
      "Translated sprint region"
    );
    expect(root?.getAttribute("data-sprint-id")).toBe("sprint-1");
  });

  it("keeps the reference readonly input and defaults in the board contract", () => {
    const source = fs.readFileSync(
      path.join(
        ROOT,
        "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx"
      ),
      "utf8"
    );
    expect(source).toContain("readonly?: boolean;");
    expect(source).not.toContain("readOnly?: boolean;");
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const { container } = renderBoard({
      readonly: true,
      onTaskSelected,
      onTaskEditRequested,
    });
    fireEvent.click(card(container, "one"));
    fireEvent.doubleClick(card(container, "one"));
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(
      container.querySelector(".dcf-kanban-card__handle")
    ).toBeNull();
  });
});
