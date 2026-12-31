/**
 * @module tests/unit/components/fieldset.spec
 * @description Proves the `DecafFieldset` contract: folder/theme parity/stories/registration,
 * mode forcing/FormArray resolution/mapper derivation, edit branch rendering and actions, add
 * validation/uniqueness/update-in-place/cancel/active-page bindings, persisted confirmation with
 * DELETE events and recovery, drag/keyboard reorder, read branch states and refresh/clear/theme.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uichild,
  uielement,
  uilayoutprop,
  uipageprop,
  uimodel,
  uisteppedmodel,
  type IDecafModal,
} from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { RgxFormService } from "../../../src/lib/engine/RgxFormService";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import type { KeyValue } from "../../../src/lib/engine/types";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafLayout } from "../../../src/lib/components/layout/DecafLayout";
import { DecafRenderer } from "../../../src/lib/components/renderer/DecafRenderer";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import * as modalHelpers from "../../../src/lib/components/modal/modal.helpers";
import {
  DecafFieldset,
  type DecafFieldsetHandle,
  type DecafFieldsetProps,
} from "../../../src/lib/components/fieldset/DecafFieldset";
import { fieldsetTheme } from "../../../src/lib/components/fieldset/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const originalCache = I18nLoader.cache;

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function loadReference(relativePath: string): Record<string, unknown> {
  const source = fs
    .readFileSync(path.join(REFERENCE, relativePath), "utf8")
    .replace(/^import\s+.*;\s*$/gm, "");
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

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

let probeRecords: Record<string, unknown>[] = [];

function ProbeField(props: Record<string, unknown>): React.ReactElement {
  probeRecords.push(props);
  const value = props["value"];
  return (
    <div
      data-testid="fieldset-probe"
      data-name={String(props["name"] ?? "")}
      data-value={
        typeof value === "string" || typeof value === "number"
          ? String(value)
          : value === undefined
            ? ""
            : JSON.stringify(value)
      }
      data-array-item={String(props["arrayItem"] ?? "")}
      data-active-index={String(props["activeFormGroupIndex"] ?? "")}
      data-has-form-group={props["formGroup"] ? "true" : "false"}
      data-has-form-control={props["formControl"] ? "true" : "false"}
      hidden={props["hidden"] === true ? true : undefined}
    />
  );
}

function latestProbe(name: string): Record<string, unknown> | undefined {
  for (let i = probeRecords.length - 1; i >= 0; i--) {
    if (probeRecords[i]["name"] === name) return probeRecords[i];
  }
  return undefined;
}

/** @description Layout probe capturing the active definition props passed to the layout. */
let layoutRecords: KeyValue[] = [];

/** @description Layout probe component recording its props for propagation assertions. */
function LayoutProbe(props: KeyValue): React.ReactElement {
  layoutRecords.push(props);
  return <div data-testid="fieldset-layout-probe" />;
}

/** @description Nested child model rendered inside the paged wizard fieldset. */
@uimodel("", {})
@model()
class WizardNestedModel extends Model {
  /** @description Nested child name. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "nested.name.label" })
  name!: string;

  constructor(args: ModelArg<WizardNestedModel> = {}) {
    super(args);
  }
}

/** @description Three-page wizard parent holding a nested fieldset on page one. */
@uisteppedmodel(
  "ngx-decaf-crud-wizard",
  [
    { title: "step.one", description: "step.one.description" },
    { title: "step.two", description: "step.two.description" },
    { title: "step.three", description: "step.three.description" },
  ],
  true,
  { cols: 2, rows: 2 }
)
@uimodel("", {})
@model()
class PagedFieldsetWizardModel extends Model {
  /** @description Nested model rendered as a fieldset on page one. */
  @uilayoutprop(2, 1)
  @uipageprop(1)
  @uichild(WizardNestedModel.name, "ngx-decaf-fieldset", { borders: true })
  category!: WizardNestedModel;

  /** @description Plain field on page two. */
  @required()
  @uielement("ngx-decaf-crud-field", { label: "wizard.name.label" })
  @uipageprop(2)
  @uilayoutprop(1)
  name!: string;

  constructor(args: ModelArg<PagedFieldsetWizardModel> = {}) {
    super(args);
  }
}

function buildNode(
  children: Array<{ name: string; extra?: KeyValue }> = [
    { name: "name" },
    { name: "email" },
  ],
  props: KeyValue = {}
) {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "fieldset",
    tag: "ngx-decaf-fieldset",
    kind: "field",
    session,
    props,
  });
  children.forEach((child, index) => {
    node.children.push(
      new RgxRenderNode({
        id: `fieldset-child-${child.name}-${index}`,
        tag: "fieldset-probe",
        kind: "field",
        session,
        props: { name: child.name, ...(child.extra ?? {}) },
      })
    );
  });
  return { session, node };
}

function buildArray(
  rows: KeyValue[],
  fields: string[],
  validators: Record<string, (control: { value: unknown }) => unknown> = {},
  options: { disabled?: boolean[] } = {}
): RgxFormArray {
  const controls = rows.map(
    (row, rowIndex) =>
      new RgxFormGroup(
        Object.fromEntries(
          fields.map((field) => [
            field,
            new RgxFormControl(row[field] ?? "", {
              validators: validators[field] ? [validators[field]] : undefined,
              disabled: options.disabled?.[rowIndex] === true,
            }),
          ])
        )
      )
  );
  return new RgxFormArray(controls);
}

