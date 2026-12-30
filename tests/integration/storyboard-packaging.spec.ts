/**
 * @module for-react/storyboard-packaging.spec
 * @summary SAA-2055 — built-artifact regression for the dual ESM+CJS
 * `./storyboard` export (SAA-2052).
 * @description Mirrors `scrum-packaging.spec.ts` and proves the packaged
 * contract outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./storyboard"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`;
 * - the removed `./storyboard/styles.css` subpath is not exported (the
 *   storyboard utilities ship through `@decaf-ts/for-react/styles.css`);
 * - plain-node ESM resolves `@decaf-ts/for-react/storyboard` to the ESM bundle
 *   and exposes exactly the 59 public runtime exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/storyboard/index.cjs` and
 *   exposes the same 59 exports.
 *
 * Each probe runs in a fresh process so the module cache cannot leak between
 * assertions. The built-artifact suite skips with an explicit message when
 * `lib/` has not been built.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "../..");

const CJS_STORYBOARD = path.join(ROOT, "lib/cjs/storyboard/index.cjs");
const ESM_STORYBOARD = path.join(ROOT, "lib/esm/storyboard/index.js");

const HAS_LIB = [CJS_STORYBOARD, ESM_STORYBOARD].every((file) =>
  fs.existsSync(file)
);
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/storyboard is not built; run `npm run build:prod` before this probe";

const STORYBOARD_SUBPATH = "@decaf-ts/for-react/storyboard";

const PUBLIC_EXPORTS = [
  "BubbleMessageStrategy",
  "DEFAULT_LABELS",
  "DEFAULT_TUTORIAL_DRAG_THRESHOLD",
  "DEFAULT_TUTORIAL_FOCUS",
  "DEFAULT_TUTORIAL_INPUT_LENGTH",
  "DEFAULT_TUTORIAL_MESSAGE",
  "DecafStoryboardTutorial",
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
].sort();

interface ProbeResult {
  resolved?: string;
  keys?: string[];
  constants?: Record<string, unknown>;
}

function probe(script: string, flags: string[] = []): ProbeResult {
  const stdout = execFileSync(process.execPath, [...flags, "-e", script], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env },
  });
  return JSON.parse(stdout.trim()) as ProbeResult;
}

const ESM_STORYBOARD_PROBE = `
const resolved = import.meta.resolve('${STORYBOARD_SUBPATH}');
const mod = await import('${STORYBOARD_SUBPATH}');
const constants = {
  storage: mod.TUTORIAL_STORAGE_KEY,
  active: mod.TUTORIAL_ACTIVE_CLASS,
  whitelist: mod.TUTORIAL_WHITELIST_ATTRIBUTE,
  focus: mod.DEFAULT_TUTORIAL_FOCUS,
  message: mod.DEFAULT_TUTORIAL_MESSAGE,
};
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), constants }));
`;

const CJS_STORYBOARD_PROBE = `
const resolved = require.resolve('${STORYBOARD_SUBPATH}');
const mod = require('${STORYBOARD_SUBPATH}');
const constants = {
  storage: mod.TUTORIAL_STORAGE_KEY,
  active: mod.TUTORIAL_ACTIVE_CLASS,
  whitelist: mod.TUTORIAL_WHITELIST_ATTRIBUTE,
  focus: mod.DEFAULT_TUTORIAL_FOCUS,
  message: mod.DEFAULT_TUTORIAL_MESSAGE,
};
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), constants }));
`;

const EXPECTED_CONSTANTS = {
  storage: "dcf-storyboard-tutorial",
  active: "dcf-storyboard-tutorial--active block!",
  whitelist: "data-dcf-tutorial-whitelisted",
  focus: "fade",
  message: "bubble",
};

describe("storyboard packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const storyboardExport = packageJson.exports?.["./storyboard"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./storyboard as a dual ESM+CJS export", () => {
    expect(typeof storyboardExport).toBe("object");
    expect(Array.isArray(storyboardExport)).toBe(false);

    const conditions = storyboardExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/storyboard/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/storyboard/index.js");
    expect(conditions.require?.types).toBe("./lib/types/storyboard/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/storyboard/index.cjs");
    expect(conditions.default).toBe("./lib/esm/storyboard/index.js");
  });

  it("does not export the removed ./storyboard/styles.css subpath", () => {
    expect(packageJson.exports?.["./storyboard/styles.css"]).toBeUndefined();
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./storyboard through plain-node ESM and exposes the reference exports", () => {
      const result = probe(ESM_STORYBOARD_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]storyboard[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(59);
      expect(result.constants).toEqual(EXPECTED_CONSTANTS);
    });

    it("loads ./storyboard through plain-node CJS and exposes the reference exports", () => {
      const result = probe(CJS_STORYBOARD_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]storyboard[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(59);
      expect(result.constants).toEqual(EXPECTED_CONSTANTS);
    });
  });
});
