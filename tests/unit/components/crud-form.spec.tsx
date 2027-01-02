/**
 * @module tests/unit/components/crud-form.spec
 * @description Proves the `DecafCrudForm` contract: folder/theme story/registration, the
 * operation branches and root class, labels/buttons/icons/secondary action, submit validation,
 * the disabled gate and registry reset, the field-options store publish and consumption, gap
 * and flex mode resolution and the theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxFormControl, RgxFormGroup } from "../../../src/lib/engine/form-controls";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { buttonTheme } from "../../../src/lib/components/button/theme";
import {
  DecafCrudForm,
  type DecafCrudFormHandle,
  type DecafCrudFormProps,
} from "../../../src/lib/components/crud-form/DecafCrudForm";
import { crudFormTheme } from "../../../src/lib/components/crud-form/theme";
import { DecafCrudField } from "../../../src/lib/components/crud-field/DecafCrudField";

const ROOT = path.join(__dirname, "../../..");
const originalCache = I18nLoader.cache;

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function Leaf(props: Record<string, unknown>): React.ReactElement {
  return <div data-testid="leaf" data-name={String(props["name"] ?? "")} />;
}

function buildFormNode(
  children: React.ReactElement | null = <Leaf name="child" />,
  props: Record<string, unknown> = {}
) {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const childNode = new RgxRenderNode({
    id: "child",
    tag: "leaf",
    kind: "field",
    session,
    props: { name: "child" },
    componentType: Leaf as unknown as React.ComponentType,
  });
  const node = new RgxRenderNode({
    id: "form",
    tag: "ngx-decaf-crud-form",
    kind: "form",
    session,
    props,
    componentType: DecafCrudForm as unknown as React.ComponentType,
  });
  if (children) node.children.push(childNode);
  return { session, node, childNode };
}

function renderForm(
  props: DecafCrudFormProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafCrudFormProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafCrudForm {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCrudFormProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function buttonNamed(container: HTMLElement, name: RegExp): HTMLButtonElement | null {
  const buttons = Array.from(container.querySelectorAll("button"));
  return (
    (buttons.find((button) =>
      name.test(button.textContent?.trim() ?? "")
    ) as HTMLButtonElement | undefined) ?? null
  );
}

describe("DecafCrudForm", () => {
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

  it("ships its folder theme parity stories and registration", () => {
    for (const file of [
      "src/lib/components/crud-form/DecafCrudForm.tsx",
      "src/lib/components/crud-form/theme.ts",
      "src/lib/components/crud-form/README.md",
      "src/lib/components/crud-form/DecafCrudForm.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/crud-form/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    expect(crudFormTheme).toEqual({
      buttonsGrid: "dcf-buttons-grid dcf-grid dcf-grid-small dcf-flex dcf-flex-right",
      helperText: "text-xs text-gray-500 dark:text-gray-400",
      layoutGrid: "dcf-crud-form-grid dcf-grid-nested",
      layoutRowGap: {
        default: "gap-y-6 min-[1200px]:gap-y-8",
        small: "gap-y-3",
        medium: "gap-y-6",
        large: "gap-y-8",
        none: "",
      },
    });
    const story = read("src/lib/components/crud-form/DecafCrudForm.stories.tsx");
    for (const name of [
      "Default",
      "create",
      "update",
      "helperText",
      "read",
      "del",
      "buttonConfig",
      "secondaryAction",
      "fieldOptions",
      "States",
      "Gaps",
      "CardSizes",
      "FlexMode",
      "Fullscreen",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read("src/lib/components/crud-form/DecafCrudForm.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
  });

  it("renders the card branches and root class in every operation", () => {
    const { node } = buildFormNode();
    const create = renderForm({
      node,
      uid: "F1",
      className: "my-form",
      operation: "create",
    });
    const root = create.container.querySelector(".dcf-crud-form-component") as HTMLElement;
    expect(root.className).toContain("my-form");
    expect(root.querySelectorAll(".dcf-card")).toHaveLength(1);
    expect(root.querySelector(".dcf-container")).toBeNull();
    const form = root.querySelector("form[data-testid='crud-form']") as HTMLFormElement;
    expect(form).toBeTruthy();
    expect(form.id).toBe("container-F1");
    expect(form.className).toContain("dcf-form-grid");
    expect(form.className).toContain("create");
    expect(form.noValidate).toBe(true);
    expect(form.getAttribute("target")).toBe("_self");
    expect(root.querySelector("[data-testid='leaf']")).toBeTruthy();
    const grid = root.querySelector(".dcf-grid") as HTMLElement;
    expect(grid.className).toContain("dcf-crud-form-grid");
    expect(grid.className).toContain("gap-y-6");

    const update = renderForm({ node, uid: "F2", operation: "update" });
    expect(
      update.container.querySelector("form[data-testid='crud-form']")?.className
    ).toContain("update");

    const read = renderForm({ node, uid: "F3", operation: "read", className: "read-form" });
    const readRoot = read.container.querySelector(".dcf-crud-form-component") as HTMLElement;
    expect(readRoot.className).toContain("read-form");
    expect(readRoot.querySelector("form")).toBeNull();
    const section = readRoot.querySelector("section[data-testid='crud-form']") as HTMLElement;
    expect(section.id).toBe("F3");
    expect(section.className).toContain("read");
    expect(buttonNamed(readRoot, /Delete/i)).toBeNull();

    const del = renderForm({
      node,
      uid: "F4",
      operation: "delete",
      modelId: "7",
    });
    const delSection = del.container.querySelector(
      "section[data-testid='crud-form']"
    ) as HTMLElement;
    expect(delSection.className).toContain("delete");
    const delButton = buttonNamed(del.container, /Delete/i) as HTMLButtonElement;
    expect(delButton).toBeTruthy();
    const delWrapper = delButton.parentElement as HTMLElement;
    expect(delWrapper.tagName).toBe("DIV");
    expect(delWrapper.parentElement?.className).toContain("dcf-buttons-grid");

    const delNoId = renderForm({ node, uid: "F5", operation: "delete" });
    expect(buttonNamed(delNoId.container, /Delete/i)).toBeNull();

    const fullscreen = renderForm({ node, fullscreen: true, card: "default" });
    const container = fullscreen.container.querySelector(".dcf-container");
    expect(container?.className).toContain("min-h-screen");
    expect(container?.querySelector(".dcf-card")).toBeTruthy();
  });

  it("derives labels button defaults icons and the secondary action", () => {
    const control = new RgxFormControl("x");
    const group = new RgxFormGroup({ name: control });

    const defaults = renderForm({ formGroup: group, operation: "create" });
    const submit = buttonNamed(defaults.container, /Create/) as HTMLButtonElement;
    expect(submit).toBeTruthy();
    expect(submit.getAttribute("type")).toBe("submit");
    expect(submit.className).toContain(buttonTheme.color.primary.solid);
    expect(submit.className).toContain(buttonTheme.expand.default);
    const back = buttonNamed(defaults.container, /Back/) as HTMLButtonElement;
    expect(back.className).toContain(buttonTheme.color.default.clear);
    expect(back.className).toContain(buttonTheme.expand.default);

    const action = renderForm({ formGroup: group, action: "LoginNow" });
    const actionButton = buttonNamed(action.container, /LoginNow/) as HTMLButtonElement;
    expect(actionButton).toBeTruthy();
    expect(actionButton.className).toContain(buttonTheme.expand.block);

    const login = renderForm({ formGroup: group, handlers: { login: jest.fn() } });
    expect(buttonNamed(login.container, /^Login$/)).toBeTruthy();

    const configured = renderForm({
      formGroup: group,
      buttons: {
        submit: { label: "Save", icon: "check", iconSlot: "start" },
        clear: { text: "Cancel", icon: "x", iconSlot: "end" },
      },
    });
    const configuredSubmit = buttonNamed(configured.container, /Save/) as HTMLButtonElement;
    expect(configuredSubmit.innerHTML.indexOf("tabler-icon-check")).toBeLessThan(
      configuredSubmit.innerHTML.indexOf("Save")
    );
    const clearButton = buttonNamed(configured.container, /Cancel/) as HTMLButtonElement;
    expect(clearButton.innerHTML.indexOf("tabler-icon-x")).toBeGreaterThan(
      clearButton.innerHTML.indexOf("Cancel")
    );

    const stripped = renderForm({
      formGroup: group,
      locale: "login",
      buttons: { submit: { label: "login.button" } },
    });
    expect(buttonNamed(stripped.container, /button/i)).toBeTruthy();

    const noClear = renderForm({
      formGroup: group,
      buttons: { clear: false },
    });
    expect(buttonNamed(noClear.container, /Back/)).toBeNull();
    const cancelKept = renderForm({
      formGroup: group,
      buttons: { clear: false },
      showCancelButton: true,
    });
    expect(buttonNamed(cancelKept.container, /Back/)).toBeTruthy();

    const secondary = renderForm({
      formGroup: group,
      action: "save",
      buttons: { secondary: { text: "Draft", event: "draft", icon: "file" } },
      handlers: { draft: jest.fn() },
      node: buildFormNode(null).node,
    });
    const secondaryButton = buttonNamed(secondary.container, /Draft/) as HTMLButtonElement;
    expect(secondaryButton).toBeTruthy();
    expect(secondaryButton.className).toContain(buttonTheme.color.primary.solid);
    expect(secondaryButton.className).toContain(buttonTheme.expand.default);
    fireEvent.click(secondaryButton);
  });

  it("submits validates blocks a disabled submit and resets the registry", async () => {
    const control = new RgxFormControl("", { validators: [requiredValidator] });
    const group = new RgxFormGroup({ name: control });
    const { node } = buildFormNode(null);
    const emit = jest.spyOn(node, "emit");
    const handler = jest.fn();
    const onSubmit = jest.fn();
    const onSubmitInvalid = jest.fn();
    const ref = React.createRef<DecafCrudFormHandle>();
    const rendered = renderForm({
      formGroup: group,
      node,
      handlers: { save: handler },
      onSubmit,
      onSubmitInvalid,
      ref,
    });
    const form = () => rendered.container.querySelector("form") as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form());
    });
    expect(onSubmitInvalid).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      emit.mock.calls.some((call) => call[0] === "submitInvalidEvent")
    ).toBe(true);

    act(() => control.setValue("Ada"));
    await act(async () => {
      fireEvent.submit(form());
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.name).toBe("save");
    expect(payload.component).toBe("DecafCrudFormComponent");
    expect(payload.handler).toBe(handler);
    expect(payload.data).toEqual({ name: "Ada" });
    expect(emit.mock.calls.some((call) => call[0] === "submitEvent")).toBe(true);

    onSubmitInvalid.mockClear();
    onSubmit.mockClear();
    act(() => ref.current?.setDisabled("submit", true));
    expect(ref.current?.getDisabled("submit")).toBe(true);
    await act(async () => {
      fireEvent.submit(form());
    });
    expect(onSubmitInvalid).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      emit.mock.calls.filter((call) => call[0] === "submitInvalidEvent")
    ).toHaveLength(1);
    act(() => ref.current?.setDisabled("submit", false));
    expect(ref.current?.getDisabled("submit")).toBe(false);

    act(() => ref.current?.setDisabled("secondary", true));
    await act(async () => {
      fireEvent.submit(form());
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(ref.current?.getDisabled("secondary")).toBeUndefined();

    const actionElement = document.createElement("div");
    document.body.appendChild(actionElement);
    const actionRender = renderForm({ formGroup: group, action: "save" });
    const actionForm = actionRender.container.querySelector("form") as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(actionForm);
    });
    actionRender.unmount();
    actionElement.remove();

    const deleteNode = buildFormNode(null).node;
    const deleteEmit = jest.spyOn(deleteNode, "emit");
    const deleteSubmit = jest.fn();
    const del = renderForm({
      formGroup: group,
      node: deleteNode,
      operation: "delete",
      modelId: "7",
      model: { id: 7 } as never,
      onSubmit: deleteSubmit,
    });
    const deleteButton = buttonNamed(del.container, /Delete/i) as HTMLButtonElement;
    fireEvent.click(deleteButton);
    expect(deleteSubmit).toHaveBeenCalledTimes(1);
    expect(deleteSubmit.mock.calls[0][0].role).toBe("delete");
    expect(deleteEmit.mock.calls.some((call) => call[0] === "submitEvent")).toBe(true);
    expect(deleteButton.className).toContain(buttonTheme.color.danger.solid);
    expect(deleteButton.className).toContain(buttonTheme.expand.default);
    expect(deleteButton.innerHTML).toContain("tabler-icon-trash");

    const secondarySubmit = jest.fn();
    const secondaryRender = renderForm({
      formGroup: group,
      action: "save",
      buttons: { secondary: { event: "draft" } },
      handlers: { draft: handler },
      onSubmit: secondarySubmit,
    });
    fireEvent.click(buttonNamed(secondaryRender.container, /draft/i)!);
    expect(secondarySubmit).toHaveBeenCalledTimes(1);
    expect(secondarySubmit.mock.calls[0][0].name).toBe("draft");

    const resetRef = React.createRef<DecafCrudFormHandle>();
    const resetRender = renderForm({
      formGroup: group,
      operation: "create",
      ref: resetRef,
    });
    act(() => resetRef.current?.setDisabled("submit", true));
    expect(resetRef.current?.getDisabled("submit")).toBe(true);
    resetRender.rerender(
      <RgxServicesProvider translateService={resetRender.translate}>
        <DecafCrudForm
          formGroup={group}
          operation="update"
          ref={resetRef}
        />
      </RgxServicesProvider>
    );
    expect(resetRef.current?.getDisabled("submit")).toBeUndefined();
  });

  it("resolves the submit event name through the base form hook rules", async () => {
    const handler = jest.fn();
    const cases: Array<{
      handlers?: Record<string, typeof handler>;
      action?: string;
      expected: string;
    }> = [
      { handlers: { beforeCreate: handler }, expected: "SubmitEvent" },
      { handlers: { render: handler }, expected: "SubmitEvent" },
      { handlers: { persistDraft: handler }, expected: "persistDraft" },
      { handlers: { persistDraft: handler }, action: "save", expected: "save" },
      { handlers: { login: handler, other: handler }, expected: "login" },
    ];
    for (const entry of cases) {
      const group = new RgxFormGroup({ name: new RgxFormControl("Ada") });
      const onSubmit = jest.fn();
      const rendered = renderForm({
        formGroup: group,
        handlers: entry.handlers,
        action: entry.action,
        onSubmit,
      });
      const form = rendered.container.querySelector("form") as HTMLFormElement;
      await act(async () => {
        fireEvent.submit(form);
      });
      expect([entry.expected, onSubmit.mock.calls[0]?.[0]?.name]).toEqual([
        entry.expected,
        entry.expected,
      ]);
      rendered.unmount();
    }
  });

  it("seeds and replaces the field options store from the fieldOptions prop", () => {
    const { session, node } = buildFormNode();
    const first = [{ value: "admin", text: "Admin" }];
    const second = [{ value: "user", text: "User" }];
    const { rerender } = renderForm({ node, fieldOptions: { role: first } });
    const store = session.globals?.["fieldOptionsRegistry"] as {
      getSnapshot(): Record<string, unknown>;
    };
    expect(store.getSnapshot()).toEqual({ role: first });

    const stable = { role: first };
    rerender({ node, fieldOptions: stable });
    expect(store.getSnapshot()).toEqual({ role: first });

    rerender({ node, fieldOptions: { role: second } });
    expect(store.getSnapshot()).toEqual({ role: second });
  });

  it("publishes the field options store and re-renders joined fields", async () => {
    const session = new RgxRenderSession(undefined, { globals: {} });
    const fieldNode = new RgxRenderNode({
      id: "child",
      tag: "ngx-decaf-crud-field",
      kind: "field",
      session,
      props: {
        name: "role",
        type: "select",
        translatable: false,
        options: [{ value: "fallback", text: "Fallback" }],
      },
      componentType: DecafCrudField as unknown as React.ComponentType,
    });
    const formNode = new RgxRenderNode({
      id: "form",
      tag: "ngx-decaf-crud-form",
      kind: "form",
      session,
      props: {},
      componentType: DecafCrudForm as unknown as React.ComponentType,
    });
    formNode.children.push(fieldNode);
    const ref = React.createRef<DecafCrudFormHandle>();
    const rendered = renderForm({ node: formNode, ref });
    expect(session.globals?.["fieldOptionsRegistry"]).toBeTruthy();
    await waitFor(() => {
      const listbox = rendered.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(rendered.container.querySelector("[role='combobox']")!);
      expect(rendered.container.querySelectorAll("[role='option']").length).toBe(2);
    });
    fireEvent.click(rendered.container.querySelector("[role='combobox']")!);
    await waitFor(() => expect(rendered.container.querySelector("[role='listbox']")).toBeNull());

    act(() => {
      ref.current?.setFieldOption("role", [{ value: "admin", text: "Admin" }]);
    });
    await waitFor(() => {
      const listbox = rendered.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(rendered.container.querySelector("[role='combobox']")!);
      const texts = Array.from(rendered.container.querySelectorAll("[role='option']")).map(
        (row) => row.textContent?.trim()
      );
      expect(texts.length).toBe(2);
      expect(texts.some((text) => text?.includes("Fallback"))).toBe(false);
    });
    const options = Array.from(rendered.container.querySelectorAll("[role='option']")).map(
      (row) => row.textContent?.trim()
    );
    expect(options).toContain("Admin");

    act(() => {
      ref.current?.setFieldOption("role", () => Promise.resolve([{ value: "st", text: "Staff" }]));
    });
    await waitFor(() => {
      const listbox = rendered.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(rendered.container.querySelector("[role='combobox']")!);
      const texts = Array.from(rendered.container.querySelectorAll("[role='option']")).map(
        (row) => row.textContent?.trim()
      );
      expect(texts).toContain("Staff");
    });

    act(() => {
      ref.current?.resetFieldOptions();
    });
    await waitFor(() => {
      const listbox = rendered.container.querySelector("[role='listbox']");
      if (!listbox) fireEvent.click(rendered.container.querySelector("[role='combobox']")!);
      const texts = Array.from(rendered.container.querySelectorAll("[role='option']")).map(
        (row) => row.textContent?.trim()
      );
      expect(texts.some((text) => text?.includes("Fallback"))).toBe(true);
    });
  });

  it("resolves gap and flex mode from input or model and overrides every theme slot", () => {
    const { node } = buildFormNode();
    const large = renderForm({ node, gap: "large" });
    const largeGrid = large.container.querySelector(".dcf-grid") as HTMLElement;
    expect(largeGrid.className).toContain("gap-y-8");
    expect(largeGrid.className).toContain("dcf-grid-large");

    const modelGap = renderForm({ node, modelProps: { gap: "large" } } as never);
    expect(
      (modelGap.container.querySelector(".dcf-grid") as HTMLElement).className
    ).toContain("gap-y-8");

    const inputWins = renderForm({
      node,
      gap: "small",
      modelProps: { gap: "large", flexMode: true },
    } as never);
    const smallGrid = inputWins.container.querySelector(".dcf-grid") as HTMLElement;
    expect(smallGrid.className).toContain("gap-y-3");
    expect(smallGrid.className).toContain("dcf-flex-mode");

    const explicitFlex = renderForm({
      node,
      flexMode: false,
      modelProps: { flexMode: true },
    } as never);
    expect(
      (explicitFlex.container.querySelector(".dcf-grid") as HTMLElement).className
    ).not.toContain("dcf-flex-mode");

    const nested = buildFormNode();
    const innerSession = new RgxRenderSession(undefined, { globals: {} });
    const innerChild = new RgxRenderNode({
      id: "inner-child",
      tag: "leaf",
      kind: "field",
      session: innerSession,
      props: { name: "inner" },
      componentType: Leaf as unknown as React.ComponentType,
    });
    const nestedFormNode = new RgxRenderNode({
      id: "nested-form",
      tag: "ngx-decaf-crud-form",
      kind: "form",
      session: innerSession,
      props: { gap: "small", operation: "read" },
      componentType: DecafCrudForm as unknown as React.ComponentType,
    });
    nestedFormNode.children.push(innerChild);
    nested.node.children.push(nestedFormNode);
    const nestedRender = renderForm({ node: nested.node, gap: "large" });
    const grids = Array.from(nestedRender.container.querySelectorAll(".dcf-grid"));
    expect(grids[0].className).toContain("gap-y-8");
    expect(grids[1].className).toContain("gap-y-3");

    const base: DecafCrudFormProps = {
      node: buildFormNode().node,
      helperText: "component.crud_form.helper",
    };
    const themed = renderForm(base);
    expectThemeOverrideRendered({
      theme: crudFormTheme,
      container: themed.container,
      rerender: (theme) => themed.rerender({ ...base, theme }),
    });
  });

  it("scopes every crud-form.css selector to the component root so modal-confirm keeps Angular geometry", () => {
    const css = read("src/lib/components/crud-form/crud-form.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const selectors = Array.from(css.matchAll(/([^{}]+)\{/g))
      .map((match) => match[1].trim())
      .filter((selector) => !selector.startsWith("@media"))
      .flatMap((selector) => selector.split(","))
      .map((selector) => selector.trim());
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(selector.startsWith(".dcf-crud-form-component ")).toBe(true);
    }
  });
});
