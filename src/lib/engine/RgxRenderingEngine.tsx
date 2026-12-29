import React from "react";
import type { ComponentType } from "react";
import { Metadata, type Constructor } from "@decaf-ts/decoration";
import { InternalError, OperationKeys } from "@decaf-ts/db-decorators";
import { Model } from "@decaf-ts/decorator-validation";
import type {
  DecafComponent,
  DecafSpinnerOptions,
  DecafToastOptions,
  FieldDefinition,
  FieldProperties,
  IDecafModal,
  IDecafRouter,
  IDecafSpinner,
  IDecafToast,
  ResolvedFieldDefinition,
  UIFunctionLike,
} from "@decaf-ts/ui-decorators";
import { RenderingEngine, UIKeys, getUIAttributeKey } from "@decaf-ts/ui-decorators";
import {
  RgxComponentRegistry,
  type IRgxComponentEntry,
  type IRgxRegisterComponentOptions,
} from "./ComponentRegistry.js";
import { ControlFieldProps } from "./types.js";
import { RgxFormService } from "./RgxFormService.js";
import type { RgxFormParent } from "./form-controls.js";
import { ReactEngineKeys } from "./constants.js";
import {
  HIDDEN_ON_KEY,
  RenderTree,
  RgxRenderNode,
  RgxRenderSession,
} from "./render-tree.js";
import type {
  IRgxItemDefinition,
  IRgxModelSupport,
  IRgxNode,
  IRgxRenderRequest,
  IRgxRenderResult,
  IRgxRenderSession,
} from "./interfaces.js";
import { KeyValue, MapperEntry, ReactFieldDefinition } from "./types.js";
import {
  modelConstructorOf,
  uiDecorationOf,
  uiListModelOf,
  uiModelOf,
  uiPropertiesOf,
} from "./decoration-readers.js";
import type { RgxModalProps } from "../components/modal/RgxModal.js";
import { presentRgxModal } from "../components/modal/RgxModal.js";
import { defaultRouterService } from "../services/RgxRouterService.js";
import { getRgxToast } from "../utils/RgxToast.js";
import { getRgxSpinner } from "../utils/RgxSpinner.js";

function presentModalBridge(props: RgxModalProps): IDecafModal {
  let handle: ReturnType<typeof presentRgxModal>;
  const ensurePresented = () => {
    if (!handle) handle = presentRgxModal({ ...props, isOpen: true });
    return handle;
  };
  const bridge: Record<string, unknown> = {
    isOpen: true,
    title: props.title,
    tag: props.tag,
    options: props.options,
    globals: props.globals,
    inlineContent: props.inlineContent,
    inlineContentPosition: props.inlineContentPosition ?? "bottom",
    fullscreen: props.fullscreen ?? false,
    expandable: props.expandable ?? false,
    borders: props.borders ?? true,
    lightBox: props.lightBox ?? false,
    headerTransparent: props.headerTransparent ?? false,
    headerBackground: props.headerBackground ?? "transparent",
    showHeader: props.showHeader ?? true,
    showCloseButton: props.showCloseButton ?? true,
    expanded: false,
    iconColor: "",
    willDismissEvent: { emit: () => undefined },
    ngOnInit: async () => undefined,
    prepare: async () => undefined,
    parseInlineContent: () => undefined,
    create: async () => {
      ensurePresented();
      return bridge;
    },
    present: async () => {
      ensurePresented();
    },
    handleEvent: async () => undefined,
    handleWillDismiss: async () => ({}),
    handleExpandToggle: () => undefined,
    cancel: async () => {
      ensurePresented()?.dismiss("cancel");
    },
    confirm: async (event?: unknown) => {
      ensurePresented()?.dismiss("confirm", event);
    },
  };
  return bridge as unknown as IDecafModal;
}

function generateRendererId() {
  return Math.random().toString(36).replace(".", "");
}

/**
 * @description React implementation of the decaf rendering engine.
 * @summary Translates decaf field definitions into React elements by resolving
 * components from {@link RgxComponentRegistry} and wiring each field to an
 * {@link RgxFormService} instance. Nested field definitions are rendered
 * recursively, inheriting the parent renderer identifier.
 * @memberOf module:for-react
 */
export class RgxRenderingEngine extends RenderingEngine<
  FieldProperties,
  React.ReactNode
