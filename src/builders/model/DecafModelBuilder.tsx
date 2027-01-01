/**
 * @module builders/model/DecafModelBuilder
 * @description Interactive Decaf model builder component module.
 * @summary Exposes {@link DecafModelBuilder}, a panel that assembles a Decaf model at runtime:
 * model-level settings (name, description, `uimodel`/`uilayout`/`uilistmodel` tags) and a
 * property list where each entry configures validators, `@uielement`, `@uilayoutprop`,
 * `@uiorder`, `@hideOn`, the `pk()` primary-key decorator and `@uilistprop`. Building runs the
 * decorated `ModelBuilder` pipeline and can render the resulting model live through
 * {@link DecafRenderer}.
 */
import React, {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { pk } from "@decaf-ts/core";
import { DBKeys, OperationKeys } from "@decaf-ts/db-decorators";
import type { ModelConstructor } from "@decaf-ts/decorator-validation";
import { Model, ModelBuilder } from "@decaf-ts/decorator-validation";
import {
  DecorationKeys,
  Metadata,
  description,
  metadata,
  uses,
} from "@decaf-ts/decoration";
import type { Constructor } from "@decaf-ts/decoration";
import {
  hideOn,
  UIKeys,
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uilistmodel,
  uilistprop,
  uimodel,
  uiorder,
} from "@decaf-ts/ui-decorators";
import type { CrudOperationKeys, UIListItemPosition } from "@decaf-ts/ui-decorators";
import { IonReorder, IonReorderGroup } from "@ionic/react";
import type {
  IonReorderGroupCustomEvent,
  ReorderEndEventDetail,
} from "@ionic/core";
import { useRgxBase } from "../../lib/hooks/useRgxBase.js";
import type { IRgxNode } from "../../lib/engine/interfaces.js";
import { ReactEngineKeys } from "../../lib/engine/constants.js";
import { useTranslate } from "../../lib/services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../lib/utils/helpers.js";
import { DecafButton } from "../../lib/components/button/DecafButton.js";
import { DecafIcon } from "../../lib/components/icon/DecafIcon.js";
import { DecafInputField } from "../../lib/components/form-elements/input-field/DecafInputField.js";
import { DecafSelect } from "../../lib/components/form-elements/select/DecafSelect.js";
import { DecafCheckbox } from "../../lib/components/form-elements/checkbox/DecafCheckbox.js";
import { DecafTextArea } from "../../lib/components/form-elements/text-area/DecafTextArea.js";
import { DecafAddProperties } from "../../lib/components/add-properties/DecafAddProperties.js";
import { DecafRenderer } from "../../lib/components/renderer/DecafRenderer.js";
import { ModelBuilderParentContext } from "./model-builder-context.js";
import {
  ModelBuilderBlacklist,
  clearMetadata,
  mergeModelMetadata,
} from "./model-builder.helpers.js";
import type { ModelBuilderBlacklistKey } from "./model-builder.helpers.js";
import type {
  InnerModelErrors,
  IModelBuilderTheme,
  LayoutCol,
  ModelBuilderDefinitionState,
  ModelConfig,
  PropType,
  PropertyConfig,
  RenderComponentExtra,
  UIElementConfig,
  UILayoutConfig,
  UiChildConfig,
  ValidatorConfig,
} from "./theme.js";
import {
  COMPONENT_TAGS,
  DEFAULT_MODEL_CONFIG,
  DEFAULT_UICHILD,
  DEFAULT_UI,
  DEFAULT_VALIDATORS,
  HIDE_ON_OPS,
  INPUT_TYPES,
  LIST_ITEM_PROPS,
  MAX_PROPERTIES,
  RENDER_COMPONENTS,
  makeProperty,
  modelBuilderTheme,
  parseOptions,
  resolveInputType,
  resolveTag,
} from "./theme.js";

/**
 * @description Public props accepted by {@link DecafModelBuilder}.
 * @summary Mirrors the for-angular `ngx-decaf-model-builder` inputs and replaces the Angular
 * outputs with callback props: `structuredOutputChangeEvent` becomes
 * `onStructuredOutputChange`, `modelBuildEvent` becomes `onModelBuild`, and
 * `childErrorsEvent` becomes `onChildErrors`. `preview` renders the built model live through
 * the unified renderer in CREATE mode.
 * @interface DecafModelBuilderProps
 * @memberOf module:builders/model
 */
export interface DecafModelBuilderProps {
  /** @description Node handle of the rendered engine node; optional outside the engine. */
  node?: IRgxNode;
  /** @description Consumer theme override merged one level deep over {@link modelBuilderTheme}. */
  theme?: ThemeOverride<IModelBuilderTheme>;
  /** @description Whether the live preview panel is rendered beside the builder; default `true`. */
  preview?: boolean;
  /** @description Flavour registered on the built model class through `uses()`; default `""`. */
  flavour?: string;
  /** @description Builder sections the host hides; keys come from {@link ModelBuilderBlacklist}; default `[]`. */
  blacklist?: ModelBuilderBlacklistKey[];
  /** @description External model class the editor loads its configuration from. */
  inputModelConstructor?: Constructor<Model>;
  /** @description External model instance the editor loads its configuration from; the constructor wins. */
  inputModel?: Model | null;
  /** @description Whether the builder edits the structured-output definition consumed by the graph editor; default `false`. */
  structuredOutputMode?: boolean;
  /** @description Persisted structured-output definition to preload into the editor. */
  definition?: unknown;
  /** @description Receives the structured-output definition after a successful build. */
  onStructuredOutputChange?: (definition: Record<string, unknown>) => void;
  /** @description Receives the built model instance after every successful build. */
  onModelBuild?: (model: Model | Constructor<Model>) => void;
  /** @description Receives this builder's validation errors when it is a nested child builder. */
  onChildErrors?: (errors: InnerModelErrors) => void;
  /** @description Additional CSS classes appended to the root wrapper; default `""`. */
  className?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Stable identifier applied to the root wrapper. */
  uid?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Refresh state; accepted for the component contract. */
  refreshing?: boolean;
  /** @description Receives locale model writes; accepted for the component contract. */
  onLocaleChange?: (locale: string) => void;
  /** @description Receives refreshing model writes; accepted for the component contract. */
  onRefreshingChange?: (refreshing: boolean) => void;
  /** @description Receives bubbled listen events; accepted for the component contract. */
  onListen?: (event: unknown) => void;
}

const DEFINITION_STATE_KEYS = ["model", "modelConfig", "properties"] as const;

/**
 * @description Interactive builder that assembles a Decaf model from editable settings.
 * @summary Mirrors the for-angular model builder: model-level settings drive the class-level
 * decorators, each property configures its validators and UI decorators, and the build step
 * runs the `ModelBuilder` pipeline to produce a live model instance. With `preview` enabled,
 * the built model renders through {@link DecafRenderer} in CREATE mode. Composed from the
 * library controls ({@link DecafButton}, {@link DecafIcon}, {@link DecafInputField},
 * {@link DecafSelect}, {@link DecafCheckbox}, {@link DecafTextArea},
 * {@link DecafAddProperties}) and the Ionic reorder group.
 * @param {DecafModelBuilderProps} props - Builder inputs, callbacks, theme and common props.
 * @returns {React.ReactElement} The rendered model builder panel, optionally with a live preview.
 * @memberOf module:builders/model
 * @example
 * ```tsx
 * <DecafModelBuilder
 *   preview
 *   onStructuredOutputChange={(definition) => save(definition)}
 * />
 * ```
 */
export function DecafModelBuilder(
  props: DecafModelBuilderProps
): React.ReactElement {
  const {
    node,
    theme,
    preview = true,
    flavour = "",
    blacklist = [],
    inputModelConstructor,
    inputModel = null,
    structuredOutputMode = false,
    definition = null,
    onStructuredOutputChange,
    onModelBuild,
    onChildErrors,
    className = "",
    locale,
    uid,
    enableDarkMode = true,
  } = props;

  const translate = useTranslate();
  const base = useRgxBase({ node, locale, enableDarkMode });
  void base;
  const theme_ = mergeTheme<IModelBuilderTheme>(modelBuilderTheme, theme);
  const darkClass = base.isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";
  const isChildBuilder = useContext(ModelBuilderParentContext);

  const [modelConfig, setModelConfig] = useState<ModelConfig>({
    ...DEFAULT_MODEL_CONFIG,
  });
  const [properties, setProperties] = useState<PropertyConfig[]>([]);
  const [builtModel, setBuiltModel] = useState<Model | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [buildInfo, setBuildInfo] = useState<{
    name: string;
    count: number;
    props: string;
  } | null>(null);
  const [innerModelErrors, setInnerModelErrors] = useState<string[] | null>(
    []
  );

  const previousPropertyNames = useRef<string[]>([]);
  const definitionExtras = useRef<Record<string, unknown>>({});
  const lastDefinitionJson = useRef<string | undefined>(undefined);
  const builtModelRef = useRef<Model | null>(null);
  const lastChildErrorsRef = useRef<string>("");

  useEffect(() => {
    builtModelRef.current = builtModel;
  }, [builtModel]);

  const hasProperties = properties.length > 0;
  const canBuild =
    modelConfig.name.trim().length > 0 &&
    properties.every((p) => p.name.trim().length > 0) &&
    properties.some((p) => p.primaryKey) &&
    (innerModelErrors?.length ?? 0) === 0;

  const errors = useMemo<string[]>(() => {
    const list: string[] = [];
    if (modelConfig.name.trim().length <= 0)
      list.push(translate("component.model_builder.errors.missing_name"));
    if (!properties.every((p) => p.name.trim().length > 0))
      list.push(translate("component.model_builder.errors.unnamed_properties"));
    if (!properties.some((p) => p.primaryKey))
      list.push(
        translate("component.model_builder.errors.missing_primary_key")
      );
    return list;
  }, [modelConfig.name, properties, translate]);
  const errorsKey = errors.join("\u0001");
  const childErrorsText = innerModelErrors?.length
    ? [...errors, ...innerModelErrors].join(", ")
    : errors.join(", ");

  const selectedRenderExtras = useMemo<RenderComponentExtra[]>(
    () =>
      RENDER_COMPONENTS.find((option) => option.value === modelConfig.renderTag)
        ?.extras ?? [],
    [modelConfig.renderTag]
  );
  const selectedInputExtras = selectedRenderExtras.filter(
    (extra) => extra.kind !== "boolean"
  );
  const selectedBooleanExtras = selectedRenderExtras.filter(
    (extra) => extra.kind === "boolean"
  );

  const dataTypeOptions = useMemo(
    () =>
      (["string", "number", "date", "boolean", "model"] as PropType[]).map(
        (type) => ({
          text: `component.model_builder.data_types.${type}`,
          value: type,
        })
      ),
    []
  );
  const componentTagOptions = useMemo(
    () => COMPONENT_TAGS.map((tag) => ({ text: tag.label, value: tag.value })),
    []
  );
  const inputTypeOptions = useMemo(
    () => INPUT_TYPES.map((type) => ({ text: type, value: type })),
    []
  );
  const columnOptions = useMemo(
    () => [
      { text: "component.model_builder.col_span.default", value: 1 },
      { text: "component.model_builder.col_span.two", value: 2 },
      { text: "component.model_builder.col_span.half", value: "half" },
      { text: "component.model_builder.col_span.full", value: "full" },
    ],
    []
  );
  const orderOptions = useMemo(
    () => [
      { text: "component.model_builder.order.none", value: "" },
      { text: "component.model_builder.order.first", value: "first" },
      { text: "component.model_builder.order.last", value: "last" },
    ],
    []
  );
  const listItemPropOptions = useMemo(
    () => LIST_ITEM_PROPS.map((option) => ({ text: option.label, value: option.value })),
    []
  );
  const booleanDefaultOptions = useMemo(
    () => [
      { text: "component.model_builder.default_value.no_default", value: "" },
      { text: "component.model_builder.default_value.true", value: "true" },
      { text: "component.model_builder.default_value.false", value: "false" },
    ],
    []
  );
  const renderComponentOptions = useMemo(
    () =>
      RENDER_COMPONENTS.map((option) => ({
        text: `${translate(option.label)} — ${option.value}`,
        value: option.value,
      })),
    [translate]
  );

  const isBlacklisted = (key: ModelBuilderBlacklistKey): boolean =>
    blacklist.includes(key);

  // --- state handlers -------------------------------------------------------

  const handleModelConfigField = (
    field: keyof ModelConfig,
    value: unknown
  ): void => {
    setModelConfig((cfg) => ({ ...cfg, [field]: (value ?? "") as string }));
  };

  const handleModelConfigToggle = (
    field: "hasUilayout",
    value: unknown
  ): void => {
    const checked = value === true || value === "true";
    setModelConfig((cfg) => ({ ...cfg, [field]: checked }));
  };

  const handleModelConfigNumber = (
    field: "layoutCols" | "layoutRows",
    value: unknown
  ): void => {
    setModelConfig((cfg) => ({ ...cfg, [field]: Number(value) || 1 }));
  };

  const handleRenderComponentChange = (value: unknown): void => {
    const tag = String(value ?? "");
    const option = RENDER_COMPONENTS.find((o) => o.value === tag);
    const renderProps: Record<string, string | number | boolean> = {};
    for (const extra of option?.extras ?? []) {
      renderProps[extra.field] =
        extra.default ?? (extra.kind === "boolean" ? false : "");
    }
    setModelConfig((cfg) => ({ ...cfg, renderTag: tag, renderProps }));
  };

  const handleRenderExtra = (field: string, value: unknown): void => {
    setModelConfig((cfg) => ({
      ...cfg,
      renderProps: {
        ...cfg.renderProps,
        [field]: (value ?? "") as string | number | boolean,
      },
    }));
  };

  const handlePrimaryKeyChange = (index: number, value: unknown): void => {
    const checked = value === true || value === "true";
    setProperties((list) =>
      list.map((prop, i) => {
        if (i === index) return { ...prop, primaryKey: checked };
        return checked && prop.primaryKey
          ? { ...prop, primaryKey: false }
          : prop;
      })
    );
  };

  const handleUiElementToggle = (index: number, value: unknown): void => {
    const checked = value === true || value === "true";
    setProperties((list) =>
      list.map((prop, i) =>
        i === index
          ? {
              ...prop,
              ui: { ...prop.ui, uielement: checked },
              layout: {
                ...prop.layout,
                hideOn: checked ? prop.layout.hideOn : [],
              },
            }
          : prop
      )
    );
  };

  const handleUiLayoutPropToggle = (index: number, value: unknown): void => {
    const checked = value === true || value === "true";
    handlePropertyField(index, "ui", "uilayoutprop", checked);
  };

  const handleUiListPropToggle = (index: number, value: unknown): void => {
    const checked = value === true || value === "true";
    handlePropertyField(index, "ui", "uilistpropOn", checked);
  };

  const handleUiListPropProps = (
    index: number,
    object: Record<string, unknown>
  ): void => {
    handlePropertyField(index, "ui", "uilistpropProps", { ...object });
  };

  const addProperty = (): void => {
    setProperties((list) => [...list, makeProperty()]);
  };

  const removeProperty = (index: number): void => {
    setProperties((list) => list.filter((_, i) => i !== index));
  };

  const syncOrderNums = (list: PropertyConfig[]): PropertyConfig[] =>
    list.map((prop, index) => ({
      ...prop,
      layout: { ...prop.layout, orderNum: index + 1 },
    }));

  const moveProperty = (index: number, direction: -1 | 1): void => {
    const list = [...properties];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setProperties(syncOrderNums(list));
  };

  const handleKeyReorder = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number,
    direction: -1 | 1
  ): void => {
    event.preventDefault();
    const target = index + direction;
    if (target < 0 || target >= properties.length) return;
    const group = (event.currentTarget as HTMLElement).closest(
      "ion-reorder-group"
    );
    moveProperty(index, direction);
    setTimeout(() => {
      const handles = group?.querySelectorAll<HTMLButtonElement>(
        "[data-prop-handle] button"
      );
      handles?.[target]?.focus();
    }, 0);
  };

  const handleReorderProperties = (event: {
    detail: { from: number; to: number; complete?: () => void };
  }): void => {
    const { from, to } = event.detail;
    if (from !== to) {
      const list = [...properties];
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      setProperties(syncOrderNums(list));
    }
    event.detail.complete?.();
  };

  const toggleExpanded = (index: number): void => {
    setProperties((list) =>
      list.map((prop, i) =>
        i === index ? { ...prop, expanded: !prop.expanded } : prop
      )
    );
  };

  const handlePropertyName = (index: number, value: unknown): void => {
    const name = String(value ?? "");
    const current = properties[index];
    if (current && current.name && current.name !== name)
      previousPropertyNames.current.push(current.name);
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        const autoLabel = name.charAt(0).toUpperCase() + name.slice(1);
        const previousAutoLabel =
          prop.name.charAt(0).toUpperCase() + prop.name.slice(1);
        const ui =
          !prop.ui.label || prop.ui.label === previousAutoLabel
            ? { ...prop.ui, label: autoLabel }
            : prop.ui;
        return { ...prop, name, ui };
      })
    );
  };

  const handlePropertyType = (index: number, value: unknown): void => {
    const type = value as PropType;
    setProperties((list) =>
      list.map((prop, i) =>
        i === index
          ? {
              ...prop,
              type,
              defaultValue: undefined,
              modelType: undefined,
              uiChild: type === "model" ? { ...DEFAULT_UICHILD } : undefined,
              ui:
                type === "model"
                  ? { ...prop.ui, uielement: false }
                  : prop.ui,
            }
          : prop
      )
    );
  };

  const handleListPropChange = (index: number, value: unknown): void => {
    setProperties((list) =>
      list.map((prop, i) =>
        i === index
          ? { ...prop, listProp: value as UIListItemPosition }
          : prop
      )
    );
  };

  const handleDefaultValue = (index: number, value: unknown): void => {
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        if (prop.type === "boolean") {
          const raw =
            value === undefined ||
            value === null ||
            value === ""
              ? undefined
              : value === "true" || value === true;
          return { ...prop, defaultValue: raw };
        }
        return {
          ...prop,
          defaultValue:
            value === "" || value === undefined || value === null
              ? undefined
              : (value as string | number),
        };
      })
    );
  };

  const handlePropertyDescription = (index: number, value: unknown): void => {
    setProperties((list) =>
      list.map((prop, i) =>
        i === index ? { ...prop, description: String(value ?? "") } : prop
      )
    );
  };

  const handleUiChildField = (
    index: number,
    field: "tag" | "isArray" | "serialize",
    value: unknown
  ): void => {
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        const uiChild: UiChildConfig = { ...(prop.uiChild ?? DEFAULT_UICHILD) };
        if (field === "tag") uiChild.tag = String(value ?? "");
        else uiChild[field] = value === true || value === "true";
        return { ...prop, uiChild };
      })
    );
  };

  const updateUiChildProperties = (
    index: number,
    object: Record<string, unknown>
  ): void => {
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        const uiChild: UiChildConfig = { ...(prop.uiChild ?? DEFAULT_UICHILD) };
        uiChild.props = { ...object };
        return { ...prop, uiChild };
      })
    );
  };

  const toggleUiChildExpanded = (index: number): void => {
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        const uiChild: UiChildConfig = { ...(prop.uiChild ?? DEFAULT_UICHILD) };
        uiChild.uilistpropExpanded = !uiChild.uilistpropExpanded;
        return { ...prop, uiChild };
      })
    );
  };

  function handlePropertyField(
    index: number,
    group: "ui" | "layout" | "validators",
    field: string,
    value: unknown
  ): void {
    setProperties((list) =>
      list.map((prop, i) =>
        i === index
          ? { ...prop, [group]: { ...prop[group], [field]: value } }
          : prop
      )
    );
  }

  const handleLayoutRow = (index: number, value: unknown): void => {
    handlePropertyField(index, "layout", "row", Number(value) || 1);
  };

  const handleOrderNum = (index: number, value: unknown): void => {
    handlePropertyField(
      index,
      "layout",
      "orderNum",
      value === "" || value === null || value === undefined
        ? null
        : Number(value)
    );
  };

  const handleValidatorNumber = (
    index: number,
    field: "min" | "max" | "minlength" | "maxlength",
    value: unknown
  ): void => {
    handlePropertyField(
      index,
      "validators",
      field,
      value === "" || value === null || value === undefined
        ? null
        : Number(value)
    );
  };

  const toggleHideOn = (index: number, op: CrudOperationKeys): void => {
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== index) return prop;
        const current = prop.layout.hideOn;
        const hideOnOps = current.includes(op)
          ? current.filter((o) => o !== op)
          : [...current, op];
        return { ...prop, layout: { ...prop.layout, hideOn: hideOnOps } };
      })
    );
  };

  const setInnerBuildErrors = (errorsObject: InnerModelErrors): void => {
    const { errors: childErrors, modelName } = errorsObject;
    setInnerModelErrors([]);
    if (!childErrors.length) return;
    setInnerModelErrors([
      `Child ${modelName || ""}: [ ${childErrors.join(", ")} ] `,
    ]);
  };

  const updatedChild = (
    propIndex: number,
    childModel: Model | Constructor<Model>
  ): void => {
    const ctor =
      typeof childModel === "function"
        ? (childModel as Constructor<Model>)
        : (childModel.constructor as Constructor<Model>);
    setProperties((list) =>
      list.map((prop, i) => {
        if (i !== propIndex) return prop;
        const uiChild: UiChildConfig = { ...(prop.uiChild ?? DEFAULT_UICHILD) };
        uiChild.constructorFN = ctor;
        uiChild.modelName = ctor.name;
        return { ...prop, uiChild };
      })
    );
  };

  // --- metadata helpers -----------------------------------------------------

  const resolvePkName = (modelClass: Constructor<Model>): string | undefined => {
    for (const prop of Model.getAttributes(modelClass)) {
      if (Metadata.get(modelClass, Metadata.key(DBKeys.ID, prop))) return prop;
    }
    return undefined;
  };

  const loadInputModel = (
    model: Model | Constructor<Model>,
    ...skipProperties: string[]
  ): void => {
    const modelClass = (
      model instanceof Model ? model.constructor : model
    ) as Constructor<Model>;
    const constructorDefaults = new (modelClass as ModelConstructor<Model>)() as Model &
      Record<string, unknown>;
    const pkName = resolvePkName(modelClass);
    const uiModel = Metadata.get(
      modelClass,
      Metadata.key(UIKeys.REFLECT, "uimodel")
    ) as { tag?: string } | undefined;
    const layout = Metadata.get(
      modelClass,
      Metadata.key(UIKeys.REFLECT, "uilayout")
    ) as { cols?: number; rows?: number | unknown[]; tag?: string } | undefined;
    const listModel = Metadata.get(
      modelClass,
      Metadata.key(UIKeys.REFLECT, "uilistmodel")
    ) as { item?: { tag?: string } } | undefined;
    const propertyNames = Model.getAttributes(
      inputModelConstructor || modelClass
    )?.filter((t) => !skipProperties.includes(t));

    setModelConfig({
      name: Metadata.modelName(modelClass),
      description: Metadata.description(modelClass) ?? "",
      renderTag: uiModel?.tag ?? "ngx-decaf-crud-form",
      renderProps: {},
      layoutTag: layout?.tag ?? "ngx-decaf-crud-form",
      layoutCols: typeof layout?.cols === "number" ? layout.cols : 1,
      layoutRows:
        typeof layout?.rows === "number"
          ? layout.rows
          : Array.isArray(layout?.rows)
            ? layout.rows.length
            : 1,
      listModelTag: listModel?.item?.tag ?? "",
      hasUilayout: layout ? true : false,
    });

    setProperties(
      (propertyNames ?? []).map((name) => {
        const getUiPropertyMetadata = (key: string): unknown =>
          Metadata.get(
            modelClass,
            Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, name, key)
          );
        const uielementMetadata = getUiPropertyMetadata("uielement") as
          | { tag?: string; props?: Record<string, unknown> }
          | undefined;
        const elementProps = uielementMetadata?.props ?? {};
        const layoutProp = getUiPropertyMetadata("uilayoutprop");
        const uilistpropMetadata = getUiPropertyMetadata("uilistprop") as
          | { name?: string; props?: Record<string, unknown> }
          | undefined;
        const validation = Metadata.validationFor(modelClass, name as never) as
          | Record<string, Record<string, unknown>>
          | undefined;
        const designType = Metadata.getPropDesignTypes(
          modelClass,
          name as never
        ).designType;
        const propDescription = Metadata.description(modelClass, name as never);
        const uiChildMetadata = getUiPropertyMetadata("uichild") as
          | { tag?: string; serialize?: boolean; props?: Record<string, unknown> }
          | undefined;
        const uiChildConstructor = Metadata.get(
          modelClass,
          Metadata.key(DecorationKeys.PROPERTIES, name)
        ) as Constructor<Model> | undefined;
        const uiChildModelName = uiChildMetadata?.props?.["name"];
        const modelType =
          typeof designType === "function" &&
          (designType as Constructor<Model>).prototype instanceof Model
            ? (designType as Constructor<Model>)
            : undefined;
        const hiddenMetadata = getUiPropertyMetadata("hidden");
        const hiddenOperations = Array.isArray(hiddenMetadata)
          ? hiddenMetadata.filter(
              (operation): operation is CrudOperationKeys =>
                typeof operation === "string" &&
                (HIDE_ON_OPS as string[]).includes(operation)
            )
          : [];
        const order = getUiPropertyMetadata("order");

        const inputType = (designType as { name?: string } | undefined)?.name?.toLowerCase();
        const type: PropType = uiChildMetadata
          ? "model"
          : inputType === "number"
            ? "number"
            : inputType === "date"
              ? "date"
              : inputType === "boolean"
                ? "boolean"
                : "string";
        const defaultProp = makeProperty(name, type);
        const options = elementProps["options"];
        const validationValue = (key: string): unknown =>
          validation?.[key]?.[key];

        return {
          ...defaultProp,
          defaultValue: constructorDefaults[
            name
          ] as PropertyConfig["defaultValue"],
          description: propDescription,
          modelType,
          uiChild:
            typeof uiChildModelName === "string" && uiChildMetadata?.tag
              ? {
                  modelName: uiChildModelName,
                  tag: uiChildMetadata.tag,
                  props: uiChildMetadata.props ?? {},
                  isArray:
                    Array.isArray(uiChildMetadata.props?.["customTypes"]) &&
                    (
                      uiChildMetadata.props["customTypes"] as unknown[]
                    ).includes(Array.name),
                  serialize: !!uiChildMetadata.serialize,
                  constructorFN: uiChildConstructor,
                }
              : undefined,
          primaryKey: name === pkName,
          listProp: LIST_ITEM_PROPS.some(
            (option) => option.value === uilistpropMetadata?.name
          )
            ? (uilistpropMetadata?.name as UIListItemPosition)
            : undefined,
          validators: {
            required: !!validation?.["required"],
            min:
              typeof validationValue("min") === "number"
                ? (validationValue("min") as number)
                : null,
            max:
              typeof validationValue("max") === "number"
                ? (validationValue("max") as number)
                : null,
            minlength:
              typeof validationValue("minlength") === "number"
                ? (validationValue("minlength") as number)
                : null,
            maxlength:
              typeof validationValue("maxlength") === "number"
                ? (validationValue("maxlength") as number)
                : null,
            pattern:
              validationValue("pattern") instanceof RegExp
                ? (validationValue("pattern") as RegExp).source
                : typeof validationValue("pattern") === "string"
                  ? (validationValue("pattern") as string)
                  : "",
            email: !!validation?.["email"],
            url: !!validation?.["url"],
          },
          ui: {
            ...defaultProp.ui,
            uielement: !!uielementMetadata,
            uilayoutprop: !!layoutProp,
            uilistpropOn: !!uilistpropMetadata,
            uilistpropProps: uilistpropMetadata?.props ?? {},
            tag: uielementMetadata?.tag || defaultProp.ui.tag,
            label:
              typeof elementProps["label"] === "string"
                ? (elementProps["label"] as string)
                : defaultProp.ui.label,
            placeholder:
              typeof elementProps["placeholder"] === "string"
                ? (elementProps["placeholder"] as string)
                : "",
            type:
              typeof elementProps["type"] === "string"
                ? (elementProps["type"] as string)
                : defaultProp.ui.type,
            readonly: !!elementProps["readonly"],
            translatable:
              typeof elementProps["translatable"] === "boolean"
                ? (elementProps["translatable"] as boolean)
                : true,
            options: Array.isArray(options)
              ? options
                  .map((option: { value?: unknown; label?: unknown }) =>
                    typeof option.value === "string"
                      ? `${option.value}:${String(option.label ?? option.value)}`
                      : ""
                  )
                  .filter(Boolean)
                  .join(",")
              : typeof options === "string"
                ? options
                : "",
          },
          layout: {
            ...defaultProp.layout,
            order: order === "first" || order === "last" ? order : "",
            orderNum: typeof order === "number" ? order : null,
            hideOn: hiddenOperations,
          },
        };
      })
    );
  };

  const parseStructuredDefinition = (
    value: unknown
  ): Record<string, unknown> | null => {
    let candidate = value;
    if (typeof candidate === "string") {
      try {
        candidate = JSON.parse(candidate);
      } catch {
        return null;
      }
    }
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate))
      return null;
    const record = candidate as Record<string, unknown>;
    if (typeof record["model"] !== "string" || !record["model"].trim())
      return null;
    return record;
  };

  const propertyFromDefinition = (value: unknown): PropertyConfig | null => {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return null;
    const saved = value as Partial<PropertyConfig>;
    const propTypes: PropType[] = ["string", "number", "date", "boolean", "model"];
    const type = propTypes.includes(saved.type as PropType)
      ? (saved.type as PropType)
      : "string";
    const base = makeProperty(
      typeof saved.name === "string" ? saved.name : "",
      type,
      saved.primaryKey === true
    );
    const validators: Partial<ValidatorConfig> =
      saved.validators && typeof saved.validators === "object"
        ? saved.validators
        : {};
    const ui: Partial<UIElementConfig> =
      saved.ui && typeof saved.ui === "object" ? saved.ui : {};
    const layout: Partial<UILayoutConfig> =
      saved.layout && typeof saved.layout === "object" ? saved.layout : {};
    const hideOnOps = Array.isArray(layout.hideOn)
      ? layout.hideOn
      : base.layout.hideOn;
    return {
      ...base,
      ...saved,
      name: base.name,
      type: base.type,
      primaryKey: base.primaryKey,
      validators: { ...base.validators, ...validators },
      ui: { ...base.ui, ...ui },
      layout: { ...base.layout, ...layout, hideOn: hideOnOps },
      uiChild: saved.uiChild
        ? { ...DEFAULT_UICHILD, ...saved.uiChild }
        : undefined,
      expanded: saved.expanded === true,
    };
  };

  const applyStructuredDefinition = (
    parsedDefinition: Record<string, unknown>
  ): void => {
    const name = String(parsedDefinition["model"]).trim();
    const rawConfig = parsedDefinition["modelConfig"];
    const config: Partial<ModelConfig> =
      rawConfig && typeof rawConfig === "object" && !Array.isArray(rawConfig)
        ? (rawConfig as Partial<ModelConfig>)
        : {};
    const renderProps =
      config.renderProps &&
      typeof config.renderProps === "object" &&
      !Array.isArray(config.renderProps)
        ? { ...config.renderProps }
        : {};
    setModelConfig({
      ...DEFAULT_MODEL_CONFIG,
      ...config,
      name,
      renderProps,
      layoutCols:
        typeof config.layoutCols === "number" && config.layoutCols > 0
          ? config.layoutCols
          : 1,
      layoutRows:
        typeof config.layoutRows === "number" && config.layoutRows > 0
          ? config.layoutRows
          : 1,
    });
    const rawProperties = parsedDefinition["properties"];
    setProperties(
      Array.isArray(rawProperties)
        ? rawProperties
            .map((property) => propertyFromDefinition(property))
            .filter((property): property is PropertyConfig => property !== null)
        : []
    );
    definitionExtras.current = Object.fromEntries(
      Object.entries(parsedDefinition).filter(
        ([key]) =>
          !(DEFINITION_STATE_KEYS as readonly string[]).includes(key)
      )
    );
    previousPropertyNames.current = [];
    setBuiltModel(null);
    setBuildError(null);
    setBuildInfo(null);
    setInnerModelErrors([]);
  };

  const loadDefinitionInput = (value: unknown): void => {
    const parsed = parseStructuredDefinition(value);
    if (!parsed) return;
    let serialized = "";
    try {
      serialized = JSON.stringify(parsed);
    } catch {
      // non-serializable caller input: apply it without fingerprinting
    }
    if (serialized && serialized === lastDefinitionJson.current) return;
    lastDefinitionJson.current = serialized || undefined;
    applyStructuredDefinition(parsed);
  };

  const builderDefinitionState = (): ModelBuilderDefinitionState =>
    JSON.parse(
      JSON.stringify({ modelConfig, properties })
    ) as ModelBuilderDefinitionState;

  const resolveRenderProps = (
    cfg: ModelConfig
  ): Record<string, unknown> => {
    const resolved: Record<string, unknown> = {};
    for (const extra of selectedRenderExtras) {
      const raw = cfg.renderProps[extra.field];
      switch (extra.kind) {
        case "boolean":
          resolved[extra.field] =
            raw === undefined || raw === ""
              ? Boolean(extra.default)
              : raw === true || raw === "true";
          break;
        case "number": {
          const parsed =
            raw === undefined || raw === null || raw === ""
              ? NaN
              : Number(raw);
          if (!Number.isNaN(parsed)) resolved[extra.field] = parsed;
          else if (typeof extra.default === "number")
            resolved[extra.field] = extra.default;
          break;
        }
        case "titles": {
          if (typeof raw === "string" && raw.trim()) {
            const sections = raw
              .split(",")
              .map((title) => ({ title: title.trim(), description: "" }))
              .filter((section) => section.title.length > 0);
            if (sections.length) resolved[extra.field] = sections;
          }
          break;
        }
        default:
          if (typeof raw === "string" && raw.trim())
            resolved[extra.field] = raw.trim();
          break;
      }
    }
    return resolved;
  };

  const resolveDefaultValues = (): Record<string, unknown> => {
    const defaults: Record<string, unknown> = {};
    for (const prop of properties) {
      const propName = prop.name.trim();
      const defaultValue = prop.defaultValue;
      if (defaultValue === undefined || defaultValue === null) continue;
      switch (prop.type) {
        case "number": {
          if (defaultValue === "") continue;
          const value =
            typeof defaultValue === "number"
              ? defaultValue
              : Number(defaultValue);
          if (!Number.isFinite(value))
            throw new Error(
              translate(
                "component.model_builder.errors.invalid_number_default",
                { name: propName }
              )
            );
          defaults[propName] = value;
          break;
        }
        case "date": {
          if (defaultValue === "") continue;
          if (
            typeof defaultValue !== "string" &&
            typeof defaultValue !== "number"
          )
            throw new Error(
              translate(
                "component.model_builder.errors.invalid_date_default",
                { name: propName }
              )
            );
          const value = new Date(defaultValue as string | number);
          if (Number.isNaN(value.getTime()))
            throw new Error(
              translate(
                "component.model_builder.errors.invalid_date_default",
                { name: propName }
              )
            );
          defaults[propName] = value;
          break;
        }
        case "boolean":
          if (typeof defaultValue !== "boolean")
            throw new Error(
              translate(
                "component.model_builder.errors.invalid_boolean_default",
                { name: propName }
              )
            );
          defaults[propName] = defaultValue;
          break;
        default:
          defaults[propName] = String(defaultValue);
          break;
      }
    }
    return defaults;
  };

  const instantiateWithDefaults = (
    baseClass: Constructor<Model>,
    defaults: Record<string, unknown>,
    name: string
  ): Model => {
    type ModelCtor = Constructor<Model>;
    const ModelWithDefaults = class extends (baseClass as ModelCtor) {
      constructor(...args: ConstructorParameters<ModelCtor>) {
        super(...args);
        const propDefaults: Record<string, unknown> = {};
        for (const [propName, defaultValue] of Object.entries(defaults)) {
          propDefaults[propName] =
            defaultValue instanceof Date
              ? new Date(defaultValue.getTime())
              : defaultValue;
        }
        Object.assign(this, propDefaults);
      }
    };
    Object.defineProperty(ModelWithDefaults, "name", { value: name });
    return new (ModelWithDefaults as unknown as ModelCtor)();
  };

  const buildModel = (): void => {
    setBuildError(null);
    setBuildInfo(null);
    try {
      const cfg = modelConfig;
      const name = cfg.name.trim();
      if (!name)
        throw new Error(
          translate("component.model_builder.errors.missing_name")
        );
      if (!properties.some((p) => p.primaryKey))
        throw new Error(
          translate("component.model_builder.errors.missing_primary_key")
        );

      const builder = ModelBuilder.builder<Model & Record<string, unknown>>();
      builder.setName(name);

      // Engine merge semantics (toFieldDefinition): class decorators are shallow-merged and the
      // uilayout props object wins over the uimodel one, so the extra render props ride on the
      // uilayout call — putting them on uimodel would drop them whenever a uilayout is present.
      builder.decorateClass(uimodel(cfg.renderTag, {}));
      if (cfg.hasUilayout) {
        builder.decorateClass(
          uilayout(
            cfg.layoutTag || cfg.renderTag,
            cfg.layoutCols,
            cfg.layoutRows,
            resolveRenderProps(cfg)
          )
        );
      } else {
        builder.decorateClass(clearMetadata(uilayout.name));
      }
      if (cfg.listModelTag) {
        builder.decorateClass(uilistmodel(cfg.listModelTag, {}));
      }
      if (cfg.description) {
        builder.description(cfg.description);
      } else {
        builder.decorateClass(metadata(DecorationKeys.DESCRIPTION, undefined));
      }
      if (flavour) {
        builder.decorateClass(uses(flavour));
      }

      const appliedProps: string[] = [];

      for (let i = 0; i < properties.length; i++) {
        const prop = properties[i];
        const propName = prop.name.trim();
        if (!propName)
          throw new Error(
            translate(
              "component.model_builder.errors.missing_property_name",
              { index: i + 1 }
            )
          );

        let attr;
        switch (prop.type) {
          case "number":
            attr = builder.number(propName as never);
            break;
          case "date":
            attr = builder.date(propName as never);
            break;
          case "boolean":
            attr = builder.instance(Boolean as never, propName as never);
            break;
          case "model": {
            const childConstructor =
              typeof prop.uiChild?.constructorFN === "function"
                ? prop.uiChild.constructorFN
                : prop.modelType;
            if (!childConstructor)
              throw new Error(
                translate(
                  "component.model_builder.errors.missing_child_model",
                  { name: propName }
                )
              );
            attr = builder.instance(childConstructor as never, propName as never);
            break;
          }
          default:
            attr = builder.string(propName as never);
            break;
        }

        const v: ValidatorConfig = prop.validators;
        if (v.required) attr.required();
        if (v.min !== null) attr.min(v.min);
        if (v.max !== null) attr.max(v.max);
        if (v.minlength !== null) attr.minlength(v.minlength);
        if (v.maxlength !== null) attr.maxlength(v.maxlength);
        if (v.pattern) attr.pattern(v.pattern);
        if (v.email) attr.email();
        if (v.url) attr.url();

        const tag = resolveTag(prop.ui);
        const inputType = resolveInputType(prop.type, prop.ui.type);

        const elementProps: Record<string, unknown> = {
          label: prop.ui.label || propName,
          type: inputType,
        };
        if (prop.ui.placeholder) elementProps["placeholder"] = prop.ui.placeholder;
        if (prop.ui.readonly) elementProps["readonly"] = true;
        if (prop.ui.translatable !== undefined)
          elementProps["translatable"] = prop.ui.translatable;

        const options = parseOptions(prop.ui.options);
        if (options.length) elementProps["options"] = options;

        type DecoratorFn = (target: unknown, key?: string | symbol) => unknown;
        // each optional decorator either applies or clears its metadata when switched off
        const decorators: DecoratorFn[] = [];
        if (prop.uiChild) {
          decorators.push(
            uichild(
              prop.uiChild.modelName ?? "",
              prop.uiChild.tag ?? "",
              prop.uiChild.props,
              prop.uiChild.isArray,
              prop.uiChild.serialize
            ) as DecoratorFn
          );
        } else {
          decorators.push(clearMetadata(uichild.name) as unknown as DecoratorFn);
        }
        if (prop.description?.length) {
          decorators.push(description(prop.description) as DecoratorFn);
        } else {
          decorators.push(
            metadata(
              Metadata.key(DecorationKeys.DESCRIPTION, propName),
              undefined
            ) as unknown as DecoratorFn
          );
        }
        if (prop.ui.uielement !== false) {
          decorators.push(uielement(tag, elementProps) as DecoratorFn);
        } else {
          decorators.push(clearMetadata(uielement.name) as unknown as DecoratorFn);
        }
        if (prop.ui.uilayoutprop) {
          decorators.push(
            uilayoutprop(prop.layout.col as number, prop.layout.row) as DecoratorFn
          );
        } else {
          decorators.push(
            clearMetadata(uilayoutprop.name) as unknown as DecoratorFn
          );
        }

        if (prop.layout.order === "first") {
          decorators.push(uiorder("first" as never) as DecoratorFn);
        } else if (prop.layout.order === "last") {
          decorators.push(uiorder("last" as never) as DecoratorFn);
        } else if (prop.layout.orderNum !== null) {
          decorators.push(uiorder(prop.layout.orderNum as never) as DecoratorFn);
        }

        if (prop.layout.hideOn.length) {
          const ops = prop.layout.hideOn.map((o) => {
            switch (o) {
              case "create":
                return OperationKeys.CREATE;
              case "read":
                return OperationKeys.READ;
              case "update":
                return OperationKeys.UPDATE;
              case "delete":
                return OperationKeys.DELETE;
              default:
                return o;
            }
          });
          decorators.push(hideOn(...(ops as never[])) as DecoratorFn);
        }

        // the pk decorator lands before uilistprop: the list mapping is pushed last so it sits
        // on the final decorated attribute (README "do not regress")
        if (prop.primaryKey) decorators.push(pk() as DecoratorFn);

        if (prop.ui.uilistpropOn) {
          decorators.push(
            uilistprop(prop.listProp, prop.ui.uilistpropProps) as DecoratorFn
          );
        } else {
          decorators.push(
            clearMetadata(uilistprop.name) as unknown as DecoratorFn
          );
        }

        attr.decorate(...(decorators as never[]));
        appliedProps.push(propName);
      }

      // remove metadata for properties whose names changed since the last build
      for (const property of previousPropertyNames.current) {
        builder.decorateClass(clearMetadata(property, DecorationKeys.PROPERTIES));
        builder.decorateClass(
          clearMetadata(
            property,
            Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES)
          )
        );
      }
      previousPropertyNames.current = [];

      const ModelClass = builder.build();

      // merge the rebuilt metadata into the source model class when the names match, so the
      // registered class (and its repositories) absorb the builder's fresh configuration
      if (
        inputModelConstructor &&
        inputModelConstructor.name === (ModelClass as Constructor).name
      ) {
        mergeModelMetadata(ModelClass as unknown as Constructor, inputModelConstructor);
      } else if (
        inputModel &&
        inputModel.constructor.name === (ModelClass as Constructor).name
      ) {
        mergeModelMetadata(
          ModelClass as unknown as Constructor,
          inputModel.constructor as Constructor
        );
      }

      const instance = instantiateWithDefaults(
        ModelClass as unknown as Constructor<Model>,
        resolveDefaultValues(),
        name
      );
      setBuiltModel(instance);
      onModelBuild?.(instance);
      setBuildInfo({
        name,
        count: appliedProps.length,
        props: appliedProps.join(", "),
      });
      if (structuredOutputMode) {
        const nextDefinition: Record<string, unknown> = {
          model: name,
          ...definitionExtras.current,
          ...builderDefinitionState(),
        };
        lastDefinitionJson.current = JSON.stringify(nextDefinition);
        onStructuredOutputChange?.(nextDefinition);
      } else {
        onStructuredOutputChange?.({ model: name });
      }
    } catch (e: unknown) {
      setBuildError(e instanceof Error ? e.message : String(e));
      setBuiltModel(null);
    }
  };

  const reset = (): void => {
    setModelConfig({ ...DEFAULT_MODEL_CONFIG });
    setProperties([]);
    setBuiltModel(null);
    setBuildError(null);
    setBuildInfo(null);
    setInnerModelErrors([]);
  };

  const loadExample = (): void => {
    setModelConfig({
      name: "User",
      description: "A user account model with profile fields",
      renderTag: "ngx-decaf-crud-form",
      renderProps: { showCancelButton: true },
      layoutTag: "ngx-decaf-crud-form",
      layoutCols: 2,
      layoutRows: 1,
      listModelTag: "",
      hasUilayout: true,
    });
    setProperties([
      {
        name: "id",
        listProp: "title",
        type: "number",
        primaryKey: true,
        validators: { ...DEFAULT_VALIDATORS, required: true },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Id",
          placeholder: "Enter id",
          type: "number",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: 1, row: 1, order: "", orderNum: 1, hideOn: [] },
        expanded: false,
      },
      {
        name: "username",
        listProp: "title",
        type: "string",
        primaryKey: false,
        validators: {
          ...DEFAULT_VALIDATORS,
          required: true,
          minlength: 3,
          maxlength: 20,
        },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Username",
          placeholder: "Enter username",
          type: "text",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: 1, row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "email",
        listProp: "subinfo",
        type: "string",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS, required: true, email: true },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Email Address",
          placeholder: "user@example.com",
          type: "email",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: 1, row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "age",
        listProp: "info",
        type: "number",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS, min: 0, max: 150 },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Age",
          type: "number",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: "half", row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "role",
        listProp: "description",
        type: "string",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS, required: true },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Role",
          type: "select",
          options: "admin:Administrator, user:Regular User, guest:Guest",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: "half", row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "bio",
        listProp: "description",
        type: "string",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS, maxlength: 500 },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Biography",
          placeholder: "Tell us about yourself",
          type: "textarea",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: "full", row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "avatar",
        listProp: "subinfo",
        type: "string",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-file-upload",
          label: "Avatar",
          type: "file",
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: { col: "full", row: 1, order: "", orderNum: null, hideOn: [] },
        expanded: false,
      },
      {
        name: "createdAt",
        listProp: "info",
        type: "date",
        primaryKey: false,
        validators: { ...DEFAULT_VALIDATORS },
        ui: {
          ...DEFAULT_UI,
          tag: "ngx-decaf-crud-field",
          label: "Created At",
          type: "date",
          readonly: true,
          translatable: false,
          uielement: true,
          uilayoutprop: true,
          uilistpropOn: true,
          uilistpropProps: {},
        },
        layout: {
          col: "half",
          row: 1,
          order: "",
          orderNum: null,
          hideOn: [OperationKeys.CREATE],
        },
        expanded: false,
      },
    ]);
  };

  // --- effects --------------------------------------------------------------

  // Load-on-input: the external constructor wins over the instance; the instance is only
  // loaded when its identity changes so restoring the SAME model object never wipes the
  // user's edits (upstream effect guard).
  useEffect(() => {
    if (inputModelConstructor) {
      loadInputModel(inputModelConstructor);
      return;
    }
    const model = inputModel ?? null;
    if (model === builtModelRef.current) return;
    setBuiltModel(model);
    if (model) loadInputModel(model);
  }, [inputModelConstructor, inputModel]);

  // load a saved structured-output definition into the editor (the fingerprint skips echoes)
  useEffect(() => {
    loadDefinitionInput(definition);
  }, [definition]);

  // a child builder builds itself on every configuration change (500 ms debounce)
  const buildRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    buildRef.current = buildModel;
  });
  useEffect(() => {
    if (!isChildBuilder) return;
    const timer = setTimeout(() => buildRef.current(), 500);
    return () => clearTimeout(timer);
  }, [isChildBuilder, modelConfig, properties]);

  // report this child builder's validation errors to the parent while they recompute
  useEffect(() => {
    if (!isChildBuilder) return;
    const key = `${modelConfig.name}\u0002${errorsKey}`;
    if (lastChildErrorsRef.current === key) return;
    lastChildErrorsRef.current = key;
    onChildErrors?.({ errors, modelName: modelConfig.name });
  }, [isChildBuilder, modelConfig.name, errorsKey]);

  // --- render ---------------------------------------------------------------

  const rootClass = [
    preview ? theme_.rootWithPreview : theme_.root,
    darkClass,
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <ModelBuilderParentContext.Provider value={true}>
      <div
        className={rootClass}
        id={uid || undefined}
        data-uid={uid || undefined}
        data-model-builder="true"
      >
        {/* Builder Panel */}
        <div className={theme_.panel}>
          <div className={theme_.header}>
            <h2 className={theme_.title}>
              {translate("component.model_builder.title")}
            </h2>
            <div className={theme_.actions}>
              <DecafButton fill="clear" size="small" onClick={loadExample}>
                <DecafIcon name="ti-bulb" size={16} />
                <span className="ml-1">
                  {translate("component.model_builder.example")}
                </span>
              </DecafButton>
              <DecafButton
                fill="clear"
                size="small"
                color="danger"
                disabled={!hasProperties && !modelConfig.name}
                onClick={reset}
              >
                <DecafIcon name="ti-trash" size={16} />
                <span className="ml-1">
                  {translate("component.model_builder.reset")}
                </span>
              </DecafButton>
            </div>
          </div>

          {/* Model Settings */}
          <details className={theme_.settings} open>
            <summary className={theme_.settingsSummary}>
              {translate("component.model_builder.model_settings")}
            </summary>
            <div className={theme_.settingsContent}>
              <div className={theme_.grid2}>
                <div>
                  <DecafInputField
                    required
                    label="component.model_builder.model_name"
                    placeholder="component.model_builder.model_name_placeholder"
                    value={modelConfig.name}
                    onValueChange={(value) =>
                      handleModelConfigField("name", value)
                    }
                  />
                </div>
                <div>
                  <DecafInputField
                    label="component.model_builder.description"
                    placeholder="component.model_builder.description_placeholder"
                    value={modelConfig.description}
                    onValueChange={(value) =>
                      handleModelConfigField("description", value)
                    }
                  />
                </div>
                <div>
                  <DecafSelect
                    label="component.model_builder.render_component"
                    options={renderComponentOptions}
                    value={modelConfig.renderTag}
                    translatable={false}
                    onValueChange={handleRenderComponentChange}
                  />
                </div>
                <div
                  hidden={
                    isBlacklisted(ModelBuilderBlacklist.UILISTMODEL) || undefined
                  }
                >
                  <DecafInputField
                    label="component.model_builder.list_model_tag"
                    placeholder="component.model_builder.list_model_tag_placeholder"
                    value={modelConfig.listModelTag}
                    onValueChange={(value) =>
                      handleModelConfigField("listModelTag", value)
                    }
                  />
                </div>
                <div
                  hidden={
                    isBlacklisted(ModelBuilderBlacklist.UILAYOUT) || undefined
                  }
                >
                  <DecafCheckbox
                    label="component.model_builder.toggles.uilayout"
                    checked={modelConfig.hasUilayout === true}
                    onCheckedChange={(checked) =>
                      handleModelConfigToggle("hasUilayout", checked)
                    }
                  />
                </div>
                {modelConfig.hasUilayout ? (
                  <>
                    <div
                      hidden={
                        isBlacklisted(ModelBuilderBlacklist.UILAYOUT) ||
                        undefined
                      }
                    >
                      <DecafInputField
                        label="component.model_builder.layout_tag"
                        placeholder="ngx-decaf-crud-form"
                        value={modelConfig.layoutTag}
                        onValueChange={(value) =>
                          handleModelConfigField("layoutTag", value)
                        }
                      />
                    </div>
                    <div
                      hidden={
                        isBlacklisted(ModelBuilderBlacklist.UILAYOUT) ||
                        undefined
                      }
                    >
                      <DecafInputField
                        type="number"
                        label="component.model_builder.layout_columns"
                        value={modelConfig.layoutCols}
                        onValueChange={(value) =>
                          handleModelConfigNumber("layoutCols", value)
                        }
                      />
                    </div>
                    <div
                      hidden={
                        isBlacklisted(ModelBuilderBlacklist.UILAYOUT) ||
                        undefined
                      }
                    >
                      <DecafInputField
                        type="number"
                        label="component.model_builder.layout_rows"
                        value={modelConfig.layoutRows}
                        onValueChange={(value) =>
                          handleModelConfigNumber("layoutRows", value)
                        }
                      />
                    </div>
                  </>
                ) : null}
              </div>

              {selectedRenderExtras.length ? (
                <div className={theme_.extrasSection}>
                  <h4 className={theme_.groupTitle}>
                    {translate("component.model_builder.component_props")}
                  </h4>
                  {selectedInputExtras.length ? (
                    <div className={theme_.grid3}>
                      {selectedInputExtras.map((extra) => (
                        <div key={extra.field}>
                          <DecafInputField
                            type={extra.kind === "number" ? "number" : "text"}
                            label={extra.label}
                            placeholder={
                              extra.kind === "titles"
                                ? "component.model_builder.extras.page_titles_placeholder"
                                : ""
                            }
                            value={modelConfig.renderProps[extra.field] ?? ""}
                            onValueChange={(value) =>
                              handleRenderExtra(extra.field, value)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {selectedBooleanExtras.length ? (
                    <div className={theme_.checkboxRow}>
                      {selectedBooleanExtras.map((extra) => (
                        <DecafCheckbox
                          key={extra.field}
                          label={extra.label}
                          checked={
                            modelConfig.renderProps[extra.field] === true ||
                            modelConfig.renderProps[extra.field] === "true"
                          }
                          onCheckedChange={(checked) =>
                            handleRenderExtra(extra.field, checked)
                          }
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </details>

          {/* Properties */}
          <div className={theme_.section}>
            <div className={theme_.sectionHeader}>
              <h3 className={theme_.subtitle}>
                {translate("component.model_builder.properties")}
              </h3>
              <DecafButton
                size="small"
                disabled={properties.length >= MAX_PROPERTIES}
                onClick={addProperty}
              >
                <DecafIcon name="ti-plus" size={16} />
                <span className="ml-1">
                  {translate("component.model_builder.add_property")}
                </span>
              </DecafButton>
            </div>

            {!hasProperties ? (
              <div className={theme_.empty}>
                <DecafIcon
                  name="ti-cube"
                  className="text-gray-500 dark:text-gray-400"
                />
                <p className={theme_.emptyText}>
                  {translate("component.model_builder.empty_properties")}
                </p>
              </div>
            ) : (
              <div className={theme_.properties}>
                <IonReorderGroup
                  onIonReorderEnd={(
                    event: IonReorderGroupCustomEvent<ReorderEndEventDetail>
                  ) =>
                    handleReorderProperties(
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
                  {properties.map((prop, i) => {
                    const rowName =
                      prop.name || translate("component.model_builder.unnamed");
                    return (
                      <IonReorder
                        key={i}
                        className={theme_.propertyReorder}
                      >
                        <div
                          className={[
                            theme_.property,
                            prop.expanded ? theme_.propertyExpanded : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          {/* Property Header (always visible) */}
                          <div className={theme_.propertyHeader}>
                            <span className={theme_.propertyIndex}>
                              {i + 1}
                            </span>
                            <DecafButton
                              shape="round"
                              fill="clear"
                              color="medium"
                              onClick={() => toggleExpanded(i)}
                              ariaLabel={`${rowName} - ${translate(
                                "component.model_builder.toggle"
                              )}`}
                              ariaExpanded={prop.expanded}
                            >
                              <DecafIcon
                                name={
                                  prop.expanded
                                    ? "ti-chevron-down"
                                    : "ti-chevron-right"
                                }
                                size={16}
                              />
                            </DecafButton>
                            <span className={theme_.propertyName}>
                              {rowName}
                            </span>
                            {prop.primaryKey ? (
                              <span className={theme_.propertyPrimaryKey}>
                                {translate(
                                  "component.model_builder.pk_badge"
                                )}
                              </span>
                            ) : null}
                            <span className={theme_.propertyType}>
                              {prop.type}
                            </span>
                            <span className={theme_.propertyComponent}>
                              {prop.ui.tag === "custom"
                                ? prop.ui.customTag
                                : prop.ui.tag}
                            </span>
                            <span
                              data-prop-handle="true"
                              onKeyDown={(event) => {
                                if (event.key === "ArrowUp") {
                                  handleKeyReorder(event, i, -1);
                                } else if (event.key === "ArrowDown") {
                                  handleKeyReorder(event, i, 1);
                                }
                              }}
                            >
                              <DecafIcon
                                name="switch-vertical"
                                size={16}
                                button
                                className={`${theme_.propertyDrag} cursor-grab active:cursor-grabbing`}
                                ariaLabel={`${translate(
                                  "component.model_builder.reorder"
                                )} ${rowName}`}
                              />
                            </span>
                            <div className={theme_.propertyActions}>
                              <DecafButton
                                fill="clear"
                                size="small"
                                disabled={i === 0}
                                ariaLabel={`${translate(
                                  "component.model_builder.move_up"
                                )} ${rowName}`}
                                onClick={() => moveProperty(i, -1)}
                              >
                                <DecafIcon name="ti-arrow-up" size={16} />
                              </DecafButton>
                              <DecafButton
                                fill="clear"
                                size="small"
                                disabled={i === properties.length - 1}
                                ariaLabel={`${translate(
                                  "component.model_builder.move_down"
                                )} ${rowName}`}
                                onClick={() => moveProperty(i, 1)}
                              >
                                <DecafIcon name="ti-arrow-down" size={16} />
                              </DecafButton>
                              <DecafButton
                                fill="clear"
                                size="small"
                                color="danger"
                                ariaLabel={`${translate(
                                  "component.model_builder.remove_property"
                                )} ${rowName}`}
                                onClick={() => removeProperty(i)}
                              >
                                <DecafIcon name="ti-x" size={16} />
                              </DecafButton>
                            </div>
                          </div>

                          {/* Basic fields (always visible) */}
                          <div className={theme_.propertyBasic}>
                            <div>
                              <DecafInputField
                                label="component.model_builder.fields.name"
                                placeholder="component.model_builder.fields.name_placeholder"
                                value={prop.name}
                                onValueChange={(value) =>
                                  handlePropertyName(i, value)
                                }
                              />
                            </div>
                            <div>
                              <DecafSelect
                                label="component.model_builder.fields.data_type"
                                options={dataTypeOptions}
                                value={prop.type}
                                onValueChange={(value) =>
                                  handlePropertyType(i, value)
                                }
                              />
                            </div>
                            <div>
                              <DecafSelect
                                label="component.model_builder.fields.component"
                                options={componentTagOptions}
                                value={prop.ui.tag}
                                onValueChange={(value) =>
                                  handlePropertyField(i, "ui", "tag", value)
                                }
                              />
                            </div>
                            <div>
                              <DecafSelect
                                label="component.model_builder.fields.list_prop"
                                options={listItemPropOptions}
                                value={prop.listProp}
                                onValueChange={(value) =>
                                  handleListPropChange(i, value)
                                }
                              />
                            </div>
                            <div>
                              <DecafInputField
                                label="component.model_builder.fields.description"
                                placeholder="component.model_builder.fields.description_placeholder"
                                value={prop.description ?? ""}
                                onValueChange={(value) =>
                                  handlePropertyDescription(i, value)
                                }
                              />
                            </div>
                          </div>

                          {/* Advanced fields (collapsible) */}
                          {prop.expanded ? (
                            <div className={theme_.propertyAdvanced}>
                              {/* Primary key (single pk per model) */}
                              <div className={theme_.checkboxRow}>
                                <DecafCheckbox
                                  label="component.model_builder.fields.primary_key"
                                  checked={prop.primaryKey}
                                  onCheckedChange={(checked) =>
                                    handlePrimaryKeyChange(i, checked)
                                  }
                                />
                              </div>

                              {/* Nested child model configuration */}
                              {prop.type === "model" ? (
                                <>
                                  <div className={theme_.group}>
                                    <div className={theme_.grid2}>
                                      <div>
                                        <DecafInputField
                                          label="component.model_builder.fields.ui_child_tag"
                                          placeholder="ngx-decaf-fieldset"
                                          value={prop.uiChild?.tag ?? ""}
                                          onValueChange={(value) =>
                                            handleUiChildField(i, "tag", value)
                                          }
                                        />
                                      </div>
                                    </div>
                                    <div className={theme_.checkboxRow}>
                                      <DecafCheckbox
                                        label="component.model_builder.fields.is_array"
                                        checked={
                                          prop.uiChild?.isArray === true
                                        }
                                        onCheckedChange={(checked) =>
                                          handleUiChildField(
                                            i,
                                            "isArray",
                                            checked
                                          )
                                        }
                                      />
                                      <DecafCheckbox
                                        label="component.model_builder.fields.serialize"
                                        checked={
                                          prop.uiChild?.serialize === true
                                        }
                                        onCheckedChange={(checked) =>
                                          handleUiChildField(
                                            i,
                                            "serialize",
                                            checked
                                          )
                                        }
                                      />
                                      <DecafButton
                                        fill="clear"
                                        size="small"
                                        onClick={() =>
                                          toggleUiChildExpanded(i)
                                        }
                                      >
                                        <span className="ml-1">
                                          {translate(
                                            "component.model_builder.groups.ui_child_props"
                                          )}
                                        </span>
                                        <DecafIcon
                                          name={
                                            prop.uiChild?.uilistpropExpanded
                                              ? "ti-chevron-down"
                                              : "ti-chevron-right"
                                          }
                                          size={16}
                                        />
                                      </DecafButton>
                                    </div>
                                  </div>

                                  {prop.uiChild?.uilistpropExpanded ? (
                                    <div
                                      className={theme_.group}
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UILISTPROP
                                        ) || undefined
                                      }
                                    >
                                      <h4 className={theme_.groupTitle}>
                                        {translate(
                                          "component.model_builder.groups.ui_child_props"
                                        )}
                                      </h4>
                                      <DecafAddProperties
                                        inputObject={
                                          prop.uiChild?.props ?? {}
                                        }
                                        className={theme_.grid3}
                                        readonlyProperties={["name", "multiple"]}
                                        onObjectBuild={(object) =>
                                          updateUiChildProperties(i, object)
                                        }
                                      />
                                    </div>
                                  ) : null}

                                  <div
                                    className={theme_.groupSub}
                                    hidden={
                                      isBlacklisted(
                                        ModelBuilderBlacklist.UICHILD
                                      ) || undefined
                                    }
                                  >
                                    <DecafModelBuilder
                                      inputModelConstructor={
                                        prop.uiChild?.constructorFN
                                      }
                                      flavour="ram"
                                      preview={false}
                                      onModelBuild={(child) =>
                                        updatedChild(i, child)
                                      }
                                      onChildErrors={setInnerBuildErrors}
                                    />
                                  </div>
                                </>
                              ) : (
                                <>
                                  {/* Default value (typed per property) */}
                                  <div className={theme_.grid2}>
                                    {prop.type === "boolean" ? (
                                      <div>
                                        <DecafSelect
                                          label="component.model_builder.default_value.label"
                                          options={booleanDefaultOptions}
                                          value={
                                            prop.defaultValue === undefined ||
                                            prop.defaultValue === null
                                              ? ""
                                              : prop.defaultValue === true
                                                ? "true"
                                                : "false"
                                          }
                                          onValueChange={(value) =>
                                            handleDefaultValue(i, value)
                                          }
                                        />
                                      </div>
                                    ) : (
                                      <div>
                                        <DecafInputField
                                          type={
                                            prop.type === "number"
                                              ? "number"
                                              : prop.type === "date"
                                                ? "date"
                                                : "text"
                                          }
                                          label="component.model_builder.default_value.label"
                                          value={prop.defaultValue ?? ""}
                                          onValueChange={(value) =>
                                            handleDefaultValue(i, value)
                                          }
                                        />
                                      </div>
                                    )}
                                  </div>

                                  {/* Decorator toggles (uielement / uilayoutprop / uilistprop) */}
                                  <div className={theme_.checkboxRow}>
                                    <div
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UIELEMENT
                                        ) || undefined
                                      }
                                    >
                                      <DecafCheckbox
                                        label="component.model_builder.toggles.uielement"
                                        checked={prop.ui.uielement !== false}
                                        onCheckedChange={(checked) =>
                                          handleUiElementToggle(i, checked)
                                        }
                                      />
                                    </div>
                                    <div
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UILAYOUTPROP
                                        ) || undefined
                                      }
                                    >
                                      <DecafCheckbox
                                        label="component.model_builder.toggles.uilayoutprop"
                                        checked={prop.ui.uilayoutprop === true}
                                        onCheckedChange={(checked) =>
                                          handleUiLayoutPropToggle(i, checked)
                                        }
                                      />
                                    </div>
                                    <div
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UILISTPROP
                                        ) || undefined
                                      }
                                    >
                                      <DecafCheckbox
                                        label="component.model_builder.toggles.uilistprop"
                                        checked={prop.ui.uilistpropOn === true}
                                        onCheckedChange={(checked) =>
                                          handleUiListPropToggle(i, checked)
                                        }
                                      />
                                    </div>
                                  </div>

                                  {/* Optional uilistprop extra props */}
                                  {prop.ui.uilistpropOn === true ? (
                                    <div
                                      className={theme_.group}
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UILISTPROP
                                        ) || undefined
                                      }
                                    >
                                      <h4 className={theme_.groupTitle}>
                                        {translate(
                                          "component.model_builder.groups.list_prop"
                                        )}
                                      </h4>
                                      <DecafAddProperties
                                        inputObject={
                                          prop.ui.uilistpropProps ?? {}
                                        }
                                        className={theme_.grid3}
                                        onObjectBuild={(object) =>
                                          handleUiListPropProps(i, object)
                                        }
                                      />
                                    </div>
                                  ) : null}

                                  {/* UI Element Configuration */}
                                  {prop.ui.uielement !== false ? (
                                    <div
                                      className={theme_.group}
                                      hidden={
                                        isBlacklisted(
                                          ModelBuilderBlacklist.UIELEMENT
                                        ) || undefined
                                      }
                                    >
                                      <h4 className={theme_.groupTitle}>
                                        {translate(
                                          "component.model_builder.groups.ui_element"
                                        )}
                                      </h4>
                                      <div className={theme_.grid3}>
                                        {prop.ui.tag === "custom" ? (
                                          <div>
                                            <DecafInputField
                                              label="component.model_builder.fields.custom_tag"
                                              placeholder="my-custom-component"
                                              value={prop.ui.customTag}
                                              onValueChange={(value) =>
                                                handlePropertyField(
                                                  i,
                                                  "ui",
                                                  "customTag",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                        ) : null}

                                        <div>
                                          <DecafInputField
                                            label="component.model_builder.fields.label"
                                            placeholder="component.model_builder.fields.label_placeholder"
                                            value={prop.ui.label}
                                            onValueChange={(value) =>
                                              handlePropertyField(
                                                i,
                                                "ui",
                                                "label",
                                                value
                                              )
                                            }
                                          />
                                        </div>

                                        <div>
                                          <DecafInputField
                                            label="component.model_builder.fields.placeholder"
                                            placeholder="component.model_builder.fields.placeholder_placeholder"
                                            value={prop.ui.placeholder}
                                            onValueChange={(value) =>
                                              handlePropertyField(
                                                i,
                                                "ui",
                                                "placeholder",
                                                value
                                              )
                                            }
                                          />
                                        </div>

                                        <div>
                                          <DecafSelect
                                            label="component.model_builder.fields.input_type"
                                            options={inputTypeOptions}
                                            value={prop.ui.type}
                                            translatable={false}
                                            onValueChange={(value) =>
                                              handlePropertyField(
                                                i,
                                                "ui",
                                                "type",
                                                value
                                              )
                                            }
                                          />
                                        </div>

                                        <div>
                                          <DecafCheckbox
                                            label="component.model_builder.fields.readonly"
                                            checked={prop.ui.readonly}
                                            onCheckedChange={(checked) =>
                                              handlePropertyField(
                                                i,
                                                "ui",
                                                "readonly",
                                                checked
                                              )
                                            }
                                          />
                                        </div>

                                        <div>
                                          <DecafCheckbox
                                            label="component.model_builder.fields.translatable"
                                            checked={prop.ui.translatable}
                                            onCheckedChange={(checked) =>
                                              handlePropertyField(
                                                i,
                                                "ui",
                                                "translatable",
                                                checked
                                              )
                                            }
                                          />
                                        </div>
                                      </div>

                                      {prop.ui.type === "select" ||
                                      prop.ui.type === "radio" ? (
                                        <DecafTextArea
                                          rows={2}
                                          label="component.model_builder.fields.options"
                                          placeholder="component.model_builder.fields.options_placeholder"
                                          value={prop.ui.options}
                                          onValueChange={(value) =>
                                            handlePropertyField(
                                              i,
                                              "ui",
                                              "options",
                                              value
                                            )
                                          }
                                        />
                                      ) : null}
                                    </div>
                                  ) : null}

                                  {/* Layout Configuration */}
                                  <div className={theme_.group}>
                                    <h4 className={theme_.groupTitle}>
                                      {translate(
                                        "component.model_builder.groups.layout"
                                      )}
                                    </h4>
                                    <div className={theme_.grid3}>
                                      {prop.ui.uilayoutprop === true ? (
                                        <>
                                          <div
                                            hidden={
                                              isBlacklisted(
                                                ModelBuilderBlacklist.UILAYOUTPROP
                                              ) || undefined
                                            }
                                          >
                                            <DecafSelect
                                              label="component.model_builder.fields.column_span"
                                              options={columnOptions}
                                              value={prop.layout.col}
                                              onValueChange={(value) =>
                                                handlePropertyField(
                                                  i,
                                                  "layout",
                                                  "col",
                                                  value as LayoutCol
                                                )
                                              }
                                            />
                                          </div>
                                          <div
                                            hidden={
                                              isBlacklisted(
                                                ModelBuilderBlacklist.UILAYOUTPROP
                                              ) || undefined
                                            }
                                          >
                                            <DecafInputField
                                              type="number"
                                              label="component.model_builder.fields.row"
                                              value={prop.layout.row}
                                              onValueChange={(value) =>
                                                handleLayoutRow(i, value)
                                              }
                                            />
                                          </div>
                                        </>
                                      ) : null}

                                      <div
                                        hidden={
                                          isBlacklisted(
                                            ModelBuilderBlacklist.UIORDER
                                          ) || undefined
                                        }
                                      >
                                        <DecafSelect
                                          label="component.model_builder.fields.order"
                                          options={orderOptions}
                                          value={prop.layout.order}
                                          onValueChange={(value) =>
                                            handlePropertyField(
                                              i,
                                              "layout",
                                              "order",
                                              value
                                            )
                                          }
                                        />
                                      </div>

                                      {prop.layout.order === "" ? (
                                        <div
                                          hidden={
                                            isBlacklisted(
                                              ModelBuilderBlacklist.UIORDER
                                            ) || undefined
                                          }
                                        >
                                          <DecafInputField
                                            type="number"
                                            label="component.model_builder.fields.custom_order_number"
                                            placeholder="component.model_builder.fields.custom_order_placeholder"
                                            value={prop.layout.orderNum ?? ""}
                                            onValueChange={(value) =>
                                              handleOrderNum(i, value)
                                            }
                                          />
                                        </div>
                                      ) : null}
                                    </div>

                                    {prop.ui.uielement !== false ? (
                                      <div
                                        className={theme_.groupSub}
                                        hidden={
                                          isBlacklisted(
                                            ModelBuilderBlacklist.HIDEON
                                          ) || undefined
                                        }
                                      >
                                        <span className={theme_.groupLabel}>
                                          {translate(
                                            "component.model_builder.fields.hide_on"
                                          )}
                                        </span>
                                        <div className={theme_.checkboxRow}>
                                          {HIDE_ON_OPS.map((op) => (
                                            <DecafCheckbox
                                              key={op}
                                              label={`component.model_builder.ops.${op}`}
                                              checked={prop.layout.hideOn.includes(
                                                op
                                              )}
                                              onCheckedChange={() =>
                                                toggleHideOn(i, op)
                                              }
                                            />
                                          ))}
                                        </div>
                                      </div>
                                    ) : null}
                                  </div>

                                  {/* Validators */}
                                  <div className={theme_.group}>
                                    <h4 className={theme_.groupTitle}>
                                      {translate(
                                        "component.model_builder.groups.validators"
                                      )}
                                    </h4>
                                    <div className={theme_.checkboxRow}>
                                      <DecafCheckbox
                                        label="component.model_builder.validators.required"
                                        checked={prop.validators.required}
                                        onCheckedChange={(checked) =>
                                          handlePropertyField(
                                            i,
                                            "validators",
                                            "required",
                                            checked
                                          )
                                        }
                                      />

                                      {prop.type === "string" ? (
                                        <>
                                          <DecafCheckbox
                                            label="component.model_builder.validators.email"
                                            checked={prop.validators.email}
                                            onCheckedChange={(checked) =>
                                              handlePropertyField(
                                                i,
                                                "validators",
                                                "email",
                                                checked
                                              )
                                            }
                                          />

                                          <DecafCheckbox
                                            label="component.model_builder.validators.url"
                                            checked={prop.validators.url}
                                            onCheckedChange={(checked) =>
                                              handlePropertyField(
                                                i,
                                                "validators",
                                                "url",
                                                checked
                                              )
                                            }
                                          />
                                        </>
                                      ) : null}
                                    </div>

                                    <div className={theme_.grid4}>
                                      {prop.type === "number" ? (
                                        <>
                                          <div>
                                            <DecafInputField
                                              type="number"
                                              label="component.model_builder.validators.min"
                                              value={prop.validators.min ?? ""}
                                              onValueChange={(value) =>
                                                handleValidatorNumber(
                                                  i,
                                                  "min",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                          <div>
                                            <DecafInputField
                                              type="number"
                                              label="component.model_builder.validators.max"
                                              value={prop.validators.max ?? ""}
                                              onValueChange={(value) =>
                                                handleValidatorNumber(
                                                  i,
                                                  "max",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                        </>
                                      ) : null}

                                      {prop.type === "string" ? (
                                        <>
                                          <div>
                                            <DecafInputField
                                              type="number"
                                              label="component.model_builder.validators.min_length"
                                              value={
                                                prop.validators.minlength ?? ""
                                              }
                                              onValueChange={(value) =>
                                                handleValidatorNumber(
                                                  i,
                                                  "minlength",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                          <div>
                                            <DecafInputField
                                              type="number"
                                              label="component.model_builder.validators.max_length"
                                              value={
                                                prop.validators.maxlength ?? ""
                                              }
                                              onValueChange={(value) =>
                                                handleValidatorNumber(
                                                  i,
                                                  "maxlength",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                          <div className={theme_.itemWide}>
                                            <DecafInputField
                                              label="component.model_builder.validators.pattern"
                                              placeholder="component.model_builder.validators.pattern_placeholder"
                                              value={prop.validators.pattern}
                                              onValueChange={(value) =>
                                                handlePropertyField(
                                                  i,
                                                  "validators",
                                                  "pattern",
                                                  value
                                                )
                                              }
                                            />
                                          </div>
                                        </>
                                      ) : null}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </IonReorder>
                    );
                  })}
                </IonReorderGroup>
              </div>
            )}
          </div>

          {/* Build Button */}
          <div className={theme_.footer}>
            {isChildBuilder ? (
              <div className={theme_.checkboxRow}>
                <span className={theme_.groupLabel}>
                  {canBuild || !hasProperties
                    ? translate("component.model_builder.auto_build")
                    : childErrorsText}
                </span>
              </div>
            ) : (
              <DecafButton
                className="self-start"
                disabled={!canBuild}
                onClick={buildModel}
              >
                <DecafIcon name="ti-tool" size={16} />
                <span className="ml-1">
                  {canBuild || !hasProperties
                    ? translate("component.model_builder.build_model")
                    : childErrorsText}
                </span>
              </DecafButton>
            )}

            {buildError ? (
              <div className={theme_.error} role="alert">
                <DecafIcon name="ti-alert-circle" size={16} />
                <span>{buildError}</span>
              </div>
            ) : null}

            {buildInfo && !buildError ? (
              <div className={theme_.success}>
                <DecafIcon name="ti-circle-check" size={16} />
                <span>
                  {translate("component.model_builder.built_info", {
                    name: buildInfo.name,
                    count: buildInfo.count,
                  })}{" "}
                  <code>{buildInfo.props}</code>
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Preview Panel */}
        {preview ? (
          <div className={theme_.preview}>
            <div className={theme_.previewHeader}>
              <h2 className={theme_.title}>
                {translate("component.model_builder.live_preview")}
              </h2>
              {builtModel ? (
                <span className={theme_.previewModelName}>
                  {builtModel.constructor.name}
                </span>
              ) : null}
            </div>

            <div className={theme_.previewBody}>
              {builtModel ? (
                <DecafRenderer
                  model={builtModel}
                  operation={OperationKeys.CREATE}
                  globals={{ operation: OperationKeys.CREATE }}
                />
              ) : (
                <div className={theme_.empty}>
                  <DecafIcon
                    name="ti-eye"
                    className="text-gray-500 dark:text-gray-400"
                  />
                  <p className={theme_.emptyText}>
                    {translate("component.model_builder.preview_empty")}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </ModelBuilderParentContext.Provider>
  );
}
