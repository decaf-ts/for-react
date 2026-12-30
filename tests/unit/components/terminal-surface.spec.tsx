/**
 * @module tests/unit/components/terminal-surface.spec
 * @description Component contract for the R32 terminal surface: theme slots and override,
 * pending filter and non-array guard (DECAF-895), active resolution, label fallbacks, rail
 * items, detail delegation, wrapped emissions, disabled guard, StrictMode/SSR, dark palette
 * and node event bridge.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";
import {
  DecafTerminalSurface,
  type DecafTerminalSurfaceProps,
} from "../../../src/terminal/components/terminal-surface/DecafTerminalSurface";
import {
  terminalSurfaceTheme,
  type ITerminalSurfaceTheme,
} from "../../../src/terminal/components/terminal-surface/theme";
import type {
  TerminalAnswerSubmission,
  TerminalCancelRequest,
  TerminalInteractionSnapshot,
} from "../../../src/terminal/types";

const originalCache = I18nLoader.cache;
const en = enCatalog as unknown as {
  agent: { terminal: { surface: Record<string, string> } };
};

const QUESTION_PAYLOAD = {
  questions: [
    {
      header: "Deploy target",
      question: "Where should the build be deployed?",
      options: [{ label: "Staging" }],
    },
  ],
};

const APPROVAL_PAYLOAD = {
  toolName: "shell.exec",
  toolDescription: "Run a shell command in the workspace",
  arguments: { command: "npm run test:fast" },
  reason: "Command execution requires approval",
};

function snapshot(
  id: string,
  kind: "question" | "approval",
  payload: Record<string, unknown>,
  status: TerminalInteractionSnapshot["status"] = "pending"
): TerminalInteractionSnapshot {
  return {
    id,
    sessionId: "session-1",
    kind,
    status,
    payload,
    createdAt: 1,
    updatedAt: 1,
  };
}

function question(
  id = "q-1",
  payload: Record<string, unknown> = QUESTION_PAYLOAD
): TerminalInteractionSnapshot {
  return snapshot(id, "question", payload);
}

function approval(
  id = "a-1",
  payload: Record<string, unknown> = APPROVAL_PAYLOAD
): TerminalInteractionSnapshot {
  return snapshot(id, "approval", payload);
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

function renderSurface(
  props: DecafTerminalSurfaceProps = {},
  options: { currentLang?: string; media?: RgxMediaService } = {}
) {
  const translate = new RgxTranslateService(options.currentLang ?? "en", "en");
  let current: DecafTerminalSurfaceProps = { ...props };
  const wrap = (next: DecafTerminalSurfaceProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafTerminalSurface {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafTerminalSurfaceProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate };
}

function root(container: HTMLElement): HTMLElement {
  return container.querySelector("[data-terminal-surface]") as HTMLElement;
}

function normalize(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function railItems(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-terminal-surface-item]")
  );
}

function railButtons(container: HTMLElement): HTMLButtonElement[] {
  return railItems(container).map(
    (item) => item.querySelector("button") as HTMLButtonElement
  );
}

function button(
  container: HTMLElement,
  label: string
): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find(
    (candidate) => normalize(candidate.textContent) === label
  );
}

function submitQuestion(container: HTMLElement): void {
  const form = container.querySelector("form") as HTMLFormElement;
  act(() => {
    form.dispatchEvent(
      new Event("submit", { cancelable: true, bubbles: true })
    );
  });
}

function expectSlotRendered(container: HTMLElement, classes: string): void {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const rendered = Array.from(
    container.querySelectorAll<HTMLElement>("*")
  ).find((candidate) =>
    tokens.every((token) => candidate.classList.contains(token))
  );
  if (!rendered) {
    throw new Error(`theme slot classes not rendered: ${classes}`);
  }
}

describe("DecafTerminalSurface", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: JSON.parse(JSON.stringify(enCatalog)),
      pt: JSON.parse(JSON.stringify(ptCatalog)),
    };
  });

  afterEach(() => {
    I18nLoader.cache = originalCache;
  });

  it("accepts the reference props defaults and emits select answer and cancel plus node events", () => {
    const empty = renderSurface();
    const defaults = root(empty.container);
    expect(defaults).not.toBeNull();
    expect(defaults.getAttribute("aria-label")).toBe(
      en.agent.terminal.surface.title
    );
    expect(defaults.querySelector("h2")?.textContent?.trim()).toBe(
      en.agent.terminal.surface.title
    );
    expect(
      normalize(
        defaults.querySelector('[role="status"]')?.textContent
      )
    ).toBe("0 pending interactions");
    expect(railItems(empty.container)).toHaveLength(0);
    expect(
      normalize(
        empty.container.querySelector("[data-terminal-surface-detail]")
          ?.textContent
      )
    ).toContain(en.agent.terminal.surface.selectPrompt);

    const node = { emit: jest.fn() };
    const onSelect = jest.fn();
    const onAnswer = jest.fn();
    const onCancel = jest.fn();
    const view = renderSurface({
      interactions: [question(), approval()],
      activeId: "q-1",
      node: node as never,
      onSelect,
      onAnswer,
      onCancel,
    });

    fireEvent.click(railButtons(view.container)[1]);
    expect(onSelect).toHaveBeenCalledWith("a-1");
    expect(node.emit).toHaveBeenCalledWith("selectEvent", "a-1");

    fireEvent.click(
      view.container.querySelector(
        "[data-terminal-question-option] button"
      ) as HTMLButtonElement
    );
    submitQuestion(view.container);
    expect(onAnswer).toHaveBeenCalledWith({
      id: "q-1",
      answer: { answers: [{ selected: ["Staging"] }] },
    });
    expect(node.emit).toHaveBeenCalledWith("answerEvent", {
      id: "q-1",
      answer: { answers: [{ selected: ["Staging"] }] },
    });

    view.rerender({ activeId: "a-1" });
    fireEvent.click(button(view.container, "Confirm")!);
    expect(onAnswer).toHaveBeenCalledWith({
      id: "a-1",
      answer: { approved: false },
    });
    fireEvent.keyDown(
      view.container.querySelector("[data-terminal-approval]") as HTMLElement,
      { key: "Escape", bubbles: true }
    );
    expect(onCancel).toHaveBeenCalledWith({ id: "a-1" });
    expect(node.emit).toHaveBeenCalledWith("cancelEvent", { id: "a-1" });
  });

  it("renders every surface theme slot and overrides every slot", () => {
    const view = renderSurface({
      interactions: [question(), approval()],
      activeId: "q-1",
    });
    expect(terminalSurfaceTheme.itemKind).not.toMatch(/text-\[\d+px\]/);
    for (const slot of [
      terminalSurfaceTheme.root,
      terminalSurfaceTheme.header,
      terminalSurfaceTheme.heading,
      terminalSurfaceTheme.title,
      terminalSurfaceTheme.count,
      terminalSurfaceTheme.countValue,
      terminalSurfaceTheme.body,
      terminalSurfaceTheme.rail,
      terminalSurfaceTheme.list,
      terminalSurfaceTheme.listItem,
      terminalSurfaceTheme.item,
      terminalSurfaceTheme.itemActive,
      terminalSurfaceTheme.itemKind,
      terminalSurfaceTheme.itemLabel,
      terminalSurfaceTheme.detail,
    ]) {
      expectSlotRendered(view.container, slot);
    }
    expect(railItems(view.container)).toHaveLength(2);
    expect(
      root(view.container).querySelector("[data-terminal-surface-detail]")
    ).not.toBeNull();

    expectThemeOverrideRendered<ITerminalSurfaceTheme>({
      theme: terminalSurfaceTheme,
      rerender: (theme) => view.rerender({ theme }),
      container: view.container,
    });

    const empty = renderSurface({ interactions: [] });
    expectSlotRendered(empty.container, terminalSurfaceTheme.selectPrompt);
    expectThemeOverrideRendered<ITerminalSurfaceTheme>({
      theme: terminalSurfaceTheme,
      rerender: (theme) => empty.rerender({ theme }),
      container: empty.container,
    });

    expect(
      [
        "root",
        "header",
        "heading",
        "title",
        "count",
        "countValue",
        "body",
        "rail",
        "list",
        "listItem",
        "item",
        "itemActive",
        "itemKind",
        "itemLabel",
        "detail",
        "selectPrompt",
      ].sort()
    ).toEqual(Object.keys(terminalSurfaceTheme).sort());
  });

  it("mounts with undefined interactions and treats a non-array payload as empty without throwing", () => {
    expect(() =>
      renderSurface({ interactions: undefined })
    ).not.toThrow();
    const undefinedView = renderSurface({ interactions: undefined });
    expect(railItems(undefinedView.container)).toHaveLength(0);
    expect(normalize(undefinedView.container.textContent)).toContain(
      en.agent.terminal.surface.empty
    );
    expect(normalize(undefinedView.container.textContent)).toContain(
      en.agent.terminal.surface.emptyHint
    );
    expect(
      normalize(
        undefinedView.container.querySelector("[data-terminal-surface-detail]")
          ?.textContent
      )
    ).toContain(en.agent.terminal.surface.selectPrompt);
    expect(
      undefinedView.container.querySelector(".terminal-surface__list")
    ).toBeNull();

    expect(() =>
      renderSurface({ interactions: null as never })
    ).not.toThrow();
    const nullView = renderSurface({ interactions: null as never });
    expect(railItems(nullView.container)).toHaveLength(0);
    expect(
      normalize(
        nullView.container.querySelector('[role="status"]')?.textContent
      )
    ).toBe("0 pending interactions");
  });

  it("filters settled interactions out of the pending list", () => {
    const pending = question();
    const settled = snapshot(
      "a-1",
      "approval",
      APPROVAL_PAYLOAD,
      "approved"
    );
    const view = renderSurface({ interactions: [pending, settled] });
    expect(railItems(view.container)).toHaveLength(1);
    expect(
      normalize(
        view.container.querySelector('[role="status"]')?.textContent
      )
    ).toBe("1 pending interaction");
    expect(
      view.container.querySelector(".terminal-surface__select-prompt")
    ).toBeNull();
    expect(
      view.container.querySelector("[data-terminal-question]")
    ).not.toBeNull();
  });

  it("resolves the active interaction from the requested id else the first pending row", () => {
    const view = renderSurface({
      interactions: [question(), approval()],
      activeId: "a-1",
    });
    expect(
      view.container.querySelector("[data-terminal-approval]")
    ).not.toBeNull();
    expect(railButtons(view.container).map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
    ]);

    view.rerender({ activeId: "missing-id" });
    expect(
      view.container.querySelector("[data-terminal-question]")
    ).not.toBeNull();
    expect(railButtons(view.container).map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "true",
      "false",
    ]);

    view.rerender({ activeId: null });
    expect(
      view.container.querySelector("[data-terminal-question]")
    ).not.toBeNull();

    view.rerender({
      interactions: [
        snapshot("q-1", "question", QUESTION_PAYLOAD, "answered"),
        snapshot("a-1", "approval", APPROVAL_PAYLOAD, "approved"),
      ],
    });
    expect(
      view.container.querySelector("[data-terminal-question]")
    ).toBeNull();
    expect(
      view.container.querySelector("[data-terminal-approval]")
    ).toBeNull();
    expect(
      view.container.querySelector(".terminal-surface__select-prompt")
    ).not.toBeNull();
  });

  it("falls back from the tool name and the question header to the interaction id", () => {
    const view = renderSurface({ interactions: [approval("a-1")] });
    expect(railItems(view.container)[0].textContent).toContain("shell.exec");
    expect(railItems(view.container)[0].textContent).toContain("Approval");

    view.rerender({
      interactions: [approval("a-2", { toolDescription: "No tool name" })],
    });
    expect(railItems(view.container)[0].textContent).toContain("a-2");

    view.rerender({ interactions: [question("q-2")] });
    expect(railItems(view.container)[0].textContent).toContain("Deploy target");
    expect(railItems(view.container)[0].textContent).toContain("Question");

    view.rerender({
      interactions: [question("q-3", { questions: [{ question: "Only text?" }] })],
    });
    expect(railItems(view.container)[0].textContent).toContain("Only text?");

    view.rerender({
      interactions: [question("q-4", { questions: [{}] })],
    });
    expect(railItems(view.container)[0].textContent).toContain("q-4");
  });

  it("renders rail items with aria-pressed and the detail region for question and approval", () => {
    const view = renderSurface({
      interactions: [question(), approval()],
      activeId: "a-1",
    });
    const buttons = railButtons(view.container);
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
    ]);
    const minHeight = "min-h-(--dcf-control-height)";
    expect(terminalSurfaceTheme.item.split(/\s+/)).toContain(minHeight);
    expect(terminalSurfaceTheme.itemActive.split(/\s+/)).toContain(
      minHeight
    );
    expect(
      buttons.every((node) => node.classList.contains(minHeight))
    ).toBe(true);
    expect(
      terminalSurfaceTheme.itemActive
        .split(/\s+/)
        .every((token) => buttons[1].classList.contains(token))
    ).toBe(true);
    expect(
      terminalSurfaceTheme.item
        .split(/\s+/)
        .every((token) => buttons[0].classList.contains(token))
    ).toBe(true);

    const detail = view.container.querySelector(
      "[data-terminal-surface-detail]"
    ) as HTMLElement;
    expect(detail.getAttribute("role")).toBe("region");
    expect(detail.getAttribute("aria-label")).toBe(
      en.agent.terminal.surface.detailLabel
    );
    expect(
      detail.querySelector("[data-terminal-approval]")
    ).not.toBeNull();

    view.rerender({ activeId: "q-1" });
    expect(
      view.container
        .querySelector("[data-terminal-surface-detail]")
        ?.querySelector("[data-terminal-question]")
    ).not.toBeNull();
  });

  it("emits the selected interaction id when a rail item is clicked", () => {
    const view = renderSurface({
      interactions: [question(), approval()],
    });
    const selections: string[] = [];
    view.rerender({ onSelect: (id) => selections.push(id) });

    fireEvent.click(railButtons(view.container)[1]);
    expect(selections).toEqual(["a-1"]);
  });

  it("emits the collected answers of the active question and the decision of the active approval", () => {
    const questionView = renderSurface({ interactions: [question()] });
    const answers: TerminalAnswerSubmission[] = [];
    questionView.rerender({ onAnswer: (submission) => answers.push(submission) });
    fireEvent.click(
      questionView.container.querySelector(
        "[data-terminal-question-option] button"
      ) as HTMLButtonElement
    );
    submitQuestion(questionView.container);
    expect(answers).toEqual([
      { id: "q-1", answer: { answers: [{ selected: ["Staging"] }] } },
    ]);

    const approvalView = renderSurface({ interactions: [approval()] });
    const decisions: TerminalAnswerSubmission[] = [];
    approvalView.rerender({
      onAnswer: (submission) => decisions.push(submission),
    });
    fireEvent.click(button(approvalView.container, "Confirm")!);
    expect(decisions).toEqual([
      { id: "a-1", answer: { approved: false } },
    ]);
  });

  it("emits a cancellation for the active interaction", () => {
    const view = renderSurface({ interactions: [approval()] });
    const cancellations: TerminalCancelRequest[] = [];
    view.rerender({
      onCancel: (request) => cancellations.push(request),
    });
    fireEvent.keyDown(
      view.container.querySelector("[data-terminal-approval]") as HTMLElement,
      { key: "Escape", bubbles: true }
    );
    expect(cancellations).toEqual([{ id: "a-1" }]);
  });

  it("blocks the question answer the approval decision and the cancel while disabled", () => {
    const approvalView = renderSurface({
      interactions: [approval()],
      disabled: true,
    });
    const answers: TerminalAnswerSubmission[] = [];
    const cancellations: TerminalCancelRequest[] = [];
    approvalView.rerender({
      onAnswer: (submission) => answers.push(submission),
      onCancel: (request) => cancellations.push(request),
    });
    button(approvalView.container, "Confirm")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    (
      approvalView.container.querySelector(
        "[data-terminal-approval]"
      ) as HTMLElement
    ).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    expect(answers).toEqual([]);
    expect(cancellations).toEqual([]);

    const questionView = renderSurface({
      interactions: [question()],
      disabled: true,
    });
    questionView.rerender({
      onAnswer: (submission) => answers.push(submission),
    });
    (
      questionView.container.querySelector(
        "[data-terminal-question-option] button"
      ) as HTMLButtonElement
    ).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    submitQuestion(questionView.container);
    expect(answers).toEqual([]);
    expect(button(questionView.container, "Submit")?.disabled).toBe(true);
  });

  it("joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/terminal/components/terminal-surface/DecafTerminalSurface.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const view = renderSurface({
      interactions: [question()],
      className: "caller-class",
    });
    const firstUid = root(view.container).getAttribute("data-uid");
    expect(firstUid).toBeTruthy();
    expect(firstUid).toMatch(/^[a-zA-Z0-9_-]+$/);
    for (const token of terminalSurfaceTheme.root.split(" ")) {
      expect(root(view.container).classList.contains(token)).toBe(true);
    }
    expect(root(view.container).classList.contains("caller-class")).toBe(true);
    view.rerender({ title: "Agent queue" });
    expect(root(view.container).getAttribute("data-uid")).toBe(firstUid);
    expect(root(view.container).getAttribute("aria-label")).toBe(
      "Agent queue"
    );
    view.rerender({ uid: "fixed-uid" });
    expect(root(view.container).getAttribute("data-uid")).toBe("fixed-uid");

    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const dark = renderSurface(
        { interactions: [question()] },
        { media }
      );
      expect(
        root(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(
        root(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(true);
      dark.rerender({ enableDarkMode: false });
      expect(
        root(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      dark.rerender({ enableDarkMode: true });
      expect(
        root(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
          <DecafTerminalSurface
            interactions={[question()]}
            uid="strict-uid"
          />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(root(strict.container)).not.toBeNull();
    expect(root(strict.container).getAttribute("data-uid")).toBe(
      "strict-uid"
    );
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafTerminalSurface
          interactions={[question()]}
          uid="server-uid"
        />
      );
      expect(html).toContain('data-terminal-surface="true"');
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain("data-terminal-surface-detail");
      expect(html).toContain("data-terminal-question-group");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });
});
