/**
 * @module tests/unit/components/terminal-question.spec
 * @description Component contract for the R32 terminal question form: theme slots and
 * override, single/multi select rows, wrapped descriptions, free-text and secret answers,
 * validation, ordered submit, reset, per-instance ids, disabled guard, StrictMode/SSR, dark
 * palette and node event bridge.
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
import { badgeTheme } from "../../../src/lib/components/badge/theme";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";
import {
  DecafTerminalQuestion,
  type DecafTerminalQuestionProps,
} from "../../../src/terminal/components/terminal-question/DecafTerminalQuestion";
import {
  terminalQuestionTheme,
  type ITerminalQuestionTheme,
} from "../../../src/terminal/components/terminal-question/theme";
import type {
  TerminalQuestionItem,
  TerminalQuestionResult,
} from "../../../src/terminal/types";

const originalCache = I18nLoader.cache;
const en = enCatalog as unknown as {
  agent: { terminal: { question: Record<string, string> } };
};

const QUESTIONS: TerminalQuestionItem[] = [
  {
    header: "Deploy target",
    question: "Where should the build be deployed?",
    options: [
      { label: "Staging", description: "Ephemeral environment" },
      { label: "Production" },
    ],
  },
  {
    header: "Test suites",
    question: "Which suites should run before the merge?",
    multiSelect: true,
    options: [
      { label: "Unit", description: "Fast unit checks" },
      { label: "End to end" },
    ],
  },
  {
    header: "Deploy token",
    question: "Token for the target cluster",
    secret: true,
  },
];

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

function renderQuestion(
  props: DecafTerminalQuestionProps = {},
  options: { currentLang?: string; media?: RgxMediaService } = {}
) {
  const translate = new RgxTranslateService(options.currentLang ?? "en", "en");
  let current: DecafTerminalQuestionProps = { ...props };
  const wrap = (next: DecafTerminalQuestionProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafTerminalQuestion {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafTerminalQuestionProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate };
}

function form(container: HTMLElement): HTMLFormElement {
  return container.querySelector("[data-terminal-question]") as HTMLFormElement;
}

function groups(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      "[data-terminal-question-group]"
    )
  );
}

function rows(container: HTMLElement, index: number): HTMLElement[] {
  return Array.from(
    groups(container)[index].querySelectorAll<HTMLElement>(
      "[data-terminal-question-option]"
    )
  );
}

function control(row: HTMLElement): HTMLElement {
  return (row.querySelector("button") ??
    row.querySelector('input[type="checkbox"]')) as HTMLElement;
}

function answerRow(container: HTMLElement, index: number): HTMLElement {
  return groups(container)[index].querySelector(
    "[data-terminal-question-input]"
  ) as HTMLElement;
}

function answerInput(
  container: HTMLElement,
  index: number
): HTMLInputElement {
  return answerRow(container, index).querySelector(
    "input"
  ) as HTMLInputElement;
}

function typeInto(input: HTMLInputElement, value: string): void {
  fireEvent.change(input, { target: { value } });
}

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll("button"));
}

function button(
  container: HTMLElement,
  label: string
): HTMLButtonElement | undefined {
  return buttons(container).find(
    (candidate) => candidate.textContent?.trim() === label
  );
}

function submitForm(container: HTMLElement): Event {
  const event = new Event("submit", { bubbles: true, cancelable: true });
  act(() => {
    form(container).dispatchEvent(event);
  });
  return event;
}

function press(target: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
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

describe("DecafTerminalQuestion", () => {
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

  it("accepts the reference props defaults and emits answers plus node events", () => {
    const node = { emit: jest.fn() };
    const onAnswered = jest.fn();
    const onCancel = jest.fn();
    const empty = renderQuestion({
      node: node as never,
      onAnswered,
      onCancel,
    });
    expect(form(empty.container)).not.toBeNull();
    expect(form(empty.container).getAttribute("aria-label")).toBe(
      en.agent.terminal.question.form
    );
    expect(form(empty.container).hasAttribute("novalidate")).toBe(true);
    expect(groups(empty.container)).toHaveLength(0);
    expect(button(empty.container, en.agent.terminal.question.submit)?.disabled).toBe(
      true
    );
    expect(button(empty.container, en.agent.terminal.question.dismiss)?.disabled).toBe(
      false
    );
    expect(form(empty.container).classList.contains("dcf-palette-dark")).toBe(
      false
    );

    const view = renderQuestion({
      questions: [{ header: "Free", question: "Anything?" }],
      node: node as never,
      onAnswered,
      onCancel,
    });
    typeInto(answerInput(view.container, 0), "answer");
    submitForm(view.container);
    expect(onAnswered).toHaveBeenCalledWith({
      answers: [{ selected: [], custom: "answer" }],
    });
    expect(node.emit).toHaveBeenCalledWith("answeredEvent", {
      answers: [{ selected: [], custom: "answer" }],
    });
    fireEvent.click(button(view.container, en.agent.terminal.question.dismiss)!);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("cancelEvent");
  });

  it("renders every question theme slot and overrides every slot", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    fireEvent.click(control(rows(view.container, 0)[0]));
    fireEvent.click(control(rows(view.container, 1)[0]));
    submitForm(view.container);

    expect(Object.keys(terminalQuestionTheme).sort()).toEqual(
      [
        "actions",
        "badge",
        "error",
        "field",
        "footer",
        "group",
        "header",
        "hint",
        "number",
        "numberAnswer",
        "option",
        "optionBody",
        "optionCheckbox",
        "optionCheckboxText",
        "optionDescription",
        "optionDescriptionIndented",
        "optionLabel",
        "optionSelected",
        "options",
        "optionsPanel",
        "prompt",
        "root",
      ].sort()
    );
    for (const [slot, classes] of Object.entries(terminalQuestionTheme)) {
      expectSlotRendered(view.container, classes);
      void slot;
    }
    expectSlotRendered(view.container, terminalQuestionTheme.optionSelected);
    expect(
      view.container.querySelector("[data-terminal-question-error]")
    ).not.toBeNull();
    expectSlotRendered(view.container, terminalQuestionTheme.error);

    expectThemeOverrideRendered<ITerminalQuestionTheme>({
      theme: terminalQuestionTheme,
      rerender: (theme) => view.rerender({ theme }),
      container: view.container,
    });
  });

  it("renders the header badge question text and flat numbered rows for single and multi select", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const first = groups(view.container)[0];
    const badge = first.querySelector(
      ".terminal-question__header > div > span"
    ) as HTMLElement;
    expect(badge?.textContent?.trim()).toBe("Deploy target");
    for (const token of badgeTheme.color.outline.light.split(" ")) {
      expect(badge.classList.contains(token)).toBe(true);
    }
    expect(badge.classList.contains("text-xs")).toBe(true);
    expect(badge.classList.contains("text-sm")).toBe(false);
    expect(
      first.querySelector(".terminal-question__prompt")?.textContent?.trim()
    ).toBe("Where should the build be deployed?");

    expect(rows(view.container, 0)).toHaveLength(2);
    expect(
      rows(view.container, 0).every(
        (row) =>
          row.querySelector("button") !== null &&
          row.querySelector('input[type="radio"]') === null
      )
    ).toBe(true);
    expect(rows(view.container, 1)).toHaveLength(2);
    expect(
      rows(view.container, 1).every(
        (row) => row.querySelector('input[type="checkbox"]') !== null
      )
    ).toBe(true);
    expect(rows(view.container, 2)).toHaveLength(0);

    const numbers = (index: number): string[] =>
      Array.from(
        groups(view.container)[index].querySelectorAll('[aria-hidden="true"]')
      )
        .map((node) => node.textContent?.trim() ?? "")
        .filter((text) => /^\d+\.$/.test(text));
    expect(numbers(0)).toEqual(["1.", "2.", "3."]);
    expect(numbers(1)).toEqual(["1.", "2.", "3."]);
    expect(numbers(2)).toEqual(["1."]);

    expect(rows(view.container, 0)[0].textContent).toContain("Staging");
    expect(rows(view.container, 0)[0].textContent).toContain(
      "Ephemeral environment"
    );

    view.rerender({ questions: [{ question: "No header?" }] });
    expect(
      groups(view.container)[0].querySelector(".terminal-question__header > div > span")
    ).toBeNull();
  });

  it("stacks each option label and full description without truncation in single and multi", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const bodyTokens = terminalQuestionTheme.optionBody.split(/\s+/);

    const single = rows(view.container, 0)[0].querySelector(
      "button"
    ) as HTMLElement;
    expect(single.classList.contains("items-start")).toBe(true);
    expect(single.classList.contains("items-center")).toBe(false);
    const singleNumber = single.querySelector(
      '[aria-hidden="true"]'
    ) as HTMLElement;
    expect(singleNumber.classList.contains("shrink-0")).toBe(true);
    const singleBody = singleNumber.nextElementSibling as HTMLElement;
    for (const token of bodyTokens) {
      expect(singleBody.classList.contains(token)).toBe(true);
    }
    const singleLabel = singleBody.querySelector(
      ".terminal-question__option-label"
    ) as HTMLElement;
    const singleDescription = singleBody.querySelector(
      ".terminal-question__option-description"
    ) as HTMLElement;
    expect(singleLabel.parentElement).toBe(singleBody);
    expect(singleDescription.parentElement).toBe(singleBody);
    expect(singleLabel.textContent?.trim()).toBe("Staging");
    expect(singleDescription.textContent?.trim()).toBe("Ephemeral environment");

    const multi = rows(view.container, 1)[0];
    const multiNumber = multi.querySelector(
      '[aria-hidden="true"]'
    ) as HTMLElement;
    const multiBody = multiNumber.nextElementSibling as HTMLElement;
    for (const token of bodyTokens) {
      expect(multiBody.classList.contains(token)).toBe(true);
    }
    const checkboxWrapper = multiBody.querySelector(
      "[data-terminal-question-checkbox]"
    ) as HTMLElement;
    const multiDescription = multiBody.querySelector(
      ".terminal-question__option-description"
    ) as HTMLElement;
    expect(checkboxWrapper.parentElement).toBe(multiBody);
    expect(multiDescription.parentElement).toBe(multiBody);
    expect(
      multiDescription.classList.contains(
        "pl-[calc(var(--dcf-control-height)*5/9+0.5rem)]"
      )
    ).toBe(true);
    const label = checkboxWrapper.querySelector("label") as HTMLElement;
    for (const token of terminalQuestionTheme.optionCheckbox.split(/\s+/)) {
      expect(label.classList.contains(token)).toBe(true);
    }
    const labelText = label.querySelector("span") as HTMLElement;
    for (const token of terminalQuestionTheme.optionCheckboxText.split(/\s+/)) {
      expect(labelText.classList.contains(token)).toBe(true);
    }

    expect(terminalQuestionTheme.optionDescription).toContain("break-words");
    expect(terminalQuestionTheme.optionLabel).toContain("break-words");
    expect(terminalQuestionTheme.root).toContain("min-w-0");
    for (const slot of Object.values(terminalQuestionTheme)) {
      expect(slot).not.toContain("truncate");
      expect(slot).not.toContain("overflow-x-hidden");
    }
    expect(singleDescription.classList.contains("truncate")).toBe(false);
    expect(singleDescription.classList.contains("break-words")).toBe(true);

    const classOf = (node: Element | null): string[] =>
      Array.from(node?.classList ?? []);
    expect(classOf(single.querySelector('[aria-hidden="true"]'))).toContain(
      "text-sm"
    );
    expect(classOf(singleLabel)).toEqual(
      expect.arrayContaining(["text-sm", "font-semibold"])
    );
    expect(classOf(singleDescription)).toContain("text-sm");
    expect(
      classOf(answerRow(view.container, 0).querySelector('[aria-hidden="true"]'))
    ).toEqual(expect.arrayContaining(["text-sm", "self-center"]));
    expect(
      classOf(view.container.querySelector(".terminal-question__hint"))
    ).toContain("text-xs");
    expect(
      classOf(view.container.querySelector(".terminal-question__header"))
    ).toEqual(expect.arrayContaining(["flex-col", "px-2"]));
  });

  it("marks the selected row and aria-pressed for single select and a checked box for multi", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const selected = terminalQuestionTheme.optionSelected.split(/\s+/);
    const inner = (): HTMLElement[] =>
      rows(view.container, 0).map(
        (row) => row.querySelector("button") as HTMLElement
      );

    expect(selected).toContain("text-primary-600!");
    expect(
      inner().every((node) => node.getAttribute("aria-pressed") === "false")
    ).toBe(true);
    expect(
      inner().every((node) =>
        selected.every((token) => !node.classList.contains(token))
      )
    ).toBe(true);

    fireEvent.click(inner()[1]);
    expect(inner()[1].getAttribute("aria-pressed")).toBe("true");
    expect(inner()[0].getAttribute("aria-pressed")).toBe("false");
    expect(selected.every((token) => inner()[1].classList.contains(token))).toBe(
      true
    );
    expect(
      selected.some((token) => inner()[0].classList.contains(token))
    ).toBe(false);

    fireEvent.click(control(rows(view.container, 1)[0]));
    const multiRow = rows(view.container, 1)[0];
    expect(selected.every((token) => multiRow.classList.contains(token))).toBe(
      true
    );
    expect(
      selected.some((token) =>
        rows(view.container, 1)[1].classList.contains(token)
      )
    ).toBe(false);
    expect(
      (
        multiRow.querySelector('input[type="checkbox"]') as HTMLInputElement
      ).checked
    ).toBe(true);
  });

  it("single-select click only selects and never submits", () => {
    const view = renderQuestion({ questions: [QUESTIONS[0]] });
    const results: TerminalQuestionResult[] = [];
    view.rerender({ onAnswered: (result) => results.push(result) });

    fireEvent.click(control(rows(view.container, 0)[0]));
    expect(
      (rows(view.container, 0)[0].querySelector("button") as HTMLElement).getAttribute(
        "aria-pressed"
      )
    ).toBe("true");
    expect(
      (rows(view.container, 0)[1].querySelector("button") as HTMLElement).getAttribute(
        "aria-pressed"
      )
    ).toBe("false");

    fireEvent.click(control(rows(view.container, 0)[1]));
    expect(
      (rows(view.container, 0)[1].querySelector("button") as HTMLElement).getAttribute(
        "aria-pressed"
      )
    ).toBe("true");
    expect(
      (rows(view.container, 0)[0].querySelector("button") as HTMLElement).getAttribute(
        "aria-pressed"
      )
    ).toBe("false");
    expect(results).toEqual([]);
  });

  it("toggles a multi-select label once from the checkbox and from the row", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const selected = terminalQuestionTheme.optionSelected.split(/\s+/);
    const isSelected = (row: HTMLElement): boolean =>
      selected.every((token) => row.classList.contains(token));

    fireEvent.click(control(rows(view.container, 1)[0]));
    expect(isSelected(rows(view.container, 1)[0])).toBe(true);
    fireEvent.click(control(rows(view.container, 1)[1]));
    expect(isSelected(rows(view.container, 1)[0])).toBe(true);
    expect(isSelected(rows(view.container, 1)[1])).toBe(true);

    fireEvent.click(
      rows(view.container, 1)[0].querySelector(
        '[aria-hidden="true"]'
      ) as HTMLElement
    );
    expect(isSelected(rows(view.container, 1)[0])).toBe(false);
    expect(isSelected(rows(view.container, 1)[1])).toBe(true);
    expect(
      (
        rows(view.container, 1)[0].querySelector(
          'input[type="checkbox"]'
        ) as HTMLInputElement
      ).checked
    ).toBe(false);

  });

  it("keeps the free-text row always present stores text per question and focuses it on row click", () => {
    const view = renderQuestion({ questions: QUESTIONS });

    for (const index of [0, 1, 2]) {
      expect(answerRow(view.container, index)).not.toBeNull();
      expect(answerInput(view.container, index).placeholder).toBe(
        "Enter your answer…"
      );
    }
    expect(terminalQuestionTheme.field).toContain("[&_input]:border-0");
    expect(
      answerRow(view.container, 0)
        .querySelector("div.terminal-question__field")
        ?.classList.contains("[&_input]:border-0")
    ).toBe(true);

    typeInto(answerInput(view.container, 0), "Custom target");
    expect(answerInput(view.container, 0).value).toBe("Custom target");
    expect(answerInput(view.container, 1).value).toBe("");

    answerRow(view.container, 0).click();
    expect(document.activeElement).toBe(answerInput(view.container, 0));
  });

  it("submits when Enter is pressed in the free-text input and moves focus with arrow keys", () => {
    const enterView = renderQuestion({
      questions: [{ header: "Token", question: "Deploy token" }],
    });
    const results: TerminalQuestionResult[] = [];
    enterView.rerender({ onAnswered: (result) => results.push(result) });
    const input = answerInput(enterView.container, 0);
    typeInto(input, "abc");
    const event = press(input, "Enter");
    expect(event.defaultPrevented).toBe(true);
    expect(results).toEqual([
      { answers: [{ selected: [], custom: "abc" }] },
    ]);

    const arrowView = renderQuestion({ questions: [QUESTIONS[0]] });
    const [first, second] = rows(arrowView.container, 0).map(
      (row) => row.querySelector("button") as HTMLButtonElement
    );
    first.focus();
    expect(press(first, "ArrowDown").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(second);
    press(second, "ArrowDown");
    expect(document.activeElement).toBe(answerInput(arrowView.container, 0));
    press(answerInput(arrowView.container, 0), "ArrowUp");
    expect(document.activeElement).toBe(second);
    press(second, "ArrowUp");
    expect(document.activeElement).toBe(first);
    expect(press(first, "ArrowUp").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(first);
  });

  it("ignores non-Enter keydowns in the free-text input without submitting", () => {
    const view = renderQuestion({
      questions: [{ header: "Token", question: "Deploy token" }],
    });
    const results: TerminalQuestionResult[] = [];
    view.rerender({ onAnswered: (result) => results.push(result) });
    const input = answerInput(view.container, 0);
    typeInto(input, "abc");
    const event = press(input, "a");
    expect(event.defaultPrevented).toBe(false);
    expect(results).toEqual([]);
  });

  it("renders the footer with hint Dismiss and Submit and emits cancel from Dismiss and Escape", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const actions = view.container.querySelector(
      '[role="group"][aria-label="Question actions"]'
    ) as HTMLElement;
    const labels = Array.from(actions.querySelectorAll("button")).map((node) =>
      node.textContent?.trim()
    );
    expect(labels).toEqual(["Dismiss", "Submit"]);
    expect(actions.classList.contains("justify-end")).toBe(true);
    expect(actions.classList.contains("ml-auto")).toBe(true);
    expect(terminalQuestionTheme.footer).toContain("flex-wrap");
    expect(terminalQuestionTheme.footer).not.toContain("justify-between");
    expect(button(view.container, "Submit")?.type).toBe("submit");
    expect(button(view.container, "Dismiss")?.type).toBe("button");
    expect(view.container.textContent).toContain(
      "Use Tab / arrow keys to choose"
    );
    expect(
      view.container.querySelector(
        'button[type="radio"], input[type="radio"]'
      )
    ).toBeNull();

    let cancellations = 0;
    view.rerender({ onCancel: () => (cancellations += 1) });
    fireEvent.click(button(view.container, "Dismiss")!);
    expect(cancellations).toBe(1);
    fireEvent.keyDown(form(view.container), { key: "Escape", bubbles: true });
    expect(cancellations).toBe(2);
  });

  it("sets invalid and emits nothing when a question is unanswered", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    const results: TerminalQuestionResult[] = [];
    view.rerender({ onAnswered: (result) => results.push(result) });

    submitForm(view.container);
    expect(
      view.container.querySelector("[data-terminal-question-error]")?.textContent
    ).toContain(en.agent.terminal.question.required);
    expect(
      view.container
        .querySelector("[data-terminal-question-error]")
        ?.getAttribute("role")
    ).toBe("alert");
    expect(results).toEqual([]);

    fireEvent.click(control(rows(view.container, 0)[0]));
    expect(
      view.container.querySelector("[data-terminal-question-error]")
    ).toBeNull();
    expect(results).toEqual([]);
  });

  it("prevents the default and emits one ordered result with the custom text trimmed", () => {
    const questions: TerminalQuestionItem[] = [
      {
        header: "Target",
        question: "Where?",
        options: [{ label: "Staging" }, { label: "Production" }],
      },
      { header: "Token", question: "Deploy token" },
    ];
    const view = renderQuestion({ questions });
    const results: TerminalQuestionResult[] = [];
    const node = { emit: jest.fn() };
    view.rerender({
      onAnswered: (result) => results.push(result),
      node: node as never,
    });

    fireEvent.click(control(rows(view.container, 0)[1]));
    typeInto(answerInput(view.container, 1), "  secret-token  ");

    const event = submitForm(view.container);
    expect(event.defaultPrevented).toBe(true);
    expect(results).toEqual([
      {
        answers: [
          { selected: ["Production"] },
          { selected: [], custom: "secret-token" },
        ],
      },
    ]);
    expect(node.emit).toHaveBeenCalledWith("answeredEvent", {
      answers: [
        { selected: ["Production"] },
        { selected: [], custom: "secret-token" },
      ],
    });
  });

  it("resets selections custom texts and invalid when the questions change", () => {
    const view = renderQuestion({ questions: QUESTIONS });
    fireEvent.click(control(rows(view.container, 0)[0]));
    typeInto(answerInput(view.container, 2), "token");
    submitForm(view.container);
    expect(
      view.container.querySelector("[data-terminal-question-error]")
    ).not.toBeNull();

    view.rerender({ questions: [{ header: "New", question: "Anything else?" }] });

    expect(
      view.container.querySelector("[data-terminal-question-error]")
    ).toBeNull();
    expect(rows(view.container, 0)).toHaveLength(0);
    expect(answerInput(view.container, 0).value).toBe("");
    submitForm(view.container);
    expect(
      view.container.querySelector("[data-terminal-question-error]")
    ).not.toBeNull();
  });

  it("renders a password field for a secret question derives ids and names from uid and blocks actions while disabled", () => {
    const view = renderQuestion({
      questions: QUESTIONS,
      uid: "question-uid",
    });
    expect(answerInput(view.container, 2).type).toBe("password");
    expect(answerInput(view.container, 2).getAttribute("autocomplete")).toBe(
      "new-password"
    );
    expect(answerInput(view.container, 0).type).toBe("text");
    expect(answerInput(view.container, 0).getAttribute("autocomplete")).toBe(
      "off"
    );

    const inspect = (container: HTMLElement) => {
      const uid = form(container).getAttribute("data-uid") ?? "";
      const ids = Array.from(
        container.querySelectorAll<HTMLElement>("[id]")
      ).map((node) => node.id);
      const refs = Array.from(
        container.querySelectorAll(
          "[for],[aria-describedby],[aria-labelledby]"
        )
      ).flatMap((node) =>
        [
          node.getAttribute("for"),
          node.getAttribute("aria-describedby"),
          node.getAttribute("aria-labelledby"),
        ]
          .filter((value): value is string => !!value)
          .flatMap((value) => value.split(/\s+/))
      );
      const names = Array.from(
        container.querySelectorAll<HTMLInputElement>("input[name]")
      ).map((input) => input.name);
      return { uid, ids, refs, names };
    };

    const inspected = inspect(view.container);
    expect(inspected.uid).toBe("question-uid");
    expect(inspected.names.length).toBeGreaterThan(0);
    expect(inspected.names.every((name) => name.startsWith("question-uid"))).toBe(
      true
    );
    expect(inspected.names).toEqual(
      expect.arrayContaining([
        "question-uid-q0-custom",
        "question-uid-q1-0",
        "question-uid-q2-custom",
      ])
    );
    expect(inspected.refs.every((id) => inspected.ids.includes(id))).toBe(true);

    const first = renderQuestion({ questions: QUESTIONS });
    const second = renderQuestion({ questions: QUESTIONS });
    const a = inspect(first.container);
    const b = inspect(second.container);
    expect(a.uid).toBeTruthy();
    expect(b.uid).toBeTruthy();
    expect(a.uid).not.toBe(b.uid);
    expect(a.uid).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(a.names.every((name) => name.startsWith(a.uid))).toBe(true);
    expect(b.names.every((name) => name.startsWith(b.uid))).toBe(true);
    expect(a.refs.every((id) => a.ids.includes(id))).toBe(true);
    expect(b.refs.every((id) => b.ids.includes(id))).toBe(true);

    const disabled = renderQuestion({
      questions: QUESTIONS,
      disabled: true,
    });
    const results: TerminalQuestionResult[] = [];
    let cancellations = 0;
    disabled.rerender({
      onAnswered: (result) => results.push(result),
      onCancel: () => (cancellations += 1),
    });
    control(rows(disabled.container, 0)[0]).dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    control(rows(disabled.container, 1)[0]).dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    expect(
      (
        rows(disabled.container, 0)[0].querySelector("button") as HTMLElement
      ).getAttribute("aria-pressed")
    ).toBe("false");
    expect(
      (
        rows(disabled.container, 1)[0].querySelector(
          'input[type="checkbox"]'
        ) as HTMLInputElement
      ).checked
    ).toBe(false);
    typeInto(answerInput(disabled.container, 0), "blocked");
    expect(answerInput(disabled.container, 0).disabled).toBe(true);
    submitForm(disabled.container);
    press(answerInput(disabled.container, 0), "Enter");
    expect(results).toEqual([]);
    button(disabled.container, "Dismiss")?.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    expect(cancellations).toBe(0);
    expect(button(disabled.container, "Submit")?.disabled).toBe(true);
    expect(answerInput(disabled.container, 0).disabled).toBe(true);
  });

  it("joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/terminal/components/terminal-question/DecafTerminalQuestion.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const view = renderQuestion({
      questions: QUESTIONS,
      className: "caller-class",
    });
    const root = (): HTMLElement => form(view.container);
    const firstUid = root().getAttribute("data-uid");
    expect(firstUid).toBeTruthy();
    expect(firstUid).toMatch(/^[a-zA-Z0-9_-]+$/);
    for (const token of terminalQuestionTheme.root.split(" ")) {
      expect(root().classList.contains(token)).toBe(true);
    }
    expect(root().classList.contains("caller-class")).toBe(true);
    view.rerender({ disabled: false });
    expect(root().getAttribute("data-uid")).toBe(firstUid);
    view.rerender({ uid: "fixed-uid" });
    expect(root().getAttribute("data-uid")).toBe("fixed-uid");

    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const dark = renderQuestion({ questions: QUESTIONS }, { media });
      expect(
        form(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(
        form(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(true);
      dark.rerender({ enableDarkMode: false });
      expect(
        form(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      dark.rerender({ enableDarkMode: true });
      expect(
        form(dark.container).classList.contains("dcf-palette-dark")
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
          <DecafTerminalQuestion questions={QUESTIONS} uid="strict-uid" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(form(strict.container)).not.toBeNull();
    expect(form(strict.container).getAttribute("data-uid")).toBe("strict-uid");
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafTerminalQuestion questions={QUESTIONS} uid="server-uid" />
      );
      expect(html).toContain('data-terminal-question="true"');
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain("data-terminal-question-group");
      expect(html).toContain('role="group"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });
});
