/**
 * @module lib/components/fieldset
 * @description Dynamic fieldset component module.
 * @summary Exposes {@link DecafFieldset}, a collapsible grouping container over a parent
 * `RgxFormArray`: edit flows manage add/update-in-place/cancel/remove/reorder and confirm
 * persisted removals through `presentModalConfirm`; read flows render one layout per entry.
 */
import React, {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { IDecafModal, UIFunctionLike } from "@decaf-ts/ui-decorators";
import { IonList, IonReorder, IonReorderGroup } from "@ionic/react";
import type {
  IonReorderGroupCustomEvent,
  ReorderEndEventDetail,
} from "@ionic/core";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
  type RgxAbstractControl,
  type RgxFormParent,
} from "../../engine/form-controls.js";
import { RgxFormService } from "../../engine/RgxFormService.js";
import { ActionRoles } from "../../engine/constants.js";
import type {
  IFieldSetItem,
  IRgxNode,
} from "../../engine/interfaces.js";
import { RgxNodeView } from "../../engine/RgxNodeView.js";
import {
  RgxRenderNode,
  RgxRenderSession,
} from "../../engine/render-tree.js";
import type {
  DecafRepository,
  KeyValue,
  ReactFieldDefinition,
} from "../../engine/types.js";
import { useRgxRenderable } from "../../hooks/useRgxRenderable.js";
import { resolveSubmitEventName } from "../../hooks/useRgxForm.js";
import { useTranslate } from "../../services/RgxContext.js";
import { FORM_LAYOUT_GRID_GAPS } from "../../utils/constants.js";
import {
  getByPath,
  isDefinitionVisibilityHidden,
  itemMapper,
  mergeTheme,
  resolveDefinitionVisibility,
  resolveFormLayoutGap,
  type FormLayoutGap,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafSkeleton } from "../skeleton/DecafSkeleton.js";
import { DecafCardDescription } from "../card/DecafCardDescription.js";
import { DecafCardTitle } from "../card/DecafCardTitle.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { presentModalConfirm } from "../modal/modal.helpers.js";
import type { IFormFieldBaseProps } from "../form-elements/form-field-props.js";
import { fieldsetTheme, type IFieldsetTheme } from "./theme.js";
import { resolveModelProps } from "../crud-form/model-props.js";

/**
 * @description Imperative handle exposed by {@link DecafFieldset} through its React 19 `ref`.
 * @summary Drives add, update, cancel, remove, clear, reorder and item-action flows treating
 * the bound `RgxFormArray` as the source of truth.
 * @interface DecafFieldsetHandle
 * @memberOf module:for-react
 */
export interface DecafFieldsetHandle {
  /** @description Opens the form area on first call, then validates, checks uniqueness and stores the active item. */
  handleCreateItem(): Promise<void | boolean>;
  /** @description Snapshots and loads one entry into the active group for editing. */
  handleUpdateItem(index: number): void;
  /** @description Reverts the snapshot taken on update and re-points the active group. */
  handleCancelUpdateItem(): void;
  /** @description Confirms persisted removals, removes the entry and emits the DELETE event. */
  handleRemoveItem(
    index: number,
    confirmed?: boolean,
    value?: KeyValue
  ): Promise<void>;
  /** @description Disables the group and resets items, value, active page and index. */
  handleClear(event?: Event): void;
  /** @description Moves the displayed entry and its FormArray control for one reorder event. */
  handleReorderItems(event: {
    detail: { from: number; to: number; complete?: () => void };
  }): void;
  /** @description Routes an item action (update/delete) to its handler. */
  handleItemAction(index: number, event: { action?: string }): Promise<void>;
}

/**
 * @description Public props accepted by {@link DecafFieldset}.
 * @summary Keeps the for-angular fieldset input names, defaults and unions; the Angular
 * outputs become `onListen` plus `node.emit("listenEvent", payload)` and the imperative handle
 * attaches to the React 19 `ref` prop.
 * @interface DecafFieldsetProps
 * @memberOf module:for-react
 */
