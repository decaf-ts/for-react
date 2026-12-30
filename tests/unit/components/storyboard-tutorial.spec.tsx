/**
 * @module tests/unit/components/storyboard-tutorial.spec
 * @description Component spec for the DecafStoryboardTutorial host.
 * @summary Covers the props/theme contract, StrictMode and SSR safety, portal placement,
 * interaction blocking and clip-path holes, blur exclusion, keyboard blocking, bubble
 * accessibility/focus trap, catalog labels and hints, dark mode, completion/requireAction,
 * strategy precedence, lifecycle outputs and node events, persistence and runtime trigger.
 */
import React, { StrictMode } from "react";
import { act, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { BadRequestError } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import {
  BubbleMessageStrategy,
  createStoryboardTutorialService,
  DecafStoryboardTutorial,
  FadeFocusStrategy,
  HighlightFocusStrategy,
  SpotlightFocusStrategy,
  storyboardTutorialService,
  storyboardTutorialTheme,
  TUTORIAL_ACTIVE_CLASS,
  TUTORIAL_BLUR_PANEL_ATTRIBUTE,
  TUTORIAL_SPOTLIGHT_CLASS,
  TUTORIAL_SPOTLIGHT_HINT_CLASS,
  TUTORIAL_STORAGE_KEY,
  TUTORIAL_WHITELIST_ATTRIBUTE,
  type DecafStoryboardTutorialHandle,
  type DecafStoryboardTutorialProps,
  type StoryboardTutorialScenario,
  type StoryboardTutorialState,
  type TutorialFocusStrategy,
  type TutorialMessageContext,
  type TutorialMessageStrategy,
  type TutorialStatus,
} from "../../../src/storyboard";

type Ctx = Record<string, unknown>;

const hook = (alias: string): string => alias.split(/\s+/)[0];

const RECT = {
  left: 10,
  top: 20,
  right: 110,
  bottom: 70,
  width: 100,
  height: 50,
  x: 10,
  y: 20,
  toJSON: () => ({}),
} as DOMRect;

const originalCache = I18nLoader.cache;

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

function makeTarget(id: string, box: DOMRect = RECT): HTMLElement {
  const target = document.createElement("button");
  target.id = id;
  target.className = "spec-target";
  jest.spyOn(target, "getBoundingClientRect").mockReturnValue(box);
  document.body.appendChild(target);
  return target;
}

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

class SpyFocusStrategy implements TutorialFocusStrategy<Ctx> {
  readonly name: string;
  readonly apply = jest.fn();
  readonly clear = jest.fn();

  constructor(name: string) {
    this.name = name;
  }
}

class SpyMessageStrategy implements TutorialMessageStrategy<Ctx> {
  readonly name: string;
  readonly renderSpy = jest.fn();
  readonly clear = jest.fn();

  constructor(name: string) {
    this.name = name;
  }

  render(context: TutorialMessageContext<Ctx>): void {
    this.renderSpy(context);
  }
}

interface RenderOptions {
  service?: ReturnType<typeof createStoryboardTutorialService<Ctx>>;
  autoStart?: boolean;
  persist?: boolean;
  focusStrategy?: TutorialFocusStrategy<Ctx>;
  messageStrategy?: TutorialMessageStrategy<Ctx>;
  focusOverride?: DecafStoryboardTutorialProps<Ctx>;
  onStarted?: (state: StoryboardTutorialState<Ctx>) => void;
  onStepped?: (state: StoryboardTutorialState<Ctx>) => void;
  onFinished?: (status: TutorialStatus) => void;
  translate?: RgxTranslateService;
  media?: RgxMediaService;
  node?: IRgxNode;
}

function renderTutorial(
  scenario: StoryboardTutorialScenario<Ctx> | undefined,
  options: RenderOptions = {}
) {
  const service =
    options.service ?? createStoryboardTutorialService<Ctx>();
  const translate =
    options.translate ?? new RgxTranslateService("en", "en");
  const ref = React.createRef<DecafStoryboardTutorialHandle>();
  const base: DecafStoryboardTutorialProps<Ctx> = {
    scenario,
    autoStart: options.autoStart ?? true,
    persist: options.persist ?? false,
    uid: "spec-host",
    focusStrategy: options.focusStrategy,
    messageStrategy: options.messageStrategy,
    onStarted: options.onStarted,
    onStepped: options.onStepped,
    onFinished: options.onFinished,
    node: options.node,
    service,
    ref,
    ...options.focusOverride,
  };
  const wrap = (props: DecafStoryboardTutorialProps<Ctx>) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafStoryboardTutorial<Ctx> {...props} />
    </RgxServicesProvider>
  );
  const view = render(wrap(base));
  return {
    ...view,
    service,
    translate,
    ref,
    rerenderProps: (next: Partial<DecafStoryboardTutorialProps<Ctx>>) =>
      view.rerender(wrap({ ...base, ...next })),
  };
}

function host(): HTMLElement {
  const element = document.querySelector<HTMLElement>("#spec-host");
  if (!element) throw new Error("storyboard host not rendered");
  return element;
}

function overlay(): HTMLElement {
  const element = host().querySelector<HTMLElement>(
    ".dcf-storyboard-tutorial__overlay"
  );
  if (!element) throw new Error("overlay not rendered");
  return element;
}

