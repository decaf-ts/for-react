/**
 * @module for-react/camera-packaging.spec
 * @summary Built-artifact regression for the dual ESM+CJS `./camera` export (DECAF-895 / R30).
 * @description Mirrors `calendar-packaging.spec.ts` and proves the packaged contract
 * outside Jest's module registry with fresh Node processes:
 *
 * - `exports["./camera"]` declares `import.types`/`import.default`,
 *   `require.types`/`require.default` and `default`;
 * - plain-node ESM resolves `@decaf-ts/for-react/camera` to the ESM bundle and
 *   exposes exactly the ten runtime exports;
 * - plain-node CJS loads the same subpath (no
 *   `ERR_PACKAGE_PATH_NOT_EXPORTED`) through `lib/cjs/camera/index.cjs` and
 *   exposes the same ten exports;
 * - importing the camera entry never resolves a `@zxing/*` or `@angular/*`
 *   package in either format (the shipped `@ionic/react` peer is allowed);
 * - requiring/importing the package root never loads the camera module and never
 *   exposes the camera surface.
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
const CJS_CAMERA = path.join(ROOT, "lib/cjs/camera/index.cjs");
const ESM_CAMERA = path.join(ROOT, "lib/esm/camera/index.js");

const HAS_LIB = [CJS_ROOT, ESM_ROOT, CJS_CAMERA, ESM_CAMERA].every((file) =>
  fs.existsSync(file)
);
const SKIP_REASON = HAS_LIB
  ? undefined
  : "lib/ is not built; run `npm run build:prod` before this probe";

const CAMERA_SUBPATH = "@decaf-ts/for-react/camera";

const VENDOR_SPECIFIER = /^(@zxing\/|@angular\/)/;
const VENDOR_CACHE = /[\\/]node_modules[\\/](@zxing|@angular)[\\/]/;
const CJS_CAMERA_CACHE = /[\\/]lib[\\/]cjs[\\/]camera[\\/]/;
const ESM_CAMERA_SPECIFIER = /[\\/]lib[\\/]esm[\\/]camera[\\/]index\.js$/;

const PUBLIC_EXPORTS = [
  "CAMERA_CAPTURE_QUALITY",
  "CAMERA_CAPTURE_TYPE",
  "CAMERA_CAPTURE_WIDTH",
  "DecafCamera",
  "cameraTheme",
  "captureSize",
  "mapCameraError",
  "nextDeviceIndex",
  "registerCameraComponents",
  "resolveMirrored",
].sort();

const CAMERA_SURFACE = [
  "DecafCamera",
  "cameraTheme",
  "registerCameraComponents",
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

const ESM_CAMERA_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const resolved = import.meta.resolve('${CAMERA_SUBPATH}');
const mod = await import('${CAMERA_SUBPATH}');
const loaded = seen.filter((specifier) => ${VENDOR_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_CAMERA_PROBE = `
const resolved = require.resolve('${CAMERA_SUBPATH}');
const mod = require('${CAMERA_SUBPATH}');
const loaded = Object.keys(require.cache).filter((key) => ${VENDOR_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ resolved, keys: Object.keys(mod).sort(), loaded }));
`;

const CJS_ROOT_PROBE = `
const mod = require('./lib/cjs/index.cjs');
const loaded = Object.keys(require.cache).filter((key) => ${CJS_CAMERA_CACHE.toString()}.test(key));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

const ESM_ROOT_PROBE = `
import { registerHooks } from 'node:module';
const seen = [];
registerHooks({ resolve(specifier, context, nextResolve) { seen.push(specifier); return nextResolve(specifier, context); } });
const mod = await import('./lib/esm/index.js');
const loaded = seen.filter((specifier) => ${ESM_CAMERA_SPECIFIER.toString()}.test(specifier));
process.stdout.write(JSON.stringify({ count: Object.keys(mod).length, keys: Object.keys(mod), loaded }));
`;

describe("camera packaging", () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ) as {
    exports?: Record<string, any>;
  };

  const cameraExport = packageJson.exports?.["./camera"] as
    | string
    | Record<string, any>
    | undefined;

  it("declares ./camera as a dual ESM+CJS export", () => {
    expect(typeof cameraExport).toBe("object");
    expect(Array.isArray(cameraExport)).toBe(false);

    const conditions = cameraExport as Record<string, any>;
    expect(conditions.import?.types).toBe("./lib/types/camera/index.d.mts");
    expect(conditions.import?.default).toBe("./lib/esm/camera/index.js");
    expect(conditions.require?.types).toBe("./lib/types/camera/index.d.cts");
    expect(conditions.require?.default).toBe("./lib/cjs/camera/index.cjs");
    expect(conditions.default).toBe("./lib/esm/camera/index.js");
  });

  (HAS_LIB ? describe : describe.skip)("built artifacts", () => {
    if (SKIP_REASON) it.skip(SKIP_REASON, () => undefined);

    it("resolves ./camera through plain-node ESM and exposes the ten exports", () => {
      const result = probe(ESM_CAMERA_PROBE, ["--input-type=module"]);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]esm[\\/]camera[\\/]index\.js$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(10);
    });

    it("loads ./camera through plain-node CJS and exposes the ten exports", () => {
      const result = probe(CJS_CAMERA_PROBE);

      expect(result.resolved).toMatch(
        /[\\/]lib[\\/]cjs[\\/]camera[\\/]index\.cjs$/
      );
      expect(result.keys).toEqual(PUBLIC_EXPORTS);
      expect(result.keys).toHaveLength(10);
    });

    it("loads no zxing or angular packages from the camera entry", () => {
      const esm = probe(ESM_CAMERA_PROBE, ["--input-type=module"]);
      expect(esm.keys).toHaveLength(10);
      expect(esm.loaded).toEqual([]);

      const cjs = probe(CJS_CAMERA_PROBE);
      expect(cjs.keys).toHaveLength(10);
      expect(cjs.loaded).toEqual([]);
    });

    it("keeps the camera surface out of the CJS package root", () => {
      const result = probe(CJS_ROOT_PROBE);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of CAMERA_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });

    it("keeps the camera surface out of the ESM package root", () => {
      const result = probe(ESM_ROOT_PROBE, ["--input-type=module"]);

      expect(result.count as number).toBeGreaterThan(100);
      for (const name of CAMERA_SURFACE) {
        expect(result.keys).not.toContain(name);
      }
      expect(result.loaded).toEqual([]);
    });
  });
});
