/**
 * @jest-environment node
 *
 * R20 - server-render coverage for the `/math` subpath.
 *
 * `DecafMathInput` only imports MathLive inside a `useEffect`, which never runs on
 * the server. This suite proves the non-browser inert-degradation contract:
 * `react-dom/server` renders the bare `<math-field>` host without evaluating
 * MathLive and without pinning imperative attributes. `mathlive` is mocked with a
 * throwing factory, so any evaluation at import or render time would fail this suite.
 */
import React from "react";
import { renderToString } from "react-dom/server";
import { DecafMathInput } from "../../src/math";

jest.mock("mathlive", () => {
  throw new Error("mathlive must never be evaluated during SSR");
});

describe("DecafMathInput — SSR", () => {
  it("renders an empty inert math-field host without evaluating mathlive", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");

    const html = renderToString(
      <DecafMathInput value="x" placeholder="y" disabled />
    );

    expect(html).toContain("<math-field");
    expect(html).toMatch(/<math-field[^>]*><\/math-field>/);
    expect(html).toContain('aria-label="component.math_input.field"');
    expect(html).not.toContain("mathlive");
  });

  it("does not throw or pin attributes during SSR (effects never run)", () => {
    const html = renderToString(<DecafMathInput />);

    expect(html).toContain("<math-field");
    expect(html).not.toContain("readonly");
    expect(html).not.toContain("placeholder=");
  });
});
