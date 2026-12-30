/**
 * @module tests/unit/components/kanban-contract.spec
 * @description Proves the kanban entry contract: eight-name runtime surface, registration,
 * folder layout with type-only themes, READMEs and stories, StrictMode and server rendering
 * without `window`, no `forwardRef`, theme override merging and README documentation.
 */
import React, { StrictMode } from "react";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { mergeTheme } from "../../../src/lib/utils/helpers";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as kanbanEntry from "../../../src/kanban";
import {
  DecafKanbanBoard,
  type DecafKanbanBoardProps,
  type KanbanColumnConfig,
  type KanbanConfig,
} from "../../../src/kanban";
import type { IKanbanBoardTheme } from "../../../src/kanban/components/kanban-board/theme";
import { kanbanBoardTheme } from "../../../src/kanban/components/kanban-board/theme";
import {
  DecafKanbanCard,
  type DecafKanbanCardProps,
} from "../../../src/kanban/components/kanban-card/DecafKanbanCard";
import {
  kanbanCardTheme,
  type IKanbanCardTheme,
} from "../../../src/kanban/components/kanban-card/theme";
import {
  DecafKanbanColumn,
  type DecafKanbanColumnProps,
} from "../../../src/kanban/components/kanban-column/DecafKanbanColumn";
import {
  kanbanColumnTheme,
  type IKanbanColumnTheme,
} from "../../../src/kanban/components/kanban-column/theme";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

interface Task {
  id: string;
  title: string;
  status: string;
}

