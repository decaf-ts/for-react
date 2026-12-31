/**
 * @module lib/components/form-elements/folder-input
 * @description Standalone folder path form element component.
 * @summary Exposes {@link DecafFolderInput}, a folder path field bound to the R03 field hook:
 * a text input with, inside its border, an optional folder chooser icon button and an optional
 * folder tree toggle, and the folder tree panel rendered in the flow of the page under the
 * field. It knows nothing of any server: the folder tree comes from the `listFolders` handler,
 * folder creation from `createFolder`, and the folder chooser from `pickFolder` (or the browser
 * folder chooser when no handler answers it).
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useRgxField } from "../../../hooks/useRgxField.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { resolveHandler } from "../../../engine/callback-registry.js";
import type { HandlerLike } from "../../../engine/types.js";
import type { IRgxNode } from "../../../engine/interfaces.js";
import { DecafButton } from "../../button/DecafButton.js";
import { DecafSkeleton } from "../../skeleton/DecafSkeleton.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import { DecafInputField } from "../input-field/DecafInputField.js";
import { DecafLabel } from "../label/DecafLabel.js";
import {
  effectiveError,
  type IFormFieldBaseProps,
} from "../form-field-props.js";
import {
  childFolder,
  folderName,
  folderRoot,
  folderSeparator,
  folderSteps,
  isInsideFolder,
  normalizeFolderPath,
  parentFolder,
} from "./paths.js";
import type { FolderStep } from "./paths.js";
import { FOLDER_INPUT_ICON_SIZE, folderInputTheme } from "./theme.js";
import type { IFolderInputTheme } from "./theme.js";

/**
 * @description Handler registry key of the folder listing callback
 * @summary Put a {@link FolderInputListFoldersHandler} under this key in the component `handlers`
 * registry (the `handlers` prop or the node handler registry) to enable the folder tree.
 * No handler means no chevron button.
 * @const FOLDER_INPUT_LIST_FOLDERS_HANDLER
 * @type {string}
 * @memberOf module:for-react
 */
export const FOLDER_INPUT_LIST_FOLDERS_HANDLER = "listFolders";

/**
 * @description Handler registry key of the folder creation callback
 * @summary Put a {@link FolderInputCreateFolderHandler} under this key to enable the inline
 * "New folder" row at the bottom of the folder tree. No handler means no "New folder".
 * @const FOLDER_INPUT_CREATE_FOLDER_HANDLER
 * @type {string}
 * @memberOf module:for-react
 */
export const FOLDER_INPUT_CREATE_FOLDER_HANDLER = "createFolder";

/**
 * @description Handler registry key of the folder chooser callback
 * @summary Put a {@link FolderInputPickFolderHandler} under this key to replace the default
 * browser folder chooser ({@link pickFolderFromBrowser}). Without a handler and without a browser
 * chooser the open-folder button is not drawn.
 * @const FOLDER_INPUT_PICK_FOLDER_HANDLER
 * @type {string}
 * @memberOf module:for-react
 */
export const FOLDER_INPUT_PICK_FOLDER_HANDLER = "pickFolder";

/**
 * @description One folder row of a folder tree listing
 * @property {string} name - Folder name shown in the row.
 * @property {string} path - Path of the folder; choosing the row writes it into the field.
 * @property {string} [badge] - Optional short label shown beside the name.
 * @property {string} [icon] - Optional Tabler icon name shown before the name (default `folder`).
 * @interface IFolderInputEntry
 * @memberOf module:for-react
 */
export interface IFolderInputEntry {
  /** Folder name shown in the row. */
  readonly name: string;
  /** Path of the folder; choosing the row writes it into the field. */
  readonly path: string;
  /** Optional short label shown beside the name. */
  readonly badge?: string;
  /** Optional Tabler icon name shown before the name (default `folder`). */
  readonly icon?: string;
}

/**
 * @description Answer of the `listFolders` handler
 * @property {string} path - Path of the listed folder.
 * @property {readonly IFolderInputEntry[]} folders - Child folders of the listed folder.
 * @property {string | null} [parent] - Parent path; `null` disables the up row, absent derives it from `path`.
 * @property {boolean} [truncated] - `true` when the server capped the folder list.
 * @interface IFolderInputListing
 * @memberOf module:for-react
 */
export interface IFolderInputListing {
  /** Path of the listed folder. */
  readonly path: string;
  /** Child folders of the listed folder. */
  readonly folders: readonly IFolderInputEntry[];
  /** Parent path; `null` disables the up row, absent derives it from `path`. */
  readonly parent?: string | null;
  /** `true` when the server capped the folder list. */
  readonly truncated?: boolean;
}

/**
 * @description A chosen folder: name, optional path and optional directory handle
 * @property {string} name - Folder name; the field value when the folder has no path.
 * @property {string} [path] - Full path of the folder, when the chooser knows it.
 * @property {FileSystemDirectoryHandle} [handle] - Directory handle, when the chooser returns one.
 * @interface IFolderInputFolder
 * @memberOf module:for-react
 */
export interface IFolderInputFolder {
  /** Folder name; the field value when the folder has no path. */
  readonly name: string;
  /** Full path of the folder, when the chooser knows it. */
  readonly path?: string;
  /** Directory handle, when the chooser returns one. */
  readonly handle?: FileSystemDirectoryHandle;
}

