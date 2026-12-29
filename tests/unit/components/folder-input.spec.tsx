/**
 * @module tests/unit/components/folder-input.spec
 * @description Proves the `DecafFolderInput` contract: label and composed kit input, browse
 * buttons and reserved padding, read branch, handler resolution through the prop and node
 * registry, folder listing, crumbs, up row, rootPath bounds, folder selection and announcements,
 * pickFolder answers and errors, inline folder creation, stale answer dropping, keyboard model,
 * focus moves, outputs, described-by ids, accessible names, live region and theme override.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import {
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafFolderInput,
  FOLDER_INPUT_CREATE_FOLDER_HANDLER,
  FOLDER_INPUT_LIST_FOLDERS_HANDLER,
  FOLDER_INPUT_PICK_FOLDER_HANDLER,
  pickFolderFromBrowser,
  type DecafFolderInputProps,
  type IFolderInputEntry,
  type IFolderInputFolder,
  type IFolderInputListing,
} from "../../../src/lib/components/form-elements/folder-input/DecafFolderInput";
import {
  folderInputTheme,
  type IFolderInputTheme,
} from "../../../src/lib/components/form-elements/folder-input/theme";
import { inputFieldTheme } from "../../../src/lib/components/form-elements/input-field/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const originalCache = I18nLoader.cache;

const TREE: Record<string, IFolderInputEntry[]> = {
  "/": [
    { name: "home", path: "/home" },
    { name: "etc", path: "/etc" },
  ],
  "/home": [
    { name: "ana", path: "/home/ana", badge: "Git", icon: "folder-code" },
    { name: "bob", path: "/home/bob" },
  ],
  "/home/ana": [{ name: "projects", path: "/home/ana/projects" }],
  "/home/ana/projects": [],
  "/etc": [{ name: "hosts", path: "/etc/hosts" }],
};

function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

function row(path: string, name: string): IFolderInputEntry {
  return { name, path };
}

function defaultListing(path?: string): IFolderInputListing {
  const listed = path ?? "/";
  return { path: listed, folders: TREE[listed] ?? [] };
}

function listHandler(
  listingFor: (path?: string) => IFolderInputListing = defaultListing
) {
  return jest.fn<Promise<IFolderInputListing>, [string?]>((path?: string) =>
    Promise.resolve(listingFor(path))
  );
}

function renderFolderInput(props: DecafFolderInputProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  let current = props;
  const wrap = (next: DecafFolderInputProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafFolderInput {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(current));
  const rerender = (next: DecafFolderInputProps = {}) => {
    current = { ...current, ...next };
    result.rerender(wrap(current));
  };
  return { ...result, rerender };
}

async function flush(ms = 10): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function queries(container: HTMLElement) {
  const q = <T extends HTMLElement = HTMLElement>(
    selector: string
  ): T | null => container.querySelector(selector) as T | null;
  const qa = <T extends HTMLElement = HTMLElement>(
    selector: string
  ): T[] => Array.from(container.querySelectorAll(selector)) as T[];
  return {
    input: () => q<HTMLInputElement>("[data-folder-text] input")!,
    toggle: () => q<HTMLButtonElement>("[data-folder-toggle] button"),
    pick: () => q<HTMLButtonElement>("[data-folder-pick] button"),
    panel: () => q("[data-folder-panel]"),
    rows: () => qa("[data-folder-row]"),
    rowName: (index: number) =>
      qa<HTMLButtonElement>("[data-folder-row] [data-folder-choose] button")[
        index
      ]!,
    rowEnter: (index: number) =>
      qa<HTMLButtonElement>("[data-folder-row] [data-folder-enter] button")[
        index
      ]!,
    useButton: () => q<HTMLButtonElement>("[data-folder-use] button")!,
    upButton: () => q<HTMLButtonElement>("[data-folder-up] button")!,
    retryButton: () => q<HTMLButtonElement>("[data-folder-retry] button"),
    newButton: () => q<HTMLButtonElement>("[data-folder-new] button"),
    createButton: () => q<HTMLButtonElement>("[data-folder-create] button"),
    cancelButton: () => q<HTMLButtonElement>("[data-folder-cancel] button"),
    newNameInput: () =>
      q<HTMLInputElement>("[data-folder-new-name] input"),
    live: () => q("[data-folder-live]")!,
  };
}

function expectNoDanglingIds(container: HTMLElement): void {
  const ids = new Set(
    Array.from(container.querySelectorAll("[id]")).map(
      (element) => element.getAttribute("id") ?? ""
    )
  );
  for (const element of Array.from(
    container.querySelectorAll(
      "[for], [aria-describedby], [aria-controls], [aria-labelledby]"
    )
  )) {
    const refs = [
      element.getAttribute("for"),
      ...(element.getAttribute("aria-describedby") ?? "").split(" "),
      element.getAttribute("aria-controls"),
      element.getAttribute("aria-labelledby"),
    ].filter(Boolean) as string[];
    for (const id of refs) {
      expect([
        id,
        ids.has(id),
        element.tagName.toLowerCase(),
      ]).toEqual([id, true, element.tagName.toLowerCase()]);
    }
  }
}

describe("DecafFolderInput", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    Reflect.deleteProperty(window, "showDirectoryPicker");
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the label or translated sr-only label and composes the kit input without duplicate alerts", () => {
    const { container, rerender } = renderFolderInput({ name: "folder" });
    const { input } = queries(container);
    const inputId = input().id;
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Folder path");
    expect(label.getAttribute("for")).toBe(inputId);
    expect(label.classList.contains("sr-only")).toBe(true);
    expect(input().hasAttribute("aria-label")).toBe(false);

    rerender({ label: "Folder" });
    const labelled = container.querySelector("label") as HTMLElement;
    expect(labelled.textContent).toContain("Folder");
    expect(labelled.classList.contains("sr-only")).toBe(false);
    expect(labelled.getAttribute("for")).toBe(input().id);
    for (const token of inputFieldTheme.size.default.split(" ").filter(Boolean)) {
      expect([token, input().classList.contains(token)]).toEqual([token, true]);
    }
    expect(input().classList.contains("border")).toBe(true);
    expect(input().classList.contains("rounded-lg")).toBe(true);
    expect(input().classList.contains("px-4")).toBe(true);

    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const rendered = renderFolderInput({
      name: "folder",
      for: "folder-field",
      formControl: control,
      label: "Folder",
      hint: "Pick a folder",
    });
    const fieldInput = rendered.container.querySelector(
      "[data-folder-text] input"
    ) as HTMLInputElement;
    expect(fieldInput.getAttribute("aria-invalid")).toBe("true");
    const alerts = rendered.container.querySelectorAll("[role='alert']");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].getAttribute("id")).toBe("folder-field-error");
    expect(fieldInput.getAttribute("aria-describedby")).toBe(
      "folder-field-error folder-field-helper"
    );
    rendered.rerender({ required: true });
    expect(
      (
        rendered.container.querySelector(
          "[data-folder-text] input"
        ) as HTMLInputElement
      ).getAttribute("aria-required")
    ).toBe("true");
    expect(
      (
        rendered.container.querySelector(
          "[data-folder-text] input"
        ) as HTMLInputElement
      ).hasAttribute("required")
    ).toBe(false);
  });

  it("places the pick strip the input and the chevron in DOM order and reserves padding", () => {
    const handlers = {
      [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
      [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () => null,
    };
    const { container, rerender } = renderFolderInput({
      name: "folder",
      handlers,
    });
    const { input } = queries(container);
    const pickHost = container.querySelector("[data-folder-pick]") as HTMLElement;
    const field = container.querySelector("[data-folder-text]") as HTMLElement;
    const actions = container.querySelector(
      "[data-folder-actions]"
    ) as HTMLElement;
    const toggleHost = container.querySelector(
      "[data-folder-toggle]"
    ) as HTMLElement;
    expect(pickHost).toBeTruthy();
    expect(
      pickHost.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      field.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(actions.contains(toggleHost)).toBe(true);
    expect(actions.contains(pickHost)).toBe(false);
    for (const token of folderInputTheme.pickHost.split(" ").filter(Boolean)) {
      expect([token, pickHost.classList.contains(token)]).toEqual([token, true]);
    }
    const pickButton = pickHost.querySelector("button") as HTMLElement;
    for (const token of folderInputTheme.pickButton.split(" ").filter(Boolean)) {
      expect([token, pickButton.classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    for (const token of folderInputTheme.actions.split(" ").filter(Boolean)) {
      expect([token, actions.classList.contains(token)]).toEqual([token, true]);
    }
    for (const token of folderInputTheme.actionHost.split(" ").filter(Boolean)) {
      expect([token, toggleHost.classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    const toggleButton = toggleHost.querySelector("button") as HTMLElement;
    for (const token of folderInputTheme.actionButton
      .split(" ")
      .filter(Boolean)) {
      expect([token, toggleButton.classList.contains(token)]).toEqual([
        token,
        true,
      ]);
    }
    expect(input().classList.contains(folderInputTheme.controlPick)).toBe(true);
    expect(input().classList.contains(folderInputTheme.controlOneAction)).toBe(
      true
    );

    rerender({ handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler() } });
    expect(input().classList.contains(folderInputTheme.controlPick)).toBe(false);
    expect(input().classList.contains(folderInputTheme.controlOneAction)).toBe(
      true
    );

    rerender({ handlers });
    rerender({ browse: false });
    expect(input().classList.contains(folderInputTheme.controlPick)).toBe(false);
    expect(input().classList.contains(folderInputTheme.controlOneAction)).toBe(
      false
    );
  });

  it("draws the pick strip only with a pick handler and browse and the chevron only with listFolders", () => {
    const { container, rerender } = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler() },
    });
    const { pick, toggle, panel, input } = queries(container);
    expect(pick()).toBeNull();
    expect(toggle()).toBeTruthy();
    expect(toggle()?.getAttribute("aria-label")).toBe("Browse folders");
    expect(toggle()?.getAttribute("aria-expanded")).toBe("false");
    expect(toggle()?.hasAttribute("aria-controls")).toBe(false);
    expect(input().classList.contains(folderInputTheme.controlPick)).toBe(false);
    expect(input().classList.contains(folderInputTheme.controlOneAction)).toBe(
      true
    );

    rerender({
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
        [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () => null,
      },
    });
    expect(pick()).toBeTruthy();
    expect(pick()?.getAttribute("aria-label")).toBe("Choose folder");
    expect(toggle()).toBeTruthy();

    fireEvent.click(toggle()!);
    return flush().then(() => {
      expect(toggle()?.getAttribute("aria-expanded")).toBe("true");
      expect(toggle()?.getAttribute("aria-controls")).toBe(panel()?.id);
      expect(panel()?.getAttribute("role")).toBe("region");
      expect(panel()?.getAttribute("aria-label")).toBe("Folders");
      rerender({ browse: false });
      expect(toggle()).toBeNull();
      expect(pick()).toBeNull();
      expect(panel()).toBeNull();
    });
  });

  it("turns both buttons off with browse false and uses the browser chooser default", async () => {
    const plain = renderFolderInput({ name: "folder" });
    expect(queries(plain.container).toggle()).toBeNull();
    expect(queries(plain.container).pick()).toBeNull();
    plain.unmount();

    await expect(pickFolderFromBrowser()).resolves.toBeNull();

    const handle = { name: "Docs" } as FileSystemDirectoryHandle;
    const chooser = jest.fn(() => Promise.resolve(handle));
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: chooser,
    });
    const onFolderChosen = jest.fn();
    const { container, rerender } = renderFolderInput({
      name: "folder",
      onFolderChosen,
    });
    const { pick, toggle, input } = queries(container);
    expect(pick()).toBeTruthy();
    expect(toggle()).toBeNull();
    fireEvent.change(input(), { target: { value: "/home/ana" } });
    fireEvent.click(pick()!);
    await flush();
    expect(chooser).toHaveBeenCalledWith({ mode: "read" });
    expect(input().value).toBe("Docs");
    expect(onFolderChosen).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Docs", handle })
    );
    expect(container.querySelector("[role='alert']")).toBeNull();

    rerender({ browse: false });
    expect(queries(container).pick()).toBeNull();
    expect(queries(container).toggle()).toBeNull();
  });

  it("renders the read branch for readonly read and delete", () => {
    const { container, rerender } = renderFolderInput({
      name: "folder",
      label: "Folder",
      value: "/home/ana",
      readonly: true,
    });
    expect(queries(container).input()).toBeNull();
    expect(container.textContent).toContain("/home/ana");
    rerender({ readonly: false, operation: "read" });
    expect(queries(container).input()).toBeNull();
    expect(container.textContent).toContain("/home/ana");
    rerender({ operation: "delete" });
    expect(queries(container).input()).toBeNull();
    rerender({ operation: "create", value: "" });
    expect(queries(container).input()).toBeTruthy();
  });

  it("opens the tree lists startPath typed value then default and renders rows crumbs and states", async () => {
    const handler = listHandler();
    const rendered = renderFolderInput({
      name: "folder",
      value: "/etc",
      startPath: "/home",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: handler },
    });
    const { container } = rendered;
    let q = queries(container);
    fireEvent.click(q.toggle()!);
    expect(handler).toHaveBeenCalledWith("/home");
    await flush();
    expect(q.rows()).toHaveLength(2);
    expect(q.rowName(0).textContent).toContain("ana");
    expect(q.rowName(0).textContent).toContain("Git");
    expect(q.rowName(1).textContent).toContain("bob");
    expect(
      q.rowName(0).querySelector(".tabler-icon-folder-code")
    ).toBeTruthy();
    expect(q.rowName(1).querySelector(".tabler-icon-folder")).toBeTruthy();
    expect(q.rowEnter(0).getAttribute("aria-label")).toBe("Open ana");

    const crumbs = rendered.container.querySelectorAll(
      "[data-folder-crumb] button"
    );
    expect(Array.from(crumbs).map((el) => el.textContent?.trim())).toEqual([
      "/",
    ]);
    expect(
      rendered.container.querySelector('[aria-current="location"]')
        ?.textContent
    ).toBe("home");

    rendered.rerender({ startPath: "/home/ana" });
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.toggle()!);
    await flush();
    q = queries(container);
    let crumbButtons = container.querySelectorAll("[data-folder-crumb] button");
    expect(Array.from(crumbButtons).map((el) => el.textContent?.trim())).toEqual(
      ["/", "home"]
    );
    expect(
      container.querySelector('[aria-current="location"]')?.textContent?.trim()
    ).toBe("ana");
    const nav = container.querySelector("[data-folder-panel] nav");
    expect(nav?.getAttribute("aria-label")).toBe("Path");
    fireEvent.click(crumbButtons[1] as HTMLElement);
    await flush();
    expect(handler).toHaveBeenLastCalledWith("/home");
    crumbButtons = container.querySelectorAll("[data-folder-crumb] button");
    expect(Array.from(crumbButtons).map((el) => el.textContent?.trim())).toEqual(
      ["/"]
    );

    rendered.unmount();

    const fallback = listHandler();
    const second = renderFolderInput({
      name: "folder",
      value: "/home",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: fallback },
    });
    const sq = queries(second.container);
    fireEvent.click(sq.toggle()!);
    await flush();
    expect(fallback).toHaveBeenLastCalledWith("/home");
    fireEvent.click(sq.toggle()!);
    await flush();
    second.rerender({ value: "" });
    await flush();
    fireEvent.click(sq.toggle()!);
    await flush();
    expect(fallback).toHaveBeenLastCalledWith();
  });

  it("enters a folder stays open enables up and stops at rootPath clamping a declared parent", async () => {
    const handler = listHandler();
    const { container, rerender } = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: handler },
    });
    const q = queries(container);
    fireEvent.click(q.toggle()!);
    await flush();
    expect(q.upButton().disabled).toBe(true);
    fireEvent.click(q.rowEnter(0));
    await flush();
    expect(handler).toHaveBeenLastCalledWith("/home");
    expect(q.rows()).toHaveLength(2);
    expect(q.upButton().disabled).toBe(false);
    expect(q.panel()).toBeTruthy();
    expect(document.activeElement).toBe(q.rowName(0));
    fireEvent.click(q.upButton());
    await flush();
    expect(handler).toHaveBeenLastCalledWith("/");
    expect(q.upButton().disabled).toBe(true);

    rerender({
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(() => ({
          path: "/home",
          folders: [row("/home/ana", "ana")],
          parent: "/",
          truncated: true,
        })),
      },
      startPath: "/home",
      rootPath: "/home",
    });
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.toggle()!);
    await flush();
    expect(q.upButton().disabled).toBe(true);
    expect(q.panel()?.textContent).toContain("Showing the first 1 folders");
  });

  it("chooses a folder by name and Use this folder closes announces and refocuses the field", async () => {
    const onChange = jest.fn();
    const onFolderChosen = jest.fn();
    const { container, rerender } = renderFolderInput({
      name: "folder",
      startPath: "/home",
      onChange,
      onFolderChosen,
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler() },
    });
    const q = queries(container);
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.rowName(0));
    await flush();
    expect(q.input().value).toBe("/home/ana");
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: "/home/ana" })
    );
    expect(onFolderChosen).toHaveBeenCalledWith(
      expect.objectContaining({ name: "ana", path: "/home/ana" })
    );
    expect(q.panel()).toBeNull();
    expect(q.toggle()?.getAttribute("aria-expanded")).toBe("false");
    expect(q.live().textContent).toContain("Folder chosen: ana");
    await waitFor(() => expect(document.activeElement).toBe(q.input()));

    onFolderChosen.mockClear();
    rerender({ startPath: "" });
    fireEvent.click(q.toggle()!);
    await flush();
    expect(q.panel()).toBeTruthy();
    expect(q.rows()).toHaveLength(1);
    fireEvent.click(q.useButton());
    await flush();
    expect(q.input().value).toBe("/home/ana");
    expect(onFolderChosen).toHaveBeenCalledWith(
      expect.objectContaining({ name: "ana", path: "/home/ana" })
    );
    expect(q.panel()).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(q.input()));
  });

  it("shows loading skeletons empty state truncated note and failure with retry", async () => {
    const pending = deferred<IFolderInputListing>();
    const handler = jest
      .fn<Promise<IFolderInputListing>, [string?]>()
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({
        path: "/home",
        folders: [row("/home/ana", "ana")],
        truncated: true,
      });
    const rendered = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: handler },
    });
    const q = queries(rendered.container);
    fireEvent.click(q.toggle()!);
    expect(handler).toHaveBeenCalledWith();
    expect(rendered.container.querySelector('[aria-busy="true"]')).toBeTruthy();
    expect(
      rendered.container.querySelector("[data-folder-panel] [role='status']")
        ?.textContent
    ).toContain("Loading folders");
    expect(
      rendered.container.querySelector(
        `.${folderInputTheme.skeletonRow.split(" ")[0]}`
      )
    ).toBeTruthy();
    pending.resolve({
      path: "/home",
      folders: [row("/home/ana", "ana")],
      truncated: true,
    });
    await flush();
    expect(q.rows()).toHaveLength(1);
    expect(q.panel()?.textContent).toContain("Showing the first 1 folders");
    expect(q.panel()?.textContent).toContain("ana");
    rendered.unmount();

    const empty = listHandler(() => ({ path: "/home", folders: [] }));
    const emptyRender = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: empty },
    });
    fireEvent.click(queries(emptyRender.container).toggle()!);
    await flush();
    expect(queries(emptyRender.container).rows()).toHaveLength(0);
    expect(queries(emptyRender.container).panel()?.textContent).toContain(
      "No folders here"
    );
    expect(queries(emptyRender.container).useButton().disabled).toBe(false);
    emptyRender.unmount();

    const failing = jest
      .fn<Promise<IFolderInputListing>, [string?]>()
      .mockRejectedValueOnce(new Error("Server unavailable"))
      .mockImplementation((path?: string) => Promise.resolve(defaultListing(path)));
    const failRender = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: failing },
    });
    const fq = queries(failRender.container);
    fireEvent.change(fq.input(), { target: { value: "/home" } });
    fireEvent.click(fq.toggle()!);
    await flush();
    const alert = failRender.container.querySelector("[role='alert']");
    expect(alert?.textContent).toContain("Server unavailable");
    expect(fq.input().hasAttribute("aria-invalid")).toBe(false);
    expect(fq.input().getAttribute("aria-describedby")).toContain(alert?.id);
    expect(fq.input().value).toBe("/home");
    expect(fq.panel()?.textContent).toContain("Server unavailable");
    expect(fq.rows()).toHaveLength(0);
    expect(fq.useButton().disabled).toBe(true);
    expect(fq.retryButton()).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(fq.retryButton()));
    fireEvent.click(fq.retryButton()!);
    await flush();
    expect(failing).toHaveBeenLastCalledWith("/home");
    expect(failRender.container.querySelector("[role='alert']")).toBeNull();
    expect(fq.rows()).toHaveLength(2);
  });

  it("runs a registered pickFolder handler applies answers and treats cancel and AbortError as no-op", async () => {
    const handler = jest.fn(() =>
      Promise.resolve<string | IFolderInputFolder | null>("/home/ana")
    );
    const onFolderChosen = jest.fn();
    const { container, rerender } = renderFolderInput({
      name: "folder",
      onFolderChosen,
      handlers: { [FOLDER_INPUT_PICK_FOLDER_HANDLER]: handler },
    });
    const q = queries(container);
    fireEvent.change(q.input(), { target: { value: "/home" } });
    fireEvent.click(q.pick()!);
    await flush();
    expect(handler).toHaveBeenCalledWith("/home");
    expect(q.input().value).toBe("/home/ana");
    expect(onFolderChosen).toHaveBeenCalledWith(
      expect.objectContaining({ name: "ana", path: "/home/ana" })
    );

    onFolderChosen.mockClear();
    const handle = { name: "Projects" } as FileSystemDirectoryHandle;
    rerender({
      handlers: {
        [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () =>
          Promise.resolve({
            name: "Projects",
            path: "/work/projects",
            handle,
          }),
      },
    });
    fireEvent.click(q.pick()!);
    await flush();
    expect(q.input().value).toBe("/work/projects");
    expect(onFolderChosen).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Projects",
        path: "/work/projects",
        handle,
      })
    );

    for (const cancel of [
      () => Promise.resolve(null as null),
      () =>
        Promise.reject(
          Object.assign(new Error("Aborted"), { name: "AbortError" })
        ),
    ]) {
      const before = q.input().value;
      rerender({
        handlers: { [FOLDER_INPUT_PICK_FOLDER_HANDLER]: cancel },
      });
      fireEvent.click(q.pick()!);
      await flush();
      expect(q.input().value).toBe(before);
      expect(container.querySelector("[role='alert']")).toBeNull();
      expect(q.pick()?.disabled).toBe(false);
    }
  });

  it("shows handler messages for failed list create and pick without changing the value", async () => {
    const failingPick = jest
      .fn<Promise<string | null>, [string]>()
      .mockRejectedValueOnce(new Error("No access to the disk"))
      .mockResolvedValueOnce("/home/ana");
    const picked = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_PICK_FOLDER_HANDLER]: failingPick },
    });
    const pq = queries(picked.container);
    fireEvent.change(pq.input(), { target: { value: "/home/typed" } });
    fireEvent.click(pq.pick()!);
    await flush();
    const pickAlert = picked.container.querySelector("[role='alert']");
    expect(pickAlert?.textContent).toContain("No access to the disk");
    expect(pq.input().value).toBe("/home/typed");
    expect(pq.input().hasAttribute("aria-invalid")).toBe(false);
    expect(pq.input().getAttribute("aria-describedby")).toContain(
      pickAlert?.id
    );
    expect(pq.pick()?.disabled).toBe(false);
    fireEvent.click(pq.pick()!);
    await flush();
    expect(pq.input().value).toBe("/home/ana");
    expect(picked.container.querySelector("[role='alert']")).toBeNull();
    picked.unmount();

    const failingList = jest
      .fn<Promise<IFolderInputListing>, [string?]>()
      .mockRejectedValueOnce(new Error("Denied"))
      .mockResolvedValueOnce({ path: "/home", folders: [row("/home/ana", "ana")] });
    const listed = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: failingList },
    });
    const lq = queries(listed.container);
    fireEvent.change(lq.input(), { target: { value: "/home" } });
    fireEvent.click(lq.toggle()!);
    await flush();
    expect(listed.container.querySelector("[role='alert']")?.textContent).toContain(
      "Denied"
    );
    expect(lq.input().value).toBe("/home");
    fireEvent.click(lq.retryButton()!);
    await flush();
    expect(listed.container.querySelector("[role='alert']")).toBeNull();
    expect(lq.rows()).toHaveLength(1);
    listed.unmount();

    const failCreate = jest
      .fn<Promise<IFolderInputEntry>, [string, string]>()
      .mockRejectedValueOnce(new Error("Already exists"))
      .mockResolvedValueOnce(row("/home/docs", "docs"));
    const created = renderFolderInput({
      name: "folder",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
        [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: failCreate,
      },
    });
    const cq = queries(created.container);
    fireEvent.click(cq.toggle()!);
    await flush();
    fireEvent.click(cq.newButton()!);
    await flush();
    fireEvent.input(cq.newNameInput()!, { target: { value: "docs" } });
    fireEvent.click(cq.createButton()!);
    await flush();
    const createAlert = created.container.querySelector("[role='alert']");
    expect(createAlert?.textContent).toContain("Already exists");
    expect(cq.newNameInput()?.value).toBe("docs");
    expect(cq.createButton()?.disabled).toBe(false);
    fireEvent.click(cq.createButton()!);
    await flush();
    expect(failCreate).toHaveBeenCalledTimes(2);
    expect(created.container.querySelector("[role='alert']")).toBeNull();
  });

  it("offers New folder only with createFolder and newFolder and creates inline on click and Enter", async () => {
    const tree: Record<string, IFolderInputEntry[]> = {
      "/home": [row("/home/ana", "ana")],
    };
    const list = jest.fn<Promise<IFolderInputListing>, [string?]>((path?: string) =>
      Promise.resolve({ path: path ?? "/", folders: tree[path ?? "/"] ?? [] })
    );
    const create = jest.fn<Promise<IFolderInputEntry>, [string, string]>(
      (parent: string, name: string) => {
        const entry = row(`${parent}/${name}`, name);
        tree[parent] = [...(tree[parent] ?? []), entry];
        return Promise.resolve(entry);
      }
    );
    const { container, rerender } = renderFolderInput({
      name: "folder",
      startPath: "/home",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: list },
    });
    const q = queries(container);
    fireEvent.click(q.toggle()!);
    await flush();
    expect(q.newButton()).toBeNull();
    rerender({
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: list,
        [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: create,
      },
    });
    expect(q.newButton()).toBeTruthy();
    rerender({ newFolder: false });
    expect(q.newButton()).toBeNull();
    rerender({ newFolder: true });
    expect(q.newButton()).toBeTruthy();

    fireEvent.click(q.newButton()!);
    await flush();
    const nameInput = q.newNameInput();
    expect(nameInput).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(nameInput));
    expect(q.createButton()?.disabled).toBe(true);
    expect(
      container.querySelector("[data-folder-new-name]")?.classList.contains(
        "flex"
      )
    ).toBe(true);
    for (const token of folderInputTheme.createHost.split(" ").filter(Boolean)) {
      expect([
        token,
        container
          .querySelector("[data-folder-new-name]")
          ?.classList.contains(token),
      ]).toEqual([token, true]);
    }
    fireEvent.input(nameInput!, { target: { value: "docs" } });
    expect(q.createButton()?.disabled).toBe(false);
    fireEvent.click(q.createButton()!);
    await flush();
    expect(create).toHaveBeenCalledWith("/home", "docs");
    expect(q.newNameInput()).toBeNull();
    expect(list).toHaveBeenLastCalledWith("/home");
    expect(q.rows()).toHaveLength(2);
    expect(q.rowName(1).textContent).toContain("docs");
    expect(q.live().textContent).toContain("Folder created: docs");
    await waitFor(() => expect(document.activeElement).toBe(q.rowName(1)));

    fireEvent.click(q.newButton()!);
    await flush();
    const secondName = q.newNameInput()!;
    fireEvent.input(secondName, { target: { value: "reports" } });
    fireEvent.keyDown(secondName, { key: "Enter" });
    await flush();
    expect(create).toHaveBeenCalledWith("/home", "reports");
  });

  it("cancels the inline create row and refocuses New folder", async () => {
    const create = jest.fn<Promise<IFolderInputEntry>, [string, string]>();
    const { container } = renderFolderInput({
      name: "folder",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
        [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: create,
      },
    });
    const q = queries(container);
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.newButton()!);
    await flush();
    fireEvent.input(q.newNameInput()!, { target: { value: "docs" } });
    fireEvent.click(q.cancelButton()!);
    await flush();
    expect(q.newNameInput()).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(q.newButton()));
    expect(create).not.toHaveBeenCalled();
  });

  it("drops stale list create and pick answers after close newer request and unmount", async () => {
    const first = deferred<IFolderInputListing>();
    const second = deferred<IFolderInputListing>();
    const handler = jest
      .fn<Promise<IFolderInputListing>, [string?]>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const listed = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: handler },
    });
    const lq = queries(listed.container);
    fireEvent.click(lq.toggle()!);
    fireEvent.click(lq.toggle()!);
    fireEvent.click(lq.toggle()!);
    expect(handler).toHaveBeenCalledTimes(2);
    first.resolve({ path: "/etc", folders: [row("/etc/hosts", "hosts")] });
    await flush();
    expect(lq.rows()).toHaveLength(0);
    second.resolve({ path: "/home", folders: [row("/home/ana", "ana")] });
    await flush();
    expect(lq.rows()).toHaveLength(1);
    expect(lq.rowName(0).textContent).toContain("ana");
    listed.unmount();

    const pendingCreate = deferred<IFolderInputEntry>();
    const create = jest.fn<Promise<IFolderInputEntry>, [string, string]>(
      () => pendingCreate.promise
    );
    const created = renderFolderInput({
      name: "folder",
      startPath: "/home",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
        [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: create,
      },
    });
    const cq = queries(created.container);
    fireEvent.click(cq.toggle()!);
    await flush();
    fireEvent.click(cq.newButton()!);
    await flush();
    fireEvent.input(cq.newNameInput()!, { target: { value: "docs" } });
    fireEvent.click(cq.createButton()!);
    fireEvent.click(cq.upButton());
    await flush();
    pendingCreate.resolve(row("/home/docs", "docs"));
    await flush();
    expect(cq.live().textContent).not.toContain("Folder created");
    expect(cq.newNameInput()?.value).toBe("docs");
    created.unmount();

    const pendingPick = deferred<IFolderInputFolder | null>();
    const picked = renderFolderInput({
      name: "folder",
      handlers: {
        [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () => pendingPick.promise,
      },
    });
    const pq = queries(picked.container);
    fireEvent.click(pq.pick()!);
    picked.unmount();
    pendingPick.resolve({ name: "Late", path: "/late" });
    await flush();

    const pendingList = deferred<IFolderInputListing>();
    const destroyed = renderFolderInput({
      name: "folder",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: () => pendingList.promise,
      },
    });
    fireEvent.click(queries(destroyed.container).toggle()!);
    destroyed.unmount();
    pendingList.resolve({ path: "/home", folders: [row("/home/ana", "ana")] });
    await flush();
  });

  it("moves through rows with arrows home end wraps and Enter ArrowRight ArrowLeft and Escape", async () => {
    const handler = listHandler();
    const { container } = renderFolderInput({
      name: "folder",
      startPath: "/home",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: handler },
    });
    const q = queries(container);
    fireEvent.click(q.toggle()!);
    await flush();
    await waitFor(() => expect(document.activeElement).toBe(q.rowName(0)));
    fireEvent.keyDown(q.rowName(0), { key: "ArrowDown" });
    expect(document.activeElement).toBe(q.rowName(1));
    fireEvent.keyDown(q.rowName(1), { key: "ArrowDown" });
    expect(document.activeElement).toBe(q.rowName(0));
    fireEvent.keyDown(q.rowName(0), { key: "ArrowUp" });
    expect(document.activeElement).toBe(q.rowName(1));
    fireEvent.keyDown(q.rowName(1), { key: "Home" });
    expect(document.activeElement).toBe(q.rowName(0));
    fireEvent.keyDown(q.rowName(0), { key: "End" });
    expect(document.activeElement).toBe(q.rowName(1));

    fireEvent.keyDown(q.rowName(0), { key: "ArrowRight" });
    await flush();
    expect(handler).toHaveBeenLastCalledWith("/home/ana");
    expect(q.rows()).toHaveLength(1);
    expect(document.activeElement).toBe(q.rowName(0));
    fireEvent.keyDown(q.rowName(0), { key: "ArrowLeft" });
    await flush();
    expect(handler).toHaveBeenLastCalledWith("/home");
    fireEvent.keyDown(q.rowName(0), { key: "Enter" });
    await flush();
    expect(q.input().value).toBe("/home/ana");
    expect(q.panel()).toBeNull();

    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.toggle()!);
    await flush();
    await waitFor(() => expect(document.activeElement).toBe(q.rowName(0)));
    fireEvent.keyDown(q.rowName(0), { key: "Escape" });
    await flush();
    expect(q.panel()).toBeNull();
    expect(q.toggle()?.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(document.activeElement).toBe(q.toggle()));
    fireEvent.keyDown(q.input(), { key: "Escape" });
    expect(q.panel()).toBeNull();
  });

  it("ignores arrows typed in text inputs and focuses the first row or retry after outcomes", async () => {
    const first = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler() },
    });
    const q = queries(first.container);
    fireEvent.click(q.toggle()!);
    await flush();
    await waitFor(() => expect(document.activeElement).toBe(q.rowName(0)));
    q.input().focus();
    fireEvent.keyDown(q.input(), { key: "ArrowDown" });
    expect(document.activeElement).toBe(q.input());
    first.unmount();

    const failing = jest
      .fn<Promise<IFolderInputListing>, [string?]>()
      .mockRejectedValue(new Error("No listing"));
    const failingRender = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: failing },
    });
    const fq = queries(failingRender.container);
    fireEvent.click(fq.toggle()!);
    await flush();
    await waitFor(() => expect(document.activeElement).toBe(fq.retryButton()));
  });

  it("emits inputEvent changeEvent blur and focus and writes the bound control", async () => {
    const control = new RgxFormControl("");
    const onInput = jest.fn();
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onFocus = jest.fn();
    const onValueChange = jest.fn();
    const rendered = renderFolderInput({
      name: "folder",
      formControl: control,
      onInput,
      onChange,
      onBlur,
      onFocus,
      onValueChange,
    });
    const { container } = rendered;
    const input = container.querySelector(
      "[data-folder-text] input"
    ) as HTMLInputElement;
    fireEvent.input(input, { target: { value: "/home" } });
    expect(control.value).toBe("/home");
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith("/home");
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput.mock.calls[0][0].value).toBe("/home");
    expect(onInput.mock.calls[0][0].event).toBeTruthy();
    fireEvent.change(input, { target: { value: "/home/ana" } });
    expect(control.value).toBe("/home/ana");
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ value: "/home/ana" })
    );
    fireEvent.blur(input);
    expect(control.touched).toBe(true);
    expect(onBlur).toHaveBeenCalledTimes(1);
    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
    rendered.unmount();

    const groupControl = new RgxFormControl("");
    const group = new RgxFormGroup({ folder: groupControl });
    const grouped = renderFolderInput({ name: "folder", formGroup: group });
    const groupedInput = grouped.container.querySelector(
      "[data-folder-text] input"
    ) as HTMLInputElement;
    fireEvent.change(groupedInput, { target: { value: "/etc" } });
    expect(groupControl.value).toBe("/etc");
    expect(groupControl.dirty).toBe(true);
  });

  it("forwards every output through onListenEvent", async () => {
    const onListenEvent = jest.fn();
    const { container } = renderFolderInput({
      name: "folder",
      onListenEvent,
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler() },
    });
    const q = queries(container);
    fireEvent.input(q.input(), { target: { value: "/home" } });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "inputEvent",
        component: "DecafFolderInput",
        value: "/home",
      })
    );
    fireEvent.change(q.input(), { target: { value: "/home/ana" } });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafFolderInput",
        value: "/home/ana",
      })
    );
    fireEvent.change(q.input(), { target: { value: "/home" } });
    fireEvent.blur(q.input());
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "blurEvent",
        component: "DecafFolderInput",
        event: expect.anything(),
      })
    );
    fireEvent.focus(q.input());
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "focusEvent",
        component: "DecafFolderInput",
        event: expect.anything(),
      })
    );
    fireEvent.click(q.toggle()!);
    await flush();
    fireEvent.click(q.rowName(0));
    await flush();
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "folderChosenEvent",
        component: "DecafFolderInput",
        folder: expect.objectContaining({ name: "ana", path: "/home/ana" }),
      })
    );
  });

  it("resolves handlers through resolveHandler and node handlers fallback", async () => {
    const listed = jest.fn((path?: string) =>
      Promise.resolve(defaultListing(path))
    );
    class ListHandlers {
      listFolders = (...args: [string?]): Promise<IFolderInputListing> =>
        listed(...args);
    }
    const classRender = renderFolderInput({
      name: "folder",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: ListHandlers as never,
      },
    });
    fireEvent.click(queries(classRender.container).toggle()!);
    await flush();
    expect(listed).toHaveBeenCalledWith();
    expect(queries(classRender.container).rows()).toHaveLength(2);
    classRender.unmount();

    const fallback = jest.fn((path?: string) =>
      Promise.resolve(defaultListing(path))
    );
    const node = {
      handlers: {
        get: (key: string) =>
          key === FOLDER_INPUT_LIST_FOLDERS_HANDLER ? fallback : undefined,
      },
    } as unknown as IRgxNode;
    const nodeRender = renderFolderInput({ name: "folder", node });
    fireEvent.click(queries(nodeRender.container).toggle()!);
    await flush();
    expect(fallback).toHaveBeenCalledWith();
    expect(queries(nodeRender.container).rows()).toHaveLength(2);
    nodeRender.unmount();

    const propHandler = jest.fn((path?: string) =>
      Promise.resolve({ path: path ?? "/", folders: [row("/prop", "prop")] })
    );
    const bothRender = renderFolderInput({
      name: "folder",
      handlers: { [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: propHandler },
      node,
    });
    fireEvent.click(queries(bothRender.container).toggle()!);
    await flush();
    expect(propHandler).toHaveBeenCalledWith();
    expect(fallback).toHaveBeenCalledTimes(1);
  });

  it("renders validation error handler error and hint with described-by order", async () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    control.markAsTouched();
    const { container } = renderFolderInput({
      name: "folder",
      for: "folder-field",
      formControl: control,
      hint: "Pick a folder",
      handlers: {
        [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () =>
          Promise.reject(new Error("No access")),
      },
    });
    const input = container.querySelector(
      "[data-folder-text] input"
    ) as HTMLInputElement;
    fireEvent.click(
      container.querySelector("[data-folder-pick] button") as HTMLElement
    );
    await flush();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect((input.getAttribute("aria-describedby") ?? "").split(" ")).toEqual([
      "folder-field-error",
      "folder-field-folder-error",
      "folder-field-helper",
    ]);
    const validationAlert = container.querySelector("#folder-field-error");
    expect(validationAlert?.textContent).toContain("This field is required");
    const handlerAlert = container.querySelector(
      "#folder-field-folder-error"
    );
    expect(handlerAlert?.getAttribute("role")).toBe("alert");
    expect(handlerAlert?.textContent).toContain("No access");
    expect(
      container.querySelector("#folder-field-helper")?.textContent
    ).toContain("Pick a folder");
    expectNoDanglingIds(container);
  });

  it("names every icon button and row control keeps a live region and no dangling ids", async () => {
    const { container } = renderFolderInput({
      name: "folder",
      label: "Folder",
      startPath: "/home",
      hint: "Helper",
      handlers: {
        [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(),
        [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () => null,
        [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: () => Promise.resolve(row("/home/docs", "docs")),
      },
    });
    const q = queries(container);
    expect(q.live().getAttribute("role")).toBe("status");
    expect(q.live().getAttribute("aria-live")).toBe("polite");
    expectNoDanglingIds(container);
    fireEvent.click(q.toggle()!);
    await flush();
    expect(q.toggle()?.getAttribute("aria-label")).toBe("Browse folders");
    expect(q.pick()?.getAttribute("aria-label")).toBe("Choose folder");
    expect(q.rowEnter(0).getAttribute("aria-label")).toBe("Open ana");
    expect(q.rowName(0).textContent).toContain("ana");
    expect(q.useButton().textContent?.trim()).toBe("Use this folder");
    expect(q.newButton()?.textContent?.trim()).toBe("New folder");
    expect(container.querySelector("[data-folder-panel]")?.getAttribute(
      "aria-label"
    )).toBe("Folders");
    expectNoDanglingIds(container);
    fireEvent.click(q.newButton()!);
    await flush();
    expectNoDanglingIds(container);
    fireEvent.click(q.rowName(0));
    await flush();
    expect(q.live().textContent?.trim()).toBe("Folder chosen: ana");
  });

  it("overrides every theme slot through the theme prop", async () => {
    const handlers = {
      [FOLDER_INPUT_LIST_FOLDERS_HANDLER]: listHandler(() => ({
        path: "/home",
        folders: [row("/home/ana", "ana")],
      })),
      [FOLDER_INPUT_PICK_FOLDER_HANDLER]: () => null,
      [FOLDER_INPUT_CREATE_FOLDER_HANDLER]: () => Promise.resolve(row("/home/docs", "docs")),
    };
    const { container, rerender } = renderFolderInput({
      name: "folder",
      handlers,
    });
    fireEvent.click(queries(container).toggle()!);
    await flush();
    expectThemeOverrideRendered<IFolderInputTheme>({
      theme: folderInputTheme,
      rerender: (theme) => rerender({ theme }),
      container,
    });
  });
});
