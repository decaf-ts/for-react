/**
 * @jest-environment node
 */
import { sanitizeHtmlContent } from "../../../src/lib/pipes/safe-html";

describe("sanitizeHtmlContent without a document", () => {
  it("falls back to the regex pass without document", () => {
    expect(typeof document).toBe("undefined");
    const result = sanitizeHtmlContent(
      '<b>bold</b><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">x</a>'
    );
    expect(result).toContain("<b>bold</b>");
    expect(result).not.toContain("<script");
    expect(result).not.toContain("onerror");
    expect(result).not.toContain("javascript:");
  });
});
