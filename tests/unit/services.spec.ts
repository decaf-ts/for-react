import { Context, pk } from "@decaf-ts/core";
import type { RamFlags } from "@decaf-ts/core/ram";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { WindowColorSchemes } from "../../src/lib/engine/constants";
import { SessionRamAdapter } from "../../src/lib/engine/SessionRamAdapter";
import { RgxMediaService } from "../../src/lib/services/RgxMediaService";
import {
  I18nLoader,
  recursiveMerge,
  provideI18nLoader,
} from "../../src/lib/i18n/Loader";

const originalFetch = (globalThis as unknown as Record<string, unknown>).fetch;

function installFetch(implementation: (...args: unknown[]) => Promise<unknown>) {
  const mock = jest.fn(implementation);
  (globalThis as unknown as Record<string, unknown>).fetch = mock;
  return mock;
}

afterAll(() => {
  (globalThis as unknown as Record<string, unknown>).fetch = originalFetch;
});

describe("RgxMediaService", () => {
  it("exposes a stable snapshot store", () => {
    const service = new RgxMediaService();
    try {
      const snapshot = service.getSnapshot();
      expect(service.getSnapshot()).toBe(snapshot);
      expect(snapshot.colorScheme).toBe(WindowColorSchemes.light);
      const listener = jest.fn();
      const unsubscribe = service.subscribe(listener);
      expect(typeof unsubscribe).toBe("function");
      unsubscribe();
    } finally {
      service.dispose();
    }
  });

  it("loads svg markup through fetch and ignores empty paths", async () => {
    const fetch = installFetch(async () => ({
      text: async () => "<svg></svg>",
    }));
    const service = new RgxMediaService();
    const target = document.createElement("div");
    try {
      await service.loadSvg("/x.svg", target);
      expect(fetch).toHaveBeenCalledWith("/x.svg");
      expect(target.innerHTML).toContain("<svg");
      await service.loadSvg("", target);
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      service.dispose();
    }
  });
});

describe("I18nLoader", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("fetches, merges and caches translations from every resource", async () => {
    const fetch = installFetch(async () => ({
      ok: true,
      json: async () => ({
        errors: { required: "Override required" },
        custom: { greeting: "Hi" },
      }),
    }));

    const loader = new I18nLoader([{ prefix: "/i18n/", suffix: ".json" }]);
    const result = await loader.getTranslation("en");

    expect(fetch).toHaveBeenCalledWith("/i18n/en.json");
    expect((result.custom as Record<string, unknown>).greeting).toBe("Hi");
    expect((result.errors as Record<string, unknown>).required).toBe(
      "Override required"
    );
    expect((result.errors as Record<string, unknown>).email).toBe(
      "This field must be a valid email address."
    );
    expect(I18nLoader.cache["en"]).toBe(result);
  });

  it("adds a versioned suffix when configured", async () => {
    const fetch = installFetch(async () => ({
      ok: true,
      json: async () => ({}),
    }));

    const loader = new I18nLoader(
      [{ prefix: "/i18n/", suffix: ".json" }],
      true
    );
    await loader.getTranslation("en");

    expect(fetch.mock.calls[0][0]).toMatch(
      /^\/i18n\/en\.json\?version=\d+$/
    );
  });

  it("falls back to library translations when the resource is unavailable", async () => {
    installFetch(async () => ({
      ok: false,
      json: async () => ({}),
    }));
    const notOk = await new I18nLoader([
      { prefix: "/i18n/", suffix: ".json" },
    ]).getTranslation("en");
    expect((notOk.errors as Record<string, unknown>).required).toBe(
      "This field is required."
    );

    installFetch(async () => {
      throw new Error("network");
    });
    const threw = await new I18nLoader([
      { prefix: "/i18n/", suffix: ".json" },
    ]).getTranslation("en");
    expect((threw.errors as Record<string, unknown>).required).toBe(
      "This field is required."
    );
  });

  it("omits library translations when disabled but still merges resources", async () => {
    installFetch(async () => ({
      ok: true,
      json: async () => ({ custom: { flag: true } }),
    }));
    I18nLoader.enabled = false;
    try {
      const result = await new I18nLoader([
        { prefix: "/i18n/", suffix: ".json" },
      ]).getTranslation("en");
      expect(result.errors).toBeUndefined();
      expect(result.custom).toEqual({ flag: true });
    } finally {
      I18nLoader.enabled = true;
    }
  });

  it("deep merges translations and ignores prototype-pollution keys", () => {
    expect(
      recursiveMerge({ a: { b: 1 } }, { a: { c: 2 }, d: "x" })
    ).toEqual({ a: { b: 1, c: 2 }, d: "x" });

    const polluted = JSON.parse('{"__proto__":{"hacked":true},"safe":"ok"}');
    const merged = recursiveMerge({}, polluted);
    expect(merged.safe).toBe("ok");
    expect(Object.prototype.hasOwnProperty.call(merged, "__proto__")).toBe(
      false
    );
    expect(({} as Record<string, unknown>).hacked).toBeUndefined();
  });

  it("wraps a single resource config into an array", () => {
    expect(
      provideI18nLoader({ prefix: "/i18n/", suffix: ".json" })
    ).toEqual({
      resources: [{ prefix: "/i18n/", suffix: ".json" }],
      versionedSuffix: false,
    });
  });
});

@model()
class SessionSpecRecord extends Model {
  @pk({ type: String })
  id!: string;

  @required()
  name!: string;

  constructor(args: ModelArg<SessionSpecRecord> = {}) {
    super(args);
  }
}

describe("SessionRamAdapter", () => {
  const dbName = "for-react-session-test";

  beforeEach(() => localStorage.clear());

  it("persists create, update and delete snapshots to localStorage", async () => {
    const adapter = new SessionRamAdapter({ user: "tester", dbName }, "session-persist");
    const context = new Context<RamFlags>();
    await adapter.create(SessionSpecRecord, "1", { id: "1", name: "A" }, context);
    expect(JSON.parse(localStorage.getItem(dbName) as string).SessionSpecRecord).toEqual([
      ["1", { id: "1", name: "A" }],
    ]);

    await adapter.update(SessionSpecRecord, "1", { id: "1", name: "B" }, context);
    expect(JSON.parse(localStorage.getItem(dbName) as string).SessionSpecRecord).toEqual([
      ["1", { id: "1", name: "B" }],
    ]);

    await adapter.delete(SessionSpecRecord, "1", context);
    expect(JSON.parse(localStorage.getItem(dbName) as string).SessionSpecRecord).toEqual([]);
  });

  it("restores previously persisted records on construction", async () => {
    localStorage.setItem(
      dbName,
      JSON.stringify({ SessionSpecRecord: [["1", { name: "Restored" }]] })
    );
    const adapter = new SessionRamAdapter({ user: "tester", dbName }, "session-restore");
    await expect(
      adapter.read(SessionSpecRecord, "1", new Context<RamFlags>())
    ).resolves.toEqual({
      name: "Restored",
    });
  });

  it("recovers from corrupt snapshots and clears the bad entry", async () => {
    localStorage.setItem(dbName, "not-json");
    const adapter = new SessionRamAdapter({ user: "tester", dbName }, "session-corrupt");
    await expect(
      adapter.read(SessionSpecRecord, "1", new Context<RamFlags>())
    ).rejects.toBeDefined();
    expect(localStorage.getItem(dbName)).toBeNull();
  });
});