function bubble(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    ".dcf-storyboard-tutorial__bubble"
  );
  if (!element) throw new Error("bubble not rendered");
  return element;
}

function button(selector: string): HTMLButtonElement {
  const element = bubble().querySelector<HTMLButtonElement>(selector);
  if (!element) throw new Error(`button "${selector}" not rendered`);
  return element;
}

function progressText(): string {
  return (
    bubble().querySelector(".dcf-storyboard-tutorial__bubble-progress")
      ?.textContent ?? ""
  );
}

function dispatchKeydown(target: EventTarget, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "a",
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function panelRect(panel: HTMLElement): {
  left: number;
  top: number;
  right: number;
  bottom: number;
} {
  const left = parseFloat(panel.style.left);
  const top = parseFloat(panel.style.top);
  return {
    left,
    top,
    right: left + parseFloat(panel.style.width),
    bottom: top + parseFloat(panel.style.height),
  };
}

function intersects(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number }
): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

beforeEach(() => {
  sessionStorage.clear();
  I18nLoader.enabled = true;
  I18nLoader.cache = { en, pt };
});

afterEach(() => {
  jest.restoreAllMocks();
  storyboardTutorialService.abort();
  document
    .querySelectorAll(".spec-target, body > [id='spec-host']")
    .forEach((element) => element.remove());
  document
    .querySelectorAll("[data-dcf-tutorial-whitelisted]")
    .forEach((element) => element.removeAttribute(TUTORIAL_WHITELIST_ATTRIBUTE));
  sessionStorage.clear();
  I18nLoader.cache = originalCache;
});

describe("DecafStoryboardTutorial lifecycle and props", () => {
  it("exposes the reference props and merges the caller className and theme root", async () => {
    const { service } = renderTutorial(
      { id: "props", steps: [{ id: "s1", title: "One" }] },
      {
        autoStart: false,
        focusOverride: {
          className: "caller-class extra",
          locale: "en",
          refreshing: true,
        },
      }
    );
    const root = host();
    expect(root.classList.contains(hook(storyboardTutorialTheme.root))).toBe(true);
    expect(root.classList.contains("caller-class")).toBe(true);
    expect(root.classList.contains("extra")).toBe(true);
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("data-refreshing")).toBe("true");
    expect(service.isRunning).toBe(false);

    act(() => {
      service.start({ id: "props", steps: [{ id: "s1", title: "One" }] });
    });
    expect(service.isRunning).toBe(true);
  });

  it("merges the theme override into every slot with undefined restoring the defaults", async () => {
    const view = renderTutorial(
      { id: "theme", steps: [{ id: "s1", title: "Theme", content: "Body" }] },
      { autoStart: true }
    );
    try {
      expectThemeOverrideRendered({
        theme: storyboardTutorialTheme,
        container: document.body,
        rerender: (theme) => {
          view.rerenderProps({ theme });
        },
      });
    } finally {
      act(() => {
        view.service.abort();
      });
      view.unmount();
    }
  });

  it("renders under StrictMode and on the server without window", async () => {
    const translate = new RgxTranslateService("en", "en");
    const service = createStoryboardTutorialService<Ctx>();
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafStoryboardTutorial<Ctx>
            scenario={{ id: "strict", steps: [{ id: "s1", title: "Strict" }] }}
            autoStart
            persist={false}
            service={service}
            uid="spec-host"
          />
        </RgxServicesProvider>
      </StrictMode>
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(document.querySelector(".dcf-storyboard-tutorial__bubble")).not.toBeNull());
    act(() => {
      service.abort();
    });
    strict.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown }).window;
    const originalDocument = (globalThis as unknown as { document?: unknown }).document;
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      const markup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafStoryboardTutorial
            scenario={{ id: "ssr", steps: [{ id: "s1" }] }}
            uid="ssr-host"
          />
        </RgxServicesProvider>
      );
      expect(markup).toContain("dcf-storyboard-tutorial");
      expect(markup).toContain('aria-hidden="true"');
    } finally {
      if (originalWindow !== undefined)
        (globalThis as unknown as { window?: unknown }).window = originalWindow;
      if (originalDocument !== undefined)
        (globalThis as unknown as { document?: unknown }).document = originalDocument;
    }
  });

  it("exposes instance methods through an imperative ref and no forwardRef", async () => {
    const { ref, service } = renderTutorial(
      {
        id: "handle",
        steps: [{ id: "one" }, { id: "two" }, { id: "three" }],
      },
      { autoStart: false }
    );
    const handle = ref.current!;
    expect(handle).not.toBeNull();
    for (const method of [
      "start",
      "next",
      "previous",
      "abort",
      "end",
      "complete",
    ] as const) {
      expect(typeof handle[method]).toBe("function");
    }
    act(() => {
      handle.start();
    });
    expect(service.isRunning).toBe(true);
    await act(async () => {
      await handle.complete("external");
    });
    expect(service.active?.id).toBe("two");
    act(() => {
      handle.previous();
    });
    expect(service.active?.id).toBe("one");
    await act(async () => {
      await handle.next();
    });
    expect(service.active?.id).toBe("two");
    act(() => {
      handle.abort();
    });
    expect(service.isRunning).toBe(false);
  });
});

