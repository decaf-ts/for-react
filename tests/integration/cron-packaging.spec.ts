/**
 * @module for-react/cron-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./cron` export
 * (DECAF-895 / R25).
 * @description Mirrors `calendar-packaging.spec.ts` and proves the packaged
 * contract outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./cron"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`;
 * - plain-node ESM resolves `@decaf-ts/for-react/cron` to the ESM bundle and
 *   exposes exactly the nine public exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/cron/index.cjs` and
 *   exposes the same nine exports;
 * - importing the cron entry in either format evaluates no `cronstrue` module
 *   (the optional peer stays behind the lazy dynamic import).
 *
 * Each probe runs in a fresh process so the module cache cannot leak between
 * assertions. The built-artifact suite skips with an explicit message when
 * `lib/` has not been built.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(__dirname, "../..");

const CJS_CRON = path.join(ROOT, "lib/cjs/cron/index.cjs");
const ESM_CRON = path.join(ROOT, "lib/esm/cron/index.js");

const HAS_LIB = [CJS_CRON, ESM_CRON].every((file) => fs.existsSync(file));
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/cron is not built; run `npm run build:prod` before this probe";

const CRON_SUBPATH = "@decaf-ts/for-react/cron";

const PUBLIC_EXPORTS = [
  "CRON_FIELD_KEYS",
  "DEFAULT_CRON",
  "DEFAULT_FIELD_VALUES",
  "DecafCronBuilder",
  "DecafCronSelectorField",
  "cronBuilderTheme",
  "cronSelectorFieldTheme",
  "parseIntervalValue",
  "registerCronComponents",
].sort();

const VENDOR_SPECIFIER = /^cronstrue(\/|$)/;
const VENDOR_CACHE = /[\\/]node_modules[\\/]cronstrue[\\/]/;

interface ProbeResult {
  resolved?: string;
  keys?: string[];
  loaded?: string[];
}

function probe(script: string, flags: string[] = []): ProbeResult {
  const stdout = execFileSync(process.execPath, [...flags, "-e", script], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env },
  });
  return JSON.parse(stdout.trim()) as ProbeResult;
}

const ESM_CRON_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${CRON_SUBPATH}');
const mod = await import('${CRON_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_CRON_PROBE = `
const Module = require('node:module');
const seen = [];
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) { seen.push(request); return originalLoad.apply(this, arguments); };
const resolved = require.resolve('${CRON_SUBPATH}');
const mod = require('${CRON_SUBPATH}');
const loaded = seen.filter((request) => ${VENDOR_SPECIFIER.toString()}.test(request));
const cached = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded: Array.from(new Set(loaded.concat(cached))) }));
`;

describe("cron packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const cronExport = packageJson.exports?.["./cron"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./cron as a dual ESM+CJS export", () => {
    expect(typeof cronExport).toBe("object");
    expect(Array.isArray(cronExport)).toBe(false);

    const conditions = cronExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/cron/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/cron/index.js");
    expect(conditions.require?.types).toBe("./lib/types/cron/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/cron/index.cjs");
    expect(conditions.default).toBe("./lib/esm/cron/index.js");
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./cron through plain-node ESM and exposes the nine exports", () => {
      const result = probe(ESM_CRON_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]cron[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(9);
      expect(result.loaded).toEqual([]);
    });

    it("loads ./cron through plain-node CJS and exposes the nine exports", () => {
      const result = probe(CJS_CRON_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]cron[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(9);
      expect(result.loaded).toEqual([]);
    });

    it("does not evaluate cronstrue when importing the cron entry", () => {
      const esm = probe(ESM_CRON_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(9);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_CRON_PROBE);
      expect(cjs.keys).toHaveLength(9);
      expect(cjs.loaded).toEqual([]);
    });
  });
});
