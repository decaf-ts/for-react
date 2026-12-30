/**
 * @module tests/integration/gantt-demo.spec
 * @description End-to-end coverage of `demo/pages/GanttPage.tsx` over the real dhtmlx-gantt
 * renderer under jsdom: task bars, dependencies and the milestone, the group hierarchy and
 * progress column, scale switching, locale-driven grid/calendar labels, read-only rejection,
 * loading/error/retry states, reset and the selection/edit/detail/keyboard flows.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GanttPage } from "../../demo/pages/GanttPage";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import en from "../../src/lib/i18n/data/en.json";
import pt from "../../src/lib/i18n/data/pt.json";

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
    ...originalCache,
    en: JSON.parse(JSON.stringify(en)),
    pt: JSON.parse(JSON.stringify(pt)),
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

async function readyDemo(container: HTMLElement): Promise<void> {
  await waitFor(() => expect(taskBar(container, "theme")).toBeTruthy(), {
    timeout: 5000,
  });
}

function lastEvent(): string {
  return screen.getByTestId("gantt-last-event").textContent ?? "";
}

function gridHeadLabels(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll(".gantt_grid_head_cell")
  ).map((cell) => cell.textContent ?? "");
}

function rowRanges(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll(".dcf-gantt-table-range")
  ).map((cell) => cell.textContent ?? "");
}

function scaleText(container: HTMLElement): string {
  return Array.from(container.querySelectorAll(".gantt_scale_cell"))
    .map((cell) => cell.textContent ?? "")
    .join(" ");
}

function viewButton(container: HTMLElement, scale: string): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    `[data-gantt-view="${scale}"] button`
  );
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

describe("Gantt demo page — timeline rendering", () => {
  it("renders every task bar dependency links and the milestone", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    expect(lastEvent()).toBe("No Gantt event yet.");
    expect(container.querySelectorAll(".gantt_task_line")).toHaveLength(5);
    for (const id of ["discovery", "adapter", "mapping", "theme", "review"]) {
      expect(taskLine(container, id)).not.toBeNull();
    }

    const links = container.querySelectorAll(".gantt_task_link[data-link-id]");
    expect(links).toHaveLength(3);
    expect(
      container.querySelector('[data-link-id="discovery->adapter#0"]')
    ).not.toBeNull();

    const milestone = taskLine(container, "review");
    expect(milestone?.classList.contains("dcf-gantt-bar-milestone")).toBe(
      true
    );
    expect(milestone?.classList.contains("gantt_milestone")).toBe(true);
  });

  it("renders the group hierarchy and progress column", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    expect(
      container.querySelectorAll(".gantt_grid_data .gantt_row")
    ).toHaveLength(5);
    expect(scaleText(container).length).toBeGreaterThan(0);
    expect(
      Array.from(
        container.querySelectorAll(".dcf-gantt-table-progress")
      ).some((cell) => cell.textContent === "65%")
    ).toBe(true);
  });
});

describe("Gantt demo page — toolbar and locale", () => {
  it("switches the timeline scale and reports viewTypeChange", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    expect(viewButton(container, "week")?.getAttribute("aria-pressed")).toBe(
      "true"
    );

    fireEvent.click(viewButton(container, "day") as HTMLElement);
    await waitFor(() => expect(lastEvent()).toBe("viewTypeChange: day"));
    expect(viewButton(container, "day")?.getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(viewButton(container, "week")?.getAttribute("aria-pressed")).toBe(
      "false"
    );

    fireEvent.click(viewButton(container, "month") as HTMLElement);
    await waitFor(() => expect(lastEvent()).toBe("viewTypeChange: month"));
  });

  it("localizes the grid and calendar labels from the locale selector", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    expect(gridHeadLabels(container).length).toBeGreaterThan(0);
    expect(rowRanges(container).some((range) => range.includes("Oct"))).toBe(
      true
    );
    expect(scaleText(container)).toContain("Sep");

    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "de" },
    });
    await waitFor(() =>
      expect(rowRanges(container).some((range) => range.includes("Okt"))).toBe(
        true
      )
    );

    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "ja" },
    });
    await waitFor(() =>
      expect(rowRanges(container).some((range) => range.includes("10月"))).toBe(
        true
      )
    );
    await waitFor(() => expect(scaleText(container)).toContain("9月"));

    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "ru" },
    });
    await waitFor(() =>
      expect(rowRanges(container).some((range) => range.includes("окт"))).toBe(
        true
      )
    );
    await waitFor(() => expect(scaleText(container)).toContain("Сентябрь"));

    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "zh" },
    });
    await waitFor(() =>
      expect(rowRanges(container).some((range) => range.includes("10月"))).toBe(
        true
      )
    );
    await waitFor(() => expect(scaleText(container)).toContain("九月"));

    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "zh-Hant" },
    });
    await waitFor(() =>
      expect(
        rowRanges(container).some((range) => range.includes("10月"))
      ).toBe(true)
    );
  });
});

describe("Gantt demo page — host states", () => {
  it("toggles read-only and rejects an edit with the readonly reason", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    fireEvent.click(screen.getByTestId("gantt-readonly"));
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-readonly")).not.toBeNull()
    );
    await readyDemo(container);

    pressBar(container, "theme", "ArrowRight", { altKey: true });
    await waitFor(() =>
      expect(lastEvent()).toBe("taskDateChangeRejected: theme readonly")
    );
  });

  it("shows loading and error states and clears the error through retry", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    fireEvent.click(screen.getByTestId("gantt-loading"));
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-state-loading")).not.toBeNull()
    );
    expect(container.querySelector(".dcf-gantt-toolbar")).toBeNull();
    expect(container.querySelector(".gantt_grid")).toBeNull();

    fireEvent.click(screen.getByTestId("gantt-loading"));
    await readyDemo(container);

    fireEvent.click(screen.getByTestId("gantt-error"));
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-state-error")).not.toBeNull()
    );
    const alert = container.querySelector(".dcf-gantt-state-error");
    expect(alert?.getAttribute("role")).toBe("alert");
    expect(alert?.textContent).toContain("The timeline could not be loaded");

    fireEvent.click(container.querySelector(".dcf-gantt-retry") as HTMLElement);
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-state-error")).toBeNull()
    );
    expect(lastEvent()).toBe("retryRequested");
    await readyDemo(container);
  });

  it("resets scale locale read-only and the last event", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    fireEvent.click(viewButton(container, "day") as HTMLElement);
    fireEvent.change(screen.getByTestId("gantt-locale"), {
      target: { value: "de" },
    });
    fireEvent.click(screen.getByTestId("gantt-readonly"));
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-readonly")).not.toBeNull()
    );

    fireEvent.click(screen.getByTestId("gantt-reset"));

    await waitFor(() => expect(lastEvent()).toBe("Gantt demo reset."));
    expect(viewButton(container, "week")?.getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(container.querySelector(".dcf-gantt-readonly")).toBeNull();
    expect((screen.getByTestId("gantt-locale") as HTMLSelectElement).value).toBe(
      "en"
    );
    await waitFor(() =>
      expect(rowRanges(container).some((range) => range.includes("Oct"))).toBe(
        true
      )
    );
    await readyDemo(container);
  });
});

describe("Gantt demo page — events and task detail", () => {
  it("reports selection edit requests the detail panel and keyboard date progress changes", async () => {
    const { container } = render(<GanttPage />);
    await readyDemo(container);

    pressBar(container, "theme", "Enter");
    await waitFor(() => expect(lastEvent()).toBe("taskSelected: theme"));

    pressBar(container, "theme", "e");
    await waitFor(() => expect(lastEvent()).toBe("taskEditRequested: theme"));
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull()
    );
    const detail = container.querySelector(".dcf-gantt-detail") as HTMLElement;
    expect(detail).not.toBeNull();
    expect(detail.textContent).toContain(
      "Theme adapter and stylesheet isolation"
    );
    expect(detail.textContent).toContain("Identifier");
    expect(detail.textContent).toContain("theme");

    fireEvent.click(
      container.querySelector(".dcf-gantt-detail-close") as HTMLElement
    );
    await waitFor(() =>
      expect(container.querySelector(".dcf-gantt-detail-fields")).toBeNull()
    );
    pressBar(container, "theme", "ArrowRight", { altKey: true });
    await waitFor(() =>
      expect(lastEvent()).toBe(
        "taskDateChanged: theme 2026-10-22 -> 2026-10-28 (move)"
      )
    );
    await readyDemo(container);

    pressBar(container, "theme", "]");
    await waitFor(() =>
      expect(lastEvent()).toBe("taskProgressChanged: theme 30%")
    );
  });
});
