/**
 * @module tests/unit/terminal-entry.spec
 * @description Entry contract for the R32 terminal row: inventory of folders, themes, stories
 * and READMEs, the nine runtime exports and documented types, explicit idempotent tag
 * registration, theme type-only imports, the 36-key `agent.terminal` catalog parity, the
 * terminal adapter stylesheet contract and the absence of Angular/Ionic or non-lazy xterm
 * runtime imports.
 */
import fs from "node:fs";
import path from "node:path";
import * as terminalEntry from "../../src/terminal/index";
import { RgxComponentRegistry } from "../../src/lib/engine/ComponentRegistry";

const ROOT = path.join(__dirname, "../..");
const TERMINAL = path.join(ROOT, "src/terminal");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function relative(file: string): string {
  return path.relative(ROOT, file).replace(/\\/g, "/");
}

function collectStaticImports(source: string): string[] {
  const lines = source.split(/\r?\n/);
  const statements: string[] = [];
  for (let index = 0; index < lines.length; index++) {
    if (!/^\s*import\s/.test(lines[index])) continue;
    let statement = lines[index].trim();
    let cursor = index;
    while (!statement.includes(";") && cursor + 1 < lines.length) {
      cursor++;
      statement += ` ${lines[cursor].trim()}`;
    }
    statements.push(statement);
    index = cursor;
  }
  return statements;
}

function flatten(
  value: unknown,
  prefix = "",
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const next = prefix ? `${prefix}.${key}` : key;
      if (child && typeof child === "object" && !Array.isArray(child)) {
        flatten(child, next, out);
      } else {
        out[next] = child;
      }
    }
  }
  return out;
}

const RUNTIME_NAMES = [
  "DecafTerminalApproval",
  "DecafTerminalQuestion",
  "DecafTerminalSurface",
  "DecafTerminalEmulator",
  "registerTerminalComponents",
  "terminalApprovalTheme",
  "terminalQuestionTheme",
  "terminalSurfaceTheme",
  "terminalEmulatorTheme",
];

const DOCUMENTED_TYPES = [
  "TerminalInteractionKind",
  "TerminalInteractionStatus",
  "TerminalQuestionOption",
  "TerminalQuestionItem",
  "TerminalQuestionPayload",
  "TerminalQuestionAnswer",
  "TerminalQuestionResult",
  "TerminalApprovalArguments",
  "TerminalApprovalPayload",
  "TerminalApprovalChoice",
  "TerminalApprovalTone",
  "TerminalApprovalDecision",
  "TerminalInteractionSnapshot",
  "TerminalQuestionAnswerSubmission",
  "TerminalApprovalAnswerSubmission",
  "TerminalAnswerSubmission",
  "TerminalCancelRequest",
  "TerminalEmulatorDataEvent",
  "TerminalEmulatorResizeEvent",
  "TerminalEmulatorSnapshot",
  "TerminalApprovalRow",
  "ITerminalApprovalTheme",
  "ITerminalQuestionTheme",
  "ITerminalSurfaceTheme",
  "ITerminalEmulatorTheme",
  "DecafTerminalApprovalProps",
  "DecafTerminalQuestionProps",
  "DecafTerminalSurfaceProps",
  "DecafTerminalEmulatorProps",
  "DecafTerminalEmulatorHandle",
];

