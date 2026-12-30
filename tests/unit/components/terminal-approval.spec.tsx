/**
 * @module tests/unit/components/terminal-approval.spec
 * @description Component contract for the R32 terminal approval card: folder, theme slots and
 * override, gated rows, numbered decisions, choices picker, keyboard, disabled guard, payload
 * reset, StrictMode/SSR, dark palette and node event bridge.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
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
  DecafTerminalApproval,
  type DecafTerminalApprovalProps,
} from "../../../src/terminal/components/terminal-approval/DecafTerminalApproval";
import {
  terminalApprovalTheme,
  type ITerminalApprovalTheme,
} from "../../../src/terminal/components/terminal-approval/theme";
import type {
  TerminalApprovalChoice,
  TerminalApprovalDecision,
  TerminalApprovalPayload,
} from "../../../src/terminal/types";

const originalCache = I18nLoader.cache;
const en = enCatalog as unknown as {
  agent: { terminal: { approval: Record<string, string> } };
};

const PAYLOAD: TerminalApprovalPayload = {
  toolName: "shell.exec",
  toolDescription: "Run a shell command in the workspace",
  arguments: { command: "npm run test:fast", timeout: 600 },
  reason: "Command execution requires approval",
};

const CHOICES: TerminalApprovalChoice[] = [
  { value: "auto", label: "Auto edit", icon: "edit", tone: "primary" },
  { value: "plan", label: "Plan mode" },
  { value: "yolo", label: "Bypass", tone: "warning" },
  { value: "lock", label: "Locked", tone: "danger" },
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

function renderApproval(
  props: DecafTerminalApprovalProps = {},
  options: { currentLang?: string; media?: RgxMediaService } = {}
) {
  const translate = new RgxTranslateService(options.currentLang ?? "en", "en");
  let current: DecafTerminalApprovalProps = { ...props };
  const wrap = (next: DecafTerminalApprovalProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafTerminalApproval {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafTerminalApprovalProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate };
}

function card(container: HTMLElement): HTMLElement {
  return container.querySelector("[data-terminal-approval]") as HTMLElement;
}

function button(
  container: HTMLElement,
  label: string
): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === label
  );
}

function rows(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-terminal-approval-row]")
  );
}

function options(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      "[data-terminal-approval-option]"
    )
  );
}

function insteadRow(container: HTMLElement): HTMLElement {
  return container.querySelector(
    "[data-terminal-approval-input]"
  ) as HTMLElement;
}

function insteadInput(container: HTMLElement): HTMLInputElement {
  return insteadRow(container).querySelector("input") as HTMLInputElement;
}

function choicesTrigger(container: HTMLElement): HTMLButtonElement {
  return container.querySelector(
    "[data-terminal-approval-choices] button"
  ) as HTMLButtonElement;
}

function choicesItems(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    container.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')
  );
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

describe("DecafTerminalApproval", () => {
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

  it("accepts the reference props defaults and emits decisions plus node events", () => {
    const node = { emit: jest.fn() };
    const onDecide = jest.fn();
    const onCancel = jest.fn();
    const view = renderApproval({
      node: node as never,
      onDecide,
      onCancel,
    });
    const root = card(view.container);
    expect(root).not.toBeNull();
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe(
      en.agent.terminal.approval.title
    );
    expect(root.textContent).toContain(
      en.agent.terminal.approval.unknownTool
    );
    expect(rows(view.container)).toHaveLength(1);
    expect(insteadInput(view.container).placeholder).toBe(
      en.agent.terminal.approval.insteadPlaceholder
    );
    expect(insteadInput(view.container).disabled).toBe(false);
    expect(button(view.container, en.agent.terminal.approval.confirm)?.disabled).toBe(
      false
    );
    expect(root.classList.contains("dcf-palette-dark")).toBe(false);

    fireEvent.click(options(view.container)[0]);
    fireEvent.click(button(view.container, en.agent.terminal.approval.confirm)!);
    expect(onDecide).toHaveBeenCalledWith({ approved: true });
    expect(node.emit).toHaveBeenCalledWith("decideEvent", { approved: true });

    fireEvent.keyDown(root, { key: "Escape", bubbles: true });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.emit).toHaveBeenCalledWith("cancelEvent");
  });

  it("renders every approval theme slot and overrides every slot", () => {
    const view = renderApproval({ payload: { ...PAYLOAD, choices: CHOICES } });
    fireEvent.click(choicesTrigger(view.container));

    expect(Object.keys(terminalApprovalTheme).sort()).toEqual(
      [
        "actions",
        "arguments",
        "block",
        "blockLine",
        "blockMuted",
        "field",
        "footer",
        "hint",
        "choiceItem",
        "number",
        "option",
        "optionDescription",
        "optionLabel",
        "optionSelected",
        "options",
        "panel",
        "prompt",
        "root",
        "select",
        "status",
        "title",
        "tone",
        "trigger",
      ].sort()
    );
    expect(Object.keys(terminalApprovalTheme.tone).sort()).toEqual([
      "danger",
      "default",
      "primary",
      "warning",
    ]);
    for (const [slot, classes] of Object.entries(terminalApprovalTheme)) {
      if (slot === "tone") continue;
      expectSlotRendered(view.container, classes as string);
    }
    expectSlotRendered(view.container, terminalApprovalTheme.optionSelected);
    for (const tone of Object.values(terminalApprovalTheme.tone)) {
      expectSlotRendered(view.container, tone);
    }

    expectThemeOverrideRendered<ITerminalApprovalTheme>({
      theme: terminalApprovalTheme,
      rerender: (theme) => view.rerender({ theme }),
      container: view.container,
    });
  });

  it("renders the title status and command block with the $ prefix and unknown tool fallback", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const root = card(view.container);

    expect(root.querySelector("h3")?.textContent?.trim()).toBe(
      en.agent.terminal.approval.title
    );
    expect(root.getAttribute("aria-label")).toBe(
      en.agent.terminal.approval.title
    );
    expect(
      root.querySelector('[role="status"]')?.textContent?.trim()
    ).toBe(en.agent.terminal.approval.pending);
    const command = view.container.querySelector(
      "[data-terminal-approval-command]"
    ) as HTMLElement;
    expect(command.textContent?.trim()).toBe("$ npm run test:fast");
    expect(command.querySelector("span")?.textContent).toBe("$ ");
    expect(
      view.container
        .querySelector("[data-terminal-approval-arguments]")
        ?.textContent?.trim()
    ).toBe(JSON.stringify(PAYLOAD.arguments, null, 2));
    expect(rows(view.container)).toHaveLength(3);

    view.rerender({ payload: { toolName: "" } });
    expect(card(view.container).textContent).toContain(
      en.agent.terminal.approval.unknownTool
    );
    expect(rows(view.container)).toHaveLength(1);
    expect(
      view.container.querySelector("[data-terminal-approval-command]")
    ).toBeNull();
    expect(
      view.container.querySelector("[data-terminal-approval-arguments]")
    ).toBeNull();
  });

  it("gates the description reason and arguments rows and lets the host reason override", () => {
    const view = renderApproval({ payload: { toolName: "shell.exec" } });
    expect(rows(view.container)).toHaveLength(1);
    expect(card(view.container).textContent).toContain("shell.exec");

    view.rerender({
      payload: { toolName: "shell.exec", toolDescription: "Run a shell command" },
    });
    expect(rows(view.container)).toHaveLength(2);
    expect(card(view.container).textContent).toContain("Run a shell command");

    view.rerender({
      payload: { toolName: "shell.exec", arguments: { command: "ls" } },
    });
    expect(rows(view.container)).toHaveLength(1);
    expect(
      view.container
        .querySelector("[data-terminal-approval-command]")
        ?.textContent?.trim()
    ).toBe("$ ls");
    expect(
      view.container.querySelector("[data-terminal-approval-arguments]")
    ).not.toBeNull();

    view.rerender({
      payload: { toolName: "shell.exec", arguments: {} },
    });
    expect(rows(view.container)).toHaveLength(1);
    expect(
      view.container.querySelector("[data-terminal-approval-arguments]")
    ).toBeNull();

    const withReason = renderApproval({
      payload: PAYLOAD,
      reason: "Host supplied reason",
    });
    expect(card(withReason.container).textContent).toContain(
      "Host supplied reason"
    );
    expect(card(withReason.container).textContent).not.toContain(
      "Command execution requires approval"
    );
  });

  it("renders the numbered rows without choices and hides the always row when disableAlways", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const labels = options(view.container).map((row) =>
      row
        .querySelector(".terminal-approval__option-label")
        ?.textContent?.trim()
    );
    expect(labels).toEqual([
      "Allow",
      "Always allow this command",
      "Deny",
    ]);
    expect(
      options(view.container).map((row) =>
        row.querySelector('[aria-hidden="true"]')?.textContent?.trim()
      )
    ).toEqual(["1.", "2.", "3."]);
    expect(
      insteadRow(view.container)
        .querySelector('[aria-hidden="true"]')
        ?.textContent?.trim()
    ).toBe("4.");
    expect(insteadInput(view.container).placeholder).toBe(
      "Tell the model what to do instead…"
    );
    expect(
      view.container.querySelector("[data-terminal-approval-choices]")
    ).toBeNull();
    expect(view.container.querySelector('[role="menu"]')).toBeNull();

    const plain = renderApproval({
      payload: { ...PAYLOAD, disableAlways: true },
    });
    expect(options(plain.container)).toHaveLength(2);
    expect(plain.container.textContent).not.toContain("Always allow");
    const numbers = (container: HTMLElement): string[] =>
      [...options(container), insteadRow(container)].map(
        (row) =>
          row.querySelector('[aria-hidden="true"]')?.textContent?.trim() ?? ""
      );
    expect(numbers(plain.container)).toEqual(["1.", "2.", "3."]);

    const withChoices = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES, disableAlways: true },
    });
    expect(numbers(withChoices.container)).toEqual(["1.", "2.", "3.", "4."]);

    const standard = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES },
    });
    expect(numbers(standard.container)).toEqual([
      "1.",
      "2.",
      "3.",
      "4.",
      "5.",
    ]);
  });

  it("renders the choices row with the choices dropdown and choicesLabel override", () => {
    const view = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES },
    });
    expect(options(view.container)).toHaveLength(4);
    expect(options(view.container)[2].textContent).toContain(
      "Allow and switch to"
    );
    expect(
      options(view.container).map((row) =>
        row.querySelector('[aria-hidden="true"]')?.textContent?.trim()
      )
    ).toEqual(["1.", "2.", "3.", "4."]);
    expect(
      insteadRow(view.container)
        .querySelector('[aria-hidden="true"]')
        ?.textContent?.trim()
    ).toBe("5.");
    expect(choicesTrigger(view.container).textContent).toContain("Auto edit");
    expect(
      choicesTrigger(view.container).getAttribute("aria-haspopup")
    ).toBe("menu");
    expect(
      choicesTrigger(view.container).getAttribute("aria-expanded")
    ).toBe("false");
    expect(choicesItems(view.container)).toHaveLength(0);

    const custom = renderApproval({
      payload: {
        ...PAYLOAD,
        choices: CHOICES,
        choicesLabel: "Allow and use",
      },
    });
    expect(custom.container.textContent).toContain("Allow and use");
    expect(custom.container.textContent).not.toContain("Allow and switch to");

    const standard = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES },
    });
    expect(standard.container.textContent).toContain("Allow and switch to");

    const none = renderApproval({
      payload: { ...PAYLOAD, choicesLabel: "Allow and use" },
    });
    expect(
      none.container.querySelector("[data-terminal-approval-choices]")
    ).toBeNull();
    expect(none.container.textContent).not.toContain("Allow and use");
  });

  it("opens the choices menu picks a choice and selects its row", () => {
    const view = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES, defaultChoice: "plan" },
    });
    expect(choicesTrigger(view.container).textContent).toContain("Plan mode");

    fireEvent.click(choicesTrigger(view.container));
    expect(
      choicesTrigger(view.container).getAttribute("aria-expanded")
    ).toBe("true");
    expect(options(view.container)[2].getAttribute("aria-checked")).toBe(
      "true"
    );
    expect(
      choicesItems(view.container).map((item) =>
        item.getAttribute("aria-checked")
      )
    ).toEqual(["false", "true", "false", "false"]);

    fireEvent.click(choicesItems(view.container)[2]);
    expect(choicesTrigger(view.container).textContent).toContain("Bypass");
    expect(
      choicesTrigger(view.container).getAttribute("aria-expanded")
    ).toBe("false");
    expect(options(view.container)[2].getAttribute("aria-checked")).toBe(
      "true"
    );
  });

  it("selects Deny by default and maps every row to its decision on Confirm", () => {
    const view = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES },
    });
    const selected = terminalApprovalTheme.optionSelected.split(/\s+/);
    const isMarked = (row: HTMLElement): boolean =>
      selected.every((token) => row.classList.contains(token));
    const decisions: TerminalApprovalDecision[] = [];
    const node = { emit: jest.fn() };
    view.rerender({ node: node as never, onDecide: (d) => decisions.push(d) });

    expect(options(view.container).map((row) => row.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
      "false",
      "true",
    ]);
    expect(options(view.container).map(isMarked)).toEqual([
      false,
      false,
      false,
      true,
    ]);

    fireEvent.click(button(view.container, "Confirm")!);
    fireEvent.click(options(view.container)[0]);
    fireEvent.click(button(view.container, "Confirm")!);
    fireEvent.click(options(view.container)[1]);
    fireEvent.click(button(view.container, "Confirm")!);
    fireEvent.click(choicesTrigger(view.container));
    fireEvent.click(choicesItems(view.container)[3]);
    fireEvent.click(button(view.container, "Confirm")!);
    fireEvent.click(insteadRow(view.container));
    fireEvent.change(insteadInput(view.container), {
      target: { value: "  use pnpm  " },
    });
    fireEvent.click(button(view.container, "Confirm")!);

    expect(decisions).toEqual([
      { approved: false },
      { approved: true },
      { approved: true, always: true },
      { approved: true, choice: "lock" },
      { approved: false, instead: "use pnpm" },
    ]);
    expect(node.emit).toHaveBeenCalledWith("decideEvent", {
      approved: false,
      instead: "use pnpm",
    });
  });

  it("emits a plain deny when the free-text row is selected but blank", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const decisions: TerminalApprovalDecision[] = [];
    view.rerender({ onDecide: (decision) => decisions.push(decision) });

    fireEvent.change(insteadInput(view.container), {
      target: { value: "   " },
    });
    const selected = terminalApprovalTheme.optionSelected.split(/\s+/);
    expect(
      selected.every((token) =>
        insteadRow(view.container).classList.contains(token)
      )
    ).toBe(true);
    fireEvent.click(button(view.container, "Confirm")!);

    expect(decisions).toEqual([{ approved: false }]);
  });

  it("confirms with Enter on a row and the free-text input while Space only selects", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const decisions: TerminalApprovalDecision[] = [];
    view.rerender({ onDecide: (decision) => decisions.push(decision) });

    fireEvent.keyDown(options(view.container)[0], {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    expect(options(view.container)[0].getAttribute("aria-checked")).toBe(
      "true"
    );
    expect(decisions).toEqual([]);

    fireEvent.keyDown(options(view.container)[1], {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    expect(decisions).toEqual([{ approved: true, always: true }]);

    fireEvent.change(insteadInput(view.container), {
      target: { value: "other" },
    });
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    insteadInput(view.container).dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(decisions).toEqual([
      { approved: true, always: true },
      { approved: false, instead: "other" },
    ]);
  });

  it("ignores non-Enter keydowns on the free-text input without confirming", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const decisions: TerminalApprovalDecision[] = [];
    view.rerender({ onDecide: (decision) => decisions.push(decision) });

    fireEvent.change(insteadInput(view.container), {
      target: { value: "other" },
    });
    const event = new KeyboardEvent("keydown", {
      key: "a",
      bubbles: true,
      cancelable: true,
    });
    insteadInput(view.container).dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(decisions).toEqual([]);
  });

  it("moves focus between rows with arrow keys and focuses the input on row click", () => {
    const view = renderApproval({ payload: PAYLOAD });
    const press = (target: HTMLElement, key: string): void => {
      fireEvent.keyDown(target, { key, bubbles: true, cancelable: true });
    };
    const [allow, always, deny] = options(view.container);

    allow.focus();
    press(allow, "ArrowDown");
    expect(document.activeElement).toBe(always);
    press(always, "ArrowUp");
    expect(document.activeElement).toBe(allow);
    deny.focus();
    press(deny, "ArrowDown");
    expect(document.activeElement).toBe(insteadInput(view.container));

    deny.focus();
    fireEvent.click(insteadRow(view.container));
    expect(document.activeElement).toBe(insteadInput(view.container));
  });

  it("emits cancel from Escape only and blocks every action while disabled", () => {
    const view = renderApproval({ payload: PAYLOAD });
    let cancellations = 0;
    view.rerender({ onCancel: () => (cancellations += 1) });

    fireEvent.keyDown(card(view.container), {
      key: "Enter",
      bubbles: true,
    });
    expect(cancellations).toBe(0);
    fireEvent.keyDown(card(view.container), {
      key: "Escape",
      bubbles: true,
    });
    expect(cancellations).toBe(1);

    const disabled = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES },
      disabled: true,
    });
    const decisions: TerminalApprovalDecision[] = [];
    let disabledCancels = 0;
    disabled.rerender({
      onDecide: (decision) => decisions.push(decision),
      onCancel: () => (disabledCancels += 1),
    });

    fireEvent.click(options(disabled.container)[0]);
    expect(options(disabled.container)[0].getAttribute("aria-checked")).toBe(
      "false"
    );
    button(disabled.container, "Confirm")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    card(disabled.container).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );

    expect(decisions).toEqual([]);
    expect(disabledCancels).toBe(0);
    expect(button(disabled.container, "Confirm")?.disabled).toBe(true);
    expect(choicesTrigger(disabled.container).disabled).toBe(true);
    expect(insteadInput(disabled.container).disabled).toBe(true);
  });

  it("resets the choice free text and choice selection when the payload changes", async () => {
    const view = renderApproval({
      payload: { ...PAYLOAD, choices: CHOICES, defaultChoice: "lock" },
    });
    expect(choicesTrigger(view.container).textContent).toContain("Locked");
    fireEvent.click(options(view.container)[0]);
    fireEvent.change(insteadInput(view.container), {
      target: { value: "text" },
    });

    view.rerender({ payload: { ...PAYLOAD, choices: CHOICES } });
    await waitFor(() => {
      expect(choicesTrigger(view.container).textContent).toContain(
        "Auto edit"
      );
    });

    expect(options(view.container)[3].getAttribute("aria-checked")).toBe(
      "true"
    );
    expect(insteadInput(view.container).value).toBe("");
  });

  it("joins the root classes with className sets a stable uid follows the dark palette and renders under StrictMode and SSR", async () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../../../src/terminal/components/terminal-approval/DecafTerminalApproval.tsx"
      ),
      "utf8"
    );
    expect(/\bforwardRef\b/.test(source)).toBe(false);
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");

    const view = renderApproval({
      payload: PAYLOAD,
      className: "caller-class",
    });
    const root = (): HTMLElement => card(view.container);
    const firstUid = root().getAttribute("data-uid");
    expect(firstUid).toBeTruthy();
    expect(firstUid).toMatch(/^[a-zA-Z0-9_-]+$/);
    for (const token of terminalApprovalTheme.root.split(" ")) {
      expect(root().classList.contains(token)).toBe(true);
    }
    expect(root().classList.contains("caller-class")).toBe(true);
    view.rerender({ reason: "Changed" });
    expect(root().getAttribute("data-uid")).toBe(firstUid);
    view.rerender({ uid: "fixed-uid" });
    expect(root().getAttribute("data-uid")).toBe("fixed-uid");

    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const dark = renderApproval({ payload: PAYLOAD }, { media });
      expect(
        card(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(
        card(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(true);
      dark.rerender({ enableDarkMode: false });
      expect(
        card(dark.container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      dark.rerender({ enableDarkMode: true });
      expect(
        card(dark.container).classList.contains("dcf-palette-dark")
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
          <DecafTerminalApproval payload={PAYLOAD} uid="strict-uid" />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(card(strict.container)).not.toBeNull();
    expect(card(strict.container).getAttribute("data-uid")).toBe("strict-uid");
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <DecafTerminalApproval payload={PAYLOAD} uid="server-uid" />
      );
      expect(html).toContain('data-terminal-approval="true"');
      expect(html).toContain('data-uid="server-uid"');
      expect(html).toContain('role="group"');
      expect(html).toContain("data-terminal-approval-option");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });
});
