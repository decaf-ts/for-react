/**
 * @module tests/unit/components/layout-helpers.spec
 * @description Proves the width resolver contract and the ported `width.css` fraction classes.
 * @summary Mirrors the for-angular `layout.helpers.spec.ts` table: raw grid fractions collapse at
 * the declared count, declared strings alias only `half`/`full`, absent columns default to
 * `1-1` and flex weights use the row weight with the `2-4`/`3-6` normalization. Every fraction
 * up to six columns must exist in every breakpoint block of `width.css` with its percentage.
 */
import fs from "node:fs";
import path from "node:path";
import {
  resolveFlexWidth,
  resolveGridWidth,
} from "../../../src/lib/components/layout/layout.helpers";

describe("layout width resolvers (upstream contract)", () => {
  it("emits raw grid fractions and collapses at the declared count", () => {
    expect([
      resolveGridWidth(1, 3),
      resolveGridWidth(2, 4),
      resolveGridWidth(2, 6),
      resolveGridWidth(3, 6),
      resolveGridWidth(4, 6),
      resolveGridWidth(3, 3),
      resolveGridWidth(5, 3),
      resolveGridWidth(1, 1),
      resolveGridWidth(2, 5),
      resolveGridWidth(1, 9),
      resolveGridWidth(2, 7),
    ]).toEqual([
      "1-3",
      "2-4",
      "2-6",
      "3-6",
      "4-6",
      "1-1",
      "1-1",
      "1-1",
      "2-5",
      "1-9",
      "2-7",
    ]);
  });

  it("passes declared strings through in grid mode (only half/full alias)", () => {
    expect(
      ["half", "full", "3-6", "2-4", "auto", "expand", "abc"].map((width) =>
        resolveGridWidth(width, 6)
      )
    ).toEqual(["1-2", "1-1", "3-6", "2-4", "auto", "expand", "abc"]);
  });

  it("supplies defaults for absent and zero columns", () => {
    expect([
      resolveGridWidth(undefined, 3),
      resolveGridWidth(0, 3),
      resolveFlexWidth(undefined, 3, 0, 6),
      resolveFlexWidth(0, 3, 0, 6),
    ]).toEqual(["1-1", "1-1", "1-1", "1-1"]);
  });

  it("resolves flex weights against the row total and normalizes 2-4 and 3-6", () => {
    expect([
      resolveFlexWidth(1, 2, 0, 6),
      resolveFlexWidth(2, 3, 0, 6),
      resolveFlexWidth(2, 4, 0, 6),
      resolveFlexWidth(3, 6, 0, 6),
      resolveFlexWidth(2, 6, 0, 6),
      resolveFlexWidth(1, 7, 0, 6),
      resolveFlexWidth(2, 8, 1, 6),
    ]).toEqual(["1-2", "2-3", "1-2", "1-2", "2-6", "1-1", "2-2"]);
    expect(
      ["half", "full", "3-6", "2-4", "auto", "expand", "abc"].map((width) =>
        resolveFlexWidth(width, 6, 0, 6)
      )
    ).toEqual(["1-2", "1-1", "1-2", "1-2", "auto", "expand", "abc"]);
  });
});

describe("layout width classes (width.css)", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/assets/theme/utils/width.scss"),
    "utf-8"
  );
  const media = css.split(/^(?=@media )/m);
  const blocks = [
    ["@s", "$dcf-width-xs"],
    ["@m", "$dcf-width-sm"],
    ["@l", "$dcf-width-lg"],
    ["@xl", "$dcf-width-xl"],
  ].map(([suffix, width]) => ({
    suffix,
    css: media.filter((chunk) => chunk.startsWith(`@media (min-width: ${width})`)).join(""),
  }));
  const fractions = new Set<string>();
  for (let columns = 1; columns <= 6; columns++) {
    for (let col = 1; col < columns; col++) {
      fractions.add(resolveGridWidth(col, columns));
      fractions.add(resolveFlexWidth(col, columns, 0, 6));
    }
  }

  const escape = (selector: string): string => selector.replace(/[.\\]/g, "\\$&");
  const percent = (block: string, selector: string): number => {
    const rule = new RegExp(
      `^ *${escape(selector)} \\{\\s*width: (?:calc\\()?(\\d+)%(?: / (\\d+)\\))?;`,
      "m"
    ).exec(block);
    return rule ? Number(rule[1]) / Number(rule[2] ?? 1) : NaN;
  };

  it("sizes every fraction up to six columns in width.css breakpoint blocks", () => {
    expect(css).not.toMatch(/:root\s*\{/);
    expect(css).not.toMatch(/--dcf-color|--dcf-palette/);
    for (const fraction of fractions) {
      const [col, columns] = fraction.split("-").map(Number);
      const expected = (col / columns) * 100;
      expect(percent(css, `.dcf-width-${fraction}`)).toBeCloseTo(expected);
      for (const { suffix, css: block } of blocks) {
        const selector = `.dcf-width-${fraction}\\${suffix}`;
        expect([selector, percent(block, selector)]).toEqual([
          selector,
          expect.any(Number),
        ]);
        expect(percent(block, selector)).toBeCloseTo(expected);
        expect(block).toMatch(
          new RegExp(`^ *${escape(selector)}(,| \\{\\n\\s*flex: initial;)`, "m")
        );
      }
    }
  });
});