/**
 * @description Answer of the `pickFolder` handler
 * @summary A path string, a folder object, or `null`/`undefined` when the user cancelled.
 * @typedef {string | IFolderInputFolder | null | undefined} FolderInputPickAnswer
 * @memberOf module:for-react
 */
export type FolderInputPickAnswer =
  | string
  | IFolderInputFolder
  | null
  | undefined;

/**
 * @description Folder listing callback accepted through the `handlers` registry
 * @summary Called with the folder to list, or with no argument when the tree opens without a
 * start path and without a typed value. It may be async; a rejection shows its message under
 * the field.
 * @typedef {(path?: string) => IFolderInputListing | Promise<IFolderInputListing>} FolderInputListFoldersHandler
 * @memberOf module:for-react
 */
export type FolderInputListFoldersHandler = (
  path?: string
) => IFolderInputListing | Promise<IFolderInputListing>;

/**
 * @description Folder creation callback accepted through the `handlers` registry
 * @summary Called with the listed folder and the trimmed new folder name; answers the created folder.
 * @typedef {(parent: string, name: string) => IFolderInputEntry | Promise<IFolderInputEntry>} FolderInputCreateFolderHandler
 * @memberOf module:for-react
 */
export type FolderInputCreateFolderHandler = (
  parent: string,
  name: string
) => IFolderInputEntry | Promise<IFolderInputEntry>;

/**
 * @description Folder chooser callback accepted through the `handlers` registry
 * @summary Called with the present value of the field; answers a path, a folder or `null` when
 * cancelled. Throwing an `AbortError` counts as cancel.
 * @typedef {(value: string) => FolderInputPickAnswer | Promise<FolderInputPickAnswer>} FolderInputPickFolderHandler
 * @memberOf module:for-react
 */
export type FolderInputPickFolderHandler = (
  value: string
) => FolderInputPickAnswer | Promise<FolderInputPickAnswer>;

/**
 * @description Public props accepted by {@link DecafFolderInput}.
 * @summary Mirrors the for-angular folder-input inputs and defaults: every base field prop plus
 * the browse affordances, the start and root paths, the new-folder toggle, the handlers registry,
 * the folder-chosen callback and the theme override.
 * @interface DecafFolderInputProps
 * @memberOf module:for-react
 */
export interface DecafFolderInputProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link folderInputTheme}. */
  theme?: ThemeOverride<IFolderInputTheme>;
  /** @description Offers the chooser strip and tree chevron; `false` leaves a plain typed field; default `true`. */
  browse?: boolean;
  /** @description Folder the folder tree opens at; without it the typed value, then what the handler decides. */
  startPath?: string;
  /** @description Screen bound of the tree; not a protection — the server enforces access. */
  rootPath?: string;
  /** @description Offers the inline "New folder" row when a `createFolder` handler exists; default `true`. */
  newFolder?: boolean;
  /** @description Handlers registry (`listFolders`, `createFolder`, `pickFolder`): handler functions or handler classes. */
  handlers?: Record<string, unknown>;
  /** @description Emits the chosen folder (`{ name, path?, handle? }`). */
  onFolderChosen?: (folder: IFolderInputFolder) => void;
}

/** A window that may expose the File System Access folder chooser. */
interface IFolderPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    mode?: "read" | "readwrite";
  }) => Promise<FileSystemDirectoryHandle>;
}

/**
 * @description Browser folder chooser exposed by this window, when it has one.
 * @param {Window | undefined} [scope=window] - The window inspected; guarded for server render.
 * @return {IFolderPickerWindow["showDirectoryPicker"] | undefined} The chooser function or `undefined`.
 * @memberOf module:for-react
 */
function browserFolderChooser(): IFolderPickerWindow["showDirectoryPicker"] | undefined {
  if (typeof window === "undefined") return undefined;
  const picker = (window as IFolderPickerWindow).showDirectoryPicker;
  return typeof picker === "function" ? picker : undefined;
}

/**
 * @description Whether an error is the user cancelling a native chooser.
 * @param {unknown} error - The thrown value.
 * @return {boolean} `true` when its name is `AbortError`.
 * @memberOf module:for-react
 */
function isAbortError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

/**
 * @description Whether two paths point at the same folder.
 * @param {string} a - First path.
 * @param {string} b - Second path.
 * @return {boolean} `true` when both paths resolve to the same folder.
 * @memberOf module:for-react
 */
function sameFolder(a: string, b: string): boolean {
  return isInsideFolder(a, b) && isInsideFolder(b, a);
}

/**
 * @description Default `pickFolder` handler: the folder chooser of the browser
 * @summary Calls `window.showDirectoryPicker()` and answers the folder name with its directory
 * handle — a page never receives the full path. A cancelled chooser answers `null`; a browser
 * without the chooser answers `null`. Register a `pickFolder` handler to replace it.
 * @param {string} [_value=''] - Present value of the field; the browser chooser ignores it.
 * @return {Promise<IFolderInputFolder | null>} The chosen folder, or `null` when cancelled or unavailable.
 * @function pickFolderFromBrowser
 * @memberOf module:for-react
 */
