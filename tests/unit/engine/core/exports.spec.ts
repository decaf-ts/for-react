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

  it("removes the repository directive, Dynamic and the axios adapter from the package root", async () => {
    const pkg = (await import("../../../../src/index")) as Record<
      string,
      unknown
    >;
    expect(pkg.RgxRepositoryDirective).toBeUndefined();
    expect(pkg.Dynamic).toBeUndefined();
    expect(pkg.DecafAxiosHttpAdapter).toBeUndefined();
  });

  it("keeps the ModelBuilder and AttributeBuilder re-exports on the package root", async () => {
    const pkg = await import("../../../../src/index");
    expect(pkg.ModelBuilder).toBeDefined();
    expect(pkg.AttributeBuilder).toBeDefined();
  });

  it("exports the data and transaction hooks and handlers from the package root", async () => {
    const pkg = (await import("../../../../src/index")) as Record<
      string,
      unknown
    >;
    [
      "useRgxRepository",
      "useRgxModel",
      "useRgxList",
      "RgxEventHandler",
      "RgxTransactionHandler",
      "getDbAdapter",
      "getDbAdapterFlavour",
      "provideDecafModelTransactionHandler",
      "getTransactionHandlerClass",
      "RgxDbAdapterProvider",
      "useDbAdapterFlavour",
      "injectService",
      "injectRepository",
      "parsePkValue",
      "getModelAndRepository",
      "DecafFakerRepository",
      "SessionRamAdapter",
      "SESSION_RAM_FLAVOUR",
    ].forEach((name) => {
      expect(pkg[name]).toBeDefined();
    });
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