const CATALOG_KEYS = [
  "agent.terminal.surface.title",
  "agent.terminal.surface.pendingOne",
  "agent.terminal.surface.pendingMany",
  "agent.terminal.surface.listLabel",
  "agent.terminal.surface.empty",
  "agent.terminal.surface.emptyHint",
  "agent.terminal.surface.approval",
  "agent.terminal.surface.question",
  "agent.terminal.surface.detailLabel",
  "agent.terminal.surface.selectPrompt",
  "agent.terminal.emulator.label",
  "agent.terminal.emulator.unavailable",
  "agent.terminal.question.form",
  "agent.terminal.question.answerPlaceholder",
  "agent.terminal.question.required",
  "agent.terminal.question.navHint",
  "agent.terminal.question.actions",
  "agent.terminal.question.dismiss",
  "agent.terminal.question.submit",
  "agent.terminal.approval.title",
  "agent.terminal.approval.pending",
  "agent.terminal.approval.unknownTool",
  "agent.terminal.approval.actions",
  "agent.terminal.approval.options",
  "agent.terminal.approval.choices",
  "agent.terminal.approval.allow",
  "agent.terminal.approval.allowHint",
  "agent.terminal.approval.always",
  "agent.terminal.approval.alwaysHint",
  "agent.terminal.approval.switchTo",
  "agent.terminal.approval.switchHint",
  "agent.terminal.approval.deny",
  "agent.terminal.approval.denyHint",
  "agent.terminal.approval.confirm",
  "agent.terminal.approval.insteadPlaceholder",
  "agent.terminal.approval.navHint",
];

