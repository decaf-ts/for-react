import { BrowserEnvKey } from "@decaf-ts/logging";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";

function localStorageDriver() {
  return {
    get: async (key: string) => localStorage.getItem(key),
    set: async (key: string, value: string) => {
      localStorage.setItem(key, value);
    },
    remove: async (key: string) => {
      localStorage.removeItem(key);
    },
    clear: async () => {
      localStorage.clear();
    },
  };
}

function mockViewport(matches: boolean): void {
  jest.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      }) as unknown as MediaQueryList
  );
}

async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
  for (let i = 0; i < 3; i++) await Promise.resolve();
}

describe("RgxMenuService", () => {
  const KEY = RgxMenuService.STORAGE_MENU_STATE_KEY;
  const win = window as unknown as Record<string, unknown>;
  let previousEnv: unknown;

  beforeEach(async () => {
    jest.restoreAllMocks();
    previousEnv = win[BrowserEnvKey];
    localStorage.clear();
    document.title = "";
    await RgxStorage.initialize({ driver: localStorageDriver() });
  });

  afterEach(() => {
    win[BrowserEnvKey] = previousEnv;
    localStorage.clear();
    jest.restoreAllMocks();
  });

  describe("menu registry", () => {
    it("toggles the sole registered menu when no id is given and no-ops on unknown ids", () => {
      const service = new RgxMenuService();
      const first = { toggles: 0, toggle: () => void first.toggles++ };
      const second = { toggles: 0, toggle: () => void second.toggles++ };
      expect(() => service.toggle()).not.toThrow();
      service.register("a", first);
      service.toggle();
      expect(first.toggles).toBe(1);
      service.register("b", second);
      service.toggle();
      expect(first.toggles).toBe(1);
      expect(second.toggles).toBe(0);
      service.toggle("b");
      expect(second.toggles).toBe(1);
      service.toggle("unknown");
      expect(first.toggles).toBe(1);
      expect(second.toggles).toBe(1);
      service.unregister("b");
      service.unregister("a");
    });
  });

  describe("route flags", () => {
    it("defaults to true when no route data defines showMenu", () => {
      const service = new RgxMenuService();
      expect(service.getSnapshot().visible).toBe(true);
      service.setRouteSnapshot({});
      expect(service.getSnapshot().visible).toBe(true);
      service.setRouteSnapshot({ data: {} });
      expect(service.getSnapshot().visible).toBe(true);
    });

    it("resolves the deepest defined showMenu on the active branch", () => {
      const service = new RgxMenuService();
      service.setRouteSnapshot({
        data: { showMenu: true },
        children: [{ data: { showMenu: false } }],
      });
      expect(service.getSnapshot().visible).toBe(false);
      service.setRouteSnapshot({
        data: { showMenu: false },
        children: [{ data: { showMenu: true } }],
      });
      expect(service.getSnapshot().visible).toBe(true);
      service.setRouteSnapshot({ data: { showMenu: false } });
      expect(service.getSnapshot().visible).toBe(false);
      service.setRouteSnapshot({});
      expect(service.getSnapshot().visible).toBe(true);
    });

    it("inherits a parent-only showMenu value on child routes", () => {
      const service = new RgxMenuService();
      service.setRouteSnapshot({
        data: { showMenu: false },
        children: [{}],
      });
      expect(service.getSnapshot().visible).toBe(false);
    });

    it("resolves showHeader with a true default, deepest route precedence and inheritance", () => {
      const service = new RgxMenuService();
      expect(service.getSnapshot().headerVisible).toBe(true);
      service.setRouteSnapshot({ data: { showHeader: false } });
      expect(service.getSnapshot().headerVisible).toBe(false);
      service.setRouteSnapshot({
        data: { showHeader: false },
        children: [{}],
      });
      expect(service.getSnapshot().headerVisible).toBe(false);
      service.setRouteSnapshot({
        data: { showHeader: false },
        children: [{ data: { showHeader: true } }],
      });
      expect(service.getSnapshot().headerVisible).toBe(true);
      service.setRouteSnapshot({});
      expect(service.getSnapshot().headerVisible).toBe(true);
    });

    it("defaults to empty operation and modelId on a route without either", () => {
      const service = new RgxMenuService();
      expect(service.getSnapshot().operation).toBe("");
      expect(service.getSnapshot().modelId).toBe("");
      service.setRouteSnapshot({});
      expect(service.getSnapshot().operation).toBe("");
      expect(service.getSnapshot().modelId).toBe("");
    });

    it("reads the :operation and :modelId route params and clears them on navigation back", () => {
      const service = new RgxMenuService();
      service.setRouteSnapshot({ params: { operation: "read", modelId: "7" } });
      expect(service.getSnapshot().operation).toBe("read");
      expect(service.getSnapshot().modelId).toBe("7");
      service.setRouteSnapshot({ params: { operation: "create" } });
      expect(service.getSnapshot().operation).toBe("create");
      expect(service.getSnapshot().modelId).toBe("");
      service.setRouteSnapshot({});
      expect(service.getSnapshot().operation).toBe("");
      expect(service.getSnapshot().modelId).toBe("");
    });

    it("reads a fixed route data operation and modelId and normalizes the operation casing", () => {
      const service = new RgxMenuService();
      service.setRouteSnapshot({ data: { operation: "create" } });
      expect(service.getSnapshot().operation).toBe("create");
      expect(service.getSnapshot().modelId).toBe("");
      service.setRouteSnapshot({ data: { operation: "READ", modelId: "42" } });
      expect(service.getSnapshot().operation).toBe("read");
      expect(service.getSnapshot().modelId).toBe("42");
    });

    it("inherits a parent data operation and clears an unknown operation value", () => {
      const service = new RgxMenuService();
      service.setRouteSnapshot({
        data: { operation: "update" },
        children: [{}],
      });
      expect(service.getSnapshot().operation).toBe("update");
      service.setRouteSnapshot({ data: { operation: "bogus" } });
      expect(service.getSnapshot().operation).toBe("");
    });
  });

  describe("sidebar state persistence", () => {
    it("restores the stored collapsed fixed state after reload", async () => {
      mockViewport(true);
      localStorage.setItem(
        KEY,
        JSON.stringify({ collapsed: false, fixed: true })
      );
      const setSpy = jest.spyOn(RgxStorage, "set");
      const service = new RgxMenuService();
      service.register("menu", { toggle: jest.fn() });
      await flush();
      expect(service.getSnapshot().fixed).toBe(true);
      expect(service.getSnapshot().collapsed).toBe(false);
      expect(setSpy).not.toHaveBeenCalled();
    });

    it("keeps the default state for missing invalid or incoherent stored values", async () => {
      mockViewport(true);
      const cases = [
        null,
        "not-json",
        JSON.stringify({ collapsed: "yes", fixed: true }),
        JSON.stringify({ collapsed: true, fixed: true }),
      ];
      for (const raw of cases) {
        if (raw === null) {
          localStorage.removeItem(KEY);
        } else {
          localStorage.setItem(KEY, raw);
        }
        const service = new RgxMenuService();
        service.register("menu", { toggle: jest.fn() });
        await flush();
        expect(service.getSnapshot().collapsed).toBe(false);
        expect(service.getSnapshot().fixed).toBe(false);
      }
    });

    it("does not persist transient menu-state writes over the saved choice", async () => {
      mockViewport(true);
      localStorage.setItem(
        KEY,
        JSON.stringify({ collapsed: true, fixed: false })
      );
      const setSpy = jest.spyOn(RgxStorage, "set");
      const service = new RgxMenuService();
      service.register("menu", { toggle: jest.fn() });
      await flush();
      expect(service.getSnapshot().collapsed).toBe(true);
      service.setMenuState({ collapsed: false, fixed: false });
      service.setMenuState({ collapsed: true, fixed: false });
      expect(setSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem(KEY)).toBe(
        JSON.stringify({ collapsed: true, fixed: false })
      );
    });

    it("skips the restore below the breakpoint reset", async () => {
      mockViewport(false);
      localStorage.setItem(
        KEY,
        JSON.stringify({ collapsed: true, fixed: false })
      );
      const setSpy = jest.spyOn(RgxStorage, "set");
      const service = new RgxMenuService();
      service.register("menu", { toggle: jest.fn() });
      await flush();
      expect(service.getSnapshot().collapsed).toBe(false);
      expect(service.getSnapshot().fixed).toBe(false);
      expect(service.applyChosenMenuState()).toBeNull();
      service.setMenuState({ collapsed: true, fixed: true });
      service.setMenuState({ collapsed: false, fixed: false });
      expect(setSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem(KEY)).toBe(
        JSON.stringify({ collapsed: true, fixed: false })
      );
    });

    it("lets a click before the async read ends win over the stored value", async () => {
      mockViewport(true);
      let resolveRead: (value: string | null) => void = () => undefined;
      const pendingRead = new Promise<string | null>((resolve) => {
        resolveRead = resolve;
      });
      jest.spyOn(RgxStorage, "get").mockReturnValue(pendingRead);
      const setSpy = jest.spyOn(RgxStorage, "set");
      const service = new RgxMenuService();
      service.register("menu", { toggle: jest.fn() });
      service.setMenuState({ collapsed: false, fixed: true });
      service.persistMenuState(false, true);
      resolveRead(JSON.stringify({ collapsed: true, fixed: false }));
      await flush();
      expect(service.getSnapshot().fixed).toBe(true);
      expect(service.getSnapshot().collapsed).toBe(false);
      expect(setSpy).toHaveBeenCalledWith(KEY, { collapsed: false, fixed: true });
    });

    it("persists a header-toggle click when toggle changes the shared state", async () => {
      mockViewport(true);
      const service = new RgxMenuService();
      await flush();
      service.register("menu", {
        toggle: () => service.setMenuState({ collapsed: false, fixed: true }),
      });
      const setSpy = jest.spyOn(RgxStorage, "set");
      service.toggle("menu");
      await flush();
      expect(setSpy).toHaveBeenCalledWith(KEY, { collapsed: false, fixed: true });
    });

    it("keeps the default state with a failing storage read and write", async () => {
      mockViewport(true);
      jest.spyOn(RgxStorage, "get").mockRejectedValue(new Error("read failed"));
      const setSpy = jest
        .spyOn(RgxStorage, "set")
        .mockRejectedValue(new Error("write failed"));
      const service = new RgxMenuService();
      service.register("menu", { toggle: jest.fn() });
      await flush();
      expect(service.getSnapshot().collapsed).toBe(false);
      expect(service.getSnapshot().fixed).toBe(false);
      expect(() => service.persistMenuState(false, true)).not.toThrow();
      await flush();
      expect(setSpy).toHaveBeenCalledWith(KEY, { collapsed: false, fixed: true });
      expect(service.getSnapshot().fixed).toBe(false);
    });
  });

  describe("setPageTitle", () => {
    it("formats the tab title as app name and page from the environment app key", () => {
      win[BrowserEnvKey] = { app: "My App" };
      new RgxMenuService().setPageTitle("Kanban");
      expect(document.title).toBe("My App - Kanban");
    });

    it("uses the page title alone when the environment has no app name", () => {
      win[BrowserEnvKey] = {};
      new RgxMenuService().setPageTitle("Kanban");
      expect(document.title).toBe("Kanban");
    });

    it("falls back to the app name when the page title is empty", () => {
      win[BrowserEnvKey] = { app: "My App" };
      new RgxMenuService().setPageTitle("  ");
      expect(document.title).toBe("My App");
    });

    it("leaves the tab title empty when app and page are empty", () => {
      win[BrowserEnvKey] = {};
      new RgxMenuService().setPageTitle("  ");
      expect(document.title).toBe("");
    });
  });
});
