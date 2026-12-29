import fs from "fs";
import path from "path";
import { OperationKeys } from "@decaf-ts/db-decorators";
import * as helpers from "../../../src/lib/utils/helpers";
import {
  ComponentKeys,
  FORM_LAYOUT_GAP,
  FormLayoutGaps,
  InputComponentErrors,
} from "../../../src/lib/utils/constants";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import {
  getLocaleContext,
  getLocaleContextByKey,
} from "../../../src/lib/i18n/Loader";

describe("helpers surface", () => {
  it("exports the complete helper surface", () => {
    const surface = [
      "isFormOperation",
      "getComponentFinalTitle",
      "sanitizeHtml",
      "mapperProperty",
      "itemMapper",
      "dataMapper",
      "resolveAcceptAttribute",
      "validateFileConstraints",
      "copyToClipboard",
      "escapeHtml",
      "isObject",
      "getInObject",
      "isDefinitionVisibilityHidden",
      "resolveDefinitionVisibility",
      "resolveFormLayoutGap",
      "mergeTheme",
      "getWindow",
    ];
    surface.forEach((name) => {
      expect(typeof (helpers as unknown as Record<string, unknown>)[name]).toBe(
        "function"
      );
    });
  });

  it("classifies READ and DELETE as non-form operations", () => {
    expect(helpers.isFormOperation(undefined)).toBe(true);
    expect(helpers.isFormOperation(OperationKeys.CREATE)).toBe(true);
    expect(helpers.isFormOperation(OperationKeys.UPDATE)).toBe(true);
    expect(helpers.isFormOperation("custom")).toBe(true);
    expect(helpers.isFormOperation(OperationKeys.READ)).toBe(false);
    expect(helpers.isFormOperation(OperationKeys.DELETE)).toBe(false);
  });

  it("sanitizeHtml strips tags and passes non-strings through", () => {
    expect(helpers.sanitizeHtml("<b>Hello</b>")).toBe("Hello");
    expect(helpers.sanitizeHtml("<div class='x'>Text</div>")).toBe("Text");
    expect(helpers.sanitizeHtml(42 as unknown as string)).toBe(42);
  });
});

describe("mapper helpers", () => {
  it("resolves string and object mapper entries", () => {
    const valueParserFn = (): string => "formatted";
    expect(helpers.mapperProperty("title", "x")).toBe("title");
    expect(helpers.mapperProperty({ property: "createdAt" }, "info")).toBe(
      "createdAt"
    );
    expect(helpers.mapperProperty({ valueParserFn }, "info")).toBe("info");
    expect(helpers.mapperProperty(null, "a")).toBeNull();
    expect(helpers.mapperProperty(undefined, "b")).toBeUndefined();
    expect(helpers.mapperProperty("", "c")).toBe("");
  });

  it("maps object entries like their string entries and keeps nullish values", () => {
    const valueParserFn = (): string => "formatted";
    const record = { createdAt: "2026-10-14" };
    const stringEntry = helpers.itemMapper(record, { info: "createdAt" });
    const objectEntry = helpers.itemMapper(record, {
      info: { property: "createdAt", valueParserFn },
    });
    expect(objectEntry["info"]).toBe(stringEntry["info"]);

    const output = helpers.itemMapper(
      { x: "X" },
      { a: null, b: undefined, c: "", d: "x" }
    );
    expect(output).toEqual({ a: null, b: undefined, c: "", d: "X" });

    const nested = helpers.itemMapper(
      { user: { profile: { name: "Ada" } } },
      { label: "user.profile.name" }
    );
    expect(nested["label"]).toBe("Ada");

    const mapped = helpers.dataMapper([{ a: "X" }], { value: "a" });
    expect(mapped).toEqual([{ value: "X" }]);
  });
});

describe("file constraint helpers", () => {
  it("accepts matching types and rejects mismatched types and oversized files", () => {
    const file = new File(["abc"], "photo.png", { type: "image/png" });

    expect(
      helpers.resolveAcceptAttribute(undefined)
    ).toBe("");
    expect(helpers.resolveAcceptAttribute("image/*")).toBe("image/*");
    expect(helpers.resolveAcceptAttribute(["image/png", ".jpg"])).toBe(
      "image/png,.jpg"
    );

    expect(helpers.validateFileConstraints(file, "*", undefined)).toBe(true);
    expect(helpers.validateFileConstraints(file, "image/*", undefined)).toBe(
      true
    );
    expect(
      helpers.validateFileConstraints(file, "image/png", undefined)
    ).toBe(true);
    expect(
      helpers.validateFileConstraints(file, ["application/pdf", "png"], undefined)
    ).toBe(true);
    expect(
      helpers.validateFileConstraints(file, "application/pdf", undefined)
    ).toBe(InputComponentErrors.notAllowed);
    expect(helpers.validateFileConstraints(file, "image/png", 2)).toBe(
      InputComponentErrors.maxSize
    );
    expect(helpers.validateFileConstraints(file, "image/png", 10)).toBe(true);
  });
});

