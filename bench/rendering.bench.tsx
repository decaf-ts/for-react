import "reflect-metadata";
import React from "react";
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { id } from "@decaf-ts/db-decorators";
import {
  Model,
  ModelArg,
  model,
  required,
} from "@decaf-ts/decorator-validation";
import { uichild, uielement, uimodel } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry } from "../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../src/lib/engine/RgxRenderingEngine";

jest.setTimeout(240000);

type AnyDecorator = (target: any, propertyKey?: any) => any;

function applyPropertyDecorators(
  target: any,
  propertyKey: string,
  designType: unknown,
  decorators: AnyDecorator[]
): void {
  Reflect.defineMetadata("design:type", designType, target, propertyKey);
  for (const decorator of [...decorators].reverse()) {
    decorator(target, propertyKey);
  }
}

function defineSequenceModel(
  name: string,
  propCount: number,
  tag: string = "bench-form"
): any {
  class GeneratedModel extends Model {
    constructor(arg?: ModelArg<GeneratedModel>) {
      super(arg);
    }
  }
  Object.defineProperty(GeneratedModel, "name", {
    value: name,
    configurable: true,
  });

  for (let index = 0; index < propCount; index += 1) {
    const key = index === 0 ? "id" : `field${index}`;
    const decorators: AnyDecorator[] = [];
    if (index === 0) decorators.push(id());
    else if (index % 3 === 0) decorators.push(required());
    decorators.push(uielement("bench-field", { label: `Bench ${key}` }));
    applyPropertyDecorators(
      GeneratedModel.prototype,
      key,
      index === 0 ? Number : String,
      decorators
    );
  }

  const Decorated: any = model()(GeneratedModel) ?? GeneratedModel;
  uimodel(tag)(Decorated);
  return Decorated;
}

const BenchModel10 = defineSequenceModel("RgxBenchModel10", 10);
const BenchModel50 = defineSequenceModel("RgxBenchModel50", 50);
const BenchChildModel = defineSequenceModel(
  "RgxBenchChildModel",
  4,
  "bench-child-form"
);

function defineNestedModel(): any {
  class BenchNestedModelBase extends Model {
    constructor(arg?: ModelArg<BenchNestedModelBase>) {
      super(arg);
    }
  }
  Object.defineProperty(BenchNestedModelBase, "name", {
    value: "RgxBenchNestedModel",
    configurable: true,
  });

  applyPropertyDecorators(BenchNestedModelBase.prototype, "id", Number, [
    id(),
    uielement("bench-field", { label: "Bench id" }),
  ]);
  for (let index = 1; index <= 5; index += 1) {
    applyPropertyDecorators(
      BenchNestedModelBase.prototype,
      `field${index}`,
      String,
      [
        ...(index % 3 === 0 ? [required()] : []),
        uielement("bench-field", { label: `Bench field${index}` }),
      ]
    );
  }
  Reflect.defineMetadata(
    "design:type",
    Object,
    BenchNestedModelBase.prototype,
    "child"
  );
  uichild(BenchChildModel.name, "bench-child")(
    BenchNestedModelBase.prototype,
    "child"
  );

  const Decorated: any =
    model()(BenchNestedModelBase) ?? BenchNestedModelBase;
  uimodel("bench-form")(Decorated);
  return Decorated;
}

const BenchNestedModel = defineNestedModel();

function sequenceValues(count: number): Record<string, unknown> {
  const values: Record<string, unknown> = { id: 1 };
  for (let index = 1; index < count; index += 1) {
    values[`field${index}`] = `value-${index}`;
  }
  return values;
}

function createModel10(): Model {
  return new BenchModel10(sequenceValues(10));
}

function createModel50(): Model {
  return new BenchModel50(sequenceValues(50));
}

function createNestedModel(): Model {
  const child = new BenchChildModel(sequenceValues(4));
  return new BenchNestedModel({
    ...sequenceValues(6),
    child,
  });
}

const BenchContainer = ({ children }: { children?: React.ReactNode }) =>
  React.createElement("div", null, children);
const BenchField = (props: { name?: string }) =>
  React.createElement("input", { name: props.name });

