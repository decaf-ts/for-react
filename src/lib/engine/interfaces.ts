import type { OrderDirection } from "@decaf-ts/core";
import type { CrudOperations } from "@decaf-ts/db-decorators";
import type { Constructor } from "@decaf-ts/decoration";
import type { FieldProperties, IPagedComponentProperties, CrudOperationKeys } from "@decaf-ts/ui-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { ComponentType, ReactNode } from "react";
import type { RgxComponentKind } from "./ComponentRegistry.js";
import type { CallbackRegistry } from "./callback-registry.js";
import type {
  RgxFormControl,
  RgxFormParent,
} from "./form-controls.js";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type {
  FieldUpdateMode,
  FormServiceControl,
  HandlerLike,
  KeyValue,
  MapperEntry,
  ReactFieldDefinition,
  StringOrBoolean,
} from "./types.js";
import type { TooltipColor } from "../shared/types.js";

/**
 * @description Marker for outputs that are rendered by a specific renderer.
 * @summary Carries the renderer identifier so the engine can route the output
 * to the correct React renderer instance.
 * @memberOf module:for-react
 */
export interface IRenderedModel {
  rendererId?: string;
}

/**
 * @description Base properties shared by all renderable components.
 * @summary Merges decaf field metadata and paged-component options with the
 * model binding and tag used by the React rendering engine.
 * @memberOf module:for-react
 */
export interface IComponentProperties extends FieldProperties, IPagedComponentProperties {
  model?: Model | string;
  props?: FieldProperties;
  tag?: string;
}

/**
 * @description Component properties specific to form fields.
 * @summary Adds the validation update mode, the owning form identifier, the
 * CRUD operation, the nested-model marker and the assigned form control/group
 * to {@link IComponentProperties}.
 * @memberOf module:for-react
 */
export interface IFormComponentProperties extends IComponentProperties {
  updateMode?: FieldUpdateMode;
  updateOn?: FieldUpdateMode;
  formId?: string;
  operation?: CrudOperationKeys;
  isModel?: boolean;
  formControl?: RgxFormControl;
  formGroup?: RgxFormParent;
  pk?: string;
}

/**
 * @description Declarative description of a component subtree.
 * @summary Names the component to render, its inputs and any nested child
 * configurations, allowing the engine to build a render tree from data.
 * @memberOf module:for-react
 */
export interface IComponentConfig {
  component: string;
  inputs: IComponentProperties;
  children?: IComponentConfig[];
}

/**
 * @description A fieldset tab or step entry.
 * @summary Describes the ordering, title and optional help text of a grouped
 * section within a form.
 * @memberOf module:for-react
 */
export interface IFieldSetItem {
  index: number;
  title: string;
  description?: string;
}

/**
 * @description Payload emitted when a fieldset group is validated.
 * @summary Reports the group's values and whether the group currently passes
 * validation.
 * @memberOf module:for-react
 */
export interface IFieldSetValidationEvent {
  formGroup: KeyValue;
  value: unknown;
  isValid: boolean;
}

/**
 * @description A single clause of a filter query.
 * @summary Pairs an optional attribute index and comparison condition with the
 * value to match.
 * @memberOf module:for-react
 */
export interface IFilterQueryItem {
  index?: string;
  condition?: string;
  value?: string;
}

/**
 * @description Sort instruction for a list query.
 * @summary Names the attribute to sort by and the direction to apply.
 * @memberOf module:for-react
 */
export interface ISortObject {
  value: string;
  direction: OrderDirection;
}

/**
 * @description Structured filter and sort description.
 * @summary Bundles an optional list of filter clauses with the sort to apply,
 * as used by list and table components.
 * @memberOf module:for-react
 */
export interface IFilterQuery {
  query: IFilterQueryItem[] | undefined;
  sort: ISortObject;
}

/**
 * @description A node emitted by the dynamic component renderer.
 * @summary Describes a component to mount, its inputs, children and form
 * binding so dynamic output can be rendered recursively.
 * @memberOf module:for-react
 */
export interface ReactDynamicOutput {
  component?: ComponentType<any>;
  rendererId?: string;
  inputs?: Record<string, unknown>;
  children?: ReactDynamicOutput[];
  formId?: string;
  projectable?: boolean;
}

/**
 * @description Option rendered by a select or choice input.
 * @summary Pairs display text with the submitted value and optional styling or
 * disabled state.
 * @memberOf module:for-react
 */
export interface InputOption {
  text: string;
  value: string | number;
  disabled?: StringOrBoolean;
  className?: string;
  icon?: string;
}

/**
 * @description Payload emitted when a list component refreshes.
 * @summary Carries the records that should be rendered by the list.
 * @memberOf module:for-react
 */
export interface IListComponentRefreshEvent {
  data: KeyValue[];
}

/**
 * @description Custom list-item event.
 * @summary Extends the base event with the triggered action and the primary key
 * of the affected record.
 * @memberOf module:for-react
 */
export interface ListItemCustomEvent extends IBaseCustomEvent {
  action: string;
  pk?: string;
}

