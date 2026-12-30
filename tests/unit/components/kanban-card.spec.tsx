/**
 * @module tests/unit/components/kanban-card.spec
 * @description Proves the `DecafKanbanCard` contract: props and callbacks, move buttons, translated
 * accessible label and language updates, state and theme slots, ARIA state, hidden controls in
 * read-only/disabled modes, dark palette reaction, action isolation and the decorative handle.
 */
import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import {
  DecafKanbanCard,
  type DecafKanbanCardProps,
} from "../../../src/kanban/components/kanban-card/DecafKanbanCard";
import {
  kanbanCardTheme,
  type IKanbanCardTheme,
} from "../../../src/kanban/components/kanban-card/theme";
import type {
  KanbanColumnConfig,
  KanbanConfig,
  KanbanMoveAction,
} from "../../../src/kanban";

interface Task {
  id: string;
  title: string;
  status: string;
}

const column: KanbanColumnConfig = { id: "todo", title: "To do" };
const config: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [column, { id: "done", title: "Done" }],
};
const task: Task = { id: "a", title: "A task", status: "todo" };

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

function renderCard(
  props: Partial<DecafKanbanCardProps<Task>> = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const base: DecafKanbanCardProps<Task> = {
    task,
    config,
    column,
    index: 0,
    count: 2,
    ...props,
  };
  const wrap = (next: DecafKanbanCardProps<Task>) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafKanbanCard<Task> {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafKanbanCardProps<Task>> = {}) =>
    result.rerender(wrap({ ...base, ...next }));
  return { ...result, rerender, translate };
}

