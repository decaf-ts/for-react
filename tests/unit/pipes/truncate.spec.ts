import { truncate } from "../../../src/lib/pipes/truncate";

describe("truncate", () => {
  it("strips tags truncates above the limit and returns empty for empty input", () => {
    expect(truncate("<p>Hello <strong>World</strong>!</p>", 30)).toBe(
      "Hello World!"
    );
    expect(
      truncate(
        "This is a very long text that exceeds the thirty character limit",
        20,
        "..."
      )
    ).toBe("This is a very long ...");
    expect(truncate("<span>Short text</span>")).toBe("Short text");
    expect(truncate("  <b>trimmed</b>  ")).toBe("trimmed");
    expect(truncate("12345", 5)).toBe("12345");
    expect(truncate(null as unknown as string)).toBe("");
    expect(truncate(undefined as unknown as string)).toBe("");
    expect(truncate("")).toBe("");
  });
});
