/**
 * @module tests/unit/components/gantt.spec
 * @description Component contract for the R28 Gantt: folder, theme, stories and docs; props and
 * controlled writes; states; date/progress validation; keyboard and drag; detail offcanvas and
 * built-in decorated fields; model issues; side rows and groups; accessible bars; translations,
 * locale and dark palette; theme slots, typography, autoHeight, help and accessibility; explicit
 * registration.
 */
import React, { createRef, StrictMode, useRef, useState } from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import * as ganttEntry from "../../../src/gantt";
import {
  DecafGantt,
  type DecafGanttHandle,
  type DecafGanttProps,
  type GanttConfig,
  ganttTheme,
} from "../../../src/gantt";
import { ganttRangeLabel } from "../../../src/gantt/components/gantt/gantt.utils";
import { resolveGanttLocale } from "../../../src/gantt/components/gantt/gantt-locale";

const capturedVendor: Array<Record<string, any>> = [];

jest.mock("dhtmlx-gantt", () => {
  const actual = jest.requireActual("dhtmlx-gantt");
  const factory = (actual as any).Gantt ?? (actual as any).default?.Gantt ?? (actual as any).default;
  return {
    __esModule: true,
    ...(actual as object),
    Gantt: {
      getGanttInstance: (settings?: unknown) => {
        const instance = factory.getGanttInstance(settings);
        capturedVendor.push(instance as Record<string, any>);
        return instance;
      },
    },
  };
});

jest.mock("flatpickr/dist/l10n/pt", () => ({
  __esModule: true,
  Portuguese: { name: "pt" },
  default: { name: "pt" },
}));

jest.mock("flatpickr", () => ({
  __esModule: true,
  default: jest.fn((input: HTMLInputElement, config: Record<string, any>) => {
    input.type = "hidden";
    const initial = String(config.defaultDate ?? "");
    input.value = initial;
    const altInput = document.createElement("input");
    altInput.type = "text";
    altInput.value = initial;
    input.parentNode?.appendChild(altInput);
    const calendar = document.createElement("div");
    calendar.className = "flatpickr-calendar";
    const parseInitial = /^(\d{4})-(\d{2})-(\d{2})$/.exec(initial);
    const year = parseInitial ? Number(parseInitial[1]) : 2024;
    const month = parseInitial ? Number(parseInitial[2]) - 1 : 2;
    const formatter = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });
    const instance: Record<string, any> = {
      input,
      altInput,
      config,
      selectedDates: [] as Date[],
      set: jest.fn((key: string, value: unknown) => {
        instance.config[key] = value;
      }),
      parseDate: jest.fn((value: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          const [y, m, d] = value.split("-").map(Number);
          return new Date(y, m - 1, d);
        }
        return undefined;
      }),
      clear: jest.fn(() => {
        input.value = "";
        altInput.value = "";
      }),
      destroy: jest.fn(() => {
        altInput.remove();
        calendar.remove();
        input.type = "text";
      }),
    };
    for (let day = 1; day <= 31; day += 1) {
      const date = new Date(year, month, day);
      if (date.getMonth() !== month) break;
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const cell = document.createElement("span");
      cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", formatter.format(date));
      cell.textContent = String(day);
      const select = (): void => {
        input.value = iso;
        altInput.value = iso;
        instance.selectedDates = [date];
        config.onChange?.([date], iso, instance);
      };
      cell.addEventListener("click", select);
      cell.addEventListener("keydown", (event: KeyboardEvent) => {
        if (event.key === "Enter") select();
      });
      calendar.appendChild(cell);
    }
    input.parentNode?.appendChild(calendar);
    config.onReady?.([], initial, instance);
    return instance;
  }),
}));

interface Task {
  id: string;
  title: string;
  start: string;
  end: string;
  progress?: number;
  dependency?: string;
  milestone?: boolean;
  editable?: boolean;
  group?: string;
}

const TASKS: Task[] = [
  { id: "a", title: "Alpha", start: "2024-03-01", end: "2024-03-03", progress: 0.4 },
  { id: "b", title: "Beta", start: "2024-03-05", end: "2024-03-07", progress: 0.8, dependency: "a" },
  { id: "m", title: "Milestone", start: "2024-03-09", end: "2024-03-09", progress: 0, milestone: true },
  { id: "locked", title: "Locked", start: "2024-03-11", end: "2024-03-12", progress: 0.2, editable: false },
];

const CONFIG: GanttConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  start: (task) => task.start,
  end: (task) => task.end,
  progress: (task) => task.progress,
  dependencies: (task) => (task.dependency ? [task.dependency] : []),
  milestone: (task) => Boolean(task.milestone),
  editable: (task) => task.editable ?? true,
  tooltip: (task) => `${task.title} details`,
};

const GROUPED_TASKS: Task[] = TASKS.map((task) =>
  task.id === "locked" ? task : { ...task, group: task.id === "m" ? "release" : "design" }
);
const GROUPED_CONFIG: GanttConfig<Task> = { ...CONFIG, group: (task) => task.group };

const baseCacheEn = { ...(I18nLoader.cache.en ?? {}) };
const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
const originalBoundingRect = HTMLElement.prototype.getBoundingClientRect;

beforeAll(() => {
  registerDefaultComponents();
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 600 });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 600 });
  HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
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

afterAll(() => {
  if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, "offsetHeight", originalOffsetHeight);
  if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", originalClientHeight);
  HTMLElement.prototype.getBoundingClientRect = originalBoundingRect;
});

beforeEach(() => {
  capturedVendor.length = 0;
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: { ...baseCacheEn, ...(en as Record<string, unknown>) },
    pt: { ...(pt as Record<string, unknown>) },
  };
});

function mergeTranslations(lang: string, translations: Record<string, string>): void {
  I18nLoader.cache[lang] = {
    ...(I18nLoader.cache[lang] ?? {}),
    ...translations,
  };
}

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
  lang?: string;
  translations?: Record<string, string>;
  media?: RgxMediaService;
  translate?: RgxTranslateService;
}

function renderGantt(inputs: Partial<DecafGanttProps<Task>> = {}, options: RenderOptions = {}) {
  const lang = options.lang ?? "en";
  if (options.translations) mergeTranslations(lang, options.translations);
  const translate = options.translate ?? new RgxTranslateService(lang, "en");
  let current: DecafGanttProps<Task> = {
    items: TASKS,
    config: CONFIG,
    start: "2024-03-01",
    end: "2024-04-01",
    ...inputs,
  };
  const wrap = (next: DecafGanttProps<Task>) => (
    <RgxServicesProvider translateService={translate} mediaService={options.media}>
      <DecafGantt<Task> {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: Partial<DecafGanttProps<Task>>) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate, current: () => current };
}

function renderWithRef(inputs: Partial<DecafGanttProps<Task>> = {}, options: RenderOptions = {}) {
  const ref = createRef<DecafGanttHandle>();
  const view = renderGantt({ ...inputs, ref } as Partial<DecafGanttProps<Task>>, options);
  return { ...view, ref };
}

async function waitForBars(container: HTMLElement, minimum = 1): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      expect(container.querySelectorAll(".gantt_task_content[data-gantt-task-id]").length).toBeGreaterThanOrEqual(minimum);
    },
    { timeout: 5000 }
  );
  return Array.from(container.querySelectorAll<HTMLElement>(".gantt_task_content[data-gantt-task-id]"));
}

function barOf(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(
    `.gantt_task_content[data-gantt-task-id="${id}"]`
  );
  if (!element) throw new Error(`bar ${id} not found`);
  return element;
}

async function waitForInstance(): Promise<Record<string, any>> {
  await waitFor(() => expect(capturedVendor.length).toBeGreaterThan(0), { timeout: 5000 });
  return capturedVendor[capturedVendor.length - 1];
}

function labelOf(fields: HTMLElement, text: string): HTMLLabelElement {
  const label = Array.from(fields.querySelectorAll<HTMLLabelElement>("label")).find((entry) =>
    entry.textContent?.trim().includes(text)
  );
  if (!label) throw new Error(`label ${text} not found`);
  return label;
}

function scopeOf(fields: HTMLElement, text: string): HTMLElement {
  const label = labelOf(fields, text);
  return (label.nextElementSibling as HTMLElement | null) ?? (label.parentElement as HTMLElement);
}

function hiddenInput(fields: HTMLElement, text: string): HTMLInputElement {
  const input = scopeOf(fields, text).querySelector<HTMLInputElement>('input[type="hidden"]');
  if (!input) throw new Error(`hidden input for ${text} not found`);
  return input;
}

function visibleInput(fields: HTMLElement, text: string): HTMLInputElement {
  const input = scopeOf(fields, text).querySelector<HTMLInputElement>('input:not([type="hidden"])');
  if (!input) throw new Error(`visible input for ${text} not found`);
  return input;
}

function expectSlotRendered(classes: string, root: HTMLElement): void {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const matches = Array.from(root.querySelectorAll<HTMLElement>("*")).some((element) =>
    tokens.every((token) => element.classList.contains(token))
  );
  expect(matches).toBe(true);
}

const CSS_PATH = path.resolve(__dirname, "../../../src/gantt/gantt.vendor.css");