describe("DecafStoryboardTutorial rendering and blocking", () => {
  it("escapes contained ancestors and restores its location on stop", async () => {
    const scenario: StoryboardTutorialScenario<Ctx> = {
      id: "portal",
      steps: [{ id: "s1", title: "Portal" }],
    };
    const { service, container } = renderTutorial(scenario, {
      autoStart: false,
    });
    const idleHost = host();
    expect(container.contains(idleHost)).toBe(true);
    act(() => {
      service.start(scenario);
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(host().parentElement).toBe(document.body));
    expect(bubble()).toBeTruthy();

    act(() => {
      service.end();
    });
    await waitFor(() => expect(service.isRunning).toBe(false));
    await waitFor(() => expect(container.contains(host())).toBe(true));
    expect(document.querySelector(".dcf-storyboard-tutorial__bubble")).toBeNull();
    expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(false);
  });

  it("keeps bottom and top bubbles aligned with viewport target coordinates", async () => {
    const target = makeTarget("portal-anchor");
    const { service } = renderTutorial({
      id: "placement",
      steps: [
        { id: "bottom", target: "#portal-anchor", placement: "bottom" },
        { id: "top", target: "#portal-anchor", placement: "top" },
      ],
    });
    await waitFor(() => expect(bubble().style.left).toBe("10px"));
    expect(bubble().style.top).toBe("82px");
    await act(async () => {
      await service.next();
    });
    await waitFor(() => expect(bubble().style.top).toBe("8px"));
    expect(bubble().style.left).toBe("10px");
    expect(bubble().style.transform).toBe("translateY(-100%)");
    target.remove();
  });

  it("marks whitelisted targets and cuts overlay holes while a step is active", async () => {
    const target = makeTarget("whitelist-on");
    const { service } = renderTutorial({
      id: "block-on",
      steps: [{ id: "s1", whitelist: ["#whitelist-on"] }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBe("true")
    );
    expect(target.style.pointerEvents).toBe("auto");
    await waitFor(() =>
      expect(overlay().style.clipPath).toContain("polygon(evenodd")
    );
    expect(overlay().style.clipPath).toContain("10px 20px");
    expect(overlay().style.clipPath).toContain("110px 70px");
    expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(true);
  });

  it("leaves every element unmarked when a step has no whitelist", async () => {
    const target = makeTarget("whitelist-off");
    const { service } = renderTutorial({
      id: "block-off",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBeNull();
    expect(target.style.pointerEvents).toBe("");
    expect(overlay().style.clipPath).toBe("");
  });

  it("keeps a fade target outside every backdrop blur panel", async () => {
    const target = makeTarget("fade-target", rect(100, 100, 60, 30));
    const { service } = renderTutorial({
      id: "fade-blur",
      steps: [{ id: "s1", whitelist: ["#fade-target"] }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(
        document.querySelectorAll(`[${TUTORIAL_BLUR_PANEL_ATTRIBUTE}]`).length
      ).toBeGreaterThan(0)
    );
    const targetRect = target.getBoundingClientRect();
    document
      .querySelectorAll<HTMLElement>(`[${TUTORIAL_BLUR_PANEL_ATTRIBUTE}]`)
      .forEach((panel) => {
        expect(intersects(panelRect(panel), targetRect)).toBe(false);
      });
  });

  it("realigns overlay clip-path holes after a document scroll", async () => {
    const target = makeTarget("scroll-target", rect(10, 20, 100, 50));
    const { service } = renderTutorial({
      id: "scroll-clip",
      steps: [{ id: "s1", whitelist: ["#scroll-target"] }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(overlay().style.clipPath).toContain("10px 20px")
    );
    jest
      .spyOn(target, "getBoundingClientRect")
      .mockReturnValue(rect(40, 60, 100, 50));
    document.dispatchEvent(new Event("scroll"));
    await waitFor(() =>
      expect(overlay().style.clipPath).toContain("40px 60px")
    );
  });

  it("clears the whitelist attribute and overlay clip-path on end", async () => {
    const target = makeTarget("clear-on-end");
    const { service } = renderTutorial({
      id: "clear-end",
      steps: [{ id: "s1", whitelist: ["#clear-on-end"] }],
    });
    await waitFor(() =>
      expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBe("true")
    );
    act(() => {
      service.end();
    });
    await waitFor(() =>
      expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBeNull()
    );
    expect(target.style.pointerEvents).toBe("");
    expect(overlay().style.clipPath).toBe("");
  });

  it("clears the whitelist attribute and overlay clip-path on abort", async () => {
    const target = makeTarget("clear-on-abort");
    const { service } = renderTutorial({
      id: "clear-abort",
      steps: [{ id: "s1", whitelist: ["#clear-on-abort"] }],
    });
    await waitFor(() =>
      expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBe("true")
    );
    act(() => {
      service.abort();
    });
    await waitFor(() =>
      expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBeNull()
    );
    expect(overlay().style.clipPath).toBe("");
    expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(false);
  });

  it("renders a runtime step with malformed selectors safely without stranding the UI", async () => {
    const target = makeTarget("runtime-safe-step1");
    const { service } = renderTutorial({
      id: "runtime-safe-selectors",
      steps: [
        { id: "s1", whitelist: ["#runtime-safe-step1"], target: "#runtime-safe-step1" },
        {
          id: "s2",
          whitelist: ["["],
          target: "##",
          completion: { action: { type: "click", selector: "[" } },
        },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await act(async () => {
      await service.next();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(true);
    expect(overlay().style.clipPath).toBe("");

    const outside = document.createElement("button");
    document.body.appendChild(outside);
    try {
      expect(() =>
        outside.dispatchEvent(new MouseEvent("click", { bubbles: true }))
      ).not.toThrow();
      expect(() => dispatchKeydown(outside)).not.toThrow();
    } finally {
      outside.remove();
    }
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-abort").click();
    });
    await waitFor(() => expect(service.isRunning).toBe(false));
    expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(false);
    expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBeNull();
  });

  it("tears down markup active class and overlay when rendering throws", async () => {
    const failingFocus: TutorialFocusStrategy<Ctx> = {
      name: "failing-focus",
      apply: jest.fn(() => {
        throw new BadRequestError("focus failed");
      }),
      clear: jest.fn(),
    };
    const target = makeTarget("render-throw-target");
    const service = createStoryboardTutorialService<Ctx>();
    const view = renderTutorial(
      { id: "render-throw", steps: [{ id: "s1", whitelist: ["#render-throw-target"] }] },
      { autoStart: false, service, focusStrategy: failingFocus }
    );
    const idleOverlay = overlay();
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      expect(() => {
        act(() => {
          service.start({
            id: "render-throw",
            steps: [{ id: "s1", whitelist: ["#render-throw-target"] }],
          });
        });
      }).toThrow(BadRequestError);
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestError);
    } finally {
      consoleError.mockRestore();
    }
    expect(idleOverlay.style.clipPath).toBe("");
    expect(target.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBeNull();
    expect(failingFocus.clear).toHaveBeenCalled();
    view.unmount();
  });

  it("prevents keydown on non-whitelisted page elements while a step is active", async () => {
    const whitelisted = makeTarget("keyboard-whitelisted");
    const { service } = renderTutorial({
      id: "keyboard-blocked",
      steps: [{ id: "s1", whitelist: ["#keyboard-whitelisted"] }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    expect(whitelisted.getAttribute(TUTORIAL_WHITELIST_ATTRIBUTE)).toBe("true");
    const outside = document.createElement("input");
    document.body.appendChild(outside);
    try {
      const event = dispatchKeydown(outside);
      expect(event.defaultPrevented).toBe(true);
    } finally {
      outside.remove();
    }
  });

  it("allows keydown on a whitelisted target while a step is active", async () => {
    const target = makeTarget("keyboard-whitelisted-allow");
    const { service } = renderTutorial({
      id: "keyboard-allow",
      steps: [{ id: "s1", whitelist: ["#keyboard-whitelisted-allow"] }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    const event = dispatchKeydown(target);
    expect(event.defaultPrevented).toBe(false);
  });

  it("allows keydown inside the tutorial host while a step is active", async () => {
    const { service } = renderTutorial({
      id: "keyboard-host",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    const event = dispatchKeydown(bubble());
    expect(event.defaultPrevented).toBe(false);
  });

  it("does not block keydown when no tutorial is running", async () => {
    const { service } = renderTutorial(
      { id: "keyboard-idle", steps: [{ id: "s1" }] },
      { autoStart: false }
    );
    expect(service.isRunning).toBe(false);
    const outside = document.createElement("input");
    document.body.appendChild(outside);
    try {
      const event = dispatchKeydown(outside);
      expect(event.defaultPrevented).toBe(false);
    } finally {
      outside.remove();
    }
  });
});

describe("DecafStoryboardTutorial accessibility, labels and dark mode", () => {
  it("resolves the label defaults from the storyboard_tutorial catalog and follows language changes", async () => {
    const translate = new RgxTranslateService("en", "en");
    const { service } = renderTutorial(
      { id: "labels-catalog", steps: [{ id: "s1" }, { id: "s2" }] },
      { translate }
    );
    await waitFor(() =>
      expect(button(".dcf-storyboard-tutorial__bubble-primary").textContent).toBe(
        "Next"
      )
    );
    expect(button(".dcf-storyboard-tutorial__bubble-abort").textContent).toBe(
      "Skip"
    );
    act(() => {
      translate.use("pt");
    });
    await waitFor(() =>
      expect(button(".dcf-storyboard-tutorial__bubble-primary").textContent).toBe(
        "Próximo"
      )
    );
    expect(button(".dcf-storyboard-tutorial__bubble-abort").textContent).toBe(
      "Pular"
    );
    expect(service.isRunning).toBe(true);
  });

  it("resolves the hint text from the catalog", async () => {
    const translate = new RgxTranslateService("pt", "pt");
    makeTarget("hint-catalog");
    const { service } = renderTutorial(
      {
        id: "hint-catalog",
        focus: new SpotlightFocusStrategy<Ctx>(),
        steps: [
          {
            id: "s1",
            whitelist: ["#hint-catalog"],
            action: { type: "click" },
          },
        ],
      },
      { translate }
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(
        document.querySelector(`.${hook(TUTORIAL_SPOTLIGHT_HINT_CLASS)}`)
          ?.textContent
      ).toBe("Clique aqui")
    );
  });

  it("falls back to the English hint when the catalog has no value", async () => {
    I18nLoader.enabled = false;
    makeTarget("hint-fallback");
    const { service } = renderTutorial({
      id: "hint-fallback",
      focus: new SpotlightFocusStrategy<Ctx>(),
      steps: [
        {
          id: "s1",
          whitelist: ["#hint-fallback"],
          action: { type: "click" },
        },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(
        document.querySelector(`.${hook(TUTORIAL_SPOTLIGHT_HINT_CLASS)}`)
          ?.textContent
      ).toBe("Click here")
    );
  });

  it("focuses the bubble traps Tab aborts on Escape and restores prior focus", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const onFinished = jest.fn();
    const { service } = renderTutorial(
      { id: "bubble-focus", steps: [{ id: "s1", title: "One" }, { id: "s2" }] },
      { onFinished }
    );
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(bubble().tabIndex).toBe(-1);
    await waitFor(() => expect(document.activeElement).toBe(bubble()));
    const buttons = Array.from(
      bubble().querySelectorAll<HTMLButtonElement>("button:not([disabled])")
    );
    buttons[buttons.length - 1].focus();
    const tab = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttons[0]);

    const escape = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(escape);
    await waitFor(() => expect(service.isRunning).toBe(false));
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith("aborted"));
    await waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });

  it("wraps Tab from the last button to the first", async () => {
    const { service } = renderTutorial({
      id: "tab-wrap",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    const buttons = Array.from(
      bubble().querySelectorAll<HTMLButtonElement>("button:not([disabled])")
    );
    buttons[buttons.length - 1].focus();
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(event);
    expect(document.activeElement).toBe(buttons[0]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("wraps Shift+Tab from the first button to the last", async () => {
    const { service } = renderTutorial({
      id: "shift-tab-wrap",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    const buttons = Array.from(
      bubble().querySelectorAll<HTMLButtonElement>("button:not([disabled])")
    );
    buttons[0].focus();
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(event);
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("keeps Shift+Tab from the bubble itself inside the dialog", async () => {
    const { service } = renderTutorial({
      id: "shift-tab-bubble",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    const buttons = Array.from(
      bubble().querySelectorAll<HTMLButtonElement>("button:not([disabled])")
    );
    bubble().focus();
    expect(document.activeElement).toBe(bubble());
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(event);
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("keeps focus on the bubble when no button is enabled", async () => {
    const { service } = renderTutorial({
      id: "no-enabled-button",
      steps: [
        {
          id: "s1",
          completion: { requireAction: true, action: { type: "click" } },
        },
        { id: "s2" },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    bubble()
      .querySelectorAll<HTMLButtonElement>("button")
      .forEach((control) => {
        control.disabled = true;
      });
    bubble().focus();
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(event);
    expect(document.activeElement).toBe(bubble());
    expect(event.defaultPrevented).toBe(true);
  });

  it("moves focus to the first button when Tab is pressed from outside the bubble", async () => {
    const { service } = renderTutorial({
      id: "tab-from-outside",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    outside.focus();
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    bubble().dispatchEvent(event);
    const first = bubble().querySelector<HTMLButtonElement>(
      "button:not([disabled])"
    );
    expect(document.activeElement).toBe(first);
    expect(event.defaultPrevented).toBe(true);
    outside.remove();
  });

  it("aborts on Escape and emits aborted", async () => {
    const onFinished = jest.fn();
    const { service } = renderTutorial(
      { id: "escape-abort", steps: [{ id: "s1" }, { id: "s2" }] },
      { onFinished }
    );
    await waitFor(() => expect(bubble()).toBeTruthy());
    bubble().dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      })
    );
    await waitFor(() => expect(service.isRunning).toBe(false));
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith("aborted"));
  });

  it("restores prior focus on finish", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { service } = renderTutorial({
      id: "restore-finish",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      service.end();
    });
    await waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });

  it("restores prior focus on abort", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { service } = renderTutorial({
      id: "restore-abort",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      service.abort();
    });
    await waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });

  it("restores prior focus on destroy", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { service, unmount } = renderTutorial({
      id: "restore-destroy",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("does not focus a disconnected opener", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { service } = renderTutorial({
      id: "disconnected-opener",
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    opener.remove();
    act(() => {
      service.abort();
    });
    await waitFor(() => expect(service.isRunning).toBe(false));
    expect(document.activeElement).not.toBe(opener);
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { rerenderProps } = renderTutorial(
        { id: "dark-mode", steps: [{ id: "s1" }] },
        { autoStart: false, media }
      );
      expect(host().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(host().classList.contains("dcf-palette-dark")).toBe(true);
      rerenderProps({ enableDarkMode: false });
      expect(host().classList.contains("dcf-palette-dark")).toBe(false);
      rerenderProps({ enableDarkMode: true });
      expect(host().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });
});

describe("DecafStoryboardTutorial completion, outputs and trigger", () => {
  it("advances the active step when the bubble Next control is clicked", async () => {
    const { service } = renderTutorial({
      id: "bubble-next",
      steps: [
        { id: "s1", title: "One" },
        { id: "s2", title: "Two" },
        { id: "s3", title: "Three" },
      ],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(progressText()).toBe("1 / 3");
    expect(button(".dcf-storyboard-tutorial__bubble-button").disabled).toBe(
      true
    );
    expect(
      button(".dcf-storyboard-tutorial__bubble-primary").textContent
    ).toBe("Next");
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-primary").click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
    await waitFor(() => expect(progressText()).toBe("2 / 3"));
    expect(button(".dcf-storyboard-tutorial__bubble-button").disabled).toBe(
      false
    );
  });

  it("returns to the previous step when the bubble Previous control is clicked", async () => {
    const { service } = renderTutorial({
      id: "bubble-previous",
      steps: [{ id: "s1" }, { id: "s2" }, { id: "s3" }],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-primary").click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
    await waitFor(() => expect(progressText()).toBe("2 / 3"));
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-button").click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s1"));
    expect(progressText()).toBe("1 / 3");
  });

  it("emits finished(aborted) when the bubble Skip control is clicked", async () => {
    const onFinished = jest.fn();
    const { service } = renderTutorial(
      { id: "bubble-skip", steps: [{ id: "s1" }, { id: "s2" }] },
      { onFinished }
    );
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(button(".dcf-storyboard-tutorial__bubble-abort").textContent).toBe(
      "Skip"
    );
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-abort").click();
    });
    await waitFor(() => expect(service.isRunning).toBe(false));
    expect(onFinished).toHaveBeenCalledWith("aborted");
  });

  it("shows Finish on a final step and reports the progress text", async () => {
    const { service } = renderTutorial({
      id: "bubble-final",
      steps: [{ id: "s1" }, { id: "s2", final: true }, { id: "s3" }],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(
      button(".dcf-storyboard-tutorial__bubble-primary").textContent
    ).toBe("Next");
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-primary").click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
    await waitFor(() =>
      expect(
        button(".dcf-storyboard-tutorial__bubble-primary").textContent
      ).toBe("Finish")
    );
    expect(progressText()).toBe("2 / 3");
  });

  it("shows Finish on the last step", async () => {
    const { service } = renderTutorial({
      id: "bubble-last",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      button(".dcf-storyboard-tutorial__bubble-primary").click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
    await waitFor(() =>
      expect(
        button(".dcf-storyboard-tutorial__bubble-primary").textContent
      ).toBe("Finish")
    );
    expect(progressText()).toBe("2 / 2");
  });

  it("completes from the scenario-level action when the step does not define one", async () => {
    const target = makeTarget("scenario-action-default");
    const { service } = renderTutorial({
      id: "scenario-action-default",
      completion: {
        action: { type: "click", selector: "#scenario-action-default" },
      },
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("lets a step action override the scenario action", async () => {
    const scenarioTarget = makeTarget("scenario-action-override");
    const stepTarget = makeTarget("step-action-override");
    const { service } = renderTutorial({
      id: "action-override",
      completion: {
        action: { type: "click", selector: "#scenario-action-override" },
      },
      steps: [
        {
          id: "s1",
          completion: {
            action: { type: "click", selector: "#step-action-override" },
          },
        },
        { id: "s2" },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      scenarioTarget.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(service.active?.id).toBe("s1");
    act(() => {
      stepTarget.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("detects actions only within the step whitelist when no action selector is set", async () => {
    const whitelisted = makeTarget("whitelist-action");
    const blocked = makeTarget("whitelist-action-blocked");
    const { service } = renderTutorial({
      id: "whitelist-action",
      steps: [
        {
          id: "s1",
          whitelist: ["#whitelist-action"],
          completion: { action: { type: "click" } },
        },
        { id: "s2" },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    act(() => {
      blocked.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(service.active?.id).toBe("s1");
    act(() => {
      whitelisted.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("advances when the bubble close control is clicked", async () => {
    const { service } = renderTutorial({
      id: "close-trigger",
      completion: { minTime: 0 },
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    const close = button(".dcf-storyboard-tutorial__bubble-close");
    expect(close).toBeTruthy();
    act(() => {
      close.click();
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("advances when the app calls the exposed complete API", async () => {
    const { service, ref } = renderTutorial({
      id: "imperative-component",
      steps: [{ id: "s1" }, { id: "s2" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    let completed = false;
    await act(async () => {
      completed = await ref.current!.complete("external");
    });
    expect(completed).toBe(true);
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("gates bubble controls complete() and next() until the required action fires", async () => {
    const target = makeTarget("require-action-target");
    const { service, ref } = renderTutorial({
      id: "require-action-component",
      completion: {
        requireAction: true,
        timeout: 10000,
        action: { type: "click", selector: "#require-action-target" },
      },
      steps: [{ id: "s1" }, { id: "s2", completion: false }],
    });
    await waitFor(() => expect(bubble()).toBeTruthy());
    const primary = button(".dcf-storyboard-tutorial__bubble-primary");
    const close = button(".dcf-storyboard-tutorial__bubble-close");
    const abort = button(".dcf-storyboard-tutorial__bubble-abort");
    expect(primary.disabled).toBe(true);
    expect(close.disabled).toBe(true);
    expect(abort.disabled).toBe(false);

    let completed = true;
    await act(async () => {
      completed = await ref.current!.complete("external");
    });
    expect(completed).toBe(false);
    await act(async () => {
      await ref.current!.next();
    });
    expect(service.active?.id).toBe("s1");

    act(() => {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await waitFor(() => expect(service.active?.id).toBe("s2"));
  });

  it("tears the action detection down on destroy", async () => {
    const target = makeTarget("destroy-action");
    const { service, unmount } = renderTutorial({
      id: "destroy-action",
      steps: [
        {
          id: "s1",
          completion: { action: { type: "click", selector: "#destroy-action" } },
        },
        { id: "s2" },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    unmount();
    target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await Promise.resolve();
    expect(service.active?.id).toBe("s1");
  });

  it("lets a step-level focus and message override the scenario defaults", async () => {
    const scenarioFocus = new SpyFocusStrategy("scenario-focus");
    const scenarioMessage = new SpyMessageStrategy("scenario-message");
    const stepFocus = new SpyFocusStrategy("step-focus");
    const stepMessage = new SpyMessageStrategy("step-message");
    const { service } = renderTutorial({
      id: "override",
      focus: scenarioFocus,
      message: scenarioMessage,
      steps: [{ id: "s1", focus: stepFocus, message: stepMessage }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(stepFocus.apply).toHaveBeenCalled());
    expect(stepMessage.renderSpy).toHaveBeenCalled();
    expect(scenarioFocus.apply).not.toHaveBeenCalled();
    expect(scenarioMessage.renderSpy).not.toHaveBeenCalled();
  });

  it("uses the scenario-level strategy when the step does not define one", async () => {
    const scenarioFocus = new SpyFocusStrategy("scenario-focus");
    const scenarioMessage = new SpyMessageStrategy("scenario-message");
    const { service } = renderTutorial({
      id: "scenario-default",
      focus: scenarioFocus,
      message: scenarioMessage,
      steps: [{ id: "s1" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(scenarioFocus.apply).toHaveBeenCalled());
    expect(scenarioMessage.renderSpy).toHaveBeenCalled();
  });

  it("uses the component-level strategy when neither step nor scenario defines one", async () => {
    const componentFocus = new SpyFocusStrategy("component-focus");
    const componentMessage = new SpyMessageStrategy("component-message");
    const { service } = renderTutorial(
      { id: "component-default", steps: [{ id: "s1" }] },
      { focusStrategy: componentFocus, messageStrategy: componentMessage }
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(componentFocus.apply).toHaveBeenCalled());
    expect(componentMessage.renderSpy).toHaveBeenCalled();
  });

  it("falls back to the fade focus and bubble message strategies", async () => {
    const { service } = renderTutorial({
      id: "builtin-default",
      steps: [{ id: "s1", title: "Title" }],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(new FadeFocusStrategy().name).toBe("fade");
    expect(new HighlightFocusStrategy().name).toBe("highlight");
    expect(new BubbleMessageStrategy().name).toBe("bubble");
    expect(
      overlay().classList.contains(hook(storyboardTutorialTheme.overlayFade))
    ).toBe(true);
  });

  it("applies the highlight classes when a step overrides with a highlight strategy", async () => {
    const target = makeTarget("highlight-target");
    const { service } = renderTutorial({
      id: "highlight",
      focus: new FadeFocusStrategy<Ctx>(),
      steps: [
        {
          id: "s1",
          focus: new HighlightFocusStrategy<Ctx>(),
          whitelist: ["#highlight-target"],
        },
      ],
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() =>
      expect(
        overlay().classList.contains(
          hook(storyboardTutorialTheme.overlayHighlight)
        )
      ).toBe(true)
    );
    expect(
      overlay().classList.contains(hook(storyboardTutorialTheme.overlayFade))
    ).toBe(false);
    expect(
      target.classList.contains(
        hook(storyboardTutorialTheme.targetHighlighted)
      )
    ).toBe(true);
    expect(
      target.classList.contains(hook(storyboardTutorialTheme.targetFocused))
    ).toBe(false);
  });

  it("emits started stepped and finished(completed) across a run", async () => {
    const onStarted = jest.fn();
    const onStepped = jest.fn();
    const onFinished = jest.fn();
    const { service } = renderTutorial(
      { id: "lifecycle", steps: [{ id: "s1" }, { id: "s2" }] },
      { onStarted, onStepped, onFinished }
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1));
    await act(async () => {
      await service.next();
    });
    await waitFor(() => expect(onStepped).toHaveBeenCalledTimes(1));
    act(() => {
      service.end();
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith("completed"));
    expect(service.isRunning).toBe(false);
  });

  it("emits finished(aborted) on abort", async () => {
    const onFinished = jest.fn();
    const { service } = renderTutorial(
      { id: "aborted", steps: [{ id: "s1" }, { id: "s2" }] },
      { onFinished }
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    act(() => {
      service.abort();
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith("aborted"));
    expect(service.isRunning).toBe(false);
  });

  it("emits started exactly once for the initial autoStart", async () => {
    const onStarted = jest.fn();
    const { service } = renderTutorial(
      { id: "auto-start", steps: [{ id: "s1" }, { id: "s2" }] },
      { onStarted }
    );
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1));
    expect(service.active?.id).toBe("s1");
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("emits output events through node.emit with the reference output names", async () => {
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const { service } = renderTutorial(
      { id: "node-outputs", steps: [{ id: "s1" }, { id: "s2" }] },
      { node }
    );
    await waitFor(() =>
      expect(emit).toHaveBeenCalledWith(
        "startedEvent",
        expect.objectContaining({ scenarioId: "node-outputs" })
      )
    );
    await act(async () => {
      await service.next();
    });
    await waitFor(() =>
      expect(emit).toHaveBeenCalledWith("steppedEvent", expect.anything())
    );
    act(() => {
      service.end();
    });
    await waitFor(() =>
      expect(emit).toHaveBeenCalledWith("finishedEvent", "completed")
    );
  });

  it("survives a host unmount and recreate against the same service", async () => {
    const scenario: StoryboardTutorialScenario<Ctx> = {
      id: "navigation",
      steps: [{ id: "s1" }, { id: "s2" }],
    };
    const service = createStoryboardTutorialService<Ctx>();
    const first = renderTutorial(scenario, { service, autoStart: false });
    act(() => {
      service.start(scenario);
    });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await act(async () => {
      await service.next();
    });
    expect(service.active?.id).toBe("s2");
    first.unmount();
    expect(service.active?.id).toBe("s2");
    expect(service.isRunning).toBe(true);

    const resumedStarted = jest.fn();
    const second = renderTutorial(scenario, {
      service,
      autoStart: true,
      onStarted: resumedStarted,
    });
    await waitFor(() =>
      expect(host().classList.contains(hook(TUTORIAL_ACTIVE_CLASS))).toBe(true)
    );
    expect(service.active?.id).toBe("s2");
    await waitFor(() => expect(resumedStarted).toHaveBeenCalledTimes(1));
    second.unmount();
  });

  it("restores a run from the sessionStorage snapshot on a fresh service", async () => {
    const scenario: StoryboardTutorialScenario<Ctx> = {
      id: "persisted",
      persist: true,
      steps: [{ id: "s1" }, { id: "s2" }, { id: "s3" }],
    };
    const service = createStoryboardTutorialService<Ctx>();
    const { unmount } = renderTutorial(scenario, {
      service,
      autoStart: false,
      persist: true,
    });
    act(() => {
      service.start(scenario);
    });
    await act(async () => {
      await service.next();
      await service.next();
    });
    const raw = sessionStorage.getItem(TUTORIAL_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const snapshot = JSON.parse(raw as string);
    expect(snapshot.scenarioId).toBe("persisted");
    expect(snapshot.completed).toEqual(["s1", "s2"]);
    expect(snapshot.cursor).toBe(2);
    unmount();

    const reloaded = createStoryboardTutorialService<Ctx>();
    reloaded.bind(scenario, { persist: true });
    expect(reloaded.active?.id).toBe("s3");
    expect(reloaded.state?.completed).toEqual(["s1", "s2"]);
    expect(reloaded.isRunning).toBe(true);
    reloaded.clearPersisted();
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("ignores malformed snapshots and keeps the normal auto-start behavior", async () => {
    sessionStorage.setItem(TUTORIAL_STORAGE_KEY, "{invalid");
    const service = createStoryboardTutorialService<Ctx>();
    const scenario: StoryboardTutorialScenario<Ctx> = {
      id: "invalid-snapshot",
      steps: [{ id: "first" }],
    };
    renderTutorial(scenario, { service, autoStart: true });
    await waitFor(() => expect(service.isRunning).toBe(true));
    await waitFor(() => expect(service.active?.id).toBe("first"));
  });

  it("renders a service-triggered serialized run with scenario defaults when the scenario input is unset", async () => {
    const target = makeTarget("triggered-target");
    const { service } = renderTutorial(undefined, { autoStart: false });
    expect(service.isRunning).toBe(false);
    act(() => {
      service.trigger(
        {
          id: "triggered-defaults",
          focus: "spotlight",
          message: "callout",
          labels: {
            next: "Advance",
            abort: "Quit",
            progress: "{current} of {total}",
          },
          completion: {
            requireAction: true,
            action: { type: "click", selector: "#triggered-target" },
          },
          steps: [
            {
              id: "t1",
              title: "Triggered title",
              content: "Triggered body",
              target: "#triggered-target",
              whitelist: ["#triggered-target"],
            },
            { id: "t2", title: "Second", completion: false },
          ],
        },
        { persist: false }
      );
    });
    await waitFor(() =>
      expect(
        overlay().classList.contains(hook(TUTORIAL_SPOTLIGHT_CLASS))
      ).toBe(true)
    );
    await waitFor(() =>
      expect(
        document.querySelector(`.${hook(TUTORIAL_SPOTLIGHT_HINT_CLASS)}`)
          ?.textContent
      ).toBe("Click here")
    );
    await waitFor(() => expect(bubble()).toBeTruthy());
    expect(
      bubble().querySelector(".dcf-storyboard-tutorial__callout-head")
    ).not.toBeNull();
    expect(
      button(".dcf-storyboard-tutorial__bubble-primary").textContent
    ).toBe("Advance");
    expect(button(".dcf-storyboard-tutorial__bubble-abort").textContent).toBe(
      "Quit"
    );
    expect(progressText()).toBe("1 of 2");
    expect(
      button(".dcf-storyboard-tutorial__bubble-primary").disabled
    ).toBe(true);

    act(() => {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await waitFor(() => expect(service.active?.id).toBe("t2"));
    act(() => {
      service.abort();
    });
  });
});
