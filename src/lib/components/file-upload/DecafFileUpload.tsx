/**
 * @module lib/components/file-upload
 * @description File upload component module.
 * @summary Exposes {@link DecafFileUpload}, a card-wrapped file picker and drag-and-drop area
 * that validates selected files against accepted types and a maximum size, previews images
 * and XML through the modal contract, and serializes the selection into the form value as
 * base64 data URLs or structured file records. Read-only operations render the stored files as
 * its own rows instead of projecting into the R14 list item.
 */
import React, { useEffect, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Logging } from "@decaf-ts/logging";
import { IonLabel } from "@ionic/react";
import { ComponentEventNames } from "../../engine/constants.js";
import type { IRgxChangeEventDetail } from "../../engine/form-field-config.js";
import type { IFileUploadError } from "../../engine/interfaces.js";
import type { FunctionLike, KeyValue } from "../../engine/types.js";
import { useRgxField, type IRgxFormFieldOptions } from "../../hooks/useRgxField.js";
import { useTranslate } from "../../services/RgxContext.js";
import type { FlexPosition } from "../../shared/types.js";
import {
  escapeHtml,
  mergeTheme,
  resolveAcceptAttribute,
  validateFileConstraints,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafSkeleton } from "../skeleton/DecafSkeleton.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { IFormFieldBaseProps } from "../form-elements/form-field-props.js";
import { presentModal } from "../modal/modal.helpers.js";
import type { IFileUploadTheme } from "./theme.js";
import { fileUploadTheme } from "./theme.js";

const log = Logging.for("for-react");

/**
 * @description Entry held by the component file list.
 * @summary A freshly selected `File` or a restored record carrying its serialized source.
 * @typeDef FileUploadEntry
 * @memberOf module:for-react
 */
export type FileUploadEntry = File | KeyValue;

/**
 * @description Component surface handed to a custom {@link DecafFileUploadProps.previewHandler}.
 * @summary React has no component instance, so the handler receives this snapshot-like API
 * object carrying the current selection state and the component's preview/clear helpers.
 * @interface DecafFileUploadPreviewApi
 * @memberOf module:for-react
 */
export interface DecafFileUploadPreviewApi {
  /** @description Current file list entries in display order. */
  readonly files: FileUploadEntry[];
  /** @description Rejected files from the last selection. */
  readonly errors: IFileUploadError[];
  /** @description Data URL of the first selected file, when present. */
  readonly previewFile: string | undefined;
  /** @description Data URLs parallel to the file list. */
  readonly previewUrls: string[];
  /** @description Current serialized form value. */
  readonly value: unknown;
  /** @description Writes a new serialized value to the bound control. */
  setValue(value: unknown): void;
  /** @description Clears files, previews and errors and writes `null` to the bound control. */
  handleClear(): void;
  /** @description Opens the built-in preview for the supplied entry and content type. */
  preview(file: File | string, fileExtension?: string): Promise<void>;
}

/**
 * @description Custom preview callback accepted by {@link DecafFileUploadProps.previewHandler}.
 * @summary Runs before every built-in preview branch (image lightbox and XML inline modal).
 * @typeDef DecafFileUploadPreviewHandler
 * @memberOf module:for-react
 */
export type DecafFileUploadPreviewHandler = (
  component: DecafFileUploadPreviewApi,
  payload: { data: File | string }
) => unknown;

/**
 * @description Public props accepted by {@link DecafFileUpload}.
 * @summary Keeps the for-angular file-upload input names, defaults and unions: every base field
 * prop plus the upload constraints, serialization mode, display knobs, preview callback and
 * theme override. `refreshing` is the React-side loading flag of the read branch.
 * @interface DecafFileUploadProps
 * @memberOf module:for-react
 */