describe("R32 terminal entry", () => {
  it("ships the terminal entry folders themes stories and READMEs", () => {
    const requiredFiles = [
      "src/terminal/README.md",
      "src/terminal/index.ts",
      "src/terminal/public-api.ts",
      "src/terminal/types.ts",
      "src/terminal/register-terminal.ts",
      "src/terminal/terminal.css",
      "src/terminal/xterm.d.ts",
      "src/terminal/components/terminal-approval/DecafTerminalApproval.tsx",
      "src/terminal/components/terminal-approval/theme.ts",
      "src/terminal/components/terminal-approval/README.md",
      "src/terminal/components/terminal-question/DecafTerminalQuestion.tsx",
      "src/terminal/components/terminal-question/theme.ts",
      "src/terminal/components/terminal-question/README.md",
      "src/terminal/components/terminal-surface/DecafTerminalSurface.tsx",
      "src/terminal/components/terminal-surface/theme.ts",
      "src/terminal/components/terminal-surface/README.md",
      "src/terminal/components/terminal-emulator/DecafTerminalEmulator.tsx",
      "src/terminal/components/terminal-emulator/theme.ts",
      "src/terminal/components/terminal-emulator/README.md",
      "src/terminal/components/terminal-emulator/terminal-xterm-loader.ts",
      "src/terminal/components/terminal-emulator/terminal-theme.ts",
      "src/terminal/components/terminal-emulator/terminal-cursor.ts",
      "src/terminal/components/terminal-emulator/terminal-ime.ts",
    ];
    for (const file of requiredFiles) {
      if (!fs.existsSync(path.join(ROOT, file))) {
        throw new Error(`missing terminal file: ${file}`);
      }
    }

    const storySets: Record<string, { title: string; exports: string[] }> = {
      "src/terminal/components/terminal-approval/DecafTerminalApproval.stories.tsx": {
        title: "Entries/Terminal/Approval",
        exports: [
          "Default",
          "OperationChoices",
          "WithoutAlways",
          "NoArguments",
          "Disabled",
          "LongContent",
          "DarkMode",
        ],
      },
      "src/terminal/components/terminal-question/DecafTerminalQuestion.stories.tsx": {
        title: "Entries/Terminal/Question",
        exports: [
          "Default",
          "MultiSelect",
          "LongContent",
          "FreeText",
          "Secret",
          "Disabled",
          "DarkMode",
        ],
      },
      "src/terminal/components/terminal-surface/DecafTerminalSurface.stories.tsx": {
        title: "Entries/Terminal/Surface",
        exports: [
          "Default",
          "Question",
          "MultiAndSecret",
          "Approval",
          "QueueSelection",
          "Empty",
          "DarkMode",
        ],
      },
      "src/terminal/components/terminal-emulator/DecafTerminalEmulator.stories.tsx": {
        title: "Entries/Terminal/Emulator",
        exports: [
          "Default",
          "ReadOnly",
          "CustomLimits",
          "StreamedOutput",
          "DarkMode",
        ],
      },
    };

    for (const [file, expected] of Object.entries(storySets)) {
      const source = read(file);
      const exports = [...source.matchAll(/^export const (\w+): Story/gm)].map(
        (match) => match[1]
      );
      expect(exports.sort()).toEqual([...expected.exports].sort());
      expect(source).toContain(`title: "${expected.title}"`);
    }
  });

  it("exports the nine runtime names and the documented types", () => {
    const runtime = Object.keys(terminalEntry).filter(
      (key) => key !== "__esModule"
    );
    expect(runtime.sort()).toEqual([...RUNTIME_NAMES].sort());
    expect(typeof terminalEntry.registerTerminalComponents).toBe("function");
    expect(typeof terminalEntry.DecafTerminalApproval).toBe("function");
    expect(typeof terminalEntry.DecafTerminalQuestion).toBe("function");
    expect(typeof terminalEntry.DecafTerminalSurface).toBe("function");
    expect(typeof terminalEntry.DecafTerminalEmulator).toBe("function");
    expect(typeof terminalEntry.terminalApprovalTheme).toBe("object");
    expect(typeof terminalEntry.terminalQuestionTheme).toBe("object");
    expect(typeof terminalEntry.terminalSurfaceTheme).toBe("object");
    expect(typeof terminalEntry.terminalEmulatorTheme).toBe("object");

    const publicApi = read("src/terminal/public-api.ts");
    const exportedTypes = new Set<string>();
    for (const match of publicApi.matchAll(/export\s+type\s*\{([^}]*)\}/g)) {
      for (const raw of match[1].split(",")) {
        const name = raw.replace(/\btype\s+/, "").trim();
        if (name) exportedTypes.add(name);
      }
    }
    expect([...exportedTypes].sort()).toEqual([...DOCUMENTED_TYPES].sort());

    const definitions = walk(TERMINAL)
      .filter(
        (file) =>
          /\.(ts|tsx)$/.test(file) &&
          !file.endsWith(".stories.tsx") &&
          !file.endsWith(".d.ts") &&
          !file.endsWith("public-api.ts") &&
          !file.endsWith("index.ts")
      )
      .map((file) => read(relative(file)))
      .join("\n");
    for (const name of DOCUMENTED_TYPES) {
      const pattern = new RegExp(`export\\s+(?:type|interface)\\s+${name}\\b`);
      if (!pattern.test(definitions)) {
        throw new Error(`missing declaration for ${name}`);
      }
    }
  });

  it("does not register terminal tags on import and registers all four idempotently on request", () => {
    const registrations: Array<[string, unknown]> = [
      ["ngx-decaf-terminal-approval", terminalEntry.DecafTerminalApproval],
      ["ngx-decaf-terminal-question", terminalEntry.DecafTerminalQuestion],
      ["ngx-decaf-terminal-surface", terminalEntry.DecafTerminalSurface],
      ["ngx-decaf-terminal-emulator", terminalEntry.DecafTerminalEmulator],
    ];
    for (const [tag] of registrations) {
      expect(RgxComponentRegistry.get(tag)).toBeUndefined();
    }

    terminalEntry.registerTerminalComponents();

    for (const [tag, component] of registrations) {
      const entry = RgxComponentRegistry.entry(tag);
      expect(entry.component).toBe(component);
      expect(entry.kind).toBe("display");
    }
    expect(
      RgxComponentRegistry.entries().filter((entry) =>
        entry.tag.startsWith("ngx-decaf-terminal-")
      )
    ).toHaveLength(4);

    expect(() => terminalEntry.registerTerminalComponents()).not.toThrow();
    expect(
      RgxComponentRegistry.entries().filter((entry) =>
        entry.tag.startsWith("ngx-decaf-terminal-")
      )
    ).toHaveLength(4);
  });

  it("documents the entry contracts optional peers and gotchas in the README", () => {
    const entry = read("src/terminal/README.md");
    for (const token of [
      "@xterm/xterm",
      "@xterm/addon-fit",
      "^6.0.0",
      "^0.11.0",
      "optional peer",
      "terminal-xterm-loader.ts",
      "xterm.d.ts",
      "agent.terminal.emulator.unavailable",
      "terminal/styles.css",
      "registerTerminalComponents",
      "idempotent",
      "StrictMode",
      "SSR",
      "mergeTheme",
      "dcf-palette-dark",
      "nine runtime names",
      "36",
      "agent.terminal",
      "no Angular or Ionic runtime",
      "Gotchas (do not regress)",
      "./components/terminal-approval/README.md",
      "./components/terminal-question/README.md",
      "./components/terminal-surface/README.md",
      "./components/terminal-emulator/README.md",
    ]) {
      expect(entry).toContain(token);
    }

    const componentDocs: Array<{
      file: string;
      selector: string;
      dataAttribute: string;
      catalogPrefix: string;
      extra: string[];
    }> = [
      {
        file: "src/terminal/components/terminal-approval/README.md",
        selector: "ngx-decaf-terminal-approval",
        dataAttribute: "data-terminal-approval",
        catalogPrefix: "agent.terminal.approval",
        extra: ["onDecide", "onCancel", "payload", "reason", "disabled"],
      },
      {
        file: "src/terminal/components/terminal-question/README.md",
        selector: "ngx-decaf-terminal-question",
        dataAttribute: "data-terminal-question",
        catalogPrefix: "agent.terminal.question",
        extra: ["onAnswered", "onCancel", "questions", "disabled", "secret"],
      },
      {
        file: "src/terminal/components/terminal-surface/README.md",
        selector: "ngx-decaf-terminal-surface",
        dataAttribute: "data-terminal-surface",
        catalogPrefix: "agent.terminal.surface",
        extra: [
          "onSelect",
          "onAnswer",
          "onCancel",
          "disabled",
          "DECAF-895",
          "non-array",
        ],
      },
      {
        file: "src/terminal/components/terminal-emulator/README.md",
        selector: "ngx-decaf-terminal-emulator",
        dataAttribute: "data-terminal-emulator",
        catalogPrefix: "agent.terminal.emulator",
        extra: [
          "onData",
          "onResize",
          "write",
          "reset",
          "unavailable",
          "@xterm/xterm",
          "@xterm/addon-fit",
          "^6.0.0",
          "^0.11.0",
          "optional peer",
          "terminal-xterm-loader.ts",
          "xterm.d.ts",
          "agent.terminal.emulator.unavailable",
          "lazy",
          "No substitute",
          "terminal.css",
        ],
      },
    ];

    for (const doc of componentDocs) {
      const source = read(doc.file);
      for (const token of [
        "Theme override",
        "mergeTheme",
        "dcf-palette-dark",
        "StrictMode",
        "SSR",
        "Gotchas (do not regress)",
        doc.selector,
        doc.dataAttribute,
        doc.catalogPrefix,
        ...doc.extra,
      ]) {
        expect(source).toContain(token);
      }
    }
  });

  it("terminal theme modules contain only type imports", () => {
    const themeFiles = [
      "src/terminal/components/terminal-approval/theme.ts",
      "src/terminal/components/terminal-question/theme.ts",
      "src/terminal/components/terminal-surface/theme.ts",
      "src/terminal/components/terminal-emulator/theme.ts",
    ];
    for (const file of themeFiles) {
      const source = read(file);
      const imports = source
        .split(/\r?\n/)
        .filter((line) => /^\s*import\s/.test(line));
      for (const statement of imports) {
        if (!/^\s*import\s+type\b/.test(statement)) {
          throw new Error(`non-type import in ${file}: ${statement}`);
        }
      }
      expect(source).not.toMatch(/\brequire\s*\(/);
      expect(source).not.toMatch(/\bimport\s*\(/);
    }
  });

  it("agent.terminal catalog has the same thirty-six keys in en and pt", () => {
    const en = flatten(
      JSON.parse(read("src/lib/i18n/data/en.json"))
    ) as Record<string, unknown>;
    const pt = flatten(
      JSON.parse(read("src/lib/i18n/data/pt.json"))
    ) as Record<string, unknown>;
    const enKeys = Object.keys(en)
      .filter((key) => key.startsWith("agent.terminal."))
      .sort();
    const ptKeys = Object.keys(pt)
      .filter((key) => key.startsWith("agent.terminal."))
      .sort();
    expect(enKeys).toHaveLength(36);
    expect(ptKeys).toHaveLength(36);
    expect(enKeys).toEqual([...CATALOG_KEYS].sort());
    expect(ptKeys).toEqual([...CATALOG_KEYS].sort());
    for (const key of CATALOG_KEYS) {
      expect(typeof en[key]).toBe("string");
      expect(typeof pt[key]).toBe("string");
      expect((en[key] as string).trim().length).toBeGreaterThan(0);
      expect((pt[key] as string).trim().length).toBeGreaterThan(0);
    }
  });

  it("terminal adapter stylesheet carries the xterm import cursor rules and scoped selectors", () => {
    const css = read("src/terminal/terminal.css");
    expect(css.startsWith('@import "@xterm/xterm/css/xterm.css";')).toBe(true);
    // The React root div carries the flex column theme; a display override here would break it.
    expect(css).not.toMatch(/\[data-terminal-emulator\]\s*\{[^}]*display:\s*block/);

    const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const withoutImport = withoutComments.replace(
      /^\s*@import\s+[^;]+;\s*/,
      ""
    );
    expect(withoutComments).not.toContain("ngx-decaf");
    const withoutKeyframes = withoutImport.replace(
      /@keyframes\s+[\w-]+\s*\{[\s\S]*?\n\}\s*/g,
      ""
    );

    const selectors: string[] = [];
    withoutKeyframes.replace(/([^{}]+)\{/g, (_match, selector: string) => {
      selectors.push(selector.trim());
      return "";
    });
    expect(selectors.length).toBeGreaterThan(5);
    for (const selector of selectors) {
      if (!selector.includes("[data-terminal-emulator")) {
        throw new Error(`unscoped terminal selector: ${selector}`);
      }
      if (
        selector.includes(".xterm") &&
        !selector.includes("[data-terminal-emulator-screen]")
      ) {
        throw new Error(`unscoped xterm selector: ${selector}`);
      }
    }

    for (const token of [
      "--terminal-cursor",
      "--terminal-cursor-accent",
      "--terminal-cursor-cell-background",
      "--terminal-cursor-cell-foreground",
      ".xterm-cursor-block",
      ".xterm-cursor-outline",
      ".xterm-cursor-bar",
      ".xterm-cursor-underline",
      "animation: terminal-cursor-blink",
      "@keyframes terminal-cursor-blink",
    ]) {
      expect(withoutComments).toContain(token);
    }
  });

  it("contains no Angular Ionic or non-lazy xterm runtime import", () => {
    const loaderRelative =
      "src/terminal/components/terminal-emulator/terminal-xterm-loader.ts";
    const files = walk(TERMINAL).filter((file) => /\.(ts|tsx)$/.test(file));
    const offenders: string[] = [];
    const dynamicXtermFiles: string[] = [];
    const dependencyImport =
      /@(?:angular|ionic)\/|@xterm\//;

    for (const file of files) {
      const source = read(relative(file));
      const name = relative(file);
      for (const statement of collectStaticImports(source)) {
        if (/@(?:angular|ionic)\//.test(statement)) {
          offenders.push(`${name}: ${statement}`);
        }
        if (
          /@xterm\//.test(statement) &&
          !/^import\s+type\b/.test(statement)
        ) {
          offenders.push(`${name}: non-type xterm import: ${statement}`);
        }
      }
      if (/\brequire\s*\(\s*["']@(?:xterm|angular|ionic)\//.test(source)) {
        offenders.push(`${name}: require of ${dependencyImport}`);
      }
      if (/\bimport\s*\(\s*["']@xterm\//.test(source)) {
        dynamicXtermFiles.push(name);
      }
      for (const match of source.matchAll(
        /\bimport\s*(?:\(\s*)?["']@(?:angular|ionic)\//g
      )) {
        offenders.push(`${name}: ${match[0]}`);
      }
    }

    expect(offenders).toEqual([]);
    expect(dynamicXtermFiles).toEqual([loaderRelative]);
    const loader = read(loaderRelative);
    expect(loader).toContain('import("@xterm/xterm")');
    expect(loader).toContain('import("@xterm/addon-fit")');
  });
});
