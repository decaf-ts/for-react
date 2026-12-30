/**
 * @module tests/unit/components/storyboard-contract.spec
 * @description Proves the storyboard entry contract: 59-name runtime surface without old names or
 * aliases, registration, folder layout with type-only themes, READMEs and stories, StrictMode and
 * server rendering without `window`, no `forwardRef`, theme override merging, story coverage and
 * unchanged catalogs.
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
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import * as storyboardEntry from "../../../src/storyboard";
import {
  DecafStoryboardTutorial,
  storyboardTutorialTheme,
  type StoryboardTutorialScenario,
} from "../../../src/storyboard";
import { DecafStoryboardTutorial as DirectComponent } from "../../../src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

const RUNTIME_EXPORTS = [
  "BubbleMessageStrategy",
  "DecafStoryboardTutorial",
  "DEFAULT_LABELS",
  "DEFAULT_TUTORIAL_DRAG_THRESHOLD",
  "DEFAULT_TUTORIAL_FOCUS",
  "DEFAULT_TUTORIAL_INPUT_LENGTH",
  "DEFAULT_TUTORIAL_MESSAGE",
  "FadeFocusStrategy",
  "GuideCalloutMessageStrategy",
  "HighlightFocusStrategy",
  "MAX_TUTORIAL_DURATION_MS",
  "MAX_TUTORIAL_JSON_DEPTH",
  "MAX_TUTORIAL_JSON_NODES",
  "MAX_TUTORIAL_MOUSE_BUTTON",
  "MAX_TUTORIAL_PAYLOAD_CHARS",
  "MAX_TUTORIAL_SELECTOR_LENGTH",
  "MAX_TUTORIAL_WHITELIST_ENTRIES",
  "SpotlightFocusStrategy",
  "StoryboardTutorialActionDetector",
  "StoryboardTutorialEngine",
  "StoryboardTutorialService",
  "TUTORIAL_ACTIVE_CLASS",
  "TUTORIAL_BLUR_LAYER_ATTRIBUTE",
  "TUTORIAL_BLUR_PANEL_ATTRIBUTE",
  "TUTORIAL_BUBBLE_CLASS",
  "TUTORIAL_CALLOUT_BADGE_CLASS",
  "TUTORIAL_CALLOUT_HEAD_CLASS",
  "TUTORIAL_CALLOUT_HINT_CLASS",
  "TUTORIAL_FADE_CLASS",
  "TUTORIAL_FADE_TARGET_CLASS",
  "TUTORIAL_HIGHLIGHT_CLASS",
  "TUTORIAL_HIGHLIGHT_TARGET_CLASS",
  "TUTORIAL_SPOTLIGHT_ARROW_CLASS",
  "TUTORIAL_SPOTLIGHT_BADGE_CLASS",
  "TUTORIAL_SPOTLIGHT_CLASS",
  "TUTORIAL_SPOTLIGHT_HINT_CLASS",
  "TUTORIAL_SPOTLIGHT_LAYER_CLASS",
  "TUTORIAL_SPOTLIGHT_OUTLINE_CLASS",
  "TUTORIAL_SPOTLIGHT_TARGET_CLASS",
  "TUTORIAL_STORAGE_KEY",
  "TUTORIAL_WHITELIST_ATTRIBUTE",
  "TutorialBlurExclusion",
  "createStoryboardTutorialService",
  "defaultStoryboardTutorialClock",
  "deserializeStoryboardTutorial",
  "registerStoryboardComponents",
  "resolveTutorialAction",
  "resolveTutorialCompletion",
  "serializeStoryboardTutorial",
  "storyboardTutorialLabelsKey",
  "storyboardTutorialService",
  "storyboardTutorialTheme",
  "tutorialActionHint",
  "useStoryboardTutorial",
  "useStoryboardTutorialActive",
  "useStoryboardTutorialRunning",
  "useStoryboardTutorialState",
  "useStoryboardTutorialStatus",
  "validateStoryboardTutorial",
];

const STORY_NAMES = [
  "Placements",
  "TimeoutCompletion",
  "ClickAction",
  "InputAction",
  "KeysAction",
  "DragAction",
  "MinTimeFloor",
  "CombinedCompletion",
  "RequireAction",
  "AutoStart",
  "ManualStart",
  "PersistEnabled",
  "PersistDisabled",
  "CustomFocusStrategy",
  "CustomMessageStrategy",
  "CustomLabels",
  "OutputsLifecycle",
  "ComplexWalkthrough",
  "AbortFlow",
  "DarkMode",
];

const scenario: StoryboardTutorialScenario = {
  id: "contract-scenario",
  steps: [
    { id: "one", title: "One", content: "First step" },
    { id: "two", title: "Two", final: true },
  ],
};

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

beforeEach(() => {
  sessionStorage.clear();
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("storyboard contract", () => {
  it("ships the folder pattern files type-only theme README and stories", () => {
    for (const file of [
      "src/storyboard/index.ts",
      "src/storyboard/public-api.ts",
      "src/storyboard/register-storyboard.ts",
      "src/storyboard/README.md",
      "src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.tsx",
      "src/storyboard/components/storyboard-tutorial/theme.ts",
      "src/storyboard/components/storyboard-tutorial/README.md",
      "src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.dom.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.completion.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.engine.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.focus.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.message.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.serialization.ts",
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.service.ts",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    for (const removed of [
      "src/storyboard/StoryboardTutorial.tsx",
      "src/storyboard/storyboard.store.ts",
      "src/storyboard/storyboard.engine.ts",
      "src/storyboard/storyboard.completion.ts",
      "src/storyboard/storyboard.focus.ts",
      "src/storyboard/storyboard.message.ts",
      "src/storyboard/storyboard.types.ts",
      "src/storyboard/storyboard.css",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    const themeSource = read(
      "src/storyboard/components/storyboard-tutorial/theme.ts"
    );
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("export interface IStoryboardTutorialTheme");
    expect(themeSource).toContain(
      "as const satisfies IStoryboardTutorialTheme"
    );
    expect(themeSource).toContain("export const storyboardTutorialTheme");
  });

  it("exposes the reference type contract and limit constants", () => {
    const typesSource = read(
      "src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts"
    );
    for (const marker of [
      "requireAction",
      "action?: TutorialActionDetection",
      "hintPressKey",
      "TUTORIAL_BLUR_LAYER_ATTRIBUTE",
      "TUTORIAL_BLUR_PANEL_ATTRIBUTE",
      "StoryboardTutorialTriggerOptions",
      "StoryboardTutorialSerializedStep",
      "StoryboardTutorialSerializedScenario",
      "StoryboardTutorialFocusName",
      "StoryboardTutorialMessageName",
      "MAX_TUTORIAL_SELECTOR_LENGTH",
      "MAX_TUTORIAL_WHITELIST_ENTRIES",
      "MAX_TUTORIAL_JSON_DEPTH",
      "MAX_TUTORIAL_JSON_NODES",
      "MAX_TUTORIAL_PAYLOAD_CHARS",
      "MAX_TUTORIAL_DURATION_MS",
      "MAX_TUTORIAL_MOUSE_BUTTON",
    ]) {
      expect([marker, typesSource.includes(marker)]).toEqual([marker, true]);
    }
    expect(
      (storyboardEntry as Record<string, unknown>)
        .MAX_TUTORIAL_SELECTOR_LENGTH
    ).toBe(256);
    expect(
      (storyboardEntry as Record<string, unknown>)
        .MAX_TUTORIAL_WHITELIST_ENTRIES
    ).toBe(32);
    expect(
      (storyboardEntry as Record<string, unknown>).MAX_TUTORIAL_JSON_DEPTH
    ).toBe(32);
    expect(
      (storyboardEntry as Record<string, unknown>).MAX_TUTORIAL_JSON_NODES
    ).toBe(10_000);
    expect(
      (storyboardEntry as Record<string, unknown>).MAX_TUTORIAL_PAYLOAD_CHARS
    ).toBe(262_144);
    expect(
      (storyboardEntry as Record<string, unknown>).MAX_TUTORIAL_DURATION_MS
    ).toBe(2_147_483_647);
    expect(
      (storyboardEntry as Record<string, unknown>).MAX_TUTORIAL_MOUSE_BUTTON
    ).toBe(2);
  });

  it("exports the reference runtime names plus the React service hooks and registration without old aliases", () => {
    expect(Object.keys(storyboardEntry).sort()).toEqual(
      [...RUNTIME_EXPORTS].sort()
    );
    expect(RUNTIME_EXPORTS).toHaveLength(59);
    const entry = storyboardEntry as Record<string, unknown>;
    for (const removed of [
      "StoryboardTutorial",
      `StoryboardTutorial${"Component"}`,
      "StoryboardTutorialProps",
      `StoryboardTutorial${"Store"}`,
      `createStoryboardTutorial${"Store"}`,
      `storyboardTutorial${"Store"}`,
    ]) {
      expect([removed, entry[removed]]).toEqual([removed, undefined]);
    }
    const publicApi = read("src/storyboard/public-api.ts").replace(
      /\/\*[\s\S]*?\*\//g,
      ""
    );
    expect(publicApi).not.toMatch(
      new RegExp(
        [
          `StoryboardTutorial${"Component"}`,
          `StoryboardTutorial${"Store"}`,
          `storyboardTutorial${"Store"}`,
          `createStoryboardTutorial${"Store"}`,
        ].join("|")
      )
    );
    for (const typeName of [
      "IStoryboardTutorialTheme",
      "StoryboardTutorialClock",
      "StoryboardTutorialChangeListener",
      "StoryboardTutorialSnapshot",
      "StoryboardTutorialListener",
      "PersistedStoryboardTutorialState",
      "TutorialActionContext",
      "StoryboardTutorialTriggerOptions",
      "StoryboardTutorialFocusName",
      "StoryboardTutorialMessageName",
      "StoryboardTutorialSerializedScenario",
      "StoryboardTutorialSerializedStep",
      "DecafStoryboardTutorialProps",
      "DecafStoryboardTutorialHandle",
    ]) {
      expect([typeName, publicApi.includes(typeName)]).toEqual([
        typeName,
        true,
      ]);
    }
    const indexSource = read("src/storyboard/index.ts");
    expect(indexSource).toContain('export * from "./public-api.js"');
    expect(indexSource).not.toContain("registerStoryboardComponents();");
  });

  it("registers ngx-decaf-storyboard-tutorial as display idempotently without an import side effect", () => {
    expect(
      RgxComponentRegistry.get("ngx-decaf-storyboard-tutorial")
    ).toBeUndefined();
    storyboardEntry.registerStoryboardComponents();
    const entry = RgxRenderingEngine.components(
      "ngx-decaf-storyboard-tutorial"
    );
    expect(entry.component).toBe(DirectComponent);
    expect(entry.kind).toBe("display");
    expect(() => storyboardEntry.registerStoryboardComponents()).not.toThrow();
    expect(
      RgxRenderingEngine.components("ngx-decaf-storyboard-tutorial").component
    ).toBe(DecafStoryboardTutorial);
  });

  it("renders the component under StrictMode and on the server without window and never uses forwardRef", () => {
    I18nLoader.enabled = true;
    I18nLoader.cache = { en, pt };
    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafStoryboardTutorial
            scenario={scenario}
            autoStart
            persist={false}
            uid="strict-storyboard"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(
      document.querySelector('[id="strict-storyboard"]')
    ).not.toBeNull();
    expect(
      document.querySelector(".dcf-storyboard-tutorial__overlay")
    ).not.toBeNull();
    storyboardEntry.storyboardTutorialService.abort();
    strict.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafStoryboardTutorial scenario={scenario} uid="ssr-storyboard" />
        </RgxServicesProvider>
      );
      expect(markup).toContain("dcf-storyboard-tutorial");
      expect(markup).toContain('aria-hidden="true"');
    } finally {
      if (originalWindow !== undefined)
        (globalThis as unknown as { window?: unknown }).window = originalWindow;
      if (originalDocument !== undefined)
        (globalThis as unknown as { document?: unknown }).document =
          originalDocument;
    }
    expect(
      /\bforwardRef\b/.test(
        read(
          "src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.tsx"
        ).replace(/\/\*[\s\S]*?\*\//g, "")
      )
    ).toBe(false);
  });

  it("merges the theme override into every slot with undefined restoring the defaults", () => {
    I18nLoader.enabled = true;
    I18nLoader.cache = { en, pt };
    const translate = new RgxTranslateService("en", "en");
    const view = render(
      <RgxServicesProvider translateService={translate}>
        <DecafStoryboardTutorial
          scenario={scenario}
          autoStart
          persist={false}
          uid="theme-storyboard"
        />
      </RgxServicesProvider>
    );
    try {
      expectThemeOverrideRendered({
        theme: storyboardTutorialTheme,
        container: document.body,
        rerender: (theme) => {
          view.rerender(
            <RgxServicesProvider translateService={translate}>
              <DecafStoryboardTutorial
                scenario={scenario}
                autoStart
                persist={false}
                uid="theme-storyboard"
                theme={theme}
              />
            </RgxServicesProvider>
          );
        },
      });
    } finally {
      storyboardEntry.storyboardTutorialService.abort();
      view.unmount();
    }
  });

  it("covers every placement and completion trigger with stories and a closing DarkMode entry", () => {
    const source = read(
      "src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.stories.tsx"
    );
    for (const name of STORY_NAMES) {
      expect([name, source.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }
    const positions = STORY_NAMES.map((name) =>
      source.indexOf(`export const ${name}`)
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(Math.max(...positions)).toBe(
      source.indexOf("export const DarkMode")
    );
    expect(source).toContain('"top", "bottom", "left", "right", "center"');
    expect(source).toContain("requireAction");
  });

  it("documents the entry and component contracts in the READMEs", () => {
    const entry = read("src/storyboard/README.md");
    expect(entry).toContain("DecafStoryboardTutorial");
    expect(entry).toContain("StoryboardTutorialService");
    expect(entry).toContain("registerStoryboardComponents");
    expect(entry).not.toContain("storyboard/styles.css");
    expect(entry).not.toContain("storyboard.css");
    expect(entry).toContain("Security and trust notes");
    expect(entry).toContain("Accessibility");
    const component = read(
      "src/storyboard/components/storyboard-tutorial/README.md"
    );
    expect(component).toContain("DecafStoryboardTutorial");
    expect(component).toContain("ngx-decaf-storyboard-tutorial");
    expect(component).toContain("Security and trust");
  });

  it("ships no new dependency and leaves the storyboard catalogs unchanged", () => {
    const pkg = JSON.parse(read("package.json")) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    for (const forbidden of [
      "driver.js",
      "shepherd.js",
      "intro.js",
      "@angular/core",
    ]) {
      expect([forbidden, pkg.dependencies?.[forbidden]]).toEqual([
        forbidden,
        undefined,
      ]);
      expect([forbidden, pkg.peerDependencies?.[forbidden]]).toEqual([
        forbidden,
        undefined,
      ]);
    }
    const expectedEn = {
      previous: "Previous",
      next: "Next",
      finish: "Finish",
      abort: "Skip",
      close: "Close",
      progress: "{current} / {total}",
      hint_click: "Click here",
      hint_type: "Type here",
      hint_drag: "Drag here",
      hint_press: "Press a key",
      hint_press_key: "Press {keys}",
    };
    const expectedPt = {
      previous: "Anterior",
      next: "Próximo",
      finish: "Concluir",
      abort: "Pular",
      close: "Fechar",
      progress: "{current} / {total}",
      hint_click: "Clique aqui",
      hint_type: "Digite aqui",
      hint_drag: "Arraste aqui",
      hint_press: "Pressione uma tecla",
      hint_press_key: "Pressione {keys}",
    };
    expect(en.component.storyboard_tutorial).toEqual(expectedEn);
    expect(pt.component.storyboard_tutorial).toEqual(expectedPt);
  });
});