function rootOf(container: HTMLElement): HTMLElement {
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

function buttonLabels(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll("button")).map(
    (button) => button.getAttribute("aria-label") ?? ""
  );
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafKanbanCard", () => {
  it("accepts the reference props and emits onCardSelected and onCardEditRequested unless disabled or readonly", () => {
    const onCardSelected = jest.fn();
    const onCardEditRequested = jest.fn();
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const { container, rerender } = renderCard({
      selected: false,
      grabbed: false,
      readOnly: false,
      disabled: false,
      showHandle: true,
      columnMoves: true,
      helpId: "help-id",
      className: "caller-class",
      uid: "custom-uid",
      locale: "en",
      refreshing: false,
      enableDarkMode: true,
      node,
      onCardSelected,
      onCardEditRequested,
      onCardKeydown: jest.fn(),
      onCardAction: jest.fn(),
      renderCard: ({ task: current }) => <em>{current.title}</em>,
    });
    expect(rootOf(container).textContent).toContain("A task");
    const card = rootOf(container);
    fireEvent.click(card);
    fireEvent.doubleClick(card);
    expect(onCardSelected).toHaveBeenCalledWith({ task, column: "todo" });
    expect(onCardEditRequested).toHaveBeenCalledWith({ task, column: "todo" });
    expect(emit).toHaveBeenCalledWith("cardSelectedEvent", {
      task,
      column: "todo",
    });
    expect(emit).toHaveBeenCalledWith("cardEditRequestedEvent", {
      task,
      column: "todo",
    });

    onCardSelected.mockClear();
    onCardEditRequested.mockClear();
    rerender({
      disabled: true,
      node: undefined,
      onCardSelected,
      onCardEditRequested,
    });
    fireEvent.click(rootOf(container));
    fireEvent.doubleClick(rootOf(container));
    expect(onCardSelected).not.toHaveBeenCalled();
    expect(onCardEditRequested).not.toHaveBeenCalled();

    rerender({
      disabled: false,
      readOnly: true,
      node: undefined,
      onCardSelected,
      onCardEditRequested,
    });
    fireEvent.click(rootOf(container));
    fireEvent.doubleClick(rootOf(container));
    expect(onCardSelected).toHaveBeenCalledTimes(1);
    expect(onCardEditRequested).not.toHaveBeenCalled();
  });

  it("renders previous and next move buttons on a multi-column board and up and down on a single-column board", () => {
    const multi = renderCard({ columnMoves: true, index: 1, count: 3 });
    expect(buttonLabels(rootOf(multi.container))).toEqual([
      "Move A task from position 2 to the previous column",
      "Move A task from position 2 to the next column",
    ]);
    multi.unmount();

    const single = renderCard({ columnMoves: false, index: 1, count: 3 });
    expect(buttonLabels(rootOf(single.container))).toEqual([
      "Move A task up from position 2",
      "Move A task down from position 2",
    ]);
  });

  it("builds the translated accessible label from the catalog and updates on language change", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderCard(
      { index: 1, count: 2, selected: true },
      { translate }
    );
    const expectedEn =
      "A task, To do, position 2 of 2, selected";
    expect(rootOf(container).getAttribute("aria-label")).toBe(expectedEn);
    act(() => {
      translate.use("pt");
    });
    expect(rootOf(container).getAttribute("aria-label")).toBe(
      "A task, To do, posição 2 de 2, selecionada"
    );
  });

  it("renders every theme slot including the selected grabbed read-only and disabled states", () => {
    const normal = renderCard().container;
    const root = rootOf(normal);
    expect(slotRendered(root, kanbanCardTheme.root)).toBe(true);
    expect(slotRendered(root, kanbanCardTheme.defaultState)).toBe(true);
    expect(slotRendered(root, kanbanCardTheme.body)).toBe(true);
    expect(slotRendered(root, kanbanCardTheme.title)).toBe(true);
    expect(slotRendered(root, kanbanCardTheme.handle)).toBe(true);
    expect(slotRendered(root, kanbanCardTheme.moveActions)).toBe(true);

    const stateRoot = (props: Partial<DecafKanbanCardProps<Task>>) =>
      rootOf(renderCard(props).container);
    expect(
      stateRoot({ selected: true }).classList.contains(
        "dcf-kanban-card--selected"
      )
    ).toBe(true);
    expect(
      stateRoot({ grabbed: true }).classList.contains("dcf-kanban-card--grabbed")
    ).toBe(true);
    expect(
      stateRoot({ readOnly: true }).classList.contains(
        "dcf-kanban-card--readonly"
      )
    ).toBe(true);
    expect(
      stateRoot({ disabled: true }).classList.contains(
        "dcf-kanban-card--disabled"
      )
    ).toBe(true);
    for (const state of ["selected", "grabbed", "readOnly", "disabled"] as const) {
      expect(
        slotRendered(
          stateRoot({ [state]: true } as Partial<DecafKanbanCardProps<Task>>),
          kanbanCardTheme[state]
        )
      ).toBe(true);
    }
  });

  it("applies exactly one border background and text colour utility per state", () => {
    const states: Array<keyof Pick<
      IKanbanCardTheme,
      "defaultState" | "selected" | "grabbed" | "readOnly" | "disabled"
    >> = ["defaultState", "selected", "grabbed", "readOnly", "disabled"];
    const widths = new Set(["border", "border-0", "border-2", "border-4", "border-8", "border-dashed", "border-solid", "border-none"]);
    for (const state of states) {
      const tokens = kanbanCardTheme[state]
        .split(/\s+/)
        .filter(
          (token) =>
            token.length > 0 && !token.includes(":") && !token.startsWith("cursor-")
        );
      const backgrounds = tokens.filter((token) => token.startsWith("bg-"));
      const texts = tokens.filter(
        (token) => token.startsWith("text-") && !token.startsWith("text-sm")
      );
      const borders = tokens.filter(
        (token) => token.startsWith("border-") && !widths.has(token)
      );
      expect([state, backgrounds.length]).toEqual([state, 1]);
      expect([state, texts.length]).toEqual([state, 1]);
      expect([state, borders.length]).toEqual([state, 1]);
    }
  });

  it("exposes selected and disabled state through aria-current and aria-disabled", () => {
    const normal = rootOf(renderCard().container);
    expect(normal.getAttribute("aria-current")).toBeNull();
    expect(normal.getAttribute("aria-disabled")).toBeNull();
    expect(normal.getAttribute("tabindex")).toBe("0");

    const selected = rootOf(renderCard({ selected: true }).container);
    expect(selected.getAttribute("aria-current")).toBe("true");
    expect(selected.getAttribute("aria-disabled")).toBeNull();

    const disabled = rootOf(renderCard({ disabled: true }).container);
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    expect(disabled.getAttribute("tabindex")).toBeNull();
    expect(disabled.getAttribute("aria-current")).toBeNull();
  });

  it("removes drag and move controls in read-only and disabled modes", () => {
    for (const mode of [{ readOnly: true }, { disabled: true }]) {
      const { container } = renderCard(mode);
      const root = rootOf(container);
      expect(root.querySelector(".dcf-kanban-card__handle")).toBeNull();
      expect(root.querySelector('[role="presentation"]')).toBeNull();
      expect(root.querySelectorAll("button")).toHaveLength(0);
    }
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderCard({}, { media });
      expect(
        rootOf(container).classList.contains("dcf-palette-dark")
      ).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(rootOf(container).classList.contains("dcf-palette-dark")).toBe(
        true
      );
      rerender({ enableDarkMode: false });
      expect(rootOf(container).classList.contains("dcf-palette-dark")).toBe(
        false
      );
      rerender({ enableDarkMode: true });
      expect(rootOf(container).classList.contains("dcf-palette-dark")).toBe(
        true
      );
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("emits onCardAction per button and never emits selection or edit even on double click", () => {
    const onCardSelected = jest.fn();
    const onCardEditRequested = jest.fn();
    const onCardAction = jest.fn();
    const emit = jest.fn();
    const { container } = renderCard({
      index: 1,
      count: 3,
      node: { emit } as unknown as IRgxNode,
      onCardSelected,
      onCardEditRequested,
      onCardAction,
    });
    const root = rootOf(container);
    const buttons = Array.from(root.querySelectorAll("button"));
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[1]);
    fireEvent.doubleClick(buttons[0]);
    expect(onCardAction).toHaveBeenNthCalledWith(1, {
      task,
      column: "todo",
      index: 1,
      action: "previous",
    });
    expect(onCardAction).toHaveBeenNthCalledWith(2, {
      task,
      column: "todo",
      index: 1,
      action: "next",
    });
    expect(emit).toHaveBeenCalledWith("cardActionEvent", {
      task,
      column: "todo",
      index: 1,
      action: "previous",
    });
    expect(onCardSelected).not.toHaveBeenCalled();
    expect(onCardEditRequested).not.toHaveBeenCalled();
  });

  it("maps every move action to its arrow icon in the theme", () => {
    const icons: Record<KanbanMoveAction, string> = {
      up: "arrow-up",
      down: "arrow-down",
      previous: "arrow-left",
      next: "arrow-right",
    };
    expect(kanbanCardTheme.moveIcons).toEqual(icons);
    const iconHrefs = (props: Partial<DecafKanbanCardProps<Task>>) =>
      Array.from(
        rootOf(renderCard(props).container).querySelectorAll("button use")
      ).map((use) => use.getAttribute("href"));
    expect(iconHrefs({ columnMoves: true })).toEqual([
      "assets/icons-sprites.svg#tabler-arrow-left",
      "assets/icons-sprites.svg#tabler-arrow-right",
    ]);
    expect(iconHrefs({ columnMoves: false })).toEqual([
      "assets/icons-sprites.svg#tabler-arrow-up",
      "assets/icons-sprites.svg#tabler-arrow-down",
    ]);
  });

  it("disables up on the first card and down on the last card and never disables previous and next", () => {
    const disabledStates = (props: Partial<DecafKanbanCardProps<Task>>) =>
      Array.from(rootOf(renderCard(props).container).querySelectorAll("button")).map(
        (button) => (button as HTMLButtonElement).disabled
      );
    expect(disabledStates({ columnMoves: false, index: 0, count: 3 })).toEqual([
      true,
      false,
    ]);
    expect(disabledStates({ columnMoves: false, index: 2, count: 3 })).toEqual([
      false,
      true,
    ]);
    expect(disabledStates({ columnMoves: true, index: 0, count: 1 })).toEqual([
      false,
      false,
    ]);
    expect(disabledStates({ columnMoves: true, index: 2, count: 3 })).toEqual([
      false,
      false,
    ]);
  });

  it("keeps the drag handle decorative with the translated tooltip and hidden from assistive technology", () => {
    const { container } = renderCard({ index: 1, count: 2 });
    const handle = rootOf(container).querySelector(
      ".dcf-kanban-card__handle"
    ) as HTMLElement;
    expect(handle).not.toBeNull();
    expect(handle.tagName).toBe("SPAN");
    expect(handle.getAttribute("aria-hidden")).toBe("true");
    expect(handle.getAttribute("role")).toBeNull();
    expect(handle.getAttribute("title")).toBe(
      "Drag A task in To do, position 2 of 2"
    );
    const svg = handle.querySelector("svg") as SVGSVGElement;
    expect(svg).not.toBeNull();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(handle.querySelector("use")?.getAttribute("href")).toBe(
      "assets/icons-sprites.svg#tabler-grip-vertical"
    );
  });
});