> {
  /**
   * @description Props key holding the `@hideOn` operations stamped by `toFieldDefinition`.
   * @summary Engine-internal: read only by the legacy readonly rule; never an authored prop.
   */
  static readonly HIDDEN_ON_KEY = HIDDEN_ON_KEY;

  /** @description Fixed selector used when a model declares list mode. */
  static readonly LIST_CONTAINER_TAG = "ngx-decaf-list";

  /** @description Fallback form renderer for CRUD operations on list-only models. */
  static readonly FORM_FALLBACK_TAG = "ngx-decaf-crud-form";

  /** @description Cached list item metadata keyed by decorated model class. */
  private static readonly listItemMetadata = new WeakMap<
    Constructor<Model>,
    IRgxItemDefinition
  >();

  /**
   * @description Reads the fixed operation declared in a model's `@uimodel` decoration.
   * @param {Model | Constructor<Model> | string} model - Model instance, constructor or registered name.
   * @return {string | undefined} The fixed operation, or `undefined` when none is declared.
   */
  static getDecoratedOperation(
    model: Model | Constructor<Model> | string
  ): string | undefined {
    const ctor = modelConstructorOf(model);
    if (!ctor) return undefined;
    try {
      return uiModelOf(ctor)?.props?.["operation"] as string | undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * @description Resolves the registered name of a model source.
   * @param {Model | Constructor<unknown> | string} model - Model instance, constructor or registered name.
   * @return {string | undefined} Resolved model name, or `undefined` for an unsupported source.
   */
  static modelNameOf(
    model: Model | Constructor<unknown> | string
  ): string | undefined {
    if (typeof model === "string") return model;
    if (typeof model === "function") return model.name;
    return modelConstructorOf(model)?.name;
  }

  /**
   * @description Resolves whether a model declares form and list rendering support.
   * @param {Model | Constructor<Model> | string} model - Model instance, constructor or registered name.
   * @return {IRgxModelSupport | undefined} Decoration support, or undefined when unreadable.
   */
  static modelSupport(
    model: Model | Constructor<Model> | string
  ): IRgxModelSupport | undefined {
    const ctor = modelConstructorOf(model);
    if (!ctor) return undefined;
    try {
      return { form: !!uiModelOf(ctor), list: !!uiListModelOf(ctor) };
    } catch {
      return undefined;
    }
  }

  /**
   * @description Resolves the operation for a model source.
   * @summary An explicit operation wins. Form-only models default to CREATE; models with
   * a list decoration and unknown models retain the supplied operation unchanged.
   * @param {Model | Constructor<Model> | string | undefined} model - Model instance, constructor or registered name.
   * @param {string} [operation] - Explicit operation, when supplied.
   * @return {string | undefined} The effective operation.
   */
  static resolveOperation(
    model: Model | Constructor<Model> | string | undefined,
    operation?: string
  ): string | undefined {
    if (operation || !model) return operation;
    const support = RgxRenderingEngine.modelSupport(model);
    return support?.form && !support.list ? OperationKeys.CREATE : operation;
  }

  /**
   * @description Resolves the list item tag and mapper declared by a model's decorations.
   * @summary Reads list metadata only in the engine and caches it per constructor.
   * Returned objects and mapper records are copies so callers cannot mutate cached data.
   * @param {Model | Constructor<Model> | string} model - Model instance, registered name or constructor.
   * @return {IRgxItemDefinition | undefined} Item metadata, or undefined when the model is unresolved.
   */
  static toItemDefinition(
    model: Model | Constructor<Model> | string
  ): IRgxItemDefinition | undefined {
    const ctor = modelConstructorOf(model);
    if (!ctor) return undefined;
    let metadata = RgxRenderingEngine.listItemMetadata.get(ctor);
    if (!metadata) {
      const listModel = uiListModelOf(ctor);
      const tag = listModel?.item?.tag ?? "ngx-decaf-list-item";
      const mapper: Record<string, MapperEntry> = {};
      for (const key of uiPropertiesOf(ctor)) {
        const listProp = uiDecorationOf(ctor, key)[UIKeys.UILISTPROP] as
          | {
              name?: string;
              props?: {
                sequence?: number | string;
                valueParserFn?: UIFunctionLike;
              };
            }
          | undefined;
        if (!listProp?.name) continue;
        const props = listProp.props ?? {};
        const valueParserFn =
          typeof props.valueParserFn === "function"
            ? props.valueParserFn
            : undefined;
        if (
          valueParserFn ||
          (props.sequence !== undefined && listProp.name === key)
        ) {
          mapper[listProp.name] = {
            ...(listProp.name !== key ? { property: key } : {}),
            ...(props.sequence !== undefined
              ? { sequence: props.sequence }
              : {}),
            ...(valueParserFn ? { valueParserFn } : {}),
          };
        } else {
          mapper[listProp.name] = key;
        }
      }
      metadata = { tag, mapper };
      RgxRenderingEngine.listItemMetadata.set(ctor, metadata);
    }
    const mapper = Object.entries(metadata.mapper).reduce<
      Record<string, MapperEntry>
    >((copy, [key, entry]) => {
      copy[key] = typeof entry === "string" ? entry : { ...entry };
      return copy;
    }, {});
    return { tag: metadata.tag, mapper };
  }

  /**
   * @description Resolves the component selected for a model-backed source.
   * @summary An explicit tag wins; otherwise CRUD operations select the model's `@uimodel`
   * tag (or the fallback form for list-only models), and list mode selects the fixed list
   * container for models with `@uilistmodel`.
   * @param {Model | Constructor<Model>} model - Model instance or constructor.
   * @param {Object} [opts] - Selection options.
   * @param {string | ComponentType} [opts.explicitTag] - Explicit tag, with highest precedence.
   * @param {string} [opts.operation] - CRUD operation, when active.
   * @return {string | ComponentType | undefined} Selected tag or component type, or `undefined`.
   */
  static resolveModelComponent(
    model: Model | Constructor<Model>,
    opts: {
      explicitTag?: string | ComponentType;
      operation?: string;
    } = {}
  ): string | ComponentType | undefined {
    if (opts.explicitTag) return opts.explicitTag;
    const ctor = modelConstructorOf(model);
    if (!ctor) return undefined;
    const support = RgxRenderingEngine.modelSupport(ctor);
    if (!support) return undefined;
    const tag = uiModelOf(ctor)?.tag;
    if (opts.operation && (tag || (support.list && !support.form))) {
      return tag ?? RgxRenderingEngine.FORM_FALLBACK_TAG;
    }
    if (support.list) return RgxRenderingEngine.LIST_CONTAINER_TAG;
    return tag;
  }

  /**
   * @description Registers a component under a tag.
   * @summary Refuses a different component under a tag in use unless `override` is true.
   * @param {string} tag - Component tag (the for-angular selector).
   * @param {ComponentType} component - React component implementation.
   * @param {IRgxRegisterComponentOptions} [options] - Kind and override flags.
   * @throws {InternalError} When a different component is already registered under the tag.
   */
  static registerComponent(
    tag: string,
    component: ComponentType,
    options: IRgxRegisterComponentOptions = {}
  ): void {
    RgxComponentRegistry.registerStrict(tag, component, options);
  }

  /**
   * @description Returns every registered component entry, or the one under a tag.
   * @param {string} [tag] - Tag whose registered entry should be returned.
   * @return {IRgxComponentEntry[] | IRgxComponentEntry} Snapshot or matching entry.
   * @throws {InternalError} When no component is registered under the tag.
   */
  static components(): IRgxComponentEntry[];
  static components(tag: string): IRgxComponentEntry;
  static components(
    tag?: string
  ): IRgxComponentEntry[] | IRgxComponentEntry {
    if (tag === undefined) return RgxComponentRegistry.entries();
    return RgxComponentRegistry.entry(tag);
  }

  /**
   * @description Creates a rendering engine bound to the React engine flavour.
   * @summary Registers the engine under {@link ReactEngineKeys.FLAVOUR} so the
   * ui-decorators runtime can resolve it for React rendering.
   */
  constructor() {
    super(ReactEngineKeys.FLAVOUR);
  }

  /**
   * @description Returns the field definition generated from a model's decorators.
   * @param {Model} model - Model to inspect.
   * @param {Record<string, unknown>} globalProps - Global props merged into the definition.
   * @return {ResolvedFieldDefinition<FieldProperties>} The field definition.
   */
  getDecorators(
    model: Model,
    globalProps: Record<string, unknown>
  ): ResolvedFieldDefinition<FieldProperties> {
    return this.toFieldDefinition(this.definitionModel(model), globalProps);
  }

  /**
   * @description Builds the field definition and stamps the `@hideOn` operations of each child.
   * @param {M} model - Model being converted.
   * @param {Record<string, unknown>} [globalProps] - Global props.
   * @param {boolean} [generateId] - Whether ui-decorators generates ids.
   * @return {ResolvedFieldDefinition<FieldProperties>} The resolved definition.
   * @protected
   */
  protected override toFieldDefinition<M extends Model>(
    model: M,
    globalProps?: Record<string, unknown>,
    generateId?: boolean
  ): ResolvedFieldDefinition<FieldProperties> {
    const definition = super.toFieldDefinition(
      model,
      globalProps,
      generateId
    );
    const owner = (model as Model | undefined)?.constructor as
      | Constructor<Model>
      | undefined;
    if (!owner) return definition;
    for (const child of definition.children ?? []) {
      const childProps = child.props as unknown as KeyValue;
      const name = childProps?.["name"];
      if (typeof name !== "string" || !name) continue;
      const operations = Metadata.get(
        owner,
        getUIAttributeKey(name, UIKeys.HIDDEN)
      );
      if (Array.isArray(operations) && operations.length)
        child.props = {
          ...child.props,
          [RgxRenderingEngine.HIDDEN_ON_KEY]: [...operations],
        } as unknown as typeof child.props;
    }
    return definition;
  }

  /**
   * @description Creates the model view used to derive a decorated field definition.
   * @summary Array-valued `@uichild` properties hold fieldset data, not a child schema.
   * @param {Model} model - Model whose decorated definition is requested.
   * @return {Model} Original model, or a shallow view with collection-valued child data omitted.
   */
  private definitionModel(
    model: Model,
    collectionChildValues?: KeyValue
  ): Model {
    let definitionModel = model;
    const owner = model.constructor as Constructor<Model>;
    for (const key of uiPropertiesOf(owner)) {
      const decorations = uiDecorationOf(owner, key);
      if (!(UIKeys.CHILD in decorations) || !Array.isArray((model as unknown as KeyValue)[key]))
        continue;
      if (collectionChildValues)
        collectionChildValues[key] = (model as unknown as KeyValue)[key];
      if (definitionModel === model) {
        definitionModel = Object.assign(
          Object.create(Object.getPrototypeOf(model)),
          model
        ) as Model;
      }
      (definitionModel as unknown as KeyValue)[key] = undefined;
    }
    return definitionModel;
  }

  /**
   * @description Normalizes a render request into a session and a pure node tree.
   * @summary Resolves the source, applies the selection and operation rules and builds the
   * root node. Throws `InternalError` for a request that cannot be resolved, before any
   * session is mounted.
   * @param {IRgxRenderRequest} request - The normalized render request.
   * @return {IRgxRenderResult} The session, its root node and the form store
   * created or supplied for the render.
   * @throws {InternalError} When the request is invalid or no component can be resolved.
   */
  renderRequest(request: IRgxRenderRequest): IRgxRenderResult {
    if (!request || !request.source)
      throw new InternalError("Render request received no source.");
    const source = request.source;
    const globals = (request.globals ?? {}) as KeyValue;
    if (source.kind === "model") {
      if (!source.model)
        throw new InternalError(
          "Render request received an empty model source."
        );
      const ctor = modelConstructorOf(source.model);
      if (!ctor)
        throw new InternalError(
          `No registered model found for ${String(source.model)}`
        );
      const model =
        typeof source.model === "string"
          ? (new ctor() as Model)
          : typeof source.model === "function"
            ? (new (source.model as Constructor<Model>)() as Model)
            : source.model;
      const explicit =
        request.operation ??
        (globals["operation"] as string | undefined);
      const operation = RgxRenderingEngine.resolveOperation(model, explicit);
      const resolvedTag = RgxRenderingEngine.resolveModelComponent(model, {
        explicitTag: request.tag,
        operation,
      });
      if (!resolvedTag)
        throw new InternalError(
          `No component could be resolved for model ${RgxRenderingEngine.modelNameOf(model) ?? "model"}`
        );
      const { tag, kind } = this.resolveEntry(resolvedTag);
      const collectionChildValues: KeyValue = {};
      const definitionModel = this.definitionModel(model, collectionChildValues);
      const gateGlobals: KeyValue = {};
      for (const key of ["operation", "namespace", "namespaces", "evaluateFlag"])
        if (key in globals) gateGlobals[key] = globals[key];
      if (operation !== undefined) gateGlobals["operation"] = operation;
      const definition = this.toFieldDefinition(
        definitionModel,
        gateGlobals,
        false
      );
      for (const [key, value] of Object.entries(collectionChildValues)) {
        const child = (definition.children ?? []).find(
          (candidate) =>
            ((candidate.props as unknown) as KeyValue | undefined)?.["name"] === key ||
            ((candidate.props as unknown) as KeyValue | undefined)?.["childOf"] === key
        );
        if (!child) continue;
        const childModel = Array.isArray(value)
          ? value.find((entry) => entry instanceof Model)
          : undefined;
        const mapper = childModel
          ? RgxRenderingEngine.toItemDefinition(childModel)?.mapper
          : undefined;
        child.props = {
          ...((child.props as unknown) as KeyValue),
          _data: value,
          ...(mapper ? { mapper } : {}),
        } as unknown as typeof child.props;
      }
      const rootProps: KeyValue = {
        ...(((definition.props as unknown) as KeyValue | undefined) ?? {}),
        ...globals,
      };
      if (operation !== undefined) rootProps["operation"] = operation;
      const decoratedHandlers = ((definition.props as unknown) as KeyValue | undefined)?.[
        "handlers"
      ] as KeyValue | undefined;
      if (request.handlers && Object.keys(request.handlers).length > 0) {
        rootProps["handlers"] = {
          ...(decoratedHandlers ?? {}),
          ...request.handlers,
        };
      } else if (decoratedHandlers) {
        rootProps["handlers"] = { ...decoratedHandlers };
      }
      const session = new RgxRenderSession(request.sink, {
        operation,
        model,
        globals,
        baseId: request.id,
      });
      if (request.parentForm !== undefined)
        session.formGroup = request.parentForm as RgxFormParent;
      const tree = new RenderTree(session);
      const root = tree.build(
        definition as unknown as ReactFieldDefinition,
        {
          isRoot: true,
          id: request.id,
          propsOverride: rootProps,
          tagOverride: tag,
          kindOverride: kind,
          componentOverride:
            typeof resolvedTag === "string"
              ? undefined
              : (resolvedTag as ComponentType),
        }
      );
      session.root = root;
      return { session, root, formGroup: session.formGroup };
    }
    if (!source.component)
      throw new InternalError(
        "Render request received an empty component source."
      );
    const { tag, kind } = this.resolveEntry(source.component);
    const props: KeyValue = {
      ...globals,
      ...(source.props ?? {}),
    };
    const operation =
      request.operation ??
      (globals["operation"] as string | undefined);
    if (props["operation"] === undefined && operation !== undefined)
      props["operation"] = operation;
    const sourceHandlers = (source.props as KeyValue | undefined)?.[
      "handlers"
    ] as KeyValue | undefined;
    if (request.handlers && Object.keys(request.handlers).length > 0) {
      props["handlers"] = {
        ...(sourceHandlers ?? {}),
        ...request.handlers,
      };
    }
    const session = new RgxRenderSession(request.sink, {
      operation,
      globals,
      baseId: request.id,
    });
    if (request.parentForm !== undefined)
      session.formGroup = request.parentForm as RgxFormParent;
    const tree = new RenderTree(session);
    const definition = {
      tag,
      props,
      children: source.children,
    } as unknown as ReactFieldDefinition;
    const root = tree.build(definition, {
      isRoot: true,
      id: request.id,
      tagOverride: tag,
      kindOverride: kind,
      componentOverride:
        typeof source.component === "string"
          ? undefined
          : (source.component as ComponentType),
      propsOverride: props,
    });
    session.root = root;
    return { session, root, formGroup: session.formGroup };
  }

  /**
   * @description Builds a node for a definition added while a tree is open.
   * @summary The new node follows the same tree rules as the request tree, inheriting the
   * session operation and context globals. It joins `session.nodes` only while its view is mounted.
   * @param {ReactFieldDefinition} definition - Child definition to add.
   * @param {Object} ctx - Owning session and optional parent node.
   * @param {IRgxRenderSession} ctx.session - Session that owns the tree.
   * @param {IRgxNode} [ctx.parent] - Parent node the definition attaches under.
   * @return {IRgxNode | undefined} The created node, or `undefined` when the tree rules omit it.
   * @throws {InternalError} When the supplied session was not created by the engine.
   */
  renderNode(
    definition: ReactFieldDefinition,
    ctx: { session: IRgxRenderSession; parent?: IRgxNode }
  ): IRgxNode | undefined {
    if (!ctx || !(ctx.session instanceof RgxRenderSession))
      throw new InternalError(
        "renderNode requires a session created by renderRequest."
      );
    const session = ctx.session as RgxRenderSession;
    const parent = ctx.parent as RgxRenderNode | undefined;
    const tree = new RenderTree(session);
    return tree.build(definition, {
      parent,
      isRoot: !parent,
      track: !session.mounted,
    });
  }

  /**
   * @description Resolves the tag and kind of a component source or explicit tag.
   * @param {string | ComponentType} source - Registered tag or component type.
   * @return {{ tag: string; kind: "field" | "display" }} Resolved tag and kind.
   * @throws {InternalError} When a string tag is not registered.
   */
  private resolveEntry(source: string | ComponentType): {
    tag: string;
    kind: "field" | "display";
  } {
    if (typeof source !== "string") {
      const entry = RgxComponentRegistry.entries().find(
        (candidate) => candidate.component === source
      );
      return {
        tag:
          entry?.tag ??
          source.displayName ??
          source.name ??
          "component",
        kind: entry?.kind ?? "display",
      };
    }
    const entry = RgxRenderingEngine.components(source);
    return { tag: entry.tag, kind: entry.kind };
  }

  /**
   * @description Marks the engine as initialized.
   * @summary Idempotent lifecycle hook; subsequent calls return immediately
   * once the engine has been initialized.
   * @returns {Promise<void>} Resolves when the engine is ready for use.
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
  }

  override router(): IDecafRouter {
    return defaultRouterService as unknown as IDecafRouter;
  }

  override async getToast(options: DecafToastOptions): Promise<IDecafToast> {
    const toast = getRgxToast(options);
    return {
      options,
      error: (message: string) => toast.error(message),
      warn: (message: string) => toast.warn(message),
      success: async (message: string) => {
        await toast.success(message);
      },
      show: async (message: string, overrides?: DecafToastOptions) => {
        await toast.show(message, overrides);
      },
      create: async (overrides: DecafToastOptions) => {
        await toast.show(overrides.message, overrides);
        return {};
      },
    };
  }

  override async getSpinner(
    options: DecafSpinnerOptions
  ): Promise<IDecafSpinner> {
    const spinner = getRgxSpinner(options);
    return {
      isVisible: () => spinner.isVisible(),
      show: async (message, overrides) =>
        spinner.show(message, overrides),
      update: async (message, isProgressUpdate) =>
        spinner.update(message, isProgressUpdate),
      remove: async () => spinner.remove(),
      getOptions: async (overrides, message) =>
        spinner.getOptions(overrides, message),
      getMessage: async () => spinner.getMessage(),
    };
  }

  override async getModal<C extends DecafComponent<Model>>(
    component: Partial<C>
  ): Promise<IDecafModal> {
    return presentModalBridge(component as unknown as RgxModalProps);
  }

  private renderChildren(
    children: FieldDefinition<ControlFieldProps>[] | undefined,
    parentRendererId: string,
    inheritedHidden: boolean = false
  ) {
    if (!children?.length) return null;
    return children.map((child) => {
      const childRendererId =
        child.rendererId ??
        RgxFormService.mountFormIdPath(parentRendererId, child.props.childOf);
      return this.renderFieldDefinition(
        {
          ...child,
          rendererId: childRendererId,
        },
        inheritedHidden
      );
    });
  }

  /**
   * @description Renders a single field definition.
   * @summary Delegates to {@link RgxRenderingEngine#renderFieldDefinition} so
   * callers can use the generic engine API to produce React output.
   * @param {FieldDefinition<ControlFieldProps>} def - Field definition to render.
   * @param {boolean} [inheritedHidden=false] - Whether an ancestor was hidden by a boolean `hidden` flag; passed through to {@link RgxRenderingEngine#renderFieldDefinition}.
   * @returns {React.ReactNode} The rendered React node, or `null` when the tag
   * is unregistered.
   */
  fromFieldDefinition(
    def: FieldDefinition<ControlFieldProps>,
    inheritedHidden: boolean = false
  ): React.ReactNode {
    return this.renderFieldDefinition(def, inheritedHidden);
  }

  /**
   * @description Renders a field definition and registers it with its form service.
   * @summary Resolves the target component, attaches a form provider and
   * control metadata, and recursively renders any child definitions. Returns
   * `null` when no component is registered for the definition's tag.
   * @param {FieldDefinition<ControlFieldProps>} def - Field definition to render.
   * @param {boolean} [inheritedHidden=false] - Whether an ancestor was hidden by
   * a boolean `hidden` flag; descendants inherit it for form participation.
   * @returns {React.ReactNode} The rendered React element or `null`.
   */
  renderFieldDefinition(
    def: FieldDefinition<ControlFieldProps>,
    inheritedHidden: boolean = false
  ): React.ReactNode {
    if ((def as { renderSatisfied?: boolean }).renderSatisfied === false)
      return null;
    const rendererId = def.rendererId || generateRendererId();
    const form = RgxFormService.get(rendererId);
    const propsFromDef = { ...(def.props || {}) } as KeyValue;
    const definitionChildren =
      (propsFromDef[
        ReactEngineKeys.CHILDREN_DEFINITIONS
      ] as FieldDefinition<ControlFieldProps>[]) ||
      (propsFromDef[
        ReactEngineKeys.CHILDREN
      ] as FieldDefinition<ControlFieldProps>[]) ||
      (def.children as FieldDefinition<ControlFieldProps>[]) ||
      [];
    delete propsFromDef[ReactEngineKeys.CHILDREN];
    delete propsFromDef[RgxRenderingEngine.HIDDEN_ON_KEY];
    let componentProps: ControlFieldProps = {
      ...(propsFromDef as ControlFieldProps),
      formProvider: form,
      childrenDefinitions: definitionChildren,
    };

    // Contract v2: the engine resolved visibility once into
    // `props.visibility.hidden` and never emits the authored `hidden` input or
    // a per-render gate union. Read that single boolean here.
    const defProps = (def.props || {}) as Partial<
      import("@decaf-ts/ui-decorators").FieldProperties
    >;
    const includeHidden = defProps.includeHidden === true;
    const ownHidden = defProps.visibility?.hidden === true;
    // A hidden ancestor (or this node) keeps the subtree visually hidden; the
    // `includeHidden` opt-in only restores form participation, it does not
    // reveal the field.
    const visualHidden = inheritedHidden || ownHidden;
    // Option B: hidden-but-rendered definitions stay in the tree but do not
    // register a form control unless the explicit `includeHidden` opt-in is set.
    const definitionHidden = !includeHidden && visualHidden;
    if (definitionHidden) {
      form.registerHiddenControl(defProps.path || defProps.name);
    } else {
      form.clearHiddenControl(defProps.path || defProps.name);
    }

    if (
      !definitionHidden &&
      (componentProps.path || componentProps.name)
    ) {
      componentProps = form.addFormControl(componentProps);
    }

    const Component = RgxComponentRegistry.get(def.tag);
    if (!Component) {
      console.warn(`Component ${def.tag} not found on registry`);
      return null;
    }

    const children = this.renderChildren(
      def.children as FieldDefinition<ControlFieldProps>[],
      rendererId,
      definitionHidden
    );
    const key = [
      rendererId,
      componentProps.path || componentProps.name || def.tag,
    ].join(".");

    const rendered = (
      <Component key={key} {...componentProps}>
        {children}
      </Component>
    );

    if (visualHidden)
      return (
        <div key={`${key}.hidden`} hidden>
          {rendered}
        </div>
      );

    return rendered;
  }

  /**
   * @description Converts a model into a field definition and renders it.
   * @summary Builds the definition through the inherited `toFieldDefinition`
   * helper, merging optional global props, then renders the resulting tree.
   * @param {Model} model - Model instance to render.
   * @param {Record<string, unknown>} [globalProps] - Optional props applied to
   * the generated definition.
   * @returns {React.ReactNode} The rendered React node for the model.
   */
  render<M extends Model>(
    model: M,
    globalProps: Record<string, unknown> = {}
  ): React.ReactNode {
    const def = this.toFieldDefinition(
      model,
      globalProps
    ) as unknown as FieldDefinition<ControlFieldProps>;
    return this.renderFieldDefinition(def);
  }
}

let rgxEngine: RgxRenderingEngine | undefined;

/**
 * @description Returns the shared rendering engine instance.
 * @summary Lazily creates a singleton {@link RgxRenderingEngine} on first use
 * and returns the same instance on subsequent calls.
 * @returns {RgxRenderingEngine} The process-wide rendering engine.
 * @memberOf module:for-react
 */
export function getRgxRenderingEngine(): RgxRenderingEngine {
  if (!rgxEngine) {
    rgxEngine = new RgxRenderingEngine();
  }
  return rgxEngine;
}
