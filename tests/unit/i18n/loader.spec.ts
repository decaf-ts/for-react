import {
  I18nLoader,
  provideI18nLoader,
  recursiveMerge,
} from "../../../src/lib/i18n/Loader";
import enCatalog from "../../../src/lib/i18n/data/en.json";
import ptCatalog from "../../../src/lib/i18n/data/pt.json";

const translations: Record<string, Record<string, unknown>> = {
  "./app/assets/i18n/pt.json": { app: { title: "Application" } },
  "./lib/assets/i18n/pt.custom.json": { lib: { title: "Library" } },
  "./app/assets/i18n/en.json": { menu: { custom: "Application menu" } },
  "./deep/app/en.json": {
    errors: {
      minlength: "Custom minimum length",
      brand: { color: "purple" },
    },
  },
  "./first/app/en.json": { errors: { minlength: "From first" } },
  "./second/app/en.json": { errors: { maxlength: "From second" } },
  "./scalar/app/en.json": { errors: "No errors" },
  "./falsy/app/en.json": { custom: { empty: "", zero: 0, list: ["a", "b"] } },
  "./leak/app/en.json": { menu: { extra: "Leaked key" } },
};

function installFetch(failing: string[] = []): jest.Mock {
  const mock = jest.fn(async (url: string) => {
    if (failing.some((part) => url.includes(part))) {
      throw new Error("404 Not Found");
    }
    return {
      ok: true,
      json: async () => translations[url] ?? {},
    };
  });
  (globalThis as unknown as Record<string, unknown>).fetch = mock;
  return mock;
}

describe("library i18n catalogs", () => {
  it("defines errors.type in en and pt with matching error key sets", () => {
    const en = enCatalog as Record<string, Record<string, unknown>>;
    const pt = ptCatalog as Record<string, Record<string, unknown>>;
    expect(Object.keys(en["errors"]).sort()).toEqual(
      Object.keys(pt["errors"]).sort()
    );
    expect(en["errors"]["type"]).toBe("This value has an invalid type.");
    expect(pt["errors"]["type"]).toBe("Este valor tem um tipo inválido.");
  });
});

