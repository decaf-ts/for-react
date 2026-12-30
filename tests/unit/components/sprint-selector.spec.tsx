/**
 * @module tests/unit/components/sprint-selector.spec
 * @description Proves the `DecafSprintSelector` contract: reference props and defaults, theme
 * slots and override, id prefixes, controlled `DecafSelect` composition, translated catalog copy,
 * polite status wiring, selection/null emission with `node.emit`, dark palette, StrictMode and
 * server rendering, accessibility focus/label/status and markup literal safety.
 */
import React, { StrictMode } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { mergeTheme } from "../../../src/lib/utils/helpers";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafSprintSelector,
  type DecafSprintSelectorProps,
} from "../../../src/scrum/components/sprint-selector/DecafSprintSelector";
import {
  sprintSelectorTheme,
  type ISprintSelectorTheme,
} from "../../../src/scrum/components/sprint-selector/theme";
import type { ScrumSprint } from "../../../src/scrum";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

const sprints: readonly ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint One" },
  { id: "sprint-2", title: "Sprint Two" },
];

const EN_CATALOG = {
  ...en,
  component: {
    ...en.component,
    scrum: {
      ...en.component.scrum,
      selector: {
        label: "Catalog sprint label",
        placeholder: "Catalog placeholder",
        loading: "Catalog loading status",
        empty: "Catalog empty status",
      },
    },
  },
};
const PT_CATALOG = {
  ...pt,
  component: {
    ...pt.component,
    scrum: {
      ...pt.component.scrum,
      selector: {
        label: "Rótulo da sprint",
        placeholder: "Placeholder da sprint",
        loading: "Status de carregamento",
        empty: "Status vazio",
      },
    },
  },
};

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

function renderSelector(
  props: Partial<DecafSprintSelectorProps> = {},
  options: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = options.translate ?? new RgxTranslateService("en", "en");
  const base: DecafSprintSelectorProps = {
    sprints,
    uid: "selector-uid",
    ...props,
  };
  const wrap = (next: DecafSprintSelectorProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={options.media}
    >
      <DecafSprintSelector {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(base));
  const rerender = (next: Partial<DecafSprintSelectorProps> = {}) =>
    result.rerender(wrap({ ...base, ...next }));
  return { ...result, rerender, translate };
}

function combobox(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('[role="combobox"]');
  if (!element) throw new Error("DecafSelect did not render its control");
  return element;
}

function chooseOption(container: HTMLElement, index: number): void {
  fireEvent.click(combobox(container));
  const options = container.querySelectorAll<HTMLElement>('[role="option"]');
  fireEvent.click(options[index]);
}

function slotRendered(root: Element, classes: string): boolean {
  const tokens = classes.split(/\s+/).filter(Boolean);
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  return elements.some((element) =>
    tokens.every((token) => element.classList.contains(token))
  );
}

const coreCss = fs.readFileSync(path.join(ROOT, "src/assets/core.css"), "utf8");

function resolvedFocusOutlines(
  element: HTMLElement
): Array<{ style: string; width: number; selector: string }> {
  return Array.from(element.classList)
    .filter((name) => /^focus-visible:outline-\d+$/.test(name))
    .map((utility) => {
      const selector = `.${utility.replaceAll(":", "\\:")}`;
      const start = coreCss.indexOf(selector);
      if (start < 0) throw new Error(`Missing compiled utility ${utility}`);
      const end = coreCss.indexOf("}", start);
      const rule = coreCss.slice(start, end + 1);
      const width = Number(rule.match(/outline-width:(\d+)px/)?.[1]);
      return {
        style: rule.includes("outline-style:var(--tw-outline-style)")
          ? "solid"
          : "none",
        width,
        selector: rule,
      };
    });
}

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = { en: EN_CATALOG, pt: PT_CATALOG };
});

afterAll(() => {
  I18nLoader.cache = originalCache;
});

