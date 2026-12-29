/**
 * @module tests/unit/engine/core/exports.spec
 * @description Package-root exports of the engine core (slice S5).
 */
import fs from "node:fs";
import path from "node:path";

describe("engine core exports", () => {
  it("exports the engine core from the package root", async () => {
    const pkg = await import("../../../../src/index");
    expect(pkg.RgxRenderingEngine).toBeDefined();
    expect(pkg.RgxNodeView).toBeDefined();
    expect(pkg.useRenderTree).toBeDefined();
  });

  it("exports the form store hooks and theme from the package root", async () => {
    const pkg = await import("../../../../src/index");
    expect(pkg.RgxAbstractControl).toBeDefined();
    expect(pkg.RgxFormControl).toBeDefined();
    expect(pkg.RgxFormGroup).toBeDefined();
    expect(pkg.RgxFormArray).toBeDefined();
    expect(pkg.useRgxForm).toBeDefined();
    expect(pkg.useRgxField).toBeDefined();
    expect(pkg.useRgxSelectorField).toBeDefined();
    expect(pkg.useRgxParent).toBeDefined();
    expect(pkg.formFieldTheme).toBeDefined();
    expect(pkg.RgxCrudFieldHostContext).toBeDefined();
  });

  it("requires React 19 as a peer", () => {
    const pkg = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, "../../../../package.json"),
        "utf8"
      )
    ) as { peerDependencies: Record<string, string> };
    expect(pkg.peerDependencies.react).toBe("^19.0.0");
    expect(pkg.peerDependencies["react-dom"]).toBe("^19.0.0");
  });
});