export interface DecafFieldsetProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link fieldsetTheme}. */
  theme?: ThemeOverride<IFieldsetTheme>;
  /** @description Fieldset name; default `"FieldsetComponent"`. */
  name?: string;
  /** @description Translation namespace of the fieldset labels; default `"component.fieldset"`. */
  locale?: string;
  /** @description Spacing preset of the component's own layout grid. */
  gap?: FormLayoutGap;
  /** @description Flex row mode of the edit layout; default from `modelProps.flexMode` else `false`. */
  flexMode?: boolean;
  /** @description Secondary descriptive text translated under `locale`. */
  description?: string;
  /** @description Enables multiple item management; forced off when `max === 1`; default `true`. */
  multiple?: boolean;
  /** @description Maximum allowed items in the fieldset. */
  max?: number;
  /** @description Requires at least one entry and keeps the form open; default `false`. */
  required?: boolean;
  /** @description Enables reordering; forced off when not multiple; default `true`. */
  ordenable?: boolean;
  /** @description Enables the Edit action on item rows; default `true`. */
  editable?: boolean;
  /** @description Primary key field name for persistence-aware removal; default `""`. */
  pk?: string;
  /** @description Repository bound to the parent model, enabling confirm modal and DELETE events. */
  repository?: DecafRepository<Model>;
  /** @description Source data: arrays fill the FormArray groups or render one read block per entry. */
  _data?: Model | KeyValue | KeyValue[];
  /** @description Dotted path walked in the parent form to find the owned FormArray. */
  childOf?: string;
  /** @description Display mapping overrides (`title`, `description`, `index`). */
  mapper?: KeyValue;
  /** @description Fieldset title translated under `locale`; falls back to `name`. */
  title?: string;
  /** @description Declared layout rows. */
  rows?: number | Array<string | KeyValue>;
  /** @description Declared layout columns. */
  cols?: boolean | number | string[];
  /** @description Outer borders toggle; default `false`. */
  borders?: boolean;
  /** @description Layout breakpoint; default `"medium"`. */
  breakpoint?: string;
  /** @description Renders hidden children visually hidden instead of omitting them. */
  includeHidden?: boolean;
  /** @description Whether the fieldset renders as a child inside a modal dialog. */
  isModalChild?: boolean;
  /** @description Parent form tree the fieldset resolves its own group from. */
  parentForm?: RgxFormParent;
  /** @description Primary key of the bound record forwarded to read layouts. */
  modelId?: string | number;
  /** @description Renders the read-branch loading container while true; default `false`. */
  refreshing?: boolean;
  /** @description Event-name to handler map; `SubmitEvent` feeds DELETE event payloads. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Resolved visibility decision; only `visibility.hidden` hides the fieldset. */
  visibility?: { hidden?: boolean };
  /** @description React 19 ref exposing {@link DecafFieldsetHandle}. */
  ref?: React.Ref<DecafFieldsetHandle>;
  /** @description Receives the payloads the fieldset emits through `node.emit("listenEvent")`. */
  onListen?: (event: unknown) => void;
}

interface IFieldsetState {
  multiple: boolean;
  ordenable: boolean;
  pk: string;
  pkExplicit: boolean;
  mapper: KeyValue;
  group?: RgxFormParent;
  items: IFieldSetItem[];
  readItems: KeyValue[][];
  value: KeyValue[];
  updatingItem?: KeyValue & { index: number };
  cancelSnapshot?: KeyValue;
  isOpen: boolean;
  activePage?: KeyValue[];
  activeFormGroupIndex: number;
  isUniqueError?: string;
}

function createFieldsetState(): IFieldsetState {
  return {
    multiple: true,
    ordenable: true,
    pk: "",
    pkExplicit: false,
    mapper: {},
    items: [],
    readItems: [],
    value: [],
    isOpen: false,
    activeFormGroupIndex: 0,
  };
}

function ownDisabled(control: RgxAbstractControl): boolean {
  return (
    (control as unknown as { _disabled?: boolean })._disabled === true
  );
}

function nodeToDefinition(node: IRgxNode): ReactFieldDefinition {
  return {
    tag: node.tag,
    ...(node.name !== undefined ? { name: node.name } : {}),
    props: { ...((node.props as KeyValue) ?? {}) },
    children: node.children.map(nodeToDefinition),
  } as unknown as ReactFieldDefinition;
}

function isDefinitionArray(value: unknown): value is KeyValue[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (entry) =>
        !!entry &&
        typeof entry === "object" &&
        typeof (entry as KeyValue)["tag"] === "string"
    )
  );
}

async function awaitModalRole(
  modal: IDecafModal | undefined
): Promise<string | undefined> {
  if (!modal) return undefined;
  await modal.present();
  const element = modal.modal;
  if (!element) return undefined;
  return new Promise<string | undefined>((resolve) => {
    const listener = (event: Event): void => {
      const detail = (event as CustomEvent<{ role?: string } | undefined>)
        .detail;
      element.removeEventListener("ionModalWillDismiss", listener);
      resolve(detail?.role);
    };
    element.addEventListener("ionModalWillDismiss", listener);
  });
}

interface IFieldsetLayoutProps {
  definition: ReactFieldDefinition;
  session: RgxRenderSession;
  node: IRgxNode;
}

function FieldsetLayout({
  definition,
  session,
  node,
}: IFieldsetLayoutProps): React.ReactElement | null {
  const renderable = useRgxRenderable({ definition, session, node });
  return renderable.root ? <RgxNodeView node={renderable.root} /> : null;
}

/**
 * @description Dynamic fieldset grouping controls over a parent `RgxFormArray`.
 * @summary Adapts to the CRUD operation: CREATE/UPDATE (or single mode) render a card with
 * header, active-page layout, reorderable item rows with inline Edit/Delete actions, the
 * not-unique alert, max message and add/cancel/update actions; READ/DELETE with multiple render
 * the loading status or one read layout per entry. Manages add, update-in-place, cancel revert,
 * removal with persisted-item confirmation, DELETE event emission and drag/keyboard reorder.
 * @param {DecafFieldsetProps} props - Group binding, data, mapper, operations, layout, theme and event props.
 * @returns {React.ReactElement} The rendered fieldset branch.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFieldset
 *   name="contacts"
 *   parentForm={rootForm}
 *   childOf="contacts"
 *   pk="id"
 *   repository={repo}
 *   _data={savedContacts}
 * />
 * ```
 */