describe("resolveFormLayoutGap", () => {
  it("keeps form gaps and maps the grid vocabulary", () => {
    for (const gap of ["default", "small", "medium", "large", "none"]) {
      expect(helpers.resolveFormLayoutGap(gap)).toBe(gap);
      expect(Object.values(FormLayoutGaps)).toContain(gap);
    }
    expect(helpers.resolveFormLayoutGap("collapse")).toBe("none");
    expect(helpers.resolveFormLayoutGap("")).toBe("default");
    expect(helpers.resolveFormLayoutGap(undefined)).toBe("medium");
    expect(helpers.resolveFormLayoutGap("xlarge")).toBe("medium");
    expect(helpers.resolveFormLayoutGap(3)).toBe("medium");
    expect(FORM_LAYOUT_GAP).toBe("medium");
  });
});

describe("mergeTheme", () => {
  const base = { a: "x", m: { p: "1", q: "2" } };

  it("merges one level without mutating either argument", () => {
    const copy = helpers.mergeTheme(base, undefined);
    expect(copy).toEqual(base);
    expect(copy).not.toBe(base);

    const override = { a: "y", m: { p: "9" }, missing: undefined };
    const result = helpers.mergeTheme(base, override);
    expect(result).toEqual({ a: "y", m: { p: "9", q: "2" } });
    expect(base).toEqual({ a: "x", m: { p: "1", q: "2" } });
    expect(override).toEqual({ a: "y", m: { p: "9" }, missing: undefined });

    expect(helpers.mergeTheme({ m: { p: "1" } }, { m: ["replaced"] as unknown as { p?: string } })).toEqual({
      m: ["replaced"],
    });
  });
});

describe("escapeHtml, isObject and getInObject", () => {
  it("escapes markup characters and reads objects safely", () => {
    expect(helpers.escapeHtml('<b>&"\'')).toBe("&lt;b&gt;&amp;&quot;&#39;");
    expect(helpers.escapeHtml({})).toBe("[object Object]");

    expect(helpers.isObject(null)).toBe(false);
    expect(helpers.isObject("text")).toBe(false);
    expect(helpers.isObject(1)).toBe(false);
    expect(helpers.isObject({})).toBe(true);

    expect(helpers.getInObject({ a: 1 }, "a")).toBe(1);
    expect(helpers.getInObject({ a: null }, "a")).toBeUndefined();
    expect(helpers.getInObject("text", "a")).toBeUndefined();
    expect(helpers.getInObject(null, "a")).toBeUndefined();
  });
});

describe("resolveDefinitionVisibility", () => {
  it("resolves visibility with inherited hidden and includeHidden", () => {
    const hidden = { props: { visibility: { hidden: true } } };
    expect(helpers.isDefinitionVisibilityHidden(hidden.props)).toBe(true);
    expect(helpers.isDefinitionVisibilityHidden({ hidden: true })).toBe(false);

    expect(helpers.resolveDefinitionVisibility(hidden)).toEqual({
      renderDenied: false,
      isBooleanHidden: true,
      includeHidden: false,
      shouldSkip: true,
      shouldRenderHidden: false,
    });

    expect(
      helpers.resolveDefinitionVisibility({
        props: { visibility: { hidden: true }, includeHidden: true },
      })
    ).toMatchObject({
      isBooleanHidden: true,
      includeHidden: true,
      shouldSkip: false,
      shouldRenderHidden: true,
    });

    expect(
      helpers.resolveDefinitionVisibility(undefined, {
        inheritedHidden: true,
        inheritedIncludeHidden: true,
      })
    ).toMatchObject({
      isBooleanHidden: true,
      includeHidden: true,
      shouldSkip: false,
      shouldRenderHidden: true,
    });

    expect(
      helpers.resolveDefinitionVisibility({ renderSatisfied: false })
    ).toMatchObject({
      renderDenied: true,
      shouldSkip: true,
      shouldRenderHidden: false,
    });
  });
});

