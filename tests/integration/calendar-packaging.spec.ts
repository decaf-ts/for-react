/**
 * @module for-react/calendar-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./calendar` export (DECAF-895 / R24).
 * @description Mirrors `barcode-packaging.spec.ts` and proves the packaged contract
 * outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./calendar"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`;
 * - plain-node ESM resolves `@decaf-ts/for-react/calendar` to the ESM bundle and
 *   exposes exactly the sixteen runtime exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/calendar/index.cjs` and
 *   exposes the same sixteen exports;
 * - importing the calendar entry never resolves `react-day-picker`, `date-fns` or
 *   `@date-fns/tz` in either format;
 * - requiring/importing the package root never loads the calendar module and never
 *   exposes the calendar surface.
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
const CJS_CALENDAR = path.join(ROOT, "lib/cjs/calendar/index.cjs");
const ESM_CALENDAR = path.join(ROOT, "lib/esm/calendar/index.js");

const HAS_LIB = [CJS_ROOT, ESM_ROOT, CJS_CALENDAR, ESM_CALENDAR].every((file) =>
  fs.existsSync(file)
);
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/ is not built; run `npm run build:prod` before this probe";

const CALENDAR_SUBPATH = "@decaf-ts/for-react/calendar";

const VENDOR_SPECIFIER = /^(react-day-picker|date-fns|@date-fns\/tz)(\/|$)/;
const VENDOR_CACHE =
  /[\\/]node_modules[\\/](react-day-picker|date-fns|@date-fns[\\/]tz)[\\/]/;
const CJS_CALENDAR_CACHE = /[\\/]lib[\\/]cjs[\\/]calendar[\\/]/;
const ESM_CALENDAR_SPECIFIER = /[\\/]lib[\\/]esm[\\/]calendar[\\/]index\.js$/;

const PUBLIC_EXPORTS = [
  "DecafCalendar",
  "addDaysToDateKey",
  "buildMonthGrid",
  "calendarTheme",
  "compareDateKeys",
  "dateKeyInRange",
  "formatDayLabel",
  "formatMonthTitle",
  "groupEventsByDate",
  "normalizeDateKey",
  "normalizeYearMonth",
  "parseDateKey",
  "registerCalendarComponents",
  "toDateKey",
  "weekdayIndexOf",
  "weekdayLabels",
].sort();

const CALENDAR_SURFACE = [
  "DecafCalendar",
  "calendarTheme",
  "registerCalendarComponents",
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

const ESM_CALENDAR_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${CALENDAR_SUBPATH}');
const mod = await import('${CALENDAR_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_CALENDAR_PROBE = `
const resolved = require.resolve('${CALENDAR_SUBPATH}');
const mod = require('${CALENDAR_SUBPATH}');
const loaded = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_ROOT_PROBE = `
const mod = require('./lib/cjs/index.cjs');
const loaded = Object.keys(require.cache).filter((key) => ${CJS_CALENDAR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

const ESM_ROOT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const mod = await import('./lib/esm/index.js');
const loaded = seen.filter((specifier) => ${ESM_CALENDAR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

describe("calendar packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const calendarExport = packageJson.exports?.["./calendar"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./calendar as a dual ESM+CJS export", () => {
    expect(typeof calendarExport).toBe("object");
    expect(Array.isArray(calendarExport)).toBe(false);

    const conditions = calendarExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/calendar/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/calendar/index.js");
    expect(conditions.require?.types).toBe("./lib/types/calendar/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/calendar/index.cjs");
    expect(conditions.default).toBe("./lib/esm/calendar/index.js");
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./calendar through plain-node ESM and exposes the sixteen exports", () => {
      const result = probe(ESM_CALENDAR_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]calendar[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(16);
    });

    it("loads ./calendar through plain-node CJS and exposes the sixteen exports", () => {
      const result = probe(CJS_CALENDAR_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]calendar[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(16);
    });

    it("loads no react-day-picker or date-fns from the calendar entry", () => {
      const esm = probe(ESM_CALENDAR_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(16);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_CALENDAR_PROBE);
      expect(cjs.keys).toHaveLength(16);
      expect(cjs.loaded).toEqual([]);
    });

    it("keeps the calendar surface out of the CJS package root", () => {
      const result = probe(CJS_ROOT_PROBE);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of CALENDAR_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });

    it("keeps the calendar surface out of the ESM package root", () => {
      const result = probe(ESM_ROOT_PROBE, ["--input-type=module"]);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of CALENDAR_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });
  });
});