/**
 * @description Common shape for all engine custom events.
 * @summary Records the event name plus optional component, payload and DOM
 * target so handlers can dispatch and route events uniformly.
 * @memberOf module:for-react
 */
export interface IBaseCustomEvent {
  name: string;
  component?: string;
  data?: unknown;
  target?: EventTarget | null;
}

/**
 * @description Event reporting the outcome of a model page action.
 * @summary Extends the base event with a success flag and an optional message
 * for display to the user.
 * @memberOf module:for-react
 */
export interface IModelPageCustomEvent extends IBaseCustomEvent {
  success: boolean;
  message?: string;
}

/**
 * @description Prefix and suffix configuration for i18n resources.
 * @summary Defines how translation resource keys are composed for a feature.
 * @memberOf module:for-react
 */
export interface I18nResourceConfig {
  prefix: string;
  suffix: string;
}

/**
 * @description i18n token describing a translation resource set.
 * @summary Lists the resource key configurations and whether the suffix is
 * versioned.
 * @memberOf module:for-react
 */
export interface I18nToken {
  resources: I18nResourceConfig[];
  versionedSuffix: boolean;
}

/**
 * @description Event emitted by a CRUD form.
 * @summary Extends the base event with optional action handlers supplied by the
 * form.
 * @memberOf module:for-react
 */
export interface ICrudFormEvent extends IBaseCustomEvent {
  handlers?: Record<string, unknown>;
  role?: CrudOperations;
  handler?: UIFunctionLike;
  modelId?: string | number;
}

/**
 * @description Event emitted when a list paginator changes page.
 * @summary Carries the target page and the navigation direction.
 * @memberOf module:for-react
 */
export interface IPaginationCustomEvent extends IBaseCustomEvent {
  data: {
    page: number;
    direction: "next" | "previous";
  };
}

/**
 * @description Entry in a navigation menu.
 * @summary Describes the label, optional title, link, icon and accent colour of
 * a menu item.
 * @memberOf module:for-react
 */
export interface IMenuItem {
  label: string;
  title?: string;
  url?: string;
  icon?: string;
  color?: string;
}

/**
 * @description Payload emitted when a reactive form is submitted.
 * @summary Carries the submitted form data.
 * @memberOf module:for-react
 */
export interface IFormReactiveSubmitEvent {
  data: Record<string, unknown>;
}

/**
 * @description Configuration of CRUD form action buttons.
 * @summary Defines the submit button and an optional clear button, including
 * their icons, icon placement and labels.
 * @memberOf module:for-react
 */
export interface ICrudFormOptions {
  buttons: {
    submit: {
      icon?: string;
      iconSlot?: "start" | "end";
      text?: string;
    };
    clear?: {
      icon?: string;
      iconSlot?: "start" | "end";
      text?: string;
    };
  };
}

/**
 * @description Copy and behaviour shown when a list has no items.
 * @summary Provides the empty-state title, subtitle, optional call-to-action
 * button and its link and icon.
 * @memberOf module:for-react
 */
export interface IListEmptyOptions {
  title: string;
  subtitle: string;
  showButton: boolean;
  buttonText: string;
  link: string;
  icon: string;
}

/**
 * @description Payload describing a window resize.
 * @summary Carries the new viewport width and height.
 * @memberOf module:for-react
 */
export interface IWindowResizeEvent {
  width: number;
  height: number;
}

/**
 * @description Describes a failed file upload.
 * @summary Pairs the file name and optional size with the error that caused the
 * failure.
 * @memberOf module:for-react
 */
export interface IFileUploadError {
  name: string;
  size?: number;
  error: string;
}

/**
 * @description Result of a listable data fetch.
 * @summary Carries the rendered items plus optional metadata such as totals or
 * cursor information.
 * @memberOf module:for-react
 */
export interface ListableResults {
  items: KeyValue[];
  metadata?: Record<string, unknown>;
}

/**
 * @description Registry entry for a form service instance.
 * @summary Records the form identifier and the map of its controls, used to
 * look up controls by path.
 * @memberOf module:for-react
 */
export interface FormServiceRegistryEntry {
  id: string;
  controls: Map<string, FormServiceControl>;
}

/**
 * @description Configuration of a tooltip.
 * @summary Defines the tooltip text, placement, color, announcement and optional truncation
 * rules, mirroring the for-angular `TooltipConfig` shape.
 * @property {string} text - Text displayed by the tooltip and used as the truncation source.
 * @property {boolean} [truncate] - Whether visible host text is truncated to the configured limit.
 * @property {number} [limit] - Minimum length that renders the balloon; `0` always shows it for
 * non-empty text.
 * @property {string} [trail] - Trailing text appended to a truncated value.
 * @property {'top' | 'bottom' | 'over'} [position] - Tooltip placement relative to the host
 * element; `over` maps to `top`.
 * @property {TooltipColor} [color] - Semantic surface color used by the tooltip.
 * @property {boolean} [announce] - Whether the component writes the host's role and accessible
 * name. Defaults to `true`; `false` writes no `role`, name or `aria-describedby`.
 * @interface ITooltipConfig
 * @memberOf module:for-react
 */