async function openDetail(ref: React.RefObject<DecafGanttHandle | null>, container: HTMLElement): Promise<HTMLElement> {
  act(() => {
    ref.current?.requestTaskEdit("a");
  });
  await waitFor(
    () => {
      expect(container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull();
    },
    { timeout: 5000 }
  );
  return container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
}

function useMemoTranslate(): RgxTranslateService {
  const ref = useRef<RgxTranslateService | null>(null);
  if (!ref.current) ref.current = new RgxTranslateService("en", "en");
  return ref.current;
}

// Expose the ref of StatefulDetailHost for tests through a module-level holder.
let statefulRef: React.RefObject<DecafGanttHandle | null> | null = null;
let statefulItemsSetter: ((items: Task[]) => void) | null = null;

function ControlledSelectionHost(props: Partial<DecafGanttProps<Task>> = {}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const translate = useMemoTranslate();
  return (
    <RgxServicesProvider translateService={translate}>
      <DecafGantt<Task>
        items={TASKS}
        config={CONFIG}
        start="2024-03-01"
        end="2024-04-01"
        {...props}
        selectedId={selectedId}
        onSelectedIdChange={(id) => {
          props.onSelectedIdChange?.(id);
          setSelectedId(id);
        }}
      />
    </RgxServicesProvider>
  );
}

function StatefulDetailHostWithRef(props: Partial<DecafGanttProps<Task>> = {}) {
  const [items, setItems] = useState<Task[]>(TASKS);
  const ref = useRef<DecafGanttHandle>(null);
  statefulRef = ref;
  statefulItemsSetter = setItems;
  const translate = useMemoTranslate();
  return (
    <RgxServicesProvider translateService={translate}>
      <DecafGantt<Task>
        ref={ref}
        items={items}
        config={CONFIG}
        start="2024-03-01"
        end="2024-04-01"
        {...props}
        onTaskDateChanged={(event) => {
          props.onTaskDateChanged?.(event);
          setItems((current) =>
            current.map((task) =>
              task.id === event.taskId
                ? {
                    ...task,
                    start: event.current.startDate ?? task.start,
                    end: event.current.endDate ?? task.end,
                  }
                : task
            )
          );
        }}
      />
    </RgxServicesProvider>
  );
}

describe("DecafGantt", () => {
  it("ships the component folder theme stories README and registration helper", () => {
    const folder = path.resolve(__dirname, "../../../src/gantt/components/gantt");
    for (const file of ["DecafGantt.tsx", "theme.ts", "README.md", "DecafGantt.stories.tsx"]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    expect(fs.existsSync(path.resolve(__dirname, "../../../src/gantt/register-gantt.ts"))).toBe(true);
    const stories = fs.readFileSync(path.join(folder, "DecafGantt.stories.tsx"), "utf8");
    for (const name of [
      "Default", "Empty", "ReadOnly", "Disabled", "Loading", "ErrorState", "Milestones",
      "Dependencies", "DayScale", "HourScale", "GroupedRows", "ReadOnlyAutoHeight",
      "AutoHeightMaximum", "ThemeAndHiddenHelp", "TodayMarkerOff", "CustomTemplates",
      "TaskDetail", "TaskDetailMilestone", "TaskDetailReadOnly", "TaskDetailRejected",
      "Locales", "CallerClasses", "DarkMode", "DarkModeTodayMarkerOff", "Verification",
      "VerificationReadOnly", "VerificationDisabled", "VerificationLoading", "VerificationError",
    ]) {
      expect(stories).toContain(`export const ${name}`);
    }
    expect(stories).toContain("registerDefaultComponents()");
    expect(Object.keys(ganttTheme)).toHaveLength(35);
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = fs.readFileSync(path.resolve(__dirname, "../../../src/gantt/README.md"), "utf8");
    const componentReadme = fs.readFileSync(
      path.resolve(__dirname, "../../../src/gantt/components/gantt/README.md"),
      "utf8"
    );
    for (const text of [entryReadme, componentReadme]) {
      expect(text).toContain("DecafGantt");
      expect(text).toContain("registerGanttComponents");
      expect(text).toContain("selectedId");
      expect(text).toContain("viewType");
      expect(text).toContain("renderBar");
      expect(text).toContain("renderTaskDetail");
      expect(text).toContain("renderEmpty");
      expect(text).toContain("autoHeight");
      expect(text).toContain("gantt.vendor.css");
      expect(text).toContain("Group");
      expect(text).toContain("detail");
      expect(text).toContain("locale");
      expect(text).toContain("Gotchas");
    }
    expect(componentReadme).toContain("ngx-decaf-gantt");
    expect(componentReadme).toContain("35 slots");
    expect(componentReadme).toContain("keyboard");
  });

  it("accepts the reference props defaults and node event bridge", () => {
    const node = { emit: jest.fn() } as unknown as NonNullable<DecafGanttProps<Task>["node"]>;
    const ref = createRef<DecafGanttHandle>();
    const { container } = renderGantt({ ref, node } as Partial<DecafGanttProps<Task>>);
    const region = container.querySelector('[role="region"]') as HTMLElement;
    expect(region).not.toBeNull();
    expect(region.getAttribute("aria-label")).toBe("Project timeline");
    expect(region.getAttribute("data-gantt-instance")).toMatch(/^dcf-gantt-/);
    expect(region.getAttribute("tabindex")).toBe("-1");
    expect(container.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Timeline scale");
    expect(container.querySelectorAll("[data-gantt-view]")).toHaveLength(6);
    expect(container.querySelector('[data-gantt-view="week"] button')?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector(".dcf-gantt-toolbar > button")?.hasAttribute("disabled")).toBe(true);
    expect(region.hasAttribute("node")).toBe(false);
    act(() => {
      expect(ref.current!.applyDateChange("a", "2024-03-02", "2024-03-04")).toBe(true);
    });
    expect(node.emit).toHaveBeenCalledWith(
      "taskDateChangedEvent",
      expect.objectContaining({ taskId: "a", reason: "control", mode: "move" })
    );
  });

  it("joins the theme root classes with the caller className and prefixes ids", () => {
    const { container, rerender } = renderGantt({ className: "custom-shell", uid: "timeline-uid" });
    const region = container.querySelector('[role="region"]') as HTMLElement;
    expect(region.classList.contains("custom-shell")).toBe(true);
    expect(region.className).toContain(ganttTheme.root);
    expect(container.querySelector("#timeline-uid-help")).not.toBeNull();
    expect(region.getAttribute("data-gantt-instance")).toBe("timeline-uid");
    rerender({ instanceId: "timeline-instance" });
    expect(container.querySelector("#timeline-instance-help")).not.toBeNull();
    expect(container.querySelector('[role="region"]')?.getAttribute("data-gantt-instance")).toBe("timeline-instance");
  });

  it("binds readOnly through the readonly alias and controlled viewType", () => {
    const { container, rerender } = renderGantt({ readonly: true, viewType: "day" });
    expect(container.querySelector('[role="region"]')?.classList.contains("dcf-gantt-readonly")).toBe(true);
    expect(container.querySelector('[data-gantt-view="day"] button')?.getAttribute("aria-pressed")).toBe("true");
    rerender({ readonly: false, viewType: "hour" });
    const region = container.querySelector('[role="region"]') as HTMLElement;
    expect(region.classList.contains("dcf-gantt-readonly")).toBe(false);
    expect(region.classList.contains("dcf-gantt-view-hour")).toBe(true);
    expect(container.querySelector('[data-gantt-view="hour"] button')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("renders under StrictMode and never uses forwardRef or Math.random", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../../../src/gantt/components/gantt/DecafGantt.tsx"),
      "utf8"
    );
    expect(source).not.toContain("forwardRef");
    expect(source).not.toContain("Math.random");
    const { container } = render(
      <StrictMode>
        <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
          <DecafGantt<Task> items={[]} config={CONFIG} />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(container.querySelector('[role="region"]')).not.toBeNull();
    expect(container.querySelector(".dcf-gantt-state-empty")).not.toBeNull();
  });

  it("shows the toolbar with six scale buttons and hides it when showToolbar is false loading or error", () => {
    const { container, rerender } = renderGantt();
    expect(container.querySelectorAll("[data-gantt-view]")).toHaveLength(6);
    rerender({ showToolbar: false });
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
    rerender({ showToolbar: true, loading: true });
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
    rerender({ loading: false, error: "Failure" });
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
  });

  it("shows the loading status instead of the timeline", () => {
    const { container, rerender } = renderGantt();
    rerender({ loading: true });
    expect(container.querySelector('[role="status"]')?.textContent).toContain("Loading timeline");
    expect(container.querySelector(".gantt_task_line")).toBeNull();
    expect(container.querySelector(".dcf-gantt-canvas")).toBeNull();
  });

  it("shows the error alert and emits retryRequested from the retry button", () => {
    const onRetryRequested = jest.fn();
    const { container, rerender } = renderGantt({ onRetryRequested });
    rerender({ error: "Failed to load" });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Failed to load");
    fireEvent.click(container.querySelector(".dcf-gantt-retry") as HTMLElement);
    expect(onRetryRequested).toHaveBeenCalledTimes(1);
  });

  it("shows the projected empty template else the empty state when no task maps", () => {
    const { container, rerender } = renderGantt({ items: [] });
    expect(container.textContent).toContain("No tasks to display");
    rerender({ emptyLabel: "Nothing planned" });
    expect(container.textContent).toContain("Nothing planned");
    rerender({ renderEmpty: () => <p>Projected empty timeline</p> });
    expect(container.textContent).toContain("Projected empty timeline");
    expect(container.textContent).not.toContain("Nothing planned");
  });

  it("composes DecafButton DecafSpinner and DecafEmptyState", async () => {
    const { container, rerender } = renderGantt();
    expect(
      Array.from(container.querySelectorAll<HTMLButtonElement>('[role="toolbar"] [data-gantt-view] button')).every(
        (button) => button.tagName === "BUTTON"
      )
    ).toBe(true);
    rerender({ loading: true });
    expect(container.querySelector('[role="status"] svg')).not.toBeNull();
    rerender({ loading: false, items: [] });
    expect(container.querySelector(".dcf-gantt-state-empty .rounded-lg")).not.toBeNull();
    rerender({ items: TASKS, error: "Failure" });
    expect(container.querySelector('[role="alert"] button')).not.toBeNull();
    rerender({ error: null });
    const ref = createRef<DecafGanttHandle>();
    const view = renderWithRef();
    await waitForBars(view.container);
    expect(view.container.querySelector(".dcf-gantt-toolbar > button")).not.toBeNull();
    expect(ref.current).toBeNull();
  });

  it("renders renderTaskDetail after the built-in fields and renderEmpty without an HTML string sink", async () => {
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({
      ref,
      renderTaskDetail: (context) => <p data-projected-detail>{context.task.title} detail</p>,
      renderEmpty: () => "<b data-injected>not html</b>",
    } as Partial<DecafGanttProps<Task>>);
    const fields = await openDetail(ref, view.container);
    expect(fields.querySelector("[data-projected-detail]")?.textContent).toContain("Alpha detail");
    const labels = fields.querySelectorAll("label");
    const projected = fields.querySelector("[data-projected-detail]") as HTMLElement;
    expect(labels.length).toBeGreaterThan(0);
    expect(labels[labels.length - 1].compareDocumentPosition(projected) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    view.rerender({ items: [] });
    expect(view.container.textContent).toContain("<b data-injected>not html</b>");
    expect(view.container.querySelector("[data-injected]")).toBeNull();
  });

  it("applyDateChange emits taskDateChanged with reason control and the requested mode", () => {
    const onTaskDateChanged = jest.fn();
    const { ref } = renderWithRef({ onTaskDateChanged });
    let applied = false;
    act(() => {
      applied = ref.current!.applyDateChange("a", "2024-03-02", "2024-03-04", "resize");
    });
    expect(applied).toBe(true);
    expect(onTaskDateChanged).toHaveBeenCalledWith(
      expect.objectContaining({
        taskId: "a",
        reason: "control",
        mode: "resize",
        previous: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-03" }),
        current: expect.objectContaining({ startDate: "2024-03-02", endDate: "2024-03-04" }),
      })
    );
  });

  it("Alt+Arrow and Alt+Shift+Arrow move and resize a task one day with reason keyboard", async () => {
    const onTaskDateChanged = jest.fn();
    const { container } = renderGantt({ onTaskDateChanged });
    await waitForBars(container);
    const bar = barOf(container, "a");
    fireEvent.keyDown(bar, { key: "ArrowRight", altKey: true, bubbles: true });
    expect(onTaskDateChanged).toHaveBeenCalledWith(
      expect.objectContaining({
        taskId: "a",
        reason: "keyboard",
        mode: "move",
        current: expect.objectContaining({ startDate: "2024-03-02", endDate: "2024-03-04" }),
      })
    );
    fireEvent.keyDown(bar, { key: "ArrowRight", altKey: true, shiftKey: true, bubbles: true });
    expect(onTaskDateChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({
        taskId: "a",
        reason: "keyboard",
        mode: "resize",
        current: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-04" }),
      })
    );
  });

  it("a drag end emits reason drag and derives move or resize from the day deltas", async () => {
    const onTaskDateChanged = jest.fn();
    const { container } = renderGantt({ onTaskDateChanged });
    const instance = await waitForInstance();
    await waitForBars(container);
    act(() => {
      instance.callEvent("onBeforeTaskDrag", ["a", "move", {}]);
      instance.callEvent("onBeforeTaskChanged", [
        "a",
        "move",
        { id: "a", start_date: new Date(2024, 2, 2), end_date: new Date(2024, 2, 4) },
      ]);
      instance.callEvent("onAfterTaskDrag", ["a", "move", {}]);
    });
    expect(onTaskDateChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({
        taskId: "a",
        reason: "drag",
        mode: "move",
        previous: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-03" }),
        current: expect.objectContaining({ startDate: "2024-03-02", endDate: "2024-03-04" }),
      })
    );
    act(() => {
      instance.callEvent("onBeforeTaskDrag", ["a", "resize", {}]);
      instance.callEvent("onBeforeTaskChanged", [
        "a",
        "resize",
        { id: "a", start_date: new Date(2024, 2, 1), end_date: new Date(2024, 2, 4) },
      ]);
      instance.callEvent("onAfterTaskDrag", ["a", "resize", {}]);
    });
    expect(onTaskDateChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({
        taskId: "a",
        reason: "drag",
        mode: "resize",
        previous: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-03" }),
        current: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-04" }),
      })
    );
  });

  it("rejects with readonly disabled non-editable and unknown-task reasons", () => {
    const onTaskDateChangeRejected = jest.fn();
    const { ref, rerender } = renderWithRef({ onTaskDateChangeRejected });
    rerender({ readonly: true });
    ref.current!.applyDateChange("a", "2024-03-02", "2024-03-04");
    rerender({ readonly: false, disabled: true });
    ref.current!.applyDateChange("a", "2024-03-02", "2024-03-04");
    rerender({ disabled: false });
    ref.current!.applyDateChange("locked", "2024-03-12", "2024-03-13");
    ref.current!.applyDateChange("missing", "2024-03-02", "2024-03-04");
    expect(onTaskDateChangeRejected.mock.calls.map(([event]) => event.reason)).toEqual([
      "readonly",
      "disabled",
      "disabled",
      "unknown-task",
    ]);
    expect(onTaskDateChangeRejected).toHaveBeenLastCalledWith(
      expect.objectContaining({ task: null, taskId: "missing" })
    );
  });

  it("rejects milestone resize invalid dates unchanged ranges and dependency violations in both directions", () => {
    const onTaskDateChangeRejected = jest.fn();
    const { ref } = renderWithRef({ onTaskDateChangeRejected });
    act(() => {
      ref.current!.applyDateChange("m", "2024-03-10", "2024-03-11", "resize");
      ref.current!.applyDateChange("a", null, "2024-03-04");
      ref.current!.applyDateChange("a", "2024-03-05", "2024-03-04");
      ref.current!.applyDateChange("a", "2024-03-01", "2024-03-03");
      ref.current!.applyDateChange("b", "2024-02-20", "2024-02-22");
      ref.current!.applyDateChange("a", "2024-03-04", "2024-03-06");
    });
    expect(onTaskDateChangeRejected.mock.calls.map(([event]) => event.reason)).toEqual([
      "milestone",
      "invalid-date",
      "invalid-date",
      "unchanged",
      "dependency-violation",
      "dependency-violation",
    ]);
    expect(onTaskDateChangeRejected.mock.calls[4][0].dependencyId).toBe("a");
    expect(onTaskDateChangeRejected.mock.calls[5][0].dependencyId).toBe("b");
  });

  it("emits no accepted taskDateChanged on any rejection and never mutates items", () => {
    const items = TASKS.map((task) => ({ ...task }));
    const snapshot = JSON.parse(JSON.stringify(items)) as Task[];
    const onTaskDateChanged = jest.fn();
    const { ref } = renderWithRef({ items, onTaskDateChanged });
    expect(ref.current!.applyDateChange("missing", "2024-03-02", "2024-03-04")).toBe(false);
    expect(ref.current!.applyDateChange("a", "2024-03-01", "2024-03-03")).toBe(false);
    expect(ref.current!.setProgress("a", 0.4)).toBe(false);
    expect(onTaskDateChanged).not.toHaveBeenCalled();
    expect(items).toEqual(snapshot);
  });

  it("setProgress emits taskProgressChanged with reason control", () => {
    const onTaskProgressChanged = jest.fn();
    const { ref } = renderWithRef({ onTaskProgressChanged });
    act(() => {
      expect(ref.current!.setProgress("a", 0.6)).toBe(true);
    });
    expect(onTaskProgressChanged).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: "a", previous: 0.4, current: 0.6, reason: "control" })
    );
  });

  it("the bracket keys step progress by a tenth clamped between zero and one", async () => {
    const onTaskProgressChanged = jest.fn();
    const { container, rerender } = renderGantt({ onTaskProgressChanged });
    await waitForBars(container);
    fireEvent.keyDown(barOf(container, "a"), { key: "]", bubbles: true });
    expect(onTaskProgressChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({ current: 0.5, reason: "keyboard" })
    );
    rerender({ items: [{ ...TASKS[0], progress: 0.95 }] });
    await waitForBars(container);
    fireEvent.keyDown(barOf(container, "a"), { key: "]", bubbles: true });
    expect(onTaskProgressChanged.mock.calls.at(-1)?.[0].current).toBe(1);
    rerender({ items: [{ ...TASKS[0], progress: 0.05 }] });
    await waitForBars(container);
    fireEvent.keyDown(barOf(container, "a"), { key: "[", bubbles: true });
    expect(onTaskProgressChanged.mock.calls.at(-1)?.[0].current).toBe(0);
  });

  it("rejects progress with disabled readonly invalid-progress unknown-task and unchanged", () => {
    const onTaskProgressChangeRejected = jest.fn();
    const { ref, rerender } = renderWithRef({ onTaskProgressChangeRejected });
    rerender({ disabled: true });
    ref.current!.setProgress("a", 0.5);
    rerender({ disabled: false, readonly: true });
    ref.current!.setProgress("a", 0.5);
    rerender({ readonly: false });
    ref.current!.setProgress("a", 2);
    ref.current!.setProgress("missing", 0.5);
    ref.current!.setProgress("a", 0.4);
    expect(onTaskProgressChangeRejected.mock.calls.map(([event]) => event.reason)).toEqual([
      "disabled",
      "readonly",
      "invalid-progress",
      "unknown-task",
      "unchanged",
    ]);
  });

  it("committing a progress emits taskProgressChanged with reason control", async () => {
    const onTaskProgressChanged = jest.fn();
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref, onTaskProgressChanged } as Partial<DecafGanttProps<Task>>);
    const fields = await openDetail(ref, view.container);
    const input = fields.querySelector<HTMLInputElement>('input[type="number"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: "60" } });
    await waitFor(() => expect(onTaskProgressChanged).toHaveBeenCalled());
    expect(onTaskProgressChanged).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: "a", previous: 0.4, current: 0.6, reason: "control" })
    );
  });

  it("Enter and Space on a bar emit taskSelected and the selectedId change callback", async () => {
    const onTaskSelected = jest.fn();
    const onSelectedIdChange = jest.fn();
    const view = render(
      <ControlledSelectionHost onTaskSelected={onTaskSelected} onSelectedIdChange={onSelectedIdChange} />
    );
    await waitForBars(view.container);
    const firstBar = barOf(view.container, "a");
    firstBar.focus();
    fireEvent.keyDown(firstBar, { key: "Enter", bubbles: true });
    expect(onTaskSelected).toHaveBeenCalledTimes(1);
    expect(onTaskSelected).toHaveBeenLastCalledWith(expect.objectContaining({ taskId: "a" }));
    expect(onSelectedIdChange).toHaveBeenLastCalledWith("a");
    await waitFor(() => {
      const next = barOf(view.container, "a");
      expect(next).not.toBe(firstBar);
      expect(firstBar.isConnected).toBe(false);
      expect(document.activeElement).toBe(next);
    });
    const bar = barOf(view.container, "a");
    expect(bar.getAttribute("aria-pressed")).toBe("true");
    fireEvent.keyDown(bar, { key: " ", bubbles: true });
    expect(onTaskSelected).toHaveBeenCalledTimes(2);
    expect(onTaskSelected).toHaveBeenLastCalledWith(expect.objectContaining({ taskId: "a" }));
    expect(onSelectedIdChange).toHaveBeenCalledTimes(2);
    expect(onSelectedIdChange).toHaveBeenLastCalledWith("a");
    fireEvent.keyDown(bar, { key: "e", bubbles: true });
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
  });

  it("restores focus to the reselected bar after controlled click selection", async () => {
    const onTaskSelected = jest.fn();
    const view = render(<ControlledSelectionHost onTaskSelected={onTaskSelected} />);
    await waitForBars(view.container);
    const firstBar = barOf(view.container, "a");
    firstBar.focus();
    firstBar.dispatchEvent(new MouseEvent("mousedown", { bubbles: false }));
    fireEvent.click(firstBar, { bubbles: true });
    await waitFor(() =>
      expect(onTaskSelected).toHaveBeenCalledWith(expect.objectContaining({ taskId: "a" }))
    );
    await waitFor(() => {
      const next = barOf(view.container, "a");
      expect(next).not.toBe(firstBar);
      expect(document.activeElement).toBe(next);
    });
    const bar = barOf(view.container, "a");
    fireEvent.keyDown(bar, { key: "e", bubbles: true });
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
  });

  it("E double click requestTaskEdit and the edit button open the detail and emit edit requested", async () => {
    const onTaskEditRequested = jest.fn();
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref, onTaskEditRequested } as Partial<DecafGanttProps<Task>>);
    await waitForBars(view.container);
    const bar = barOf(view.container, "a");
    fireEvent.keyDown(bar, { key: "e", bubbles: true });
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    expect(onTaskEditRequested).toHaveBeenLastCalledWith(expect.objectContaining({ taskId: "a" }));
    fireEvent.click(view.container.querySelector(".dcf-gantt-detail-close") as HTMLElement);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    fireEvent.doubleClick(bar);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    expect(onTaskEditRequested).toHaveBeenLastCalledWith(expect.objectContaining({ taskId: "a" }));
    fireEvent.click(view.container.querySelector(".dcf-gantt-detail-close") as HTMLElement);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    act(() => ref.current!.requestTaskEdit("a"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    expect(onTaskEditRequested).toHaveBeenCalledTimes(3);
    view.unmount();
    const editSpy = jest.fn();
    const editView = renderGantt({ selectedId: "a", onTaskEditRequested: editSpy });
    const editButton = editView.container.querySelector(".dcf-gantt-toolbar > button") as HTMLButtonElement;
    expect(editButton).not.toBeNull();
    expect(editButton.disabled).toBe(false);
    fireEvent.click(editButton);
    await waitFor(() => expect(editView.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    expect(editSpy).toHaveBeenCalledWith(expect.objectContaining({ taskId: "a" }));
  });

  it("Escape and the close button close the detail and return focus to the bar", async () => {
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref } as Partial<DecafGanttProps<Task>>);
    await waitForBars(view.container);
    const bar = barOf(view.container, "a");
    act(() => ref.current!.requestTaskEdit("a"));
    const dialog = view.container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.hasAttribute("inert")).toBe(false);
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    await waitFor(() => expect(dialog.hasAttribute("inert")).toBe(true));
    await waitFor(() => expect(document.activeElement).toBe(bar));
    act(() => ref.current!.requestTaskEdit("a"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    fireEvent.click(view.container.querySelector(".dcf-gantt-detail-close") as HTMLElement);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(bar));
  });

  it("closes the detail when the edited task leaves the items", async () => {
    const view = render(<StatefulDetailHostWithRef />);
    await waitForBars(view.container);
    act(() => {
      statefulRef!.current!.requestTaskEdit("a");
    });
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const dialog = view.container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.hasAttribute("inert")).toBe(false);
    act(() => {
      statefulItemsSetter!([]);
    });
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    await waitFor(() => expect(dialog.hasAttribute("inert")).toBe(true));
  });

  it("prefills start end and progress from the task with translated labels", async () => {
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt(
      { ref } as Partial<DecafGanttProps<Task>>,
      {
        translations: {
          "component.gantt.detail_start": "Start",
          "component.gantt.detail_end": "End",
          "component.gantt.detail_progress": "Progress",
        },
      }
    );
    const fields = await openDetail(ref, view.container);
    await waitFor(() => expect(hiddenInput(fields, "Start").value).toBe("2024-03-01"));
    expect(hiddenInput(fields, "End").value).toBe("2024-03-03");
    const progress = fields.querySelector<HTMLInputElement>('input[type="number"]') as HTMLInputElement;
    expect(progress.value).toBe("40");
    expect(labelOf(fields, "Start").textContent).toContain("Start");
    expect(labelOf(fields, "End").textContent).toContain("End");
    expect(labelOf(fields, "Progress").textContent).toContain("Progress");
    for (const [name, expected] of [
      ["Start", "2024-03-01"],
      ["End", "2024-03-03"],
    ] as const) {
      const label = labelOf(fields, name);
      expect(label.htmlFor).not.toBe("");
      const input = document.getElementById(label.htmlFor) as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(input.value).toBe(expected);
    }
  });

  it("committing a new range emits taskDateChanged and two consecutive commits keep both", async () => {
    const onDate = jest.fn();
    const view = render(<StatefulDetailHostWithRef onTaskDateChanged={onDate} />);
    await waitForBars(view.container);
    act(() => statefulRef!.current!.requestTaskEdit("a"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    let fields = view.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
    fireEvent.click(scopeOf(fields, "Start").querySelector('[aria-label="March 2, 2024"]') as HTMLElement);
    await waitFor(() =>
      expect(onDate).toHaveBeenCalledWith(
        expect.objectContaining({
          taskId: "a",
          reason: "control",
          mode: "resize",
          previous: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-03" }),
          current: expect.objectContaining({ startDate: "2024-03-02", endDate: "2024-03-03" }),
        })
      )
    );
    await waitFor(() => {
      fields = view.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
      expect(hiddenInput(fields, "Start").value).toBe("2024-03-02");
    });
    fireEvent.click(scopeOf(fields, "End").querySelector('[aria-label="March 4, 2024"]') as HTMLElement);
    await waitFor(() => expect(onDate).toHaveBeenCalledTimes(2));
    expect(onDate.mock.calls[1][0].current).toEqual(
      expect.objectContaining({ startDate: "2024-03-02", endDate: "2024-03-04" })
    );
    await waitFor(() => {
      fields = view.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
      expect(hiddenInput(fields, "Start").value).toBe("2024-03-02");
      expect(hiddenInput(fields, "End").value).toBe("2024-03-04");
    });
  });

  it("Escape inside a date input does not close the dialog", async () => {
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref } as Partial<DecafGanttProps<Task>>);
    const fields = await openDetail(ref, view.container);
    const input = visibleInput(fields, "Start");
    input.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") event.preventDefault();
      },
      { once: true }
    );
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    input.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull();
  });

  it("commits date changes from pointer selection and keyboard calendar activation", async () => {
    const pointerChanged = jest.fn();
    const pointerRef = createRef<DecafGanttHandle>();
    const pointer = renderGantt({ ref: pointerRef, onTaskDateChanged: pointerChanged } as Partial<DecafGanttProps<Task>>);
    const pointerFields = await openDetail(pointerRef, pointer.container);
    const pointerDay = scopeOf(pointerFields, "Start").querySelector('[aria-label="March 2, 2024"]') as HTMLElement;
    fireEvent.click(pointerDay);
    await waitFor(() => expect(pointerChanged).toHaveBeenCalled());
    expect(pointerChanged).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "control",
        current: expect.objectContaining({ startDate: "2024-03-02" }),
      })
    );
    pointer.unmount();

    const keyboardChanged = jest.fn();
    const keyboardRef = createRef<DecafGanttHandle>();
    const keyboard = renderGantt({ ref: keyboardRef, onTaskDateChanged: keyboardChanged } as Partial<DecafGanttProps<Task>>);
    const keyboardFields = await openDetail(keyboardRef, keyboard.container);
    const keyboardDay = scopeOf(keyboardFields, "End").querySelector('[aria-label="March 4, 2024"]') as HTMLElement;
    keyboardDay.focus();
    fireEvent.keyDown(keyboardDay, { key: "Enter", keyCode: 13, bubbles: true });
    await waitFor(() => expect(keyboardChanged).toHaveBeenCalled());
    expect(keyboardChanged).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "control",
        current: expect.objectContaining({ endDate: "2024-03-04" }),
      })
    );
  });

  it("shows the rejection reason in the field error slot and emits the rejection output", async () => {
    const onTaskDateChangeRejected = jest.fn();
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt(
      { ref, onTaskDateChangeRejected } as Partial<DecafGanttProps<Task>>,
      {
        translations: {
          "component.gantt.detail_rejected": "Change rejected: {reason}",
          "component.gantt.reason_dependency-violation": "Dependency violation",
        },
      }
    );
    act(() => ref.current!.requestTaskEdit("b"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const fields = view.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
    fireEvent.click(scopeOf(fields, "Start").querySelector('[aria-label="March 2, 2024"]') as HTMLElement);
    await waitFor(() => expect(view.container.querySelector(".dcf-error-message[role='alert']")).not.toBeNull());
    expect(onTaskDateChangeRejected).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: "b", reason: "dependency-violation" })
    );
    const input = visibleInput(fields, "Start");
    const errorId = input.getAttribute("aria-describedby");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const error = errorId ? view.container.querySelector(`[id="${errorId}"]`) : null;
    expect(error).not.toBeNull();
    expect(error?.getAttribute("role")).toBe("alert");
    expect(error?.textContent).toContain("Change rejected: Dependency violation");
    await Promise.resolve();
    expect(view.container.querySelector('[aria-live="polite"]')?.textContent).not.toContain("rejected");
  });

  it("offers a single date for a milestone and read-only text while read-only or disabled", async () => {
    const translations = {
      "component.gantt.detail_start": "Start",
      "component.gantt.detail_end": "End",
      "component.gantt.detail_progress": "Progress",
    };
    const milestoneRef = createRef<DecafGanttHandle>();
    const milestone = renderGantt({ ref: milestoneRef } as Partial<DecafGanttProps<Task>>, { translations });
    act(() => milestoneRef.current!.requestTaskEdit("m"));
    await waitFor(() => expect(milestone.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const milestoneFields = milestone.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
    expect(Array.from(milestoneFields.querySelectorAll("label")).map((label) => label.textContent?.trim())).toEqual([
      "Start",
      "Progress",
    ]);
    const singleLabel = labelOf(milestoneFields, "Start");
    expect(singleLabel.htmlFor).not.toBe("");
    expect(document.getElementById(singleLabel.htmlFor)).toBe(visibleInput(milestoneFields, "Start"));
    milestone.unmount();

    const readonlyRef = createRef<DecafGanttHandle>();
    const readonlyView = renderGantt(
      { ref: readonlyRef, readOnly: true } as Partial<DecafGanttProps<Task>>,
      { translations }
    );
    act(() => readonlyRef.current!.requestTaskEdit("a"));
    await waitFor(() => expect(readonlyView.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const readonlyFields = readonlyView.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement;
    expect(readonlyFields.querySelector("input")).toBeNull();
    expect(Array.from(readonlyFields.querySelectorAll("label")).map((label) => label.textContent?.trim())).toEqual([
      "Start",
      "End",
      "Progress",
    ]);
    expect(readonlyFields.textContent).toContain("2024-03-01");
    expect(readonlyFields.textContent).toContain("2024-03-03");
    expect(readonlyFields.textContent).toContain("40");
    readonlyView.unmount();

    const disabledRef = createRef<DecafGanttHandle>();
    const disabledView = renderGantt(
      { ref: disabledRef, disabled: true } as Partial<DecafGanttProps<Task>>,
      { translations }
    );
    act(() => disabledRef.current!.requestTaskEdit("a"));
    await waitFor(() => expect(disabledView.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    expect(
      (disabledView.container.querySelector(".dcf-gantt-detail-fields") as HTMLElement).querySelector("input")
    ).toBeNull();
  });

  it("emits modelIssuesChange and renders one warning per issue", async () => {
    const onModelIssuesChange = jest.fn();
    const { container, rerender } = renderGantt({ onModelIssuesChange });
    rerender({ items: [{ id: "bad", title: "Bad", start: "bad", end: "2024-01-01", progress: 2 }] });
    await waitFor(() => expect(onModelIssuesChange).toHaveBeenCalled());
    const entries = Array.from(container.querySelectorAll<HTMLElement>(".dcf-gantt-issue"));
    const issues = onModelIssuesChange.mock.calls.at(-1)?.[0] as Array<{ detail: string }>;
    expect(issues.length).toBeGreaterThan(0);
    expect(entries).toHaveLength(issues.length);
    expect(entries.map((entry) => entry.textContent?.trim())).toEqual(issues.map((issue) => issue.detail));
    expect(container.querySelector('ul[aria-label="Timeline data warnings"]')).not.toBeNull();
    expect(onModelIssuesChange).toHaveBeenLastCalledWith(issues);
  });

  it("renders the coloured dot the semibold title and the locale range in each row", async () => {
    const { container } = renderGantt({
      config: { ...CONFIG, color: (task) => (task.id === "a" ? "var(--dcf-color-secondary)" : undefined) },
    });
    await waitForBars(container);
    const titles = Array.from(container.querySelectorAll<HTMLElement>(".dcf-gantt-table-title"));
    const alpha = titles.find((title) => title.textContent?.trim() === "Alpha") as HTMLElement;
    const alphaRow = alpha.parentElement as HTMLElement;
    expect(alphaRow.querySelector(".dcf-gantt-table-dot")?.getAttribute("style")).toContain(
      "var(--dcf-color-secondary)"
    );
    expect(alpha.classList.contains("font-semibold")).toBe(true);
    const localeId = resolveGanttLocale("en").id;
    expect(alphaRow.querySelector(".dcf-gantt-table-range")?.textContent?.trim()).toBe(
      ganttRangeLabel(new Date(2024, 2, 1), new Date(2024, 2, 3), localeId)
    );
    const beta = titles.find((title) => title.textContent?.trim() === "Beta") as HTMLElement;
    expect(beta.parentElement?.querySelector(".dcf-gantt-table-dot")?.getAttribute("style")).toContain(
      "var(--gantt-color-primary)"
    );
    const milestone = titles.find((title) => title.textContent?.trim() === "Milestone") as HTMLElement;
    const milestoneRange = milestone.parentElement?.querySelector(".dcf-gantt-table-range")?.textContent?.trim();
    expect(milestoneRange).toBe(ganttRangeLabel(new Date(2024, 2, 9), new Date(2024, 2, 9), localeId, true));
    expect(milestoneRange).not.toContain("–");
    expect(container.querySelector(".dcf-gantt-table-progress")).not.toBeNull();
  });

  it("renders one group row per id with the caret title and task count in flat grouped order", async () => {
    const { container } = renderGantt({ items: GROUPED_TASKS, config: GROUPED_CONFIG });
    await waitForBars(container);
    await waitFor(() => expect(container.querySelectorAll(".dcf-gantt-group-title").length).toBe(3));
    const titles = Array.from(container.querySelectorAll<HTMLElement>(".dcf-gantt-group-title"));
    const read = (title: HTMLElement): { title?: string; count?: string; expanded?: string } => {
      const row = title.closest(".gantt_row") as HTMLElement;
      return {
        title: title.textContent?.trim(),
        count: row.querySelector(".dcf-gantt-group-count")?.textContent?.trim(),
        expanded: row.querySelector("[data-gantt-group-caret]")?.getAttribute("data-expanded") ?? undefined,
      };
    };
    expect(titles.map(read)).toEqual([
      { title: "design", count: "2", expanded: "true" },
      { title: "release", count: "1", expanded: "true" },
      { title: "No group", count: "1", expanded: "true" },
    ]);
    for (const title of titles) {
      const row = title.closest(".gantt_row") as HTMLElement;
      expect(row.querySelector("[data-gantt-group-caret]")?.getAttribute("aria-hidden")).toBe("true");
      expect(row.querySelector("[role='button'], button, [tabindex]")).toBeNull();
    }
  });

  it("keeps the vendor toggle as the only group click handler and toggles once", async () => {
    const { container } = renderGantt({ items: GROUPED_TASKS, config: GROUPED_CONFIG });
    await waitForBars(container);
    await waitFor(() => expect(container.querySelectorAll(".dcf-gantt-group-title").length).toBe(3));
    const rowOf = (title: string): HTMLElement =>
      Array.from(container.querySelectorAll<HTMLElement>(".dcf-gantt-group-title"))
        .find((entry) => entry.textContent?.trim() === title)
        ?.closest(".gantt_row") as HTMLElement;
    const caretOf = (title: string): HTMLElement =>
      rowOf(title).querySelector("[data-gantt-group-caret]") as HTMLElement;
    const toggle = rowOf("design").querySelector(".gantt_tree_icon.gantt_close") as HTMLElement;
    expect(toggle).not.toBeNull();
    expect(caretOf("design").getAttribute("data-expanded")).toBe("true");
    fireEvent.click(toggle);
    await waitFor(() => expect(caretOf("design").getAttribute("data-expanded")).toBe("false"));
    expect(container.querySelector('.gantt_row[task_id="a"]')).toBeNull();
    // Clicking the projected content (not the vendor toggle) changes nothing.
    fireEvent.click(container.querySelector(".dcf-gantt-group-title") as HTMLElement);
    expect(caretOf("design").getAttribute("data-expanded")).toBe("false");
    fireEvent.click(rowOf("design").querySelector(".gantt_tree_icon") as HTMLElement);
    await waitFor(() => expect(caretOf("design").getAttribute("data-expanded")).toBe("true"));
    expect(container.querySelector('.gantt_row[task_id="a"]')).not.toBeNull();
  });

  it("renders no group row and sets no group id when no task declares a group", async () => {
    const { container } = renderGantt();
    const instance = await waitForInstance();
    await waitForBars(container);
    expect(container.querySelectorAll(".dcf-gantt-group-title")).toHaveLength(0);
    expect(container.querySelectorAll(".dcf-gantt-group-row-host")).toHaveLength(0);
    expect(instance.getTask("a").group_id).toBeUndefined();
  });

  it("decorates each bar as a focusable button with an accessible label and shortcuts", async () => {
    const { container } = renderGantt(
      {},
      {
        translations: {
          "component.gantt.bar_label": "{title} {start} {end} {progress}{milestone}{tooltip}",
          "component.gantt.bar_progress": "{value} percent complete",
        },
      }
    );
    const bars = await waitForBars(container, TASKS.length);
    const bar = bars.find((entry) => entry.getAttribute("data-gantt-task-id") === "a") as HTMLElement;
    expect(bars).toHaveLength(TASKS.length);
    expect(bar.getAttribute("tabindex")).toBe("0");
    expect(bar.getAttribute("role")).toBe("button");
    expect(bar.getAttribute("aria-label")).toContain("Alpha");
    expect(bar.getAttribute("aria-label")).toContain(
      new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(
        new Date(2024, 2, 1)
      )
    );
    expect(bar.getAttribute("aria-label")).toContain("40 percent complete");
    expect(bar.getAttribute("aria-keyshortcuts")).toBe(
      "Enter Space E Alt+ArrowLeft Alt+ArrowRight Alt+Shift+ArrowLeft Alt+Shift+ArrowRight [ ]"
    );
    expect(barOf(container, "locked").getAttribute("aria-keyshortcuts")).toBe("Enter Space E");
  });

  it("marks the selected bar pressed and every bar disabled while busy", async () => {
    const { container, rerender } = renderGantt({ selectedId: "a" });
    await waitForBars(container, TASKS.length);
    expect(barOf(container, "a").getAttribute("aria-pressed")).toBe("true");
    expect(barOf(container, "b").getAttribute("aria-pressed")).toBe("false");
    rerender({ disabled: true });
    await waitFor(() =>
      expect(
        Array.from(container.querySelectorAll<HTMLElement>(".gantt_task_content")).every(
          (bar) => bar.getAttribute("aria-disabled") === "true"
        )
      ).toBe(true)
    );
  });

  it("toggles the selected milestone and read-only classes", async () => {
    const { container } = renderGantt({ selectedId: "a" });
    await waitForBars(container, TASKS.length);
    expect(barOf(container, "a").classList.contains("dcf-gantt-bar-selected")).toBe(true);
    expect(barOf(container, "m").classList.contains("dcf-gantt-bar-milestone")).toBe(true);
    expect(barOf(container, "locked").classList.contains("dcf-gantt-bar-readonly")).toBe(true);
    expect(barOf(container, "b").classList.contains("dcf-gantt-bar-selected")).toBe(false);
    expect(barOf(container, "a").classList.contains("dcf-gantt-bar-readonly")).toBe(false);
  });

  it("renders the duration tag beside the bar the duration alone without progress and the milestone date", async () => {
    const translations = {
      "component.gantt.duration_days": "{value} d",
      "component.gantt.duration_hours": "{hours}h {minutes}m",
      "component.gantt.progress_value": "{value}%",
    };
    const { container, rerender } = renderGantt({}, { translations });
    await waitForBars(container, TASKS.length);
    const alpha = barOf(container, "a");
    expect(alpha.querySelector(".dcf-gantt-bar-duration")?.textContent?.trim()).toBe("3 d · 40%");
    expect(["left", "right"]).toContain(alpha.querySelector(".dcf-gantt-bar-duration")?.getAttribute("data-side"));
    expect(alpha.querySelector(".dcf-gantt-bar-label")?.textContent?.trim()).toBe("Alpha");
    const milestone = barOf(container, "m");
    expect(milestone.querySelector(".dcf-gantt-bar-duration")).toBeNull();
    expect(milestone.querySelector(".dcf-gantt-bar-milestone-date")?.textContent?.trim()).not.toBe("");
    rerender({ items: [{ ...TASKS[0], progress: undefined }] });
    await waitFor(() => expect(barOf(container, "a").querySelector(".dcf-gantt-bar-duration")?.textContent?.trim()).toBe("3 d"));
  });

  it("replaces the default bar title tag and milestone date with renderBar through a portal", async () => {
    const contexts: Array<Record<string, unknown>> = [];
    const { container } = renderGantt({
      renderBar: (context) => {
        contexts.push({ ...context });
        return `${context.title} · ${context.progressPercent}%`;
      },
    });
    await waitForBars(container, TASKS.length);
    const alpha = barOf(container, "a");
    expect(alpha.querySelector(".dcf-gantt-bar-label")).toBeNull();
    expect(alpha.querySelector(".dcf-gantt-bar-duration")).toBeNull();
    expect(alpha.textContent).toContain("Alpha · 40%");
    const milestone = barOf(container, "m");
    expect(milestone.querySelector(".dcf-gantt-bar-milestone-date")).toBeNull();
    expect(milestone.textContent).toContain("Milestone · 0%");
    expect(contexts.some((context) => context.taskId === "a" && context.milestone === false)).toBe(true);
    expect(contexts.some((context) => context.taskId === "m" && context.milestone === true)).toBe(true);
  });

  it("puts the keyboard focus indicator on the actual focusable vendor bar", async () => {
    const { container } = renderGantt();
    await waitForBars(container, TASKS.length);
    const bar = barOf(container, "a");
    bar.focus();
    expect(document.activeElement).toBe(bar);
    const css = fs.readFileSync(CSS_PATH, "utf8");
    expect(css).toMatch(/\.dcf-gantt \.gantt_task_content:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--gantt-color-highlight\);\s*outline-offset:\s*2px;/);
    expect(ganttTheme.bar).not.toContain("focus-visible:");
  });

  it("shows the translated default labels from a catalog that differs from the literals", () => {
    const { container } = renderGantt(
      {},
      {
        translations: {
          "component.gantt.label": "CATALOG Label",
          "component.gantt.toolbar": "CATALOG Toolbar",
          "component.gantt.view_day": "CATALOG Day",
          "component.gantt.empty": "CATALOG Empty",
        },
      }
    );
    expect(container.querySelector('[role="region"]').getAttribute("aria-label")).toBe("CATALOG Label");
    expect(container.querySelector('[role="toolbar"]').getAttribute("aria-label")).toBe("CATALOG Toolbar");
    expect(container.textContent).toContain("CATALOG Day");
    expect(container.querySelector(".dcf-gantt-title")?.textContent).toBe("CATALOG Label");
  });

  it("lets each label input and viewTypeLabels override the translation", async () => {
    const { container, rerender } = renderGantt({
      label: "Roadmap",
      emptyLabel: "Nothing scheduled",
      loadingLabel: "Fetching",
      retryLabel: "Try again",
      taskColumnLabel: "Work",
      progressColumnLabel: "Done",
      toolbarLabel: "Zoom",
      keyboardHelp: "Keyboard instructions",
      viewTypeLabels: { day: "Daily" },
    });
    await waitForBars(container);
    expect(container.querySelector('[role="region"]')?.getAttribute("aria-label")).toBe("Roadmap");
    expect(container.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Zoom");
    expect(container.textContent).toContain("Keyboard instructions");
    expect(container.textContent).toContain("Daily");
    await waitFor(() => {
      expect(container.textContent).toContain("Work");
      expect(container.textContent).toContain("Done");
    });
    rerender({ items: [] });
    expect(container.textContent).toContain("Nothing scheduled");
    rerender({ loading: true });
    expect(container.textContent).toContain("Fetching");
    rerender({ loading: false, error: "error" });
    expect(container.textContent).toContain("Try again");
  });

  it("builds the bar accessible label and every announcement from the catalog with their parameters", async () => {
    const { container } = renderGantt(
      {},
      {
        lang: "pt",
        translations: {
          "component.gantt.bar_label": "BAR {title} {start} {end} {progress}{milestone}{tooltip}",
          "component.gantt.bar_progress": "{value} percent complete",
          "component.gantt.announcement_selected": "SELECTED {title}",
          "component.gantt.announcement_date_changed": "DATES {start} through {end}",
        },
      }
    );
    await waitForBars(container);
    const bar = barOf(container, "a");
    const formatter = new Intl.DateTimeFormat("pt", { year: "numeric", month: "long", day: "numeric" });
    const start = formatter.format(new Date(2024, 2, 1));
    const end = formatter.format(new Date(2024, 2, 3));
    expect(bar.getAttribute("aria-label")).toContain(`BAR Alpha ${start} ${end} 40 percent complete`);
    fireEvent.keyDown(bar, { key: "Enter", bubbles: true });
    await waitFor(() =>
      expect(container.querySelector('[aria-live="polite"]')?.textContent).toContain("SELECTED Alpha")
    );
    act(() => {
      const ref = createRef<DecafGanttHandle>();
      expect(ref.current).toBeNull();
    });
    // Use the handle through a fresh render to apply a date change with the same catalog.
    const dateRef = createRef<DecafGanttHandle>();
    const dateView = renderGantt({ ref: dateRef } as Partial<DecafGanttProps<Task>>, {
      lang: "pt",
      translations: {
        "component.gantt.announcement_date_changed": "DATES {start} through {end}",
      },
    });
    act(() => {
      dateRef.current!.applyDateChange("a", "2024-03-02", "2024-03-04");
    });
    await waitFor(() => {
      const live = dateView.container.querySelector('[aria-live="polite"]')?.textContent ?? "";
      expect(live).toContain(formatter.format(new Date(2024, 2, 2)));
      expect(live).toContain(formatter.format(new Date(2024, 2, 4)));
    });
  });

  it("follows pt when the app language is pt before mount updates on language change and uses an explicit locale", async () => {
    const translate = new RgxTranslateService("pt", "en");
    const { rerender } = renderGantt({}, { translate, lang: "pt" });
    const instance = await waitForInstance();
    expect(instance.locale).toBe(instance.i18n.getLocale("pt"));
    act(() => translate.use("de"));
    await waitFor(() => expect(instance.locale).toBe(instance.i18n.getLocale("de")));
    act(() => translate.use("pt"));
    rerender({ locale: "de-DE" });
    await waitFor(() => expect(instance.locale).toBe(instance.i18n.getLocale("de")));
    rerender({ locale: "pt-BR" });
    await waitFor(() => expect(instance.locale).toBe(instance.i18n.getLocale("pt")));
  });

  it("keeps separate vendor locale state for two gantt instances and never marks vendor locale as page language", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = render(
      <RgxServicesProvider translateService={translate}>
        <DecafGantt<Task> items={TASKS} config={CONFIG} locale="de" start="2024-03-01" end="2024-04-01" />
        <DecafGantt<Task> items={TASKS} config={CONFIG} locale="pt" start="2024-03-01" end="2024-04-01" />
      </RgxServicesProvider>
    );
    await waitFor(() => expect(capturedVendor.length).toBeGreaterThanOrEqual(2), { timeout: 5000 });
    const instances = capturedVendor.slice(-2);
    const german = instances.find((instance) => instance.locale === instance.i18n.getLocale("de"));
    const portuguese = instances.find((instance) => instance.locale === instance.i18n.getLocale("pt"));
    expect(german).toBeDefined();
    expect(portuguese).toBeDefined();
    expect(german).not.toBe(portuguese);
    expect(german!.locale).not.toBe(portuguese!.locale);
    for (const region of Array.from(container.querySelectorAll('[role="region"]'))) {
      expect(region.hasAttribute("lang")).toBe(false);
    }
  });

  it("receives the dark palette class from the media service and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderGantt({}, { media });
      const region = () => container.querySelector('[role="region"]') as HTMLElement;
      expect(region().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(region().classList.contains("dcf-palette-dark")).toBe(true);
      rerender({ enableDarkMode: false });
      expect(region().classList.contains("dcf-palette-dark")).toBe(false);
      rerender({ enableDarkMode: true });
      expect(region().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("maps vendor palette tokens the 30 and 80 percent progress fill contrast and the dark resize frame", () => {
    const css = fs.readFileSync(CSS_PATH, "utf8");
    for (const mapping of [
      "--gantt-color-primary: var(--dcf-gantt-primary)",
      "--gantt-color-danger: var(--dcf-gantt-danger)",
      "--gantt-color-highlight: var(--dcf-gantt-highlight)",
      "--gantt-color-background: var(--dcf-gantt-background)",
      "--gantt-color-text-main: var(--dcf-gantt-text-main)",
      "--gantt-color-text-muted: var(--dcf-gantt-text-muted)",
      "--gantt-color-text-light: var(--dcf-gantt-text-light)",
      "--gantt-color-text-inverse: var(--dcf-gantt-text-inverse)",
    ]) {
      expect(css).toContain(mapping);
    }
    expect(css).toMatch(
      /background:\s*color-mix\(\s*in srgb,\s*var\(--gantt-color-primary\) 30%,\s*transparent\s*\) !important/
    );
    expect(css).toMatch(
      /\.dcf-palette-dark \.dcf-gantt \.gantt_task_line \.gantt_task_progress[\s\S]*?background:\s*color-mix\(\s*in srgb,\s*var\(--gantt-color-primary\) 80%,\s*var\(--dcf-color-contrast-white\)\s*\) !important/
    );
    expect(css).not.toContain("var(--gantt-color-primary) 70%");
    expect(css).toContain("4.5:1");
    expect(css).toMatch(
      /\.dcf-palette-dark \.dcf-gantt \.gantt_task_line \.gantt_task_drag[\s\S]*?background:\s*var\(--dcf-color-gray-0, var\(--color-gray-50\)\)/
    );
    expect(css).toContain("--dcf-gantt-background: var(--dcf-color-gray-9, var(--color-gray-900))");
    expect(css).toContain("--dcf-gantt-text-muted: var(--dcf-color-gray-1, var(--color-gray-100))");
  });

  it("hides the today marker while the axis stays readable", async () => {
    const { container, rerender } = renderGantt();
    const region = () => container.querySelector('[role="region"]') as HTMLElement;
    expect(region().classList.contains("dcf-gantt-today-marker-off")).toBe(false);
    await waitForBars(container);
    rerender({ showTodayMarker: false });
    expect(region().classList.contains("dcf-gantt-today-marker-off")).toBe(true);
    const css = fs.readFileSync(CSS_PATH, "utf8");
    expect(css).toContain(".dcf-gantt-today-marker-off .today-rect");
    expect(css).toMatch(/\.dcf-gantt-today-marker-off \.today-rect[\s\S]*?display:\s*none/);
    expect(container.querySelector(".gantt_grid_head_cell")).not.toBeNull();
    rerender({ showTodayMarker: true });
    expect(region().classList.contains("dcf-gantt-today-marker-off")).toBe(false);
  });

  it("declares the 36/32/22 metrics and exposes hour as the sixth scale", async () => {
    const { container, rerender } = renderGantt();
    const instance = await waitForInstance();
    expect(instance.config.row_height).toBe(32);
    expect(instance.config.bar_height).toBe(22);
    expect(instance.config.scale_height).toBe(36);
    const css = fs.readFileSync(CSS_PATH, "utf8");
    expect(css).toContain("--gantt-header-height: 36px");
    expect(css).toContain("--gantt-row-height: 32px");
    expect(css).toContain("--gantt-bar-height: 22px");
    expect(
      Array.from(container.querySelectorAll<HTMLElement>("[data-gantt-view]")).map((button) =>
        button.getAttribute("data-gantt-view")
      )
    ).toEqual(["day", "week", "month", "quarter", "year", "hour"]);
    rerender({ viewType: "hour" });
    expect(container.querySelector('[role="region"]')?.classList.contains("dcf-gantt-view-hour")).toBe(true);
    expect(container.querySelector('[data-gantt-view="hour"] button')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("changes viewType from a scale button and announces the scale without mutating the prop", async () => {
    const onViewTypeChange = jest.fn();
    const node = { emit: jest.fn() } as unknown as NonNullable<DecafGanttProps<Task>["node"]>;
    const { container } = renderGantt({ onViewTypeChange, node });
    fireEvent.click(container.querySelector('[data-gantt-view="day"] button') as HTMLElement);
    expect(onViewTypeChange).toHaveBeenCalledWith("day");
    expect(node.emit).toHaveBeenCalledWith("viewTypeChange", "day");
    expect(container.querySelector('[data-gantt-view="week"] button')?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('[data-gantt-view="day"] button')?.getAttribute("aria-pressed")).toBe("false");
    await waitFor(() =>
      expect(container.querySelector('[aria-live="polite"]')?.textContent).toContain("Day scale")
    );
  });

  it("composes forced-colors the narrow toolbar layout and hides the vendor side table below sm", () => {
    const { container } = renderGantt();
    const toolbar = container.querySelector('[role="toolbar"]') as HTMLElement;
    const active = toolbar.querySelector('[aria-pressed="true"]') as HTMLButtonElement;
    expect(active.classList.contains("forced-colors:bg-[Highlight]")).toBe(true);
    expect(active.classList.contains("forced-colors:text-[HighlightText]")).toBe(true);
    expect(toolbar.classList.contains("max-[640px]:flex-col")).toBe(true);
    expect(toolbar.classList.contains("max-[640px]:items-start")).toBe(true);
    const css = fs.readFileSync(CSS_PATH, "utf8");
    expect(css).toMatch(
      /@media \(max-width: 640px\)\s*\{[\s\S]*?\.dcf-gantt \.gantt_grid,\s*\.dcf-gantt \.gantt_grid_scale,\s*\.dcf-gantt \.gantt_grid_data,\s*\.dcf-gantt \.gantt_table_scrollbar\s*\{\s*display:\s*none;/
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.dcf-gantt \.gantt_side_content\s*\{\s*left:\s*0 !important;/
    );
  });

  it("renders every theme slot and theme replaces only the given slot with undefined restoring defaults", async () => {
    const view = renderGantt({ selectedId: "a" });
    await waitForBars(view.container, TASKS.length);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-table-title")).not.toBeNull());
    const root = view.container;
    for (const slot of [
      ganttTheme.root,
      ganttTheme.toolbar,
      ganttTheme.toolbarEdit,
      ganttTheme.title,
      ganttTheme.views,
      ganttTheme.view,
      ganttTheme.viewActive,
      ganttTheme.viewInactive,
      ganttTheme.canvas,
      ganttTheme.tableTitle,
      ganttTheme.tableDot,
      ganttTheme.tableRange,
      ganttTheme.tableProgress,
      ganttTheme.bar,
      ganttTheme.barLabel,
      ganttTheme.barDuration,
      ganttTheme.barMilestone,
      ganttTheme.barMilestoneDiamond,
      ganttTheme.barMilestoneDate,
      ganttTheme.help,
      ganttTheme.srOnly,
    ]) {
      expectSlotRendered(slot, root);
    }
    view.rerender({ loading: true });
    expectSlotRendered(ganttTheme.state, root);
    expectSlotRendered(ganttTheme.loading, root);
    expectSlotRendered(ganttTheme.spinner, root);
    view.rerender({ loading: false, error: "Failed" });
    expectSlotRendered(ganttTheme.error, root);
    expectSlotRendered(ganttTheme.retry, root);
    view.rerender({ error: null, items: [] });
    expectSlotRendered(ganttTheme.empty, root);
    view.rerender({ items: [{ ...TASKS[0], progress: 3 }] });
    expectSlotRendered(ganttTheme.issues, root);
    expectSlotRendered(ganttTheme.issue, root);
    view.unmount();

    const detailRef = createRef<DecafGanttHandle>();
    const detail = renderGantt({ ref: detailRef } as Partial<DecafGanttProps<Task>>);
    await openDetail(detailRef, detail.container);
    expectSlotRendered(ganttTheme.detail, detail.container);
    expectSlotRendered(ganttTheme.detailFields, detail.container);
    expect(detail.container.querySelector(".dcf-gantt-detail-close")).not.toBeNull();
    detail.unmount();

    const grouped = renderGantt({ items: GROUPED_TASKS, config: GROUPED_CONFIG });
    await waitForBars(grouped.container);
    await waitFor(() => expect(grouped.container.querySelector(".dcf-gantt-group-title")).not.toBeNull());
    for (const slot of [ganttTheme.groupRow, ganttTheme.groupTitle, ganttTheme.groupCount]) {
      expectSlotRendered(slot, grouped.container);
    }
    grouped.unmount();

    const themed = renderGantt();
    const titleClass = () => (themed.container.querySelector(".dcf-gantt-title") as HTMLElement).className;
    const toolbarClass = () => (themed.container.querySelector(".dcf-gantt-toolbar") as HTMLElement).className;
    const [defaultTitle, defaultToolbar] = [titleClass(), toolbarClass()];
    themed.rerender({ theme: { title: "text-lg" } });
    expect(titleClass()).toContain("text-lg");
    expect(titleClass()).not.toContain("text-base");
    expect(toolbarClass()).toBe(defaultToolbar);
    themed.rerender({ theme: undefined });
    expect(titleClass().split(/\s+/).sort()).toEqual(defaultTitle.split(/\s+/).sort());
  });

  it("keeps typography on the derived scale and applies exactly one border background and text colour utility per scale state", () => {
    expect(ganttTheme.title).toContain("text-base");
    expect(ganttTheme.view).toContain("text-sm");
    expect(ganttTheme.view).toContain("min-h-(--dcf-control-height)");
    expect(ganttTheme.issues).toContain("text-sm");
    expect(ganttTheme.help).toContain("text-sm");
    for (const slot of [
      ganttTheme.tableRange,
      ganttTheme.groupCount,
      ganttTheme.barDuration,
      ganttTheme.barMilestoneDate,
    ]) {
      expect(slot).toContain("text-xs");
    }
    for (const slot of Object.values(ganttTheme)) {
      if (typeof slot === "string") expect(slot).not.toMatch(/text-\[0\./);
    }
    const { container } = renderGantt();
    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="toolbar"] [data-gantt-view] button')
    );
    const active = buttons.find((button) => button.getAttribute("aria-pressed") === "true") as HTMLButtonElement;
    const inactive = buttons.find((button) => button.getAttribute("aria-pressed") === "false") as HTMLButtonElement;
    const colorUtilities = (button: HTMLButtonElement): string[] =>
      Array.from(button.classList).filter((token) =>
        /^(?:(?:[a-z-]+):)*(?:(?:bg|border|text)-(?:primary|gray|white|black|transparent|current|inherit)(?:-\d{2,3})?|(?:bg|border|text)-\[[^\]]+\]|\[(?:background|border-color|color):[^\]]+\])$/.test(
          token
        )
      );
    const colorProperty = (utility: string): string | undefined => {
      if (utility.startsWith("bg-") || utility.startsWith("[background:")) return "bg";
      if (utility.startsWith("border-") || utility.startsWith("[border-color:")) return "border";
      if (utility.startsWith("text-") || utility.startsWith("[color:")) return "text";
      return undefined;
    };
    const expectOneColorPerPropertyAndVariant = (tokens: string[]): void => {
      const groups = new Map<string, string[]>();
      for (const token of tokens) {
        const arbitraryProperty = token.search(/\[(?:background|border-color|color):/);
        const parts =
          arbitraryProperty === -1
            ? token.split(":")
            : [token.slice(0, arbitraryProperty).replace(/:$/, ""), token.slice(arbitraryProperty)];
        const utility = parts.pop() ?? "";
        const property = colorProperty(utility);
        if (property) {
          const key = `${parts.join(":")}${parts.length ? ":" : ""}${property}`;
          groups.set(key, [...(groups.get(key) ?? []), token]);
        }
      }
      const prefixes = new Set([...groups.keys()].map((group) => group.slice(0, group.lastIndexOf(":") + 1)));
      if (groups.has("bg")) expect(groups.get("bg")).toHaveLength(1);
      if (groups.has("border")) expect(groups.get("border")).toHaveLength(1);
      if (groups.has("text")) expect(groups.get("text")).toHaveLength(1);
      for (const prefix of prefixes) {
        for (const property of ["bg", "border", "text"]) {
          const propertyColors = groups.get(`${prefix}${property}`);
          if (propertyColors?.length) expect(propertyColors).toHaveLength(1);
        }
      }
    };
    const activeColors = colorUtilities(active);
    const inactiveColors = colorUtilities(inactive);
    expectOneColorPerPropertyAndVariant(activeColors);
    expectOneColorPerPropertyAndVariant(inactiveColors);
    expect(activeColors).not.toEqual(inactiveColors);
  });

  it("autoHeight follows visible rows collapsed groups the scrollbar and the fixed maximum", async () => {
    const grouped = renderGantt({ items: GROUPED_TASKS.slice(0, 3), config: GROUPED_CONFIG, autoHeight: true });
    const canvasOf = (container: HTMLElement): HTMLElement =>
      container.querySelector(".dcf-gantt-canvas") as HTMLElement;
    const contentHeight = (container: HTMLElement): string =>
      canvasOf(container).style.getPropertyValue("--dcf-gantt-content-height");
    await waitForBars(grouped.container);
    await waitFor(() => expect(contentHeight(grouped.container)).toBe("198px"));
    const row = Array.from(grouped.container.querySelectorAll<HTMLElement>(".dcf-gantt-group-title")).find(
      (entry) => entry.textContent?.trim() === "design"
    )!.closest(".gantt_row") as HTMLElement;
    fireEvent.click(row.querySelector(".gantt_tree_icon.gantt_close") as HTMLElement);
    await waitFor(() => expect(contentHeight(grouped.container)).toBe("134px"));
    grouped.unmount();

    const scroll = renderGantt({ autoHeight: true });
    await waitForBars(scroll.container);
    expect(contentHeight(scroll.container)).toBe("166px");
    const scrollElement = scroll.container.querySelector(".gantt_hor_scroll") as HTMLElement;
    expect(scrollElement).not.toBeNull();
    Object.defineProperties(scrollElement, {
      offsetHeight: { configurable: true, value: 15 },
      clientHeight: { configurable: true, value: 0 },
    });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    await waitFor(() => expect(contentHeight(scroll.container)).toBe("181px"));
    scroll.unmount();

    const many = renderGantt({
      items: Array.from({ length: 40 }, (_, index) => ({ ...TASKS[0], id: `t${index}` })),
      autoHeight: true,
    });
    await waitFor(() => expect(contentHeight(many.container)).toBe("1318px"));
    const css = fs.readFileSync(CSS_PATH, "utf8");
    expect(css).toContain("height: min(var(--dcf-gantt-content-height), 32rem);");
    expect(css).toContain("height: min(var(--dcf-gantt-content-height), 24rem);");
  });

  it("follows bar editability when dragging is off or no task is editable and ignores loading", async () => {
    const helpOf = (container: HTMLElement): string =>
      (container.querySelector(".dcf-gantt-help")?.textContent ?? "").trim();
    const { container, rerender } = renderGantt();
    await waitForBars(container);
    const helpDefault = helpOf(container);
    expect(barOf(container, "a").getAttribute("aria-keyshortcuts")).toContain("Alt+Shift+ArrowLeft");
    rerender({ draggable: false });
    await waitFor(() => expect(barOf(container, "a").getAttribute("aria-keyshortcuts")).toBe("Enter Space E"));
    expect(helpOf(container)).not.toBe(helpDefault);
    expect(helpOf(container)).toContain("read only");
    rerender({ draggable: true, loading: true });
    expect(helpOf(container)).toBe(helpDefault);
    rerender({ loading: false, items: [TASKS[3]] });
    await waitFor(() => expect(barOf(container, "locked").getAttribute("aria-keyshortcuts")).toBe("Enter Space E"));
    expect(helpOf(container)).toContain("read only");
  });

  it("read-only still selects opens the detail and returns focus and names no edit shortcut on a locked bar", async () => {
    const onTaskSelected = jest.fn();
    const onTaskEditRequested = jest.fn();
    const view = render(
      <ControlledSelectionHost
        readOnly
        onTaskSelected={onTaskSelected}
        onTaskEditRequested={onTaskEditRequested}
      />
    );
    await waitForBars(view.container, TASKS.length);
    const initial = barOf(view.container, "a");
    expect(initial.getAttribute("tabindex")).toBe("0");
    expect(barOf(view.container, "locked").getAttribute("aria-keyshortcuts")).toBe("Enter Space E");
    initial.focus();
    fireEvent.keyDown(initial, { key: "Enter", bubbles: true });
    await waitFor(() => expect(document.activeElement).toBe(barOf(view.container, "a")));
    const bar = barOf(view.container, "a");
    fireEvent.keyDown(bar, { key: " ", bubbles: true });
    expect(onTaskSelected).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(bar, { key: "e", bubbles: true });
    expect(onTaskEditRequested).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(bar));
  });

  it("showHelp false hides the help on screen and keeps it as the description", () => {
    const { container, rerender } = renderGantt();
    rerender({ showHelp: false });
    const region = container.querySelector('[role="region"]') as HTMLElement;
    const help = container.querySelector(".dcf-gantt-help") as HTMLElement;
    expect(help.classList.contains("sr-only")).toBe(true);
    expect(help.classList.contains("text-sm")).toBe(false);
    expect(region.getAttribute("aria-describedby")).toBe(help.id);
  });

  it("asserts the announcement after its microtask instead of a synchronous negative", async () => {
    const onTaskDateChangeRejected = jest.fn();
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref, onTaskDateChangeRejected } as Partial<DecafGanttProps<Task>>);
    act(() => ref.current!.requestTaskEdit("b"));
    await Promise.resolve();
    await waitFor(() =>
      expect(view.container.querySelector('[aria-live="polite"]')?.textContent).toContain("Editing Beta")
    );
    act(() => {
      expect(ref.current!.applyDateChange("b", "2024-03-02", "2024-03-07", "resize")).toBe(false);
    });
    await Promise.resolve();
    expect(onTaskDateChangeRejected).toHaveBeenCalled();
    expect(view.container.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe("Editing Beta");
  });

  it("names the region from the label or translated default with no dangling id and names the toolbar with aria-pressed", () => {
    const { container, rerender } = renderGantt();
    const region = container.querySelector('[role="region"]') as HTMLElement;
    expect(region.getAttribute("aria-label")).toBe("Project timeline");
    const target = region.getAttribute("aria-describedby");
    expect(target).toBeTruthy();
    expect(container.querySelector(`#${target}`)?.textContent).toContain("Focus a task bar");
    const ids = new Set(Array.from(container.querySelectorAll<HTMLElement>("[id]"), (element) => element.id));
    container.querySelectorAll<HTMLElement>("[aria-describedby], [aria-labelledby]").forEach((element) => {
      for (const attribute of ["aria-describedby", "aria-labelledby"]) {
        for (const id of (element.getAttribute(attribute) ?? "").split(/\s+/).filter(Boolean)) {
          expect(ids.has(id)).toBe(true);
        }
      }
    });
    const toolbar = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(toolbar.getAttribute("aria-label")).toBe("Timeline scale");
    expect(
      Array.from(toolbar.querySelectorAll("[data-gantt-view] button")).every((button) =>
        ["true", "false"].includes(button.getAttribute("aria-pressed") ?? "")
      )
    ).toBe(true);
    rerender({ label: "Roadmap" });
    expect(container.querySelector('[role="region"]')?.getAttribute("aria-label")).toBe("Roadmap");
  });

  it("exposes loading as status the error as alert one polite live region and catalog-named warnings detail dialog and close button", async () => {
    const { container, rerender } = renderGantt();
    rerender({ loading: true });
    expect(container.querySelector('[role="status"]')).not.toBeNull();
    expect(container.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    rerender({ loading: false, error: "Failed" });
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    rerender({ error: null, items: [{ ...TASKS[0], progress: 3 }] });
    expect(container.querySelector('ul[aria-label="Timeline data warnings"]')).not.toBeNull();
    rerender({ items: TASKS });
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref } as Partial<DecafGanttProps<Task>>);
    act(() => ref.current!.requestTaskEdit("a"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const dialog = view.container.querySelector('[role="dialog"]') as HTMLElement;
    const titleId = dialog.getAttribute("aria-labelledby") ?? "";
    expect(view.container.querySelector(`[id="${titleId}"]`)?.textContent?.trim()).toBe("Alpha");
    expect(view.container.querySelector(".dcf-gantt-detail-close")?.getAttribute("aria-label")).toBe("Close");
  });

  it("moves focus into the detail when it opens and back to the bar when it closes", async () => {
    const ref = createRef<DecafGanttHandle>();
    const view = renderGantt({ ref } as Partial<DecafGanttProps<Task>>);
    await waitForBars(view.container);
    const bar = barOf(view.container, "a");
    bar.focus();
    act(() => ref.current!.requestTaskEdit("a"));
    await waitFor(() => expect(view.container.querySelector(".dcf-gantt-detail-fields")).not.toBeNull());
    const dialog = view.container.querySelector('[role="dialog"]') as HTMLElement;
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(document.activeElement).toBe(bar));
  });

  it("offers a keyboard equivalent for selecting editing moving resizing and progress", async () => {
    const onTaskSelected = jest.fn();
    const onTaskDateChanged = jest.fn();
    const onTaskProgressChanged = jest.fn();
    const onTaskEditRequested = jest.fn();
    const view = render(
      <ControlledSelectionHost
        onTaskSelected={onTaskSelected}
        onTaskDateChanged={onTaskDateChanged}
        onTaskProgressChanged={onTaskProgressChanged}
        onTaskEditRequested={onTaskEditRequested}
      />
    );
    await waitForBars(view.container);
    const initial = barOf(view.container, "a");
    expect(initial.getAttribute("tabindex")).toBe("0");
    expect(initial.getAttribute("aria-keyshortcuts")).toContain("Alt+Shift+ArrowLeft");
    initial.focus();
    fireEvent.keyDown(initial, { key: "Enter", bubbles: true });
    expect(onTaskSelected).toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(barOf(view.container, "a")));
    const bar = barOf(view.container, "a");
    fireEvent.keyDown(bar, { key: "ArrowRight", altKey: true, bubbles: true });
    fireEvent.keyDown(bar, { key: "ArrowRight", altKey: true, shiftKey: true, bubbles: true });
    fireEvent.keyDown(bar, { key: "]", bubbles: true });
    fireEvent.keyDown(bar, { key: "e", bubbles: true });
    expect(onTaskEditRequested).toHaveBeenCalled();
    expect(onTaskDateChanged).toHaveBeenCalledTimes(2);
    expect(onTaskDateChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reason: "keyboard",
        mode: "resize",
        current: expect.objectContaining({ startDate: "2024-03-01", endDate: "2024-03-04" }),
      })
    );
    expect(onTaskProgressChanged).toHaveBeenCalled();
    const toolbar = view.container.querySelector('[role="toolbar"]') as HTMLElement;
    const weekButton = toolbar.querySelector('[data-gantt-view="week"] button') as HTMLButtonElement;
    weekButton.focus();
    fireEvent.keyDown(weekButton, { key: "ArrowRight", bubbles: true });
    await waitFor(() => {
      const monthButton = toolbar.querySelector('[data-gantt-view="month"] button') as HTMLButtonElement;
      expect(document.activeElement).toBe(monthButton);
      expect(monthButton.getAttribute("tabindex")).toBe("0");
      expect(weekButton.getAttribute("tabindex")).toBe("-1");
    });
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
    expect(fs.readFileSync(CSS_PATH, "utf8")).toContain("min-width: 24px");
  });

  it("does not register ngx-decaf-gantt on import and registers it idempotently as display", () => {
    expect(ganttEntry.DecafGantt).toBe(DecafGantt);
    expect(RgxComponentRegistry.get("ngx-decaf-gantt")).toBeUndefined();
    ganttEntry.registerGanttComponents();
    const entry = RgxRenderingEngine.components("ngx-decaf-gantt");
    expect(entry.component).toBe(DecafGantt);
    expect(entry.kind).toBe("display");
    expect(() => ganttEntry.registerGanttComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-gantt").component).toBe(DecafGantt);
  });
});
