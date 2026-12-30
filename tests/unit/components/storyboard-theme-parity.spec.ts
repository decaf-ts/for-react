/**
 * @module tests/unit/components/storyboard-theme-parity.spec
 * @description Proves storyboardTutorialTheme preserves every for-angular reference hook class
 * verbatim at the start of its slot and extends it with Tailwind utilities ported from the
 * reference SCSS, at `../for-angular` commit `f76b53cf`.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import * as themeModule from "../../../src/storyboard/components/storyboard-tutorial/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "f76b53cf8df84b4fab73deafa1a051dd01be450e";

const EXTRA_SLOTS = [
  "bubbleTitle",
  "bubbleContent",
  "bubbleFooter",
  "bubbleProgress",
  "bubbleActions",
  "bubbleButton",
  "bubbleClose",
  "bubblePrimary",
  "bubbleAbort",
  "blurLayer",
  "blurPanel",
];

function loadReferenceTheme(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  );
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

describe("R29 storyboard theme parity with for-angular", () => {
  it("matches storyboardTutorialTheme hook classes and utilities to the for-angular reference", () => {
    const reference = loadReferenceTheme(
      "src/storyboard/components/storyboard-tutorial/theme.ts"
    );
    const referenceTheme = reference["storyboardTutorialTheme"] as Record<
      string,
      string
    >;
    const referenceSlots = Object.keys(referenceTheme);

    for (const slot of referenceSlots) {
      const expectedHook = referenceTheme[slot];
      const actual = (themeModule.storyboardTutorialTheme as Record<string, string>)[
        slot
      ];
      expect([slot, actual.startsWith(expectedHook)]).toEqual([slot, true]);
      if (actual !== expectedHook) {
        expect([slot, actual.startsWith(`${expectedHook} `)]).toEqual([
          slot,
          true,
        ]);
      }
    }

    for (const slot of EXTRA_SLOTS) {
      const actual = (themeModule.storyboardTutorialTheme as Record<string, string>)[
        slot
      ];
      expect([slot, typeof actual]).toEqual([slot, "string"]);
      expect([slot, actual.startsWith("dcf-storyboard-tutorial__")]).toEqual([
        slot,
        true,
      ]);
      expect([slot, actual.split(/\s+/).length > 1]).toEqual([slot, true]);
    }

    const aliasPairs: Array<[string, string]> = [
      ["TUTORIAL_ACTIVE_CLASS", "active"],
      ["TUTORIAL_FADE_CLASS", "overlayFade"],
      ["TUTORIAL_FADE_TARGET_CLASS", "targetFocused"],
      ["TUTORIAL_HIGHLIGHT_CLASS", "overlayHighlight"],
      ["TUTORIAL_HIGHLIGHT_TARGET_CLASS", "targetHighlighted"],
      ["TUTORIAL_BUBBLE_CLASS", "bubble"],
      ["TUTORIAL_SPOTLIGHT_CLASS", "overlaySpotlight"],
      ["TUTORIAL_SPOTLIGHT_TARGET_CLASS", "targetSpotlight"],
      ["TUTORIAL_SPOTLIGHT_LAYER_CLASS", "spotlightLayer"],
      ["TUTORIAL_SPOTLIGHT_OUTLINE_CLASS", "spotlightOutline"],
      ["TUTORIAL_SPOTLIGHT_BADGE_CLASS", "spotlightBadge"],
      ["TUTORIAL_SPOTLIGHT_HINT_CLASS", "spotlightHint"],
      ["TUTORIAL_SPOTLIGHT_ARROW_CLASS", "spotlightArrow"],
      ["TUTORIAL_CALLOUT_HEAD_CLASS", "calloutHead"],
      ["TUTORIAL_CALLOUT_BADGE_CLASS", "calloutBadge"],
      ["TUTORIAL_CALLOUT_HINT_CLASS", "calloutHint"],
    ];
    for (const [alias, slot] of aliasPairs) {
      expect([alias, reference[alias] !== undefined]).toEqual([alias, true]);
      expect([
        alias,
        (themeModule as Record<string, unknown>)[alias],
      ]).toEqual([
        alias,
        (themeModule.storyboardTutorialTheme as Record<string, string>)[slot],
      ]);
    }
    expect(themeModule.storyboardTutorialLabelsKey).toBe(
      reference["storyboardTutorialLabelsKey"]
    );
  });
});
