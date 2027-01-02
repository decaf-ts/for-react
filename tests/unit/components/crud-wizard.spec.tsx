/**
 * @module tests/unit/components/crud-wizard.spec
 * @description Proves the `DecafCrudWizard` contract: folder/theme parity/stories/registration,
 * page titles/clamping/start page and step tokens, validation/page events/submit payload and
 * ValidationError, the sync/async page gate with busy guard and destroy, and the sectioned
 * mode, projected actions, nested `childOf`, hidden filtering and theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ValidationError } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import type { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { RgxRenderNode, RgxRenderSession } from "../../../src/lib/engine/render-tree";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import type { KeyValue } from "../../../src/lib/engine/types";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  CRUD_WIZARD_PAGE_CHANGE_HANDLER,
  DecafCrudWizard,
  type DecafCrudWizardHandle,
  type DecafCrudWizardProps,
  type ICrudWizardPageEvent,
} from "../../../src/lib/components/crud-wizard/DecafCrudWizard";
import { crudWizardTheme } from "../../../src/lib/components/crud-wizard/theme";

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

interface FieldSpec {
  name: string;
  value?: unknown;
  required?: boolean;
}

function buildPageArray(pages: FieldSpec[][]): RgxFormArray {
  return new RgxFormArray(
    pages.map(
      (fields) =>
        new RgxFormGroup(
          Object.fromEntries(
            fields.map((field) => [
              field.name,
              new RgxFormControl(field.value ?? "", {
                validators: field.required ? [requiredValidator] : undefined,
              }),
            ])
          )
        )
    )
  );
}

function ProbeField(props: Record<string, unknown>): React.ReactElement {
  return (
    <div
      data-testid="wizard-field"
      data-name={String(props["name"] ?? "")}
      data-page={String(props["page"] ?? "")}
      hidden={props["hidden"] === true ? true : undefined}
    />
  );
}

interface ChildSpec {
  name: string;
  page?: number;
  extra?: KeyValue;
}

function buildWizardNode(
  children: ChildSpec[] = [],
  props: KeyValue = {}
): { session: RgxRenderSession; node: RgxRenderNode } {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "wizard",
    tag: "ngx-decaf-crud-wizard",
    kind: "field",
    session,
    props,
    componentType: DecafCrudWizard as unknown as React.ComponentType,
  });
  children.forEach((child, index) => {
    node.children.push(
      new RgxRenderNode({
        id: `child-${child.name}-${index}`,
        tag: "wizard-probe",
        kind: "field",
        session,
        props: {
          name: child.name,
          page: child.page ?? 1,
          ...(child.extra ?? {}),
        },
        componentType: ProbeField as unknown as React.ComponentType,
      })
    );
  });
  return { session, node };
}

function renderWizard(
  props: DecafCrudWizardProps = {},
  options: { router?: Partial<RgxRouterService> } = {}
) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafCrudWizardProps) => (
    <RgxServicesProvider
      translateService={translate}
      routerService={options.router as RgxRouterService | undefined}
    >
      <DecafCrudWizard {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafCrudWizardProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender, translate };
}

function currentStep(container: HTMLElement): string {
  return container.querySelector("[aria-current='step']")?.textContent?.trim() ?? "";
}

const TITLES = [
  { title: "Page one", description: "Page one description" },
  { title: "Page two", description: "Page two description" },
  { title: "Page three", description: "Page three description" },
];

describe("DecafCrudWizard", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    cleanup();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories and registration", () => {
    for (const file of [
      "src/lib/components/crud-wizard/DecafCrudWizard.tsx",
      "src/lib/components/crud-wizard/theme.ts",
      "src/lib/components/crud-wizard/README.md",
      "src/lib/components/crud-wizard/DecafCrudWizard.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/crud-wizard/theme.ts");
    for (const line of themeSource.split("\n").filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/crud-wizard/theme.ts");
    expect(crudWizardTheme).toEqual(reference["crudWizardTheme"]);
    expect(Object.keys(crudWizardTheme)).toHaveLength(25);
    expect(themeSource).toContain("export interface ICrudWizardTheme");
    expect(themeSource).toContain("as const satisfies ICrudWizardTheme");

    const story = read("src/lib/components/crud-wizard/DecafCrudWizard.stories.tsx");
    for (const name of [
      "Default",
      "States",
      "wizard",
      "startPageTwo",
      "sectioned",
      "SlowSave",
      "RefusedSave",
      "ProjectedActions",
      "Gaps",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([name, true]);
    }
    const componentSource = read("src/lib/components/crud-wizard/DecafCrudWizard.tsx");
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(CRUD_WIZARD_PAGE_CHANGE_HANDLER).toBe("pageChange");

    const ref = React.createRef<DecafCrudWizardHandle>();
    renderWizard({ ref, pages: 1 });
    expect(typeof ref.current?.handleNext).toBe("function");
    expect(typeof ref.current?.handleBack).toBe("function");
  });

  it("resolves pages titles clamping and start page with disabled Back on page one", () => {
    const numeric = renderWizard({ pages: 3 });
    expect(numeric.container.querySelectorAll(".dcf-crud-wizard-step")).toHaveLength(3);
    expect(currentStep(numeric.container)).toBe("1");
    const back = numeric.container.querySelector(
      ".dcf-crud-wizard-back"
    ) as HTMLButtonElement;
    expect(back.disabled).toBe(true);
    numeric.unmount();

    const titled = renderWizard({ pages: 3, pageTitles: TITLES });
    expect(titled.container.textContent).toContain("Page one");
    expect(titled.container.textContent).toContain("Page one description");
    titled.unmount();

    const arrayWins = renderWizard({
      pages: [{ title: "Page two", description: "" }],
      pageTitles: TITLES,
    });
    expect(arrayWins.container.querySelectorAll(".dcf-crud-wizard-step")).toHaveLength(1);
    expect(arrayWins.container.textContent).toContain("Page two");
    arrayWins.unmount();

    const coerced = renderWizard({ pages: 3, startPage: 0 });
    expect(currentStep(coerced.container)).toBe("1");
    expect(
      (coerced.container.querySelector(".dcf-crud-wizard-back") as HTMLButtonElement)
        .disabled
    ).toBe(true);
    coerced.unmount();

    const started = renderWizard({ pages: 3, pageTitles: TITLES, startPage: 2 });
    expect(currentStep(started.container)).toBe("2");
    expect(
      (started.container.querySelector(".dcf-crud-wizard-back") as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      started.container.querySelector(`.${crudWizardTheme.stepPassed.split(" ")[0]}`)
    ).toBeTruthy();
    expect(
      started.container.querySelector(`.${crudWizardTheme.stepUpcoming.split(" ")[0]}`)
    ).toBeTruthy();
    expect(
      started.container.querySelector(".dcf-crud-wizard-connector-passed")
    ).toBeTruthy();
    expect(started.container.textContent).toContain("Page two");
    expect(started.container.textContent).toContain("Page two description");
    started.unmount();

    const clamped = buildWizardNode([
      { name: "early", page: -4 },
      { name: "late", page: 9 },
    ]);
    const sectioned = renderWizard({
      node: clamped.node,
      paginated: false,
      pages: [{ title: "A", description: "" }, { title: "B", description: "" }],
    });
    const sections = Array.from(
      sectioned.container.querySelectorAll("section.dcf-crud-wizard-section")
    );
    expect(sections).toHaveLength(2);
    const names = (section: Element) =>
      Array.from(section.querySelectorAll("[data-testid='wizard-field']")).map(
        (field) => field.getAttribute("data-name")
      );
    expect(names(sections[0])).toEqual(["early"]);
    expect(names(sections[1])).toEqual(["late"]);
    sectioned.unmount();
  });

  it("resolves the submit event name through the base form hook rules", () => {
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
    ];
    for (const entry of cases) {
      const formGroup = buildPageArray([[{ name: "a" }]]);
      const onSubmit = jest.fn();
      const ref = React.createRef<DecafCrudWizardHandle>();
      const rendered = renderWizard({
        formGroup,
        pages: [TITLES[0]],
        handlers: entry.handlers,
        action: entry.action,
        onSubmit,
        ref,
      });
      act(() => ref.current?.handleNext(true));
      expect([entry.expected, onSubmit.mock.calls[0]?.[0]?.name]).toEqual([
        entry.expected,
        entry.expected,
      ]);
      rendered.unmount();
    }
  });

  it("validates pages emits page events and submits the merged payload", () => {
    const formGroup = buildPageArray([
      [{ name: "a", required: true }],
      [{ name: "b" }],
    ]);
    const { node } = buildWizardNode([]);
    const emit = jest.spyOn(node, "emit");
    const onPage = jest.fn();
    const onSubmit = jest.fn();
    const ref = React.createRef<DecafCrudWizardHandle>();
    const rendered = renderWizard({
      node,
      formGroup,
      pages: TITLES.slice(0, 2),
      onPage,
      onSubmit,
      ref,
    });
    act(() => ref.current?.handleNext(false));
    expect(onPage).not.toHaveBeenCalled();
    expect(currentStep(rendered.container)).toBe("1");

    act(() => (formGroup.at(0) as RgxFormGroup).setValue({ a: "ok" }));
    act(() => ref.current?.handleNext(false));
    expect(onPage).toHaveBeenNthCalledWith(1, {
      page: 1,
      total: 2,
      data: { a: "ok" },
      completed: true,
      direction: "next",
    });
    expect(onPage).toHaveBeenNthCalledWith(2, {
      page: 2,
      total: 2,
      data: { b: "" },
      completed: false,
      direction: "next",
    });
    expect(currentStep(rendered.container)).toBe("2");

    act(() => (formGroup.at(1) as RgxFormGroup).setValue({ b: "done" }));
    act(() => ref.current?.handleNext(true));
    expect(onPage).toHaveBeenNthCalledWith(3, {
      page: 2,
      total: 2,
      data: { b: "done" },
      completed: true,
      direction: "next",
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.data).toEqual({ a: "ok", b: "done" });
    expect(payload.name).toBe(ComponentEventNames.SUBMIT);
    expect(payload.component).toBe("CrudWizardComponent");
    expect(emit.mock.calls.some((call) => call[0] === "pageEvent")).toBe(true);
    expect(
      emit.mock.calls.some((call) => call[0] === "submitEvent" && call[1] === payload)
    ).toBe(true);

    act(() => ref.current?.handleBack());
    expect(onPage).toHaveBeenNthCalledWith(4, {
      page: 1,
      total: 2,
      data: { a: "ok" },
      completed: false,
      direction: "back",
    });
    expect(currentStep(rendered.container)).toBe("1");
    rendered.unmount();

    const invalidGroup = buildPageArray([[{ name: "first", required: true }]]);
    const invalidNode = buildWizardNode([]).node;
    const invalidEmit = jest.spyOn(invalidNode, "emit");
    const invalidSubmit = jest.fn();
    const invalidRef = React.createRef<DecafCrudWizardHandle>();
    const invalid = renderWizard({
      node: invalidNode,
      formGroup: invalidGroup,
      pages: [{ title: "One", description: "" }],
      isModalChild: true,
      notifyOnInvalidSubmit: true,
      onSubmit: invalidSubmit,
      ref: invalidRef,
    });
    act(() => invalidRef.current?.handleNext(true));
    const validationCall = invalidEmit.mock.calls.find(
      (call) =>
        call[0] === "submitEvent" &&
        (call[1] as KeyValue)["name"] === ComponentEventNames.VALIDATION_ERROR
    );
    expect(validationCall).toBeTruthy();
    expect((validationCall![1] as KeyValue)["data"]).toBeInstanceOf(ValidationError);
    expect(invalidSubmit).toHaveBeenCalledTimes(1);
    invalid.unmount();

    invalidEmit.mockClear();
    const silent = renderWizard({
      node: invalidNode,
      formGroup: invalidGroup,
      pages: [{ title: "One", description: "" }],
      isModalChild: true,
      notifyOnInvalidSubmit: false,
      onSubmit: invalidSubmit,
      ref: invalidRef,
    });
    act(() => invalidRef.current?.handleNext(true));
    expect(
      invalidEmit.mock.calls.some(
        (call) =>
          call[0] === "submitEvent" &&
          (call[1] as KeyValue)["name"] === ComponentEventNames.VALIDATION_ERROR
      )
    ).toBe(false);
    expect(invalidSubmit).toHaveBeenCalledTimes(1);
    silent.unmount();
  });

  it("runs the page gate sync async with busy guard and destroy", async () => {
    const makePages = () =>
      buildPageArray([
        [{ name: "field1", value: "value1" }],
        [{ name: "field2", value: "value2" }],
      ]);
    const ref = React.createRef<DecafCrudWizardHandle>();

    const refusedGate = jest.fn().mockReturnValue(false);
    const refusedEvents: ICrudWizardPageEvent[] = [];
    const refused = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: { [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: refusedGate },
      onPage: (event) => refusedEvents.push(event),
      ref,
    });
    act(() => ref.current?.handleNext(false));
    expect(refusedGate).toHaveBeenCalledTimes(1);
    expect(refusedGate).toHaveBeenCalledWith({
      page: 1,
      total: 2,
      data: { field1: "value1" },
      completed: true,
      direction: "next",
    });
    expect(currentStep(refused.container)).toBe("1");
    expect(refusedEvents.some((event) => !event.completed)).toBe(false);
    expect(
      (refused.container.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement)
        .disabled
    ).toBe(false);
    refused.unmount();

    const throwing = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: {
        [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: jest.fn(() => {
          throw new Error("boom");
        }),
      },
      ref,
    });
    act(() => {
      expect(() => ref.current?.handleNext(false)).not.toThrow();
    });
    expect(currentStep(throwing.container)).toBe("1");
    expect(
      (throwing.container.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement)
        .disabled
    ).toBe(false);
    throwing.unmount();

    const allowed = jest.fn().mockReturnValue(true);
    const sync = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: { [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: allowed },
      ref,
    });
    act(() => ref.current?.handleNext(false));
    expect(allowed).toHaveBeenCalledTimes(1);
    expect(currentStep(sync.container)).toBe("2");
    expect(
      (sync.container.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement)
        .disabled
    ).toBe(false);
    sync.unmount();

    const emptyGate = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: { [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: jest.fn() },
      ref,
    });
    act(() => ref.current?.handleNext(false));
    expect(currentStep(emptyGate.container)).toBe("2");
    emptyGate.unmount();

    let resolveGate!: (value?: boolean | void) => void;
    const pending = new Promise<boolean | void>((resolve) => {
      resolveGate = resolve;
    });
    const slowGate = jest.fn().mockReturnValue(pending);
    const slow = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: { [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: slowGate },
      ref,
    });
    const nextButton = () =>
      slow.container.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement;
    const backButton = () =>
      slow.container.querySelector(".dcf-crud-wizard-back") as HTMLButtonElement;
    act(() => {
      fireEvent.click(nextButton());
    });
    expect(slowGate).toHaveBeenCalledTimes(1);
    expect(currentStep(slow.container)).toBe("1");
    expect(slow.container.querySelector("form")?.getAttribute("aria-busy")).toBe("true");
    expect(nextButton().disabled).toBe(true);
    expect(backButton().disabled).toBe(true);
    const spinner = slow.container.querySelector(
      ".dcf-crud-wizard-next [role='status']"
    ) as HTMLElement | null;
    expect(spinner).toBeTruthy();
    expect(spinner?.querySelector(".sr-only")?.textContent?.trim()).toBeTruthy();
    act(() => {
      fireEvent.click(nextButton());
      ref.current?.handleNext(false);
      ref.current?.handleBack();
    });
    expect(slowGate).toHaveBeenCalledTimes(1);
    expect(currentStep(slow.container)).toBe("1");
    await act(async () => {
      resolveGate(true);
      await pending;
    });
    await waitFor(() => expect(currentStep(slow.container)).toBe("2"));
    expect(nextButton().disabled).toBe(false);
    expect(slow.container.querySelector("form")?.getAttribute("aria-busy")).toBeNull();
    slow.unmount();

    let rejectGate!: (reason?: unknown) => void;
    const rejected = new Promise<boolean | void>((_, reject) => {
      rejectGate = reject;
    });
    const rejection = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: {
        [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: jest.fn().mockReturnValue(rejected),
      },
      ref,
    });
    act(() => ref.current?.handleNext(false));
    expect(rejection.container.querySelector("form")?.getAttribute("aria-busy")).toBe(
      "true"
    );
    await act(async () => {
      rejectGate(new Error("save failed"));
      await rejected.catch(() => undefined);
    });
    await waitFor(() =>
      expect(
        rejection.container.querySelector("form")?.getAttribute("aria-busy")
      ).toBeNull()
    );
    expect(currentStep(rejection.container)).toBe("1");
    expect(
      (rejection.container.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement)
        .disabled
    ).toBe(false);
    rejection.unmount();

    let resolveDestroy!: (value?: boolean | void) => void;
    const destroyedPromise = new Promise<boolean | void>((resolve) => {
      resolveDestroy = resolve;
    });
    const destroyNode = buildWizardNode([]).node;
    const destroyEmit = jest.spyOn(destroyNode, "emit");
    const destroySubmit = jest.fn();
    const doomed = renderWizard({
      node: destroyNode,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      handlers: {
        [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: jest.fn().mockReturnValue(destroyedPromise),
      },
      onSubmit: destroySubmit,
      ref,
    });
    act(() => ref.current?.handleNext(true));
    doomed.unmount();
    await act(async () => {
      resolveDestroy(true);
      await destroyedPromise;
      await Promise.resolve();
    });
    expect(destroySubmit).not.toHaveBeenCalled();
    expect(destroyEmit.mock.calls.some((call) => call[0] === "submitEvent")).toBe(false);

    const lastGate = jest
      .fn()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const lastSubmit = jest.fn();
    const last = renderWizard({
      node: buildWizardNode([]).node,
      formGroup: makePages(),
      pages: TITLES.slice(0, 2),
      startPage: 2,
      handlers: { [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: lastGate },
      onSubmit: lastSubmit,
      ref,
    });
    act(() => ref.current?.handleNext(true));
    expect(lastGate).toHaveBeenCalledTimes(1);
    expect(lastGate).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, total: 2, completed: true })
    );
    expect(lastSubmit).not.toHaveBeenCalled();
    expect(currentStep(last.container)).toBe("2");
    act(() => ref.current?.handleNext(true));
    expect(lastSubmit).toHaveBeenCalledTimes(1);
    last.unmount();
  });

  it("renders sections in non paginated mode projects actions and overrides every theme slot", () => {
    const router = { backToLastPage: jest.fn() };
    const flatGroup = new RgxFormGroup({
      a: new RgxFormControl("alpha"),
      b: new RgxFormControl("beta"),
    });
    const { node } = buildWizardNode([
      { name: "a", page: 1 },
      { name: "b", page: 2 },
    ]);
    const sectionEvents: ICrudWizardPageEvent[] = [];
    const sectionSubmit = jest.fn();
    const ref = React.createRef<DecafCrudWizardHandle>();
    const sectioned = renderWizard(
      {
        node,
        formGroup: flatGroup,
        paginated: false,
        pages: TITLES.slice(0, 2),
        ref,
        onPage: (event) => sectionEvents.push(event),
        onSubmit: sectionSubmit,
      },
      { router }
    );
    const sections = Array.from(
      sectioned.container.querySelectorAll("section.dcf-crud-wizard-section")
    );
    expect(sections).toHaveLength(2);
    expect(sections[0].querySelector("h2")?.textContent).toBe("Page one");
    expect(sections[0].querySelector("p")?.textContent).toBe("Page one description");
    expect(
      sections[0].querySelector("[data-testid='wizard-field']")?.getAttribute("data-name")
    ).toBe("a");
    expect(
      sectioned.container.querySelectorAll("[data-testid='wizard-field']")
    ).toHaveLength(2);
    const buttons = Array.from(
      sectioned.container.querySelectorAll(".dcf-crud-wizard-buttons button")
    ) as HTMLButtonElement[];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([
      "Cancel",
      "Submit",
    ]);
    act(() => {
      fireEvent.click(buttons[0]);
    });
    expect(router.backToLastPage).toHaveBeenCalledTimes(1);
    act(() => {
      fireEvent.click(buttons[1]);
    });
    expect(sectionEvents).toHaveLength(1);
    expect(sectionEvents[0]).toEqual({
      page: 1,
      total: 2,
      data: { a: "alpha", b: "beta" },
      completed: true,
      direction: "next",
    });
    expect(sectionSubmit).toHaveBeenCalledTimes(1);
    expect(sectionSubmit.mock.calls[0][0].data).toEqual({ a: "alpha", b: "beta" });
    sectioned.unmount();

    const actionsBase: DecafCrudWizardProps = {
      node: buildWizardNode([]).node,
      formGroup: buildPageArray([
        [{ name: "a", value: "x" }],
        [{ name: "b", value: "y" }],
      ]),
      pages: TITLES.slice(0, 2),
      startPage: 2,
    };
    const actions = renderWizard({
      ...actionsBase,
      children: [
        <button key="draft" type="button" data-testid="draft">
          Save draft
        </button>,
        <button key="preview" type="button" data-testid="preview">
          Preview
        </button>,
      ],
    });
    const actionsRow = actions.container.querySelector(
      ".dcf-crud-wizard-buttons"
    ) as HTMLElement;
    const ordered = Array.from(actionsRow.children) as HTMLElement[];
    expect(ordered).toHaveLength(4);
    expect(ordered[0].className).toContain("dcf-crud-wizard-back");
    expect(ordered[1].getAttribute("data-testid")).toBe("draft");
    expect(ordered[2].getAttribute("data-testid")).toBe("preview");
    expect(ordered[3].className).toContain("dcf-crud-wizard-next");
    actions.unmount();

    const strengths = new RgxFormArray([
      new RgxFormGroup({
        amount: new RgxFormControl("", { validators: [requiredValidator] }),
      }),
    ]);
    const product = new RgxFormGroup({ code: new RgxFormControl("enabled") });
    const root = new RgxFormGroup({
      product,
      epi: new RgxFormGroup({ strengths }),
    });
    const nestedSubmit = jest.fn();
    const nestedRef = React.createRef<DecafCrudWizardHandle>();
    const nested = renderWizard({
      parentForm: root,
      childOf: "epi.strengths",
      pages: [{ title: "Strengths", description: "" }],
      onSubmit: nestedSubmit,
      ref: nestedRef,
    });
    expect(product.enabled).toBe(true);
    expect(product.get("code")?.enabled).toBe(true);
    act(() => nestedRef.current?.handleNext(true));
    expect(nestedSubmit).not.toHaveBeenCalled();
    act(() => (strengths.at(0) as RgxFormGroup).get("amount")?.setValue("ready"));
    act(() => nestedRef.current?.handleNext(true));
    expect(nestedSubmit).toHaveBeenCalledTimes(1);
    expect(nestedSubmit.mock.calls[0][0].data).toEqual({ amount: "ready" });
    nested.unmount();

    const filteredNode = buildWizardNode([
      { name: "visible", page: 1 },
      { name: "hidden", page: 1, extra: { visibility: { hidden: true } } },
    ]).node;
    const filtered = renderWizard({
      node: filteredNode,
      paginated: false,
      pages: [{ title: "One", description: "" }],
    });
    expect(
      Array.from(
        filtered.container.querySelectorAll("[data-testid='wizard-field']")
      ).map((field) => field.getAttribute("data-name"))
    ).toEqual(["visible"]);
    filtered.unmount();

    const included = renderWizard({
      node: buildWizardNode([
        { name: "visible", page: 1 },
        { name: "hidden", page: 1, extra: { visibility: { hidden: true } } },
      ]).node,
      paginated: false,
      includeHidden: true,
      pages: [{ title: "One", description: "" }],
    });
    expect(
      Array.from(
        included.container.querySelectorAll("[data-testid='wizard-field']")
      ).map((field) => field.getAttribute("data-name"))
    ).toEqual(["visible", "hidden"]);
    const cols = Array.from(
      included.container.querySelectorAll(".dcf-grid > div")
    ) as HTMLElement[];
    expect(cols.some((col) => col.classList.contains("dcf-hidden"))).toBe(true);
    included.unmount();

    const themed = renderWizard(actionsBase);
    expectThemeOverrideRendered({
      theme: crudWizardTheme,
      container: themed.container,
      rerender: (theme) => themed.rerender({ ...actionsBase, theme }),
    });
    themed.unmount();

    const sectionedThemeBase: DecafCrudWizardProps = {
      node: buildWizardNode([]).node,
      formGroup: flatGroup,
      paginated: false,
      pages: TITLES.slice(0, 2),
    };
    const themedSectioned = renderWizard(sectionedThemeBase);
    expectThemeOverrideRendered({
      theme: {
        host: crudWizardTheme.host,
        form: crudWizardTheme.form,
        section: crudWizardTheme.section,
        sectionTitle: crudWizardTheme.sectionTitle,
        sectionDescription: crudWizardTheme.sectionDescription,
        fieldsContainer: crudWizardTheme.fieldsContainer,
        layoutRowGap: crudWizardTheme.layoutRowGap,
        buttonsContainer: crudWizardTheme.buttonsContainer,
      },
      container: themedSectioned.container,
      rerender: (theme) =>
        themedSectioned.rerender({ ...sectionedThemeBase, theme }),
    });
    themedSectioned.unmount();
  });
});
