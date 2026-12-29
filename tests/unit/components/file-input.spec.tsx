/**
 * @module tests/unit/components/file-input.spec
 * @description Proves the `DecafFileInput` contract: native input attributes, preview swap and
 * removal, validation errors without value mutation, base64/files serialization, thumbnail and
 * icon rows, focus moves and live region announcements, empty-selection clear, read branch,
 * bound control following and the input surface classes.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { RgxFormControl } from "../../../src/lib/engine/form-controls";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafFileInput,
  type DecafFileInputProps,
} from "../../../src/lib/components/form-elements/file-input/DecafFileInput";
import {
  fileInputTheme,
  type IFileInputTheme,
} from "../../../src/lib/components/form-elements/file-input/theme";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";

const originalCache = I18nLoader.cache;
const originalFileReader = globalThis.FileReader;

function renderFileInput(
  props: DecafFileInputProps = {},
  translate = new RgxTranslateService("en", "en")
) {
  const wrap = (next: DecafFileInputProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafFileInput {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafFileInputProps = {}) =>
    result.rerender(wrap(next));
  return { ...result, rerender };
}

function mockFileReader(): string {
  const expected = `data:text/plain;base64,${Buffer.from("note.txt").toString(
    "base64"
  )}`;
  class FakeFileReader {
    result: string | null = null;
    error: { message: string } | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    readAsDataURL(): void {
      this.result = expected;
      Promise.resolve().then(() => this.onload?.());
    }
  }
  (globalThis as unknown as { FileReader: unknown }).FileReader =
    FakeFileReader;
  return expected;
}

function setFiles(input: HTMLInputElement, files: unknown): void {
  Object.defineProperty(input, "files", {
    value: files,
    configurable: true,
  });
}

async function chooseFile(
  input: HTMLInputElement,
  file: File,
  list?: unknown
): Promise<unknown> {
  const files = list ?? ([file] as unknown as FileList);
  setFiles(input, files);
  await act(async () => {
    fireEvent.change(input);
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
  return files;
}

describe("DecafFileInput", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: { ...(originalCache.en ?? {}), ...en },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    (globalThis as unknown as { FileReader: unknown }).FileReader =
      originalFileReader;
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("renders the native file input with accept multiple and aria attributes", () => {
    const { container } = renderFileInput({
      name: "doc",
      for: "doc-field",
      label: "Document",
      accept: ["image/*", ".pdf"],
      required: true,
      multiple: true,
      ariaDescribedBy: "help",
      hint: "Hint",
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.id).toBe("doc-field");
    expect(input.name).toBe("doc");
    expect(input.accept).toBe("image/*,.pdf");
    expect(input.multiple).toBe(true);
    expect(input.disabled).toBe(false);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("required")).toBe(false);
    expect(input.getAttribute("aria-describedby")).toBe(
      "help doc-field-helper"
    );
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Document");
    expect(label.getAttribute("for")).toBe("doc-field");
    expect(container.querySelector("[data-file-input-preview]")).toBeNull();
    expect(container.querySelectorAll("[role='status']")).toHaveLength(1);
  });

  it("defaults to base64 and sets control and value to the data URL", async () => {
    const expected = mockFileReader();
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      label: "Doc",
      formControl: control,
      onValueChange,
      onChange,
      onListenEvent,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    await chooseFile(input, file);
    expect(control.value).toBe(expected);
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(expected);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].value).toBe(expected);
    expect(onChange.mock.calls[0][0].event).toBeTruthy();
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafFileInput",
        value: expected,
      })
    );
    expect(container.querySelector("[data-file-input-preview]")).toBeTruthy();
    expect(container.querySelector("[role='group']")?.textContent).toContain(
      "note.txt"
    );
    expect(container.querySelector(".tabler-icon-file-text")).toBeTruthy();
  });

  it("keeps the FileList in the control while value and event carry the file name in files mode", async () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      valueType: "files",
      formControl: control,
      onValueChange,
      onChange,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const file = new File(["data"], "report.pdf", {
      type: "application/pdf",
    });
    const fileList = {
      0: file,
      length: 1,
      item: (index: number) => (index === 0 ? file : null),
    } as unknown as FileList;
    await chooseFile(input, file, fileList);
    expect(control.value).toBe(fileList);
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("report.pdf");
    expect(onChange.mock.calls[0][0].value).toBe("report.pdf");
    expect(onChange.mock.calls[0][0].event).toBeTruthy();
    expect(container.querySelector("[data-file-input-preview]")?.textContent).toContain(
      "report.pdf"
    );
  });

  it("rejects an accept mismatch without changing value or control and maps not_allowed message", async () => {
    const control = new RgxFormControl("data:image/png;base64,AAAA");
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      label: "Doc",
      accept: "image/*",
      formControl: control,
      onValueChange,
      onChange,
    });
    const preview = container.querySelector(
      "[data-file-input-preview]"
    ) as HTMLElement;
    expect(preview).toBeTruthy();
    const { container: editable } = renderFileInput({
      name: "doc2",
      label: "Doc",
      accept: "image/*",
      formControl: control,
      selectionPreview: false,
      onValueChange,
      onChange,
    });
    const native = editable.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const file = new File(["bad"], "bad.pdf", {
      type: "application/pdf",
    });
    await chooseFile(native, file);
    expect(control.value).toBe("data:image/png;base64,AAAA");
    expect(control.dirty).toBe(true);
    expect(control.errors).toEqual({
      not_allowed: "component.file_upload.errors.not_allowed|pdf",
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    const alert = editable.querySelector("[role='alert']") as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain("pdf");
    expect(alert.textContent).toContain("not allowed");
  });

  it("sets the max_size error with the MB limit when the file exceeds maxFileSize", async () => {
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const props: DecafFileInputProps = {
      name: "doc",
      label: "Doc",
      maxFileSize: 2,
      formControl: control,
      selectionPreview: false,
      onValueChange,
    };
    const { container } = renderFileInput(props);
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const bigContent = "x".repeat(2 * 1024 * 1024 + 1);
    const file = new File([bigContent], "big.txt", { type: "text/plain" });
    await chooseFile(input, file);
    expect(control.errors).toEqual({
      max_size: "component.file_upload.errors.max_size|2",
    });
    expect(control.value).toBeUndefined();
    expect(onValueChange).not.toHaveBeenCalled();
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert.textContent).toContain("2 MB");
    expect(props.maxFileSize).toBe(2);
  });

  it("swaps the native input for the preview row and back after Remove", async () => {
    mockFileReader();
    const control = new RgxFormControl();
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      label: "Doc",
      formControl: control,
      onValueChange,
      onChange,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    await chooseFile(input, file);
    expect(container.querySelector("input[type='file']")).toBeNull();
    expect(container.querySelector("[data-file-input-preview]")).toBeTruthy();
    expect(container.querySelector("label")?.hasAttribute("for")).toBe(false);
    const remove = container.querySelector(
      "[data-file-input-remove] button"
    ) as HTMLButtonElement;
    expect(remove).toBeTruthy();
    await act(async () => {
      fireEvent.click(remove);
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(container.querySelector("input[type='file']")).toBeTruthy();
    expect(container.querySelector("[data-file-input-preview]")).toBeNull();
    expect(control.value).toBeUndefined();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(undefined);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ value: undefined })
    );
  });

  it("keeps the native input with selectionPreview false or multiple", () => {
    const hidden = renderFileInput({
      name: "doc",
      selectionPreview: false,
      value: "data:text/plain;base64,aGk=",
    });
    expect(
      hidden.container.querySelector("input[type='file']")
    ).toBeTruthy();
    expect(
      hidden.container.querySelector("[data-file-input-preview]")
    ).toBeNull();
    hidden.unmount();

    const multiple = renderFileInput({
      name: "doc",
      multiple: true,
      value: "data:text/plain;base64,aGk=",
    });
    const input = multiple.container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.multiple).toBe(true);
    expect(
      multiple.container.querySelector("[data-file-input-preview]")
    ).toBeNull();
  });

  it("shows a thumbnail for an image data URL and an icon and name for other files", () => {
    const image = renderFileInput({
      name: "doc",
      value: "data:image/png;base64,AAAA",
    });
    const img = image.container.querySelector("img") as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute("alt")).toBe("");
    for (const token of fileInputTheme.previewThumb.split(" ")) {
      expect(img.classList.contains(token)).toBe(true);
    }
    expect(
      image.container.querySelector("[data-file-input-preview]")?.textContent
    ).toContain("Selected file");
    image.unmount();

    const other = renderFileInput({
      name: "doc",
      value: "/files/report%20final.pdf",
    });
    expect(other.container.querySelector("img")).toBeNull();
    expect(other.container.querySelector(".tabler-icon-file-text")).toBeTruthy();
    expect(
      other.container.querySelector("[data-file-input-preview]")?.textContent
    ).toContain("report final.pdf");
    other.unmount();

    const fileObject = renderFileInput({
      name: "doc",
      value: new File(["x"], "avatar.png", { type: "image/png" }),
    });
    expect(
      fileObject.container.querySelector("[data-file-input-preview]")?.textContent
    ).toContain("avatar.png");
  });

  it("moves focus to Remove after a choice and back to the input after Remove", async () => {
    mockFileReader();
    const control = new RgxFormControl();
    const { container } = renderFileInput({
      name: "doc",
      label: "Avatar",
      formControl: control,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    await chooseFile(input, file);
    await waitFor(() => {
      expect(document.activeElement).toBe(
        container.querySelector("[data-file-input-remove] button")
      );
    });
    await act(async () => {
      fireEvent.click(
        container.querySelector(
          "[data-file-input-remove] button"
        ) as HTMLButtonElement
      );
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(
        container.querySelector("input[type='file']")
      );
    });
  });

  it("announces choice and removal in a polite live region", async () => {
    mockFileReader();
    const control = new RgxFormControl();
    const { container } = renderFileInput({
      name: "doc",
      label: "Doc",
      formControl: control,
    });
    const status = () =>
      container.querySelector("[role='status']") as HTMLElement;
    expect(container.querySelectorAll("[role='status']")).toHaveLength(1);
    expect(status().getAttribute("aria-live")).toBe("polite");
    expect(status().classList.contains("sr-only")).toBe(true);
    expect(status().textContent).toBe("");
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    await chooseFile(
      input,
      new File(["hello"], "note.txt", { type: "text/plain" })
    );
    await waitFor(() => {
      expect(status().textContent).toBe("File chosen: note.txt");
    });
    await act(async () => {
      fireEvent.click(
        container.querySelector(
          "[data-file-input-remove] button"
        ) as HTMLButtonElement
      );
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await waitFor(() => {
      expect(status().textContent).toBe("File removed");
    });
  });

  it("clears value control and emits undefined on empty selection", () => {
    const control = new RgxFormControl("data:text/plain;base64,aGk=");
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      selectionPreview: false,
      formControl: control,
      onValueChange,
      onChange,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    setFiles(input, [] as unknown as FileList);
    fireEvent.change(input);
    expect(control.value).toBeUndefined();
    expect(control.dirty).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(undefined);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ value: undefined })
    );
    expect(container.querySelector("input[type='file']")).toBeTruthy();

    const onValueChange2 = jest.fn();
    const disabled = renderFileInput({
      name: "doc-disabled",
      value: "data:image/png;base64,AAAA",
      disabled: true,
      onValueChange: onValueChange2,
    });
    const remove = disabled.container.querySelector(
      "[data-file-input-remove] button"
    ) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    fireEvent.click(remove);
    expect(onValueChange2).not.toHaveBeenCalled();
  });

  it("names every control and keeps label association and no dangling described-by ids", () => {
    const { container, rerender } = renderFileInput({
      name: "doc",
      for: "doc-field",
      label: "Document",
      required: true,
      hint: "Hint",
      value: "data:text/plain;base64,aGk=",
      ariaDescribedBy: "doc-field-helper",
    });
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("Document");
    expect(label.hasAttribute("for")).toBe(false);
    expect(label.querySelector("span[aria-hidden='true']")?.textContent).toBe(
      "*"
    );
    const preview = container.querySelector(
      "[data-file-input-preview]"
    ) as HTMLElement;
    expect(preview.getAttribute("role")).toBe("group");
    expect(preview.getAttribute("aria-label")).toBe("Document");
    const describedBy = preview.getAttribute("aria-describedby");
    expect(describedBy).toBe("doc-field-helper");
    for (const id of (describedBy ?? "").split(/\s+/).filter(Boolean)) {
      expect(container.querySelector(`#${id}`)).toBeTruthy();
    }
    const remove = container.querySelector(
      "[data-file-input-remove] button"
    ) as HTMLButtonElement;
    expect(remove.getAttribute("aria-label")).toBe(
      "Remove file Selected file"
    );
    expect(remove.textContent).toBe("Remove file");

    rerender({
      name: "doc",
      for: "doc-field",
      label: "Document",
      required: true,
      hint: "Hint",
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    expect(container.querySelector("label")?.getAttribute("for")).toBe(
      "doc-field"
    );
    expect(input.id).toBe("doc-field");
    const nativeDescribedBy = input.getAttribute("aria-describedby");
    expect(nativeDescribedBy).toBe("doc-field-helper");
    for (const id of (nativeDescribedBy ?? "").split(/\s+/).filter(Boolean)) {
      expect(container.querySelector(`#${id}`)).toBeTruthy();
    }
  });

  it("renders the read branch row or text for data URLs files and plain text", () => {
    const image = renderFileInput({
      name: "doc",
      label: "Doc",
      value: "data:image/png;base64,AAAA",
      operation: "read",
    });
    expect(image.container.querySelector("input")).toBeNull();
    expect(image.container.querySelector("button")).toBeNull();
    expect(
      image.container.querySelector("[role='group']")?.getAttribute(
        "aria-describedby"
      )
    ).toBeNull();
    expect(image.container.querySelector("img")).toBeTruthy();
    for (const token of fileInputTheme.readonlyGroup.split(" ")) {
      expect(
        image.container.firstElementChild!.classList.contains(token)
      ).toBe(true);
    }
    image.unmount();

    const fileObject = renderFileInput({
      name: "doc",
      value: new File(["x"], "avatar.png", { type: "image/png" }),
      operation: "read",
    });
    expect(
      fileObject.container.querySelector("[role='group']")?.textContent
    ).toContain("avatar.png");
    expect(fileObject.container.querySelector(".tabler-icon-file-text")).toBeTruthy();
    fileObject.unmount();

    const plain = renderFileInput({
      name: "doc",
      value: "plain value",
      operation: "read",
    });
    expect(plain.container.querySelector("[role='group']")).toBeNull();
    expect(plain.container.textContent).toContain("plain value");
    plain.unmount();

    const empty = renderFileInput({
      name: "doc",
      operation: "read",
    });
    expect(empty.container.textContent).toBe("-");
  });

  it("follows the bound control value reset and disabled changes", () => {
    const control = new RgxFormControl("data:text/plain;base64,aGk=");
    const { container } = renderFileInput({
      name: "doc",
      label: "Doc",
      formControl: control,
    });
    expect(container.querySelector("[data-file-input-preview]")).toBeTruthy();
    act(() => control.setValue(undefined));
    expect(container.querySelector("[data-file-input-preview]")).toBeNull();
    expect(container.querySelector("input[type='file']")).toBeTruthy();
    act(() => control.setValue("data:text/plain;base64,b2s="));
    expect(container.querySelector("[data-file-input-preview]")).toBeTruthy();
    act(() => control.disable());
    expect(
      (
        container.querySelector(
          "[data-file-input-remove] button"
        ) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    act(() => control.enable());
    expect(
      (
        container.querySelector(
          "[data-file-input-remove] button"
        ) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    act(() => control.setValue(undefined));
    act(() => control.disable());
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it("marks blur touched emits change and blur events and forwards onListenEvent", async () => {
    const expected = mockFileReader();
    const control = new RgxFormControl();
    const onBlur = jest.fn();
    const onChange = jest.fn();
    const onListenEvent = jest.fn();
    const { container } = renderFileInput({
      name: "doc",
      selectionPreview: false,
      formControl: control,
      onBlur,
      onChange,
      onListenEvent,
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    await chooseFile(
      input,
      new File(["hello"], "note.txt", { type: "text/plain" })
    );
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].value).toBe(expected);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafFileInput",
        value: expected,
      })
    );
    fireEvent.blur(input);
    expect(control.touched).toBe(true);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "blurEvent",
        component: "DecafFileInput",
      })
    );
  });

  it("paints the input default and disabled surfaces and keeps a single focus indicator", () => {
    const { container, rerender } = renderFileInput({
      name: "doc",
      className: "extra-class",
    });
    const input = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    for (const token of fileInputTheme.input.split(" ").filter(Boolean)) {
      expect(input.classList.contains(token)).toBe(true);
    }
    for (const token of fileInputTheme.inputDefault.split(" ").filter(Boolean)) {
      expect(input.classList.contains(token)).toBe(true);
    }
    expect(input.classList.contains("extra-class")).toBe(true);
    expect(input.classList.contains("outline-none")).toBe(false);
    expect(input.className.split(" ").filter((token) => token === "focus:ring-3")).toHaveLength(1);
    rerender({ name: "doc", disabled: true, className: "extra-class" });
    const disabledInput = container.querySelector(
      "input[type='file']"
    ) as HTMLInputElement;
    expect(disabledInput.disabled).toBe(true);
    for (const token of fileInputTheme.inputDisabled.split(" ").filter(Boolean)) {
      expect(disabledInput.classList.contains(token)).toBe(true);
    }
    expect(disabledInput.classList.contains("dark:bg-gray-900")).toBe(false);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafFileInput
          name="doc"
          label="Doc"
          value="data:image/png;base64,AAAA"
          hint="Hint"
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IFileInputTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafFileInput
            name="doc"
            label="Doc"
            value="data:image/png;base64,AAAA"
            hint="Hint"
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IFileInputTheme>({
      theme: fileInputTheme,
      rerender,
      container: result.container,
    });
  });
});
