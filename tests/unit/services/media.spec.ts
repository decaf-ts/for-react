import { ReactEngineKeys, WindowColorSchemes } from "../../../src/lib/engine/constants";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";

const originalFetch = (globalThis as unknown as { fetch?: typeof fetch }).fetch;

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

async function waitFor(
  assertion: () => void | Promise<void>,
  timeout = 1500
): Promise<void> {
  const start = Date.now();
  let lastError: unknown;
  while (Date.now() - start < timeout) {
    try {
      await assertion();
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  throw lastError;
}

const viewportDescriptors = new Map<string, PropertyDescriptor | undefined>();

function setViewport(width: number, height: number): void {
  for (const [key, value] of [
    ["innerWidth", width],
    ["innerHeight", height],
  ] as const) {
    if (!viewportDescriptors.has(key)) {
      viewportDescriptors.set(key, Object.getOwnPropertyDescriptor(window, key));
    }
    Object.defineProperty(window, key, {
      configurable: true,
      writable: true,
      value,
    });
  }
}

function restoreViewport(): void {
  for (const [key, descriptor] of viewportDescriptors) {
    if (descriptor) {
      Object.defineProperty(window, key, descriptor);
    }
  }
  viewportDescriptors.clear();
}

function stubFetch(text: string | (() => string)): jest.Mock {
  const mock = jest.fn(async () => ({
    text: async () => (typeof text === "function" ? text() : text),
  }));
  (globalThis as unknown as { fetch: typeof fetch }).fetch =
    mock as unknown as typeof fetch;
  return mock;
}

describe("RgxMediaService", () => {
  const darkClass = ReactEngineKeys.DARK_PALETTE_CLASS;
  let matchMediaListener: ((e: MediaQueryListEvent) => void) | null = null;
  let matchesDark = true;

  beforeEach(async () => {
    jest.restoreAllMocks();
    matchesDark = true;
    matchMediaListener = null;
    localStorage.clear();
    await RgxStorage.initialize({ driver: localStorageDriver() });
    document.documentElement.classList.remove("has-dark-mode", darkClass);
    document.documentElement.removeAttribute("data-dcf-palette-transition");
    (
      RgxMediaService as unknown as { darkModeAllowed: boolean }
    )["darkModeAllowed"] = false;

    jest.spyOn(window, "matchMedia").mockImplementation((query: string) => {
      return {
        matches: matchesDark,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(
          (event: string, callback: (e: MediaQueryListEvent) => void) => {
            if (event === "change") matchMediaListener = callback;
          }
        ),
        removeEventListener: jest.fn((event: string) => {
          if (event === "change") matchMediaListener = null;
        }),
        dispatchEvent: jest.fn(),
      } as unknown as MediaQueryList;
    });
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("has-dark-mode", darkClass);
    document.documentElement.removeAttribute("data-dcf-palette-transition");
    delete (document as unknown as Record<string, unknown>)[
      "startViewTransition"
    ];
    (globalThis as unknown as { fetch?: typeof fetch }).fetch = originalFetch;
    restoreViewport();
    jest.restoreAllMocks();
  });

  describe("without allowDarkMode (opt-in contract)", () => {
    it("resolves to light and never follows prefers-color-scheme", async () => {
      matchesDark = true;
      const service = new RgxMediaService();
      try {
        expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
        expect(service.isDark()).toBe(false);
        expect(service.getSnapshot().isDark).toBe(false);
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          false
        );
        expect(matchMediaListener).toBeNull();
        if (matchMediaListener) {
          (matchMediaListener as (e: MediaQueryListEvent) => void)({
            matches: false,
          } as MediaQueryListEvent);
        }
        await waitFor(() =>
          expect(service.getColorScheme()).toBe(WindowColorSchemes.light)
        );
      } finally {
        service.dispose();
      }
    });

    it("stored preference still applies", async () => {
      await RgxStorage.set(
        RgxMediaService.STORAGE_THEME_KEY,
        WindowColorSchemes.dark
      );
      const service = new RgxMediaService();
      try {
        await service.initTheme();
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        expect(service.isDark()).toBe(true);
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );
      } finally {
        service.dispose();
      }
    });

    it("resolves the stored color scheme when it is valid", async () => {
      const service = new RgxMediaService();
      try {
        await RgxStorage.set(
          RgxMediaService.STORAGE_THEME_KEY,
          WindowColorSchemes.light
        );
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.light
        );
        await RgxStorage.set(RgxMediaService.STORAGE_THEME_KEY, "bogus");
        expect(await service.getStoredColorScheme()).toBeNull();
      } finally {
        service.dispose();
      }
    });

    it("init theme explicit default still applies without the opt-in", async () => {
      const service = new RgxMediaService();
      try {
        await service.initTheme(WindowColorSchemes.dark);
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );
      } finally {
        service.dispose();
      }
    });

    it("toggle dark mode works from the light base and persists", async () => {
      const service = new RgxMediaService();
      try {
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.dark);
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.dark
        );
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.light);
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.light
        );
      } finally {
        service.dispose();
      }
    });
  });

  describe("with allowDarkMode (opt-in)", () => {
    beforeEach(() => {
      RgxMediaService.allowDarkMode();
    });

    it("follows the system preference when nothing is stored", async () => {
      matchesDark = true;
      const service = new RgxMediaService();
      try {
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        await service.initTheme();
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );

        matchesDark = false;
        const lightService = new RgxMediaService();
        try {
          expect(lightService.getColorScheme()).toBe(WindowColorSchemes.light);
        } finally {
          lightService.dispose();
        }
      } finally {
        service.dispose();
      }
    });

    it("toggles dark mode and persists preference to storage", async () => {
      matchesDark = false;
      const service = new RgxMediaService();
      try {
        expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.dark);
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.dark
        );
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.light);
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.light
        );
      } finally {
        service.dispose();
      }
    });

    it("reacts to system preference change only if no storage preference is set", async () => {
      const service = new RgxMediaService();
      try {
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        matchMediaListener?.({ matches: false } as MediaQueryListEvent);
        await waitFor(() =>
          expect(service.getColorScheme()).toBe(WindowColorSchemes.light)
        );

        await service.setColorScheme(WindowColorSchemes.dark);
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        matchMediaListener?.({ matches: false } as MediaQueryListEvent);
        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
      } finally {
        service.dispose();
      }
    });

    it("clears stored preference when setting color scheme to system", async () => {
      const service = new RgxMediaService();
      try {
        await service.setColorScheme(WindowColorSchemes.dark);
        expect(await service.getStoredColorScheme()).toBe(
          WindowColorSchemes.dark
        );
        matchesDark = false;
        await service.setColorScheme("system");
        expect(await service.getStoredColorScheme()).toBeNull();
        expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
      } finally {
        service.dispose();
      }
    });

    it("init theme applies the default scheme when provided", async () => {
      matchesDark = false;
      const service = new RgxMediaService();
      try {
        await service.initTheme(WindowColorSchemes.dark);
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark);
        expect(
          document.documentElement.classList.contains("has-dark-mode")
        ).toBe(true);
        expect(document.documentElement.classList.contains(darkClass)).toBe(
          true
        );
      } finally {
        service.dispose();
      }
    });
  });

  it("keeps a cached snapshot until a color scheme or resize value changes", async () => {
    const service = new RgxMediaService();
    try {
      const methods = [
        "subscribe",
        "getSnapshot",
        "getColorScheme",
        "isDark",
        "toggleDarkMode",
        "setColorScheme",
        "clearStoredColorScheme",
        "getStoredColorScheme",
        "getSystemColorScheme",
        "initTheme",
        "applyDarkModeClass",
        "loadSvg",
        "dispose",
      ] as const;
      methods.forEach((name) =>
        expect(typeof (service as unknown as Record<string, unknown>)[name]).toBe(
          "function"
        )
      );
      const first = service.getSnapshot();
      expect(service.getSnapshot()).toBe(first);
      await service.setColorScheme(WindowColorSchemes.dark);
      const second = service.getSnapshot();
      expect(second).not.toBe(first);
      expect(second.isDark).toBe(true);
      setViewport(800, 600);
      window.dispatchEvent(new Event("resize"));
      const third = service.getSnapshot();
      expect(third).not.toBe(second);
      expect(third.size).toEqual({ width: 800, height: 600 });
      window.dispatchEvent(new Event("resize"));
      expect(service.getSnapshot()).toBe(third);
    } finally {
      service.dispose();
    }
  });

  it("toggles the dark palette class directly", () => {
    const service = new RgxMediaService();
    try {
      service.applyDarkModeClass(true);
      expect(document.documentElement.classList.contains(darkClass)).toBe(true);
      service.applyDarkModeClass(false);
      expect(document.documentElement.classList.contains(darkClass)).toBe(false);
    } finally {
      service.dispose();
    }
  });

  it("does not overwrite an explicit theme while stored preference is still loading", async () => {
    let resolveStored: (value: string) => void = () => undefined;
    const pendingRead = new Promise<string>((resolve) => {
      resolveStored = resolve;
    });
    await RgxStorage.initialize({
      driver: {
        get: () => pendingRead,
        set: async () => undefined,
        remove: async () => undefined,
        clear: async () => undefined,
      },
    });
    const service = new RgxMediaService();
    try {
      await service.setColorScheme(WindowColorSchemes.light);
      resolveStored(WindowColorSchemes.dark);
      await pendingRead;
      await Promise.resolve();
      expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
      expect(document.documentElement.classList.contains(darkClass)).toBe(false);
    } finally {
      service.dispose();
    }
  });

  it("persists rapid theme changes in order while applying each choice immediately", async () => {
    let releaseFirstWrite: () => void = () => undefined;
    const firstWrite = new Promise<void>((resolve) => {
      releaseFirstWrite = resolve;
    });
    let stored: string | null = null;
    const operations: string[] = [];
    await RgxStorage.initialize({
      driver: {
        get: async () => stored,
        set: async (_key: string, value: string) => {
          operations.push(value);
          if (operations.length === 1) await firstWrite;
          stored = value;
        },
        remove: async () => {
          operations.push("remove");
          stored = null;
        },
        clear: async () => undefined,
      },
    });
    const service = new RgxMediaService();
    try {
      const dark = service.setColorScheme(WindowColorSchemes.dark);
      const clearing = service.clearStoredColorScheme();
      const light = service.setColorScheme(WindowColorSchemes.light);
      expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
      const preference = service.getStoredColorScheme();
      await waitFor(() =>
        expect(operations).toEqual([WindowColorSchemes.dark])
      );
      releaseFirstWrite();
      await Promise.all([dark, clearing, light]);
      expect(await preference).toBe(WindowColorSchemes.light);
      expect(operations).toEqual([
        WindowColorSchemes.dark,
        "remove",
        WindowColorSchemes.light,
      ]);
    } finally {
      service.dispose();
    }
  });

  it("keeps the latest system event when preference reads resolve out of order", async () => {
    RgxMediaService.allowDarkMode();
    const service = new RgxMediaService();
    try {
      await service.initTheme();
      let resolveFirst: (value: null) => void = () => undefined;
      let resolveSecond: (value: null) => void = () => undefined;
      const firstRead = new Promise<null>((resolve) => {
        resolveFirst = resolve;
      });
      const secondRead = new Promise<null>((resolve) => {
        resolveSecond = resolve;
      });
      const read = jest
        .spyOn(RgxStorage, "get")
        .mockReturnValueOnce(firstRead)
        .mockReturnValueOnce(secondRead);
      if (matchMediaListener) {
        matchMediaListener({ matches: false } as MediaQueryListEvent);
        matchMediaListener({ matches: true } as MediaQueryListEvent);
      }
      await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
      resolveSecond(null);
      await secondRead;
      resolveFirst(null);
      await firstRead;
      await waitFor(() =>
        expect(service.getColorScheme()).toBe(WindowColorSchemes.dark)
      );
    } finally {
      service.dispose();
    }
  });

  describe("loadSvg", () => {
    it("keeps only internal href and xlink references", async () => {
      const service = new RgxMediaService();
      try {
        const target = document.createElement("div");
        const values = [
          "https://evil.example/x",
          "//host/x",
          "/local.svg",
          "#grad1",
          "  #grad1",
        ];
        for (const attribute of ["href", "xlink:href"]) {
          for (const value of values) {
            await service.loadSvg(
              `<svg xmlns:xlink="http://www.w3.org/1999/xlink"><use ${attribute}="${value}"/></svg>`,
              target
            );
            expect(target.querySelector("use")?.getAttribute(attribute)).toBe(
              value.trim().startsWith("#") ? value : null
            );
          }
        }
        await service.loadSvg(
          '<svg xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="#sym"/><a href="#top"/></svg>',
          target
        );
        expect(target.querySelector("use")?.getAttribute("xlink:href")).toBe(
          "#sym"
        );
        expect(target.querySelector("a")?.getAttribute("href")).toBe("#top");
      } finally {
        service.dispose();
      }
    });

    it("rejects network-path and backslash paths without fetching while allowing supported paths", async () => {
      const service = new RgxMediaService();
      try {
        const get = stubFetch("<svg/>");
        for (const path of ["\\\\host/a.svg", "//host/a.svg"]) {
          expect(await service.loadSvg(path)).toBe("");
          expect(get).not.toHaveBeenCalled();
        }
        const target = document.createElement("div");
        for (const path of [
          "/assets/a.svg",
          "assets/a.svg",
          "https://example.com/a.svg",
        ]) {
          await service.loadSvg(path, target);
          expect(get).toHaveBeenCalledWith(path);
        }
      } finally {
        service.dispose();
      }
    });

    it("sanitizes and returns direct svg markup without http request", async () => {
      const service = new RgxMediaService();
      try {
        const get = stubFetch("<svg/>");
        const target = document.createElement("div");
        const svgString =
          '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';
        const result = await service.loadSvg(svgString, target);
        expect(result).toContain("<path");
        expect(target.querySelector("svg")).not.toBeNull();
        expect(target.innerHTML).toContain("<path");
        expect(get).not.toHaveBeenCalled();
      } finally {
        service.dispose();
      }
    });

    it("svg hostile members removed raw-markup and fetched branches table-driven", async () => {
      const service = new RgxMediaService();
      try {
        const cases = [
          {
            name: "<script>",
            input: '<svg><circle r="1"/><script>alert(1)</script></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.querySelector("script")).toBeNull();
            },
          },
          {
            name: "<style> element and style attribute",
            input:
              '<svg><style>circle{background:url(//attacker)}</style><circle style="fill:url(//x)" r="1"/><rect width="1" height="1"/></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.querySelector("style")).toBeNull();
              expect(
                target.querySelector("circle")?.getAttribute("style")
              ).toBeNull();
            },
          },
          {
            name: "<foreignObject>",
            input:
              "<svg><circle r=\"1\"/><foreignObject><div>hostile</div></foreignObject></svg>",
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.querySelector("foreignObject")).toBeNull();
              expect(target.querySelector("foreignobject")).toBeNull();
            },
          },
          {
            name: "on* attributes",
            input: '<svg onload="alert(1)"><circle onload="x()" r="1"/></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.innerHTML).not.toContain("onload");
            },
          },
          {
            name: "javascript: / data: hrefs",
            input:
              '<svg><a href="javascript:alert(1)"><circle r="1"/></a><use xlink:href="data:image/svg+xml,..." xmlns:xlink="http://www.w3.org/1999/xlink"/></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.innerHTML).not.toContain("javascript:");
              expect(target.innerHTML).not.toContain("data:");
            },
          },
          {
            name: "obfuscated schemes",
            input:
              '<svg><a href="java&#10;script:alert(1)"><circle r="1"/></a><a href="  JaVaScRiPt:alert(2)"><rect width="1" height="1"/></a></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(target.innerHTML).not.toContain("alert(1)");
              expect(target.innerHTML).not.toContain("alert(2)");
            },
          },
          {
            name: "iframe/embed/object/meta breakout elements",
            input:
              '<svg><iframe srcdoc="x"></iframe><embed src="x"/><object data="x"></object><meta charset="utf-8"/><rect width="1" height="1"/></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("rect")).toBeTruthy();
              expect(target.querySelector("iframe")).toBeNull();
              expect(target.querySelector("embed")).toBeNull();
              expect(target.querySelector("object")).toBeNull();
              expect(target.querySelector("meta")).toBeNull();
            },
          },
          {
            name: "formaction attribute",
            input:
              '<svg><circle r="1" formaction="javascript:alert(1)"/></svg>',
            verify: (target: HTMLElement) => {
              expect(target.querySelector("circle")).toBeTruthy();
              expect(
                target.querySelector("circle")?.hasAttribute("formaction")
              ).toBe(false);
            },
          },
        ];

        for (const c of cases) {
          const rawTarget = document.createElement("div");
          await service.loadSvg(c.input, rawTarget);
          c.verify(rawTarget);

          stubFetch(c.input);
          const fetchedTarget = document.createElement("div");
          await service.loadSvg("/hostile.svg", fetchedTarget);
          c.verify(fetchedTarget);
        }
      } finally {
        service.dispose();
      }
    });

    it("svg scheme obfuscation vectors removed from href and xlink:href", async () => {
      const service = new RgxMediaService();
      try {
        const obfuscationCases = [
          '<svg><a href="java&#10;script:alert(1)"><circle r="1"/></a></svg>',
          '<svg><a href="  JaVaScRiPt:alert(1)"><circle r="1"/></a></svg>',
          '<svg xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="java&#10;script:alert(1)"><circle r="1"/></use></svg>',
          '<svg xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="vbscript:alert(1)"><circle r="1"/></use></svg>',
          '<svg><a href="da&#x09;ta:image/svg+xml,..."><circle r="1"/></a></svg>',
        ];
        for (const input of obfuscationCases) {
          const target = document.createElement("div");
          await service.loadSvg(input, target);
          expect(target.querySelector("circle")).toBeTruthy();
          const elements = Array.from(target.querySelectorAll("*"));
          for (const el of elements) {
            expect(el.getAttribute("href") ?? "").not.toMatch(
              /javascript:|vbscript:|data:/i
            );
            expect(el.getAttribute("xlink:href") ?? "").not.toMatch(
              /javascript:|vbscript:|data:/i
            );
          }
        }
      } finally {
        service.dispose();
      }
    });

    it("svg sprite shape preserved element-for-element", async () => {
      const service = new RgxMediaService();
      try {
        const spriteSvg =
          '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="grad"><stop offset="0" stop-color="#fff"/></linearGradient></defs><symbol id="a" viewBox="0 0 20 20"><path d="M0 0" fill="none" stroke="black"/></symbol><use href="#a"/></svg>';
        const target = document.createElement("div");
        await service.loadSvg(spriteSvg, target);

        const symbolEl = target.querySelector("symbol");
        const pathEl = target.querySelector("path");
        const useEl = target.querySelector("use");
        expect(symbolEl).toBeTruthy();
        expect(symbolEl?.getAttribute("id")).toBe("a");
        expect(pathEl).toBeTruthy();
        expect(pathEl?.getAttribute("d")).toBe("M0 0");
        expect(useEl).toBeTruthy();

        const inputDoc = new DOMParser().parseFromString(
          spriteSvg,
          "image/svg+xml"
        );
        const inputElements = [
          inputDoc.documentElement,
          ...Array.from(inputDoc.documentElement.querySelectorAll("*")),
        ];
        const outputSvg = target.querySelector("svg")!;
        expect(outputSvg).toBeTruthy();
        const outputElements = [
          outputSvg,
          ...Array.from(outputSvg.querySelectorAll("*")),
        ];

        expect(outputElements.length).toBe(inputElements.length);
        for (let i = 0; i < inputElements.length; i++) {
          const inEl = inputElements[i];
          const outEl = outputElements[i];
          expect(outEl.tagName.toLowerCase()).toBe(inEl.tagName.toLowerCase());
          const inAttrs = Array.from(inEl.attributes)
            .map((a) => a.name)
            .sort();
          const outAttrs = Array.from(outEl.attributes)
            .map((a) => a.name)
            .sort();
          expect(outAttrs).toEqual(inAttrs);
          for (const attrName of inAttrs) {
            expect(outEl.getAttribute(attrName)).toBe(
              inEl.getAttribute(attrName)
            );
          }
        }
      } finally {
        service.dispose();
      }
    });

    it("svg unparseable leaves target empty and does not throw", async () => {
      const service = new RgxMediaService();
      try {
        const target = document.createElement("div");
        target.innerHTML = "<span>initial</span>";
        let result = "";
        await expect(
          (async () => {
            result = await service.loadSvg("not <svg", target);
          })()
        ).resolves.toBeUndefined();
        expect(result).toBe("");
        expect(target.innerHTML).toBe("");
      } finally {
        service.dispose();
      }
    });
  });

  describe("light/dark crossfade (view transition)", () => {
    const root = document.documentElement;
    let updates: Array<() => void>;
    let skipped: number;

    const stubTransitions = (): void => {
      updates = [];
      skipped = 0;
      Object.defineProperty(document, "startViewTransition", {
        configurable: true,
        value: (update: () => void) => {
          let done!: () => void;
          const updateCallbackDone = new Promise<void>(
            (resolve) => (done = resolve)
          );
          updates.push(() => {
            update();
            done();
          });
          return {
            ready: Promise.reject(new Error("skipped")),
            updateCallbackDone,
            finished: updateCallbackDone,
            skipTransition: () => skipped++,
          };
        },
      });
    };
    const reducedMotion = (reduce: boolean): void => {
      matchesDark = reduce;
    };

    afterEach(() => {
      delete (document as unknown as Record<string, unknown>)[
        "startViewTransition"
      ];
      root.removeAttribute("data-dcf-palette-transition");
    });

    it("changes class and snapshot together inside the transition", async () => {
      stubTransitions();
      reducedMotion(false);
      const service = new RgxMediaService();
      try {
        const set = service.setColorScheme(WindowColorSchemes.dark);
        expect(root.classList.contains(darkClass)).toBe(false);
        expect(service.getSnapshot().isDark).toBe(false);
        expect(root.hasAttribute("data-dcf-palette-transition")).toBe(true);
        updates[0]();
        expect(root.classList.contains(darkClass)).toBe(true);
        expect(service.getSnapshot().isDark).toBe(true);
        await set;
        await waitFor(() =>
          expect(root.hasAttribute("data-dcf-palette-transition")).toBe(false)
        );
      } finally {
        service.dispose();
      }
    });

    it("changes at once without the api and with reduced motion", () => {
      const service = new RgxMediaService();
      try {
        reducedMotion(false);
        void service.setColorScheme(WindowColorSchemes.dark);
        expect(root.classList.contains(darkClass)).toBe(true);
        stubTransitions();
        reducedMotion(true);
        void service.setColorScheme(WindowColorSchemes.light);
        expect(root.classList.contains(darkClass)).toBe(false);
        expect(updates).toHaveLength(0);
      } finally {
        service.dispose();
      }
    });

    it("does not fade on first load or when the system preference changes", async () => {
      stubTransitions();
      RgxMediaService.allowDarkMode();
      matchesDark = false;
      const service = new RgxMediaService();
      try {
        await service.initTheme(WindowColorSchemes.dark);
        expect(root.classList.contains(darkClass)).toBe(true);
        matchMediaListener?.({ matches: false } as MediaQueryListEvent);
        await waitFor(() =>
          expect(root.classList.contains(darkClass)).toBe(false)
        );
        expect(updates).toHaveLength(0);
      } finally {
        service.dispose();
      }
    });

    it("survives quick toggles the running transition is skipped and the last choice wins", () => {
      stubTransitions();
      reducedMotion(false);
      const service = new RgxMediaService();
      try {
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.dark);
        expect(service.toggleDarkMode()).toBe(WindowColorSchemes.light);
        expect(skipped).toBe(1);
        updates.forEach((update) => update());
        expect(service.getColorScheme()).toBe(WindowColorSchemes.light);
        expect(root.classList.contains(darkClass)).toBe(false);
        expect(root.hasAttribute("data-dcf-palette-transition")).toBe(false);
      } finally {
        service.dispose();
      }
    });
  });

  it("updates the size snapshot on resize and removes listeners on dispose", () => {
    const service = new RgxMediaService();
    try {
      const listener = jest.fn();
      service.subscribe(listener);
      setViewport(800, 600);
      window.dispatchEvent(new Event("resize"));
      expect(service.getSnapshot().size).toEqual({ width: 800, height: 600 });
      expect(listener).toHaveBeenCalled();

      listener.mockClear();
      const removeSpy = jest.spyOn(window, "removeEventListener");
      service.dispose();
      expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));
      setViewport(1024, 768);
      window.dispatchEvent(new Event("resize"));
      expect(service.getSnapshot().size).toEqual({ width: 800, height: 600 });
      expect(listener).not.toHaveBeenCalled();
    } finally {
      service.dispose();
    }
  });
});