function percentile(sorted: number[], pct: number): number {
  if (!sorted.length) return 0;
  const rank = Math.round((pct / 100) * (sorted.length - 1));
  return sorted[rank];
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function measure(
  iterations: number,
  warmup: number,
  fn: (index: number) => void
) {
  for (let index = 0; index < warmup; index += 1) fn(index);
  const samples: number[] = [];
  for (let index = 0; index < iterations; index += 1) {
    const start = performance.now();
    fn(index);
    samples.push(performance.now() - start);
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const totalMs = samples.reduce((sum, value) => sum + value, 0);
  const totalSec = totalMs / 1000;
  return {
    iterations,
    warmup,
    totalMs: round(totalMs, 3),
    opsPerSec: totalSec > 0 ? round(iterations / totalSec, 1) : 0,
    p50Ms: round(percentile(sorted, 50), 5),
    p95Ms: round(percentile(sorted, 95), 5),
    p99Ms: round(percentile(sorted, 99), 5),
    meanMs: round(samples.length ? totalMs / samples.length : 0, 5),
    minMs: round(sorted[0] ?? 0, 5),
    maxMs: round(sorted[sorted.length - 1] ?? 0, 5),
  };
}

function cloneValue(value: any): any {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(cloneValue);
  const copy: Record<string, any> = {};
  for (const [key, entry] of Object.entries(value)) {
    copy[key] = typeof entry === "function" ? entry : cloneValue(entry);
  }
  return copy;
}

function readPath(model: any, keyPath: string): any {
  return keyPath.split(".").reduce((acc, part) => {
    if (acc === undefined || acc === null) return undefined;
    return acc[part];
  }, model);
}

function materialize(template: any, model: any): any {
  const copy = cloneValue(template);
  const refresh = (node: any) => {
    if (!node || typeof node !== "object") return;
    const props = node.props;
    if (props && typeof props === "object") {
      const name = typeof props.name === "string" ? props.name : undefined;
      const childOf =
        typeof props.childOf === "string" ? props.childOf : undefined;
      const propertyPath =
        typeof props.path === "string"
          ? props.path
          : name
            ? [childOf, name].filter(Boolean).join(".")
            : undefined;
      if (propertyPath) {
        const value = readPath(model, propertyPath);
        if (value !== undefined) props.value = value;
      }
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) refresh(child);
    }
  };
  refresh(copy);
  return copy;
}

function visibilityIsResolved(definition: any): boolean {
  if (!definition || typeof definition !== "object") return true;
  const hidden = definition.props?.visibility?.hidden;
  if (definition.props && typeof hidden !== "boolean") return false;
  return (definition.children || []).every(visibilityIsResolved);
}

function findPackageRoot(start: string): string {
  let current = path.resolve(start);
  for (let depth = 0; depth < 6; depth += 1) {
    const manifest = path.join(current, "package.json");
    if (existsSync(manifest)) {
      try {
        const parsed = JSON.parse(readFileSync(manifest, "utf8"));
        if (parsed.name === "@decaf-ts/for-react") return current;
      } catch {
        // keep walking up
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(start);
}

function directoryBytes(root: string, relativePath: string): number {
  const fullPath = path.join(root, relativePath);
  if (!existsSync(fullPath)) return 0;
  let total = 0;
  for (const entry of readdirSync(fullPath, { withFileTypes: true })) {
    const entryPath = path.join(fullPath, entry.name);
    if (entry.isDirectory()) {
      total += directoryBytes(root, path.relative(root, entryPath));
    } else if (!entry.name.endsWith(".map")) {
      total += statSync(entryPath).size;
    }
  }
  return total;
}

function bundleSizes(root: string) {
  const sizes: Record<string, number | { bytes: number; gzipBytes: number }> =
    {};
  for (const relativePath of [
    "lib/cjs/lib/engine/RgxRenderingEngine.cjs",
    "lib/esm/lib/engine/RgxRenderingEngine.js",
  ]) {
    const fullPath = path.join(root, relativePath);
    if (!existsSync(fullPath)) continue;
    sizes[relativePath] = {
      bytes: statSync(fullPath).size,
      gzipBytes: gzipSync(readFileSync(fullPath), { level: 9 }).length,
    };
  }
  for (const directory of ["lib/cjs/lib/engine", "lib/esm/lib/engine"]) {
    const bytes = directoryBytes(root, directory);
    if (bytes > 0) sizes[directory] = bytes;
  }
  return sizes;
}

function bundleBytes(
  size: number | { bytes: number; gzipBytes: number }
): number {
  return typeof size === "number" ? size : size.bytes;
}

describe("RgxRenderingEngine rendering benchmark", () => {
  const packageRoot = findPackageRoot(process.cwd());
  const baselinePath = path.join(
    packageRoot,
    "tests",
    "fixtures",
    "bench",
    "rendering-baseline.json"
  );
  const updateBaseline = process.env["RENDERING_BENCH_UPDATE"] === "1";
  const checkBaseline = process.env["RENDERING_BENCH_CHECK"] === "1";

  it("records definition build and repeat render baselines", () => {
    RgxComponentRegistry.register("bench-form", BenchContainer as any);
    RgxComponentRegistry.register("bench-field", BenchField as any);
    RgxComponentRegistry.register("bench-child-form", BenchContainer as any);
    RgxComponentRegistry.register("bench-child", BenchContainer as any);

    const engine = new RgxRenderingEngine();
    engine.initialize();
    const globals = { operation: "create" };
    const build = (model: Model, props: Record<string, unknown> = globals) =>
      (engine as any).toFieldDefinition(model, props);

    const model10 = createModel10();
    const model50 = createModel50();
    const nested = createNestedModel();

    const definition10 = build(model10);
    const definition50 = build(model50);
    const definitionNested = build(nested);

    const selfChecks: Record<string, boolean> = {
      "definitionBuild.10.children": definition10.children?.length === 10,
      "definitionBuild.50.children": definition50.children?.length === 50,
      "definitionBuild.nested.children":
        (definitionNested.children?.length ?? 0) >= 7,
      "definitionBuild.10.tag": definition10.tag === "bench-form",
      "definitionBuild.10.visibility": visibilityIsResolved(definition10),
      "definitionBuild.50.visibility": visibilityIsResolved(definition50),
      "definitionBuild.nested.visibility": visibilityIsResolved(definitionNested),
    };

    const idA = build(model10).rendererId;
    const idB = build(model10).rendererId;
    const elementA = engine.render(model10, globals) as React.ReactElement;
    const elementB = engine.render(model10, globals) as React.ReactElement;
    const customA = engine.fromFieldDefinition({
      tag: "bench-form",
      props: { name: "x" },
      children: [],
    } as any) as React.ReactElement | null;
    const customB = engine.fromFieldDefinition({
      tag: "bench-form",
      props: { name: "x" },
      children: [],
    } as any) as React.ReactElement | null;
    const deterministicIds = {
      withPk: Boolean(idA) && idA === idB,
      renderElementKey: Boolean(elementA?.key) && elementA.key === elementB.key,
      withoutRendererId:
        Boolean(customA?.key) && customA?.key === customB?.key,
      sample: idA ?? null,
    };
    selfChecks["render.model10.element"] = React.isValidElement(elementA);
    selfChecks["render.nested.element"] = React.isValidElement(
      engine.render(nested, globals)
    );

    const workloads: Record<string, ReturnType<typeof measure>> = {};
    workloads["definitionBuild.10"] = measure(300, 40, () => build(model10));
    workloads["definitionBuild.50"] = measure(120, 20, () => build(model50));
    workloads["definitionBuild.nested"] = measure(200, 30, () =>
      build(nested)
    );

    workloads["repeatRender.10"] = measure(200, 30, () =>
      engine.render(model10, globals)
    );
    workloads["repeatRender.50"] = measure(100, 15, () =>
      engine.render(model50, globals)
    );
    workloads["repeatRender.nested"] = measure(150, 20, () =>
      engine.render(nested, globals)
    );

    const templates = {
      10: build(model10),
      50: build(model50),
      nested: build(nested),
    };
    workloads["memoizedBuild.10"] = measure(300, 40, () =>
      materialize(templates[10], model10)
    );
    workloads["memoizedBuild.50"] = measure(120, 20, () =>
      materialize(templates[50], model50)
    );
    workloads["memoizedBuild.nested"] = measure(200, 30, () =>
      materialize(templates.nested, nested)
    );

    workloads["memoizedRender.10"] = measure(200, 30, () =>
      engine.fromFieldDefinition(materialize(templates[10], model10) as any)
    );
    workloads["memoizedRender.50"] = measure(100, 15, () =>
      engine.fromFieldDefinition(materialize(templates[50], model50) as any)
    );
    workloads["memoizedRender.nested"] = measure(150, 20, () =>
      engine.fromFieldDefinition(
        materialize(templates.nested, nested) as any
      )
    );

    const ratios = {
      "uncachedOverMemoized.build.10": round(
        workloads["definitionBuild.10"].p50Ms /
          workloads["memoizedBuild.10"].p50Ms,
        3
      ),
      "uncachedOverMemoized.build.50": round(
        workloads["definitionBuild.50"].p50Ms /
          workloads["memoizedBuild.50"].p50Ms,
        3
      ),
      "uncachedOverMemoized.build.nested": round(
        workloads["definitionBuild.nested"].p50Ms /
          workloads["memoizedBuild.nested"].p50Ms,
        3
      ),
      "uncachedOverMemoized.render.10": round(
        workloads["repeatRender.10"].p50Ms /
          workloads["memoizedRender.10"].p50Ms,
        3
      ),
      "uncachedOverMemoized.render.50": round(
        workloads["repeatRender.50"].p50Ms /
          workloads["memoizedRender.50"].p50Ms,
        3
      ),
      "uncachedOverMemoized.render.nested": round(
        workloads["repeatRender.nested"].p50Ms /
          workloads["memoizedRender.nested"].p50Ms,
        3
      ),
    };

    const budgets = {
      latencyRegressionRatio: 1.5,
      bundleGrowthRatio: 1.05,
      memoizationExpectedMinRatio: 1.2,
    };

    const payload = {
      schemaVersion: "rendering-bench@1",
      issue: "SAA-5403",
      module: "@decaf-ts/for-react",
      engine: "for-react:rgx-rendering-engine",
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        generatedAt: new Date().toISOString(),
      },
      budgets,
      selfChecks,
      deterministicIds,
      workloads,
      ratios,
      bundleSizes: bundleSizes(packageRoot),
    };

    if (!Object.values(selfChecks).every(Boolean)) {
      throw new Error(`rendering benchmark self-check failed: ${JSON.stringify(selfChecks)}`);
    }

    if (updateBaseline) {
      writeFileSync(baselinePath, `${JSON.stringify(payload, null, 2)}\n`);
      console.log(
        `updated baseline ${path.relative(packageRoot, baselinePath)}`
      );
    }

    if (checkBaseline) {
      expect(existsSync(baselinePath)).toBe(true);
      const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
      const failures: string[] = [];
      const { latencyRegressionRatio, bundleGrowthRatio } =
        baseline.budgets || budgets;
      for (const [key, current] of Object.entries(workloads)) {
        const reference = baseline.workloads?.[key];
        if (!reference || current.p50Ms <= 0 || reference.p50Ms <= 0) continue;
        const ratio = current.p50Ms / reference.p50Ms;
        if (ratio > latencyRegressionRatio) {
          failures.push(
            `${key}: p50 ${current.p50Ms}ms is ${ratio.toFixed(2)}x baseline ${reference.p50Ms}ms (limit ${latencyRegressionRatio}x)`
          );
        }
      }
      for (const [artifact, size] of Object.entries(payload.bundleSizes)) {
        const reference = baseline.bundleSizes?.[artifact];
        if (!reference) continue;
        const currentBytes = bundleBytes(size);
        const referenceBytes = bundleBytes(reference);
        const ratio = currentBytes / referenceBytes;
        if (ratio > bundleGrowthRatio) {
          failures.push(
            `${artifact}: ${currentBytes} bytes is ${ratio.toFixed(3)}x baseline ${referenceBytes} (limit ${bundleGrowthRatio}x)`
          );
        }
      }
      if (
        baseline.deterministicIds?.withPk &&
        !deterministicIds.withPk
      ) {
        failures.push("deterministicIds.withPk regressed from true to false");
      }
      expect(failures).toEqual([]);
      console.log(
        `rendering benchmark check passed (${Object.keys(workloads).length} workloads, ${Object.keys(payload.bundleSizes).length} bundles)`
      );
    }

    console.log(
      JSON.stringify(
        {
          module: payload.module,
          engine: payload.engine,
          selfChecks,
          deterministicIds,
          ratios,
          workloads: Object.fromEntries(
            Object.entries(workloads).map(([key, value]) => [
              key,
              {
                p50Ms: value.p50Ms,
                p95Ms: value.p95Ms,
                opsPerSec: value.opsPerSec,
              },
            ])
          ),
          bundleSizes: payload.bundleSizes,
        },
        null,
        2
      )
    );
  });
});
