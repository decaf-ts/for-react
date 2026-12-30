/**
 * @module for-react/scanner-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./scanner` export (DECAF-895 / R31).
 * @description Mirrors `calendar-packaging.spec.ts` and proves the packaged contract
 * outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./scanner"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`, has no styles export, and
 *   `@zxing/browser`/`@zxing/library` are declared as optional peers (never
 *   `@zxing/ngx-scanner`);
 * - plain-node ESM resolves `@decaf-ts/for-react/scanner` to the ESM bundle and
 *   exposes exactly the fourteen runtime exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/scanner/index.cjs` and
 *   exposes the same fourteen exports;
 * - importing the scanner entry never resolves `@zxing/browser`, `@zxing/library`,
 *   `@zxing/ngx-scanner` nor any Angular package in either format;
 * - requiring/importing the package root never loads the scanner module and never
 *   exposes the scanner surface.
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
const CJS_SCANNER = path.join(ROOT, "lib/cjs/scanner/index.cjs");
const ESM_SCANNER = path.join(ROOT, "lib/esm/scanner/index.js");

const HAS_LIB = [CJS_ROOT, ESM_ROOT, CJS_SCANNER, ESM_SCANNER].every((file) =>
  fs.existsSync(file)
);
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/ is not built; run `npm run build:prod` before this probe";

const SCANNER_SUBPATH = "@decaf-ts/for-react/scanner";

const VENDOR_SPECIFIER = /^(@zxing\/|@angular\/)/;
const VENDOR_CACHE = /[\\/]node_modules[\\/](@zxing|@angular)[\\/]/;
const CJS_SCANNER_CACHE = /[\\/]lib[\\/]cjs[\\/]scanner[\\/]/;
const ESM_SCANNER_SPECIFIER = /[\\/]lib[\\/]esm[\\/]scanner[\\/]index\.js$/;

const PUBLIC_EXPORTS = [
  "DecafScanner",
  "DEFAULT_SCANNER_FORMATS",
  "SCANNER_FORMATS",
  "SCANNER_MANUAL_MAX_LENGTH",
  "SCANNER_PAUSE_AFTER_SCAN",
  "fromZxingFormat",
  "isWithinPause",
  "limitManualInput",
  "nextScannerDeviceIndex",
  "normalizeFormats",
  "normalizeManualInput",
  "registerScannerComponents",
  "scannerTheme",
  "toZxingFormats",
].sort();

const SCANNER_SURFACE = [
  "DecafScanner",
  "scannerTheme",
  "registerScannerComponents",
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

const ESM_SCANNER_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${SCANNER_SUBPATH}');
const mod = await import('${SCANNER_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_SCANNER_PROBE = `
const resolved = require.resolve('${SCANNER_SUBPATH}');
const mod = require('${SCANNER_SUBPATH}');
const loaded = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_ROOT_PROBE = `
const mod = require('./lib/cjs/index.cjs');
const loaded = Object.keys(require.cache).filter((key) => ${CJS_SCANNER_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

const ESM_ROOT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const mod = await import('./lib/esm/index.js');
const loaded = seen.filter((specifier) => ${ESM_SCANNER_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

describe("scanner packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
    peerDependencies?: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    devDependencies?: Record<string, string>;
    dependencies?: Record<string, string>;
  };

  const scannerExport = packageJson.exports?.["./scanner"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./scanner as a dual ESM+CJS export with optional zxing peers", () => {
    expect(typeof scannerExport).toBe("object");
    expect(Array.isArray(scannerExport)).toBe(false);

    const conditions = scannerExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/scanner/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/scanner/index.js");
    expect(conditions.require?.types).toBe("./lib/types/scanner/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/scanner/index.cjs");
    expect(conditions.default).toBe("./lib/esm/scanner/index.js");
    expect(packageJson.exports?.["./scanner/styles.css"]).toBeUndefined();

    expect(packageJson.peerDependencies?.["@zxing/browser"]).toBe("^0.1.5");
    expect(packageJson.peerDependencies?.["@zxing/library"]).toBe("^0.21.3");
    expect(packageJson.peerDependenciesMeta?.["@zxing/browser"]?.optional).toBe(
      true
    );
    expect(packageJson.peerDependenciesMeta?.["@zxing/library"]?.optional).toBe(
      true
    );
    for (const manifest of [
      packageJson.dependencies,
      packageJson.peerDependencies,
      packageJson.devDependencies,
    ]) {
      expect(Object.keys(manifest ?? {})).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/^@zxing\/ngx-scanner$/)])
      );
    }
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./scanner through plain-node ESM and exposes the fourteen exports", () => {
      const result = probe(ESM_SCANNER_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]scanner[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(14);
    });

    it("loads ./scanner through plain-node CJS and exposes the fourteen exports", () => {
      const result = probe(CJS_SCANNER_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]scanner[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(14);
    });

    it("loads no ngx-scanner or angular packages from the scanner entry", () => {
      const esm = probe(ESM_SCANNER_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(14);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_SCANNER_PROBE);
      expect(cjs.keys).toHaveLength(14);
      expect(cjs.loaded).toEqual([]);
    });

    it("keeps the scanner surface out of the CJS package root", () => {
      const result = probe(CJS_ROOT_PROBE);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of SCANNER_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });

    it("keeps the scanner surface out of the ESM package root", () => {
      const result = probe(ESM_ROOT_PROBE, ["--input-type=module"]);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of SCANNER_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });
  });
});
