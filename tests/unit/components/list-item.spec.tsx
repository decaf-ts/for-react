/**
 * @module tests/unit/components/list-item.spec
 * @description Proves the `DecafListItem` contract: folder, type-only parity theme, stories,
 * door 6 props, theme override, position resolution and date formatting with language switch,
 * structured/projected branches, row and action events with route navigation and modal
 * children, inline/popover/slide actions with orphan popover teardown, projected content and
 * label sanitization.
 */
import React from "react";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafListItem,
  type DecafListItemProps,
  type IListItemCustomEvent,
} from "../../../src/lib/components/list-item/DecafListItem";
import { listItemTheme } from "../../../src/lib/components/list-item/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const PINNED_COMMIT = "60d5fd9b";
const originalCache = I18nLoader.cache;

/**
 * Transpiles and evaluates a for-angular theme module at the pinned reference commit so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
function loadReference(relativePath: string): Record<string, unknown> {
  const source = execFileSync(
    "git",
    ["-C", REFERENCE, "show", `${PINNED_COMMIT}:${relativePath}`],
    { encoding: "utf8" }
  ).replace(/^import\s+.*;\s*$/gm, "");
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

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderItem(
  props: DecafListItemProps = {},
  services: { translate?: RgxTranslateService; router?: RgxRouterService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const router = services.router ?? new RgxRouterService();
  const current: DecafListItemProps = { ...props };
  const wrap = (next: DecafListItemProps) => (
    <RgxServicesProvider translateService={translate} routerService={router}>
      <DecafListItem {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafListItemProps = {}) => {
    Object.assign(current, next);
    result.rerender(wrap(current));
  };
  return { ...result, rerender, translate, router };
}

function nextFrame(): Promise<void> {
  return new Promise<void>((resolve) =>
    requestAnimationFrame(() => resolve())
  );
}

describe("DecafListItem", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        "component.list_item.actions": "Actions",
        "component.list_item.operations.read": "Read",
        "component.list_item.operations.create": "Create",
        "component.list_item.operations.update": "Update",
        "component.list_item.operations.delete": "Delete",
      },
      pt: {
        ...(originalCache.pt ?? {}),
        "component.list_item.actions": "Ações",
        "component.list_item.operations.read": "Ler",
        "component.list_item.operations.create": "Criar",
        "component.list_item.operations.update": "Atualizar",
        "component.list_item.operations.delete": "Eliminar",
      },
    };
  });

  afterEach(() => {
    window.innerWidth = 1024;
    document
      .querySelectorAll("ion-popover")
      .forEach((element) => element.remove());
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories registration and overrides every slot", () => {
    for (const file of [
      "src/lib/components/list-item/DecafListItem.tsx",
      "src/lib/components/list-item/theme.ts",
      "src/lib/components/list-item/README.md",
      "src/lib/components/list-item/DecafListItem.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/list-item/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((candidate) => /^\s*import\s/.test(candidate))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(themeSource).toContain("IListItemTheme");
    expect(themeSource).toMatch(/as const satisfies/);
    expect(listItemTheme).toEqual(
      loadReference("src/lib/components/list/list-item/theme.ts")[
        "listItemTheme"
      ]
    );
    expect(listItemTheme.base).toBe("dcf-list-item");

    const story = read(
      "src/lib/components/list-item/DecafListItem.stories.tsx"
    );
    for (const name of [
      "Default",
      "ReadNavigation",
      "ModalChild",
      "ReadDisabled",
      "MutableActions",
      "PopoverActions",
      "ProjectedContent",
      "LineVariants",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }

    const componentSource = read(
      "src/lib/components/list-item/DecafListItem.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(componentSource).toContain("ngx-decaf-list-item");
    expect(componentSource).toContain("sanitizeHtmlContent");

    const onClick = jest.fn();
    const result = renderItem(
      {
        item: { uid: 1, title: "Row" },
        onClick,
      },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(result.container.querySelector("ion-item")).toBeTruthy();
    fireEvent.click(result.container.querySelector("ion-item") as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
    result.unmount();

    const strict = render(
      <React.StrictMode>
        <DecafListItem item={{ uid: 2, title: "Strict row" }} />
      </React.StrictMode>
    );
    expect(strict.container.querySelector("ion-item")).toBeTruthy();
    expect(strict.container.textContent).toContain("Strict row");
    strict.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(
        <RgxServicesProvider>
          <DecafListItem item={{ uid: 3, title: "Server row" }} />
        </RgxServicesProvider>
      );
      expect(html).toContain("dcf-item-row");
      expect(html).toContain("Server row");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }

    const themed = renderItem({
      item: { uid: 4, title: "Themed row" },
    });
    expectThemeOverrideRendered({
      theme: listItemTheme,
      rerender: (theme) => themed.rerender({ theme }),
      container: themed.container,
    });
    themed.unmount();
  });

  it("resolves positions from mapper and option formats dates and re-renders on language switch", () => {
    const parsed = renderItem(
      {
        item: { title: "Row title", info: "formatted date" },
        mapper: {
          info: { property: "createdAt", valueParserFn: () => "formatted date" },
        },
        pk: "id",
      },
      { translate: new RgxTranslateService("en", "en") }
    );
    expect(parsed.container.textContent).toContain("formatted date");
    expect(parsed.container.textContent).toContain("Row title");
    parsed.unmount();

    const day = new Date(2026, 11, 4);
    const dated = renderItem(
      {
        model: { createdAt: day, name: "2026-12-04", count: 1796 },
        mapper: { info: "createdAt", title: "name", description: "count" },
        item: { subinfo: day },
        pk: "id",
      },
      { translate: new RgxTranslateService("en", "en") }
    );
    const text = () => dated.container.textContent ?? "";
    expect(text()).toContain("12/04/2026");
    expect(text()).toContain("2026-12-04");
    expect(text()).toContain("1796");
    expect(text()).toContain("12/04/2026");
    act(() => {
      dated.translate.use("pt");
    });
    expect(text()).toContain("04/12/2026");
    expect(text()).not.toContain("12/04/2026");
    expect(text()).toContain("2026-12-04");
    expect(text()).toContain("1796");
    dated.unmount();

    const mapped = renderItem({
      model: { value: "54154144219178", text: "Option label" },
      mapper: { title: "text", uid: "value" },
      item: { value: "54154144219178", text: "Option label" },
      pk: "value",
    });
    expect(mapped.container.textContent).toContain("Option label");
    expect(mapped.container.querySelector('[id="item-54154144219178"]')).toBeTruthy();
    mapped.unmount();

    const nested = renderItem({
      model: { value: "v1", text: "Nested mapper option" },
      mapper: {},
      item: {
        value: "v1",
        text: "Nested mapper option",
        mapper: { title: "text", uid: "value" },
      },
      pk: "value",
    });
    expect(nested.container.textContent).toContain("Nested mapper option");
    expect(nested.container.querySelector('[id="item-v1"]')).toBeTruthy();
    nested.unmount();

    const explicit = renderItem({
      model: { value: "v1", text: "Mapped label" },
      mapper: { title: "text" },
      item: { value: "v1", text: "Mapped label" },
      title: "Explicit title",
      pk: "value",
    });
    expect(explicit.container.textContent).toContain("Explicit title");
    expect(explicit.container.textContent).not.toContain("Mapped label");
    explicit.unmount();

    const option = renderItem({
      option: { title: "Option title", description: "Option description" },
      model: { value: "opt-1" },
      pk: "id",
    });
    expect(option.container.textContent).toContain("Option title");
    expect(option.container.textContent).toContain("Option description");
    expect(option.container.querySelector('[id="item-opt-1"]')).toBeTruthy();
    option.unmount();

    const sameOption = renderItem({
      option: { title: "Same title", description: "Same title" },
      model: { value: "opt-2" },
      pk: "id",
    });
    expect(sameOption.container.textContent).toContain("Same title");
    expect(sameOption.container.querySelector(".dcf-description")).toBeNull();
    sameOption.unmount();

    const structured = renderItem({
      item: { uid: 7, title: "Structured", icon: "pencil" },
      icon: "trash",
      iconSlot: "end",
      lines: "inset",
      isModalChild: true,
      className: "caller-row",
      pk: "id",
    });
    const sliding = structured.container.querySelector("ion-item-sliding");
    expect(sliding).toBeTruthy();
    const item = structured.container.querySelector("ion-item") as HTMLElement;
    expect(item).toBeTruthy();
    expect(item.id).toBe("item-7");
    expect(item.classList.contains("dcf-list-item")).toBe(true);
    expect(item.classList.contains("dcf-lines-inset")).toBe(true);
    expect(item.classList.contains("dcf-modal-child")).toBe(true);
    expect(item.classList.contains("caller-row")).toBe(true);
    expect(item.getAttribute("lines")).toBe("inset");
    expect(structured.container.querySelector(".dcf-icon-container")).toBeNull();
    structured.unmount();

    const endIcon = renderItem({
      item: { uid: 8, title: "End icon", icon: "pencil" },
      iconSlot: "end",
    });
    expect(
      endIcon.container.querySelector(".dcf-icon-container")?.getAttribute("slot")
    ).toBe("end");
    expect(endIcon.container.querySelector("svg.tabler-icon-pencil")).toBeTruthy();
    endIcon.unmount();

    const titledContent = renderItem({
      title: "Field label",
      description: "Should be replaced",
      info: "Should be replaced too",
      content: <span className="projected-marker">Projected row content</span>,
    });
    expect(titledContent.container.querySelector("ion-item")).toBeTruthy();
    expect(
      titledContent.container.querySelector(".projected-marker")
    ).toBeTruthy();
    expect(titledContent.container.querySelector(".dcf-description")).toBeNull();
    expect(titledContent.container.querySelector(".dcf-info")).toBeNull();
    titledContent.unmount();

    const bareContent = renderItem({
      content: <span className="projected-marker">Bare content</span>,
    });
    expect(bareContent.container.querySelector("ion-item")).toBeNull();
    expect(
      bareContent.container.querySelector(".projected-marker")
    ).toBeTruthy();
    bareContent.unmount();

    const bareChildrenView = render(
      <RgxServicesProvider>
        <DecafListItem>
          <span className="projected-marker">Bare children</span>
        </DecafListItem>
      </RgxServicesProvider>
    );
    expect(bareChildrenView.container.querySelector("ion-item")).toBeNull();
    expect(
      bareChildrenView.container.querySelector(".projected-marker")
    ).toBeTruthy();
    bareChildrenView.unmount();

    const empty = renderItem({});
    expect(empty.container.querySelector("ion-item")).toBeNull();
    expect(empty.container.innerHTML).toBe("");
    empty.unmount();

    const triple = render(
      <RgxServicesProvider>
        <>
          <DecafListItem
            item={{ uid: 1, title: "One" }}
            operations={[OperationKeys.UPDATE]}
          />
          <DecafListItem
            item={{ uid: 2, title: "Two" }}
            operations={[OperationKeys.UPDATE]}
          />
          <DecafListItem
            item={{ uid: 3, title: "Three" }}
            operations={[OperationKeys.UPDATE]}
          />
        </>
      </RgxServicesProvider>
    );
    const ids = Array.from(
      triple.container.querySelectorAll("[id]"),
      (element) => element.id
    );
    expect(ids.length).toBe(new Set(ids).size);
    expect(triple.container.querySelectorAll(".dcf-actions").length).toBe(3);
    triple.unmount();
  });

  it("emits row actions navigates when routed and keeps modal children emitting", async () => {
    const emitted: IListItemCustomEvent[] = [];
    const broadcast = jest.fn();
    window.addEventListener("ListItemClickEvent", broadcast);
    try {
      const clickable = renderItem({
        item: { uid: 7, title: "Clickable" },
        pk: "id",
        operations: [OperationKeys.READ],
        onClick: (event) => emitted.push(event),
      });
      fireEvent.click(clickable.container.querySelector("ion-item") as HTMLElement);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toMatchObject({
        action: OperationKeys.READ,
        data: 7,
        pk: "id",
        name: "ClickEvent",
        component: "ngx-decaf-list-item",
      });
      expect(emitted[0].target).toBeTruthy();
      expect(broadcast).toHaveBeenCalledTimes(1);
      clickable.unmount();

      const disabled = jest.fn();
      const readDisabled = renderItem({
        item: { uid: 7, title: "Create only" },
        pk: "id",
        operations: [OperationKeys.CREATE],
        onClick: disabled,
      });
      fireEvent.click(
        readDisabled.container.querySelector("ion-item") as HTMLElement
      );
      expect(disabled).not.toHaveBeenCalled();
      readDisabled.unmount();

      const router = new RgxRouterService();
      const navigate = jest.spyOn(router, "navigate").mockResolvedValue(true);
      const routed = jest.fn();
      const navigating = renderItem(
        {
          item: { uid: 7, title: "Navigating" },
          pk: "id",
          operations: [OperationKeys.READ],
          route: "product",
          onClick: routed,
        },
        { router }
      );
      fireEvent.click(navigating.container.querySelector("ion-item") as HTMLElement);
      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith("/product/read/7")
      );
      expect(routed).not.toHaveBeenCalled();
      navigating.unmount();

      navigate.mockClear();
      const modalEmitted: IListItemCustomEvent[] = [];
      const modal = renderItem(
        {
          item: { uid: 7, title: "Modal child" },
          pk: "id",
          operations: [OperationKeys.READ],
          route: "product",
          isModalChild: true,
          onClick: (event) => modalEmitted.push(event),
        },
        { router }
      );
      fireEvent.click(modal.container.querySelector("ion-item") as HTMLElement);
      expect(navigate).not.toHaveBeenCalled();
      expect(modalEmitted).toHaveLength(1);
      modal.unmount();

      navigate.mockClear();
      const emitForced: IListItemCustomEvent[] = [];
      const forced = renderItem(
        {
          item: { uid: 7, title: "Forced emit" },
          pk: "id",
          operations: [OperationKeys.READ],
          route: "product",
          emitEvent: true,
          onClick: (event) => emitForced.push(event),
        },
        { router }
      );
      fireEvent.click(forced.container.querySelector("ion-item") as HTMLElement);
      expect(navigate).not.toHaveBeenCalled();
      expect(emitForced).toHaveLength(1);
      forced.unmount();

      const emptyOnClick = jest.fn();
      const emptyUid = renderItem({
        item: { title: "No identity" },
        pk: "id",
        uid: "",
        operations: [OperationKeys.READ],
        onClick: emptyOnClick,
      });
      fireEvent.click(emptyUid.container.querySelector("ion-item") as HTMLElement);
      expect(emptyOnClick).not.toHaveBeenCalled();
      emptyUid.unmount();

      const actionEvents: IListItemCustomEvent[] = [];
      const inline = renderItem({
        item: { uid: 7, title: "Mutable" },
        pk: "id",
        operations: [
          OperationKeys.READ,
          OperationKeys.UPDATE,
          OperationKeys.DELETE,
        ],
        onClick: (event) => actionEvents.push(event),
      });
      const update = inline.container.querySelector(
        'button[aria-label="Update"]'
      ) as HTMLButtonElement;
      const remove = inline.container.querySelector(
        'button[aria-label="Delete"]'
      ) as HTMLButtonElement;
      expect(update).toBeTruthy();
      expect(remove).toBeTruthy();
      fireEvent.click(remove);
      expect(actionEvents).toHaveLength(1);
      expect(actionEvents[0]).toMatchObject({
        action: OperationKeys.DELETE,
        data: 7,
        pk: "id",
        component: "ngx-decaf-list-item",
      });
      inline.unmount();
    } finally {
      window.removeEventListener("ListItemClickEvent", broadcast);
    }
  });

  it("renders inline popover and slide actions and tears down orphan popovers", async () => {
    const emitted: IListItemCustomEvent[] = [];
    const popoverView = renderItem({
      item: { uid: 7, title: "Popover actions" },
      pk: "id",
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      actions: "popover",
      onClick: (event) => emitted.push(event),
    });
    const dots = popoverView.container.querySelector(
      '.dcf-actions button[aria-label="Actions"]'
    ) as HTMLButtonElement;
    expect(dots).toBeTruthy();
    expect(
      popoverView.container.querySelector(".dcf-actions-inline")
    ).toBeNull();
    fireEvent.click(dots);
    const popover = document.querySelector("ion-popover") as HTMLElement & {
      isOpen?: boolean;
      dismiss: () => Promise<boolean>;
      present: () => Promise<void>;
    };
    expect(popover).toBeTruthy();
    await waitFor(() =>
      expect(
        popover.getAttribute("is-open") === "true" || popover.isOpen === true
      ).toBe(true)
    );
    act(() => {
      popover.dispatchEvent(new CustomEvent("ionMount"));
    });
    await waitFor(() =>
      expect(popover.querySelector("h4")?.textContent).toBe("Actions")
    );
    const menuItems = Array.from(
      popover.querySelectorAll("ion-item")
    ) as HTMLElement[];
    expect(menuItems.length).toBe(2);
    fireEvent.click(menuItems[1]);
    await waitFor(() => expect(emitted).toHaveLength(1));
    expect(emitted[0]).toMatchObject({
      action: OperationKeys.DELETE,
      data: 7,
    });
    popoverView.unmount();

    const openTeardown = renderItem({
      item: { uid: 8, title: "Popover teardown" },
      pk: "id",
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      actions: "popover",
    });
    fireEvent.click(
      openTeardown.container.querySelector(
        '.dcf-actions button[aria-label="Actions"]'
      ) as HTMLButtonElement
    );
    const presented = document.querySelector("ion-popover") as HTMLElement & {
      present: () => Promise<void>;
    };
    expect(presented).toBeTruthy();
    openTeardown.unmount();
    await nextFrame();
    expect(presented.isConnected).toBe(false);
    await expect(presented.present()).resolves.toBeUndefined();
    expect(document.querySelector("body > ion-popover")).toBeNull();
    const probe = document.createElement("button");
    document.body.appendChild(probe);
    probe.focus();
    expect(document.activeElement).toBe(probe);
    probe.remove();

    const openingTeardown = renderItem({
      item: { uid: 9, title: "Popover opening teardown" },
      pk: "id",
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      actions: "popover",
    });
    fireEvent.click(
      openingTeardown.container.querySelector(
        '.dcf-actions button[aria-label="Actions"]'
      ) as HTMLButtonElement
    );
    const opening = document.querySelector("ion-popover") as HTMLElement;
    expect(opening).toBeTruthy();
    openingTeardown.unmount();
    await nextFrame();
    await nextFrame();
    expect(document.querySelector("body > ion-popover")).toBeNull();
    expect(opening.isConnected).toBe(false);

    const sameTick = renderItem({
      item: { uid: 10, title: "Popover same-tick teardown" },
      pk: "id",
      operations: [
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      actions: "popover",
    });
    fireEvent.click(
      sameTick.container.querySelector(
        '.dcf-actions button[aria-label="Actions"]'
      ) as HTMLButtonElement
    );
    const sameTickPopover = document.querySelector("ion-popover") as HTMLElement;
    expect(sameTickPopover).toBeTruthy();
    sameTick.unmount();
    await nextFrame();
    await nextFrame();
    expect(sameTickPopover.isConnected).toBe(false);

    Object.defineProperty(window, "innerWidth", {
      value: 400,
      configurable: true,
      writable: true,
    });
    try {
      const slides = renderItem({
        item: { uid: 7, title: "Slide me" },
        pk: "id",
        operations: [
          OperationKeys.READ,
          OperationKeys.UPDATE,
          OperationKeys.DELETE,
        ],
      });
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      const options = Array.from(
        slides.container.querySelectorAll("ion-item-option")
      ) as HTMLElement[];
      expect(options.length).toBeGreaterThanOrEqual(2);
      for (const option of options) {
        expect((option.getAttribute("aria-label") ?? "").length).toBeGreaterThan(0);
      }
      slides.unmount();

      const readonly = renderItem({
        item: { uid: 7, title: "Read only" },
        pk: "id",
        operations: [OperationKeys.READ],
      });
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      expect(readonly.container.querySelector("ion-item-options")).toBeNull();
      readonly.unmount();
    } finally {
      Object.defineProperty(window, "innerWidth", {
        value: 1024,
        configurable: true,
        writable: true,
      });
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
    }
  });

  it("renders projected content and sanitizes title markup", () => {
    const hostileTitle =
      '<b>Safe</b><img src=x onerror="window.__listItemTitlePwned=true">';
    (window as unknown as { __listItemTitlePwned?: boolean }).__listItemTitlePwned =
      false;
    const titleView = renderItem({
      item: { uid: 1, title: hostileTitle },
    });
    const label = titleView.container.querySelector("ion-label") as HTMLElement;
    expect(label).toBeTruthy();
    expect(label.querySelector("b")?.textContent).toBe("Safe");
    expect(label.querySelector("script")).toBeNull();
    expect(label.querySelector("[onerror]")).toBeNull();
    expect(label.querySelector("[onload]")).toBeNull();
    expect(label.innerHTML).not.toContain("onerror");
    expect(
      (window as unknown as { __listItemTitlePwned?: boolean })
        .__listItemTitlePwned
    ).toBeFalsy();
    titleView.unmount();

    I18nLoader.cache = {
      ...I18nLoader.cache,
      en: {
        ...(I18nLoader.cache.en ?? {}),
        "component.list_item.hostile_title":
          '<b>Translated</b><img src=x onerror="window.__listItemTitlePwned=true">',
      },
    };
    const translatedView = renderItem(
      {
        item: { uid: 2, title: "component.list_item.hostile_title" },
        translatable: true,
      },
      { translate: new RgxTranslateService("en", "en") }
    );
    const translatedLabel = translatedView.container.querySelector(
      "ion-label"
    ) as HTMLElement;
    expect(translatedLabel.querySelector("b")?.textContent).toBe("Translated");
    expect(translatedLabel.querySelector("script")).toBeNull();
    expect(translatedLabel.querySelector("[onerror]")).toBeNull();
    expect(translatedLabel.innerHTML).not.toContain("onerror");
    translatedView.unmount();

    const hostileDescription = '<img src=x onerror="window.__listItemTitlePwned=true">';
    const labelsView = renderItem({
      item: {
        uid: 3,
        title: "Labels",
        description: hostileDescription,
        info: hostileDescription,
        subinfo: hostileDescription,
      },
    });
    expect(labelsView.container.querySelector("img")).toBeNull();
    expect(labelsView.container.querySelector("[onerror]")).toBeNull();
    expect(labelsView.container.textContent).toContain(hostileDescription);
    labelsView.unmount();

    const bare = render(
      <RgxServicesProvider>
        <DecafListItem>
          <span className="projected-marker">Projected row content</span>
        </DecafListItem>
      </RgxServicesProvider>
    );
    expect(bare.container.querySelector("ion-item")).toBeNull();
    expect(bare.container.querySelector(".projected-marker")).toBeTruthy();
    expect(bare.container.textContent).toContain("Projected row content");
    bare.unmount();

    const titled = renderItem({
      title: "Field label",
      content: <span className="projected-marker">Projected row content</span>,
    });
    expect(titled.container.querySelector("ion-item")).toBeTruthy();
    expect(titled.container.querySelector(".projected-marker")).toBeTruthy();
    titled.unmount();

    const contentOnly = renderItem({
      content: <span className="projected-marker">Projected row content</span>,
    });
    expect(contentOnly.container.querySelector("ion-item")).toBeNull();
    expect(contentOnly.container.querySelector(".projected-marker")).toBeTruthy();
    contentOnly.unmount();
  });
});