export function DecafFieldset(
  props: DecafFieldsetProps
): React.ReactElement {
  const {
    theme,
    node,
    formGroup,
    parentForm,
    childOf,
    model,
    modelId,
    operation = OperationKeys.CREATE,
    name = "FieldsetComponent",
    locale = "component.fieldset",
    label,
    gap,
    flexMode,
    customTypes,
    description,
    multiple: multipleProp = true,
    max,
    required = false,
    ordenable: ordenableProp = true,
    editable = true,
    pk: pkProp = "",
    repository,
    _data,
    mapper: mapperProp,
    title,
    rows,
    cols,
    borders = false,
    breakpoint,
    includeHidden = false,
    isModalChild = false,
    refreshing = false,
    handlers,
    visibility,
    children,
    ref,
    onListen,
  } = props;
  void label;
  void customTypes;
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<IFieldsetTheme>(fieldsetTheme, theme);
  const stateRef = useRef<IFieldsetState | null>(null);
  if (!stateRef.current) stateRef.current = createFieldsetState();
  const state = stateRef.current;
  const initializedRef = useRef(false);
  const [, setTick] = useState(0);
  const forceRender = (): void => {
    setTick((tick) => tick + 1);
  };

  const engineRef = useRef<{
    session: RgxRenderSession;
    node: IRgxNode;
  } | null>(null);
  if (!engineRef.current) {
    const session =
      node?.session instanceof RgxRenderSession
        ? node.session
        : new RgxRenderSession();
    const hostNode =
      node ??
      new RgxRenderNode({
        id: "fieldset-host",
        tag: "ngx-decaf-fieldset",
        kind: "field",
        session,
        props: {},
      });
    engineRef.current = { session, node: hostNode };
  }
  const engine = engineRef.current as {
    session: RgxRenderSession;
    node: IRgxNode;
  };

  const nodeProps = (node?.props ?? {}) as KeyValue;
  const modelProps = resolveModelProps(props as unknown as KeyValue);
  const resolvedGap = resolveFormLayoutGap(gap ?? modelProps?.["gap"]);
  const layoutGridGap = FORM_LAYOUT_GRID_GAPS[resolvedGap];
  const layoutRowGap = resolvedTheme.layoutRowGap[resolvedGap];
  const layoutFlexMode = Boolean(
    flexMode ?? modelProps?.["flexMode"] ?? false
  );
  const layoutRows = rows ?? (modelProps?.["rows"] as typeof rows);
  const layoutCols = cols ?? (modelProps?.["cols"] as typeof cols);
  const layoutBreakpoint =
    breakpoint ?? (modelProps?.["breakpoint"] as string | undefined);
  const isFormOperation =
    operation === OperationKeys.CREATE || operation === OperationKeys.UPDATE;
  const isEditBranch = isFormOperation || !state.multiple;
  const parentHidden =
    visibility?.hidden === true ||
    ((nodeProps["visibility"] as KeyValue | undefined)?.["hidden"] ?? false) ===
      true ||
    isDefinitionVisibilityHidden(props as unknown as KeyValue);
  const parentIncludeHidden =
    includeHidden ||
    nodeProps["includeHidden"] === true ||
    node?.session?.globals?.["includeHidden"] === true;

  const childDefinitions = (): KeyValue[] => {
    if (node) return node.children.map(nodeToDefinition) as unknown as KeyValue[];
    if (isDefinitionArray(children)) return children;
    return [];
  };

  const visibleChildDefinitions = (): KeyValue[] =>
    childDefinitions().filter(
      (child) =>
        !resolveDefinitionVisibility(child, {
          inheritedHidden: parentHidden,
          inheritedIncludeHidden: parentIncludeHidden,
        }).shouldSkip
    );

  const hasValue = (value?: KeyValue): boolean => {
    const v = value || {};
    return Object.keys(v).some(
      (key) => v[key] !== null && v[key] !== undefined && v[key] !== ""
    );
  };

  const isPersisted = (value?: KeyValue): boolean => {
    if (!state.pkExplicit) return false;
    const v = value?.[state.pk];
    return v !== null && v !== undefined && v !== "";
  };

  const getFormArrayIndex = (index: number): RgxFormParent | undefined => {
    if (state.multiple && !(state.group instanceof RgxFormArray))
      return undefined;
    if (!(state.group instanceof RgxFormArray) && state.group) {
      if (state.group.disabled) state.group.enable();
      return state.group;
    }
    if (!(state.group instanceof RgxFormArray)) return undefined;
    const array = state.group;
    if (array.disabled) {
      const disabledSnapshot = array.controls.map(ownDisabled);
      array.enable();
      array.controls.forEach((control, controlIndex) => {
        if (disabledSnapshot[controlIndex]) control.disable();
      });
    }
    const group = array.at(index) as RgxFormParent | undefined;
    if (group?.disabled) group.enable();
    return group || undefined;
  };

  const activatePage = (): KeyValue[] => {
    state.activePage = undefined;
    state.isOpen = true;
    const activeGroup =
      state.multiple && isFormOperation
        ? (getFormArrayIndex(state.activeFormGroupIndex) as
            | RgxFormGroup
            | undefined)
        : undefined;
    const result = visibleChildDefinitions().map((child) => {
      const childProps = ((child as KeyValue)["props"] ?? {}) as KeyValue;
      const childName = childProps["name"] as string | undefined;
      const control = activeGroup && childName ? activeGroup.get(childName) : null;
      return {
        ...(child as KeyValue),
        props: {
          ...childProps,
          ...(parentHidden ? { visibility: { hidden: true } } : {}),
          ...(parentIncludeHidden ? { includeHidden: true } : {}),
          ...(activeGroup
            ? {
                formGroup: activeGroup,
                formControl: control ?? undefined,
                value:
                  control && "value" in control
                    ? (control as RgxAbstractControl).value
                    : undefined,
              }
            : {}),
          parentForm: state.group ?? parentForm,
          activeFormGroupIndex: state.activeFormGroupIndex,
          arrayItem: state.multiple,
        },
      };
    });
    state.activePage = result;
    return result;
  };

  const getMapper = (value: KeyValue): KeyValue => {
    const mapper = { ...(state.mapper || {}) } as KeyValue;
    if (!state.pk) state.pk = Object.keys(value)[0] ?? "";
    if (!mapper["title"]) mapper["title"] = state.pk;
    mapper["index"] = "index";
    if (!mapper["description"]) {
      const second = Object.keys(value).find(
        (key) => key !== mapper["title"]
      );
      if (second) mapper["description"] = second;
    }
    state.mapper = mapper;
    return mapper;
  };

  const getItems = (value: KeyValue[]): void => {
    let list = value;
    if (!Array.isArray(list)) list = [list];
    state.items = list
      .filter((v) =>
        Object.entries(v).some(
          ([key, entry]) =>
            key !== "index" &&
            entry !== undefined &&
            String(entry).trim().length > 0
        )
      )
      .map((v, index) => {
        const item = {
          ...itemMapper(Object.assign({}, v), state.mapper || {}, {
            [state.pk]: state.pk || undefined,
          }),
        };
        return {
          ...item,
          index: index + 1,
        } as IFieldSetItem;
      });
  };

  const setValue = (): void => {
    const formArray = state.group;
    if (formArray instanceof RgxFormArray && formArray.length) {
      const lastIndex = formArray.length - 1;
      const value = formArray.controls
        .filter((group, index) => {
          const groupValue = group.getRawValue() as KeyValue;
          return (
            group.disabled ||
            group.valid ||
            isPersisted(groupValue) ||
            (index < lastIndex && hasValue(groupValue))
          );
        })
        .map((control) => control.value as KeyValue)
        .filter((v) => hasValue(v));
      state.value = value;
      getItems(value);
    }
    state.updatingItem = undefined;
  };

  const handleEmitEvent = (
    value: KeyValue,
    eventOperation: CrudOperations
  ): void => {
    if (
      repository &&
      operation === OperationKeys.UPDATE &&
      isPersisted(value)
    ) {
      const eventName = resolveSubmitEventName(undefined, undefined, handlers);
      const payload = {
        name: eventName,
        role: eventOperation,
        component: name,
        handler: handlers?.[eventName] || undefined,
        data: value,
        context: {
          repository,
          modelName: name,
        },
      };
      node?.emit("listenEvent", payload);
      onListen?.(payload);
    }
  };

  const handleClear = (event?: Event): void => {
    event?.stopImmediatePropagation?.();
    state.group?.disable();
    state.isOpen = false;
    state.items = [];
    state.value = [];
    state.activePage = undefined;
    state.activeFormGroupIndex = 0;
    forceRender();
  };

  const resolveOwnGroup = (
    parent: RgxFormParent | undefined,
    path: string | undefined,
    multipleMode: boolean
  ): RgxFormParent | undefined => {
    if (parent instanceof RgxFormArray) return parent;
    if (!(parent instanceof RgxFormGroup) || !path) return undefined;
    const control = parent.get(path);
    if (multipleMode)
      return control instanceof RgxFormArray ? control : undefined;
    return control instanceof RgxFormGroup || control instanceof RgxFormArray
      ? control
      : undefined;
  };

  const initialize = (): void => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    state.multiple = max && max === 1 ? false : multipleProp;
    state.ordenable = state.multiple ? ordenableProp : false;
    state.pk = pkProp;
    state.mapper = { ...(mapperProp ?? {}) };
    const baseGroup = (formGroup ??
      parentForm ??
      node?.session?.formGroup) as RgxFormParent | undefined;
    if (childOf) {
      state.group = resolveOwnGroup(baseGroup, childOf, state.multiple);
    } else if (!formGroup) {
      state.group = resolveOwnGroup(parentForm ?? node?.session?.formGroup, undefined, state.multiple);
    } else {
      state.group = formGroup;
    }
    if (state.multiple) {
      if (state.group instanceof RgxFormArray) {
        state.group.setErrors(null);
        state.group.disable();
        for (const control of state.group.controls) {
          control.setDisabledTree(false);
        }
      }
      if (required) activatePage();
    } else {
      activatePage();
    }
    if (state.pk) {
      state.pkExplicit = true;
      state.mapper = Object.assign({}, state.mapper || {}, {
        [state.pk]: state.pk,
      });
    }
  };

  const refresh = (): void => {
    const data = _data;
    if (!data || state.value.length) return;
    let entries: unknown = data;
    if (!Array.isArray(entries)) {
      entries = getByPath(entries as Record<string, unknown>, childOf || "");
    }
    if (!entries) return;
    if ([OperationKeys.READ, OperationKeys.DELETE].includes(operation as OperationKeys)) {
      const visibleChildren = visibleChildDefinitions();
      const list = (Array.isArray(entries) ? entries : [entries]) as KeyValue[];
      state.readItems = list.map((entry) =>
        visibleChildren.map((child) => {
          const childProps = ((child as KeyValue)["props"] ?? {}) as KeyValue;
          return {
            tag: (child as KeyValue)["tag"],
            props: {
              ...childProps,
              ...(parentHidden ? { visibility: { hidden: true } } : {}),
              ...(parentIncludeHidden ? { includeHidden: true } : {}),
              value:
                (entry as KeyValue)[childProps["name"] as string] ?? "",
            },
          } as KeyValue;
        })
      );
      return;
    }
    if (!Array.isArray(entries)) return;
    const values = entries as KeyValue[];
    state.value = [];
    const first = values[0];
    if (first && !(state.mapper || {})["title"]) {
      getMapper(first);
    }
    for (const entry of values) {
      const activeGroup = getFormArrayIndex(
        state.activeFormGroupIndex
      ) as RgxFormGroup | undefined;
      if (!activeGroup) continue;
      const parent = (activeGroup.parent || state.group) as
        | RgxFormParent
        | undefined;
      if (
        parent instanceof RgxFormArray &&
        values.length > parent.length
      ) {
        RgxFormService.addGroupToParent(parent);
      }
      Object.entries(entry).forEach(([key, val]) => {
        if (key === state.pk) {
          activeGroup.addControl(
            key,
            new RgxFormControl(val, { disabled: false })
          );
        }
        const control = activeGroup.get(key);
        if (control instanceof RgxFormControl) {
          control.setValue(val);
          control.updateValueAndValidity();
          activeGroup.updateValueAndValidity();
        }
      });
      if (parent instanceof RgxFormArray) {
        state.activeFormGroupIndex = parent.length - 1;
      }
    }
    setValue();
  };

  useEffect(() => {
    initialize();
    refresh();
    forceRender();
  }, [_data, operation]);

  const handleCreateItem = async (): Promise<void | boolean> => {
    if (!state.activePage) {
      activatePage();
      if (operation === OperationKeys.UPDATE) return handleCreateItem();
      forceRender();
      return;
    }
    const activeGroup = getFormArrayIndex(
      state.activeFormGroupIndex
    ) as RgxFormGroup | undefined;
    if (!activeGroup) return;
    const value = activeGroup.value as KeyValue;
    if (!hasValue(value)) return;
    const action = state.updatingItem
      ? OperationKeys.UPDATE
      : OperationKeys.CREATE;
    const isValid = RgxFormService.validateFields(activeGroup);
    const isUnique =
      activeGroup.parent instanceof RgxFormArray
        ? RgxFormService.isUniqueOnGroup(
            activeGroup,
            action,
            action === OperationKeys.UPDATE
              ? state.updatingItem?.index
              : undefined
          )
        : true;
    if (!isValid) return;
    getMapper(value);
    if (isUnique) {
      state.isUniqueError = undefined;
      const isUpdate = state.updatingItem !== undefined;
      state.updatingItem = undefined;
      setValue();
      const parent = activeGroup.parent as RgxFormArray | null;
      if (isUpdate) {
        state.activeFormGroupIndex = Math.max((parent?.length ?? 1) - 1, 0);
        activatePage();
      } else if (
        parent instanceof RgxFormArray &&
        (!max || parent.length < max)
      ) {
        RgxFormService.addGroupToParent(parent);
        state.activeFormGroupIndex = parent.length - 1;
        activatePage();
      }
    } else {
      state.isUniqueError = (value?.[state.pk] as string | undefined) || undefined;
    }
    forceRender();
  };

  const handleUpdateItem = (index: number): void => {
    const group = getFormArrayIndex(index);
    if (group instanceof RgxFormGroup) {
      state.cancelSnapshot = { ...((group.value as KeyValue) || {}) };
      state.updatingItem = Object.assign({}, group.value as KeyValue, {
        index,
      }) as KeyValue & { index: number };
      state.activeFormGroupIndex = index;
      activatePage();
      forceRender();
    }
  };

  const handleCancelUpdateItem = (): void => {
    if (state.updatingItem && state.cancelSnapshot) {
      const group = getFormArrayIndex(state.updatingItem.index);
      if (group instanceof RgxFormGroup) group.setValue(state.cancelSnapshot);
    }
    state.cancelSnapshot = undefined;
    state.updatingItem = undefined;
    state.activeFormGroupIndex =
      ((state.group instanceof RgxFormArray
        ? state.group.length
        : 1) || 1) - 1;
    activatePage();
    forceRender();
  };

  const handleRemoveItem = async (
    index: number,
    confirmed = false,
    value: KeyValue | undefined = undefined
  ): Promise<void> => {
    const formArray =
      state.group instanceof RgxFormArray ? state.group : undefined;
    let resolved = value;
    if (!resolved) {
      resolved = state.value.length
        ? ((formArray?.at(index)?.value as KeyValue) || {})
        : (((state.items[index] as unknown as KeyValue) || {}) as KeyValue);
    }
    if (repository && !confirmed && isPersisted(resolved)) {
      const item = translate(title || name);
      const modal = await presentModalConfirm(
        {
          data: {
            item,
            pk: state.pk,
            uid: resolved[state.pk],
          },
        } as unknown as Parameters<typeof presentModalConfirm>[0],
        ActionRoles.delete
      );
      const role = await awaitModalRole(modal);
      if (role === ActionRoles.confirm) {
        return handleRemoveItem(index, true, resolved);
      }
      return;
    }
    state.items = state.items.filter((_, itemIndex) => itemIndex !== index);
    if (state.value.length && formArray) {
      if (formArray.length === 1) {
        const currentGroup = formArray.at(0) as RgxFormGroup | undefined;
        Object.keys(currentGroup?.controls || {}).forEach((controlName) => {
          currentGroup?.get(controlName)?.setValue(undefined);
        });
      } else {
        formArray.removeAt(index);
      }
      setValue();
    }
    if (repository && isPersisted(resolved)) {
      handleEmitEvent(
        resolved || {},
        OperationKeys.DELETE as CrudOperations
      );
    }
    if (state.items.length > 0 && formArray) {
      const hasTrailingGroup = formArray.length > state.items.length;
      if (!hasTrailingGroup && (!max || formArray.length < max)) {
        RgxFormService.addGroupToParent(formArray);
      }
      state.activeFormGroupIndex = Math.max(formArray.length - 1, 0);
      activatePage();
    } else {
      handleClear();
      return;
    }
    forceRender();
  };

  const handleItemAction = async (
    index: number,
    event: { action?: string }
  ): Promise<void> => {
    if (event.action === OperationKeys.UPDATE) {
      handleUpdateItem(index);
      return;
    }
    if (event.action === OperationKeys.DELETE) {
      await handleRemoveItem(index);
    }
  };

  const handleKeyReorder = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number,
    direction: -1 | 1
  ): void => {
    event.preventDefault();
    if (state.updatingItem) return;
    const target = index + direction;
    if (target < 0 || target >= state.items.length) return;
    const group = (event.currentTarget as HTMLElement).closest(
      "ion-reorder-group"
    );
    handleReorderItems({
      detail: { from: index, to: target, complete: () => undefined },
    });
    setTimeout(() => {
      const handles = group?.querySelectorAll<HTMLButtonElement>(
        "[data-fieldset-handle] button"
      );
      handles?.[target]?.focus();
    }, 0);
  };

  const handleReorderItems = (event: {
    detail: { from: number; to: number; complete?: () => void };
  }): void => {
    const fromIndex = event.detail.from;
    const toIndex = event.detail.to;
    const items = [...state.items];
    const formArray = state.group;
    if (fromIndex !== toIndex) {
      state.items = [];
      const itemToMove = items.splice(fromIndex, 1)[0];
      items.splice(toIndex, 0, itemToMove);
      items.forEach((item, index) => {
        (item as unknown as KeyValue)["index"] = index + 1;
      });
      if (formArray instanceof RgxFormArray) {
        const controlToMove = formArray.at(fromIndex);
        if (controlToMove) {
          formArray.removeAt(fromIndex);
          formArray.insert(toIndex, controlToMove);
        }
      }
      setValue();
    }
    state.items = [...items] as IFieldSetItem[];
    event.detail.complete?.();
    forceRender();
  };

  useImperativeHandle(ref, () => ({
    handleCreateItem,
    handleUpdateItem,
    handleCancelUpdateItem,
    handleRemoveItem,
    handleClear,
    handleReorderItems,
    handleItemAction,
  }));

  // The synthetic layout wrapper must keep the fieldset's paged-parent context: without
  // page/childOf/pages, RenderTree's re-registration of the active page's children throws in
  // RgxFormService.addControlFromProps inside a paged wizard. Copy the fieldset node's
  // `page`/`childOf`/`pages` values (falling back to the fieldset prop and the session's
  // ancestor `pages`) into the synthetic `ngx-decaf-layout` props.
  const ownerChildOf =
    (nodeProps["childOf"] as string | undefined) ?? childOf;
  const ownerPage = (nodeProps["page"] as number | undefined) ?? 1;
  const ownerPages =
    (nodeProps["pages"] as number | undefined) ??
    (engineRef.current.session.parentProps?.["pages"] as number | undefined);

  const activeDefinition = useMemo<ReactFieldDefinition | undefined>(() => {
    if (!state.activePage) return undefined;
    const pageProps = state.activePage as unknown as KeyValue;
    return {
      tag: "ngx-decaf-layout",
      props: {
        className: layoutRowGap,
        flexMode: layoutFlexMode,
        match: false,
        gap: layoutGridGap,
        modelId,
        operation,
        includeHidden,
        parentForm: state.group ?? parentForm,
        childOf: ownerChildOf,
        page: ownerPage,
        ...(ownerPages !== undefined ? { pages: ownerPages } : {}),
        rows: layoutRows,
        cols: layoutCols,
        borders: (pageProps["borders"] as boolean) ?? false,
        breakpoint: layoutBreakpoint,
        isModalChild,
      },
      children: state.activePage as unknown as ReactFieldDefinition[],
    } as unknown as ReactFieldDefinition;
  }, [
    state.activePage,
    layoutRowGap,
    layoutFlexMode,
    layoutGridGap,
    modelId,
    operation,
    includeHidden,
    state.group,
    parentForm,
    layoutRows,
    layoutCols,
    layoutBreakpoint,
    isModalChild,
    ownerChildOf,
    ownerPage,
    ownerPages,
  ]);

  const readDefinitions = useMemo<ReactFieldDefinition[]>(
    () =>
      state.readItems.map((item) => {
        const itemProps =
          ((item as unknown as KeyValue)["props"] as KeyValue | undefined) ??
          {};
        return {
          tag: "ngx-decaf-layout",
          props: {
            className: operation,
            operation,
            model,
            modelId,
            flexMode: (itemProps["flexMode"] as boolean) ?? false,
            match: false,
            gap: "collapse",
            includeHidden,
            rows: layoutRows,
            cols: layoutCols,
            borders: (itemProps["borders"] as boolean) ?? false,
            breakpoint: layoutBreakpoint,
            isModalChild,
          },
          children: item as unknown as ReactFieldDefinition[],
        } as unknown as ReactFieldDefinition;
      }),
    [
      state.readItems,
      operation,
      model,
      modelId,
      includeHidden,
      layoutRows,
      layoutCols,
      layoutBreakpoint,
      isModalChild,
    ]
  );

  const loadingLabel = (() => {
    const key = "component.loading.loading";
    const resolved = translate(key);
    return resolved && resolved.trim() && resolved !== key
      ? resolved
      : "Loading";
  })();

  const canAdd = !max || state.items.length < max;

  const renderItemActions = (index: number): React.ReactElement => (
    <div className="dcf-actions-inline flex items-center">
      {editable ? (
        <DecafButton
          size="small"
          shape="round"
          fill="clear"
          color="dark"
          ariaLabel={`${locale}.operations.update`}
          onClick={() => void handleItemAction(index, { action: OperationKeys.UPDATE })}
        >
          <DecafIcon name="pencil" />
        </DecafButton>
      ) : null}
      <DecafButton
        size="small"
        shape="round"
        fill="clear"
        color="danger"
        ariaLabel={`${locale}.operations.delete`}
        onClick={() => void handleItemAction(index, { action: OperationKeys.DELETE })}
      >
        <DecafIcon name="trash" />
      </DecafButton>
    </div>
  );

  const renderEditBranch = (): React.ReactElement => {
    const rootClasses = [
      resolvedTheme.component,
      operation,
      !state.items.length && "dcf-empty",
      state.isOpen && "dcf-open",
    ]
      .filter(Boolean)
      .join(" ");
    const contentClasses = [
      resolvedTheme.content,
      !state.items.length && !state.isOpen && "dcf-empty",
    ]
      .filter(Boolean)
      .join(" ");
    const clearLabel = translate(
      state.items.length
        ? `${locale}.clear_items`
        : `${locale}.hidden_form`
    );
    const addLabelKey = `${locale}.${
      required
        ? state.items.length
          ? "add"
          : "add_first"
        : state.items.length
          ? "add"
          : state.isOpen
            ? "add_first"
            : "show_form"
    }`;
    return (
      <div
        role={isFormOperation ? "group" : "region"}
        className={rootClasses}
        id={`${name.toLowerCase()}-fieldset`}
      >
        <DecafCard
          color="transparent"
          boxShadow="none"
          size={borders ? "small" : "blank"}
          borders={borders}
          divider={false}
        >
          <div className={contentClasses}>
            <div className={resolvedTheme.headerRow}>
              <div className={resolvedTheme.titleColumn}>
                <DecafCardTitle
                  ariaLevel="3"
                  className="text-base! font-semibold! mb-2"
                  content={translate(title || name)}
                />
                {description ? (
                  <DecafCardDescription
                    className="text-sm! pt-1!"
                    content={translate(description)}
                  />
                ) : null}
              </div>
              {!required &&
              operation === OperationKeys.CREATE &&
              state.multiple ? (
                <DecafButton
                  fill="clear"
                  size="small"
                  className={state.isOpen ? "" : "invisible"}
                  ariaLabel={clearLabel}
                  onClick={() => handleClear()}
                >
                  <DecafIcon
                    name={state.items.length ? "ti-trash" : "ti-eye-off"}
                  />
                </DecafButton>
              ) : null}
            </div>
            {state.activePage && activeDefinition ? (
              <div
                className={resolvedTheme.formArea}
                data-testid="fieldset-form-area"
                hidden={state.items.length === max && !state.updatingItem}
              >
                <FieldsetLayout
                  definition={activeDefinition}
                  session={engine.session}
                  node={engine.node}
                />
              </div>
            ) : null}
            {state.multiple && isFormOperation ? (
              <>
                {state.items.length ? (
                  <IonList className={resolvedTheme.fieldsList} lines="none">
                    <IonReorderGroup
                      disabled={!!state.updatingItem}
                      onIonReorderEnd={(
                        event: IonReorderGroupCustomEvent<ReorderEndEventDetail>
                      ) =>
                        handleReorderItems(
                          event as unknown as {
                            detail: {
                              from: number;
                              to: number;
                              complete?: () => void;
                            };
                          }
                        )
                      }
                    >
                      {state.items.map((item, index) => {
                        const itemValue = (item as unknown as KeyValue)[
                          state.pk
                        ];
                        const titleAttribute =
                          itemValue !== undefined && itemValue !== null
                            ? String(itemValue)
                            : `${state.pk}: ${itemValue}`;
                        const cardClasses = [
                          resolvedTheme.itemCard,
                          state.isUniqueError &&
                          item.title === state.isUniqueError
                            ? "not-unique"
                            : "",
                          state.updatingItem &&
                          state.updatingItem["index"] === item.index - 1
                            ? "updating"
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ");
                        return (
                          <div
                            key={`${item.index}-${item.title}-${index}`}
                            className={cardClasses}
                            title={titleAttribute}
                          >
                            <div className={resolvedTheme.itemWrap}>
                              <div>{`${item.index}. ${item.title}`}</div>
                              {item.description ? (
                                <div>{item.description}</div>
                              ) : null}
                            </div>
                            {renderItemActions(index)}
                            {state.ordenable ? (
                              <IonReorder className={resolvedTheme.dragHandle}>
                                <span
                                  data-fieldset-handle="true"
                                  onKeyDown={(event) => {
                                    if (event.key === "ArrowUp") {
                                      handleKeyReorder(event, index, -1);
                                    } else if (event.key === "ArrowDown") {
                                      handleKeyReorder(event, index, 1);
                                    }
                                  }}
                                >
                                  <DecafIcon
                                    name="switch-vertical"
                                    button
                                    disabled={
                                      state.items.length < 2 ||
                                      !!state.updatingItem
                                    }
                                    ariaLabel={translate(
                                      `${locale}.reorder`
                                    )}
                                  />
                                </span>
                              </IonReorder>
                            ) : null}
                          </div>
                        );
                      })}
                    </IonReorderGroup>
                  </IonList>
                ) : null}
                {state.isUniqueError ? (
                  <div className={resolvedTheme.notUniqueContainer}>
                    <DecafIcon
                      className={resolvedTheme.notUniqueIcon}
                      name="ti-alert-circle"
                      size={18}
                    />
                    <span className={resolvedTheme.notUniqueText}>
                      {translate(`${locale}.not_unique`, {
                        "0": state.isUniqueError,
                      })}
                    </span>
                  </div>
                ) : null}
                {max ? (
                  <div className={resolvedTheme.maxMessageContainer}>
                    <span
                      className={[
                        resolvedTheme.maxMessageText,
                        state.items.length !== max
                          ? resolvedTheme.maxMessage.pending
                          : resolvedTheme.maxMessage.reached,
                      ].join(" ")}
                    >
                      {translate(
                        `${locale}.${
                          state.items.length !== max
                            ? "max_items"
                            : "max_items_reached"
                        }`,
                        { "0": max }
                      )}
                    </span>
                  </div>
                ) : null}
                <div className={resolvedTheme.buttonsRow}>
                  {state.updatingItem ? (
                    <>
                      <div>
                        <DecafButton
                          size="small"
                          fill="clear"
                          color="error"
                          ariaLabel={`${locale}.cancel_update`}
                          onClick={handleCancelUpdateItem}
                        >
                          {translate(`${locale}.cancel`)}
                        </DecafButton>
                      </div>
                      <div>
                        <DecafButton
                          size="small"
                          fill="clear"
                          color="primary"
                          ariaLabel={`${locale}.update_item`}
                          onClick={() => void handleCreateItem()}
                        >
                          <DecafIcon name="ti-refresh" />
                          {translate(`${locale}.update_item`)}
                        </DecafButton>
                      </div>
                    </>
                  ) : canAdd ? (
                    <div>
                      <DecafButton
                        size="small"
                        fill="light"
                        className={resolvedTheme.addButton}
                        color="primary"
                        ariaLabel={`${locale}.create_item`}
                        onClick={() => void handleCreateItem()}
                      >
                        <DecafIcon name="ti-code-plus" />
                        {translate(addLabelKey)}
                      </DecafButton>
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </DecafCard>
      </div>
    );
  };

  if (!isEditBranch) {
    if (refreshing) {
      return (
        <div
          className={`${resolvedTheme.loadingContainer} dcf-fieldset-loading`}
          role="status"
          aria-busy="true"
          aria-label={loadingLabel}
        >
          <DecafSkeleton
            className="w-full max-w-sm"
            lines={3}
            aria-hidden="true"
          />
        </div>
      );
    }
    return (
      <DecafCard
        size={borders ? "small" : "blank"}
        color="transparent"
        boxShadow="none"
        borders={borders}
        divider={false}
      >
        <div className={resolvedTheme.content}>
          <DecafCardTitle
            ariaLevel="3"
            className="text-base! font-semibold! mb-2"
            content={translate(title || name)}
          />
          {description ? (
            <DecafCardDescription
              className="text-sm!"
              content={translate(description)}
            />
          ) : null}
          {!state.readItems.length ? (
            <div>
              <span>{translate(`${locale}.empty`)}</span>
            </div>
          ) : (
            state.readItems.map((_, index) => (
              <div
                key={index}
                className={`${resolvedTheme.readItem} ${
                  state.multiple ? "dcf-accordion" : ""
                }`.trim()}
              >
                <div>
                  <FieldsetLayout
                    definition={readDefinitions[index]}
                    session={engine.session}
                    node={engine.node}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </DecafCard>
    );
  }

  return renderEditBranch();
}
