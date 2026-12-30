/**
 * @module tests/unit/components/scrum-contract.spec
 * @description Proves the scrum entry contract: nine-name runtime surface without old names or
 * aliases, registration, folder layout with type-only themes, READMEs and stories, StrictMode and
 * server rendering without `window`, no `forwardRef`, theme override merging and README
 * documentation.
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
import * as scrumEntry from "../../../src/scrum";
import {
  DecafSprintSelector,
  DecafScrumSprintBoard,
  DecafScrumBacklog,
  sprintSelectorTheme,
  scrumSprintBoardTheme,
  scrumBacklogTheme,
  type ScrumConfig,
  type ScrumSprint,
} from "../../../src/scrum";
import type { ISprintSelectorTheme } from "../../../src/scrum/components/sprint-selector/theme";
import type { IScrumSprintBoardTheme } from "../../../src/scrum/components/scrum-sprint-board/theme";
import type { IScrumBacklogTheme } from "../../../src/scrum/components/scrum-backlog/theme";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

interface Task {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
}

const CONFIG: ScrumConfig<Task> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: [
    { id: "todo", title: "To do" },
    { id: "done", title: "Done" },
  ],
};
const TASK: Task = { id: "a", title: "A task", status: "todo", sprintId: null };
const SPRINT_TASK: Task = {
  id: "b",
  title: "Sprint task",
  status: "todo",
  sprintId: "sprint-1",
};
const SPRINTS: readonly ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint One" },
];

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

describe("scrum contract", () => {
  it("exports the nine runtime names plus types without the old names or aliases", () => {
    expect(Object.keys(scrumEntry).sort()).toEqual([
      "DecafScrumBacklog",
      "DecafScrumSprintBoard",
      "DecafSprintSelector",
      "SCRUM_BACKLOG_COLUMN_ID",
      "registerScrumComponents",
      "scrumBacklogTheme",
      "scrumSprintBoardTheme",
      "scrumSprintIdOf",
      "sprintSelectorTheme",
    ]);
    const entry = scrumEntry as Record<string, unknown>;
    const legacyNames = ["Backlog", "SprintBoard", "SprintSelector"].flatMap(
      (base) => [base, `${base}Component`]
    );
    for (const removed of legacyNames) {
      expect([removed, entry[removed]]).toEqual([removed, undefined]);
    }
    const publicApi = read("src/scrum/public-api.ts");
    for (const typeName of [
      "ISprintSelectorTheme",
      "IScrumSprintBoardTheme",
      "IScrumBacklogTheme",
      "ScrumAssignmentRejectionReason",
      "ScrumSprint",
      "ScrumConfig",
      "SprintSelectionEvent",
      "BacklogReorderEvent",
      "BacklogReorderRejectedEvent",
      "SprintAssignmentRequestedEvent",
      "SprintAssignmentRejectedEvent",
      "SprintBoardMoveEvent",
      "SprintBoardReorderEvent",
      "SprintBoardSelectionEvent",
      "SprintBoardMoveRejectedEvent",
      "DecafSprintSelectorProps",
      "DecafScrumSprintBoardProps",
      "DecafScrumBacklogProps",
    ]) {
      expect([typeName, publicApi.includes(typeName)]).toEqual([
        typeName,
        true,
      ]);
    }
    const runtimeExports = publicApi.match(/^export \{/gm)?.length ?? 0;
    expect(runtimeExports).toBe(9);
    const indexSource = read("src/scrum/index.ts");
    expect(indexSource).toContain('export * from "./public-api.js"');
    expect(indexSource).not.toContain("registerScrumComponents();");
  });

  it("registers the three ngx-decaf-scrum tags as display idempotently without an import side effect", () => {
    expect(RgxComponentRegistry.get("ngx-decaf-sprint-selector")).toBeUndefined();
    expect(
      RgxComponentRegistry.get("ngx-decaf-scrum-sprint-board")
    ).toBeUndefined();
    expect(RgxComponentRegistry.get("ngx-decaf-scrum-backlog")).toBeUndefined();
    scrumEntry.registerScrumComponents();
    const selector = RgxRenderingEngine.components(
      "ngx-decaf-sprint-selector"
    );
    const board = RgxRenderingEngine.components(
      "ngx-decaf-scrum-sprint-board"
    );
    const backlog = RgxRenderingEngine.components("ngx-decaf-scrum-backlog");
    expect(selector.component).toBe(DecafSprintSelector);
    expect(selector.kind).toBe("display");
    expect(board.component).toBe(DecafScrumSprintBoard);
    expect(board.kind).toBe("display");
    expect(backlog.component).toBe(DecafScrumBacklog);
    expect(backlog.kind).toBe("display");
    expect(() => scrumEntry.registerScrumComponents()).not.toThrow();
    expect(
      RgxRenderingEngine.components("ngx-decaf-sprint-selector").component
    ).toBe(DecafSprintSelector);
  });

  it("ships the folder pattern files type-only themes READMEs and stories for the three components", () => {
    for (const file of [
      "src/scrum/types.ts",
      "src/scrum/interfaces.ts",
      "src/scrum/helpers.ts",
      "src/scrum/constants.ts",
      "src/scrum/register-scrum.ts",
      "src/scrum/public-api.ts",
      "src/scrum/index.ts",
      "src/scrum/README.md",
      "src/scrum/components/sprint-selector/DecafSprintSelector.tsx",
      "src/scrum/components/sprint-selector/theme.ts",
      "src/scrum/components/sprint-selector/README.md",
      "src/scrum/components/sprint-selector/DecafSprintSelector.stories.tsx",
      "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx",
      "src/scrum/components/scrum-sprint-board/theme.ts",
      "src/scrum/components/scrum-sprint-board/README.md",
      "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.stories.tsx",
      "src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx",
      "src/scrum/components/scrum-backlog/theme.ts",
      "src/scrum/components/scrum-backlog/README.md",
      "src/scrum/components/scrum-backlog/DecafScrumBacklog.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    for (const removed of [
      "src/scrum/Backlog.tsx",
      "src/scrum/SprintBoard.tsx",
      "src/scrum/SprintSelector.tsx",
      "src/scrum/scrum.types.ts",
      "src/scrum/scrum.css",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    const themeSources: Array<[string, string, string]> = [
      [
        "src/scrum/components/sprint-selector/theme.ts",
        "ISprintSelectorTheme",
        "sprintSelectorTheme",
      ],
      [
        "src/scrum/components/scrum-sprint-board/theme.ts",
        "IScrumSprintBoardTheme",
        "scrumSprintBoardTheme",
      ],
      [
        "src/scrum/components/scrum-backlog/theme.ts",
        "IScrumBacklogTheme",
        "scrumBacklogTheme",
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
      "src/scrum/components/sprint-selector/DecafSprintSelector.tsx",
      "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx",
      "src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx",
    ]) {
      expect(/\bforwardRef\b/.test(read(componentSource))).toBe(false);
    }
    const stories: Array<[string, string[]]> = [
      [
        "src/scrum/components/sprint-selector/DecafSprintSelector.stories.tsx",
        ["Default", "Loading", "Empty", "Disabled", "DarkMode", "ThemeOverride"],
      ],
      [
        "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.stories.tsx",
        [
          "Default",
          "Empty",
          "Loading",
          "ErrorState",
          "ReadOnly",
          "CallerClasses",
          "DarkMode",
          "ThemeOverride",
        ],
      ],
      [
        "src/scrum/components/scrum-backlog/DecafScrumBacklog.stories.tsx",
        [
          "Default",
          "Empty",
          "Loading",
          "ErrorState",
          "ReadOnly",
          "Disabled",
          "CallerClasses",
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
          <DecafSprintSelector sprints={SPRINTS} uid="strict-selector" />
          <DecafScrumSprintBoard<Task>
            items={[TASK, SPRINT_TASK]}
            config={CONFIG}
            sprintId="sprint-1"
            instanceId="strict-board"
          />
          <DecafScrumBacklog<Task>
            items={[TASK, SPRINT_TASK]}
            config={CONFIG}
            sprints={SPRINTS}
            instanceId="strict-backlog"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strict.container.querySelector('[role="combobox"]')).not.toBeNull();
    expect(
      strict.container.querySelector("[data-sprint-id]")
    ).not.toBeNull();
    expect(
      strict.container.querySelector("[data-scrum-backlog-task-id]")
    ).not.toBeNull();
    strict.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    let selectorMarkup = "";
    let boardMarkup = "";
    let backlogMarkup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      selectorMarkup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafSprintSelector sprints={SPRINTS} uid="server-selector" />
        </RgxServicesProvider>
      );
      boardMarkup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafScrumSprintBoard<Task>
            items={[TASK, SPRINT_TASK]}
            config={CONFIG}
            sprintId="sprint-1"
            instanceId="server-board"
          />
        </RgxServicesProvider>
      );
      backlogMarkup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafScrumBacklog<Task>
            items={[TASK, SPRINT_TASK]}
            config={CONFIG}
            sprints={SPRINTS}
            instanceId="server-backlog"
          />
        </RgxServicesProvider>
      );
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document =
        originalDocument;
    }
    expect(selectorMarkup).toContain("dcf-sprint-selector");
    expect(boardMarkup).toContain("dcf-scrum-sprint-board");
    expect(boardMarkup).toContain("Sprint task");
    expect(backlogMarkup).toContain("dcf-scrum-backlog");
    expect(backlogMarkup).toContain("A task");
    for (const file of [
      "src/scrum/components/sprint-selector/DecafSprintSelector.tsx",
      "src/scrum/components/scrum-sprint-board/DecafScrumSprintBoard.tsx",
      "src/scrum/components/scrum-backlog/DecafScrumBacklog.tsx",
    ]) {
      expect(/\bforwardRef\b/.test(read(file))).toBe(false);
    }
  });

  it("merges the theme override into every slot with undefined restoring the defaults", () => {
    const selector = (theme?: React.ComponentProps<typeof DecafSprintSelector>["theme"]) => {
      const wrap = (next?: React.ComponentProps<typeof DecafSprintSelector>["theme"]) => (
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafSprintSelector
            sprints={SPRINTS}
            uid="theme-selector"
            loading
            theme={next}
          />
        </RgxServicesProvider>
      );
      const result = render(wrap(theme));
      return {
        container: result.container,
        rerender: (next?: React.ComponentProps<typeof DecafSprintSelector>["theme"]) =>
          result.rerender(wrap(next)),
        unmount: result.unmount,
      };
    };
    const selectorResult = selector();
    expectThemeOverrideRendered<ISprintSelectorTheme>({
      theme: mergeTheme(sprintSelectorTheme, undefined),
      rerender: (theme) => selectorResult.rerender(theme),
      container: selectorResult.container,
    });
    selectorResult.unmount();

    const board = (theme?: React.ComponentProps<typeof DecafScrumSprintBoard<Task>>["theme"]) => {
      const wrap = (next?: React.ComponentProps<typeof DecafScrumSprintBoard<Task>>["theme"]) => (
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafScrumSprintBoard<Task>
            items={[SPRINT_TASK]}
            config={CONFIG}
            sprintId="sprint-1"
            instanceId="theme-board"
            theme={next}
          />
        </RgxServicesProvider>
      );
      const result = render(wrap(theme));
      return {
        container: result.container,
        rerender: (next?: React.ComponentProps<typeof DecafScrumSprintBoard<Task>>["theme"]) =>
          result.rerender(wrap(next)),
        unmount: result.unmount,
      };
    };
    const boardResult = board();
    expectThemeOverrideRendered<IScrumSprintBoardTheme>({
      theme: mergeTheme(scrumSprintBoardTheme, undefined),
      rerender: (theme) => boardResult.rerender(theme),
      container: boardResult.container,
    });
    boardResult.unmount();

    const backlog = (theme?: React.ComponentProps<typeof DecafScrumBacklog<Task>>["theme"]) => {
      const wrap = (next?: React.ComponentProps<typeof DecafScrumBacklog<Task>>["theme"]) => (
        <RgxServicesProvider
          translateService={new RgxTranslateService("en", "en")}
        >
          <DecafScrumBacklog<Task>
            items={[TASK]}
            config={CONFIG}
            sprints={SPRINTS}
            instanceId="theme-backlog"
            theme={next}
          />
        </RgxServicesProvider>
      );
      const result = render(wrap(theme));
      return {
        container: result.container,
        rerender: (next?: React.ComponentProps<typeof DecafScrumBacklog<Task>>["theme"]) =>
          result.rerender(wrap(next)),
        unmount: result.unmount,
      };
    };
    const backlogResult = backlog();
    expectThemeOverrideRendered<IScrumBacklogTheme>({
      theme: mergeTheme(scrumBacklogTheme, undefined),
      rerender: (theme) => backlogResult.rerender(theme),
      container: backlogResult.container,
    });
    backlogResult.unmount();
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entryReadme = read("src/scrum/README.md");
    for (const token of [
      "DecafSprintSelector",
      "DecafScrumSprintBoard",
      "DecafScrumBacklog",
      "registerScrumComponents",
      "SCRUM_BACKLOG_COLUMN_ID",
      "scrumSprintIdOf",
      "Controlled state",
      "Accessibility",
      "Theme override",
      "Do not regress",
      "nine",
      "component.scrum.",
    ]) {
      expect([token, entryReadme.includes(token)]).toEqual([token, true]);
    }
    const selectorReadme = read(
      "src/scrum/components/sprint-selector/README.md"
    );
    for (const token of [
      "Consumer API",
      "DecafSelect",
      "onSprintSelected",
      "sprintSelectedEvent",
      "role=\"status\"",
      "theme?",
      "Theme override",
      "Do not regress",
      "controlled",
    ]) {
      expect([token, selectorReadme.includes(token)]).toEqual([token, true]);
    }
    const boardReadme = read(
      "src/scrum/components/scrum-sprint-board/README.md"
    );
    for (const token of [
      "Consumer API",
      "data-sprint-id",
      "renderCard",
      "onTaskMoved",
      "taskMovedEvent",
      "readonly",
      "Theme override",
      "Do not regress",
    ]) {
      expect([token, boardReadme.includes(token)]).toEqual([token, true]);
    }
    const backlogReadme = read(
      "src/scrum/components/scrum-backlog/README.md"
    );
    for (const token of [
      "Consumer API",
      "data-scrum-backlog-task-id",
      "assignment_name",
      "unknown-sprint",
      "renderCard",
      "Theme override",
      "Do not regress",
    ]) {
      expect([token, backlogReadme.includes(token)]).toEqual([token, true]);
    }
  });
});