const COLUMN: KanbanColumnConfig = { id: "todo", title: "To do" };
const CONFIG: KanbanConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  columns: [COLUMN],
};
const TASK: Task = { id: "a", title: "A task", status: "todo" };

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("kanban contract", () => {
  it("exports the eight runtime names plus types without the old aliases or internal helpers", () => {
    expect(Object.keys(kanbanEntry).sort()).toEqual([
      "DecafKanbanBoard",
      "DecafKanbanCard",
      "DecafKanbanColumn",
      "kanbanBoardTheme",
      "kanbanCardTheme",
      "kanbanColumnTheme",
      "kanbanConfigFromFields",
      "registerKanbanComponents",
    ]);
    const entry = kanbanEntry as Record<string, unknown>;
    for (const removed of [
      "KanbanBoard",
      "KanbanBoardComponent",
      "RgxKanban",
      "KanbanCard",
      "KanbanColumn",
      "clamp",
      "groupByStatus",
      "applyFilter",
      "applyPreview",
      "resolveMoveIndices",
      "kanbanColumnDroppableId",
      "kanbanColumnIdFromDroppableId",
      "kanbanCardDndId",
    ]) {
      expect([removed, entry[removed]]).toEqual([removed, undefined]);
    }
    const publicApi = read("src/kanban/public-api.ts");
    for (const typeName of [
      "IKanbanBoardTheme",
      "IKanbanCardTheme",
      "IKanbanColumnTheme",
      "KanbanMoveAction",
      "KanbanFilter",
      "KanbanMoveRejectionReason",
      "KanbanRetryHandler",
      "KanbanColumnConfig",
      "KanbanConfig",
      "TaskMoveEvent",
      "TaskReorderEvent",
      "KanbanSelectionEvent",
      "TaskMoveRejectedEvent",
      "KanbanCardTemplateContext",
      "KanbanColumnHeaderTemplateContext",
      "KanbanEmptyTemplateContext",
      "KanbanCardKeyboardEvent",
      "KanbanColumnDropEvent",
      "KanbanFieldMap",
      "DecafKanbanBoardProps",
      "DecafKanbanCardProps",
      "DecafKanbanColumnProps",
      "KanbanCardRenderer",
      "KanbanColumnHeaderRenderer",
      "KanbanEmptyRenderer",
    ]) {
      expect([typeName, publicApi.includes(typeName)]).toEqual([typeName, true]);
    }
    const runtimeExports =
      publicApi.match(/^export \{/gm)?.length ?? 0;
    expect(runtimeExports).toBe(8);
    const indexSource = read("src/kanban/index.ts");
    expect(indexSource).toContain('export * from "./public-api.js"');
    expect(indexSource).not.toContain("registerKanbanComponents();");
  });

  it("registers the three ngx-decaf-kanban tags as display idempotently without an import side effect", () => {
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-board")).toBeUndefined();
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-card")).toBeUndefined();
    expect(RgxComponentRegistry.get("ngx-decaf-kanban-column")).toBeUndefined();
    kanbanEntry.registerKanbanComponents();
    const board = RgxRenderingEngine.components("ngx-decaf-kanban-board");
    const card = RgxRenderingEngine.components("ngx-decaf-kanban-card");
    const column = RgxRenderingEngine.components("ngx-decaf-kanban-column");
    expect(board.component).toBe(DecafKanbanBoard);
    expect(board.kind).toBe("display");
    expect(card.component).toBe(DecafKanbanCard);
    expect(card.kind).toBe("display");
    expect(column.component).toBe(DecafKanbanColumn);
    expect(column.kind).toBe("display");
    expect(() => kanbanEntry.registerKanbanComponents()).not.toThrow();
    expect(RgxRenderingEngine.components("ngx-decaf-kanban-board").component).toBe(
      DecafKanbanBoard
    );
  });

  it("ships the folder pattern files type-only themes READMEs and stories for the three components", () => {
    for (const file of [
      "src/kanban/types.ts",
      "src/kanban/interfaces.ts",
      "src/kanban/helpers.ts",
      "src/kanban/register-kanban.ts",
      "src/kanban/public-api.ts",
      "src/kanban/index.ts",
      "src/kanban/README.md",
      "src/kanban/components/kanban-board/DecafKanbanBoard.tsx",
      "src/kanban/components/kanban-board/kanban-board.utils.ts",
      "src/kanban/components/kanban-board/theme.ts",
      "src/kanban/components/kanban-board/README.md",
      "src/kanban/components/kanban-board/DecafKanbanBoard.stories.tsx",
      "src/kanban/components/kanban-card/DecafKanbanCard.tsx",
      "src/kanban/components/kanban-card/theme.ts",
      "src/kanban/components/kanban-card/README.md",
      "src/kanban/components/kanban-card/DecafKanbanCard.stories.tsx",
      "src/kanban/components/kanban-column/DecafKanbanColumn.tsx",
      "src/kanban/components/kanban-column/theme.ts",
      "src/kanban/components/kanban-column/README.md",
      "src/kanban/components/kanban-column/DecafKanbanColumn.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    for (const removed of [
      "src/kanban/KanbanBoard.tsx",
      "src/kanban/KanbanCard.tsx",
      "src/kanban/KanbanColumn.tsx",
      "src/kanban/kanban.types.ts",
      "src/kanban/kanban.utils.ts",
      "src/kanban/kanban.css",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    const themeSources: Array<[string, string, string]> = [
      [
        "src/kanban/components/kanban-board/theme.ts",
        "IKanbanBoardTheme",
        "kanbanBoardTheme",
      ],
      [
        "src/kanban/components/kanban-card/theme.ts",
        "IKanbanCardTheme",
        "kanbanCardTheme",
      ],
      [
        "src/kanban/components/kanban-column/theme.ts",
        "IKanbanColumnTheme",
        "kanbanColumnTheme",
      ],
    ];
    for (const [file, interfaceName, constName] of themeSources) {
      const source = read(file);
      for (const line of source
        .split("\n")
        .filter((candidate) => /^\s*import\s/.test(candidate))) {
        expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
      }
      expect(source).toContain(`export interface ${interfaceName}`);
      expect(source).toContain(`as const satisfies ${interfaceName}`);
      expect(source).toContain(`export const ${constName}`);
    }
    for (const componentSource of [
      "src/kanban/components/kanban-board/DecafKanbanBoard.tsx",
      "src/kanban/components/kanban-card/DecafKanbanCard.tsx",
      "src/kanban/components/kanban-column/DecafKanbanColumn.tsx",
    ]) {
      expect(/\bforwardRef\b/.test(read(componentSource))).toBe(false);
    }
    const stories: Array<[string, string[]]> = [
      [
        "src/kanban/components/kanban-board/DecafKanbanBoard.stories.tsx",
        [
          "Default",
          "Empty",
          "ReadOnly",
          "Disabled",
          "Loading",
          "ErrorState",
          "WipLimitReached",
          "Filtered",
          "CustomTemplates",
          "CallerClasses",
          "DarkMode",
          "ThemeOverride",
        ],
      ],
      [
        "src/kanban/components/kanban-card/DecafKanbanCard.stories.tsx",
        ["Default", "States", "MoveActions", "DarkMode", "ThemeOverride"],
      ],
      [
        "src/kanban/components/kanban-column/DecafKanbanColumn.stories.tsx",
        [
          "Default",
          "OverLimit",
          "ReadOnly",
          "Templates",
          "DarkMode",
          "ThemeOverride",
        ],
      ],
    ];
    for (const [file, names] of stories) {
      const source = read(file);
      for (const name of names) {
        expect([file, name, source.includes(`export const ${name}`)]).toEqual([
          file,
          name,
          true,
        ]);
      }
    }
  });

  it("renders the three components under StrictMode and on the server without window and never uses forwardRef", () => {
    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafKanbanBoard<Task>
            items={[TASK]}
            config={CONFIG}
            instanceId="strict"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strict.container.querySelector("h2")?.textContent).toBe("To do");
    expect(strict.container.textContent).toContain("A task");
    strict.unmount();

    const strictCard = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafKanbanCard<Task>
            task={TASK}
            config={CONFIG}
            column={COLUMN}
            index={0}
            count={1}
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strictCard.container.querySelector('[role="group"]')).not.toBeNull();
    strictCard.unmount();

    const strictColumn = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafKanbanColumn<Task>
            column={COLUMN}
            config={CONFIG}
            items={[TASK]}
            instanceId="strict"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strictColumn.container.querySelector('[role="group"]')).not.toBeNull();
    strictColumn.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    let boardMarkup = "";
    let cardMarkup = "";
    let columnMarkup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      boardMarkup = renderToStaticMarkup(
        <DecafKanbanBoard<Task>
          items={[TASK]}
          config={CONFIG}
          instanceId="server"
        />
      );
      cardMarkup = renderToStaticMarkup(
        <DecafKanbanCard<Task>
          task={TASK}
          config={CONFIG}
          column={COLUMN}
          index={0}
          count={1}
        />
      );
      columnMarkup = renderToStaticMarkup(
        <DecafKanbanColumn<Task>
          column={COLUMN}
          config={CONFIG}
          items={[TASK]}
          instanceId="server"
        />
      );
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document =
        originalDocument;
    }
    expect(boardMarkup).toContain("dcf-kanban");
    expect(boardMarkup).toContain("To do");
    expect(boardMarkup).toContain("A task");
    expect(cardMarkup).toContain("dcf-kanban-card");
    expect(cardMarkup).toContain("A task");
    expect(columnMarkup).toContain("data-column-id");
    expect(columnMarkup).toContain("dcf-kanban-column");
  });

  it("merges the theme override into every slot with undefined restoring the defaults", () => {
    const board = (props: Partial<DecafKanbanBoardProps<Task>> = {}) => {
      const base: DecafKanbanBoardProps<Task> = {
        items: [TASK],
        config: CONFIG,
        instanceId: "theme",
        ...props,
      };
      const result = render(
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafKanbanBoard<Task> {...base} />
        </RgxServicesProvider>
      );
      return {
        container: result.container,
        rerender: (theme?: DecafKanbanBoardProps<Task>["theme"]) =>
          result.rerender(
            <RgxServicesProvider
              translateService={new RgxTranslateService("en", "en")}
            >
              <DecafKanbanBoard<Task> {...base} theme={theme} />
            </RgxServicesProvider>
          ),
        unmount: result.unmount,
      };
    };
    const normal = board();
    expectThemeOverrideRendered<IKanbanBoardTheme>({
      theme: mergeTheme(kanbanBoardTheme, undefined),
      rerender: (theme) => normal.rerender(theme),
      container: normal.container,
    });
    normal.unmount();

    const loading = board({ loading: true });
    expectThemeOverrideRendered<IKanbanBoardTheme>({
      theme: mergeTheme(kanbanBoardTheme, undefined),
      rerender: (theme) => loading.rerender(theme),
      container: loading.container,
    });
    loading.unmount();

    const error = board({ error: "Failed" });
    expectThemeOverrideRendered<IKanbanBoardTheme>({
      theme: mergeTheme(kanbanBoardTheme, undefined),
      rerender: (theme) => error.rerender(theme),
      container: error.container,
    });
    error.unmount();

    const empty = board({ config: { ...CONFIG, columns: [] }, items: [] });
    expectThemeOverrideRendered<IKanbanBoardTheme>({
      theme: mergeTheme(kanbanBoardTheme, undefined),
      rerender: (theme) => empty.rerender(theme),
      container: empty.container,
    });
    empty.unmount();

    const card = (props: Partial<DecafKanbanCardProps<Task>> = {}) => {
      const base: DecafKanbanCardProps<Task> = {
        task: TASK,
        config: CONFIG,
        column: COLUMN,
        index: 0,
        count: 2,
        ...props,
      };
      const result = render(
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafKanbanCard<Task> {...base} />
        </RgxServicesProvider>
      );
      return {
        container: result.container,
        rerender: (theme?: DecafKanbanCardProps<Task>["theme"]) =>
          result.rerender(
            <RgxServicesProvider
              translateService={new RgxTranslateService("en", "en")}
            >
              <DecafKanbanCard<Task> {...base} theme={theme} />
            </RgxServicesProvider>
          ),
        unmount: result.unmount,
      };
    };
    const normalCard = card();
    expectThemeOverrideRendered<IKanbanCardTheme>({
      theme: mergeTheme(kanbanCardTheme, undefined),
      rerender: (theme) => normalCard.rerender(theme),
      container: normalCard.container,
    });
    normalCard.unmount();

    const column = (props: Partial<DecafKanbanColumnProps<Task>> = {}) => {
      const base: DecafKanbanColumnProps<Task> = {
        column: COLUMN,
        config: CONFIG,
        items: [TASK],
        instanceId: "theme",
        ...props,
      };
      const result = render(
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafKanbanColumn<Task> {...base} />
        </RgxServicesProvider>
      );
      return {
        container: result.container,
        rerender: (theme?: DecafKanbanColumnProps<Task>["theme"]) =>
          result.rerender(
            <RgxServicesProvider
              translateService={new RgxTranslateService("en", "en")}
            >
              <DecafKanbanColumn<Task> {...base} theme={theme} />
            </RgxServicesProvider>
          ),
        unmount: result.unmount,
      };
    };
    // A single column render activates every slot: empty dropzone, empty state, over-limit
    // (wipLimit -1) and read-only.
    const fullColumn = column({
      column: { ...COLUMN, wipLimit: -1 },
      readOnly: true,
      items: [],
    });
    expectThemeOverrideRendered<IKanbanColumnTheme>({
      theme: mergeTheme(kanbanColumnTheme, undefined),
      rerender: (theme) => fullColumn.rerender(theme),
      container: fullColumn.container,
    });
    fullColumn.unmount();
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = read("src/kanban/README.md");
    for (const token of [
      "DecafKanbanBoard",
      "DecafKanbanCard",
      "DecafKanbanColumn",
      "registerKanbanComponents",
      "kanbanConfigFromFields",
      "Theme override",
      "Accessibility",
      "Do not regress",
      "eight",
      "component.kanban.",
    ]) {
      expect([token, entryReadme.includes(token)]).toEqual([token, true]);
    }
    const boardReadme = read(
      "src/kanban/components/kanban-board/README.md"
    );
    for (const token of [
      "Consumer API",
      "theme?",
      "renderCard",
      "renderColumnHeader",
      "renderEmpty",
      "onTaskMoved",
      "taskMovedEvent",
      "DragOverlay",
      "PointerSensor",
      "closestCorners",
      "aria-grabbed",
      "Gotchas (do not regress)",
    ]) {
      expect([token, boardReadme.includes(token)]).toEqual([token, true]);
    }
    const cardReadme = read("src/kanban/components/kanban-card/README.md");
    for (const token of [
      "Consumer API",
      "card_label",
      "drag_handle",
      "component.kanban.move_${action}",
      "columnMoves",
      "aria-grabbed",
      "Theme override",
      "Gotchas (do not regress)",
    ]) {
      expect([token, cardReadme.includes(token)]).toEqual([token, true]);
    }
    const columnReadme = read(
      "src/kanban/components/kanban-column/README.md"
    );
    for (const token of [
      "Consumer API",
      "data-column-id",
      "data-column-title",
      "column_count_limited",
      "dropzoneEmpty",
      "cdk-drop-list-dragging",
      "cardDroppedEvent",
      "Theme override",
      "Gotchas (do not regress)",
    ]) {
      expect([token, columnReadme.includes(token)]).toEqual([token, true]);
    }
  });
});