function renderFieldset(props: DecafFieldsetProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafFieldsetProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafFieldset {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafFieldsetProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function buttonByLabel(
  container: HTMLElement,
  label: string
): HTMLButtonElement | null {
  return container.querySelector(
    `button[aria-label="${label}"]`
  ) as HTMLButtonElement | null;
}

function itemTexts(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll(".dcf-fieldset-item-card")).map(
    (card) => card.textContent ?? ""
  );
}

function createFakeModal() {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const present = jest.fn(async () => undefined);
  const adapter = {
    present,
    modal: element,
    cancel: jest.fn(async () => undefined),
    confirm: jest.fn(async () => undefined),
  } as unknown as IDecafModal;
  return { adapter, element, present };
}

async function settleModal(modal: ReturnType<typeof createFakeModal>, role: string, call: () => Promise<void>) {
  let pending!: Promise<void>;
  act(() => {
    pending = call();
  });
  await waitFor(() => expect(modal.present).toHaveBeenCalled());
  await act(async () => {
    modal.element.dispatchEvent(
      new CustomEvent("ionModalWillDismiss", { detail: { role } })
    );
    await pending;
  });
}

describe("DecafFieldset", () => {
  beforeAll(() => {
    RgxComponentRegistry.registerStrict(
      "ngx-decaf-layout",
      DecafLayout as unknown as React.ComponentType,
      { kind: "display", override: true }
    );
    RgxComponentRegistry.registerStrict(
      "fieldset-probe",
      ProbeField as unknown as React.ComponentType,
      { kind: "field", override: true }
    );
  });

  beforeEach(() => {
    probeRecords = [];
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories and registration", () => {
    for (const file of [
      "src/lib/components/fieldset/DecafFieldset.tsx",
      "src/lib/components/fieldset/theme.ts",
      "src/lib/components/fieldset/README.md",
      "src/lib/components/fieldset/DecafFieldset.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/fieldset/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/fieldset/theme.ts");
    expect(fieldsetTheme).toEqual(reference["fieldsetTheme"]);
    expect(Object.keys(fieldsetTheme)).toHaveLength(20);
    expect(fieldsetTheme.maxMessage.pending).toBeTruthy();
    expect(fieldsetTheme.maxMessage.reached).toBeTruthy();
    expect(Object.keys(fieldsetTheme.layoutRowGap)).toEqual([
      "default",
      "small",
      "medium",
      "large",
      "none",
    ]);
    expect(themeSource).toContain("export interface IFieldsetTheme");
    expect(themeSource).toContain("as const satisfies IFieldsetTheme");

    const story = read("src/lib/components/fieldset/DecafFieldset.stories.tsx");
    for (const name of [
      "Default",
      "WithoutBorders",
      "SingleItem",
      "ReadOnly",
      "EngineChild",
      "Gaps",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read("src/lib/components/fieldset/DecafFieldset.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);

    const ref = React.createRef<DecafFieldsetHandle>();
    renderFieldset({ ref, parentForm: buildArray([{}], ["name"]) });
    expect(typeof ref.current?.handleCreateItem).toBe("function");
    expect(typeof ref.current?.handleUpdateItem).toBe("function");
    expect(typeof ref.current?.handleCancelUpdateItem).toBe("function");
    expect(typeof ref.current?.handleRemoveItem).toBe("function");
    expect(typeof ref.current?.handleClear).toBe("function");
    expect(typeof ref.current?.handleReorderItems).toBe("function");
    expect(typeof ref.current?.handleItemAction).toBe("function");
  });

  it("forces mode flags resolves its form array and derives the mapper", () => {
    const singleGroup = new RgxFormGroup({
      name: new RgxFormControl("Solo"),
    });
    const singleRoot = new RgxFormGroup({ single: singleGroup });
    const single = renderFieldset({
      operation: "create",
      parentForm: singleRoot,
      childOf: "single",
      max: 1,
      multiple: true,
      ordenable: true,
      node: buildNode().node,
    });
    expect(single.container.querySelector(".dcf-fieldset-component")).toBeTruthy();
    expect(single.container.querySelector("ion-list")).toBeNull();
    expect(single.container.querySelector("ion-reorder")).toBeNull();
    const singleProbe = latestProbe("name");
    expect(singleProbe?.["arrayItem"]).toBe(false);
    expect(singleProbe?.["activeFormGroupIndex"]).toBe(0);
    expect(singleProbe?.["parentForm"]).toBe(singleGroup);
    expect(single.container.querySelector(".dcf-fieldset-form-area, .pt-2")).toBeTruthy();
    expect(single.container.querySelector(".pt-2 [data-testid='fieldset-probe']")).toBeTruthy();
    single.unmount();

    const formArray = buildArray([{ name: "A" }, { name: "B" }], ["name"]);
    const root = new RgxFormGroup({
      rootField: new RgxFormControl("root"),
      items: formArray,
    });
    const disabledCheck = renderFieldset({
      operation: "create",
      parentForm: root,
      childOf: "items",
      node: buildNode([{ name: "name" }]).node,
    });
    expect(formArray.disabled).toBe(true);
    expect(root.disabled).toBe(false);
    expect(root.get("rootField")?.disabled).toBe(false);
    disabledCheck.unmount();

    const multiple = renderFieldset({
      operation: "create",
      parentForm: root,
      childOf: "items",
      pk: "id",
      _data: [
        { id: "u1", name: "Ann" },
        { id: "u2", name: "Bob" },
      ],
      node: buildNode([{ name: "name" }, { name: "email" }]).node,
    });
    expect(itemTexts(multiple.container).map((text) => text.trim())).toEqual([
      "1. u1Ann",
      "2. u2Bob",
    ]);
    const addButton = buttonByLabel(multiple.container, "Create item");
    expect(addButton?.textContent?.trim()).toBe("Add another");
    multiple.unmount();

    const derivedArray = buildArray([{}], ["name", "email", "phone"]);
    const derived = renderFieldset({
      operation: "create",
      parentForm: derivedArray,
      _data: [{ name: "Ann", email: "ann@example.com", phone: "1" }],
      node: buildNode().node,
    });
    expect(itemTexts(derived.container).map((text) => text.trim())).toEqual([
      "1. Annann@example.com",
    ]);
    derived.unmount();

    const engineLocale = renderFieldset({
      operation: "create",
      name: "user",
      parentForm: buildArray([{}], ["name"]),
      _data: [{ name: "Ann" }],
      node: buildNode().node,
    });
    const heading = engineLocale.container.querySelector(
      "[role='heading'][aria-level='3']"
    );
    expect(heading?.textContent).toBe("user");
    expect(
      buttonByLabel(engineLocale.container, "Create item")
    ).toBeTruthy();
    expect(engineLocale.container.querySelector("[aria-label='user.create_item']")).toBeNull();
    engineLocale.unmount();
  });

  it("renders the edit branch card header clear button max message and actions", () => {
    const node = buildNode().node;
    const closed = renderFieldset({
      operation: "create",
      parentForm: buildArray([], ["name"]),
      max: 2,
      title: "Contacts",
      description: "Add one or more contacts",
      borders: true,
      node,
    });
    const root = closed.container.querySelector("div") as HTMLElement;
    expect(root.getAttribute("role")).toBe("group");
    expect(root.id).toBe("fieldsetcomponent-fieldset");
    expect(root.classList.contains("dcf-fieldset-component")).toBe(true);
    expect(root.classList.contains("create")).toBe(true);
    expect(root.classList.contains("dcf-empty")).toBe(true);
    expect(root.classList.contains("dcf-open")).toBe(false);
    const card = closed.container.querySelector(".dcf-card") as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.classList.contains("border")).toBe(true);
    expect(card.querySelector(".p-3")).toBeTruthy();
    const heading = closed.container.querySelector(
      "[role='heading'][aria-level='3']"
    );
    expect(heading?.className).toContain("text-base!");
    expect(heading?.textContent).toBe("Contacts");
    expect(closed.container.textContent).toContain("Add one or more contacts");
    const clear = buttonByLabel(closed.container, "Hide form") as HTMLButtonElement;
    expect(clear).toBeTruthy();
    expect(clear.className).toContain("invisible");
    expect(
      buttonByLabel(closed.container, "Hide form")?.querySelector("svg")
    ).toBeTruthy();
    const add = buttonByLabel(closed.container, "Create item") as HTMLButtonElement;
    expect(add.className).toContain("dcf-button-add");
    expect(add.textContent).toContain("Show form");
    expect(add.innerHTML).toContain("code-plus");
    expect(closed.container.querySelector(".pt-2")).toBeNull();
    closed.unmount();

    const withItems = renderFieldset({
      operation: "create",
      parentForm: buildArray(
        [
          { id: "a", name: "A" },
          { id: "b", name: "B" },
        ],
        ["id", "name"]
      ),
      pk: "id",
      max: 3,
      borders: false,
      _data: [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
      node,
    });
    const plainCard = withItems.container.querySelector(".dcf-card") as HTMLElement;
    expect(plainCard.classList.contains("border")).toBe(false);
    expect(plainCard.querySelector(".p-3")).toBeNull();
    const clearItems = buttonByLabel(withItems.container, "Clear items");
    expect(clearItems).toBeTruthy();
    expect(clearItems?.className).toContain("invisible");
    expect(withItems.container.textContent).toContain(
      "You can create up to 3 items."
    );
    expect(
      withItems.container.querySelector(`.${fieldsetTheme.maxMessage.pending.split(" ")[0]}`)
    ).toBeTruthy();
    expect(buttonByLabel(withItems.container, "Create item")?.textContent).toContain(
      "Add another"
    );
    withItems.unmount();

    const atMax = renderFieldset({
      operation: "create",
      parentForm: buildArray(
        [
          { id: "a", name: "A" },
          { id: "b", name: "B" },
        ],
        ["id", "name"]
      ),
      pk: "id",
      max: 2,
      required: true,
      _data: [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
      node,
    });
    expect(atMax.container.textContent).toContain("Maximum of 2 items reached.");
    expect(
      atMax.container.querySelector(`.${fieldsetTheme.maxMessage.reached.split(" ")[0]}`)
    ).toBeTruthy();
    expect(buttonByLabel(atMax.container, "Create item")).toBeNull();
    const formArea = atMax.container.querySelector(".pt-2") as HTMLElement;
    expect(formArea).toBeTruthy();
    expect(formArea.hidden).toBe(true);
    atMax.unmount();

    const updatingArray = buildArray(
      [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
      ["id", "name"]
    );
    const updRef = React.createRef<DecafFieldsetHandle>();
    const updating = renderFieldset({
      operation: "update",
      parentForm: updatingArray,
      pk: "id",
      max: 2,
      _data: [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
      ref: updRef,
      node,
    });
    const updateRoot = updating.container.querySelector(
      ".dcf-fieldset-component"
    ) as HTMLElement;
    expect(updateRoot.getAttribute("role")).toBe("group");
    expect(updating.container.querySelector("[data-testid='fieldset-form-area']")).toBeNull();
    act(() => updRef.current?.handleUpdateItem(0));
    const area = updating.container.querySelector(
      "[data-testid='fieldset-form-area']"
    ) as HTMLElement;
    expect(area).toBeTruthy();
    expect(area.hidden).toBe(false);
    const cancelUpdate = buttonByLabel(updating.container, "Cancel update");
    expect(cancelUpdate?.textContent).toBe("Cancel");
    const saveUpdate = buttonByLabel(updating.container, "Update item");
    expect(saveUpdate?.textContent).toContain("Update item");
    expect(saveUpdate?.innerHTML).toContain("refresh");
    expect(buttonByLabel(updating.container, "Create item")).toBeNull();
    const updatingCard = updating.container.querySelector(
      ".dcf-fieldset-item-card.updating"
    );
    expect(updatingCard).toBeTruthy();
    updating.unmount();

    const readRegion = renderFieldset({
      operation: "read",
      multiple: false,
      parentForm: new RgxFormGroup({ name: new RgxFormControl("R") }),
      node: buildNode().node,
    });
    expect(
      readRegion.container
        .querySelector(".dcf-fieldset-component")
        ?.getAttribute("role")
    ).toBe("region");
    readRegion.unmount();

    const noDescription = renderFieldset({
      operation: "create",
      parentForm: buildArray([{}], ["name"]),
      node,
    });
    expect(
      noDescription.container.querySelector(".dcf-card p")
    ).toBeNull();
    expect(noDescription.container.querySelector("ion-list")).toBeNull();
    noDescription.unmount();
  });

  it("adds validates uniqueness and updates in place with active page bindings", async () => {
    const formArray = buildArray(
      [{}],
      ["id", "name"],
      { name: requiredValidator }
    );
    (formArray as unknown as KeyValue)["componentProps"] = {
      pk: "id",
      isMultiple: true,
    };
    const root = new RgxFormGroup({ items: formArray });
    const node = buildNode([
      { name: "id", extra: { multiple: true } },
      { name: "name", extra: { multiple: true } },
    ]).node;
    const ref = React.createRef<DecafFieldsetHandle>();
    const rendered = renderFieldset({
      operation: "create",
      parentForm: root,
      childOf: "items",
      pk: "id",
      max: 2,
      ref,
      node,
    });
    probeRecords = [];
    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(1);
    const openRoot = rendered.container.querySelector(
      ".dcf-fieldset-component"
    ) as HTMLElement;
    expect(openRoot.classList.contains("dcf-open")).toBe(true);
    const idProbe = latestProbe("id");
    const nameProbe = latestProbe("name");
    expect(idProbe?.["arrayItem"]).toBe(true);
    expect(idProbe?.["multiple"]).toBe(true);
    expect(idProbe?.["activeFormGroupIndex"]).toBe(0);
    expect(idProbe?.["parentForm"]).toBe(formArray);
    expect(idProbe?.["formGroup"]).toBe(formArray.at(0));
    expect(idProbe?.["formControl"]).toBe(
      (formArray.at(0) as RgxFormGroup).get("id")
    );
    expect(nameProbe?.["multiple"]).toBe(true);

    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(1);

    const group0 = formArray.at(0) as RgxFormGroup;
    act(() => {
      group0.setValue({ id: "u1", name: "Ann" });
    });
    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(2);
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. u1Ann",
    ]);
    const trailing = formArray.at(1) as RgxFormGroup;
    probeRecords = [];
    act(() => {
      rendered.rerender({
        operation: "create",
        parentForm: root,
        childOf: "items",
        pk: "id",
        max: 2,
        ref,
        node,
      });
    });
    const trailingProbe = latestProbe("id");
    expect(trailingProbe?.["formGroup"]).toBe(trailing);
    expect(trailingProbe?.["activeFormGroupIndex"]).toBe(1);
    expect(trailingProbe?.["formControl"]).toBe(trailing.get("id"));

    act(() => {
      trailing.setValue({ id: "u1", name: "Duplicate" });
    });
    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(2);
    expect(rendered.container.querySelector(".dcf-not-unique-container")).toBeTruthy();
    expect(rendered.container.textContent).toContain(
      "The value entered already exists. Value u1"
    );
    expect(
      rendered.container.querySelector(".dcf-fieldset-item-card.not-unique")
    ).toBeTruthy();

    act(() => {
      trailing.setValue({ id: "", name: "" });
    });
    act(() => ref.current?.handleUpdateItem(0));
    expect(rendered.container.querySelector(".dcf-fieldset-item-card.updating")).toBeTruthy();
    expect(buttonByLabel(rendered.container, "Cancel update")).toBeTruthy();
    probeRecords = [];
    act(() => {
      rendered.rerender({
        operation: "create",
        parentForm: root,
        childOf: "items",
        pk: "id",
        max: 2,
        ref,
        node,
      });
    });
    expect(latestProbe("id")?.["formGroup"]).toBe(group0);
    act(() => {
      group0.setValue({ id: "u1", name: "Changed" });
    });
    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(2);
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. u1Changed",
    ]);
    expect(buttonByLabel(rendered.container, "Create item")).toBeTruthy();
    probeRecords = [];
    act(() => {
      rendered.rerender({
        operation: "create",
        parentForm: root,
        childOf: "items",
        pk: "id",
        max: 2,
        ref,
        node,
      });
    });
    expect(latestProbe("id")?.["formGroup"]).toBe(trailing);

    act(() => ref.current?.handleUpdateItem(0));
    act(() => {
      group0.setValue({ id: "u1", name: "Dirty" });
    });
    act(() => ref.current?.handleCancelUpdateItem());
    expect(group0.value).toEqual({ id: "u1", name: "Changed" });
    expect(rendered.container.querySelector(".dcf-fieldset-item-card.updating")).toBeNull();
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. u1Changed",
    ]);

    act(() => {
      trailing.setValue({ id: "u2", name: "Bob" });
    });
    await act(async () => {
      await ref.current?.handleCreateItem();
    });
    expect(formArray.length).toBe(2);
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. u1Changed",
      "2. u2Bob",
    ]);
    expect(buttonByLabel(rendered.container, "Create item")).toBeNull();
  });

  it("confirms persisted removals emits delete events and recovers groups", async () => {
    const spy = jest.spyOn(modalHelpers, "presentModalConfirm");
    const repository = { delete: jest.fn() } as unknown as KeyValue;
    const node = buildNode().node;

    const makeFieldset = (
      operation: string,
      overrides: Partial<DecafFieldsetProps> = {}
    ) => {
      const formArray = buildArray([{}], ["id", "name"], {}, {});
      const root = new RgxFormGroup({ items: formArray });
      const ref = React.createRef<DecafFieldsetHandle>();
      const onListen = jest.fn();
      const emitSpy = jest.spyOn(node, "emit");
      const rendered = renderFieldset({
        operation,
        parentForm: root,
        childOf: "items",
        pk: "id",
        repository: repository as never,
        title: "Contacts",
        onListen,
        ref,
        node,
        ...overrides,
      });
      return { formArray, root, ref, onListen, emitSpy, rendered, node };
    };

    const first = makeFieldset("update", {
      max: 3,
      _data: [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
    });
    expect(first.formArray.length).toBe(2);
    expect(itemTexts(first.rendered.container).map((t) => t.trim())).toEqual([
      "1. aA",
      "2. bB",
    ]);
    const cancelModal = createFakeModal();
    spy.mockResolvedValueOnce(cancelModal.adapter);
    await settleModal(cancelModal, "cancel", () =>
      first.ref.current!.handleRemoveItem(0)
    );
    expect(spy).toHaveBeenCalledWith(
      { data: { item: "Contacts", pk: "id", uid: "a" } },
      "delete"
    );
    expect(first.formArray.length).toBe(2);
    expect(first.onListen).not.toHaveBeenCalled();
    expect(itemTexts(first.rendered.container)).toHaveLength(2);

    const confirmModal = createFakeModal();
    spy.mockResolvedValueOnce(confirmModal.adapter);
    await settleModal(confirmModal, "confirm", () =>
      first.ref.current!.handleRemoveItem(0)
    );
    expect(first.formArray.length).toBe(2);
    expect((first.formArray.at(0) as RgxFormGroup).value).toEqual({
      id: "b",
      name: "B",
    });
    expect((first.formArray.at(1) as RgxFormGroup).value).toEqual({
      id: "",
      name: "",
    });
    expect(itemTexts(first.rendered.container).map((t) => t.trim())).toEqual([
      "1. bB",
    ]);
    expect(first.onListen).toHaveBeenCalledTimes(1);
    const payload = first.onListen.mock.calls[0][0];
    expect(payload).toEqual({
      name: "SubmitEvent",
      role: "delete",
      component: "FieldsetComponent",
      handler: undefined,
      data: { id: "a", name: "A" },
      context: { repository, modelName: "FieldsetComponent" },
    });
    expect(
      first.emitSpy.mock.calls.some(
        (call) => call[0] === "listenEvent" && call[1] === payload
      )
    ).toBe(true);
    first.rendered.unmount();

    spy.mockClear();
    const lastFormArray = buildArray([{ id: "solo", name: "Solo" }], [
      "id",
      "name",
    ]);
    const lastRoot = new RgxFormGroup({ items: lastFormArray });
    const lastRef = React.createRef<DecafFieldsetHandle>();
    const lastListen = jest.fn();
    const last = renderFieldset({
      operation: "update",
      parentForm: lastRoot,
      childOf: "items",
      pk: "id",
      repository: repository as never,
      _data: [{ id: "solo", name: "Solo" }],
      onListen: lastListen,
      ref: lastRef,
      node,
    });
    const lastModal = createFakeModal();
    spy.mockResolvedValueOnce(lastModal.adapter);
    await settleModal(lastModal, "confirm", () =>
      lastRef.current!.handleRemoveItem(0)
    );
    expect(lastFormArray.disabled).toBe(true);
    expect(last.container.querySelector(".dcf-fieldset-item-card")).toBeNull();
    expect(last.container.querySelector(".dcf-empty")).toBeTruthy();
    const lastPayload = lastListen.mock.calls[0]?.[0] as KeyValue;
    expect(lastPayload?.["data"]).toEqual({ id: "solo", name: "Solo" });
    last.unmount();

    spy.mockClear();
    const cum = makeFieldset("update", {
      max: 2,
      _data: [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
    });
    const cumModal = createFakeModal();
    spy.mockResolvedValueOnce(cumModal.adapter);
    await settleModal(cumModal, "confirm", () =>
      cum.ref.current!.handleRemoveItem(0)
    );
    expect(cum.formArray.length).toBe(2);
    expect((cum.formArray.at(0) as RgxFormGroup).get("id")?.value).toBe("b");
    expect((cum.formArray.at(1) as RgxFormGroup).get("id")?.value).toBe("");
    cum.rendered.unmount();

    spy.mockClear();
    const freshArray = buildArray([{ id: "", name: "Fresh" }], ["id", "name"]);
    const freshRef = React.createRef<DecafFieldsetHandle>();
    const freshListen = jest.fn();
    const fresh = renderFieldset({
      operation: "update",
      parentForm: new RgxFormGroup({ items: freshArray }),
      childOf: "items",
      pk: "id",
      repository: repository as never,
      onListen: freshListen,
      ref: freshRef,
      node,
    });
    await act(async () => {
      await freshRef.current?.handleRemoveItem(0);
    });
    expect(spy).not.toHaveBeenCalled();
    expect(freshListen).not.toHaveBeenCalled();
    expect(freshArray.disabled).toBe(true);
    expect(fresh.container.querySelector(".dcf-empty")).toBeTruthy();
    fresh.unmount();

    const createArray = buildArray([{ id: "a", name: "A" }], ["id", "name"]);
    const createRef = React.createRef<DecafFieldsetHandle>();
    const createListen = jest.fn();
    const createNode = buildNode().node;
    const createEmit = jest.spyOn(createNode, "emit");
    const create = renderFieldset({
      operation: "create",
      parentForm: new RgxFormGroup({ items: createArray }),
      childOf: "items",
      pk: "id",
      repository: repository as never,
      _data: [{ id: "a", name: "A" }],
      onListen: createListen,
      ref: createRef,
      node: createNode,
    });
    const createModal = createFakeModal();
    spy.mockResolvedValueOnce(createModal.adapter);
    await settleModal(createModal, "confirm", () =>
      createRef.current!.handleRemoveItem(0)
    );
    expect(createListen).not.toHaveBeenCalled();
    expect(createEmit.mock.calls.some((call) => call[0] === "listenEvent")).toBe(false);
    create.unmount();

    const noRepoArray = buildArray([{ id: "a", name: "A" }], ["id", "name"]);
    const noRepoRef = React.createRef<DecafFieldsetHandle>();
    const noRepoListen = jest.fn();
    spy.mockClear();
    const noRepo = renderFieldset({
      operation: "update",
      parentForm: new RgxFormGroup({ items: noRepoArray }),
      childOf: "items",
      pk: "id",
      onListen: noRepoListen,
      ref: noRepoRef,
      node,
    });
    await act(async () => {
      await noRepoRef.current?.handleRemoveItem(0);
    });
    expect(spy).not.toHaveBeenCalled();
    expect(noRepoListen).not.toHaveBeenCalled();
    noRepo.unmount();
  });

  it("reorders by drag and keyboard while keeping the form array aligned", async () => {
    const formArray = buildArray([{}], ["name"]);
    const node = buildNode([{ name: "name" }]).node;
    const ref = React.createRef<DecafFieldsetHandle>();
    const rendered = renderFieldset({
      operation: "create",
      parentForm: new RgxFormGroup({ items: formArray }),
      childOf: "items",
      _data: [{ name: "A" }, { name: "B" }, { name: "C" }],
      ref,
      node,
    });
    expect(formArray.length).toBe(3);
    const group = rendered.container.querySelector(
      "ion-reorder-group"
    ) as HTMLElement;
    expect(group).toBeTruthy();
    const handles = () =>
      Array.from(
        rendered.container.querySelectorAll("[data-fieldset-handle] button")
      ) as HTMLButtonElement[];
    expect(handles()).toHaveLength(3);
    expect(handles()[0].disabled).toBe(false);
    handles().forEach((handle) => {
      expect(handle.closest("ion-reorder")).toBeTruthy();
    });
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. A",
      "2. B",
      "3. C",
    ]);

    const complete = jest.fn();
    act(() => {
      fireEvent(
        group,
        new CustomEvent("ionReorderEnd", {
          detail: { from: 0, to: 2, complete },
          bubbles: true,
        })
      );
    });
    expect(complete).toHaveBeenCalled();
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. B",
      "2. C",
      "3. A",
    ]);
    expect(
      formArray.controls.map((control) => (control.value as KeyValue)["name"])
    ).toEqual(["B", "C", "A"]);

    const completeSame = jest.fn();
    act(() => {
      fireEvent(
        group,
        new CustomEvent("ionReorderEnd", {
          detail: { from: 1, to: 1, complete: completeSame },
          bubbles: true,
        })
      );
    });
    expect(completeSame).toHaveBeenCalled();
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. B",
      "2. C",
      "3. A",
    ]);

    await act(async () => {
      fireEvent.keyDown(handles()[0], { key: "ArrowDown" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. C",
      "2. B",
      "3. A",
    ]);
    expect(
      formArray.controls.map((control) => (control.value as KeyValue)["name"])
    ).toEqual(["C", "B", "A"]);
    await waitFor(() => {
      expect(document.activeElement).toBe(handles()[1]);
    });
    await act(async () => {
      fireEvent.keyDown(handles()[0], { key: "ArrowUp" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. C",
      "2. B",
      "3. A",
    ]);
    await act(async () => {
      fireEvent.keyDown(handles()[2], { key: "ArrowUp" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(itemTexts(rendered.container).map((t) => t.trim())).toEqual([
      "1. C",
      "2. A",
      "3. B",
    ]);
    expect(
      formArray.controls.map((control) => (control.value as KeyValue)["name"])
    ).toEqual(["C", "A", "B"]);
    await waitFor(() => {
      expect(document.activeElement).toBe(handles()[1]);
    });

    act(() => ref.current?.handleUpdateItem(0));
    expect(handles()[0].disabled).toBe(true);
    expect(
      (rendered.container.querySelector("ion-reorder-group") as HTMLIonReorderGroupElement & { disabled?: boolean })?.disabled
    ).toBe(true);
    rendered.unmount();

    const singleArray = buildArray([{}], ["name"]);
    const oneItem = renderFieldset({
      operation: "create",
      parentForm: singleArray,
      childOf: "items",
      _data: [{ name: "Solo" }],
      node,
    });
    expect(
      (oneItem.container.querySelector("[data-fieldset-handle] button") as HTMLButtonElement)
        ?.disabled
    ).toBe(true);
    oneItem.unmount();

    const unordered = renderFieldset({
      operation: "create",
      parentForm: buildArray([{}], ["name"]),
      childOf: "items",
      ordenable: false,
      _data: [{ name: "A" }, { name: "B" }],
      node,
    });
    expect(unordered.container.querySelector("ion-reorder")).toBeNull();
    expect(unordered.container.querySelector("[data-fieldset-handle]")).toBeNull();
    unordered.unmount();
  });

  it("renders the read branch loading empty and per entry layouts", () => {
    const node = buildNode([
      { name: "name" },
      { name: "secret", extra: { visibility: { hidden: true } } },
    ]).node;
    const loading = renderFieldset({
      operation: "read",
      _data: [{ name: "Ann", secret: "s" }],
      refreshing: true,
      borders: true,
      node,
    });
    const loadingContainer = loading.container.querySelector(
      `.${fieldsetTheme.loadingContainer}`
    ) as HTMLElement;
    expect(loadingContainer).toBeTruthy();
    expect(loadingContainer.getAttribute("role")).toBe("status");
    expect(loadingContainer.getAttribute("aria-busy")).toBe("true");
    expect(loadingContainer.getAttribute("aria-label")).toBe("Loading...");
    const skeleton = loadingContainer.querySelector(
      '[role="status"][aria-hidden="true"]'
    ) as HTMLElement;
    expect(skeleton).toBeTruthy();
    expect(skeleton.className).toContain("w-full");
    expect(skeleton.className).toContain("max-w-sm");
    expect(skeleton.querySelectorAll(".animate-pulse")).toHaveLength(3);
    const exposedStatuses = [
      loadingContainer,
      ...Array.from(loadingContainer.querySelectorAll('[role="status"]')),
    ].filter((element) => element.closest('[aria-hidden="true"]') === null);
    expect(exposedStatuses).toEqual([loadingContainer]);
    expect(loadingContainer.className).toContain("dcf-fieldset-loading");
    const fieldsetSheet = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/fieldset/fieldset.css"),
      "utf8"
    );
    expect(fieldsetSheet).not.toMatch(/\.dcf-fieldset-loading\s*>\s*\[role="status"\]/);
    expect(fieldsetSheet).not.toContain("width: 30px");
    const sheetWithoutComments = fieldsetSheet.replace(/\/\*[\s\S]*?\*\//g, "");
    const rules = new Map<string, string>();
    for (const match of sheetWithoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const selector of match[1].split(",").map((part) => part.trim())) {
        rules.set(selector, match[2]);
      }
    }
    const selectors = Array.from(rules.keys());
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(
        /^\.dcf-fieldset-component(?:[ .:[]|$)/.test(selector) ||
          /^\.dcf-fieldset-(?:read-item|loading)(?:[ .:[]|$)/.test(selector)
      ).toBe(true);
    }
    expect(
      selectors.some((selector) =>
        /^\.dcf-fieldset-component\s+\.dcf-fieldset-(?:read-item|loading)/.test(
          selector
        )
      )
    ).toBe(false);
    expect(
      selectors.some((selector) => /^\.dcf-max-message-container(?:[ .:[]|$)/.test(selector))
    ).toBe(false);
    expect(rules.get(".dcf-fieldset-loading")).toMatch(/height:\s*50%/);
    expect(rules.get(".dcf-fieldset-loading")).toMatch(/display:\s*flex/);
    expect(rules.get(".dcf-fieldset-loading")).toMatch(
      /justify-content:\s*center/
    );
    expect(rules.get(".dcf-fieldset-read-item")).toMatch(
      /border:\s*1px solid var\(--dcf-color-gray-3\)/
    );
    expect(rules.get(".dcf-fieldset-read-item")).toMatch(
      /border-radius:\s*0\.75rem/
    );
    expect(rules.get(".dcf-fieldset-read-item")).toMatch(
      /padding:\s*var\(--dcf-padding-small\)/
    );
    expect(rules.get(".dcf-fieldset-read-item")).toMatch(
      /margin-bottom:\s*var\(--dcf-margin-small\)\s*!important/
    );
    expect(rules.get(".dcf-fieldset-read-item label")).toMatch(
      /width:\s*100%\s*!important/
    );
    expect(rules.get(".dcf-fieldset-read-item.dcf-accordion")).toMatch(
      /margin-top:\s*0\.5rem/
    );
    expect(rules.get(".dcf-fieldset-component .dcf-fieldset-content")).toMatch(
      /overflow-x:\s*clip/
    );
    expect(loading.container.querySelector(".dcf-card")).toBeNull();
    expect(loading.container.querySelector(".dcf-fieldset-read-item")).toBeNull();
    loading.unmount();

    const empty = renderFieldset({
      operation: "read",
      _data: [],
      title: "Contacts",
      description: "Saved contacts",
      node,
    });
    expect(empty.container.querySelector(".dcf-card")).toBeTruthy();
    expect(
      empty.container.querySelector("[role='heading'][aria-level='3']")
        ?.textContent
    ).toBe("Contacts");
    expect(empty.container.textContent).toContain("Saved contacts");
    expect(empty.container.textContent).toContain("No items found.");
    expect(empty.container.querySelector(".dcf-fieldset-read-item")).toBeNull();
    empty.unmount();

    const read = renderFieldset({
      operation: "read",
      _data: [
        { name: "Ann", secret: "s" },
        { name: "Bob", secret: "t" },
      ],
      node,
    });
    const items = Array.from(
      read.container.querySelectorAll(".dcf-fieldset-read-item")
    );
    expect(items).toHaveLength(2);
    items.forEach((item) => {
      expect(item.className).toContain("dcf-accordion");
      expect(
        item.querySelectorAll("[data-testid='fieldset-probe']")
      ).toHaveLength(1);
    });
    expect(read.container.textContent).not.toContain("secret");
    const probes = Array.from(
      read.container.querySelectorAll("[data-testid='fieldset-probe']")
    );
    expect(probes.map((probe) => probe.getAttribute("data-value"))).toEqual([
      "Ann",
      "Bob",
    ]);
    expect(read.container.querySelector(".dcf-fieldset-component")).toBeNull();
    read.unmount();

    const included = renderFieldset({
      operation: "read",
      includeHidden: true,
      _data: [{ name: "Ann", secret: "s" }],
      node,
    });
    const includedItems = included.container.querySelectorAll(
      ".dcf-fieldset-read-item"
    );
    expect(includedItems).toHaveLength(1);
    const includedProbes = Array.from(
      includedItems[0].querySelectorAll("[data-testid='fieldset-probe']")
    );
    expect(includedProbes).toHaveLength(2);
    expect(
      includedProbes.some((probe) => probe.hasAttribute("hidden"))
    ).toBe(true);
    included.unmount();
  });

  it("refreshes from data retains valid groups clears and overrides every theme slot", async () => {
    const node = buildNode().node;
    const refreshArray = buildArray([{}], ["name"]);
    const refreshRoot = new RgxFormGroup({ items: refreshArray });
    const refreshed = renderFieldset({
      operation: "create",
      parentForm: refreshRoot,
      childOf: "items",
      _data: undefined,
      node,
    });
    expect(refreshArray.length).toBe(1);
    const raw = { parse: jest.fn(() => "parsed") };
    act(() => {
      refreshed.rerender({
        operation: "create",
        parentForm: refreshRoot,
        childOf: "items",
        _data: [{ name: raw }],
        node,
      });
    });
    expect((refreshArray.at(0) as RgxFormGroup).get("name")?.value).toBe(raw);
    expect(raw.parse).not.toHaveBeenCalled();
    refreshed.unmount();

    const retentionArray = buildArray([{}], ["id", "name"], {
      name: requiredValidator,
    });
    (retentionArray as unknown as KeyValue)["componentProps"] = {
      pk: "id",
      isMultiple: true,
    };
    const retentionRoot = new RgxFormGroup({ items: retentionArray });
    const retentionRef = React.createRef<DecafFieldsetHandle>();
    const retention = renderFieldset({
      operation: "create",
      parentForm: retentionRoot,
      childOf: "items",
      pk: "id",
      required: true,
      ref: retentionRef,
      node,
    });
    act(() => {
      (retentionArray.at(0) as RgxFormGroup).setValue({
        id: "p1",
        name: "Saved",
      });
    });
    await act(async () => {
      await retentionRef.current?.handleCreateItem();
    });
    expect(retentionArray.length).toBe(2);
    act(() => {
      (retentionArray.at(1) as RgxFormGroup).setValue({
        id: "p2",
        name: "Held",
      });
    });
    await act(async () => {
      await retentionRef.current?.handleCreateItem();
    });
    expect(retentionArray.length).toBe(3);
    expect(itemTexts(retention.container).map((t) => t.trim())).toEqual([
      "1. p1Saved",
      "2. p2Held",
    ]);
    act(() => {
      (retentionArray.at(0) as RgxFormGroup).disable();
    });
    act(() => {
      retentionRef.current?.handleReorderItems({
        detail: { from: 0, to: 1, complete: jest.fn() },
      });
    });
    expect(itemTexts(retention.container).map((t) => t.trim())).toEqual([
      "1. p2Held",
      "2. p1Saved",
    ]);
    expect((retentionArray.at(1) as RgxFormGroup).disabled).toBe(true);
    const data = RgxFormService.getFormData(
      retentionRoot as unknown as RgxFormGroup
    );
    expect((data["items"] as KeyValue[]).map((item) => item["id"])).toEqual([
      "p2",
      "p1",
    ]);
    const partialGroup = retentionArray.at(2) as RgxFormGroup;
    act(() => {
      partialGroup.get("id")?.setValue("p3");
    });
    const partialData = RgxFormService.getFormData(
      retentionRoot as unknown as RgxFormGroup
    );
    expect((partialData["items"] as KeyValue[]).map((item) => item["id"])).toEqual([
      "p2",
      "p1",
      "p3",
    ]);

    act(() => retentionRef.current?.handleClear());
    expect(retentionArray.disabled).toBe(true);
    expect(retention.container.querySelector(".dcf-fieldset-item-card")).toBeNull();
    const clearedRoot = retention.container.querySelector(
      ".dcf-fieldset-component"
    ) as HTMLElement;
    expect(clearedRoot.classList.contains("dcf-empty")).toBe(true);
    expect(clearedRoot.classList.contains("dcf-open")).toBe(false);
    expect(retention.container.querySelector(".pt-2")).toBeNull();
    retention.unmount();

    const themeArray = buildArray(
      [
        { id: "u1", name: "One" },
        { id: "u2", name: "Two" },
      ],
      ["id", "name"],
      { name: requiredValidator }
    );
    const themeNode = buildNode().node;
    const themeProps: DecafFieldsetProps = {
      operation: "create",
      parentForm: new RgxFormGroup({ items: themeArray }),
      childOf: "items",
      pk: "id",
      required: true,
      max: 2,
      borders: true,
      title: "Contacts",
      description: "Add contacts",
      _data: [
        { id: "u1", name: "One" },
        { id: "u2", name: "Two" },
      ],
      node: themeNode,
    };
    const themed = renderFieldset(themeProps);
    expectThemeOverrideRendered({
      theme: fieldsetTheme,
      container: themed.container,
      rerender: (theme) => themed.rerender({ ...themeProps, theme }),
    });
    themed.unmount();

    for (const gap of ["default", "small", "medium", "large", "none"] as const) {
      const gapArray = buildArray([{}], ["name"]);
      const gapProps: DecafFieldsetProps = {
        operation: "create",
        parentForm: gapArray,
        childOf: "items",
        multiple: false,
        gap,
        borders: true,
        title: "Contacts",
        description: "Add contacts",
        node: buildNode([{ name: "name" }]).node,
      };
      const gapRender = renderFieldset(gapProps);
      expectThemeOverrideRendered({
        theme: fieldsetTheme,
        container: gapRender.container,
        rerender: (theme) => gapRender.rerender({ ...gapProps, theme }),
      });
      gapRender.unmount();
    }

    const readArray = buildArray([{}], ["name"]);
    const readProps: DecafFieldsetProps = {
      operation: "read",
      parentForm: readArray,
      title: "Contacts",
      description: "Saved contacts",
      _data: [{ name: "Ann" }],
      node: buildNode([{ name: "name" }]).node,
    };
    const readThemed = renderFieldset(readProps);
    expectThemeOverrideRendered({
      theme: fieldsetTheme,
      container: readThemed.container,
      rerender: (theme) => readThemed.rerender({ ...readProps, theme }),
    });
    readThemed.unmount();

    const loadingProps: DecafFieldsetProps = {
      operation: "read",
      refreshing: true,
      node,
    };
    const loadingThemed = renderFieldset(loadingProps);
    expectThemeOverrideRendered({
      theme: fieldsetTheme,
      container: loadingThemed.container,
      rerender: (theme) => loadingThemed.rerender({ ...loadingProps, theme }),
    });
    loadingThemed.unmount();
  });

  it("propagates page childOf and pages into a nested fieldset active layout", async () => {
    layoutRecords = [];
    RgxComponentRegistry.registerStrict(
      "ngx-decaf-layout",
      LayoutProbe as unknown as React.ComponentType,
      { kind: "display", override: true }
    );
    try {
      const root = new RgxFormGroup({
        category: new RgxFormGroup({ name: new RgxFormControl("") }),
      });
      const node = buildNode([{ name: "name" }], {
        page: 1,
        childOf: "category",
        pages: 3,
      }).node;
      const view = renderFieldset({
        operation: "create",
        parentForm: root,
        childOf: "category",
        multiple: false,
        node,
      });
      await waitFor(() => expect(layoutRecords.length).toBeGreaterThan(0));
      const active = layoutRecords[layoutRecords.length - 1];
      expect(active["page"]).toBe(1);
      expect(active["childOf"]).toBe("category");
      expect(active["pages"]).toBe(3);
      view.unmount();
    } finally {
      RgxComponentRegistry.registerStrict(
        "ngx-decaf-layout",
        DecafLayout as unknown as React.ComponentType,
        { kind: "display", override: true }
      );
    }
  });

  it("registers a nested fieldset page control in the page group without throwing", async () => {
    registerDefaultComponents();
    const addSpy = jest.spyOn(RgxFormService, "addControlFromProps");
    const translate = new RgxTranslateService("en", "en");
    const view = render(
      <RgxServicesProvider translateService={translate}>
        <DecafRenderer
          model={new PagedFieldsetWizardModel()}
          globals={{ operation: OperationKeys.CREATE }}
        />
      </RgxServicesProvider>
    );
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-testid="fieldset-form-area"]')
      ).toBeTruthy()
    );
    expect(view.container.textContent).toContain("nested.name.label");
    const nestedRegistration = addSpy.mock.calls.find(
      ([, props, parentProps]) =>
        String(props?.["name"] ?? "") === "name" &&
        Number(parentProps?.["pages"]) === 3 &&
        Number(props?.["page"] ?? parentProps?.["page"]) === 1
    );
    expect(nestedRegistration).toBeDefined();
    view.unmount();
  });
});