export interface DecafFileUploadProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link fileUploadTheme}. */
  theme?: ThemeOverride<IFileUploadTheme>;
  /** @description Field name; default `"FileUploadComponent"`. Never anchors the locale. */
  name?: string;
  /** @description Translation namespace; default `"component.file_upload"`. */
  locale?: string;
  /** @description Value subtype hint kept for API parity; default `"text"`. */
  subType?: string;
  /** @description Allows multiple files; forced on by `enableDirectoryMode`; default `false`. */
  multiple?: boolean;
  /** @description Serialization mode: `base64` data URLs or `files` records; default `"base64"`. */
  valueType?: "base64" | "files";
  /** @description Custom select button label (translation key or literal). */
  buttonLabel?: string;
  /** @description Drop-area size knob; default `"large"`. */
  size?: "large" | "small" | "default";
  /** @description Drop-area flex/text alignment knob; default `"center"`. */
  position?: FlexPosition;
  /** @description Accepted file types (`*`, `mime/*`, exact mime or extension); default `["image/*"]`. */
  accept?: string | string[];
  /** @description Shows the upload icon in the empty state; default `true`. */
  showIcon?: boolean;
  /** @description Enables directory selection (forces multiple and `webkitdirectory`); default `false`. */
  enableDirectoryMode?: boolean;
  /** @description Custom preview callback checked before every built-in preview branch. */
  previewHandler?: DecafFileUploadPreviewHandler | FunctionLike;
  /** @description Maximum file size in megabytes; default `1` (converted once to bytes). */
  maxFileSize?: number;
  /** @description Shows the read-branch skeleton instead of the empty message while true; default `false`. */
  refreshing?: boolean;
}

/**
 * @description Reports whether an entry is a live `File` instance (SSR-safe).
 * @param {unknown} entry - File list entry to inspect.
 * @return {boolean} `true` when the entry is a `File`.
 * @function isFileEntry
 * @memberOf module:for-react
 */
function isFileEntry(entry: unknown): entry is File {
  return typeof File !== "undefined" && entry instanceof File;
}

/**
 * @description Reads the display name of a file list entry.
 * @param {FileUploadEntry} entry - File list entry.
 * @return {string} The file name or an empty string.
 * @function entryName
 * @memberOf module:for-react
 */
function entryName(entry: FileUploadEntry): string {
  return isFileEntry(entry)
    ? entry.name
    : String((entry as KeyValue)?.["name"] ?? "");
}

/**
 * @description Reads the MIME type of a file list entry.
 * @param {FileUploadEntry} entry - File list entry.
 * @return {string} The MIME type or an empty string.
 * @function entryType
 * @memberOf module:for-react
 */
function entryType(entry: FileUploadEntry): string {
  return isFileEntry(entry)
    ? entry.type
    : String((entry as KeyValue)?.["type"] ?? "");
}

/**
 * @description Reads the byte size of a file list entry.
 * @param {FileUploadEntry} entry - File list entry.
 * @return {number} The size in bytes, `0` when missing.
 * @function entrySize
 * @memberOf module:for-react
 */
function entrySize(entry: FileUploadEntry): number {
  if (isFileEntry(entry)) return entry.size || 0;
  const size = Number((entry as KeyValue)?.["size"] ?? 0);
  return Number.isFinite(size) ? size : 0;
}

/**
 * @description Resolves the preview payload of a file list entry.
 * @summary Restored records carry their stored `source`; live files return themselves so the
 * preview reads their data URL.
 * @param {FileUploadEntry} entry - File list entry.
 * @return {File | string} The serialized source when present, the entry otherwise.
 * @function fileSource
 * @memberOf module:for-react
 */
function fileSource(entry: FileUploadEntry): File | string {
  const source = (entry as KeyValue)?.["source"] as string | undefined;
  return source || (entry as File);
}

/**
 * @description Reports whether a file list entry holds image content.
 * @param {FileUploadEntry} entry - File list entry.
 * @return {boolean} `true` when the entry's MIME type starts with `image`.
 * @function isPreviewableImage
 * @memberOf module:for-react
 */
function isPreviewableImage(entry: FileUploadEntry): boolean {
  return entryType(entry).startsWith("image");
}

/**
 * @description Formats a byte count as `KB` or `MB` with one decimal.
 * @param {number} size - Size in bytes.
 * @return {string} The human-readable size string.
 * @function formatFileSize
 * @memberOf module:for-react
 */
function formatFileSize(size: number): string {
  const bytes = size || 0;
  return bytes / 1024 < 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1048576).toFixed(1)} MB`;
}

/**
 * @description Formats the accept list for the empty-state hint.
 * @summary `*` renders as `any`, `mime/*` as the capitalized family (`image/*` becomes
 * `Image`), and extensions or exact MIME types without their leading dot.
 * @param {string | string[] | undefined} accept - Configured accept list.
 * @return {string} The comma-separated display label.
 * @function formatAcceptLabel
 * @memberOf module:for-react
 */