describe("DecafSprintSelector", () => {
  it("exposes the reference props and renders every theme slot and merges the caller className", () => {
    expect(typeof DecafSprintSelector).toBe("function");
    const onSprintSelected = jest.fn();
    const node = { emit: jest.fn() } as unknown as IRgxNode;
    const { container } = renderSelector({
      sprints,
      selectedSprintId: "sprint-1",
      label: "",
      placeholder: "",
      disabled: false,
      loading: true,
      instanceId: "",
      className: "caller-selector",
      uid: "selector-uid",
      locale: "",
      refreshing: false,
      enableDarkMode: true,
      theme: undefined,
      node,
      onSprintSelected,
    });
    const root = container.firstElementChild as HTMLElement;
    for (const token of sprintSelectorTheme.root.split(/\s+/)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    expect(root.classList.contains("caller-selector")).toBe(true);
    expect(slotRendered(root, sprintSelectorTheme.status)).toBe(true);
    expect(slotRendered(root, sprintSelectorTheme.control)).toBe(true);
    expect(root.querySelector("label")?.textContent).toContain(
      "Catalog sprint label"
    );
    expect(combobox(container).textContent).toContain("Sprint One");
  });

  it("merges the theme override into every slot with undefined restoring the defaults", () => {
    const base: DecafSprintSelectorProps = {
      sprints,
      uid: "theme-uid",
      loading: true,
    };
    const wrap = (theme?: DecafSprintSelectorProps["theme"]) => (
      <RgxServicesProvider
        translateService={new RgxTranslateService("en", "en")}
      >
        <DecafSprintSelector {...base} theme={theme} />
      </RgxServicesProvider>
    );
    const result = render(wrap());
    expectThemeOverrideRendered<ISprintSelectorTheme>({
      theme: mergeTheme(sprintSelectorTheme, undefined),
      rerender: (theme) => result.rerender(wrap(theme)),
      container: result.container,
    });
    result.unmount();
  });

  it("prefixes the select and status ids with instanceId when set and with uid otherwise", () => {
    const { container, rerender } = renderSelector({ loading: true });
    expect(combobox(container).id).toBe("selector-uid-select");
    expect(container.querySelector('[role="status"]')?.id).toBe(
      "selector-uid-status"
    );
    rerender({ instanceId: "provided-id", loading: true });
    expect(combobox(container).id).toBe("provided-id-select");
    expect(container.querySelector('[role="status"]')?.id).toBe(
      "provided-id-status"
    );
  });

  it("emits onSprintSelected and sprintSelectedEvent with the chosen sprint id and null for the placeholder", () => {
    const onSprintSelected = jest.fn();
    const emit = jest.fn();
    const { container } = renderSelector({
      selectedSprintId: "sprint-1",
      node: { emit } as unknown as IRgxNode,
      onSprintSelected,
    });
    chooseOption(container, 1);
    expect(onSprintSelected).toHaveBeenLastCalledWith({ sprintId: "sprint-2" });
    expect(emit).toHaveBeenLastCalledWith("sprintSelectedEvent", {
      sprintId: "sprint-2",
    });
    const clear = container.querySelector<HTMLElement>(
      'button[aria-label="Clear field"]'
    );
    if (!clear) throw new Error("Clear control did not render");
    fireEvent.click(clear);
    expect(onSprintSelected).toHaveBeenLastCalledWith({ sprintId: null });
    expect(emit).toHaveBeenLastCalledWith("sprintSelectedEvent", {
      sprintId: null,
    });
  });

  it("keeps showing selectedSprintId until the host changes it", () => {
    const { container, rerender } = renderSelector({
      selectedSprintId: "sprint-1",
    });
    expect(combobox(container).textContent).toContain("Sprint One");
    chooseOption(container, 1);
    expect(combobox(container).textContent).toContain("Sprint One");
    rerender({ selectedSprintId: "sprint-2" });
    expect(combobox(container).textContent).toContain("Sprint Two");
  });

  it("disables the control while loading or disabled", () => {
    const { container, rerender } = renderSelector({ loading: true });
    expect(combobox(container).getAttribute("aria-disabled")).toBe("true");
    rerender({ loading: false, disabled: true });
    expect(combobox(container).getAttribute("aria-disabled")).toBe("true");
  });

  it("shows the loading status and the no-sprints status and references them from the control", () => {
    const { container, rerender } = renderSelector({ loading: true });
    const control = combobox(container);
    const loading = container.querySelector<HTMLElement>('[role="status"]');
    if (!loading) throw new Error("Loading status did not render");
    expect(loading.textContent).toContain("Catalog loading status");
    expect(loading.getAttribute("aria-live")).toBe("polite");
    expect(control.getAttribute("aria-describedby")).toBe(loading.id);
    rerender({ loading: false, sprints: [] });
    const empty = container.querySelector<HTMLElement>('[role="status"]');
    if (!empty) throw new Error("Empty status did not render");
    expect(empty.textContent).toContain("Catalog empty status");
    expect(control.getAttribute("aria-describedby")).toBe(empty.id);
  });

  it("renders the translated defaults and lets label and placeholder override them", () => {
    const { container, rerender } = renderSelector({ loading: true });
    expect(container.querySelector("label")?.textContent).toContain(
      "Catalog sprint label"
    );
    expect(combobox(container).textContent).toContain("Catalog placeholder");
    expect(container.textContent).toContain("Catalog loading status");
    rerender({
      label: "Custom sprint selector",
      placeholder: "Choose this sprint",
    });
    expect(container.querySelector("label")?.textContent).toContain(
      "Custom sprint selector"
    );
    expect(combobox(container).textContent).toContain("Choose this sprint");
  });

  it("renders DecafSelect with the sprints as options and applies the control slot to its wrapper", () => {
    const { container } = renderSelector();
    expect(container.querySelector("select")).toBeNull();
    const control = combobox(container);
    expect(control.getAttribute("role")).toBe("combobox");
    const wrapper = container.querySelector<HTMLElement>(
      ".dcf-sprint-selector__control"
    );
    if (!wrapper) throw new Error("Control wrapper did not render");
    expect(wrapper.contains(control)).toBe(true);
    const tokens = sprintSelectorTheme.control.split(/\s+/).filter(Boolean);
    expect(tokens.every((token) => wrapper.classList.contains(token))).toBe(
      true
    );
    const label = container.querySelector("label") as HTMLElement;
    expect(tokens.some((token) => label.classList.contains(token))).toBe(false);
    fireEvent.click(control);
    expect(
      Array.from(
        container.querySelectorAll<HTMLElement>('[role="option"]')
      ).map((option) => option.textContent?.trim())
    ).toEqual(["Sprint One", "Sprint Two"]);
  });

  it("toggles the dark palette class through the media service and ignores it when disabled", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderSelector({}, { media });
      const root = () => container.firstElementChild as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
      rerender({ enableDarkMode: false });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);
      rerender({ enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("emits the reference output names through node.emit alongside each callback", () => {
    const onSprintSelected = jest.fn();
    const emit = jest.fn();
    const { container } = renderSelector({
      selectedSprintId: "sprint-1",
      node: { emit } as unknown as IRgxNode,
      onSprintSelected,
    });
    chooseOption(container, 0);
    expect(onSprintSelected).toHaveBeenCalledWith({ sprintId: "sprint-1" });
    expect(emit).toHaveBeenCalledWith("sprintSelectedEvent", {
      sprintId: "sprint-1",
    });
  });

  it("renders under StrictMode and on the server without window", () => {
    const translate = new RgxTranslateService("en", "en");
    const strict = render(
      <StrictMode>
        <RgxServicesProvider translateService={translate}>
          <DecafSprintSelector sprints={sprints} uid="strict-uid" />
        </RgxServicesProvider>
      </StrictMode>
    );
    expect(strict.container.querySelector('[role="combobox"]')).not.toBeNull();
    strict.unmount();

    const originalWindow = (globalThis as unknown as { window?: unknown })
      .window;
    const originalDocument = (globalThis as unknown as { document?: unknown })
      .document;
    let markup = "";
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { document?: unknown }).document;
    try {
      markup = renderToStaticMarkup(
        <RgxServicesProvider translateService={translate}>
          <DecafSprintSelector sprints={sprints} uid="server-uid" />
        </RgxServicesProvider>
      );
    } finally {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
      (globalThis as unknown as { document?: unknown }).document =
        originalDocument;
    }
    expect(markup).toContain("dcf-sprint-selector");
    expect(markup).toContain("Catalog placeholder");
  });

  it("accessibility contract > resolves one visible keyboard focus indicator on the select control only", () => {
    const { container } = renderSelector();
    const control = combobox(container);
    const wrapper = container.querySelector<HTMLElement>(
      ".dcf-sprint-selector__control"
    ) as HTMLElement;
    control.focus();
    expect(control.classList.contains("focus:outline-hidden")).toBe(true);
    expect(control.classList.contains("focus:border-primary-500")).toBe(true);
    expect(control.classList.contains("dark:focus:border-primary-300")).toBe(
      true
    );
    expect(control.classList.contains("focus:ring-3")).toBe(true);
    expect(resolvedFocusOutlines(control)).toHaveLength(0);
    expect(resolvedFocusOutlines(wrapper)).toHaveLength(0);
  });

  it("accessibility contract > associates the visible label with the control and describes it by the status without a dangling id", () => {
    const { container } = renderSelector({ loading: true });
    const control = combobox(container);
    const label = container.querySelector(`label[for="${control.id}"]`);
    expect(label?.textContent).toContain("Catalog sprint label");
    const describedBy = control.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(container.querySelector(`#${describedBy}`)).toBeTruthy();
  });

  it("accessibility contract > exposes the loading text as a polite status", () => {
    const { container } = renderSelector({ loading: true });
    const status = container.querySelector<HTMLElement>('[role="status"]');
    if (!status) throw new Error("Status did not render");
    expect(status.textContent).toContain("Catalog loading status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(combobox(container).getAttribute("aria-disabled")).toBe("true");
  });

  it("accessibility contract > removes aria-describedby when the status text goes away", () => {
    const { container, rerender } = renderSelector({ loading: true });
    const control = combobox(container);
    expect(control.getAttribute("aria-describedby")).toBeTruthy();
    rerender({ loading: false, sprints });
    expect(container.querySelector('[role="status"]')).toBeNull();
    expect(control.hasAttribute("aria-describedby")).toBe(false);
  });

  it("accessibility contract > keeps markup characters in a sprint title literal in the option text", () => {
    const title = "Fix <b>bold</b> & <img src=x onerror=alert(1)> now";
    const { container } = renderSelector({
      sprints: [{ id: "unsafe", title }],
    });
    fireEvent.click(combobox(container));
    const option = container.querySelector<HTMLElement>('[role="option"]');
    expect(option?.textContent).toBe(title);
    expect(option?.querySelector("b, img")).toBeNull();
    expect(container.querySelectorAll("b, img")).toHaveLength(0);
  });

  it("updates the translated defaults when the language changes", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderSelector({ loading: true }, { translate });
    expect(container.querySelector("label")?.textContent).toContain(
      "Catalog sprint label"
    );
    expect(container.textContent).toContain("Catalog loading status");
    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector("label")?.textContent).toContain(
      "Rótulo da sprint"
    );
    expect(container.textContent).toContain("Status de carregamento");
  });
});
