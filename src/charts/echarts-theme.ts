/**
 * @module module:for-react.charts.echarts-theme
 * @description Theme resolution for ECharts options built from the app palette.
 * @summary Exports the entry's strict token-chain resolver (`resolveEChartColorToken`), shared by
 * the ECharts chart base and the curve editor so canvas colours follow the app palette tokens.
 */

/**
 * @description Converts stylesheet OKLCH values to hexadecimal colors ECharts accepts
 * @summary Values that are not a fully parsed `oklch(l c h[/ a])` expression are returned
 * unchanged, so plain hex and named colors pass through untouched.
 * @param {string} value Computed-style value.
 * @returns {string} A `#rrggbb` color, or the original value when it is not OKLCH.
 * @function
 * @memberOf module:for-react.charts.echarts-theme
 */
function toEChartsHex(value: string): string {
  const match =
    /^oklch\(\s*([\d.]+%?)\s+([\d.]+%?)\s+([\d.]+)(?:deg)?(?:\s*\/\s*[\d.]+%?)?\s*\)$/i.exec(
      value
    );
  if (!match) return value;
  const lightness = match[1].endsWith("%")
    ? Number.parseFloat(match[1]) / 100
    : Number.parseFloat(match[1]);
  const chroma = match[2].endsWith("%")
    ? (Number.parseFloat(match[2]) / 100) * 0.4
    : Number.parseFloat(match[2]);
  const hue = (Number.parseFloat(match[3]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const channels = linear.map((channel) => {
    const clamped = Math.min(1, Math.max(0, channel));
    const encoded =
      clamped <= 0.0031308
        ? clamped * 12.92
        : 1.055 * clamped ** (1 / 2.4) - 0.055;
    return Math.round(encoded * 255)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/**
 * @description Resolves one strict palette token chain to a colour ECharts can paint
 * @summary Walks the chain over the host computed style; the first non-empty member wins.
 * A member whose value is `var(--token)` is dereferenced (up to depth 8) against the same
 * style, and an `oklch(...)` result is converted to hex because ECharts canvases do not
 * evaluate CSS colour functions. When no member resolves, when a dereference comes back
 * empty, or when there is no style reader (SSR), the chain's terminal palette token is
 * returned as a `var(--dcf-color-…)` expression — never a literal. This is the single
 * strict colour policy of the charts entry: the chart base and the curve editor both
 * resolve their canvas colours through it.
 * @param {{ getPropertyValue(name: string): string } | null | undefined} style Host computed
 * style (a `CSSStyleDeclaration`); `null`/`undefined` in server rendering.
 * @param {readonly string[]} chain Ordered `--` token names; the last member is the terminal.
 * @returns {string} The resolved hex/colour, or `var(<terminal>)` when nothing resolves.
 * @function
 * @memberOf module:for-react.charts.echarts-theme
 */
export function resolveEChartColorToken(
  style: { getPropertyValue(name: string): string } | null | undefined,
  chain: readonly string[]
): string {
  const terminal = `var(${chain[chain.length - 1]})`;
  if (!style || chain.length === 0) return terminal;
  for (const name of chain) {
    let value = style.getPropertyValue(name).trim();
    if (!value) continue;
    for (let depth = 0; depth < 8; depth += 1) {
      const reference = /^var\(\s*(--[\w-]+)/.exec(value);
      if (!reference) break;
      value = style.getPropertyValue(reference[1]).trim();
      if (!value) return terminal;
    }
    return toEChartsHex(value);
  }
  return terminal;
}
