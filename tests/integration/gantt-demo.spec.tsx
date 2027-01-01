/**
 * @module tests/integration/gantt-demo.spec
 * @description End-to-end coverage of the gantt demo route model
 * (`demo/models/GanttPageModel.ts`) rendered through the library renderer over the real
 * dhtmlx-gantt renderer under jsdom: task bars, dependencies and the milestone, the progress
 * column, the view-scale select, selection/date/progress commits through the handler and the
 * last-event badge. Mirrors the for-angular gantt model route.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerGanttComponents } from "../../src/gantt";
import { GanttPageModel } from "../../demo/models/GanttPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalOffsetHeight = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "offsetHeight"
);
const originalClientHeight = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "clientHeight"
);
const originalBoundingRect = HTMLElement.prototype.getBoundingClientRect;
const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerGanttComponents();
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get: () => 600,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => 600,
  });
  HTMLElement.prototype.getBoundingClientRect = function () {
    return {
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 1400,
      bottom: 600,
      width: 1400,
      height: 600,
      toJSON: () => ({}),
    } as DOMRect;
  };
});

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: {
      ...(JSON.parse(JSON.stringify(en)) as Record<string, unknown>),
      ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
      component: {
        ...((JSON.parse(JSON.stringify(en)) as { component?: Record<string, unknown> }).component ?? {}),
        ...((JSON.parse(JSON.stringify(enDemo)) as { component?: Record<string, unknown> }).component ?? {}),
      },
    },
  };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
  if (originalOffsetHeight) {
    Object.defineProperty(
      HTMLElement.prototype,
      "offsetHeight",
      originalOffsetHeight
    );
  }
  if (originalClientHeight) {
    Object.defineProperty(
      HTMLElement.prototype,
      "clientHeight",
      originalClientHeight
    );
  }
  HTMLElement.prototype.getBoundingClientRect = originalBoundingRect;
});

function taskBar(container: HTMLElement, taskId: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `.gantt_task_content[data-gantt-task-id="${taskId}"]`
  );
  if (!element) throw new Error(`Rendered bar "${taskId}" was not found`);
  return element;
}

function taskLine(container: HTMLElement, taskId: string): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    `.gantt_task_line[data-task-id="${taskId}"]`
  );
}

function badge(): string {
  return (
    document.querySelector(".dcf-flex-right")?.textContent?.trim() ?? ""
  );
}

async function renderPage(container: HTMLElement): Promise<void> {
  await waitFor(() => expect(taskBar(container, "theme")).toBeTruthy(), {
    timeout: 5000,
  });
}

function pressBar(
  container: HTMLElement,
  taskId: string,
  key: string,
  init: KeyboardEventInit = {}
): void {
  fireEvent.keyDown(taskBar(container, taskId), {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
}

describe("Gantt demo route model — timeline rendering", () => {
  it("renders the controls, every task bar, links and the milestone", async () => {
    const { container } = render(
      <DecafRenderer model={new GanttPageModel()} />
    );
    const mount = document.body;
    await waitFor(() => expect(taskBar(mount, "theme")).toBeTruthy(), {
      timeout: 5000,
    });

    expect(screen.getByText("View scale")).toBeDefined();
    expect(badge()).toBe("Ready");
    expect(container.querySelectorAll(".gantt_task_line")).toHaveLength(5);
    for (const id of ["discovery", "adapter", "mapping", "theme", "review"]) {
      expect(taskLine(container, id)).not.toBeNull();
    }

    const links = container.querySelectorAll(".gantt_task_link[data-link-id]");
    expect(links).toHaveLength(5);
    for (const linkId of [
      "discovery->adapter#0",
      "adapter->mapping#0",
      "adapter->theme#0",
      "mapping->review#0",
      "theme->review#1",
    ]) {
      expect([linkId, container.querySelector(`[data-link-id="${linkId}"]`) !== null]).toEqual([
        linkId,
        true,
      ]);
    }

    const milestone = taskLine(container, "review");
    expect(milestone?.classList.contains("dcf-gantt-bar-milestone")).toBe(
      true
    );
    expect(
      Array.from(
        container.querySelectorAll(".dcf-gantt-table-progress")
      ).some((cell) => cell.textContent === "65%")
    ).toBe(true);
  });
});

describe("Gantt demo route model — handler events", () => {
  it("selects a task and updates the last-event badge", async () => {
    const { container } = render(
      <DecafRenderer model={new GanttPageModel()} />
    );
    await renderPage(container);

    pressBar(container, "theme", "Enter");
    await waitFor(() => expect(badge()).toBe("Selected theme"));
    expect(
      taskLine(container, "theme")?.classList.contains("dcf-gantt-bar-selected")
    ).toBe(true);
  });

  it("commits keyboard date and progress changes into the badge", async () => {
    const { container } = render(
      <DecafRenderer model={new GanttPageModel()} />
    );
    await renderPage(container);

    pressBar(container, "theme", "ArrowRight", { altKey: true });
    await waitFor(() => expect(badge()).toBe("Moved theme"));

    pressBar(container, "theme", "]");
    await waitFor(() => expect(badge()).toBe("Progress theme → 30%"));
  });

  it("applies the selected view scale from the select control", async () => {
    const { container } = render(
      <DecafRenderer model={new GanttPageModel()} />
    );
    await renderPage(container);

    const combobox = container.querySelector('[role="combobox"]');
    expect(combobox).not.toBeNull();
    fireEvent.click(combobox as HTMLElement);
    const option = await waitFor(() => {
      const found = Array.from(
        document.querySelectorAll('[role="option"]')
      ).find((element) => element.textContent?.trim() === "day");
      if (!found) throw new Error("day option not found");
      return found;
    });
    fireEvent.click(option);

    await waitFor(() => expect(badge()).toBe("View: day"));
    expect(
      document
        .querySelector('[data-gantt-view="day"] button')
        ?.getAttribute("aria-pressed")
    ).toBe("true");
  });
});