describe("window helper migration", () => {
  it("removes the window module and aligns getWindow getLocaleFromClassName and formatDate", () => {
    const root = path.resolve(__dirname, "../../..");
    expect(fs.existsSync(path.join(root, "src/lib/utils/window.ts"))).toBe(
      false
    );
    const common = fs.readFileSync(
      path.join(root, "src/lib/for-react-common.ts"),
      "utf8"
    );
    const agent = fs.readFileSync(
      path.join(root, "src/agent/react/useAgentChat.ts"),
      "utf8"
    );
    expect(common).toContain("./utils/helpers.js");
    expect(common).not.toContain("utils/window");
    expect(agent).toContain("utils/helpers.js");
    expect(agent).not.toContain("utils/window");

    expect(helpers.getWindow()).toBe(window);
    expect(helpers.getLocaleFromClassName("a.b.c" as unknown as string)).toBe(
      "a.b.c"
    );
    expect(
      helpers.getLocaleFromClassName("MyModel" as unknown as string)
    ).toBe("model.my");
    expect(helpers.formatDate(new Date("not-a-date"))).toBe("");
    expect(helpers.formatDate("2024-01-02", "en")).not.toBe("");
  });
});

describe("copyToClipboard", () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    "clipboard"
  );
  const originalSecure = Object.getOwnPropertyDescriptor(
    window,
    "isSecureContext"
  );
  const originalExecCommand = Object.getOwnPropertyDescriptor(
    document,
    "execCommand"
  );

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, "clipboard", originalClipboard);
    } else {
      delete (navigator as unknown as Record<string, unknown>)["clipboard"];
    }
    if (originalSecure) {
      Object.defineProperty(window, "isSecureContext", originalSecure);
    }
    if (originalExecCommand) {
      Object.defineProperty(document, "execCommand", originalExecCommand);
    }
    jest.restoreAllMocks();
  });

  it("copies through the clipboard api and falls back to a hidden textarea", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, "isSecureContext", {
      value: true,
      configurable: true,
      writable: true,
    });
    const execCommand = jest.fn(() => true);
    Object.defineProperty(document, "execCommand", {
      value: execCommand,
      configurable: true,
      writable: true,
    });

    await helpers.copyToClipboard("from-clipboard");
    expect(writeText).toHaveBeenCalledWith("from-clipboard");
    expect(execCommand).not.toHaveBeenCalled();

    writeText.mockRejectedValueOnce(new Error("denied"));
    await helpers.copyToClipboard("fallback-after-error");
    expect(execCommand).toHaveBeenCalledWith("copy");

    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    execCommand.mockClear();
    await helpers.copyToClipboard("fallback-no-api");
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });
});

describe("getComponentFinalTitle", () => {
  it("qualifies a bare title with the locale and keeps a full key", async () => {
    const phrase = jest.fn(async (key: string) =>
      key === "component.dcf_page.title"
        ? "Page title"
        : key === "menu.features.codeEditor"
        ? "Code Editor"
        : key
    );
    const service = { phrase } as unknown as RgxTranslateService;

    await expect(
      helpers.getComponentFinalTitle(
        "menu.features.codeEditor",
        "component.dcf_page",
        true,
        service
      )
    ).resolves.toBe("Code Editor");
    expect(phrase).toHaveBeenCalledWith("menu.features.codeEditor");

    await expect(
      helpers.getComponentFinalTitle(
        "title",
        "component.dcf_page",
        true,
        service
      )
    ).resolves.toBe("Page title");
    expect(phrase).toHaveBeenCalledWith("component.dcf_page.title");
  });

  it("uses the title component key for an empty title and skips translation when disabled", async () => {
    const phrase = jest.fn(async (key: string) =>
      key === "component.page.title" ? "Translated" : key
    );
    const service = { phrase } as unknown as RgxTranslateService;

    await expect(
      helpers.getComponentFinalTitle("", "component.page", true, service)
    ).resolves.toBe("Translated");
    expect(phrase).toHaveBeenCalledWith(`component.page.${ComponentKeys.title}`);

    phrase.mockClear();
    await expect(
      helpers.getComponentFinalTitle(
        "menu.features.codeEditor",
        "component.page",
        false,
        service
      )
    ).resolves.toBe("menu.features.codeEditor");
    expect(phrase).not.toHaveBeenCalled();

    await expect(
      helpers.getComponentFinalTitle("", "component.page", false, service)
    ).resolves.toBe(ComponentKeys.title);
  });
});

describe("locale helpers", () => {
  it("getLocaleContext delegates and getLocaleContextByKey preserves phrases", () => {
    expect(getLocaleContext("MyModel" as unknown as string)).toBe(
      helpers.getLocaleFromClassName("MyModel" as unknown as string)
    );
    expect(getLocaleContext("a.b" as unknown as string)).toBe("a.b");

    expect(getLocaleContextByKey("en", "")).toBe("en");
    expect(getLocaleContextByKey("en", undefined)).toBe("en");
    expect(getLocaleContextByKey("", "hello world")).toBe("hello world");
    expect(getLocaleContextByKey("en", "en.title")).toBe("en.title");
    expect(getLocaleContextByKey("en", "hello world")).toBe("en.hello.world");
  });
});
