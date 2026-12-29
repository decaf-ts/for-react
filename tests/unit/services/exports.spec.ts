import * as api from "../../../src/lib/public-apis";

describe("package root exports", () => {
  it("exports the r02 surface from the package root", () => {
    [
      "RgxStorage",
      "RgxIndexedDbKeyProvider",
      "RgxPassphraseKeyProvider",
      "RgxMenuService",
      "useRgxBase",
      "useRgxMediaService",
      "useRgxMenuService",
      "translateFallback",
      "recursiveMerge",
      "sanitizeHtmlContent",
    ].forEach((name) => {
      expect(
        (api as unknown as Record<string, unknown>)[name]
      ).toBeDefined();
    });
  });
});
