/**
 * @module tests/unit/components/add-properties.spec
 * @description Proves the `DecafAddProperties` contract: folder/theme/story surface, kit
 * composition with zero raw controls, drafts and delete tombstones, add/discard flow,
 * labels/ids/accessible names in both locales, focus management and live-region
 * announcements, token-derived control boxes, axe in light and dark and the theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import axe from "axe-core";
import { act, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { buttonTheme } from "../../../src/lib/components/button/theme";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import {
  DecafAddProperties,
  type DecafAddPropertiesProps,
} from "../../../src/lib/components/add-properties/DecafAddProperties";
import {
  addPropertiesTheme,
  type IAddPropertiesTheme,
} from "../../../src/lib/components/add-properties/theme";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function renderAddProperties(
  props: DecafAddPropertiesProps = {},
  services: { translate?: RgxTranslateService; media?: RgxMediaService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const wrap = (next: DecafAddPropertiesProps) => (
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafAddProperties {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafAddPropertiesProps) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function typeInto(input: HTMLInputElement, value: string): void {
  fireEvent.change(input, { target: { value } });
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-add-properties-key]")
  );
}

function rowOf(container: HTMLElement, key: string): HTMLElement {
  const found = rowsOf(container).find(
    (candidate) => candidate.getAttribute("data-add-properties-key") === key
  );
  if (!found) throw new Error(`row not found: ${key}`);
  return found;
}

function addRowOf(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>(
    "[data-add-properties-add-row]"
  ) as HTMLElement;
}

function inputsOf(scope: HTMLElement): HTMLInputElement[] {
  return Array.from(scope.querySelectorAll<HTMLInputElement>("input"));
}

function rowValueInput(scope: HTMLElement): HTMLInputElement {
  return scope.querySelector<HTMLInputElement>(
    "[data-add-properties-value] input"
  ) as HTMLInputElement;
}

function actionButton(
  scope: HTMLElement,
  action: string
): HTMLButtonElement | null {
  return scope.querySelector<HTMLButtonElement>(
    `[data-add-properties-action="${action}"] button`
  );
}

function addInputs(container: HTMLElement): HTMLInputElement[] {
  return inputsOf(addRowOf(container));
}

function addButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    addRowOf(container).querySelectorAll<HTMLButtonElement>(
      "[data-add-properties-action] button"
    )
  );
}

function resolveKey(catalog: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

async function runAxe(target: HTMLElement): Promise<void> {
  const results = await axe.run(target, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    },
    rules: { "color-contrast": { enabled: false } },
  });
  const serious = results.violations
    .filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical"
    )
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target),
    }));
  expect(serious).toEqual([]);
}

describe("DecafAddProperties", () => {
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

  it("ships its folder theme and registration", () => {
    for (const file of [
      "src/lib/components/add-properties/DecafAddProperties.tsx",
      "src/lib/components/add-properties/theme.ts",
      "src/lib/components/add-properties/README.md",
      "src/lib/components/add-properties/DecafAddProperties.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/add-properties/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((entry) => /^\s*import\s/.test(entry))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(addPropertiesTheme).toEqual({
      root: "dcf-add-properties flex flex-col gap-3",
      row: "dcf-add-properties-row flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-end dark:border-gray-700 dark:bg-white/[0.03]",
      field: "flex min-w-0 flex-1 flex-col gap-1",
      actions: "dcf-add-properties-actions flex shrink-0 items-center gap-1",
      addRow:
        "dcf-add-properties-add flex flex-col gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3 sm:flex-row sm:items-end dark:border-gray-700 dark:bg-white/[0.03]",
    });
    for (const removed of ["label", "input", "saveButton", "removeButton"]) {
      expect([removed, removed in addPropertiesTheme]).toEqual([removed, false]);
    }
    expect(addPropertiesTheme.root).toBe("dcf-add-properties flex flex-col gap-3");
    expect(themeSource).toContain("IAddPropertiesTheme");
    const story = read(
      "src/lib/components/add-properties/DecafAddProperties.stories.tsx"
    );
    for (const name of [
      "Default",
      "ReadonlyProperties",
      "Empty",
      "AddProperty",
      "DiscardDraft",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }
    const componentSource = read(
      "src/lib/components/add-properties/DecafAddProperties.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    const nodeEmit = jest.fn();
    const node = { emit: nodeEmit } as unknown as IRgxNode;
    const onObjectBuild = jest.fn();
    const onLocaleChange = jest.fn();
    const onRefreshingChange = jest.fn();
    const onListen = jest.fn();
    const { container } = renderAddProperties({
      node,
      inputObject: { name: "Alice" },
      readonlyProperties: [],
      className: "extra-root",
      enableDarkMode: true,
      uid: "properties-editor",
      locale: "",
      refreshing: false,
      theme: undefined,
      onObjectBuild,
      onLocaleChange,
      onRefreshingChange,
      onListen,
    });
    const root = container.querySelector(".dcf-add-properties") as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.id).toBe("properties-editor");
    expect(root.classList.contains("extra-root")).toBe(true);

    typeInto(addInputs(container)[0], "age");
    typeInto(addInputs(container)[1], "30");
    fireEvent.click((actionButton(addRowOf(container), "add") as HTMLButtonElement));
    expect(onObjectBuild).toHaveBeenCalledTimes(1);
    expect(onObjectBuild).toHaveBeenCalledWith({ name: "Alice", age: "30" });
    expect(nodeEmit).toHaveBeenCalledWith("objectBuildEvent", {
      name: "Alice",
      age: "30",
    });
  });

  it("composes the four input fields and four round actions without raw controls", () => {
    const source = read(
      "src/lib/components/add-properties/DecafAddProperties.tsx"
    );
    expect(source).not.toMatch(/<(input|button)\b/);
    // Five DecafInputField tags cover the four field positions: the row value field has the
    // read-only and the editable branch side by side in the markup.
    expect((source.match(/<DecafInputField\b/g) ?? []).length).toBe(5);
    expect((source.match(/<DecafButton\b/g) ?? []).length).toBe(4);
    expect((source.match(/shape="round"/g) ?? []).length).toBe(4);
    expect((source.match(/fill="clear"/g) ?? []).length).toBe(4);
    expect((source.match(/isReadonly\(propName\)/g) ?? []).length).toBe(2);

    const { container } = renderAddProperties({
      inputObject: { name: "Alice" },
    });
    typeInto(addInputs(container)[0], "age");

    expect(container.querySelectorAll("input")).toHaveLength(3);
    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons).toHaveLength(4);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("button");
      expect(button.classList.contains("rounded-full")).toBe(true);
      expect(button.classList.contains("w-(--dcf-control-height)")).toBe(true);
      expect(button.classList.contains("h-(--dcf-control-height)")).toBe(true);
      expect(button.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    }
    const saveButton = actionButton(
      rowOf(container, "name"),
      "save"
    ) as HTMLButtonElement;
    const deleteButton = actionButton(
      rowOf(container, "name"),
      "delete"
    ) as HTMLButtonElement;
    const addButton = actionButton(
      addRowOf(container),
      "add"
    ) as HTMLButtonElement;
    const discardButton = actionButton(
      addRowOf(container),
      "discard"
    ) as HTMLButtonElement;
    for (const token of buttonTheme.color.success.clear.split(/\s+/)) {
      expect(saveButton.classList.contains(token)).toBe(true);
      expect(addButton.classList.contains(token)).toBe(true);
    }
    for (const token of buttonTheme.color.error.clear.split(/\s+/)) {
      expect(deleteButton.classList.contains(token)).toBe(true);
      expect(discardButton.classList.contains(token)).toBe(true);
    }

    const readonlyEmit = jest.fn();
    const readonlyRender = renderAddProperties({
      inputObject: { a: "1", editable: "2" },
      readonlyProperties: ["a"],
      onObjectBuild: readonlyEmit,
    });
    const readonlyRow = rowOf(readonlyRender.container, "a");
    expect(inputsOf(readonlyRow)).toHaveLength(0);
    expect(readonlyRow.textContent).toContain("a");
    expect(readonlyRow.textContent).toContain("1");
    expect(
      (
        actionButton(readonlyRow, "save") as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(
      (
        actionButton(readonlyRow, "delete") as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(inputsOf(rowOf(readonlyRender.container, "editable"))).toHaveLength(
      1
    );
    expect(
      (
        actionButton(
          rowOf(readonlyRender.container, "editable"),
          "save"
        ) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    fireEvent.click(actionButton(readonlyRow, "save") as HTMLButtonElement);
    fireEvent.click(actionButton(readonlyRow, "delete") as HTMLButtonElement);
    expect(readonlyEmit).not.toHaveBeenCalled();
  });

  it("commits row drafts and tombstones deleted inherited keys", () => {
    const nodeEmit = jest.fn();
    const node = { emit: nodeEmit } as unknown as IRgxNode;
    const onObjectBuild = jest.fn();
    const { container } = renderAddProperties({
      node,
      inputObject: { name: "Alice", role: "user" },
      onObjectBuild,
    });

    typeInto(rowValueInput(rowOf(container, "name")), "Bob");
    expect(rowValueInput(rowOf(container, "name")).value).toBe("Bob");
    expect(onObjectBuild).not.toHaveBeenCalled();

    fireEvent.click((actionButton(rowOf(container, "name"), "save") as HTMLButtonElement));
    expect(onObjectBuild).toHaveBeenCalledTimes(1);
    expect(onObjectBuild).toHaveBeenLastCalledWith({
      name: "Bob",
      role: "user",
    });
    expect(Object.keys(onObjectBuild.mock.calls[0][0])).toEqual([
      "name",
      "role",
    ]);
    expect(nodeEmit).toHaveBeenCalledWith("objectBuildEvent", {
      name: "Bob",
      role: "user",
    });
    expect(rowValueInput(rowOf(container, "name")).value).toBe("Bob");

    typeInto(rowValueInput(rowOf(container, "role")), "admin");
    fireEvent.click((actionButton(rowOf(container, "role"), "save") as HTMLButtonElement));
    expect(onObjectBuild).toHaveBeenLastCalledWith({
      name: "Bob",
      role: "admin",
    });
    expect(rowValueInput(rowOf(container, "name")).value).toBe("Bob");

    onObjectBuild.mockClear();
    nodeEmit.mockClear();
    const deleting = renderAddProperties({
      node,
      inputObject: { a: "1", b: "2" },
      onObjectBuild,
    });
    fireEvent.click((actionButton(rowOf(deleting.container, "a"), "delete") as HTMLButtonElement));
    expect(onObjectBuild).toHaveBeenCalledTimes(1);
    expect(onObjectBuild).toHaveBeenLastCalledWith({ b: "2" });
    expect(nodeEmit).toHaveBeenCalledWith("objectBuildEvent", { b: "2" });
    expect(rowsOf(deleting.container)).toHaveLength(1);
    expect(rowValueInput(rowOf(deleting.container, "b")).value).toBe("2");

    typeInto(addInputs(deleting.container)[0], "c");
    typeInto(addInputs(deleting.container)[1], "3");
    fireEvent.click((actionButton(addRowOf(deleting.container), "add") as HTMLButtonElement));
    expect(
      rowsOf(deleting.container).map((row) =>
        row.getAttribute("data-add-properties-key")
      )
    ).toEqual(["b", "c"]);

    typeInto(addInputs(deleting.container)[0], "a");
    typeInto(addInputs(deleting.container)[1], "9");
    fireEvent.click((actionButton(addRowOf(deleting.container), "add") as HTMLButtonElement));
    const keys = rowsOf(deleting.container).map((row) =>
      row.getAttribute("data-add-properties-key")
    );
    expect(keys.sort()).toEqual(["a", "b", "c"]);
    expect(rowValueInput(rowOf(deleting.container, "a")).value).toBe("9");
  });

  it("adds and discards the new property row clearing typed values", () => {
    const onObjectBuild = jest.fn();
    const { container } = renderAddProperties({
      inputObject: { name: "Alice" },
      onObjectBuild,
    });

    expect(addButtons(container)).toHaveLength(0);
    typeInto(addInputs(container)[0], "age");
    typeInto(addInputs(container)[1], "30");
    expect(addButtons(container)).toHaveLength(2);

    fireEvent.click((addButtons(container)[0] as HTMLButtonElement));
    expect(onObjectBuild).toHaveBeenCalledTimes(1);
    expect(onObjectBuild).toHaveBeenLastCalledWith({
      name: "Alice",
      age: "30",
    });
    expect(rowsOf(container)).toHaveLength(2);
    expect(addButtons(container)).toHaveLength(0);
    expect(addInputs(container).map((input) => input.value)).toEqual(["", ""]);

    typeInto(addInputs(container)[0], "temp");
    typeInto(addInputs(container)[1], "value");
    expect(addButtons(container)).toHaveLength(2);
    fireEvent.click((addButtons(container)[1] as HTMLButtonElement));
    expect(addButtons(container)).toHaveLength(0);
    expect(addInputs(container).map((input) => input.value)).toEqual(["", ""]);
    expect(rowsOf(container)).toHaveLength(2);
    expect(onObjectBuild).toHaveBeenCalledTimes(1);

    typeInto(addInputs(container)[0], "alpha");
    expect(addButtons(container)).toHaveLength(2);
    act(() => {
      fireEvent.change(addInputs(container)[1], { target: { value: "1" } });
      fireEvent.click((addButtons(container)[0] as HTMLButtonElement));
    });
    expect(onObjectBuild).toHaveBeenLastCalledWith({
      name: "Alice",
      age: "30",
      alpha: "1",
    });
    expect(addInputs(container).map((input) => input.value)).toEqual(["", ""]);

    typeInto(addInputs(container)[0], "beta");
    expect(addButtons(container)).toHaveLength(2);
    act(() => {
      fireEvent.change(addInputs(container)[1], { target: { value: "x" } });
      fireEvent.click((addButtons(container)[1] as HTMLButtonElement));
    });
    expect(addInputs(container).map((input) => input.value)).toEqual(["", ""]);
    expect(addButtons(container)).toHaveLength(0);
  });

  it("renders labels ids and unique accessible names in both locales", () => {
    const { container, translate } = renderAddProperties({
      inputObject: { name: "Alice", role: "admin" },
      readonlyProperties: ["name"],
    });
    typeInto(addInputs(container)[0], "age");

    const editable = Array.from(
      container.querySelectorAll<HTMLInputElement>("input")
    );
    expect(editable).toHaveLength(3);
    const labels = Array.from(
      container.querySelectorAll<HTMLLabelElement>("label[for]")
    );
    const labelText = new Map(
      labels.map((label) => [
        label.getAttribute("for"),
        label.textContent?.trim() ?? "",
      ])
    );
    for (const input of editable) {
      expect([input.id, Boolean(input.id)]).toEqual([input.id, true]);
      expect(labelText.get(input.id)).toBeTruthy();
    }
    expect(editable.map((input) => labelText.get(input.id))).toEqual([
      "Prop value",
      "New Prop name",
      "New Prop value",
    ]);

    const readonlyRow = rowOf(container, "name");
    expect(inputsOf(readonlyRow)).toHaveLength(0);
    const captions = Array.from(readonlyRow.querySelectorAll("label")).filter(
      (label) => !label.hasAttribute("for")
    );
    expect(captions.map((label) => label.textContent?.trim())).toEqual([
      "Prop name",
      "Prop value",
    ]);
    expect(captions[0].classList.contains("mb-1.5")).toBe(true);

    const ids = Array.from(
      container.querySelectorAll<HTMLElement>("[id]")
    ).map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    const idSet = new Set(ids);
    for (const label of labels) {
      expect(idSet.has(label.getAttribute("for") as string)).toBe(true);
    }
    for (const refAttr of ["aria-describedby", "aria-labelledby"]) {
      for (const element of Array.from(
        container.querySelectorAll(`[${refAttr}]`)
      )) {
        for (const ref of (element.getAttribute(refAttr) ?? "")
          .split(/\s+/)
          .filter(Boolean)) {
          expect(idSet.has(ref)).toBe(true);
        }
      }
    }
    for (const row of rowsOf(container)) {
      expect(row.hasAttribute("id")).toBe(false);
    }

    const nameOf = (scope: HTMLElement, action: string): string | null =>
      actionButton(scope, action)?.getAttribute("aria-label") ?? null;
    expect(nameOf(rowOf(container, "name"), "save")).toBe(
      "Save property name"
    );
    expect(nameOf(rowOf(container, "name"), "delete")).toBe(
      "Delete property name"
    );
    expect(nameOf(rowOf(container, "role"), "save")).toBe(
      "Save property role"
    );
    expect(nameOf(rowOf(container, "role"), "delete")).toBe(
      "Delete property role"
    );
    expect(nameOf(addRowOf(container), "add")).toBe("Add property age");
    expect(nameOf(addRowOf(container), "discard")).toBe(
      "Discard new property age"
    );

    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons).toHaveLength(6);
    const names = buttons.map(
      (button) => button.getAttribute("aria-label") ?? ""
    );
    for (const name of names) expect(name.trim()).toBeTruthy();
    expect(new Set(names).size).toBe(names.length);
    for (const button of buttons) {
      expect(button.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    }

    act(() => {
      translate.use("pt");
    });
    expect(nameOf(rowOf(container, "role"), "save")).toBe(
      "Salvar propriedade role"
    );
    expect(nameOf(rowOf(container, "role"), "delete")).toBe(
      "Excluir propriedade role"
    );
    expect(nameOf(addRowOf(container), "add")).toBe("Adicionar propriedade age");
    expect(nameOf(addRowOf(container), "discard")).toBe(
      "Descartar nova propriedade age"
    );

    const componentSource = read(
      "src/lib/components/add-properties/DecafAddProperties.tsx"
    );
    const keys = new Set(
      [
        ...componentSource.matchAll(
          /component\.add_properties\.[\w.]+/g
        ),
      ]
        .map(([key]) => key)
        .filter((key) => !key.endsWith("."))
    );
    expect(keys.size).toBeGreaterThan(0);
    for (const key of keys) {
      const english = resolveKey(en, key);
      const portuguese = resolveKey(pt, key);
      expect(typeof english).toBe("string");
      expect(typeof portuguese).toBe("string");
      expect((english as string).trim().length).toBeGreaterThan(0);
      expect((portuguese as string).trim().length).toBeGreaterThan(0);
    }
  });

  it("moves focus and announces add and delete through the live region", async () => {
    const { container } = renderAddProperties({
      inputObject: { a: "1", b: "2", c: "3" },
    });
    const region = container.querySelector<HTMLElement>(
      '[aria-live="polite"]'
    ) as HTMLElement;
    expect(region).toBeTruthy();
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.getAttribute("role")).toBe("status");
    expect(region.classList.contains("sr-only")).toBe(true);
    expect(region.textContent?.trim()).toBe("");

    fireEvent.click((actionButton(rowOf(container, "b"), "delete") as HTMLButtonElement));
    expect(region.textContent?.trim()).toBe("");
    await settle();
    expect(region.textContent?.trim()).toBe("Property b removed");
    expect(document.activeElement).toBe(
      actionButton(rowOf(container, "c"), "delete")
    );

    fireEvent.click((actionButton(rowOf(container, "c"), "delete") as HTMLButtonElement));
    await settle();
    expect(region.textContent?.trim()).toBe("Property c removed");
    expect(document.activeElement).toBe(
      actionButton(rowOf(container, "a"), "delete")
    );

    fireEvent.click((actionButton(rowOf(container, "a"), "delete") as HTMLButtonElement));
    await settle();
    expect(region.textContent?.trim()).toBe("Property a removed");
    expect(document.activeElement).toBe(
      addRowOf(container).querySelector("[data-add-properties-new-key] input")
    );

    typeInto(addInputs(container)[0], "x");
    typeInto(addInputs(container)[1], "9");
    fireEvent.click((addButtons(container)[0] as HTMLButtonElement));
    expect(region.textContent?.trim()).toBe("");
    await settle();
    expect(region.textContent?.trim()).toBe("Property x added");
    expect(document.activeElement).toBe(
      rowValueInput(rowOf(container, "x"))
    );

    typeInto(addInputs(container)[0], "x");
    typeInto(addInputs(container)[1], "10");
    fireEvent.click((addButtons(container)[0] as HTMLButtonElement));
    expect(region.textContent?.trim()).toBe("");
    await settle();
    expect(region.textContent?.trim()).toBe("Property x added");

    const skipped = renderAddProperties({
      inputObject: { a: "1", b: "2", c: "3" },
      readonlyProperties: ["b"],
    });
    const delA = actionButton(
      rowOf(skipped.container, "a"),
      "delete"
    ) as HTMLButtonElement;
    delA.focus();
    fireEvent.click(delA);
    await settle();
    expect(document.activeElement).toBe(
      actionButton(rowOf(skipped.container, "c"), "delete")
    );
    fireEvent.click((actionButton(rowOf(skipped.container, "c"), "delete") as HTMLButtonElement));
    await settle();
    expect(document.activeElement).toBe(
      addRowOf(skipped.container).querySelector(
        "[data-add-properties-new-key] input"
      )
    );
    skipped.unmount();

    const previous = renderAddProperties({
      inputObject: { a: "1", b: "2", c: "3" },
      readonlyProperties: ["b"],
    });
    fireEvent.click((actionButton(rowOf(previous.container, "c"), "delete") as HTMLButtonElement));
    await settle();
    expect(document.activeElement).toBe(
      actionButton(rowOf(previous.container, "a"), "delete")
    );
    previous.unmount();

    const collision = renderAddProperties({
      inputObject: { name: "Alice" },
      readonlyProperties: ["name"],
    });
    typeInto(addInputs(collision.container)[0], "name");
    typeInto(addInputs(collision.container)[1], "Bob");
    fireEvent.click((addButtons(collision.container)[0] as HTMLButtonElement));
    await settle();
    expect(document.activeElement).toBe(
      addRowOf(collision.container).querySelector(
        "[data-add-properties-new-key] input"
      )
    );
    collision.unmount();

    const discarding = renderAddProperties({ inputObject: {} });
    typeInto(addInputs(discarding.container)[0], "temp");
    const discard = addButtons(discarding.container)[1] as HTMLButtonElement;
    discard.focus();
    fireEvent.click(discard);
    expect(document.activeElement).toBe(
      addRowOf(discarding.container).querySelector(
        "[data-add-properties-new-key] input"
      )
    );
    discarding.unmount();
  });

  it("derives control boxes from the token passes axe and overrides every theme slot", async () => {
    const onObjectBuild = jest.fn();
    const rendered = renderAddProperties({
      inputObject: { name: "Alice" },
      onObjectBuild,
    });
    typeInto(addInputs(rendered.container)[0], "age");

    const inputs = Array.from(
      rendered.container.querySelectorAll<HTMLInputElement>("input")
    );
    expect(inputs.length).toBeGreaterThanOrEqual(2);
    for (const input of inputs) {
      expect(input.classList.contains("h-(--dcf-control-height)")).toBe(true);
      expect(input.closest(".dcf-touch-target")).toBeNull();
    }
    const buttons = Array.from(
      rendered.container.querySelectorAll<HTMLButtonElement>(
        "[data-add-properties-action] button"
      )
    );
    expect(buttons).toHaveLength(4);
    for (const button of buttons) {
      expect(button.classList.contains("rounded-full")).toBe(true);
      expect(button.classList.contains("w-(--dcf-control-height)")).toBe(true);
      expect(button.classList.contains("h-(--dcf-control-height)")).toBe(true);
      expect(button.closest(".dcf-touch-target")).toBeNull();
    }
    expect(
      rendered.container.querySelectorAll(".dcf-touch-target")
    ).toHaveLength(0);
    expect(
      read("src/lib/components/add-properties/DecafAddProperties.tsx")
    ).not.toContain("dcf-touch-target");

    await runAxe(rendered.container);

    expectThemeOverrideRendered({
      theme: addPropertiesTheme,
      container: rendered.container,
      rerender: (theme) =>
        rendered.rerender({ inputObject: { name: "Alice" }, theme }),
    });

    const probes: IAddPropertiesTheme = {
      root: "probe-root",
      row: "probe-row",
      field: "probe-field",
      actions: "probe-actions",
      addRow: "probe-add-row",
    };
    rendered.rerender({ inputObject: { name: "Alice" }, theme: probes });
    for (const probe of Object.values(probes)) {
      expect(rendered.container.querySelector(`.${probe}`)).toBeTruthy();
    }
    rendered.rerender({ inputObject: { name: "Alice" }, theme: undefined });
    for (const probe of Object.values(probes)) {
      expect(rendered.container.querySelector(`.${probe}`)).toBeNull();
    }
    rendered.unmount();

    const media = new RgxMediaService();
    await media.initTheme();
    try {
      await act(async () => {
        await media.setColorScheme("dark");
      });
      const dark = renderAddProperties(
        {
          inputObject: { id: "42", name: "Alice", role: "admin" },
          readonlyProperties: ["id", "name"],
        },
        { media }
      );
      typeInto(addInputs(dark.container)[0], "age");
      typeInto(addInputs(dark.container)[1], "30");
      const darkRoot = dark.container.querySelector(
        ".dcf-add-properties"
      ) as HTMLElement;
      expect(darkRoot.classList.contains("dcf-palette-dark")).toBe(true);
      await runAxe(dark.container);
      dark.unmount();

      const lightOnly = renderAddProperties(
        { inputObject: { name: "Alice" }, enableDarkMode: false },
        { media }
      );
      expect(
        (
          lightOnly.container.querySelector(
            ".dcf-add-properties"
          ) as HTMLElement
        ).classList.contains("dcf-palette-dark")
      ).toBe(false);
      lightOnly.unmount();
      await act(async () => {
        await media.setColorScheme("light");
      });
    } finally {
      media.dispose();
    }
  });
});
