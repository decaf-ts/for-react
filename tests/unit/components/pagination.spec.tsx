/**
 * @module tests/unit/components/pagination.spec
 * @description Proves the `DecafPagination` contract: folder/theme parity/stories/
 * registration readiness/theme override, the truncated page window and edge totals, and
 * navigation emission, table focus and bookmark gating.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafPagination,
  getPages,
  type DecafPaginationProps,
} from "../../../src/lib/components/pagination/DecafPagination";
import {
  paginationTheme,
  type IPaginationTheme,
} from "../../../src/lib/components/pagination/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const originalCache = I18nLoader.cache;

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function loadReference(relativePath: string): Record<string, unknown> {
  const source = fs
    .readFileSync(path.join(REFERENCE, relativePath), "utf8")
    .replace(/^import\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

function renderPagination(props: DecafPaginationProps) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafPaginationProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafPagination {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafPaginationProps) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function row(container: HTMLElement): HTMLElement {
  const element = container.querySelector(".dcf-pagination") as HTMLElement | null;
  if (!element) throw new Error(".dcf-pagination is not rendered");
  return element;
}

function control(container: HTMLElement, label: "Previous" | "Next"): HTMLElement {
  const element = container.querySelector(
    `[aria-label="${label}"]`
  ) as HTMLElement | null;
  if (!element) throw new Error(`[aria-label="${label}"] is not rendered`);
  return element;
}

function entries(container: HTMLElement): HTMLElement[] {
  return Array.from(
    row(container).querySelectorAll(".button, .separator")
  ) as HTMLElement[];
}

describe("DecafPagination", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/pagination/DecafPagination.tsx",
      "src/lib/components/pagination/theme.ts",
      "src/lib/components/pagination/README.md",
      "src/lib/components/pagination/DecafPagination.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/pagination/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/pagination/theme.ts");
    expect(paginationTheme).toEqual(reference["paginationTheme"]);
    expect(Object.keys(paginationTheme)).toHaveLength(5);
    expect(themeSource).toContain("export interface IPaginationTheme");
    expect(themeSource).toContain("as const satisfies IPaginationTheme");

    const story = read(
      "src/lib/components/pagination/DecafPagination.stories.tsx"
    );
    for (const name of [
      "Default",
      "Positions",
      "States",
      "Bookmarked",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read(
      "src/lib/components/pagination/DecafPagination.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    RgxComponentRegistry.registerStrict("ngx-decaf-pagination", DecafPagination, {
      override: true,
      kind: "display",
    });
    expect(RgxComponentRegistry.get("ngx-decaf-pagination")).toBe(DecafPagination);
    expect(RgxComponentRegistry.entry("ngx-decaf-pagination").kind).toBe("display");

    const strict = render(
      <React.StrictMode>
        <RgxServicesProvider>
          <DecafPagination totalPages={10} current={5} />
        </RgxServicesProvider>
      </React.StrictMode>
    );
    expect(strict.container.querySelectorAll(".dcf-pagination")).toHaveLength(1);
    strict.unmount();

    const markup = renderToStaticMarkup(
      <DecafPagination totalPages={5} current={2} />
    );
    expect(markup).toContain("dcf-paginator-container");
    expect(markup).toContain("dcf-active");

    const regular = render(
      <RgxServicesProvider>
        <DecafPagination totalPages={5} current={2} />
      </RgxServicesProvider>
    );
    expectThemeOverrideRendered<IPaginationTheme>({
      theme: paginationTheme,
      rerender: (theme) =>
        regular.rerender(
          <RgxServicesProvider>
            <DecafPagination totalPages={5} current={2} theme={theme} />
          </RgxServicesProvider>
        ),
      container: regular.container,
    });
    regular.unmount();

    const disabled = render(
      <RgxServicesProvider>
        <DecafPagination totalPages={5} current={2} disablePages />
      </RgxServicesProvider>
    );
    expectThemeOverrideRendered<IPaginationTheme>({
      theme: paginationTheme,
      rerender: (theme) =>
        disabled.rerender(
          <RgxServicesProvider>
            <DecafPagination
              totalPages={5}
              current={2}
              disablePages
              theme={theme}
            />
          </RgxServicesProvider>
        ),
      container: disabled.container,
    });
    disabled.unmount();
  });

  it("generates the truncated page window and edge totals", () => {
    for (const total of [5, 3]) {
      const pages = getPages(total);
      expect(pages.map((page) => page["index"])).toEqual(
        Array.from({ length: total }, (_, i) => i + 1)
      );
      expect(pages.map((page) => page["text"])).toEqual(
        Array.from({ length: total }, (_, i) => String(i + 1).padStart(2, "0"))
      );
      expect(pages.every((page) => page["class"] === "button")).toBe(true);
    }

    const middle = getPages(10, 5);
    expect(middle.map((page) => page["index"])).toEqual([1, 2, null, 5, null, 9, 10]);
    expect(middle.map((page) => page["text"])).toEqual([
      "01",
      "02",
      "...",
      "05",
      "...",
      "09",
      "10",
    ]);
    expect(middle[2]["class"]).toBe("button");
    expect(middle[4]["class"]).toBe("separator");

    for (const active of [1, 2]) {
      const pages = getPages(10, active);
      expect(pages.map((page) => page["index"])).toEqual([1, 2, null, 9, 10]);
      expect(pages.map((page) => page["text"])).toEqual([
        "01",
        "02",
        "...",
        "09",
        "10",
      ]);
      expect(pages.map((page) => page["class"])).toEqual([
        "button",
        "button",
        "separator",
        "button",
        "button",
      ]);
    }
    for (const active of [9, 10]) {
      const pages = getPages(10, active);
      expect(pages.map((page) => page["index"])).toEqual([1, 2, null, 9, 10]);
      expect(pages.map((page) => page["class"])).toEqual([
        "button",
        "button",
        "button",
        "button",
        "button",
      ]);
    }

    for (const pages of [
      getPages(6, 2),
      getPages(10, 5),
      getPages(10, 1),
      getPages(10, 10),
      getPages(7, 4),
      getPages(5),
    ]) {
      const numeric = pages
        .map((page) => page["index"])
        .filter((index) => index !== null);
      expect(new Set(numeric).size).toBe(numeric.length);
      for (const clazz of ["button", "separator"]) {
        expect(
          pages.filter(
            (page) => page["index"] === null && page["class"] === clazz
          ).length
        ).toBeLessThanOrEqual(1);
      }
    }
    expect(getPages(6, 2).filter((page) => page["index"] === 2)).toHaveLength(1);

    expect(getPages(8, undefined, false).map((page) => page["index"])).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(getPages(0)).toEqual([]);
    expect(getPages(Number.NaN)).toEqual([]);
    expect(getPages(undefined as unknown as number)).toEqual([]);

    for (const totalPages of [0, Number.NaN, 1]) {
      const { container, unmount } = renderPagination({ totalPages });
      expect(container.querySelector(".dcf-pagination")).toBeNull();
      unmount();
    }

    const expanded = renderPagination({ totalPages: 8, truncatePages: false });
    expect(entries(expanded.container).map((el) => el.textContent?.trim())).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
    ]);
    expanded.unmount();

    const resume = renderPagination({ totalPages: 10, current: 2 });
    const resumeEl = resume.container.querySelector(
      ".dcf-pagination-resume"
    ) as HTMLElement;
    expect(resumeEl).toBeTruthy();
    expect(resumeEl.textContent).toContain("Showing page");
    expect(resumeEl.textContent).toContain("2");
    expect(resumeEl.textContent).toContain("10");
    expect(resumeEl.querySelector("span.font-bold")).toBeTruthy();
    resume.unmount();

    const navOnly = renderPagination({
      totalPages: 10,
      current: 5,
      disablePages: true,
      truncatePages: false,
    });
    expect(entries(navOnly.container)).toHaveLength(0);
    const previous = control(navOnly.container, "Previous");
    expect(previous.classList.contains("dcf-nav")).toBe(true);
    expect(previous.classList.contains("dcf-nav-prev")).toBe(true);
    expect(previous.textContent).toContain("Previous");
    const next = control(navOnly.container, "Next");
    expect(next.classList.contains("dcf-nav")).toBe(true);
    expect(next.classList.contains("dcf-nav-next")).toBe(true);
    expect(next.textContent).toContain("Next");
    navOnly.unmount();
  });

  it("navigates emits focuses the table and gates bookmark mode", () => {
    const onClick = jest.fn();
    const view = renderPagination({
      totalPages: 10,
      truncatePages: false,
      onClick,
    });

    const pageFour = entries(view.container).find(
      (el) => el.textContent?.trim() === "04"
    ) as HTMLElement;
    fireEvent.click(pageFour);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0]).toEqual({
      name: ComponentEventNames.CLICK,
      data: { direction: "next", page: 4 },
      component: "PaginationComponent",
    });
    expect(
      row(view.container).querySelector('[aria-current="page"]')?.textContent?.trim()
    ).toBe("04");
    expect(pageFour.classList.contains("dcf-active")).toBe(true);

    fireEvent.click(pageFour);
    expect(onClick).toHaveBeenCalledTimes(1);

    const pageFive = entries(view.container).find(
      (el) => el.textContent?.trim() === "05"
    ) as HTMLElement;
    fireEvent.keyDown(pageFive, { key: "Enter" });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick.mock.calls[1][0].data).toEqual({ direction: "next", page: 5 });

    const pageThree = entries(view.container).find(
      (el) => el.textContent?.trim() === "03"
    ) as HTMLElement;
    fireEvent.click(pageThree);
    expect(onClick).toHaveBeenCalledTimes(3);
    expect(onClick.mock.calls[2][0].data).toEqual({
      direction: "previous",
      page: 3,
    });
    view.unmount();

    const target = document.createElement("div");
    const focusSpy = jest.spyOn(target, "focus");
    const table = renderPagination({
      totalPages: 10,
      current: 1,
      table: target,
    });
    fireEvent.click(entries(table.container).find((el) => el.textContent?.trim() === "02") as HTMLElement);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    table.unmount();

    const refTarget = document.createElement("div");
    const refFocusSpy = jest.spyOn(refTarget, "focus");
    const refView = renderPagination({
      totalPages: 10,
      current: 1,
      table: { current: refTarget },
    });
    fireEvent.click(control(refView.container, "Next"));
    expect(refFocusSpy).toHaveBeenCalledTimes(1);
    refView.unmount();

    const untouched = renderPagination({ totalPages: 10, current: 1 });
    expect(
      (control(untouched.container, "Previous") as HTMLElement).getAttribute(
        "aria-disabled"
      )
    ).toBe("true");
    expect(
      control(untouched.container, "Previous").getAttribute("tabindex")
    ).toBeNull();
    expect(() => fireEvent.click(control(untouched.container, "Next"))).not.toThrow();
    untouched.unmount();

    const truncated = renderPagination({ totalPages: 10, current: 7 });
    const emission = jest.fn();
    const nextView = renderPagination({
      totalPages: 10,
      current: 7,
      onClick: emission,
    });
    const ellipsis = entries(nextView.container).find(
      (el) => el.textContent?.trim() === "..."
    ) as HTMLElement;
    fireEvent.click(ellipsis);
    expect(emission).not.toHaveBeenCalled();
    fireEvent.keyDown(control(nextView.container, "Next"), { key: " " });
    expect(emission).toHaveBeenCalledTimes(1);
    expect(emission.mock.calls[0][0].data).toEqual({ direction: "next", page: 8 });
    truncated.unmount();
    nextView.unmount();

    const last = renderPagination({ totalPages: 10, current: 10, onClick: emission });
    emission.mockClear();
    const next = control(last.container, "Next");
    expect(next.classList.contains("dcf-disabled")).toBe(true);
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(next.getAttribute("tabindex")).toBeNull();
    fireEvent.click(next);
    expect(emission).not.toHaveBeenCalled();
    last.unmount();

    const beyond = renderPagination({
      totalPages: 10,
      current: 15,
      onClick: emission,
    });
    emission.mockClear();
    fireEvent.click(control(beyond.container, "Next"));
    fireEvent.click(control(beyond.container, "Previous"));
    expect(emission).not.toHaveBeenCalled();
    beyond.unmount();

    const first = renderPagination({ totalPages: 10, current: 1, onClick: emission });
    emission.mockClear();
    fireEvent.click(control(first.container, "Previous"));
    expect(emission).not.toHaveBeenCalled();
    first.unmount();

    const named = renderPagination({
      totalPages: 5,
      current: 1,
      name: "CustomPager",
      locale: "component.pagination",
      onClick: emission,
    });
    emission.mockClear();
    fireEvent.click(control(named.container, "Next"));
    expect(emission.mock.calls[0][0].component).toBe("CustomPager");
    named.unmount();

    const bookmarked = renderPagination({
      totalPages: 10,
      current: 5,
      bookMarkPagination: true,
      nextBookmark: "cursor-token",
      onClick: emission,
    });
    emission.mockClear();
    expect(row(bookmarked.container).classList.contains("dcf-bookmark-pagination")).toBe(true);
    expect(entries(bookmarked.container)).toHaveLength(0);
    expect(bookmarked.container.querySelector(".dcf-pagination-resume")).toBeNull();
    expect(control(bookmarked.container, "Previous").classList.contains("dcf-hidden")).toBe(false);
    fireEvent.click(control(bookmarked.container, "Next"));
    expect(emission).toHaveBeenCalledTimes(1);
    expect(emission.mock.calls[0][0].data).toEqual({ direction: "next", page: 6 });
    bookmarked.unmount();

    const nilCursor = renderPagination({
      totalPages: 10,
      current: 5,
      bookMarkPagination: true,
      nextBookmark: "nil",
      onClick: emission,
    });
    expect(
      control(nilCursor.container, "Previous").classList.contains("dcf-hidden")
    ).toBe(true);
    nilCursor.unmount();

    const emptyCursor = renderPagination({
      totalPages: 10,
      current: 5,
      bookMarkPagination: true,
      nextBookmark: "",
      onClick: emission,
    });
    emission.mockClear();
    const disabledNext = control(emptyCursor.container, "Next");
    expect(disabledNext.classList.contains("dcf-disabled")).toBe(true);
    expect(disabledNext.getAttribute("aria-disabled")).toBe("true");
    expect(disabledNext.getAttribute("tabindex")).toBeNull();
    fireEvent.click(disabledNext);
    expect(emission).not.toHaveBeenCalled();
    emptyCursor.unmount();

    const pastLast = renderPagination({
      totalPages: 10,
      current: 10,
      bookMarkPagination: true,
      nextBookmark: "cursor-token",
      onClick: emission,
    });
    emission.mockClear();
    expect(
      control(pastLast.container, "Next").classList.contains("dcf-disabled")
    ).toBe(false);
    fireEvent.click(control(pastLast.container, "Next"));
    expect(emission).toHaveBeenCalledTimes(1);
    expect(emission.mock.calls[0][0].data).toEqual({ direction: "next", page: 11 });
    pastLast.unmount();

    const plain = renderPagination({
      totalPages: 10,
      current: 5,
      bookMarkPagination: false,
      nextBookmark: "nil",
    });
    expect(
      control(plain.container, "Previous").classList.contains("dcf-hidden")
    ).toBe(false);
    plain.unmount();
  });
});
