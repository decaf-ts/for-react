/**
 * @module tests/unit/components/file-upload.spec
 * @description Proves the `DecafFileUpload` contract: folder/theme parity/stories, selection
 * validation and accept forms, append/replace/sort and input reset, directory mode, serialization
 * and restore in both value types, removal/clear, preview safety and the preview handler, drag
 * and read branches, and theme override.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { ComponentEventNames } from "../../../src/lib/engine/constants";
import type { KeyValue } from "../../../src/lib/engine/types";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import * as modalHelpers from "../../../src/lib/components/modal/modal.helpers";
import {
  DecafFileUpload,
  type DecafFileUploadProps,
} from "../../../src/lib/components/file-upload/DecafFileUpload";
import { fileUploadTheme } from "../../../src/lib/components/file-upload/theme";

const ROOT = path.join(__dirname, "../../..");
const REFERENCE = path.join(__dirname, "../../../../for-angular");
const originalCache = I18nLoader.cache;
const originalFileReader = globalThis.FileReader;
const dataUrlOverrides = new Map<string, string>();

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

function file(name: string, type: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type });
}

function dataUrlFor(name: string, type: string): string {
  return `data:${type};base64,${btoa(name)}`;
}

function mockFileReader(): void {
  class FakeFileReader {
    result: string | null = null;
    error: { message?: string } | null = null;
    onload: ((event?: unknown) => void) | null = null;
    onerror: ((event?: unknown) => void) | null = null;
    readAsDataURL(blob: Blob): void {
      const f = blob as File;
      const override = dataUrlOverrides.get(f?.name ?? "");
      this.result =
        override ??
        dataUrlFor(
          f?.name || "blob",
          f?.type || "application/octet-stream"
        );
      Promise.resolve().then(() =>
        this.onload?.(new ProgressEvent("load") as unknown as Event)
      );
    }
  }
  (globalThis as unknown as { FileReader: unknown }).FileReader =
    FakeFileReader;
}

function renderUpload(props: DecafFileUploadProps = {}) {
  const translate = new RgxTranslateService("en", "en");
  const wrap = (next: DecafFileUploadProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafFileUpload {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafFileUploadProps = props) =>
    result.rerender(wrap(next));
  return { ...result, rerender };
}

function inputElement(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector(
    "input[type='file']"
  ) as HTMLInputElement | null;
  if (!input) throw new Error("the hidden file input is not rendered");
  return input;
}

async function selectFiles(
  container: HTMLElement,
  files: File[]
): Promise<void> {
  const input = inputElement(container);
  Object.defineProperty(input, "files", { value: files, configurable: true });
  await act(async () => {
    fireEvent.change(input);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function allWithClasses(root: HTMLElement, classes: string): HTMLElement[] {
  const tokens = classes.split(/\s+/).filter(Boolean);
  return (Array.from(root.querySelectorAll("*")) as HTMLElement[]).filter(
    (element) => tokens.every((token) => element.classList.contains(token))
  );
}

function cardNames(container: HTMLElement): string[] {
  return allWithClasses(container, fileUploadTheme.card).map(
    (card) => card.querySelector("p")?.textContent ?? ""
  );
}

function errorCards(container: HTMLElement): HTMLElement[] {
  return allWithClasses(container, fileUploadTheme.errorCard);
}

describe("DecafFileUpload", () => {
  beforeEach(() => {
    dataUrlOverrides.clear();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
    mockFileReader();
  });

  afterEach(() => {
    cleanup();
    dataUrlOverrides.clear();
    (
      globalThis as unknown as { FileReader: unknown }
    ).FileReader = originalFileReader;
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships its folder theme parity stories and registration", () => {
    for (const file of [
      "src/lib/components/file-upload/DecafFileUpload.tsx",
      "src/lib/components/file-upload/theme.ts",
      "src/lib/components/file-upload/README.md",
      "src/lib/components/file-upload/DecafFileUpload.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    const themeSource = read("src/lib/components/file-upload/theme.ts");
    for (const line of themeSource
      .split("\n")
      .filter((l) => /^\s*import\s/.test(l))) {
      expect([line, /^\s*import\s+type\s/.test(line)]).toEqual([line, true]);
    }
    const reference = loadReference("src/lib/components/file-upload/theme.ts");
    expect(fileUploadTheme).toEqual(reference["fileUploadTheme"]);
    expect(Object.keys(fileUploadTheme)).toEqual(
      Object.keys(reference["fileUploadTheme"] as KeyValue)
    );
    expect(Object.keys(fileUploadTheme.dropArea)).toEqual([
      "base",
      "dragging",
      "hasFiles",
      "empty",
    ]);
    expect(fileUploadTheme.removeIconSize).toBe(
      "calc(var(--dcf-control-height)/3)"
    );
    expect(themeSource).toContain("export interface IFileUploadTheme");
    expect(themeSource).toContain("as const satisfies IFileUploadTheme");

    const story = read(
      "src/lib/components/file-upload/DecafFileUpload.stories.tsx"
    );
    for (const name of [
      "Default",
      "Multiple",
      "EngineField",
      "Documents",
      "DirectoryMode",
      "ReadOnly",
      "ReadOnlySingleImage",
      "DarkMode",
      "ThemeOverride",
    ]) {
      expect([name, story.includes(`export const ${name}`)]).toEqual([
        name,
        true,
      ]);
    }
    const componentSource = read(
      "src/lib/components/file-upload/DecafFileUpload.tsx"
    );
    expect(/\bforwardRef\b/.test(componentSource)).toBe(false);
    expect(typeof DecafFileUpload).toBe("function");
  });

  it("validates accept and size appends or replaces sorts and resets the input", async () => {
    const control = new RgxFormControl();
    const onChange = jest.fn();
    const accepted = renderUpload({ formControl: control, onChange });
    const input = inputElement(accepted.container);
    expect(input.id).toMatch(/-file-input$/);

    await selectFiles(accepted.container, [
      file("photo.png", "image/png", 1024),
      file("big.png", "image/png", 2 * 1024 * 1024),
    ]);
    expect(cardNames(accepted.container)).toEqual(["photo.png"]);
    const errors = errorCards(accepted.container);
    expect(errors.length).toBe(1);
    expect(errors[0].textContent).toContain("big.png");
    expect(errors[0].textContent).toContain(
      "The maximum allowed file size is 1 MB"
    );
    expect(errors[0].textContent).toContain("2.0 MB");
    expect(input.value).toBe("");
    expect(onChange).toHaveBeenCalledTimes(1);
    const emitted = onChange.mock.calls[0][0] as KeyValue;
    expect(emitted["name"]).toBe(ComponentEventNames.CHANGE);
    expect(emitted["component"]).toBe("FileUploadComponent");
    expect(emitted["value"]).toBe(control.value);
    expect(JSON.parse(control.value as string)).toEqual([
      dataUrlFor("photo.png", "image/png"),
    ]);
    accepted.unmount();

    const acceptCases: Array<{
      accept?: string | string[];
      files: File[];
      kept: string[];
      rejected: number;
    }> = [
      { files: [file("doc.txt", "text/plain", 10)], kept: [], rejected: 1 },
      {
        accept: "*",
        files: [file("doc.txt", "text/plain", 10)],
        kept: ["doc.txt"],
        rejected: 0,
      },
      {
        accept: "image/*",
        files: [file("ok.png", "image/png", 10), file("no.txt", "text/plain", 10)],
        kept: ["ok.png"],
        rejected: 1,
      },
      {
        accept: "image/png",
        files: [file("ok.png", "image/png", 10), file("no.jpg", "image/jpeg", 10)],
        kept: ["ok.png"],
        rejected: 1,
      },
      {
        accept: ".png",
        files: [file("ok.png", "", 10), file("no.jpg", "image/jpeg", 10)],
        kept: ["ok.png"],
        rejected: 1,
      },
      {
        accept: ".png",
        files: [file("notpng", "", 10)],
        kept: [],
        rejected: 1,
      },
    ];
    for (const entry of acceptCases) {
      const view = renderUpload({
        formControl: new RgxFormControl(),
        accept: entry.accept,
      });
      await selectFiles(view.container, entry.files);
      expect([entry.accept, cardNames(view.container)]).toEqual([
        entry.accept,
        entry.kept,
      ]);
      expect([entry.accept, errorCards(view.container).length]).toEqual([
        entry.accept,
        entry.rejected,
      ]);
      view.unmount();
    }

    const multiple = renderUpload({
      formControl: new RgxFormControl(),
      multiple: true,
    });
    await selectFiles(multiple.container, [file("one.png", "image/png", 10)]);
    await selectFiles(multiple.container, [file("two.png", "image/png", 10)]);
    expect(cardNames(multiple.container)).toEqual(["one.png", "two.png"]);
    multiple.unmount();

    const single = renderUpload({ formControl: new RgxFormControl() });
    await selectFiles(single.container, [file("one.png", "image/png", 10)]);
    await selectFiles(single.container, [file("two.png", "image/png", 10)]);
    expect(cardNames(single.container)).toEqual(["two.png"]);
    single.unmount();

    const sorted = renderUpload({
      formControl: new RgxFormControl(),
      multiple: true,
      accept: "*",
    });
    await selectFiles(sorted.container, [
      file("z-image.png", "image/png", 10),
      file("a-doc.txt", "text/plain", 10),
      file("m-image.png", "image/png", 10),
    ]);
    expect(cardNames(sorted.container)).toEqual([
      "a-doc.txt",
      "z-image.png",
      "m-image.png",
    ]);
    sorted.unmount();

    const directory = renderUpload({
      formControl: new RgxFormControl(),
      enableDirectoryMode: true,
    });
    const directoryInput = inputElement(directory.container);
    expect(directoryInput.multiple).toBe(true);
    expect(directoryInput.hasAttribute("webkitdirectory")).toBe(true);
    directory.unmount();
    const plain = renderUpload({ formControl: new RgxFormControl() });
    const plainInput = inputElement(plain.container);
    expect(plainInput.multiple).toBe(false);
    expect(plainInput.hasAttribute("webkitdirectory")).toBe(false);
    plain.unmount();

    const buttons = renderUpload({
      formControl: new RgxFormControl(),
      multiple: true,
      name: "avatar",
    });
    const buttonsInput = inputElement(buttons.container);
    expect(buttonsInput.id).toMatch(/-file-input$/);
    expect(buttonsInput.id).not.toBe("dcf-file-input");
    const inputClick = jest
      .spyOn(buttonsInput, "click")
      .mockImplementation(() => undefined);
    const selectButton = buttons.container.querySelector(
      `button.${fileUploadTheme.selectButton}`
    ) as HTMLButtonElement;
    expect(selectButton).toBeTruthy();
    expect(selectButton.textContent?.trim()).toBe("Select File");
    expect(selectButton.textContent).not.toContain("avatar");
    fireEvent.click(selectButton);
    expect(inputClick).toHaveBeenCalledTimes(1);
    await selectFiles(buttons.container, [file("photo.png", "image/png", 1024)]);
    const addButtons = (
      Array.from(buttons.container.querySelectorAll("button")) as HTMLButtonElement[]
    ).filter((button) => button.textContent?.trim() === "Add more");
    expect(addButtons.length).toBe(2);
    fireEvent.click(addButtons[0]);
    expect(inputClick).toHaveBeenCalledTimes(2);
    fireEvent.click(addButtons[1]);
    expect(inputClick).toHaveBeenCalledTimes(3);
    buttons.unmount();

    const groupView = renderUpload({ formControl: new RgxFormControl() });
    const area = groupView.container.querySelector(
      `.${fileUploadTheme.dropArea.base.split(" ")[0]}`
    ) as HTMLElement;
    expect(area.getAttribute("role")).toBe("group");
    expect(area.getAttribute("aria-label")).toBe("File upload");
    expect(area.hasAttribute("tabindex")).toBe(false);
    expect(area.querySelectorAll("button").length).toBe(1);
    expect(area.querySelector('[role="alert"]')).toBeTruthy();
    const groupClick = jest
      .spyOn(inputElement(groupView.container), "click")
      .mockImplementation(() => undefined);
    fireEvent.click(area);
    fireEvent.keyDown(area, { key: "Enter" });
    fireEvent.keyDown(area, { key: " " });
    expect(groupClick).not.toHaveBeenCalled();
    groupView.unmount();

    const singleErrors = renderUpload({ formControl: new RgxFormControl() });
    await selectFiles(singleErrors.container, [
      file("photo.png", "image/png", 10),
      file("doc.txt", "text/plain", 10),
    ]);
    expect(cardNames(singleErrors.container)).toEqual(["photo.png"]);
    const singleErrorCards = errorCards(singleErrors.container);
    expect(singleErrorCards.length).toBe(1);
    expect(singleErrorCards[0].textContent).toContain("doc.txt");
    expect(singleErrorCards[0].textContent).toContain(
      "Extension txt is not allowed."
    );
    singleErrors.unmount();
  });

  it("serializes restores removes and clears files in both value types", async () => {
    const control = new RgxFormControl();
    const view = renderUpload({ formControl: control, multiple: true });
    await selectFiles(view.container, [
      file("first.png", "image/png", 10),
      file("second.png", "image/png", 10),
    ]);
    const expected = JSON.stringify([
      dataUrlFor("first.png", "image/png"),
      dataUrlFor("second.png", "image/png"),
    ]);
    expect(control.value).toBe(expected);
    expect(
      (view.container.querySelector("img") as HTMLImageElement).getAttribute(
        "src"
      )
    ).toBe(dataUrlFor("first.png", "image/png"));
    view.unmount();

    const filesControl = new RgxFormControl();
    const filesView = renderUpload({
      formControl: filesControl,
      valueType: "files",
    });
    await selectFiles(filesView.container, [
      file("one.png", "image/png", 128),
    ]);
    expect(JSON.parse(filesControl.value as string)).toEqual([
      {
        name: "one.png",
        size: 128,
        type: "image/png",
        source: dataUrlFor("one.png", "image/png"),
      },
    ]);
    filesView.unmount();

    const url = dataUrlFor("avatar.png", "image/png");
    const restored = renderUpload({
      value: JSON.stringify([url]),
      operation: "read",
      name: "avatar",
    });
    const rows = allWithClasses(restored.container, fileUploadTheme.readRow);
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain("avatar");
    expect(rows[0].querySelector("img")?.getAttribute("src")).toBe(url);
    restored.unmount();

    const restoredEdit = renderUpload({ value: JSON.stringify([url]) });
    expect(cardNames(restoredEdit.container)).toEqual(["file"]);
    restoredEdit.unmount();

    const invalid = renderUpload({
      value: "definitely-not-json{{{",
      operation: "read",
    });
    expect(
      invalid.container.querySelector(".dcf-file-empty")?.textContent
    ).toBe("No files found.");
    invalid.unmount();

    const raw = renderUpload({
      value: JSON.stringify([btoa("raw-payload")]),
      operation: "read",
    });
    expect(allWithClasses(raw.container, fileUploadTheme.readRow).length).toBe(0);
    expect(raw.container.querySelector(".dcf-file-empty")).toBeTruthy();
    raw.unmount();

    const serialized = JSON.stringify([
      { name: "one.png", size: 128, type: "image/png", source: url },
    ]);
    const roundTrip = renderUpload({
      value: serialized,
      valueType: "files",
      multiple: true,
      formControl: new RgxFormControl(),
    });
    expect(cardNames(roundTrip.container)).toEqual(["one.png"]);
    expect(
      (roundTrip.container.querySelector("img") as HTMLImageElement).getAttribute(
        "src"
      )
    ).toBe(url);
    roundTrip.unmount();

    const addControl = new RgxFormControl(serialized);
    const added = renderUpload({
      formControl: addControl,
      valueType: "files",
      multiple: true,
    });
    expect(cardNames(added.container)).toEqual(["one.png"]);
    await selectFiles(added.container, [file("added.png", "image/png", 32)]);
    expect(JSON.parse(addControl.value as string)).toEqual([
      { name: "one.png", size: 128, type: "image/png", source: url },
      {
        name: "added.png",
        size: 32,
        type: "image/png",
        source: dataUrlFor("added.png", "image/png"),
      },
    ]);
    added.unmount();

    const removeControl = new RgxFormControl();
    const removeOnChange = jest.fn();
    const removeView = renderUpload({
      formControl: removeControl,
      multiple: true,
      accept: "*",
      onChange: removeOnChange,
    });
    await selectFiles(removeView.container, [
      file("a.png", "image/png", 10),
      file("b.txt", "text/plain", 10),
      file("c.png", "image/png", 10),
    ]);
    expect(cardNames(removeView.container)).toEqual([
      "b.txt",
      "a.png",
      "c.png",
    ]);
    removeOnChange.mockClear();
    const removeButtons = () =>
      Array.from(
        removeView.container.querySelectorAll("button[aria-label='Clear']")
      ) as HTMLButtonElement[];
    expect(removeButtons().length).toBe(3);

    await act(async () => {
      fireEvent.click(removeButtons()[1]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(cardNames(removeView.container)).toEqual(["b.txt", "c.png"]);
    expect(removeControl.value).toBe(
      JSON.stringify([
        dataUrlFor("b.txt", "text/plain"),
        dataUrlFor("c.png", "image/png"),
      ])
    );
    expect(removeOnChange).toHaveBeenCalledTimes(1);
    expect(
      (removeOnChange.mock.calls[0][0] as KeyValue)["value"]
    ).toBe(removeControl.value);

    await act(async () => {
      fireEvent.click(removeButtons()[0]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(cardNames(removeView.container)).toEqual(["c.png"]);
    expect(
      (removeView.container.querySelector("img") as HTMLImageElement).getAttribute(
        "src"
      )
    ).toBe(dataUrlFor("c.png", "image/png"));
    expect(removeOnChange).toHaveBeenCalledTimes(2);

    await act(async () => {
      fireEvent.click(removeButtons()[0]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(removeControl.value).toBeNull();
    expect(removeOnChange).toHaveBeenCalledTimes(3);
    expect((removeOnChange.mock.calls[2][0] as KeyValue)["value"]).toBeNull();
    expect(removeView.container.querySelector(".dcf-drop-area")).toBeTruthy();
    removeView.unmount();

    const clearControl = new RgxFormControl();
    const clearOnChange = jest.fn();
    const clearView = renderUpload({
      formControl: clearControl,
      multiple: true,
      onChange: clearOnChange,
    });
    await selectFiles(clearView.container, [
      file("photo.png", "image/png", 10),
      file("big.png", "image/png", 2 * 1024 * 1024),
    ]);
    expect(cardNames(clearView.container)).toEqual(["photo.png"]);
    expect(errorCards(clearView.container).length).toBe(1);
    const clearInputClick = jest
      .spyOn(inputElement(clearView.container), "click")
      .mockImplementation(() => undefined);
    clearOnChange.mockClear();
    const clearButton = (
      Array.from(clearView.container.querySelectorAll("button")) as HTMLButtonElement[]
    ).find((button) => button.textContent?.trim() === "Clear all");
    expect(clearButton).toBeTruthy();
    await act(async () => {
      fireEvent.click(clearButton as HTMLButtonElement);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(clearInputClick).not.toHaveBeenCalled();
    expect(cardNames(clearView.container)).toEqual([]);
    expect(errorCards(clearView.container).length).toBe(0);
    expect(clearView.container.querySelector("img")).toBeNull();
    expect(clearControl.value).toBeNull();
    expect(clearOnChange).toHaveBeenCalledTimes(1);
    expect((clearOnChange.mock.calls[0][0] as KeyValue)["value"]).toBeNull();
    expect(clearView.container.querySelector(".dcf-drop-area")).toBeTruthy();
    clearView.unmount();
  });

  it("previews images and xml safely and honours the preview handler", async () => {
    const presentSpy = jest
      .spyOn(modalHelpers, "presentModal")
      .mockResolvedValue(undefined);
    const imageUrl = dataUrlFor("photo.png", "image/png");
    const xml = "<root><item>1</item></root>";
    const xmlUrl = `data:text/xml;base64,${btoa(xml)}`;
    const view = renderUpload({
      value: JSON.stringify([imageUrl, xmlUrl]),
      multiple: true,
    });
    const thumbs = allWithClasses(view.container, fileUploadTheme.thumb);
    expect(thumbs.length).toBe(2);

    await act(async () => {
      fireEvent.click(thumbs[0]);
      await Promise.resolve();
    });
    expect(presentSpy).toHaveBeenCalledTimes(1);
    expect(presentSpy.mock.calls[0][0]).toEqual({
      inlineContent: `<img src="${imageUrl}" style="max-width: 100%; height: auto;" />`,
      className: "dcf-file-preview",
      lightBox: true,
    });

    await act(async () => {
      fireEvent.click(thumbs[1]);
      await Promise.resolve();
    });
    expect(presentSpy).toHaveBeenCalledTimes(2);
    const xmlProps = presentSpy.mock.calls[1][0] as KeyValue;
    expect(xmlProps["inlineContent"]).toBe(
      "<pre>&lt;root&gt;&lt;item&gt;1&lt;/item&gt;&lt;/root&gt;</pre>"
    );
    expect(String(xmlProps["className"])).toContain("dcf-modal");
    expect(xmlProps["lightBox"]).toBeUndefined();
    view.unmount();

    presentSpy.mockClear();
    const hostile = btoa("<root><img src=x onerror=alert(1)></root>");
    const hostileUrl = `data:text/xml;base64,${hostile}`;
    const hostileView = renderUpload({
      value: JSON.stringify([hostileUrl]),
      multiple: true,
    });
    await act(async () => {
      fireEvent.click(
        allWithClasses(hostileView.container, fileUploadTheme.thumb)[0]
      );
      await Promise.resolve();
    });
    expect(presentSpy).toHaveBeenCalledTimes(1);
    const hostileContent = String(
      (presentSpy.mock.calls[0][0] as KeyValue)["inlineContent"]
    );
    expect(hostileContent).not.toContain("<img");
    expect(hostileContent).toContain("&lt;img src=x onerror=alert(1)&gt;");
    hostileView.unmount();

    presentSpy.mockClear();
    const quoteUrl = 'data:image/png;base64,AAAA" onerror="alert(1)';
    const quoteView = renderUpload({
      value: JSON.stringify([
        { name: "evil.png", type: "image/png", source: quoteUrl },
      ]),
      multiple: true,
    });
    await act(async () => {
      fireEvent.click(
        allWithClasses(quoteView.container, fileUploadTheme.thumb)[0]
      );
      await Promise.resolve();
    });
    expect(presentSpy).not.toHaveBeenCalled();
    quoteView.unmount();

    presentSpy.mockClear();
    const nonImageView = renderUpload({
      value: JSON.stringify([
        {
          name: "note.txt",
          type: "text/plain",
          source: `data:text/plain;base64,${btoa("hello")}`,
        },
        {
          name: "bad.xml",
          type: "text/xml",
          source: "data:text/xml;base64,!!!not-base64!!!",
        },
      ]),
      multiple: true,
    });
    const nonImageThumbs = allWithClasses(
      nonImageView.container,
      fileUploadTheme.thumb
    );
    await act(async () => {
      fireEvent.click(nonImageThumbs[0]);
      fireEvent.click(nonImageThumbs[1]);
      await Promise.resolve();
    });
    expect(presentSpy).not.toHaveBeenCalled();
    nonImageView.unmount();

    dataUrlOverrides.set("broken.png", "totally-invalid");
    const brokenControl = new RgxFormControl();
    const brokenOnChange = jest.fn();
    const brokenView = renderUpload({
      formControl: brokenControl,
      onChange: brokenOnChange,
    });
    await selectFiles(brokenView.container, [
      file("broken.png", "image/png", 16),
    ]);
    expect(JSON.stringify(brokenOnChange.mock.calls)).not.toContain(
      "totally-invalid"
    );
    expect((brokenOnChange.mock.calls[0][0] as KeyValue)["value"]).toBeUndefined();
    expect(brokenControl.value ?? null).toBeNull();
    expect(
      brokenView.container.querySelector("img")?.getAttribute("src") || ""
    ).toBe("");
    brokenView.unmount();
    dataUrlOverrides.clear();

    presentSpy.mockClear();
    const handler = jest.fn().mockResolvedValue(undefined);
    const handlerView = renderUpload({
      value: JSON.stringify([imageUrl, xmlUrl]),
      multiple: true,
      previewHandler: handler,
    });
    const handlerThumbs = allWithClasses(
      handlerView.container,
      fileUploadTheme.thumb
    );
    await act(async () => {
      fireEvent.click(handlerThumbs[0]);
      fireEvent.click(handlerThumbs[1]);
      await Promise.resolve();
    });
    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler.mock.calls[0][1]).toEqual({ data: imageUrl });
    expect(handler.mock.calls[1][1]).toEqual({ data: xmlUrl });
    expect(typeof handler.mock.calls[0][0]).toBe("object");
    expect(presentSpy).not.toHaveBeenCalled();
    handlerView.unmount();
  });

  it("renders drop and read branches and overrides every theme slot", async () => {
    const dragView = renderUpload({
      formControl: new RgxFormControl(),
      position: "left",
      size: "small",
    });
    const area = dragView.container.querySelector(
      `.${fileUploadTheme.dropArea.base.split(" ")[0]}`
    ) as HTMLElement;
    for (const token of fileUploadTheme.dropArea.base.split(" ")) {
      expect(area.classList.contains(token)).toBe(true);
    }
    for (const token of fileUploadTheme.dropArea.empty.split(" ")) {
      expect(area.classList.contains(token)).toBe(true);
    }
    expect(area.classList.contains("dcf-flex-left")).toBe(true);
    expect(area.classList.contains("dcf-text-left")).toBe(true);
    expect(area.classList.contains("dcf-small")).toBe(true);

    fireEvent.dragOver(area);
    expect(area.classList.contains("dcf-dragging")).toBe(true);
    for (const token of fileUploadTheme.dropArea.dragging.split(" ")) {
      expect(area.classList.contains(token)).toBe(true);
    }
    fireEvent.dragLeave(area);
    expect(area.classList.contains("dcf-dragging")).toBe(false);
    for (const token of fileUploadTheme.dropArea.empty.split(" ")) {
      expect(area.classList.contains(token)).toBe(true);
    }

    fireEvent.dragEnter(area);
    fireEvent.dragEnter(area);
    expect(area.classList.contains("dcf-dragging")).toBe(true);
    fireEvent.dragLeave(area);
    expect(area.classList.contains("dcf-dragging")).toBe(true);
    fireEvent.dragLeave(area);
    expect(area.classList.contains("dcf-dragging")).toBe(false);

    const dropEvent = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(dropEvent, "dataTransfer", {
      value: { files: [file("dropped.png", "image/png", 10)] },
    });
    await act(async () => {
      fireEvent(area, dropEvent);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(dropEvent.defaultPrevented).toBe(true);
    expect(cardNames(dragView.container)).toEqual(["dropped.png"]);
    for (const token of fileUploadTheme.dropArea.hasFiles.split(" ")) {
      expect(area.classList.contains(token)).toBe(true);
    }
    expect(area.classList.contains("dcf-dragging")).toBe(false);

    fireEvent.dragEnter(area);
    fireEvent.dragOver(area);
    expect(area.classList.contains("dcf-dragging")).toBe(false);
    const guardedDrop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(guardedDrop, "dataTransfer", {
      value: { files: [file("extra.png", "image/png", 10)] },
    });
    await act(async () => {
      fireEvent(area, guardedDrop);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(cardNames(dragView.container)).toEqual(["dropped.png"]);
    dragView.unmount();

    const hintView = renderUpload({
      formControl: new RgxFormControl(),
      accept: "*",
    });
    expect(hintView.container.textContent).toContain(
      "Drag and drop your image here"
    );
    expect(hintView.container.textContent).toContain(
      "Allowed file types: any — up to 1 MB"
    );
    hintView.unmount();
    const acceptView = renderUpload({
      formControl: new RgxFormControl(),
      accept: ["image/*", ".pdf"],
    });
    expect(acceptView.container.textContent).toContain(
      "Allowed file types: Image, pdf — up to 1 MB"
    );
    acceptView.unmount();

    const presentSpy = jest
      .spyOn(modalHelpers, "presentModal")
      .mockResolvedValue(undefined);
    const imageUrl = dataUrlFor("avatar.png", "image/png");
    const xmlUrl = `data:text/xml;base64,${btoa("<root/>")}`;
    const readEmpty = renderUpload({ operation: "read", label: "Files" });
    const readLabel = readEmpty.container.querySelector("ion-label");
    expect(readEmpty.container.querySelector(".dcf-drop-area")).toBeNull();
    expect(readLabel?.tagName.toLowerCase()).toBe("ion-label");
    expect(readLabel?.innerHTML).toContain("Files");
    expect(
      readEmpty.container.querySelector(".dcf-file-empty")?.textContent
    ).toBe("No files found.");
    readEmpty.unmount();
    const refreshing = renderUpload({ operation: "read", refreshing: true });
    expect(refreshing.container.querySelectorAll(".animate-pulse")).toHaveLength(2);
    expect(refreshing.container.querySelector(".dcf-file-empty")).toBeNull();
    refreshing.unmount();

    const readView = renderUpload({
      operation: "read",
      value: JSON.stringify([imageUrl, xmlUrl]),
    });
    const rows = allWithClasses(readView.container, fileUploadTheme.readRow);
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector("img")?.getAttribute("src")).toBe(imageUrl);
    expect(rows[1].querySelector("img")).toBeNull();
    expect(rows[1].textContent).toContain("file");
    await act(async () => {
      fireEvent.click(rows[0]);
      fireEvent.keyDown(rows[1], { key: "Enter" });
      await Promise.resolve();
    });
    expect(presentSpy).toHaveBeenCalledTimes(2);
    await act(async () => {
      fireEvent.keyDown(rows[0], { key: " " });
      await Promise.resolve();
    });
    expect(presentSpy).toHaveBeenCalledTimes(3);
    readView.unmount();

    const removeBack = renderUpload({
      value: JSON.stringify([imageUrl]),
      multiple: true,
    });
    const removeButton = removeBack.container.querySelector(
      "button[aria-label='Clear']"
    ) as HTMLButtonElement;
    expect(removeButton).toBeTruthy();
    expect((removeButton.getAttribute("aria-label") ?? "").length).toBeGreaterThan(
      0
    );
    const ids = new Set(
      (Array.from(removeBack.container.querySelectorAll("[id]")) as HTMLElement[]).map(
        (element) => element.id
      )
    );
    const dangling: string[] = [];
    for (const labeled of Array.from(
      removeBack.container.querySelectorAll("[for]")
    )) {
      const target = labeled.getAttribute("for") ?? "";
      if (!ids.has(target)) dangling.push(`for=${target}`);
    }
    expect(dangling).toEqual([]);
    removeBack.unmount();

    const destroyControl = new RgxFormControl();
    const destroyView = renderUpload({ formControl: destroyControl });
    await selectFiles(destroyView.container, [
      file("photo.png", "image/png", 10),
    ]);
    const kept = destroyControl.value;
    expect(kept).toBeTruthy();
    destroyView.unmount();
    expect(destroyControl.value).toBe(kept);

    const emptyProps: DecafFileUploadProps = {
      formControl: new RgxFormControl(),
    };
    const emptyView = renderUpload(emptyProps);
    expectThemeOverrideRendered({
      theme: fileUploadTheme,
      rerender: (theme) => emptyView.rerender({ ...emptyProps, theme }),
      container: emptyView.container,
    });
    emptyView.unmount();

    const filledProps: DecafFileUploadProps = {
      formControl: new RgxFormControl(),
      multiple: true,
      accept: "*",
    };
    const filledView = renderUpload(filledProps);
    await selectFiles(filledView.container, [
      file("photo.png", "image/png", 10),
      file("big.png", "image/png", 2 * 1024 * 1024),
      file("doc.txt", "text/plain", 10),
    ]);
    expectThemeOverrideRendered({
      theme: fileUploadTheme,
      rerender: (theme) => filledView.rerender({ ...filledProps, theme }),
      container: filledView.container,
    });
    filledView.unmount();

    const readProps: DecafFileUploadProps = {
      operation: "read",
      value: JSON.stringify([imageUrl, xmlUrl]),
    };
    const themeRead = renderUpload(readProps);
    expectThemeOverrideRendered({
      theme: fileUploadTheme,
      rerender: (theme) => themeRead.rerender({ ...readProps, theme }),
      container: themeRead.container,
    });
    themeRead.unmount();

    const readEmptyProps: DecafFileUploadProps = { operation: "read" };
    const themeEmptyRead = renderUpload(readEmptyProps);
    expectThemeOverrideRendered({
      theme: fileUploadTheme,
      rerender: (theme) => themeEmptyRead.rerender({ ...readEmptyProps, theme }),
      container: themeEmptyRead.container,
    });
    themeEmptyRead.unmount();
  });
});