export async function pickFolderFromBrowser(
  _value = ""
): Promise<IFolderInputFolder | null> {
  void _value;
  const picker = browserFolderChooser();
  if (!picker) return null;
  try {
    const handle = await picker.call(window, { mode: "read" });
    return { name: handle.name, handle };
  } catch (error: unknown) {
    if (isAbortError(error)) return null;
    throw error;
  }
}

/**
 * @description Resolves one handler from the `handlers` prop with a node registry fallback.
 * @summary Resolves the prop declaration through {@link resolveHandler}; when the prop lacks
 * the key (or resolves to no function) it falls back to `node.handlers.get(key)`.
 * @param {string} key - Handler registry key.
 * @param {Record<string, unknown> | undefined} handlers - Caller handler declarations.
 * @param {IRgxNode} [node] - Engine node carrying the handler registry.
 * @return {T | undefined} The resolved handler, or `undefined` when neither source declares it.
 * @memberOf module:for-react
 */
function resolveFolderHandler<T>(
  key: string,
  handlers: Record<string, unknown> | undefined,
  node?: IRgxNode
): T | undefined {
  const candidate = handlers?.[key];
  if (candidate !== undefined) {
    const resolved = resolveHandler(key, candidate as HandlerLike);
    if (typeof resolved === "function") return resolved as unknown as T;
  }
  const fallback = node?.handlers?.get(key);
  return typeof fallback === "function" ? (fallback as unknown as T) : undefined;
}

/**
 * @description Standalone folder path form element component.
 * @summary Renders the read-only branch for READ/DELETE operations or `readonly`, otherwise the
 * label (or translated sr-only label), the composed `DecafInputField` with the optional folder
 * chooser strip and tree chevron, the handler error alert, the translated hint, the polite live
 * region and the folder tree panel driven by the `listFolders`/`createFolder` handlers. Choosing
 * a folder writes the path to value/onValueChange and the bound control, marks it dirty, emits
 * `onChange`/`onFolderChosen` and announces the choice. Every output is forwarded through
 * `onListenEvent`.
 * @param {DecafFolderInputProps} props - Field binding, browse options, handlers and event props.
 * @returns {React.ReactElement} The rendered folder input.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFolderInput name="folder" label="Workspace folder" handlers={handlers} />
 * ```
 */
