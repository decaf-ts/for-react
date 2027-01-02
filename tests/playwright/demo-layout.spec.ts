/**
 * @module tests/playwright/demo-layout.spec
 * @description Layout parity proof for the for-react demo (demo-parity spec S1/S2/S4).
 * @summary Asserts the S1 shell chrome/global style metrics (header, 240/48 menu rail,
 * 288 mobile drawer, body tokens), the S2 page frames and reference layouts (container
 * geometry, login, dashboard, model, list-model, steps-form) and saves the six evidence
 * screenshots under `workdocs/ai/specs/.history/demo-parity/evidence/`. Reference values
 * come from `../for-angular` sources/compiled CSS (read-only) and the live reference.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const SPEC_DIR = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_DIR = path.resolve(
  SPEC_DIR,
  "../../workdocs/ai/specs/.history/demo-parity/evidence"
);

async function saveScreenshot(page: Page, name: string): Promise<void> {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, name) });
}

async function gotoDashboard(page: Page): Promise<void> {
  await page.goto("/dashboard");
  await expect(page.locator("ion-content .dcf-container > .dcf-card")).toBeVisible({
    timeout: 20_000,
  });
}

async function styleOf(
  page: Page,
  selector: string
): Promise<Record<string, string | null>> {
  return page.evaluate((target) => {
    const element = document.querySelector(target);
    if (!element) return {};
    const style = getComputedStyle(element);
    return {
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      minHeight: style.minHeight,
      borderBottomWidth: style.borderBottomWidth,
      width: style.width,
      maxWidth: style.maxWidth,
      position: style.position,
      display: style.display,
      marginLeft: style.marginLeft,
    };
  }, selector);
}

test.describe("demo layout parity", () => {
  test("body uses the reference background font and scrollbar tokens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");
    await page.waitForSelector("body");
    const tokens = await page.evaluate(() => {
      const probe = document.createElement("div");
      document.body.appendChild(probe);
      const resolveColor = (value: string): string => {
        probe.style.backgroundColor = value;
        return getComputedStyle(probe).backgroundColor;
      };
      const resolveFont = (value: string): string => {
        probe.style.fontFamily = value;
        return getComputedStyle(probe).fontFamily;
      };
      const root = getComputedStyle(document.documentElement);
      const lightBody = getComputedStyle(document.body);
      const result: Record<string, string> = {
        bodyBg: lightBody.backgroundColor,
        tokenBg: resolveColor("var(--dcf-background-color)"),
        bodyFont: lightBody.fontFamily,
        tokenFont: resolveFont("var(--dcf-default-dynamic-font)"),
        scrollbar: root.getPropertyValue("--dcf-scrollbar-size").trim(),
      };
      document.documentElement.classList.add("dcf-palette-dark");
      const darkBody = getComputedStyle(document.body);
      result.darkBodyBg = darkBody.backgroundColor;
      result.darkTokenBg = resolveColor("var(--dcf-background-color)");
      document.documentElement.classList.remove("dcf-palette-dark");
      probe.remove();
      return result;
    });
    expect(tokens.bodyBg).toBe(tokens.tokenBg);
    expect(tokens.darkBodyBg).toBe(tokens.darkTokenBg);
    expect(tokens.bodyFont).toBe(tokens.tokenFont);
    expect(tokens.scrollbar).toBe("0.375rem");
  });

  test("header keeps the reference desktop spacing", async ({ page }) => {
    for (const width of [1440, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoDashboard(page);
      const header = await styleOf(page, "header.dcf-header");
      expect(header.minHeight).toBe("64px");
      expect(header.paddingLeft).toBe("40px");
      expect(header.paddingRight).toBe("40px");
      expect(header.paddingTop).toBe("12px");
      expect(header.paddingBottom).toBe("12px");
      expect(header.borderBottomWidth).toBe("1px");
      const box = await page.locator("header.dcf-header").boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(width - 240);
      if (width === 1440) {
        await saveScreenshot(page, "after-dashboard-1440.png");
      } else {
        await saveScreenshot(page, "after-dashboard-1280.png");
      }
    }
  });

  test("header adapts padding search and menu toggle at mobile and xl", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoDashboard(page);
    let header = await styleOf(page, "header.dcf-header");
    expect(header.paddingLeft).toBe("15px");
    expect(header.paddingRight).toBe("15px");
    await expect(page.locator(".dcf-header-menu-toggle")).toBeVisible();
    await expect(page.locator(".dcf-header-search")).toBeHidden();
    await saveScreenshot(page, "after-dashboard-375.png");

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect
      .poll(async () => (await styleOf(page, ".dcf-header-search")).display)
      .not.toBe("none");
    header = await styleOf(page, "header.dcf-header");
    expect(header.paddingLeft).toBe("40px");
    const search = await page.locator(".dcf-header-search").boundingBox();
    expect(Math.round(search?.width ?? 0)).toBe(430);
    const toggle = await styleOf(page, ".dcf-header-menu-toggle");
    expect(toggle.display).toBe("none");
  });

  test("desktop menu sits in flow at 240px and the content starts at 240px", async ({
    page,
  }) => {
    for (const width of [1440, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await gotoDashboard(page);
      const menu = await styleOf(
        page,
        "ion-menu.dcf-imenu.dcf-imenu-no-hover"
      );
      expect(menu.position).toBe("relative");
      const menuBox = await page
        .locator("ion-menu.dcf-imenu.dcf-imenu-no-hover")
        .boundingBox();
      expect(Math.round(menuBox?.width ?? 0)).toBe(240);
      const mainBox = await page.locator("#dcf-shell-main").boundingBox();
      expect(Math.round(mainBox?.x ?? 0)).toBe(240);
      expect(Math.round(mainBox?.width ?? 0)).toBe(width - 240);
    }
  });

  test("collapse button closes the menu into a 48px rail and updates its label", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoDashboard(page);
    await page.locator(".dcf-menu-collapse-button").click();
    await expect
      .poll(async () =>
        Math.round(
          (await page.locator("ion-menu.dcf-imenu").boundingBox())?.width ?? 0
        )
      )
      .toBe(48);
    await expect
      .poll(async () =>
        Math.round((await page.locator("#dcf-shell-main").boundingBox())?.x ?? 0)
      )
      .toBe(48);
    const label = await styleOf(page, ".dcf-menu-leaf-label");
    expect(label.display).toBe("none");
    await expect(page.locator(".dcf-menu-collapse-button")).toHaveAttribute(
      "aria-label",
      "Expand sidebar"
    );
  });

  test("menu items navigate and mark the active route", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoDashboard(page);
    await page.locator('a[href="/features/steps-form"]').click();
    await expect(page).toHaveURL(/\/features\/steps-form$/);
    await expect(page.locator('a[href="/features/steps-form"]')).toHaveClass(
      /menu-item-child-active|menu-item-active/
    );
    const menuBox = await page.locator("ion-menu.dcf-imenu").boundingBox();
    expect(Math.round(menuBox?.width ?? 0)).toBe(240);
  });

  test("mobile menu opens as a 288px drawer with a backdrop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoDashboard(page);
    await page.locator(".dcf-header-menu-toggle").click();
    await expect
      .poll(async () => Math.round((await page.locator("aside").boundingBox())?.width ?? 0))
      .toBe(288);
    const drawer = await page.evaluate(() => {
      const menu = document.querySelector("ion-menu.dcf-imenu") as HTMLElement;
      const inner = menu?.shadowRoot?.querySelector(".menu-inner");
      const aside = menu?.querySelector("aside");
      const backdrop = menu?.shadowRoot?.querySelector("ion-backdrop");
      const innerBox = inner?.getBoundingClientRect();
      const backdropBox = backdrop?.getBoundingClientRect();
      return {
        innerWidth: innerBox ? Math.round(innerBox.width) : 0,
        asideMaxWidth: aside ? getComputedStyle(aside).maxWidth : null,
        backdropDisplay: backdrop ? getComputedStyle(backdrop).display : null,
        backdropWidth: backdropBox ? Math.round(backdropBox.width) : 0,
        backdropHeight: backdropBox ? Math.round(backdropBox.height) : 0,
      };
    });
    expect(drawer.innerWidth).toBe(288);
    expect(drawer.asideMaxWidth).toBe("100%");
    expect(drawer.backdropDisplay).toBe("block");
    expect(drawer.backdropWidth).toBe(375);
    expect(drawer.backdropHeight).toBe(812);
    await expect(page.locator("ion-backdrop")).toBeVisible();
    await saveScreenshot(page, "after-mobile-menu-open-375.png");

    // Wait for the drawer open transition to settle before dismissing through the backdrop.
    await expect(page.locator("ion-menu.dcf-imenu")).toHaveClass(/show-menu/);
    await page.waitForTimeout(400);
    await page.locator("ion-backdrop").click({ position: { x: 350, y: 400 } });
    await expect(page.locator("ion-menu.dcf-imenu")).not.toHaveClass(/show-menu/);
  });

  test("every demo route renders the ion-content container card frame", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const routes = [
      "dashboard",
      "demos/fieldset",
      "features/steps-form",
      "demos/listOnly",
      "builders/dashboard",
      "features/code-editor",
      "features/barcode-model",
      "features/math",
      "features/cron-selector",
      "features/gantt",
      "features/calendar",
      "features/kanban",
      "features/scrum",
      "features/storyboard",
      "features/charts",
      "features/ascii",
    ];
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of routes) {
      await page.goto(`/${route}`);
      await expect(page.locator("ion-content .dcf-container > .dcf-card")).toBeVisible({
        timeout: 20_000,
      });
      if (route !== "demos/fieldset" && route !== "demos/listOnly") {
        await expect(
          page.locator('.dcf-card-title.mb-6, [role="heading"][aria-level="1"], h2').first()
        ).toBeVisible();
      }
    }
    await page.goto("/dashboard");
    await expect(page.locator("ion-content .dcf-container > .dcf-card")).toBeVisible({
      timeout: 20_000,
    });
    const container = await styleOf(page, ".dcf-container");
    expect(container.maxWidth).toBe("none");
    expect(container.paddingLeft).toBe("40px");
    expect(container.paddingRight).toBe("40px");
    expect(container.paddingTop).toBe("30px");
    expect(container.paddingBottom).toBe("30px");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await expect(page.locator("ion-content .dcf-container > .dcf-card")).toBeVisible({
      timeout: 20_000,
    });
    const mobile = await styleOf(page, ".dcf-container");
    expect(mobile.paddingLeft).toBe("15px");
    expect(mobile.paddingRight).toBe("15px");
  });

  test("login matches the reference logo card and viewport frame", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");
    await expect(page.locator('ion-content[data-testid="login-page"]')).toBeVisible();
    const frame = await page.evaluate(() => {
      const loginPage = document.querySelector(".dcf-login-page") as HTMLElement;
      const container = document.querySelector(
        ".dcf-card-container"
      ) as HTMLElement;
      const logo = document.querySelector("#dcf-logo img") as HTMLImageElement;
      const card = document.querySelector(
        ".dcf-login-page .dcf-card"
      ) as HTMLElement;
      const loginStyle = getComputedStyle(loginPage);
      return {
        paddingTop: loginStyle.paddingTop,
        minHeight: loginStyle.minHeight,
        logoWidthAttr: logo?.getAttribute("width"),
        logoBoxWidth: Math.round(logo?.getBoundingClientRect().width ?? 0),
        logoSrc: logo?.getAttribute("src"),
        containerMaxWidth: getComputedStyle(container).maxWidth,
        cardClass: card?.className,
        hasCardTitle: !!document.querySelector(".dcf-card-title"),
        hasLogoText: !!document.querySelector(".dcf-logo-title, .dcf-logo-text"),
      };
    });
    expect(frame.paddingTop).toBe("135px");
    expect(frame.minHeight).toBe("900px");
    expect(frame.logoWidthAttr).toBe("220");
    expect(frame.logoBoxWidth).toBe(220);
    expect(frame.logoSrc).toMatch(/\/assets\/images\/decaf-logo\.svg$/);
    expect(frame.containerMaxWidth).toBe("400px");
    for (const className of [
      "dcf-card",
      "bg-white",
      "dark:bg-gray-800",
      "rounded-xl",
      "shadow-lg",
      "border",
      "border-gray-100",
      "dark:border-gray-700",
      "p-6",
    ]) {
      expect([className, frame.cardClass.includes(className)]).toEqual([
        className,
        true,
      ]);
    }
    expect(frame.hasCardTitle).toBe(false);
    expect(frame.hasLogoText).toBe(false);
    await saveScreenshot(page, "after-login-1440.png");

    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await expect(page.locator(".dcf-card-container")).toBeVisible();
    const mobileWidth = await page.evaluate(
      () =>
        getComputedStyle(
          document.querySelector(".dcf-card-container") as HTMLElement
        ).maxWidth
    );
    expect(parseFloat(mobileWidth)).toBeCloseTo(375 * 0.95, 1);
  });

  test("login submit stores loggedUser and navigates to dashboard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");
    await page.locator('input[name="username"]').fill("User");
    await page.locator('input[name="password"]').fill("Passd-123");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/dashboard$/);
    expect(
      await page.evaluate(
        () => (window as unknown as Record<string, unknown>).loggedUser
      )
    ).toBe("User");
    await page.evaluate(() => {
      (window as unknown as Record<string, unknown>).loggedUser = undefined;
    });

    await page.goto("/login");
    await page.locator('input[name="username"]').fill("");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator(".dcf-error-message").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as unknown as Record<string, unknown>).loggedUser
      )
    ).toBeUndefined();
  });

  test("model page uses the reference centered 56rem frame", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/model/Category/create");
    await expect(
      page.locator('ion-content[data-testid="model-page"] .dcf-model-page')
    ).toBeVisible({ timeout: 20_000 });
    const frame = await page.evaluate(() => {
      const modelPage = document.querySelector(".dcf-model-page") as HTMLElement;
      const container = document.querySelector(
        ".dcf-page-container"
      ) as HTMLElement;
      const style = getComputedStyle(modelPage);
      const containerStyle = getComputedStyle(container);
      const directCards = container.querySelectorAll(":scope > .dcf-card");
      const h1 = container.querySelector("h1") as HTMLElement;
      return {
        display: style.display,
        justifyContent: style.justifyContent,
        paddingTop: style.paddingTop,
        paddingBottom: style.paddingBottom,
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        maxWidth: containerStyle.maxWidth,
        containerWidth: Math.round(container.getBoundingClientRect().width),
        directCards: directCards.length,
        h1Class: h1?.className,
      };
    });
    expect(frame.display).toBe("flex");
    expect(frame.justifyContent).toBe("center");
    expect(frame.paddingTop).toBe("24px");
    expect(frame.paddingBottom).toBe("24px");
    expect(frame.paddingLeft).toBe("16px");
    expect(frame.paddingRight).toBe("16px");
    expect(frame.maxWidth).toBe("896px");
    expect(frame.directCards).toBe(1);
    expect(frame.h1Class).toBe(
      "text-2xl font-bold text-gray-900 dark:text-white"
    );
  });

  test("list model renders inside ion-content without infinite scroll warnings", async ({
    page,
  }) => {
    const messages: string[] = [];
    page.on("console", (message) => {
      messages.push(message.text());
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/model/Category");
    await expect(
      page.locator("ion-content .dcf-list-component, ion-content .dcf-list")
    ).toBeVisible({ timeout: 20_000 });
    await expect(
      page.locator("ion-content ion-item.dcf-list-item")
    ).toHaveCount(6);
    await page.waitForTimeout(500);
    expect(
      messages.filter((message) =>
        /must be used inside ion-content/i.test(message)
      )
    ).toEqual([]);
  });

  test("steps form renders the wizard inside the page frame without errors", async ({
    page,
  }) => {
    const messages: string[] = [];
    page.on("console", (message) => {
      messages.push(message.text());
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/features/steps-form");
    await expect(page.locator("ion-content .dcf-container > .dcf-card")).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page.locator('.dcf-card-title.mb-6, [role="heading"][aria-level="1"], h2').first()
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="fieldset-form-area"]')
    ).toBeVisible();
    await page.waitForTimeout(500);
    expect(
      messages.filter((message) =>
        /Property 'page' is required/i.test(message)
      )
    ).toEqual([]);
    await saveScreenshot(page, "after-steps-form-1440.png");
  });
});
