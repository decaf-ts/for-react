/**
 * @module tests/unit/components/scrum-backlog.spec
 * @description Proves the `DecafScrumBacklog` contract: reference props, defaults and `readonly`
 * input; theme slots and override; backlog scoping and single backlog column; default card title
 * and `renderCard`; reorder/rejection mapping; selection/edit/clear/retry forwarding; the
 * assignment request and rejection ladder; event isolation; translated catalog copy and overrides;
 * dark palette; `node.emit`; StrictMode and server rendering; and the accessibility contract for
 * the assignment controls.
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
  DecafScrumBacklog,
  scrumAssignmentRejectionReason,
  type DecafScrumBacklogProps,
} from "../../../src/scrum/components/scrum-backlog/DecafScrumBacklog";
import {
  scrumBacklogTheme,
  type IScrumBacklogTheme,
} from "../../../src/scrum/components/scrum-backlog/theme";
import { scrumSprintIdOf } from "../../../src/scrum/helpers";
import type { ScrumConfig, ScrumSprint } from "../../../src/scrum";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

interface Task {
  id: string;
  title: string;
  status: string;
  sprintId?: string | null;
}

const items: readonly Task[] = [
  { id: "null", title: "Null sprint task", status: "todo", sprintId: null },
  { id: "undefined", title: "Undefined sprint task", status: "todo" },
  { id: "empty", title: "Empty sprint task", status: "todo", sprintId: "" },
  { id: "assigned", title: "Assigned task", status: "todo", sprintId: "sprint-1" },
];
const sprints: readonly ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint One" },
  { id: "sprint-2", title: "Sprint Two" },
];
const config: ScrumConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: [{ id: "todo", title: "To do" }],
};

const EN_CATALOG = {
  ...en,
  component: {
    ...en.component,
    scrum: {
      ...en.component.scrum,
      backlog: {
        label: "Translated backlog region",
        column_title: "Translated backlog column",
        empty: "Translated backlog empty",
        loading: "Translated backlog loading",
        error: "Translated backlog error",
        retry: "Translated retry",
        assignment_label: "Translated assignment label",
        assignment_placeholder: "Translated assignment placeholder",
        assignment_name: "{label} for {taskTitle}",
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
      backlog: {
        ...pt.component.scrum.backlog,
        assignment_name: "{label} para {taskTitle}",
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

function renderBacklog(
  props: Partial<DecafScrumBacklogProps<Task>> = {},
  options: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const base: DecafScrumBacklogProps<Task> = {
    items,
    config,
    sprints,
    instanceId: "backlog",
    ...props,
  };
  const wrap = (next: DecafScrumBacklogProps<Task>) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafScrumBacklog<Task> {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafScrumBacklogProps<Task>> = {}) =>
    result.rerender(wrap({ ...base, ...next }));
  return { ...result, rerender, translate };
}

function assignmentSelects(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('[role="combobox"]')
  );
}

function chooseOption(control: HTMLElement, index: number): void {
  fireEvent.click(control);
  const card = control.closest<HTMLElement>("[data-scrum-backlog-task-id]");
  const options = (card ?? document.body).querySelectorAll<HTMLElement>(
    '[role="option"]'
  );
  fireEvent.click(options[index]);
}

function card(container: HTMLElement, taskId: string): HTMLElement {
  const element = Array.from(
    container.querySelectorAll<HTMLElement>("[data-kanban-task-id]")
  ).find((candidate) => candidate.dataset.kanbanTaskId === taskId);
  if (!element) throw new Error(`No card rendered for ${taskId}`);
  return element;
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

const coreCss = fs.readFileSync(path.join(ROOT, "src/assets/core.css"), "utf8");

function resolvedFocusOutlines(
  element: HTMLElement
): Array<{ style: string; width: number; selector: string }> {
  return Array.from(element.classList)
    .filter((name) => /^focus-visible:outline-\d+$/.test(name))
    .map((utility) => {
      const selector = `.${utility.replaceAll(":", "\\:")}`;
      const start = coreCss.indexOf(selector);
      if (start < 0) throw new Error(`Missing compiled utility ${utility}`);
      const end = coreCss.indexOf("}", start);
      const rule = coreCss.slice(start, end + 1);
      const width = Number(rule.match(/outline-width:(\d+)px/)?.[1]);
      return {
        style: rule.includes("outline-style:var(--tw-outline-style)")
          ? "solid"
          : "none",
        width,
        selector: rule,
      };
    });
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en: EN_CATALOG, pt: PT_CATALOG };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafScrumBacklog", () => {
  it("exposes the reference props joins the theme root classes with the caller className and renders under StrictMode", () => {
    expect(typeof DecafScrumBacklog).toBe("function");
    const { container } = renderBacklog({ className: "caller-class" });
    const root = container.firstElementChild as HTMLElement;
    for (const token of scrumBacklogTheme.root.split(/\s+/)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    expect(root.classList.contains("caller-class")).toBe(true);
    expect(container.querySelectorAll("[data-scrum-backlog-task-id]")).toHaveLength(3);

    const strict = render(
      <StrictMode>
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafScrumBacklog<Task>
            items={items}
            config={config}
            sprints={sprints}
            instanceId="strict-backlog"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(
      strict.container.querySelectorAll("[data-scrum-backlog-task-id]")
    ).toHaveLength(3);
    strict.unmount();
  });

  it("shows only items with a null undefined or empty sprint in one column with the backlog column id", () => {
    const { container } = renderBacklog();
    const ids = Array.from(
      container.querySelectorAll<HTMLElement>("[data-kanban-task-id]")
    ).map((element) => element.getAttribute("data-kanban-task-id"));
    expect(ids).toEqual(["null", "undefined", "empty"]);
    const column = container.querySelector<HTMLElement>(
      '[role="group"][aria-labelledby][data-column-id="backlog"]'
    );
    if (!column) throw new Error("Backlog column did not render");
    expect(column.querySelector("h2")?.textContent).toContain(
      "Translated backlog column"
    );
    expect(column.querySelector("ul")?.id).toContain("backlog");
  });

  it("renders the default card title and a custom renderCard with its context", () => {
    const titleClass = scrumBacklogTheme.title.split(/\s+/)[0];
    const first = renderBacklog();
    const title = first.container.querySelector<HTMLElement>(`.${titleClass}`);
    expect(title?.textContent).toBe("Null sprint task");
    for (const token of scrumBacklogTheme.title.split(/\s+/)) {
      expect(title?.classList.contains(token)).toBe(true);
    }
    first.unmount();

    const contexts: Array<Record<string, unknown>> = [];
    const custom = renderBacklog({
      renderCard: (context) => {
        contexts.push({
          taskTitle: context.task.title,
          columnId: context.column.id,
          index: context.index,
          selected: context.selected,
          readOnly: context.readOnly,
        });
        return (
          <span className="custom-backlog-card">
            {context.task.title} | {context.column.id} | {context.index}
          </span>
        );
      },
    });
    expect(
      custom.container.querySelector(".custom-backlog-card")?.textContent
    ).toBe("Null sprint task | backlog | 0");
    expect(contexts.length).toBeGreaterThanOrEqual(3);
    expect(contexts[0]).toEqual({
      taskTitle: "Null sprint task",
      columnId: "backlog",
      index: 0,
      selected: false,
      readOnly: false,
    });
  });

  it("renders one DecafSelect per backlog card with the sprints as options and the translated column title", () => {
    const { container } = renderBacklog();
    const selects = assignmentSelects(container);
    expect(selects).toHaveLength(3);
    expect(
      container.querySelector('[data-column-id="backlog"] h2')?.textContent
    ).toContain("Translated backlog column");
    fireEvent.click(selects[0]);
    const options = Array.from(
      container.querySelectorAll<HTMLElement>('[role="option"]')
    ).map((option) => option.textContent?.trim());
    expect(options).toEqual(["Sprint One", "Sprint Two"]);
  });

  it("maps a kanban reorder to onBacklogReordered and a rejection to onBacklogReorderRejected", () => {
    const onBacklogReordered = jest.fn();
    const onBacklogReorderRejected = jest.fn();
    const { container } = renderBacklog({
      onBacklogReordered,
      onBacklogReorderRejected,
    });
    press(container, "null", "Space");
    press(container, "null", "ArrowDown");
    press(container, "null", "Enter");
    expect(onBacklogReordered).toHaveBeenCalledWith({
      task: items[0],
      previousIndex: 0,
      currentIndex: 1,
    });
    press(container, "null", "Space");
    press(container, "null", "Space");
    expect(onBacklogReorderRejected).toHaveBeenCalledWith(
      expect.objectContaining({
        task: items[0],
        reason: "cancelled",
      })
    );
  });

  it("forwards selection edit request selection cleared and retry", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onSelectionCleared = jest.fn();
    const onRetryRequested = jest.fn();
    const { container, rerender } = renderBacklog({
      onTaskSelected,
      onTaskEditRequested,
      onSelectionCleared,
      onRetryRequested,
    });
    fireEvent.click(card(container, "null"));
    expect(onTaskSelected).toHaveBeenCalledWith({
      task: items[0],
      column: "backlog",
    });
    fireEvent.doubleClick(card(container, "null"));
    expect(onTaskEditRequested).toHaveBeenCalledWith({
      task: items[0],
      column: "backlog",
    });
    press(container, "null", "Escape");
    expect(onSelectionCleared).toHaveBeenCalledWith();
    rerender({ error: "Down", onRetryRequested });
    fireEvent.click(
      container.querySelector<HTMLButtonElement>(
        '[role="alert"] button'
      ) as HTMLButtonElement
    );
    expect(onRetryRequested).toHaveBeenCalledWith();
  });

  it("assignment > emits onSprintAssignmentRequested and sprintAssignmentRequestedEvent with the task the sprint and the previous sprint", () => {
    const onSprintAssignmentRequested = jest.fn();
    const onSprintAssignmentRejected = jest.fn();
    const emit = jest.fn();
    const { container } = renderBacklog({
      node: { emit } as unknown as IRgxNode,
      onSprintAssignmentRequested,
      onSprintAssignmentRejected,
    });
    chooseOption(assignmentSelects(container)[0], 1);
    const expected = {
      task: items[0],
      sprintId: "sprint-2",
      previousSprintId: null,
    };
    expect(onSprintAssignmentRequested).toHaveBeenCalledWith(expected);
    expect(emit).toHaveBeenCalledWith(
      "sprintAssignmentRequestedEvent",
      expected
    );
    expect(onSprintAssignmentRejected).not.toHaveBeenCalled();
  });

  it("assignment > keeps the control on the task's current sprint after a request", () => {
    const { container } = renderBacklog();
    const select = assignmentSelects(container)[0];
    chooseOption(select, 1);
    expect(select.textContent).toContain("Translated assignment placeholder");
    expect(items[0]).toEqual({
      id: "null",
      title: "Null sprint task",
      status: "todo",
      sprintId: null,
    });
    expect(scrumSprintIdOf(config, items[0])).toBeNull();
  });

  it("assignment > rejects with disabled readonly loading and error", () => {
    const baseState = {
      disabled: false,
      readonly: false,
      loading: false,
      error: null,
      sprints,
    };
    const reasons = [
      scrumAssignmentRejectionReason(
        { ...baseState, disabled: true },
        "sprint-1",
        null
      ),
      scrumAssignmentRejectionReason(
        { ...baseState, readonly: true },
        "sprint-1",
        null
      ),
      scrumAssignmentRejectionReason(
        { ...baseState, loading: true },
        "sprint-1",
        null
      ),
      scrumAssignmentRejectionReason(
        { ...baseState, error: "failed" },
        "sprint-1",
        null
      ),
    ];
    expect(reasons).toEqual(["disabled", "readonly", "loading", "error"]);
    const { container } = renderBacklog({ disabled: true });
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
  });

  it("assignment > rejects the placeholder and the same sprint with unchanged and an unlisted sprint with unknown-sprint", () => {
    const state = {
      disabled: false,
      readonly: false,
      loading: false,
      error: null,
      sprints,
    };
    expect(scrumAssignmentRejectionReason(state, "", null)).toBe("unchanged");
    expect(
      scrumAssignmentRejectionReason(state, "sprint-1", "sprint-1")
    ).toBe("unchanged");
    expect(
      scrumAssignmentRejectionReason(state, "not-listed", null)
    ).toBe("unknown-sprint");
    expect(
      scrumAssignmentRejectionReason(state, "sprint-1", null)
    ).toBeNull();
  });

  it("assignment > emits no request on any rejection", () => {
    const states = [
      { disabled: true, readonly: false, loading: false, error: null, requested: "sprint-1" },
      { disabled: false, readonly: true, loading: false, error: null, requested: "sprint-1" },
      { disabled: false, readonly: false, loading: true, error: null, requested: "sprint-1" },
      { disabled: false, readonly: false, loading: false, error: "failed", requested: "sprint-1" },
      { disabled: false, readonly: false, loading: false, error: null, requested: "" },
      { disabled: false, readonly: false, loading: false, error: null, requested: "not-listed" },
    ];
    for (const entry of states) {
      expect(
        scrumAssignmentRejectionReason(
          {
            disabled: entry.disabled,
            readonly: entry.readonly,
            loading: entry.loading,
            error: entry.error,
            sprints,
          },
          entry.requested,
          null
        )
      ).not.toBeNull();
    }
    const onSprintAssignmentRequested = jest.fn();
    const onSprintAssignmentRejected = jest.fn();
    const { container } = renderBacklog({
      disabled: true,
      onSprintAssignmentRequested,
      onSprintAssignmentRejected,
    });
    fireEvent.click(assignmentSelects(container)[0]);
    expect(onSprintAssignmentRequested).not.toHaveBeenCalled();
    expect(onSprintAssignmentRejected).not.toHaveBeenCalled();
  });

  it("assignment > disables the control when assignment is not possible or there is no sprint", () => {
    const { container, rerender } = renderBacklog({ loading: true });
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
    rerender({ loading: false, sprints: [] });
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
    rerender({ sprints, readonly: true });
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
    rerender({ sprints, error: "failed" });
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
  });

  it("assignment > does not select grab or move the card when the control is used", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onBacklogReordered = jest.fn();
    const onSprintAssignmentRequested = jest.fn();
    const { container } = renderBacklog({
      onTaskSelected,
      onTaskEditRequested,
      onTaskMoved,
      onTaskReordered,
      onBacklogReordered,
      onSprintAssignmentRequested,
    });
    const control = assignmentSelects(container)[0];
    fireEvent.pointerDown(control, { bubbles: true, cancelable: true });
    fireEvent.keyDown(control, {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    fireEvent.click(control);
    chooseOption(assignmentSelects(container)[0], 0);
    expect(onTaskSelected).not.toHaveBeenCalled();
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(onTaskMoved).not.toHaveBeenCalled();
    expect(onTaskReordered).not.toHaveBeenCalled();
    expect(onBacklogReordered).not.toHaveBeenCalled();
    expect(onSprintAssignmentRequested).toHaveBeenCalledWith({
      task: items[0],
      sprintId: "sprint-1",
      previousSprintId: null,
    });
    expect(container.querySelector('[data-kanban-task-id="null"]')).not.toBeNull();
  });

  it("assignment > does not start a card drag from a touch or pointer gesture on the assignment control", () => {
    const onTaskSelected = jest.fn();
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onBacklogReordered = jest.fn();
    const { container } = renderBacklog({
      onTaskSelected,
      onTaskMoved,
      onTaskReordered,
      onBacklogReordered,
    });
    const control = assignmentSelects(container)[0];
    fireEvent.touchStart(control, { bubbles: true, cancelable: true });
    fireEvent.pointerDown(control, { bubbles: true, cancelable: true });
    expect(onTaskSelected).not.toHaveBeenCalled();
    expect(onTaskMoved).not.toHaveBeenCalled();
    expect(onTaskReordered).not.toHaveBeenCalled();
    expect(onBacklogReordered).not.toHaveBeenCalled();
    expect(container.querySelector('[data-kanban-task-id="null"]')).not.toBeNull();
    const cardClass = scrumBacklogTheme.card.split(/\s+/)[0];
    expect(container.querySelector(`.${cardClass}`)).not.toBeNull();
  });

  it("i18n > shows the translated defaults and lets each input override them", () => {
    const { container, rerender } = renderBacklog();
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Translated backlog region");
    expect(container.querySelector("h2")?.textContent).toContain(
      "Translated backlog column"
    );
    expect(container.textContent).toContain("Translated assignment label");
    expect(assignmentSelects(container)[0].textContent).toContain(
      "Translated assignment placeholder"
    );
    rerender({
      label: "component.scrum.backlog.label",
      columnTitle: "component.scrum.backlog.column_title",
      assignmentLabel: "component.scrum.backlog.assignment_label",
      assignmentPlaceholder: "component.scrum.backlog.assignment_placeholder",
    });
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Translated backlog region");
    expect(container.querySelector("h2")?.textContent).toContain(
      "Translated backlog column"
    );
    expect(container.textContent).toContain("Translated assignment label");
    expect(assignmentSelects(container)[0].textContent).toContain(
      "Translated assignment placeholder"
    );
    rerender({
      label: "Custom backlog",
      columnTitle: "Custom column",
      emptyMessage: "Custom empty",
      loadingMessage: "Custom loading",
      errorMessage: "Custom error",
      retryLabel: "Custom retry",
      assignmentLabel: "Custom assignment",
      assignmentPlaceholder: "Custom placeholder",
    });
    expect(
      container.querySelector("section")?.getAttribute("aria-label")
    ).toBe("Custom backlog");
    expect(container.querySelector("h2")?.textContent).toContain(
      "Custom column"
    );
    expect(container.textContent).toContain("Custom assignment");
    expect(assignmentSelects(container)[0].textContent).toContain(
      "Custom placeholder"
    );
    rerender({
      label: "Custom backlog",
      columnTitle: "Custom column",
      emptyMessage: "Custom empty",
      items: [],
    });
    expect(container.textContent).toContain("Custom empty");
    rerender({
      label: "Custom backlog",
      loading: true,
      loadingMessage: "Custom loading",
    });
    expect(container.textContent).toContain("Custom loading");
    rerender({
      label: "Custom backlog",
      error: "failed",
      errorMessage: "Custom error",
      retryLabel: "Custom retry",
    });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "failed"
    );
    expect(
      container.querySelector('[role="alert"] button')?.textContent
    ).toContain("Custom retry");
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderBacklog({}, { media });
      const root = () => container.firstElementChild as HTMLElement;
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
    const base: DecafScrumBacklogProps<Task> = {
      items,
      config,
      sprints,
      instanceId: "theme-backlog",
    };
    const wrap = (theme?: DecafScrumBacklogProps<Task>["theme"]) => (
      <RgxServicesProvider
        translateService={new RgxTranslateService("en", "en")}
      >
        <DecafScrumBacklog<Task> {...base} theme={theme} />
      </RgxServicesProvider>
    );
    const result = render(wrap());
    const root = result.container.firstElementChild as HTMLElement;
    for (const slot of Object.values(scrumBacklogTheme)) {
      expect(slotRendered(root, slot)).toBe(true);
    }
    expectThemeOverrideRendered<IScrumBacklogTheme>({
      theme: mergeTheme(scrumBacklogTheme, undefined),
      rerender: (theme) => result.rerender(wrap(theme)),
      container: result.container,
    });
    result.unmount();
  });

  it("renders on the server without window", () => {
    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    let markup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      markup = renderToStaticMarkup(
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafScrumBacklog<Task>
            items={items}
            config={config}
            sprints={sprints}
            instanceId="server-backlog"
          />
        </RgxServicesProvider>
      );
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document =
        originalDocument;
    }
    expect(markup).toContain("dcf-scrum-backlog");
    expect(markup).toContain("data-scrum-backlog-task-id");
    expect(markup).toContain("Null sprint task");
  });

  it("emits the reference output names through node.emit alongside each callback", () => {
    const emit = jest.fn();
    const onBacklogReordered = jest.fn();
    const onBacklogReorderRejected = jest.fn();
    const onSprintAssignmentRequested = jest.fn();
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onSelectionCleared = jest.fn();
    const onRetryRequested = jest.fn();
    const { container, rerender } = renderBacklog({
      node: { emit } as unknown as IRgxNode,
      onBacklogReordered,
      onBacklogReorderRejected,
      onSprintAssignmentRequested,
      onTaskSelected,
      onTaskEditRequested,
      onSelectionCleared,
      onRetryRequested,
    });
    press(container, "null", "Space");
    press(container, "null", "ArrowDown");
    press(container, "null", "Enter");
    expect(emit).toHaveBeenCalledWith(
      "backlogReorderedEvent",
      expect.objectContaining({
        task: items[0],
        previousIndex: 0,
        currentIndex: 1,
      })
    );
    press(container, "null", "Space");
    press(container, "null", "Space");
    expect(emit).toHaveBeenCalledWith(
      "backlogReorderRejectedEvent",
      expect.objectContaining({ task: items[0], reason: "cancelled" })
    );
    chooseOption(assignmentSelects(container)[0], 1);
    expect(emit).toHaveBeenCalledWith(
      "sprintAssignmentRequestedEvent",
      expect.objectContaining({
        task: items[0],
        sprintId: "sprint-2",
        previousSprintId: null,
      })
    );
    fireEvent.click(card(container, "null"));
    fireEvent.doubleClick(card(container, "null"));
    press(container, "null", "Escape");
    expect(emit).toHaveBeenCalledWith("taskSelectedEvent", {
      task: items[0],
      column: "backlog",
    });
    expect(emit).toHaveBeenCalledWith("taskEditRequestedEvent", {
      task: items[0],
      column: "backlog",
    });
    expect(emit).toHaveBeenCalledWith("selectionClearedEvent");
    rerender({
      error: "Down",
      node: { emit } as unknown as IRgxNode,
      onRetryRequested,
    });
    fireEvent.click(
      container.querySelector<HTMLButtonElement>(
        '[role="alert"] button'
      ) as HTMLButtonElement
    );
    expect(emit).toHaveBeenCalledWith("retryRequestedEvent");
  });

  it("accessibility contract > resolves one visible keyboard focus indicator on the assignment control only", () => {
    const { container } = renderBacklog();
    const control = assignmentSelects(container)[0];
    const controlClass = scrumBacklogTheme.control.split(/\s+/)[0];
    const wrapper = container.querySelector<HTMLElement>(
      `.${controlClass}`
    ) as HTMLElement;
    control.focus();
    expect(control.classList.contains("focus:outline-hidden")).toBe(true);
    expect(control.classList.contains("focus:border-primary-500")).toBe(true);
    expect(control.classList.contains("dark:focus:border-primary-300")).toBe(
      true
    );
    expect(control.classList.contains("focus:ring-3")).toBe(true);
    expect(resolvedFocusOutlines(control)).toHaveLength(0);
    expect(resolvedFocusOutlines(wrapper)).toHaveLength(0);
  });

  it("accessibility contract > names every assignment control with the label and the task title", () => {
    const { container } = renderBacklog();
    const controls = assignmentSelects(container);
    expect(controls).toHaveLength(3);
    expect(
      controls.map((control) => {
        const label = container.querySelector(`label[for="${control.id}"]`);
        return label?.textContent?.trim();
      })
    ).toEqual([
      "Translated assignment label for Null sprint task",
      "Translated assignment label for Undefined sprint task",
      "Translated assignment label for Empty sprint task",
    ]);
  });

  it("accessibility contract > keeps markup characters in the task title literal in the assignment name", () => {
    const title = "Fix <b>bold</b> & <img src=x onerror=alert(1)> now";
    const { container } = renderBacklog({
      items: [{ id: "unsafe-title", title, status: "todo" }],
    });
    const control = assignmentSelects(container)[0];
    const label = container.querySelector<HTMLElement>(
      `label[for="${control.id}"]`
    );
    expect(label?.textContent?.trim()).toBe(
      `Translated assignment label for ${title}`
    );
    expect(label?.querySelector("b, img")).toBeNull();
    expect(container.querySelectorAll("b, img")).toHaveLength(0);
  });

  it("accessibility contract > operates the assignment control by keyboard without triggering the card shortcuts", () => {
    const onTaskSelected = jest.fn();
    const { container } = renderBacklog({ onTaskSelected });
    const control = assignmentSelects(container)[0];
    control.focus();
    fireEvent.keyDown(control, {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    expect(document.activeElement).toBe(control);
    expect(onTaskSelected).not.toHaveBeenCalled();
    expect(control.getAttribute("aria-disabled")).toBeNull();
  });

  it("accessibility contract > keeps keyboard shortcuts on the assignment control away from the card", () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const onTaskMoved = jest.fn();
    const onTaskReordered = jest.fn();
    const onSprintAssignmentRequested = jest.fn();
    const { container } = renderBacklog({
      onTaskSelected,
      onTaskEditRequested,
      onTaskMoved,
      onTaskReordered,
      onSprintAssignmentRequested,
    });
    const control = assignmentSelects(container)[0];
    for (const key of [
      "Enter",
      " ",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "e",
      "F2",
    ]) {
      fireEvent.keyDown(control, { key, bubbles: true, cancelable: true });
    }
    expect(onTaskSelected).not.toHaveBeenCalled();
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(onTaskMoved).not.toHaveBeenCalled();
    expect(onTaskReordered).not.toHaveBeenCalled();
    expect(onSprintAssignmentRequested).not.toHaveBeenCalled();
    expect(container.querySelector('[data-kanban-task-id="null"]')).not.toBeNull();
  });

  it("keeps the reference readonly input and defaults in the backlog contract", () => {
    const source = fs.readFileSync(
      path.join(
        ROOT,
        "src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx"
      ),
      "utf8"
    );
    expect(source).toContain("readonly?: boolean;");
    expect(source).not.toContain("readOnly?: boolean;");
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const { container } = renderBacklog({
      readonly: true,
      onTaskSelected,
      onTaskEditRequested,
    });
    fireEvent.click(card(container, "null"));
    fireEvent.doubleClick(card(container, "null"));
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
    expect(onTaskEditRequested).not.toHaveBeenCalled();
    expect(container.querySelector(".dcf-kanban-card__handle")).toBeNull();
    expect(
      assignmentSelects(container).every(
        (select) => select.getAttribute("aria-disabled") === "true"
      )
    ).toBe(true);
  });
});
