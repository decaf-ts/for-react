/**
 * @module for-react/terminal-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./terminal` export (DECAF-895 / R32).
 * @description Mirrors `calendar-packaging.spec.ts` and proves the packaged contract
 * outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./terminal"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`, and
 *   `exports["./terminal/styles.css"]` maps to the bundled stylesheet;
 * - plain-node ESM resolves `@decaf-ts/for-react/terminal` to the ESM bundle and
 *   exposes exactly the nine runtime exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/terminal/index.cjs` and
 *   exposes the same nine exports;
 * - importing the terminal entry never resolves `@xterm/xterm` or `@xterm/addon-fit`
 *   nor any Angular package in either format;
 * - requiring/importing the package root never loads the terminal module and never
 *   exposes the terminal surface.
 *
 * Each probe runs in a fresh process so the module cache cannot leak between
 * assertions. The built-artifact suite skips with an explicit message when `lib/`
 * has not been built.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "../..");

const CJS_ROOT = path.join(ROOT, "lib/cjs/index.cjs");
const ESM_ROOT = path.join(ROOT, "lib/esm/index.js");
const CJS_TERMINAL = path.join(ROOT, "lib/cjs/terminal/index.cjs");
const ESM_TERMINAL = path.join(ROOT, "lib/esm/terminal/index.js");

const HAS_LIB = [CJS_ROOT, ESM_ROOT, CJS_TERMINAL, ESM_TERMINAL].every(
  (file) => fs.existsSync(file)
);
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/ is not built; run `npm run build:prod` before this probe";

const TERMINAL_SUBPATH = "@decaf-ts/for-react/terminal";

const VENDOR_SPECIFIER = /^(@xterm\/|@angular\/)/;
const VENDOR_CACHE = /[\\/]node_modules[\\/](@xterm|@angular)[\\/]/;
const CJS_TERMINAL_CACHE = /[\\/]lib[\\/]cjs[\\/]terminal[\\/]/;
const ESM_TERMINAL_SPECIFIER = /[\\/]lib[\\/]esm[\\/]terminal[\\/]index\.js$/;

const PUBLIC_EXPORTS = [
  "DecafTerminalApproval",
  "DecafTerminalEmulator",
  "DecafTerminalQuestion",
  "DecafTerminalSurface",
  "registerTerminalComponents",
  "terminalApprovalTheme",
  "terminalEmulatorTheme",
  "terminalQuestionTheme",
  "terminalSurfaceTheme",
].sort();

const TERMINAL_SURFACE = [
  "DecafTerminalApproval",
  "DecafTerminalEmulator",
  "DecafTerminalQuestion",
  "DecafTerminalSurface",
  "registerTerminalComponents",
];

interface ProbeResult {
  resolved?: string;
  keys?: string[];
  count?: number;
  loaded?: string[];
  seen?: string[];
}

function probe(script: string, flags: string[] = []): ProbeResult {
  const stdout = execFileSync(process.execPath, [...flags, "-e", script], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env },
  });
  return JSON.parse(stdout.trim()) as ProbeResult;
}

const ESM_TERMINAL_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${TERMINAL_SUBPATH}');
const mod = await import('${TERMINAL_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_TERMINAL_PROBE = `
const resolved = require.resolve('${TERMINAL_SUBPATH}');
const mod = require('${TERMINAL_SUBPATH}');
const loaded = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_ROOT_PROBE = `
const mod = require('./lib/cjs/index.cjs');
const loaded = Object.keys(require.cache).filter((key) => ${CJS_TERMINAL_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

const ESM_ROOT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const mod = await import('./lib/esm/index.js');
const loaded = seen.filter((specifier) => ${ESM_TERMINAL_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

describe("terminal packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const terminalExport = packageJson.exports?.["./terminal"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./terminal as a dual ESM+CJS export and ./terminal/styles.css", () => {
    expect(typeof terminalExport).toBe("object");
    expect(Array.isArray(terminalExport)).toBe(false);

    const conditions = terminalExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/terminal/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/terminal/index.js");
    expect(conditions.require?.types).toBe("./lib/types/terminal/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/terminal/index.cjs");
    expect(conditions.default).toBe("./lib/esm/terminal/index.js");
    expect(packageJson.exports?.["./terminal/styles.css"]).toBe(
      "./lib/terminal/styles.css"
    );
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./terminal through plain-node ESM and exposes the nine exports", () => {
      const result = probe(ESM_TERMINAL_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]terminal[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(9);
    });

    it("loads ./terminal through plain-node CJS and exposes the nine exports", () => {
      const result = probe(CJS_TERMINAL_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]terminal[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(9);
    });

    it("loads no xterm or Angular packages from the terminal entry", () => {
      const esm = probe(ESM_TERMINAL_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(9);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_TERMINAL_PROBE);
      expect(cjs.keys).toHaveLength(9);
      expect(cjs.loaded).toEqual([]);
    });

    it("keeps the terminal surface out of the CJS package root", () => {
      const result = probe(CJS_ROOT_PROBE);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of TERMINAL_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });

    it("keeps the terminal surface out of the ESM package root", () => {
      const result = probe(ESM_ROOT_PROBE, ["--input-type=module"]);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of TERMINAL_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });
  });
});
