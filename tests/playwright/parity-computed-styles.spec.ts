/**
 * @module tests/playwright/parity-computed-styles.spec
 * @description Cross-app computed-style parity proof for Phase 1 (CSS and theme).
 * @summary Loads the same page on the for-react demo (baseURL, 8111) and the read-only
 * for-angular reference (FOR_ANGULAR_URL, default 8110) and compares computed font, colour,
 * padding, border, radius and geometry of header, menu row and icon, container, card, field,
 * label and button in light and dark at 1440px and 375px. Known differences outside
 * `plan.md` "Differences from the source" are limited to the documented exception list:
 * - submit button box at 375px: React renders the button as the root element while Angular
 *   wraps the inner `<button>` in the `ngx-decaf-button` host
 *   (TICKET-31-12-2026-01-mobile-submit-button-box-parity-with-for.md).
 */
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";

const REFERENCE_URL = process.env["FOR_ANGULAR_URL"] || "http://localhost:8110";
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
];
const SCHEMES = ["light", "dark"] as const;
const PAGES = ["/login", "/dashboard"] as const;

const SELECTORS: Readonly<Record<string, string>> = {
  header: "header",
  menu: "ion-menu aside",
  menuRow: ".dcf-menu-leaf-link",
  menuIcon: ".dcf-menu-leaf-link .tabler-icon",
  container: ".dcf-container",
  card: ".dcf-card",
  field: ".dcf-crud-field",
  input: ".dcf-crud-field input",
  label: "label.dcf-label",
  button: "button[type=submit]",
};

/** Documented exception: React button root vs Angular `ngx-decaf-button` host at mobile. */
const EXCEPTIONS = new Set(["375 button.box"]);

async function grab(
  browser: Browser,
  baseURL: string,
  viewport: { width: number; height: number },
  scheme: (typeof SCHEMES)[number],
  route: string
): Promise<Record<string, Record<string, string> | null>> {
  const context: BrowserContext = await browser.newContext({
    viewport,
    colorScheme: scheme,
  });
  await context.addInitScript(
    (value) => localStorage.setItem("dcf-color-scheme", value),
    scheme
  );
  const page = await context.newPage();
  try {
    await page.goto(baseURL + route, { waitUntil: "networkidle" }).catch(() => {});
    await page.waitForTimeout(1100);
    return await page.evaluate((selectors) => {
      const result: Record<string, Record<string, string> | null> = {};
      for (const [key, selector] of Object.entries(selectors)) {
        const element = document.querySelector(selector);
        if (!element) {
          result[key] = null;
          continue;
        }
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        result[key] = {
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          color: style.color,
          backgroundColor: style.backgroundColor,
          padding: [
            style.paddingTop,
            style.paddingRight,
            style.paddingBottom,
            style.paddingLeft,
          ].join(" "),
          border: [
            style.borderTopWidth,
            style.borderTopStyle,
            style.borderTopColor,
          ].join(" "),
          borderRadius: style.borderRadius,
          box: [
            Math.round(box.x),
            Math.round(box.y),
            Math.round(box.width),
            Math.round(box.height),
          ].join(","),
        };
      }
      return result;
    }, SELECTORS);
  } finally {
    await context.close();
  }
}

test.describe("computed style parity with for-angular", () => {
  test.skip(
    !!process.env["CI"] && !process.env["FOR_ANGULAR_URL"],
    "reference app is not started by the Playwright config"
  );

  test.beforeAll(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(REFERENCE_URL, { signal: controller.signal });
      if (!response.ok) throw new Error(`status ${response.status}`);
    } catch (error) {
      test.skip(true, `for-angular reference unreachable at ${REFERENCE_URL}: ${String(error)}`);
    } finally {
      clearTimeout(timer);
    }
  });

  for (const viewport of VIEWPORTS) {
    for (const scheme of SCHEMES) {
      for (const route of PAGES) {
        test(`${viewport.width}px ${scheme} ${route} matches computed styles`, async ({
          browser,
          baseURL,
        }) => {
          const reference = await grab(
            browser,
            REFERENCE_URL,
            viewport,
            scheme,
            route
          );
          const react = await grab(
            browser,
            baseURL || "http://localhost:8111",
            viewport,
            scheme,
            route
          );
          const differences: string[] = [];
          for (const [key, actual] of Object.entries(react)) {
            const expected = reference[key];
            if (!actual || !expected) {
              if (!!actual !== !!expected) {
                differences.push(
                  `${key}: presence reference=${!!expected} react=${!!actual}`
                );
              }
              continue;
            }
            for (const [property, value] of Object.entries(actual)) {
              const exceptionKey = `${viewport.width} ${key}.${property}`;
              if (EXCEPTIONS.has(exceptionKey)) continue;
              if (expected[property] !== value) {
                differences.push(
                  `${key}.${property}: reference=${expected[property]} react=${value}`
                );
              }
            }
          }
          expect(differences).toEqual([]);
          // The mobile exception must remain a box-only difference (same rendered height).
          if (viewport.width === 375 && react["button"] && reference["button"]) {
            const [rx, ry, rw, rh] = react["button"]["box"].split(",");
            const [ax, ay, aw, ah] = reference["button"]["box"].split(",");
            expect([ry, rh]).toEqual([ay, ah]);
            expect([rx, rw]).not.toEqual([ax, aw]);
          }
        });
      }
    }
  }
});