export function DecafFolderInput(
  props: DecafFolderInputProps
): React.ReactElement {
  const {
    theme,
    browse = true,
    startPath,
    rootPath,
    newFolder = true,
    handlers,
    onFolderChosen,
    className = "",
    label,
    placeholder = "",
    required = false,
    disabled = false,
    readonly = false,
    operation = "create",
    name,
    path,
    autocomplete = "off",
    spellcheck = false,
    inputmode = "text",
    hint,
    helperText,
    error,
    success,
    value,
    formControl,
    formGroup,
    activeFormGroupIndex,
    uid,
    ariaDescribedBy,
    onValueChange,
    onListenEvent,
    node,
  } = props;
  const field = useRgxField(props);
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IFolderInputTheme>(folderInputTheme, theme);
  const isError = effectiveError(error, field.error);
  const isDisabled = disabled || Boolean(field.control?.disabled);
  const isReadonlyBranch =
    operation === OperationKeys.READ ||
    operation === OperationKeys.DELETE ||
    readonly;

  const externalValue = field.control
    ? field.control.value
    : value !== undefined
      ? value
      : field.value;
  const [current, setCurrent] = useState<unknown>(externalValue);
  const previousExternal = useRef<unknown>(externalValue);
  useEffect(() => {
    if (previousExternal.current !== externalValue) {
      previousExternal.current = externalValue;
      setCurrent(externalValue);
    }
  }, [externalValue]);
  const text =
    current === null || current === undefined ? "" : String(current);

  const [isOpen, setOpenState] = useState(false);
  const [loading, setLoading] = useState(false);
  const [folders, setFolders] = useState<readonly IFolderInputEntry[]>([]);
  const [listedPath, setListedPath] = useState("");
  const [truncated, setTruncated] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [handlerError, setHandlerError] = useState<string | null>(null);
  const [listFailed, setListFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [picking, setPicking] = useState(false);
  const [parentPath, setParentPath] = useState<string | null | undefined>(
    undefined
  );

  const mountedRef = useRef(true);
  const isOpenRef = useRef(false);
  const listRequestRef = useRef(0);
  const createRequestRef = useRef(0);
  const pickRequestRef = useRef(0);
  const requestedPathRef = useRef<string | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pendingFocusRef = useRef<
    (() => HTMLElement | null | undefined) | null
  >(null);
  const [, setFocusTick] = useState(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      listRequestRef.current += 1;
      createRequestRef.current += 1;
      pickRequestRef.current += 1;
    };
  }, []);

  const setOpen = (next: boolean): void => {
    isOpenRef.current = next;
    setOpenState(next);
  };

  const listHandler = resolveFolderHandler<FolderInputListFoldersHandler>(
    FOLDER_INPUT_LIST_FOLDERS_HANDLER,
    handlers,
    node
  );
  const createHandler = resolveFolderHandler<FolderInputCreateFolderHandler>(
    FOLDER_INPUT_CREATE_FOLDER_HANDLER,
    handlers,
    node
  );
  const configuredPickHandler =
    resolveFolderHandler<FolderInputPickFolderHandler>(
      FOLDER_INPUT_PICK_FOLDER_HANDLER,
      handlers,
      node
    );
  const pickHandler =
    configuredPickHandler ??
    (browserFolderChooser() ? pickFolderFromBrowser : undefined);

  const showTree = browse && !!listHandler;
  const showPick = browse && !!pickHandler;
  const showNewFolder =
    newFolder && !!createHandler && !!listedPath;
  const reactUid = useId();
  const resolvedUid = uid ?? reactUid.replace(/[^a-zA-Z0-9_-]/g, "");
  const panelId = `${resolvedUid}-folder-panel`;
  const newFolderInputId = `${resolvedUid}-new-folder`;
  const handlerErrorDomId = `${field.fieldDomId}-folder-error`;
  const iconSize = FOLDER_INPUT_ICON_SIZE;
  const skeletonRows = [0, 1, 2];

  const crumbs: FolderStep[] = (() => {
    if (!listedPath) return [];
    const steps = folderSteps(listedPath);
    const root = rootPath?.trim();
    if (!root) return steps;
    const normalizedRoot = normalizeFolderPath(root);
    if (!isInsideFolder(listedPath, normalizedRoot)) return steps;
    const index = steps.findIndex((step) =>
      sameFolder(step.path, normalizedRoot)
    );
    return index > 0 ? steps.slice(index) : steps;
  })();
  const pathSeparator = folderSeparator(listedPath);

  const upTarget: string | null = (() => {
    if (loading) return null;
    if (!listedPath) return null;
    const candidate =
      parentPath !== undefined ? parentPath : parentFolder(listedPath);
    if (!candidate) return null;
    const root = rootPath?.trim();
    if (!root) return candidate;
    const normalizedRoot = normalizeFolderPath(root);
    if (
      !isInsideFolder(listedPath, normalizedRoot) ||
      sameFolder(listedPath, normalizedRoot)
    )
      return null;
    return isInsideFolder(candidate, normalizedRoot)
      ? candidate
      : normalizedRoot;
  })();

  const canUse = !!listedPath && !loading && !listFailed;

  const showSeparator = (index: number): boolean => {
    if (index <= 0) return false;
    const previous = crumbs[index - 1];
    if (!previous) return false;
    const root = folderRoot(previous.path);
    return !(root && normalizeFolderPath(previous.path) === root);
  };

  const enterLabel = (folder: IFolderInputEntry): string =>
    translate("component.folder_input.enter", { name: folder.name });

  const controlClasses = [
    showPick ? resolvedTheme.controlPick : "",
    showTree ? resolvedTheme.controlOneAction : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const describedCallerIds = [
    ariaDescribedBy,
    isError && (field.inCrudField || Boolean(formControl))
      ? field.errorDomId
      : "",
    handlerError ? handlerErrorDomId : "",
  ]
    .filter(Boolean)
    .join(" ");

  const emitListen = (
    eventName: string,
    detail: Record<string, unknown> = {}
  ): void => {
    onListenEvent?.({
      name: eventName,
      component: "DecafFolderInput",
      ...detail,
    });
  };

  const announce = (
    key: string,
    params: Record<string, string | number>
  ): void => {
    setAnnouncement(translate(key, params));
  };

  const focusAfterRender = (
    target: () => HTMLElement | null | undefined
  ): void => {
    pendingFocusRef.current = target;
    setFocusTick((tick) => tick + 1);
  };

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;
    if (!mountedRef.current) return;
    target()?.focus();
  });

  const buttonFor = (marker: string): HTMLElement | null =>
    rootRef.current?.querySelector<HTMLElement>(`[${marker}] button`) ?? null;
  const textInput = (): HTMLElement | null =>
    rootRef.current?.querySelector<HTMLElement>("[data-folder-text] input") ??
    null;
  const toggleButton = (): HTMLElement | null => buttonFor("data-folder-toggle");
  const useButton = (): HTMLElement | null => buttonFor("data-folder-use");
  const retryButton = (): HTMLElement | null => buttonFor("data-folder-retry");
  const newFolderButton = (): HTMLElement | null =>
    buttonFor("data-folder-new");
  const newFolderInput = (): HTMLElement | null =>
    rootRef.current?.querySelector<HTMLElement>(
      "[data-folder-new-name] input"
    ) ?? null;
  const rowButtons = (): HTMLElement[] =>
    Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>(
        "[data-folder-row] [data-folder-choose] button"
      ) ?? []
    );
  const rowButtonFor = (targetPath?: string): HTMLElement | null => {
    if (targetPath) {
      const rows = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>("[data-folder-row]") ?? []
      );
      const row = rows.find((candidate) =>
        sameFolder(candidate.dataset["folderRow"] ?? "", targetPath)
      );
      const button = row?.querySelector<HTMLElement>(
        "[data-folder-choose] button"
      );
      if (button) return button;
    }
    return rowButtons()[0] ?? null;
  };

  const handlerMessage = (failure: unknown): string => {
    if (typeof failure === "string" && failure.trim()) return failure.trim();
    if (failure instanceof Error && failure.message.trim())
      return failure.message.trim();
    const message = (failure as { message?: unknown } | null)?.message;
    if (typeof message === "string" && message.trim()) return message.trim();
    return translate("component.folder_input.failed");
  };

  const writeValue = (nextPath: string): void => {
    setCurrent(nextPath);
    field.setValue(nextPath);
    onValueChange?.(nextPath);
    const control = field.control;
    if (control) {
      control.setValue(nextPath);
      control.markAsDirty();
    }
  };

  const applyFolder = (folder: IFolderInputFolder): void => {
    const nextPath = folder.path ?? folder.name;
    writeValue(nextPath);
    const detail = { value: nextPath };
    field.emitChange(detail);
    emitListen("changeEvent", detail);
    onFolderChosen?.(folder);
    emitListen("folderChosenEvent", { folder });
    announce("component.folder_input.chosen", { name: folder.name });
  };

  const closeTree = (restoreFocus: boolean): void => {
    listRequestRef.current += 1;
    createRequestRef.current += 1;
    setOpen(false);
    setLoading(false);
    setListFailed(false);
    setCreating(false);
    setCreatingBusy(false);
    setNewFolderName("");
    setFolders([]);
    setListedPath("");
    setParentPath(undefined);
    setTruncated(false);
    if (restoreFocus) {
      focusAfterRender(() => toggleButton() ?? textInput());
    }
  };

  const normalizeEntry = (
    entry: IFolderInputEntry,
    parent: string,
    fallbackName?: string
  ): IFolderInputEntry => {
    const entryName = entry?.name || fallbackName || "";
    const entryPath = entry?.path
      ? normalizeFolderPath(entry.path)
      : childFolder(parent, entryName);
    return { ...entry, name: entryName, path: entryPath };
  };

  const listFolder = async (
    requested?: string,
    focusPath?: string
  ): Promise<void> => {
    const handler = listHandler;
    if (!handler) return;
    const request = ++listRequestRef.current;
    requestedPathRef.current = requested;
    setLoading(true);
    setListFailed(false);
    setHandlerError(null);
    setFolders([]);
    setTruncated(false);
    let answer: IFolderInputListing;
    try {
      answer = await (requested ? handler(requested) : handler());
    } catch (failure: unknown) {
      if (request !== listRequestRef.current || !mountedRef.current) return;
      setLoading(false);
      setListFailed(true);
      setHandlerError(handlerMessage(failure));
      focusAfterRender(() => retryButton());
      return;
    }
    if (
      request !== listRequestRef.current ||
      !mountedRef.current ||
      !isOpenRef.current
    )
      return;
    const raw = answer?.path || requested || "";
    const listed = normalizeFolderPath(raw);
    const parent = answer?.parent;
    setListedPath(listed);
    setParentPath(
      parent === undefined
        ? undefined
        : parent === null
          ? null
          : normalizeFolderPath(parent)
    );
    setFolders(
      (Array.isArray(answer?.folders) ? answer.folders : []).map((entry) =>
        normalizeEntry(entry, listed)
      )
    );
    setTruncated(!!answer?.truncated);
    setLoading(false);
    focusAfterRender(
      () =>
        rowButtonFor(focusPath) ??
        useButton() ??
        toggleButton() ??
        textInput()
    );
  };

  const handleToggleTree = (): void => {
    if (!showTree || isDisabled || readonly) return;
    if (isOpenRef.current) {
      closeTree(false);
      return;
    }
    setOpen(true);
    setCreating(false);
    setNewFolderName("");
    setHandlerError(null);
    const start = startPath?.trim() || text.trim() || undefined;
    void listFolder(start);
  };

  const handleChoose = (folder: IFolderInputEntry): void => {
    if (isDisabled || readonly) return;
    applyFolder({ name: folder.name, path: folder.path });
    closeTree(false);
    focusAfterRender(() => textInput());
  };

  const handleEnter = (folder: IFolderInputEntry): void => {
    if (isDisabled || readonly || loading || !folder.path) return;
    void listFolder(folder.path);
  };

  const handleCrumb = (crumbPath: string): void => {
    if (isDisabled || readonly || loading || !crumbPath) return;
    if (sameFolder(crumbPath, listedPath)) return;
    void listFolder(crumbPath);
  };

  const handleUp = (): void => {
    if (isDisabled || readonly) return;
    const target = upTarget;
    if (!target) return;
    void listFolder(target);
  };

  const handleUseListed = (): void => {
    if (isDisabled || readonly || !canUse) return;
    const listed = listedPath;
    applyFolder({ name: folderName(listed), path: listed });
    closeTree(false);
    focusAfterRender(() => textInput());
  };

  const handleRetry = (): void => {
    if (loading) return;
    void listFolder(
      requestedPathRef.current || listedPath || undefined
    );
  };

  const handleStartCreate = (): void => {
    if (isDisabled || readonly || !showNewFolder || creatingBusy) return;
    setCreating(true);
    setNewFolderName("");
    setHandlerError(null);
    focusAfterRender(() => newFolderInput());
  };

  const handleCreateFolder = async (): Promise<void> => {
    const handler = createHandler;
    const parent = listedPath;
    const folderNameToCreate = newFolderName.trim();
    if (
      !handler ||
      !parent ||
      !folderNameToCreate ||
      creatingBusy ||
      isDisabled ||
      readonly
    )
      return;
    const request = ++createRequestRef.current;
    const listing = listRequestRef.current;
    setCreatingBusy(true);
    setHandlerError(null);
    let created: IFolderInputEntry;
    try {
      created = await handler(parent, folderNameToCreate);
    } catch (failure: unknown) {
      if (request !== createRequestRef.current || !mountedRef.current) return;
      setCreatingBusy(false);
      setHandlerError(handlerMessage(failure));
      return;
    }
    if (
      request !== createRequestRef.current ||
      !mountedRef.current ||
      !isOpenRef.current ||
      listing !== listRequestRef.current
    )
      return;
    setCreatingBusy(false);
    setCreating(false);
    setNewFolderName("");
    const folder = normalizeEntry(created, parent, folderNameToCreate);
    announce("component.folder_input.created", { name: folder.name });
    await listFolder(parent, folder.path);
  };

  const handleCancelCreate = (): void => {
    if (creatingBusy) return;
    setCreating(false);
    setNewFolderName("");
    focusAfterRender(() => newFolderButton() ?? textInput());
  };

  const handlePick = async (): Promise<void> => {
    if (isDisabled || readonly || picking) return;
    const handler = pickHandler;
    if (!handler) return;
    const request = ++pickRequestRef.current;
    setPicking(true);
    setHandlerError(null);
    let answer: FolderInputPickAnswer;
    try {
      answer = await handler(text);
    } catch (failure: unknown) {
      if (request !== pickRequestRef.current || !mountedRef.current) return;
      setPicking(false);
      if (isAbortError(failure)) return;
      setHandlerError(handlerMessage(failure));
      return;
    }
    if (request !== pickRequestRef.current || !mountedRef.current) return;
    setPicking(false);
    if (answer === null || answer === undefined || answer === "") return;
    const folder: IFolderInputFolder =
      typeof answer === "string"
        ? { name: folderName(answer) || answer, path: answer }
        : {
            name: answer.name,
            path: answer.path,
            handle: answer.handle,
          };
    if (isOpenRef.current) closeTree(false);
    applyFolder(folder);
    focusAfterRender(() => textInput());
  };

  const handleInput = (detail: {
    value: unknown;
    event?: Event;
  }): void => {
    if (isDisabled) return;
    const nextPath = detail?.value == null ? "" : String(detail.value);
    writeValue(nextPath);
    const payload = { value: nextPath, event: detail?.event };
    field.emitInput(payload);
    emitListen("inputEvent", payload);
  };

  const handleChange = (detail: {
    value: unknown;
    event?: Event;
  }): void => {
    if (isDisabled) return;
    const nextPath = detail?.value == null ? "" : String(detail.value);
    writeValue(nextPath);
    const payload = { value: nextPath, event: detail?.event };
    field.emitChange(payload);
    emitListen("changeEvent", payload);
  };

  const handleBlur = (event: Event): void => {
    field.control?.markAsTouched();
    field.emitBlur(event);
    emitListen("blurEvent", { event });
  };

  const handleFocus = (event: Event): void => {
    field.emitFocus(event);
    emitListen("focusEvent", { event });
  };

  const handleKeydown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      if (!isOpenRef.current) return;
      event.preventDefault();
      closeTree(true);
      return;
    }
    if (!isOpenRef.current) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable)
      return;
    const rows = rowButtons();
    const row = target?.closest<HTMLElement>("[data-folder-row]") ?? null;
    const index = row ? Number(row.dataset["folderIndex"]) : -1;
    const folder = index >= 0 ? folders[index] : undefined;
    switch (event.key) {
      case "ArrowDown": {
        if (!rows.length) return;
        event.preventDefault();
        rows[index < 0 ? 0 : (index + 1) % rows.length]?.focus();
        return;
      }
      case "ArrowUp": {
        if (!rows.length) return;
        event.preventDefault();
        rows[
          index < 0 ? rows.length - 1 : (index - 1 + rows.length) % rows.length
        ]?.focus();
        return;
      }
      case "Home": {
        if (!rows.length) return;
        event.preventDefault();
        rows[0]?.focus();
        return;
      }
      case "End": {
        if (!rows.length) return;
        event.preventDefault();
        rows[rows.length - 1]?.focus();
        return;
      }
      case "Enter": {
        if (!folder) return;
        event.preventDefault();
        if (target?.closest("[data-folder-enter]")) handleEnter(folder);
        else if (target?.closest("[data-folder-choose]")) handleChoose(folder);
        return;
      }
      case "ArrowRight": {
        if (!folder) return;
        event.preventDefault();
        handleEnter(folder);
        return;
      }
      case "ArrowLeft": {
        if (!upTarget) return;
        event.preventDefault();
        handleUp();
        return;
      }
      default:
        return;
    }
  };

  if (isReadonlyBranch) {
    return (
      <div className={`${resolvedTheme.root} dcf-folder-input-component`.trim()} ref={rootRef}>
        <div className={resolvedTheme.readonlyGroup}>
          {label ? (
            <DecafLabel label={label} className={className} />
          ) : null}
          <div className={resolvedTheme.readonlyText}>
            <span>{text || "-"}</span>
          </div>
        </div>
      </div>
    );
  }

  const innerFieldProps = {
    for: field.inputId,
    name,
    path,
    type: "text",
    value: text,
    placeholder,
    required,
    disabled,
    error,
    success,
    autocomplete,
    spellcheck,
    inputmode,
    formControl,
    formGroup,
    activeFormGroupIndex,
    ariaDescribedBy: describedCallerIds || undefined,
    className: controlClasses,
    hint,
    helperText,
    onInput: handleInput,
    onChange: handleChange,
    onBlur: handleBlur,
    onFocus: handleFocus,
  };

  return (
    <div
      className={`${resolvedTheme.root} dcf-folder-input-component`.trim()}
      ref={rootRef}
      onKeyDown={handleKeydown}
    >
      {label ? (
        <DecafLabel
          for={field.inputId}
          label={label}
          required={required}
          className={className}
        />
      ) : (
        <DecafLabel
          for={field.inputId}
          label="component.folder_input.field"
          className="sr-only"
        />
      )}

      <div className={resolvedTheme.inputWrap}>
        {showPick ? (
          <span data-folder-pick="true" className={resolvedTheme.pickHost}>
            <DecafButton
              unstyled
              type="button"
              className={resolvedTheme.pickButton}
              ariaLabel={translate("component.folder_input.pick")}
              disabled={isDisabled || readonly || picking}
              onClick={() => void handlePick()}
            >
              <DecafIcon name="folder-open" size={iconSize} />
            </DecafButton>
          </span>
        ) : null}
        <div data-folder-text="true" className="min-w-0 flex-1">
          <DecafInputField {...innerFieldProps} />
        </div>
        {showTree ? (
          <div className={resolvedTheme.actions} data-folder-actions="true">
            <span
              data-folder-toggle="true"
              className={resolvedTheme.actionHost}
            >
              <DecafButton
                unstyled
                type="button"
                className={resolvedTheme.actionButton}
                ariaLabel={translate("component.folder_input.browse")}
                disabled={isDisabled || readonly}
                ariaExpanded={isOpen}
                ariaControls={isOpen ? panelId : undefined}
                onClick={handleToggleTree}
              >
                <DecafIcon
                  name="chevron-down"
                  size={iconSize}
                  className={
                    isOpen
                      ? `${resolvedTheme.chevron} ${resolvedTheme.chevronOpen}`
                      : resolvedTheme.chevron
                  }
                />
              </DecafButton>
            </span>
          </div>
        ) : null}
      </div>

      <span
        className="sr-only"
        role="status"
        aria-live="polite"
        data-folder-live="true"
      >
        {announcement}
      </span>

      {handlerError ? (
        <p
          className={resolvedTheme.error}
          id={handlerErrorDomId}
          role="alert"
        >
          {handlerError}
        </p>
      ) : null}

      {isOpen && showTree ? (
        <div
          id={panelId}
          className={resolvedTheme.panel}
          role="region"
          data-folder-panel="true"
          aria-label={translate("component.folder_input.panel")}
        >
          {crumbs.length ? (
            <nav
              className={resolvedTheme.path}
              aria-label={translate("component.folder_input.path")}
            >
              {crumbs.map((crumb, index) => {
                const last = index === crumbs.length - 1;
                return (
                  <React.Fragment key={crumb.path}>
                    {showSeparator(index) ? (
                      <span
                        className={resolvedTheme.crumbSeparator}
                        aria-hidden="true"
                      >
                        {pathSeparator}
                      </span>
                    ) : null}
                    {last ? (
                      <span
                        className={resolvedTheme.crumbLast}
                        aria-current="location"
                      >
                        {crumb.label}
                      </span>
                    ) : (
                      <span data-folder-crumb="true">
                        <DecafButton
                          unstyled
                          type="button"
                          className={resolvedTheme.crumb}
                          onClick={() => handleCrumb(crumb.path)}
                        >
                          {crumb.label}
                        </DecafButton>
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          ) : null}

          <div
            className={resolvedTheme.listWrap}
            aria-busy={loading ? "true" : undefined}
          >
            <span data-folder-up="true" className={resolvedTheme.upHost}>
              <DecafButton
                unstyled
                type="button"
                className={resolvedTheme.upRow}
                disabled={!upTarget}
                onClick={handleUp}
              >
                <DecafIcon name="arrow-up" size={iconSize} />
                <span>{translate("component.folder_input.up")}</span>
              </DecafButton>
            </span>

            {loading ? (
              <div
                className={resolvedTheme.state}
                role="status"
                aria-live="polite"
              >
                <span className="sr-only">
                  {translate("component.folder_input.loading")}
                </span>
                {skeletonRows.map((row) => (
                  <div
                    key={row}
                    className={resolvedTheme.skeletonRow}
                    aria-hidden="true"
                  >
                    <DecafSkeleton
                      shape="circle"
                      width="calc(var(--dcf-control-height)*4/9)"
                      height="calc(var(--dcf-control-height)*4/9)"
                      className={resolvedTheme.skeletonIcon ?? ""}
                    />
                    <DecafSkeleton
                      width="calc(var(--dcf-control-height)*4)"
                      height="calc(var(--dcf-control-height)*1/3)"
                      className={resolvedTheme.skeletonBar ?? ""}
                    />
                  </div>
                ))}
              </div>
            ) : listFailed ? (
              <div
                className={resolvedTheme.state}
                role="status"
                aria-live="polite"
              >
                <span>
                  {handlerError ||
                    translate("component.folder_input.failed")}
                </span>
                <span data-folder-retry="true">
                  <DecafButton
                    color="default"
                    fill="clear"
                    size="small"
                    type="button"
                    className={resolvedTheme.button}
                    onClick={handleRetry}
                  >
                    {translate("component.folder_input.retry")}
                  </DecafButton>
                </span>
              </div>
            ) : !folders.length ? (
              <p
                className={resolvedTheme.state}
                role="status"
                aria-live="polite"
              >
                {translate("component.folder_input.empty")}
              </p>
            ) : (
              <>
                <ul className={resolvedTheme.list} role="list">
                  {folders.map((folder, index) => (
                    <li
                      key={folder.path}
                      className={resolvedTheme.folderRow}
                      role="listitem"
                      data-folder-row={folder.path}
                      data-folder-index={index}
                    >
                      <span
                        data-folder-choose="true"
                        className={resolvedTheme.folderHost}
                      >
                        <DecafButton
                          unstyled
                          type="button"
                          className={resolvedTheme.folderName}
                          onClick={() => handleChoose(folder)}
                        >
                          <span
                            className={resolvedTheme.folderIcon}
                            aria-hidden="true"
                          >
                            <DecafIcon
                              name={folder.icon || "folder"}
                              size={iconSize}
                            />
                          </span>
                          <span className={resolvedTheme.folderNameText}>
                            {folder.name}
                          </span>
                          {folder.badge ? (
                            <span className={resolvedTheme.folderBadge}>
                              {folder.badge}
                            </span>
                          ) : null}
                        </DecafButton>
                      </span>
                      <span data-folder-enter="true">
                        <DecafButton
                          unstyled
                          type="button"
                          className={resolvedTheme.enterButton}
                          ariaLabel={enterLabel(folder)}
                          onClick={() => handleEnter(folder)}
                        >
                          <DecafIcon name="chevron-right" size={iconSize} />
                        </DecafButton>
                      </span>
                    </li>
                  ))}
                </ul>
                {truncated ? (
                  <p className={resolvedTheme.notice} role="status">
                    {translate("component.folder_input.truncated", {
                      count: folders.length,
                    })}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className={resolvedTheme.footer}>
            <div className={resolvedTheme.footerActions}>
              <span data-folder-use="true">
                <DecafButton
                  color="primary"
                  fill="solid"
                  size="small"
                  type="button"
                  className={resolvedTheme.button}
                  disabled={!canUse}
                  onClick={handleUseListed}
                >
                  {translate("component.folder_input.use")}
                </DecafButton>
              </span>
              {showNewFolder && !creating ? (
                <span data-folder-new="true">
                  <DecafButton
                    color="default"
                    fill="clear"
                    size="small"
                    type="button"
                    className={resolvedTheme.button}
                    onClick={handleStartCreate}
                  >
                    <DecafIcon name="plus" size={iconSize} />
                    {translate("component.folder_input.new_folder")}
                  </DecafButton>
                </span>
              ) : null}
            </div>
            {showNewFolder && creating ? (
              <div className={resolvedTheme.createRow}>
                <DecafLabel
                  for={newFolderInputId}
                  label="component.folder_input.new_folder_name"
                  className="sr-only"
                />
                <div
                  data-folder-new-name="true"
                  className={`${resolvedTheme.createHost} [&>div]:w-full`}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    void handleCreateFolder();
                  }}
                >
                  <DecafInputField
                    for={newFolderInputId}
                    name={newFolderInputId}
                    type="text"
                    size="small"
                    placeholder="component.folder_input.new_folder_name"
                    value={newFolderName}
                    disabled={creatingBusy}
                    onInput={(detail) =>
                      setNewFolderName(
                        detail?.value == null ? "" : String(detail.value)
                      )
                    }
                    onChange={(detail) =>
                      setNewFolderName(
                        detail?.value == null ? "" : String(detail.value)
                      )
                    }
                  />
                </div>
                <span data-folder-create="true">
                  <DecafButton
                    color="primary"
                    fill="solid"
                    size="small"
                    type="button"
                    className={resolvedTheme.button}
                    disabled={creatingBusy || !newFolderName.trim()}
                    onClick={() => void handleCreateFolder()}
                  >
                    {translate("component.folder_input.create")}
                  </DecafButton>
                </span>
                <span data-folder-cancel="true">
                  <DecafButton
                    color="default"
                    fill="clear"
                    size="small"
                    type="button"
                    className={resolvedTheme.button}
                    disabled={creatingBusy}
                    onClick={handleCancelCreate}
                  >
                    {translate("component.folder_input.cancel")}
                  </DecafButton>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
