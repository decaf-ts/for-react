/**
 * @module tests/unit/terminal-theme-parity.spec
 * @description Theme parity spec for the R32 terminal: the four terminal theme constants and
 * emulator constants deep-equal the for-angular reference at commit `f359ab49`
 * (`DECAF-26_newForAngular`), and every colour utility carries a `dark:` counterpart.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import * as ts from "typescript";
import { terminalApprovalTheme } from "../../src/terminal/components/terminal-approval/theme";
import { terminalQuestionTheme } from "../../src/terminal/components/terminal-question/theme";
import { terminalSurfaceTheme } from "../../src/terminal/components/terminal-surface/theme";
import {
  DEFAULT_FONT_SIZE,
  FOCUS_REPORTS,
  INPUT_GESTURES,
  TERMINAL_FONT_STACK,
  TERMINAL_LABEL_FALLBACK,
  TERMINAL_LABEL_KEY,
  TYPED_INPUT_WINDOW_MS,
  terminalEmulatorTheme,
} from "../../src/terminal/components/terminal-emulator/theme";

const REFERENCE = path.join(__dirname, "../../../for-angular");
const PINNED_COMMIT = "f359ab49";

function loadReference(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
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

describe("R32 terminal theme parity", () => {
  it("matches terminalApprovalTheme to the for-angular reference at f359ab49", () => {
    const reference = loadReference(
      "src/terminal/components/terminal-approval/theme.ts"
    );
    expect(terminalApprovalTheme).toEqual(reference["terminalApprovalTheme"]);
    expect(Object.keys(terminalApprovalTheme)).toHaveLength(23);
    expect(Object.keys(terminalApprovalTheme.tone).sort()).toEqual([
      "danger",
      "default",
      "primary",
      "warning",
    ]);
  });

  it("matches terminalQuestionTheme to the for-angular reference at f359ab49", () => {
    const reference = loadReference(
      "src/terminal/components/terminal-question/theme.ts"
    );
    expect(terminalQuestionTheme).toEqual(reference["terminalQuestionTheme"]);
    expect(Object.keys(terminalQuestionTheme)).toHaveLength(22);
  });

  it("matches terminalSurfaceTheme to the for-angular reference at f359ab49", () => {
    const reference = loadReference(
      "src/terminal/components/terminal-surface/theme.ts"
    );
    expect(terminalSurfaceTheme).toEqual(reference["terminalSurfaceTheme"]);
    expect(Object.keys(terminalSurfaceTheme)).toHaveLength(16);
  });

  it("matches terminalEmulatorTheme to the for-angular reference at f359ab49", () => {
    const reference = loadReference(
      "src/terminal/components/terminal-emulator/theme.ts"
    );
    expect(terminalEmulatorTheme).toEqual(reference["terminalEmulatorTheme"]);
    expect(Object.keys(terminalEmulatorTheme)).toHaveLength(3);
    expect(TYPED_INPUT_WINDOW_MS).toBe(reference["TYPED_INPUT_WINDOW_MS"]);
    expect(TYPED_INPUT_WINDOW_MS).toBe(250);
    expect(INPUT_GESTURES).toEqual(reference["INPUT_GESTURES"]);
    expect([...FOCUS_REPORTS].sort()).toEqual(
      [...(reference["FOCUS_REPORTS"] as ReadonlySet<string>)].sort()
    );
    expect(TERMINAL_FONT_STACK).toBe(reference["TERMINAL_FONT_STACK"]);
    expect(DEFAULT_FONT_SIZE).toBe(reference["DEFAULT_FONT_SIZE"]);
    expect(DEFAULT_FONT_SIZE).toBe(13);
    expect(TERMINAL_LABEL_KEY).toBe(reference["TERMINAL_LABEL_KEY"]);
    expect(TERMINAL_LABEL_FALLBACK).toBe(reference["TERMINAL_LABEL_FALLBACK"]);
  });

  it("terminal themes use a dark class for every colour it sets", () => {
    const colour =
      /^(text|bg|border|ring|fill|stroke|outline)-(black|white|\[|(?:gray|primary|error|warning|success|info|secondary|danger|light|dark)-\d)/;
    const strings = (value: unknown): string[] =>
      typeof value === "string"
        ? [value]
        : value && typeof value === "object"
          ? Object.values(value).flatMap(strings)
          : [];
    const themes: Record<string, unknown> = {
      terminalApprovalTheme,
      terminalQuestionTheme,
      terminalSurfaceTheme,
      terminalEmulatorTheme,
    };
    for (const [name, theme] of Object.entries(themes)) {
      for (const [slot, classes] of Object.entries(
        theme as Record<string, unknown>
      )) {
        for (const value of strings(classes)) {
          const tokens = value.split(/\s+/).filter(Boolean);
          for (const token of tokens) {
            const parts = token.split(":");
            const utility = parts.pop()!;
            const prefix = parts.join(":");
            const variants = prefix ? prefix.split(":") : [];
            if (variants.includes("dark") || !colour.test(utility)) continue;
            const category = utility.split("-")[0];
            const darkVariants = ["dark", ...variants].join(":");
            const reordered = [...variants, "dark"].join(":");
            expect({
              name,
              slot,
              token,
              dark: tokens.some(
                (candidate) =>
                  candidate.startsWith(`${darkVariants}:${category}-`) ||
                  candidate.startsWith(`${reordered}:${category}-`)
              ),
            }).toEqual({ name, slot, token, dark: true });
          }
        }
      }
    }
  });
});