function formatAcceptLabel(accept: string | string[] | undefined): string {
  const entries = Array.isArray(accept)
    ? accept
    : String(accept ?? "").split(",");
  return entries
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      if (entry === "*") return "any";
      if (entry.endsWith("/*")) {
        return entry.charAt(0).toUpperCase() + entry.slice(1, -2);
      }
      return entry.replace(/^\./, "");
    })
    .join(", ");
}

/**
 * @description Reports whether a string is valid base64 or a base64 data URL.
 * @param {string} value - Candidate string.
 * @return {boolean} `true` when it matches the base64 or data-URL pattern.
 * @function isBase64String
 * @memberOf module:for-react
 */
function isBase64String(value: string): boolean {
  const pure = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
  const dataUrl = /^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,[A-Za-z0-9+/]+={0,2}$/;
  return !!value && (pure.test(value) || dataUrl.test(value));
}

/**
 * @description Extracts the MIME type embedded in a base64 data URL.
 * @param {string} base64 - Data URL to inspect.
 * @return {string} The MIME type or an empty string when none is present.
 * @function getFileMime
 * @memberOf module:for-react
 */
function getFileMime(base64: string): string {
  const match = base64.match(/^data:(.*?);base64,/);
  return match ? match[1] : "";
}

/**
 * @description Validates a generated data URL.
 * @param {string | undefined} dataURL - Candidate data URL.
 * @return {boolean} `true` when it matches the base64 data-URL pattern and decodes.
 * @function isValidDataURL
 * @memberOf module:for-react
 */
function isValidDataURL(dataURL: string | undefined): boolean {
  if (!dataURL || typeof dataURL !== "string") return false;
  const match = dataURL.match(
    /^data:([a-zA-Z0-9.+-\\/]+);base64,([A-Za-z0-9+/=\s]+)$/
  );
  if (!match) return false;
  try {
    if (typeof atob === "function") {
      atob(match[2].replace(/\s+/g, ""));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * @description Parses a stored serialized value back into file list entries.
 * @summary Non-JSON values are logged and degrade to an empty list. Data-URL strings restore as
 * `{ name: "file", type: mime, source }`, record objects keep their metadata and invalid
 * entries are dropped.
 * @param {unknown} raw - Serialized JSON value.
 * @return {FileUploadEntry[]} The restored entries.
 * @function parseStoredEntries
 * @memberOf module:for-react
 */
function parseStoredEntries(raw: unknown): FileUploadEntry[] {
  if (raw === undefined || raw === null || raw === "") return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(raw));
  } catch (error: unknown) {
    log
      .for(parseStoredEntries)
      .error(
        `Error parsing file list: ${(error as Error)?.message || String(error)}`
      );
    return [];
  }
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (!entries.length) return [];
  return entries
    .map((entry): FileUploadEntry | false => {
      if (typeof entry === "string") {
        const mime = isBase64String(entry) && getFileMime(entry);
        if (!mime) return false;
        return { name: "file", type: mime, source: entry };
      }
      if (
        entry &&
        typeof entry === "object" &&
        typeof (entry as KeyValue)["source"] === "string"
      ) {
        return entry as KeyValue;
      }
      return false;
    })
    .filter(Boolean) as FileUploadEntry[];
}

/**
 * @description Resolves the synchronous preview URLs of restored entries.
 * @param {FileUploadEntry[]} entries - File list entries.
 * @return {string[]} One source URL per entry (empty string for live files).
 * @function sourceUrls
 * @memberOf module:for-react
 */
function sourceUrls(entries: FileUploadEntry[]): string[] {
  return entries.map((entry) =>
    isFileEntry(entry)
      ? ""
      : String((entry as KeyValue)?.["source"] ?? "")
  );
}

/**
 * @description Reads files as base64 data URLs through `FileReader`.
 * @param {File[]} files - Files to read.
 * @return {Promise<string[]>} One data URL per file in input order.
 * @function readFilesAsDataUrls
 * @memberOf module:for-react
 */
function readFilesAsDataUrls(files: File[]): Promise<string[]> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(reader.error);
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsDataURL(file);
        })
    )
  );
}