export interface ITooltipConfig {
  /** @description Text displayed by the tooltip and used as the truncation source. */
  text: string;
  /** @description Whether visible host text is truncated to the configured limit. */
  truncate?: boolean;
  /** @description Minimum length that renders the balloon; `0` always shows it for non-empty text. */
  limit?: number;
  /** @description Trailing text appended to a truncated value. */
  trail?: string;
  /** @description Tooltip placement relative to the host element; `over` maps to `top`. */
  position?: "top" | "bottom" | "over";
  /** @description Semantic surface color used by the tooltip. */
  color?: TooltipColor;
  /**
   * @description Whether the component writes the host's role and accessible name.
   * @summary With the default `true`, a nameless plain host with a balloon gets `role="img"` and
   * `aria-label`, and an icon-only host is named after render. With `false`, nothing is written
   * to the host and the balloon is not referenced by `aria-describedby`.
   */
  announce?: boolean;
}

/**
 * @description Form and list support declared by a model's ui decorations.
 * @summary `form` is `@uimodel`; `list` is `@uilistmodel`. Undefined when the source
 * cannot be resolved (unknown registered name or lazy loader).
 * @memberOf module:for-react
 */
export interface IRgxModelSupport {
  form: boolean;
  list: boolean;
}

/**
 * @description List item tag and mapper declared by a model's decorations.
 * @summary Copies of the cached decoration data, safe for the caller to mutate.
 * @memberOf module:for-react
 */
export interface IRgxItemDefinition {
  tag: string;
  mapper: Record<string, MapperEntry>;
}

/**
 * @description Event passed to the session sink when no node callback consumes an output.
 * @summary Carries the node tag, the output name and the emitted payload.
 * @memberOf module:for-react
 */
export interface IRgxNodeEvent {
  component: string;
  name: string;
  event?: unknown;
}

/**
 * @description Normalized request accepted by `RgxRenderingEngine.renderRequest`.
 * @summary Names the tree, its source (a decorated model or an explicit component) and
 * the per-request overrides (`operation`, `tag`, `handlers`, `globals`, `parentForm`, `sink`).
 * A leaf `RgxFormControl` supplied as `parentForm` becomes the session form and binds
 * rendered children through their `props.formControl`.
 * @memberOf module:for-react
 */
export interface IRgxRenderRequest {
  id: string;
  source:
    | { kind: "model"; model: Model | Constructor<Model> | string }
    | {
        kind: "component";
        component: string | ComponentType;
        props?: KeyValue;
        children?: ReactFieldDefinition[];
      };
  operation?: string;
  tag?: string | ComponentType;
  handlers?: Record<string, HandlerLike>;
  globals?: KeyValue;
  parentForm?: RgxFormParent | RgxFormControl;
  sink?: (event: IRgxNodeEvent) => void;
}

/**
 * @description Session owning a render tree.
 * @summary Tracks attached nodes and the mount lifecycle of the tree.
 * @memberOf module:for-react
 */
export interface IRgxRenderSession {
  mount(): () => void;
  attach(node: IRgxNode): () => void;
  destroyed: boolean;
  nodes: readonly IRgxNode[];
  formGroup?: RgxFormParent;
  globals?: KeyValue;
}

/**
 * @description Function exposed by a mounted component through `node.expose`.
 * @memberOf module:for-react
 */
export type RgxNodeApi = Record<string, (...args: never[]) => unknown>;

/**
 * @description Handle of one node of a render tree.
 * @summary Carries the node's identity, tag, kind, props, children, callback registries and
 * runtime operations (snapshot subscription, input updates, output emission, click handling,
 * exposed API and sibling element/component lookup).
 * @memberOf module:for-react
 */
export interface IRgxNode<P = KeyValue> {
  id: string;
  tag: string;
  name?: string;
  kind: RgxComponentKind;
  session: IRgxRenderSession;
  children: readonly IRgxNode[];
  props: Readonly<P>;
  events: CallbackRegistry;
  handlers: CallbackRegistry;
  element: Element | null;
  ref(el: Element | null): void;
  setInput(key: string, value: unknown): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): Readonly<P>;
  emit(output: string, event?: unknown): void;
  expose(api: RgxNodeApi): () => void;
  api: Readonly<RgxNodeApi>;
  handleClick?(event: unknown): Promise<unknown>;
  findElement(target: string | IRgxNode): Element | undefined;
  findComponent(name: string): IRgxNode | undefined;
}

/**
 * @description Props a rendered component receives from `RgxNodeView`.
 * @summary Merged with the component's own props; the root DOM element receives `ref` and,
 * while the node is hidden, `hidden`.
 * @memberOf module:for-react
 */
export interface IRgxNodeProps {
  node?: IRgxNode;
  children?: ReactNode;
}

/**
 * @description Callback signature accepted by a node registry.
 * @memberOf module:for-react
 */
export type RgxCallback = UIFunctionLike;

/**
 * @description Result of `renderRequest`: the tree session, its optional root node and the
 * form store created or supplied for the render.
 * @memberOf module:for-react
 */
export interface IRgxRenderResult {
  session: IRgxRenderSession;
  root?: IRgxNode;
  formGroup?: RgxFormParent;
}
