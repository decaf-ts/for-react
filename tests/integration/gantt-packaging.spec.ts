/**
 * @module for-react/gantt-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./gantt` export (DECAF-895 / R28).
 * @description Mirrors `calendar-packaging.spec.ts` and proves the packaged contract
 * outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./gantt"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`;
 * - plain-node ESM resolves `@decaf-ts/for-react/gantt` to the ESM bundle and
 *   exposes exactly the fourteen runtime exports;
 * - plain-node CJS loads the same subpath (no `ERR_PACKAGE_PATH_NOT_EXPORTED`) through
 *   `lib/cjs/gantt/index.cjs` and exposes the same fourteen exports;
 * - importing the gantt entry never resolves `dhtmlx-gantt`, `@worktile/gantt`,
 *   `date-fns` or `@date-fns/tz` in either format;
 * - requiring/importing the package root never loads the gantt module and never
 *   exposes the gantt surface.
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
const CJS_GANTT = path.join(ROOT, "lib/cjs/gantt/index.cjs");
const ESM_GANTT = path.join(ROOT, "lib/esm/gantt/index.js");

const HAS_LIB = [CJS_ROOT, ESM_ROOT, CJS_GANTT, ESM_GANTT].every((file) =>
  fs.existsSync(file)
);

const GANTT_SUBPATH = "@decaf-ts/for-react/gantt";

const VENDOR_SPECIFIER =
  /^(dhtmlx-gantt|@worktile\/gantt|date-fns|@date-fns\/tz)(\/|$)/;
const VENDOR_CACHE =
  /[\\/]node_modules[\\/](dhtmlx-gantt|@worktile[\\/]gantt|date-fns|@date-fns[\\/]tz)[\\/]/;
const CJS_GANTT_CACHE = /[\\/]lib[\\/]cjs[\\/]gantt[\\/]/;
const ESM_GANTT_SPECIFIER = /[\\/]lib[\\/]esm[\\/]gantt[\\/]index\.js$/;

const PUBLIC_EXPORTS = [
  "DecafGantt",
  "GANTT_DEPENDENCY_TYPES",
  "GANTT_VIEW_SCALES",
  "addGanttDays",
  "ganttConfigFromFields",
  "ganttDateOnly",
  "ganttDependencyType",
  "ganttTheme",
  "normalizeGanttDate",
  "registerGanttComponents",
  "sameGanttInstant",
  "startOfGanttDay",
  "toGanttDateRange",
  "validateGanttModel",
].sort();

const GANTT_SURFACE = [
  "DecafGantt",
  "ganttTheme",
  "registerGanttComponents",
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

const ESM_GANTT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${GANTT_SUBPATH}');
const mod = await import('${GANTT_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_GANTT_PROBE = `
const resolved = require.resolve('${GANTT_SUBPATH}');
const mod = require('${GANTT_SUBPATH}');
const loaded = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_ROOT_PROBE = `
const mod = require('./lib/cjs/index.cjs');
const loaded = Object.keys(require.cache).filter((key) => ${CJS_GANTT_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

const ESM_ROOT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const mod = await import('./lib/esm/index.js');
const loaded = seen.filter((specifier) => ${ESM_GANTT_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

describe("gantt packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const ganttExport = packageJson.exports?.["./gantt"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./gantt as a dual ESM+CJS export", () => {
    expect(typeof ganttExport).toBe("object");
    expect(Array.isArray(ganttExport)).toBe(false);

    const conditions = ganttExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/gantt/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/gantt/index.js");
    expect(conditions.require?.types).toBe("./lib/types/gantt/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/gantt/index.cjs");
    expect(conditions.default).toBe("./lib/esm/gantt/index.js");
  });

  (HAS_LIB ? it : it.skip)(
    "resolves ./gantt through plain-node ESM and exposes the fourteen exports",
    () => {
      const result = probe(ESM_GANTT_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]gantt[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(14);
    }
  );

  (HAS_LIB ? it : it.skip)(
    "loads ./gantt through plain-node CJS and exposes the fourteen exports",
    () => {
      const result = probe(CJS_GANTT_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]gantt[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(14);
    }
  );

  (HAS_LIB ? it : it.skip)(
    "loads no dhtmlx-gantt Angular vendor or date-fns from the gantt entry",
    () => {
      const esm = probe(ESM_GANTT_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(14);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_GANTT_PROBE);
      expect(cjs.keys).toHaveLength(14);
      expect(cjs.loaded).toEqual([]);
    }
  );

  (HAS_LIB ? it : it.skip)(
    "keeps the gantt surface out of the CJS package root",
    () => {
      const result = probe(CJS_ROOT_PROBE);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of GANTT_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    }
  );

  (HAS_LIB ? it : it.skip)(
    "keeps the gantt surface out of the ESM package root",
    () => {
      const result = probe(ESM_ROOT_PROBE, ["--input-type=module"]);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of GANTT_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    }
  );
});
