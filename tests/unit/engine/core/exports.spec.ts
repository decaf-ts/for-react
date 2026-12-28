/**
 * @module tests/unit/engine/core/exports.spec
 * @description Package-root exports of the engine core (slice S5).
 */
describe("engine core exports", () => {
  it("exports the engine core from the package root", async () => {
    const pkg = await import("../../../../src/index");
    expect(pkg.RgxRenderingEngine).toBeDefined();
    expect(pkg.RgxNodeView).toBeDefined();
    expect(pkg.useRenderTree).toBeDefined();
  });
});