describe("I18nLoader", () => {
  beforeEach(() => {
    I18nLoader.cache = {};
    I18nLoader.enabled = true;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("resolves every configured translation path before merging results", async () => {
    const fetchMock = installFetch();
    const loader = new I18nLoader([
      { prefix: "./app/assets/i18n/", suffix: ".json" },
      { prefix: "./lib/assets/i18n/", suffix: ".custom.json" },
    ]);

    const result = await loader.getTranslation("pt");

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "./app/assets/i18n/pt.json",
      "./lib/assets/i18n/pt.custom.json",
    ]);
    expect(result).toMatchObject({
      app: { title: "Application" },
      lib: { title: "Library" },
    });
  });

  it("stores each merged language result in static cache", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./app/assets/i18n/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("pt");

    expect(I18nLoader.cache).toEqual({ pt: result });
  });

  it("excludes library translations when the loader is disabled", async () => {
    I18nLoader.enabled = false;
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./app/assets/i18n/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("pt");

    expect(result).toEqual({ app: { title: "Application" } });
    expect(I18nLoader.cache).toEqual({ pt: result });
  });

  it("appends a date version to configured resource suffixes", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 8, 18));
    const fetchMock = installFetch();
    const loader = new I18nLoader(
      [{ prefix: "./app/assets/i18n/", suffix: ".json" }],
      true
    );

    await loader.getTranslation("pt");

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "./app/assets/i18n/pt.json?version=202685",
    ]);
  });

  it("deep-merges a resource key that overlaps library translations", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./app/assets/i18n/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("en");

    expect(result).toMatchObject({
      menu: { collapse: "Collapse sidebar", custom: "Application menu" },
    });
  });

  it("deep-merges app overrides into library defaults at any depth", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./deep/app/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("en");

    expect(result).toMatchObject({
      errors: {
        required: "This field is required.",
        minlength: "Custom minimum length",
        brand: { color: "purple" },
      },
      menu: { collapse: "Collapse sidebar" },
    });
  });

  it("deep-merges multiple app resources into each other instead of clobbering top-level keys", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./first/app/", suffix: ".json" },
      { prefix: "./second/app/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("en");

    expect(result).toMatchObject({
      errors: {
        required: "This field is required.",
        minlength: "From first",
        maxlength: "From second",
      },
    });
  });

  it("replaces a library section wholesale when the app value is not a plain object", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./scalar/app/", suffix: ".json" },
    ]);

    const result = (await loader.getTranslation("en")) as Record<
      string,
      unknown
    >;

    expect(result["errors"]).toBe("No errors");
    expect(result).toMatchObject({ menu: { collapse: "Collapse sidebar" } });
  });

  it("keeps falsy and array app values instead of coercing them to objects", async () => {
    installFetch();
    const loader = new I18nLoader([
      { prefix: "./falsy/app/", suffix: ".json" },
    ]);

    const result = (await loader.getTranslation("en")) as Record<
      string,
      unknown
    >;

    expect(result["custom"]).toEqual({ empty: "", zero: 0, list: ["a", "b"] });
  });

  it("does not leak app overrides into the shared library catalog across loads", async () => {
    installFetch();
    const first = new I18nLoader([
      { prefix: "./leak/app/", suffix: ".json" },
    ]);
    const firstResult = await first.getTranslation("en");
    expect(firstResult).toMatchObject({
      menu: { collapse: "Collapse sidebar", extra: "Leaked key" },
    });

    const second = new I18nLoader([
      { prefix: "./missing/app/", suffix: ".json" },
    ]);
    const secondResult = (await second.getTranslation("en")) as Record<
      string,
      unknown
    >;

    expect(secondResult).toMatchObject({
      menu: { collapse: "Collapse sidebar" },
    });
    expect(secondResult["menu"]).not.toHaveProperty("extra");
  });

  it("ignores a failing translation resource without failing the rest of the catalog", async () => {
    installFetch(["./missing/"]);
    const loader = new I18nLoader([
      { prefix: "./missing/", suffix: ".json" },
      { prefix: "./app/assets/i18n/", suffix: ".json" },
    ]);

    const result = await loader.getTranslation("en");

    expect(result).toMatchObject({
      menu: { collapse: "Collapse sidebar", custom: "Application menu" },
    });
  });
});

describe("recursiveMerge", () => {
  it("merges only plain objects recursively and replaces arrays and scalars", () => {
    const target: Record<string, unknown> = {
      keep: { a: 1 },
      section: { nested: true },
      list: ["x"],
      flag: true,
      text: "value",
    };

    const result = recursiveMerge(target, {
      keep: { b: 2 },
      section: "scalar",
      list: ["y"],
      flag: false,
      text: "",
      count: 0,
      added: { deep: { value: 1 } },
    });

    expect(result).toBe(target);
    expect(result).toEqual({
      keep: { a: 1, b: 2 },
      section: "scalar",
      list: ["y"],
      flag: false,
      text: "",
      count: 0,
      added: { deep: { value: 1 } },
    });

    const withArray = recursiveMerge(
      { section: { nested: true } },
      { section: [1, 2] }
    );
    expect(withArray["section"]).toEqual([1, 2]);
  });

  it("skips prototype-polluting keys", () => {
    const polluted = JSON.parse(
      '{"__proto__":{"hacked":true},"constructor":{"x":1},"safe":"ok"}'
    );
    const merged = recursiveMerge({}, polluted);
    expect(merged["safe"]).toBe("ok");
    expect(Object.prototype.hasOwnProperty.call(merged, "__proto__")).toBe(
      false
    );
    expect(({} as Record<string, unknown>)["hacked"]).toBeUndefined();
  });
});

describe("provideI18nLoader", () => {
  it("wraps a single resource config into an array and copies the list", () => {
    expect(provideI18nLoader({ prefix: "/i18n/", suffix: ".json" })).toEqual({
      resources: [{ prefix: "/i18n/", suffix: ".json" }],
      versionedSuffix: false,
    });

    const list = [
      { prefix: "/a/", suffix: ".json" },
      { prefix: "/b/", suffix: ".json" },
    ];
    const config = provideI18nLoader(list, true);
    expect(config).toEqual({ resources: list, versionedSuffix: true });
    expect(config.resources).not.toBe(list);
  });
});