/**
 * @description Card-wrapped file picker with drag-and-drop, validation, previews and serialization.
 * @summary Validates selections against `accept` and `maxFileSize` (converted once from MB to
 * bytes), appends or replaces entries with images sorted after non-images, serializes into the
 * bound control as base64 data URLs or `{ name, size, type, source }` records, restores stored
 * values, previews images through the lightbox modal and XML as escaped `<pre>` text, and
 * renders the read-only list rows in `read`/`delete` operations.
 * @param {DecafFileUploadProps} props - Field binding, constraints, preview, theme and event props.
 * @returns {React.ReactElement} The rendered file upload card.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFileUpload name="avatar" multiple accept={["image/*"]} maxFileSize={2} />
 * ```
 */
export function DecafFileUpload(
  props: DecafFileUploadProps
): React.ReactElement {
  const {
    theme,
    name = "FileUploadComponent",
    locale = "component.file_upload",
    subType = "text",
    multiple = false,
    valueType = "base64",
    buttonLabel,
    size = "large",
    position = "center",
    accept = ["image/*"],
    showIcon = true,
    enableDirectoryMode = false,
    previewHandler,
    maxFileSize = 1,
    refreshing = false,
    label,
    operation = OperationKeys.CREATE,
    className = "",
    value,
    disabled = false,
    onValueChange,
    onListenEvent,
  } = props;
  void subType;
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IFileUploadTheme>(fileUploadTheme, theme);
  const field = useRgxField({
    ...(props as unknown as IRgxFormFieldOptions),
    multiple: false,
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);
  const resolvedMultiple = multiple || enableDirectoryMode;
  const maxBytes = (maxFileSize ?? 1) * 1024 * 1024;
  const maxMegabytes = maxBytes / 1024 / 1024;
  const isEdit =
    operation === OperationKeys.CREATE || operation === OperationKeys.UPDATE;
  const externalValue = value !== undefined ? value : field.value;
  const previousExternalRef = useRef<unknown>(externalValue);
  const lastKnownValueRef = useRef<unknown>(externalValue);
  const [files, setFiles] = useState<FileUploadEntry[]>(() =>
    parseStoredEntries(externalValue)
  );
  const [previewUrls, setPreviewUrls] = useState<string[]>(() =>
    sourceUrls(files)
  );
  const [previewFile, setPreviewFile] = useState<string | undefined>(
    () => previewUrls[0] || undefined
  );
  const [errors, setErrors] = useState<IFileUploadError[]>([]);
  const [dragging, setDragging] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (externalValue === previousExternalRef.current) return;
    previousExternalRef.current = externalValue;
    if (externalValue === lastKnownValueRef.current) return;
    lastKnownValueRef.current = externalValue;
    const restored = parseStoredEntries(externalValue);
    const urls = sourceUrls(restored);
    setFiles(restored);
    setPreviewUrls(urls);
    setPreviewFile(urls[0] || undefined);
  }, [externalValue]);

  /**
   * @description Writes a serialized value into the bound control and emits `onValueChange`.
   * @param {unknown} nextValue - Serialized value (or `null`).
   * @returns {void}
   */
  function applyValue(nextValue: unknown): void {
    lastKnownValueRef.current = nextValue;
    field.setValue(nextValue);
    field.control?.markAsDirty();
    onValueChange?.(nextValue);
  }

  /**
   * @description Emits the standard `changeEvent` payload (callback prop and `node.emit`).
   * @param {unknown} nextValue - Serialized value carried by the event.
   * @returns {void}
   */
  function emitChange(nextValue: unknown): void {
    const detail = {
      value: nextValue,
      name: ComponentEventNames.CHANGE,
      component: name,
    };
    field.emitChange(detail as IRgxChangeEventDetail);
    onListenEvent?.(detail);
  }

  /**
   * @description Clears the recorded validation errors.
   * @returns {void}
   */
  function clearErrors(): void {
    setErrors([]);
  }

  /**
   * @description Resolves data URLs for one or more files, dropping invalid URLs.
   * @param {File[] | File} [input] - Files to read; defaults to the current selection.
   * @returns {Promise<string[] | undefined>} Full URL list, or `undefined` when unreadable.
   */
  async function getDataURLs(
    input?: File[] | File
  ): Promise<string[] | undefined> {
    if (!input) return undefined;
    const list = Array.isArray(input) ? input : [input];
    try {
      const urls = await readFilesAsDataUrls(list);
      if (urls.some((url) => !isValidDataURL(url))) return undefined;
      return urls;
    } catch {
      return undefined;
    }
  }

  /**
   * @description Serializes the file list according to `valueType`.
   * @param {FileUploadEntry[]} entries - Entries to serialize.
   * @returns {Promise<string | undefined>} JSON string, or `undefined` when an entry is unreadable.
   */
  async function serialize(
    entries: FileUploadEntry[]
  ): Promise<string | undefined> {
    if (!entries.length) return undefined;
    if (valueType === "base64") {
      const urls: string[] = [];
      for (const entry of entries) {
        const url = isFileEntry(entry)
          ? (await getDataURLs(entry))?.[0]
          : ((entry as KeyValue)["source"] as string | undefined);
        if (!url) return undefined;
        urls.push(url);
      }
      return JSON.stringify(urls);
    }
    const data: KeyValue[] = [];
    for (const entry of entries) {
      const record = isFileEntry(entry)
        ? {
            name: entry.name,
            size: entry.size,
            type: entry.type,
            source: (await getDataURLs(entry))?.[0],
          }
        : {
            name: (entry as KeyValue)["name"],
            size: (entry as KeyValue)["size"],
            type: (entry as KeyValue)["type"],
            source: (entry as KeyValue)["source"],
          };
      if (!record.source) return undefined;
      data.push(record);
    }
    return JSON.stringify(data);
  }

  /**
   * @description Refreshes the preview URL list and first-file preview.
   * @param {FileUploadEntry[]} entries - Current file list.
   * @returns {Promise<void>}
   */
  async function getPreview(entries: FileUploadEntry[]): Promise<void> {
    setPreviewFile(undefined);
    setPreviewUrls([]);
    if (!entries?.length) return;
    const urls: string[] = [];
    for (const entry of entries) {
      if (isFileEntry(entry)) {
        const dataUrl = await getDataURLs(entry);
        urls.push(dataUrl?.[0] ?? "");
      } else {
        urls.push(String((entry as KeyValue)["source"] ?? ""));
      }
    }
    setPreviewUrls(urls);
    setPreviewFile(urls[0] || undefined);
  }

  /**
   * @description Validates a single file against the component constraints.
   * @param {File} file - File to validate.
   * @returns {true | string} `true` when valid, otherwise the error key.
   */
  function validateFile(file: File): true | string {
    return validateFileConstraints(file, accept, maxBytes);
  }

  /**
   * @description Validates a selection, updates the list, serializes and emits once.
   * @param {File[]} selected - Selected or dropped files.
   * @returns {Promise<void>}
   */
  async function handleSelectionConfirm(selected: File[]): Promise<void> {
    const validFiles: File[] = [];
    const nextErrors: IFileUploadError[] = [];
    for (const file of selected) {
      const result = validateFile(file);
      if (result === true) validFiles.push(file);
      else {
        nextErrors.push({ name: file.name, error: result, size: file.size });
      }
    }
    setErrors(nextErrors);
    let nextFiles: FileUploadEntry[];
    if (resolvedMultiple) {
      nextFiles = (files as FileUploadEntry[]).concat(validFiles);
    } else {
      nextFiles = validFiles.length ? [validFiles[0]] : [];
    }
    let emitted: unknown = field.value;
    if (nextFiles.length) {
      nextFiles = [...nextFiles].sort((a, b) => {
        const aIsImage = entryType(a).includes("image");
        const bIsImage = entryType(b).includes("image");
        if (aIsImage && !bIsImage) return 1;
        if (!aIsImage && bIsImage) return -1;
        return 0;
      });
      setFiles(nextFiles);
      const serialized = await serialize(nextFiles);
      applyValue(serialized);
      emitted = serialized;
    } else {
      setFiles([]);
    }
    await getPreview(nextFiles);
    emitChange(emitted);
  }

  /**
   * @description Handles the hidden input change event.
   * @param {React.ChangeEvent<HTMLInputElement>} event - Native change event.
   * @returns {Promise<void>}
   */
  async function handleSelection(
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    clearErrors();
    const input = event.currentTarget;
    if (input.files) {
      const fileList = Array.from(input.files);
      await handleSelectionConfirm(fileList);
      input.value = "";
    }
  }

  /**
   * @description Clicks the hidden file input to open the picker.
   * @returns {void}
   */
  function handleClickToSelect(): void {
    const root = rootRef.current;
    if (!root) return;
    const input = root.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement | null;
    input?.click();
  }

  /**
   * @description Handles the drop event: resets drag state and processes dropped files once.
   * @param {React.DragEvent<HTMLDivElement>} event - Drop event.
   * @returns {void}
   */
  function handleDrop(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current = 0;
    setDragging(false);
    if (files.length) return;
    clearErrors();
    if (!event.dataTransfer) return;
    const fileList = Array.from(event.dataTransfer.files);
    void handleSelectionConfirm(fileList);
  }

  /**
   * @description Handles drag over: sets the dragging state unless files exist.
   * @param {React.DragEvent<HTMLDivElement>} event - Drag over event.
   * @returns {void}
   */
  function handleDragOver(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    event.stopPropagation();
    if (files.length) {
      setDragging(false);
      return;
    }
    setDragging(true);
  }

  /**
   * @description Handles drag enter with a depth counter and ignores non-empty lists.
   * @param {React.DragEvent<HTMLDivElement>} event - Drag enter event.
   * @returns {void}
   */
  function handleDragEnter(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    event.stopPropagation();
    if (files.length) return;
    dragCounterRef.current += 1;
    setDragging(true);
  }

  /**
   * @description Handles drag leave by decrementing the depth counter and clearing at zero.
   * @param {React.DragEvent<HTMLDivElement>} event - Drag leave event.
   * @returns {void}
   */
  function handleDragLeave(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) setDragging(false);
  }

  /**
   * @description Clears files, previews and errors and writes `null` to the control.
   * @returns {void}
   */
  function handleClear(): void {
    clearErrors();
    setPreviewFile(undefined);
    setPreviewUrls([]);
    setFiles([]);
    applyValue(null);
    emitChange(null);
  }

  /**
   * @description Removes one entry, re-serializes and refreshes the preview when two or fewer remain.
   * @param {number} index - Entry index to remove.
   * @returns {Promise<void>}
   */
  async function handleRemove(index: number): Promise<void> {
    const next =
      index <= files.length
        ? files.filter((_, itemIndex) => itemIndex !== index)
        : files;
    setFiles(next);
    const serialized = next.length ? await serialize(next) : null;
    applyValue(serialized);
    if (next.length <= 2) await getPreview(next);
    emitChange(serialized);
  }

  /**
   * @description Decodes a stored base64/data-URL payload into its text content.
   * @param {string} stored - Stored data URL or base64 payload.
   * @returns {string | undefined} Decoded text, or `undefined` when undecodable.
   */
  function decodeStoredContent(stored: string): string | undefined {
    try {
      const payload = stored
        .replace(/^data:[^;]+;base64,/, "")
        .replace(/\s+/g, "");
      return atob(payload);
    } catch (error: unknown) {
      log.for(decodeStoredContent).error(
        (error as Error)?.message || String(error)
      );
      return undefined;
    }
  }

  /**
   * @description Previews a file: custom handler first, then image lightbox, then XML inline modal.
   * @param {File | string} file - File or data URL to preview.
   * @param {string} [fileExtension="image/"] - Content type driving the preview branch.
   * @returns {Promise<void>}
   */
  async function preview(
    file: File | string,
    fileExtension: string = "image/"
  ): Promise<void> {
    const handler = previewHandler;
    if (handler && typeof handler === "function") {
      await (handler as DecafFileUploadPreviewHandler)(previewApi, {
        data: file,
      });
      return;
    }
    if (isFileEntry(file)) {
      const dataUrl = await getDataURLs(file);
      if (dataUrl) file = dataUrl[0];
    }
    if (typeof file !== "string") return;
    if (fileExtension.includes("image")) {
      if (!/^(data:image\/[a-z0-9.+-]+;base64,)?[a-z0-9+/=]+$/i.test(file)) {
        return;
      }
      await presentModal({
        inlineContent: `<img src="${file}" style="max-width: 100%; height: auto;" />`,
        className: "dcf-file-preview",
        lightBox: true,
      });
      return;
    }
    if (fileExtension.includes("xml")) {
      const decoded = decodeStoredContent(file);
      if (decoded === undefined) return;
      await presentModal({
        inlineContent: `<pre>${escapeHtml(decoded)}</pre>`,
        className: "dcf-modal",
      });
    }
  }

  /**
   * @description Opens the preview for a read-mode row.
   * @param {number} index - Row index.
   * @returns {void}
   */
  function handleReadPreview(index: number): void {
    const entry = files[index];
    if (!entry) return;
    void preview(fileSource(entry), entryType(entry));
  }

  const previewApi: DecafFileUploadPreviewApi = {
    files,
    errors,
    previewFile,
    previewUrls,
    value: field.value,
    setValue: (next: unknown) => applyValue(next),
    handleClear,
    preview,
  };

  const acceptAttribute = resolveAcceptAttribute(accept);
  const acceptLabel = formatAcceptLabel(accept);
  const dropAreaClasses = [
    resolvedTheme.dropArea.base,
    `dcf-flex-${position}`,
    `dcf-text-${position}`,
    `dcf-${size}`,
    dragging
      ? resolvedTheme.dropArea.dragging
      : files.length
        ? resolvedTheme.dropArea.hasFiles
        : resolvedTheme.dropArea.empty,
    dragging ? "dcf-dragging" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const hiddenInput = (
    <input
      ref={inputRef}
      id={`${field.inputId}-file-input`}
      type="file"
      accept={acceptAttribute}
      multiple={resolvedMultiple || undefined}
      disabled={disabled || undefined}
      hidden
      {...({
        webkitdirectory: enableDirectoryMode ? "" : undefined,
      } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
      onChange={handleSelection}
    />
  );

  const renderErrorCards = (): React.ReactElement | null => {
    if (!errors.length) return null;
    return (
      <div className={resolvedTheme.errorGrid}>
        {errors.map((file, index) => (
          <div key={`error-${index}`} className={resolvedTheme.errorCard}>
            <div className={resolvedTheme.errorThumb}>
              <DecafIcon name="ti-alert-circle" size={36} />
            </div>
            <p className={resolvedTheme.fileName}>{file.name}</p>
            <p className={resolvedTheme.errorReason}>
              {translate(`${locale}.errors.${file.error}`, {
                "0":
                  file.error === "max_size"
                    ? maxMegabytes
                    : file.name?.split(".")?.pop(),
              })}
            </p>
            <p className={resolvedTheme.fileSize}>
              {formatFileSize(file.size || 0)}
            </p>
          </div>
        ))}
      </div>
    );
  };

  const renderEditBranch = (): React.ReactElement => (
    <div>
      <div
        className={dropAreaClasses}
        role="group"
        aria-label={translate(`${locale}.drop_area_label`)}
        onDrop={handleDrop}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {!files.length ? (
          <div className={resolvedTheme.emptyColumn}>
            {showIcon ? (
              <div className={resolvedTheme.iconWrap}>
                <div className={resolvedTheme.iconCircle}>
                  <DecafIcon name="ti-cloud-upload" size={29} />
                </div>
              </div>
            ) : null}
            <p className={resolvedTheme.dragDescription}>
              {label ? translate(label) : translate(`${locale}.drag_file`)}
            </p>
            <span className={resolvedTheme.dropHint}>
              {translate(`${locale}.drop_hint`, {
                "0": acceptLabel,
                "1": maxMegabytes,
              })}
            </span>
            <DecafButton
              className={resolvedTheme.selectButton}
              color="primary"
              onClick={(event) => {
                event.stopPropagation();
                handleClickToSelect();
              }}
            >
              {buttonLabel
                ? translate(buttonLabel)
                : translate(
                    `${locale}.buttons.${
                      enableDirectoryMode ? "select_directory" : "select"
                    }`
                  )}
            </DecafButton>
            <div>
              <span className={resolvedTheme.errorText} role="alert">
                {field.getErrors() || ""}
              </span>
            </div>
          </div>
        ) : (
          <div className={resolvedTheme.filesColumn}>
            <div className={resolvedTheme.headerRow}>
              <p className={resolvedTheme.headerTitle}>
                {translate(`${locale}.uploaded_files`, {
                  "0": files.length,
                })}
              </p>
              <div className={resolvedTheme.headerActions}>
                {resolvedMultiple ? (
                  <button
                    type="button"
                    className={resolvedTheme.addMoreLink}
                    onClick={handleClickToSelect}
                  >
                    <DecafIcon name="ti-plus" size={16} />
                    {translate(`${locale}.add_more`)}
                  </button>
                ) : null}
                <DecafButton
                  className={resolvedTheme.clearAllLink}
                  color="error"
                  fill="light"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleClear();
                  }}
                >
                  {translate(`${locale}.clear_all`)}
                </DecafButton>
              </div>
            </div>
            {errors.length > 0 && resolvedMultiple ? (
              <p className={resolvedTheme.selectionError}>
                {translate(`${locale}.selection_error`, {
                  "0":
                    errors.length > 10 ? errors.length : `0${errors.length}`,
                })}
              </p>
            ) : null}
            <div className={resolvedTheme.grid}>
              {files.map((file, index) => (
                <div key={`file-${index}`} className={resolvedTheme.card}>
                  <div
                    className={resolvedTheme.thumb}
                    role="button"
                    tabIndex={0}
                    aria-label={entryName(file)}
                    onClick={() =>
                      void preview(
                        previewUrls[index] || fileSource(file),
                        entryType(file)
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        void preview(
                          previewUrls[index] || fileSource(file),
                          entryType(file)
                        );
                      }
                    }}
                  >
                    {entryType(file).startsWith("image") ? (
                      <img
                        className={resolvedTheme.thumbImage}
                        src={previewUrls[index] || undefined}
                        alt={entryName(file)}
                      />
                    ) : (
                      <DecafIcon name="ti-file-text" size={40} />
                    )}
                    <button
                      type="button"
                      className={`${resolvedTheme.removeButton} dcf-touch-target-hit`}
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleRemove(index);
                      }}
                      aria-label={translate(`${locale}.buttons.clear`)}
                      title={translate(`${locale}.buttons.clear`)}
                    >
                      <DecafIcon
                        name="ti-x"
                        size={resolvedTheme.removeIconSize}
                      />
                    </button>
                  </div>
                  <p className={resolvedTheme.fileName}>{entryName(file)}</p>
                  <p className={resolvedTheme.fileSize}>
                    {formatFileSize(entrySize(file))}
                  </p>
                </div>
              ))}
              {resolvedMultiple ? (
                <button
                  type="button"
                  className={resolvedTheme.addTile}
                  onClick={handleClickToSelect}
                >
                  <span className={resolvedTheme.addTileIcon}>
                    <DecafIcon name="ti-plus" size={20} />
                  </span>
                  <span className={resolvedTheme.addTileLabel}>
                    {translate(`${locale}.add_more`)}
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        )}
        {renderErrorCards()}
      </div>
    </div>
  );

  const renderReadBranch = (): React.ReactElement => (
    <div>
      <IonLabel>{label ? translate(label) : ""}</IonLabel>
      {!files.length ? (
        <div className={resolvedTheme.emptyState}>
          {!refreshing && initialized ? (
            <span className={resolvedTheme.emptyText}>
              {translate(`${locale}.empty`)}
            </span>
          ) : (
            <DecafSkeleton lines={2} />
          )}
        </div>
      ) : (
        <div className={resolvedTheme.readList}>
          {files.map((file, index) => (
            <div
              key={`read-${index}`}
              className={resolvedTheme.readRow}
              role="button"
              tabIndex={0}
              onClick={() => handleReadPreview(index)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleReadPreview(index);
                }
              }}
            >
              {isPreviewableImage(file) && previewUrls[index] ? (
                <img
                  className={resolvedTheme.readThumbImage}
                  src={previewUrls[index]}
                  alt={entryName(file)}
                />
              ) : (
                <div className={resolvedTheme.readThumb}>
                  <DecafIcon
                    name={
                      isPreviewableImage(file) ? "ti-photo" : "ti-file-text"
                    }
                    size={28}
                  />
                </div>
              )}
              <div className={resolvedTheme.readName}>
                {files.length > 1 ? entryName(file) : name || entryName(file)}
              </div>
              <div className={resolvedTheme.readEnd}>
                <DecafIcon name="eye" size={22} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="decaf-file-component" ref={rootRef}>
      {hiddenInput}
      <DecafCard className={className}>
        {isEdit ? renderEditBranch() : renderReadBranch()}
      </DecafCard>
    </div>
  );
}
