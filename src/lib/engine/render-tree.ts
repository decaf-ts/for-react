/**
 * @module engine/render-tree
 * @description Pure render tree, session and node handle used by the React engine core.
 * @summary Building a tree applies visibility, inherited context globals, operation readonly
 * rules and container rules without touching React or running handlers. Mounting a session
 * attaches its nodes and runs each node's `render` hook once. Nodes expose a stable snapshot
 * to `useSyncExternalStore`, route emitted outputs to their callbacks or the session sink, and
 * resolve sibling elements and components.
 */
import type { ComponentType } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry, type RgxComponentKind } from "./ComponentRegistry.js";
import {
  CallbackRegistry,
  resolveEvent,
  resolveHandler,
} from "./callback-registry.js";
import {
  RgxFormArray,
  RgxFormGroup,
  type RgxFormParent,
} from "./form-controls.js";
import { RgxFormService } from "./RgxFormService.js";
import { asLength, isFormOperation } from "../utils/helpers.js";
import type { IFormComponentProperties } from "./interfaces.js";
import type {
  IRgxNode,
  IRgxNodeEvent,
  IRgxRenderSession,
} from "./interfaces.js";
import type { KeyValue, ReactFieldDefinition } from "./types.js";
import { getLogger } from "../for-react-common.js";
import { InternalError } from "@decaf-ts/db-decorators";

/** @description Global keys copied from request globals into every descendant node. */
export const GLOBAL_CONTEXT_KEYS = ["locale", "colorScheme", "context"] as const;

/** @description Prop key holding the `@hideOn` operations stamped by the engine. */
export const HIDDEN_ON_KEY = "hiddenOn";

const SUBMIT_OUTPUTS = ["submitEvent", "SubmitEvent"];

function logError(message: string, error: unknown): void {
  getLogger("RgxRenderingEngine").error(message, error as Error);
}

function asKeyValue(value: unknown): KeyValue {
  return value && typeof value === "object" ? (value as KeyValue) : {};
}

function isLegacyReadonly(
  props: KeyValue,
  operation: string | undefined
): boolean {
  const hiddenOn = props[HIDDEN_ON_KEY];
  return (
    operation !== undefined &&
    operation !== OperationKeys.CREATE &&
    Array.isArray(hiddenOn) &&
    hiddenOn.includes(OperationKeys.CREATE) &&
    props["readonly"] !== false
  );
}

/**
 * @description Session constructor options.
 * @memberOf module:for-react
 */
export interface IRgxSessionInit {
  operation?: string;
  model?: Model;
  globals?: KeyValue;
  baseId?: string;
}

/**
 * @description Session owning one render tree.
 * @summary Tracks built nodes and attached views, owns the event sink and the mount lifecycle.
 * Mounting runs the render hooks of the attached (mounted) nodes; StrictMode cleanup/remount
 * keeps the session usable and does not rerun hooks.
 * @implements {IRgxRenderSession}
 * @memberOf module:for-react
 */
export class RgxRenderSession implements IRgxRenderSession {
  destroyed = false;
  mounted = false;
  sink?: (event: IRgxNodeEvent) => void;
  operation?: string;
  model?: Model;
  globals?: KeyValue;
  baseId?: string;
  formGroup?: RgxFormParent;
  parentProps?: KeyValue;
  root?: RgxRenderNode;
  private readonly attached = new Set<IRgxNode>();
  private readonly tracked = new Set<RgxRenderNode>();
  private readonly ids = new Set<string>();

  /**
   * @description Creates a session with an optional sink and request context.
   * @summary The session keeps a shallow copy of the request globals so component writes
   * (for example the form field-options registry) never mutate the caller's request snapshot.
   * @param {(event: IRgxNodeEvent) => void} [sink] - Session event sink.
   * @param {IRgxSessionInit} [init] - Operation, model and globals inherited by tree nodes.
   */
  constructor(sink?: (event: IRgxNodeEvent) => void, init: IRgxSessionInit = {}) {
    this.sink = sink;
    this.operation = init.operation;
    this.model = init.model;
    this.globals = init.globals ? { ...init.globals } : undefined;
    this.baseId = init.baseId;
  }

  /** @description Attached nodes, in attachment order. */
  get nodes(): readonly IRgxNode[] {
    return [...this.attached];
  }

  /**
   * @description Reserves a unique deterministic node id for this session.
   * @param {string} candidate - Preferred id.
   * @return {string} The candidate, or a suffixed variant when already used.
   */
  reserveId(candidate: string): string {
    let id = candidate;
    let suffix = 1;
    while (this.ids.has(id)) {
      id = `${candidate}#${suffix}`;
      suffix += 1;
    }
    this.ids.add(id);
    return id;
  }

  /**
   * @description Tracks a node built as part of the tree so mount attaches it.
   * @param {RgxRenderNode} node - Node to track.
   */
  track(node: RgxRenderNode): void {
    this.tracked.add(node);
  }

  /**
   * @description Returns the subset of request globals copied to descendants.
   * @return {KeyValue} Context globals present in the request.
   */
  contextGlobals(): KeyValue {
    const picked: KeyValue = {};
    if (!this.globals) return picked;
    for (const key of GLOBAL_CONTEXT_KEYS) {
      if (key in this.globals) picked[key] = this.globals[key];
    }
    return picked;
  }

  /**
   * @description Marks the session mounted and runs the render hooks of the attached nodes.
   * @summary Views own attachment through `attach`; child effects run before this mount effect,
   * so every mounted node of the commit is attached before hooks run, while built nodes whose
   * container never rendered them do not fire. Calling mount again after the cleanup (StrictMode)
   * does not rerun hooks.
   * @return {() => void} Cleanup that marks the session destroyed and drops attached nodes.
   */
  mount(): () => void {
    this.destroyed = false;
    this.mounted = true;
    for (const node of this.attached) {
      (node as RgxRenderNode).runRenderHooks();
    }
    return () => {
      this.destroyed = true;
      this.mounted = false;
      this.attached.clear();
    };
  }

  /**
   * @description Attaches a node while its view is mounted.
   * @summary A node attached after the session is mounted runs its own render hook once.
   * @param {IRgxNode} node - Node whose view mounted.
   * @return {() => void} Detaches the node.
   */
  attach(node: IRgxNode): () => void {
    this.attached.add(node);
    const internal = node as RgxRenderNode;
    if (this.mounted && !this.destroyed) internal.runRenderHooks();
    return () => {
      this.attached.delete(node);
    };
  }

  /**
   * @description Finds an attached node by its `name`.
   * @param {string} name - Node name (model property key for fields).
   * @return {IRgxNode | undefined} The first attached matching node.
   */
  findComponent(name: string): IRgxNode | undefined {
    for (const node of this.attached) {
      if (node.name === name) return node;
    }
    return undefined;
  }

  /**
   * @description Finds a registered component for a node tag.
   * @param {string} tag - Registered component tag.
   * @return {ComponentType | undefined} Registered component type.
   */
  componentFor(tag: string): ComponentType | undefined {
    return RgxComponentRegistry.get(tag);
  }
}

/**
 * @description Handle of one node of a render tree.
 * @summary Carries identity, tag, kind, props, children and callback registries, plus the
 * runtime operations of door 3 (`setInput`, snapshot subscription, `emit`, `expose`,
 * `handleClick`, `findElement` and `findComponent`).
 * @implements {IRgxNode<P>}
 * @memberOf module:for-react
 */
export class RgxRenderNode<P = KeyValue> implements IRgxNode<P> {
  readonly id: string;
  readonly tag: string;
  readonly name?: string;
  readonly kind: RgxComponentKind;
  readonly session: IRgxRenderSession;
  readonly children: IRgxNode[] = [];
  readonly events: CallbackRegistry;
  readonly handlers: CallbackRegistry;
  componentType?: ComponentType;
  element: Element | null = null;
  handleClick?: (event: unknown) => Promise<unknown>;
  private snapshot: P;
  private readonly listeners = new Set<() => void>();
  private readonly exposed: Record<string, (...args: never[]) => unknown> = {};
  private hookRan = false;

  /**
   * @description Creates a node handle.
   * @param init - Resolved node fields.
   */
  constructor(init: {
    id: string;
    tag: string;
    name?: string;
    kind: RgxComponentKind;
    session: IRgxRenderSession;
    props: P;
    componentType?: ComponentType;
  }) {
    this.id = init.id;
    this.tag = init.tag;
    this.name = init.name;
    this.kind = init.kind;
    this.session = init.session;
    this.componentType = init.componentType;
    this.snapshot = Object.freeze({ ...(init.props as KeyValue) }) as P;
    const props = this.snapshot as KeyValue;
    this.handlers = new CallbackRegistry(
      props["handlers"] as Record<string, never> | undefined,
      resolveHandler
    );
    this.events = new CallbackRegistry(
      props["events"] as Record<string, never> | undefined,
      resolveEvent
    );
    if (this.events.has("handleClick")) {
      this.handleClick = (event: unknown) => this.invokeClick(event);
    }
  }

  /** @description Current immutable props snapshot. */
  get props(): Readonly<P> {
    return this.snapshot;
  }

  /** @description Read-only view of the methods exposed by the mounted component. */
  get api(): Readonly<Record<string, (...args: never[]) => unknown>> {
    return Object.freeze({ ...this.exposed });
  }

  /**
   * @description Records the node's root DOM element.
   * @summary Bound as a React ref callback on the rendered component's root element.
   * @param {Element | null} el - Root element while mounted, `null` after unmount.
   */
  ref = (el: Element | null): void => {
    this.element = el;
  };

  /**
   * @description Subscribes to input changes of this node.
   * @param {() => void} listener - Callback notified after a snapshot change.
   * @return {() => void} Unsubscribe function.
   */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * @description Returns the cached immutable snapshot used by `useSyncExternalStore`.
   * @return {Readonly<P>} The same object until `setInput` changes a value.
   */
  getSnapshot = (): Readonly<P> => this.snapshot;

  /**
   * @description Updates one input of this node and notifies subscribers once.
   * @param {string} key - Prop key.
   * @param {unknown} value - New value.
   */
  setInput(key: string, value: unknown): void {
    const current = this.snapshot as KeyValue;
    if (key in current && Object.is(current[key], value)) return;
    const next = { ...current, [key]: value };
    this.snapshot = Object.freeze(next) as unknown as P;
    for (const listener of [...this.listeners]) listener();
  }

  /**
   * @description Finds the DOM element of a node or of an attached node by name.
   * @param {string | IRgxNode} target - Node name or node handle.
   * @return {Element | undefined} The element, when mounted.
   */
  findElement(target: string | IRgxNode): Element | undefined {
    if (typeof target === "string") {
      const node = (this.session as RgxRenderSession).findComponent(target);
      return node?.element ?? undefined;
    }
    return target?.element ?? undefined;
  }

  /**
   * @description Finds an attached node by name in this node's session.
   * @param {string} name - Node name.
   * @return {IRgxNode | undefined} The matching node.
   */
  findComponent(name: string): IRgxNode | undefined {
    return (this.session as RgxRenderSession).findComponent(name);
  }

  /**
   * @description Registers methods exposed by the mounted component.
   * @param {Record<string, Function>} api - Methods to expose.
   * @return {() => void} Disposer removing the registered methods.
   */
  expose(api: Record<string, (...args: never[]) => unknown>): () => void {
    const added: string[] = [];
    for (const [key, fn] of Object.entries(api ?? {})) {
      if (typeof fn === "function") {
        this.exposed[key] = fn;
        added.push(key);
      }
    }
    return () => {
      for (const key of added) {
        if (this.exposed[key] === api[key]) delete this.exposed[key];
      }
    };
  }

  /**
   * @description Emits an output of this node.
   * @summary A declared callback in `events`/`handlers` runs bound to the node as
   * `(node, event, name)` and consumes the output. `changeEvent` also accepts the
   * `ChangeEvent` key. Submit outputs and undeclared outputs reach the session sink.
   * @param {string} output - Output name.
   * @param {unknown} [event] - Emitted payload.
   */
  emit(output: string, event?: unknown): void {
    const session = this.session as RgxRenderSession;
    if (session.destroyed) return;
    const isSubmit = SUBMIT_OUTPUTS.includes(output);
    let callback: UIFunctionLike | undefined;
    if (!isSubmit) {
      const candidates =
        output === "changeEvent" ? [output, "ChangeEvent"] : [output];
      try {
        for (const candidate of candidates) {
          const resolved =
            this.events.get(candidate) ?? this.handlers.get(candidate);
          if (typeof resolved === "function") {
            callback = resolved;
            break;
          }
        }
      } catch (error) {
        logError("Failed to handle node event", error);
        return;
      }
    }
    if (callback) {
      const props = this.snapshot as KeyValue;
      const name =
        this.name ?? ((props["name"] as string | undefined) ?? "");
      try {
        const result = callback.bind(this)(this, event, name);
        Promise.resolve(result)
          .then((value) => {
            if (session.destroyed) return undefined;
            return typeof value === "function"
              ? (value as () => unknown)()
              : value;
          })
          .catch((error: unknown) => {
            if (!session.destroyed)
              logError("Failed to handle node event", error);
          });
      } catch (error) {
        logError("Failed to handle node event", error);
      }
      return;
    }
    try {
      session.sink?.({ component: this.tag, name: output, event });
    } catch (error) {
      logError("Failed to handle node event", error);
    }
  }

  /**
   * @description Runs the `render` hooks of this node once.
   * @summary Skipped for hidden nodes. Handlers hook runs before events hook, each bound to
   * the node and called as `(node, name, value)`.
   */
  runRenderHooks(): void {
    if (this.hookRan) return;
    const session = this.session as RgxRenderSession;
    if (session.destroyed) return;
    const props = this.snapshot as KeyValue;
    const visibility = props["visibility"] as KeyValue | undefined;
    if (visibility?.["hidden"] === true) {
      this.hookRan = true;
      return;
    }
    this.hookRan = true;
    const name = this.name ?? ((props["name"] as string | undefined) ?? "");
    const value = props["value"];
    for (const registry of [this.handlers, this.events]) {
      let hook: UIFunctionLike | undefined;
      try {
        hook = registry.get("render");
      } catch (error) {
        logError("Failed to run render hook", error);
        continue;
      }
      if (typeof hook !== "function") continue;
      try {
        const result = hook.bind(this)(this, name, value);
        Promise.resolve(result).catch((error: unknown) => {
          if (!session.destroyed)
            logError("Failed to run render hook", error);
        });
      } catch (error) {
        logError("Failed to run render hook", error);
      }
    }
  }

  private invokeClick(event: unknown): Promise<unknown> {
    const session = this.session as RgxRenderSession;
    if (session.destroyed) return Promise.resolve();
    let callback: UIFunctionLike | undefined;
    try {
      callback = this.events.get("handleClick");
    } catch (error) {
      logError("Failed to handle click event", error);
      return Promise.resolve();
    }
    if (typeof callback !== "function") return Promise.resolve();
    const props = this.snapshot as KeyValue;
    const name = this.name ?? ((props["name"] as string | undefined) ?? "");
    const model = session.model;
    const modelId =
      props["modelId"] == null ? "" : String(props["modelId"]);
    try {
      const result = callback.bind(this)(
        this,
        event,
        name,
        modelId,
        model
      );
      return Promise.resolve(result)
        .then((value) => {
          if (session.destroyed) return undefined;
          return typeof value === "function"
            ? (value as () => unknown)()
            : value;
        })
        .catch((error: unknown) => {
          if (!session.destroyed)
            logError("Failed to handle click event", error);
          return undefined;
        });
    } catch (error) {
      logError("Failed to handle click event", error);
      return Promise.resolve();
    }
  }
}

/**
 * @description Options accepted when building one tree node.
 * @memberOf module:for-react
 */
export interface IRgxBuildOptions {
  parent?: RgxRenderNode;
  isRoot?: boolean;
  id?: string;
  index?: number;
  propsOverride?: KeyValue;
  tagOverride?: string;
  kindOverride?: RgxComponentKind;
  componentOverride?: ComponentType;
  track?: boolean;
}

/**
 * @description Pure builder of render tree nodes for one session.
 * @summary Applies the tree rules (order: renderSatisfied, visibility/includeHidden, operation
 * readonly, context globals, child declarations) and creates a `RgxRenderNode` per surviving
 * definition. It never touches React, runs hooks or resolves handlers.
 * @memberOf module:for-react
 */
export class RenderTree {
  /**
   * @description Creates a tree builder bound to a session.
   * @param {RgxRenderSession} session - Session that will own the built nodes.
   */
  constructor(private readonly session: RgxRenderSession) {}

  /**
   * @description Builds a node and its descendants from a field definition.
   * @param {ReactFieldDefinition} definition - Prepared field definition.
   * @param {IRgxBuildOptions} [opts] - Build context and overrides.
   * @return {RgxRenderNode | undefined} The node, or `undefined` when omitted by the tree rules.
   */
  build(
    definition: ReactFieldDefinition,
    opts: IRgxBuildOptions = {}
  ): RgxRenderNode | undefined {
    if (!definition) return undefined;
    const session = this.session;
    const raw = definition as unknown as KeyValue;
    if (raw["renderSatisfied"] === false) return undefined;
    const parent = opts.parent;
    const parentProps = parent ? (parent as RgxRenderNode).props as KeyValue : undefined;
    const baseProps = asKeyValue(raw["props"]);
    const props: KeyValue = {
      ...baseProps,
      ...(opts.propsOverride ?? {}),
    };

    if (!opts.isRoot) {
      const inherited = session.contextGlobals();
      for (const key of GLOBAL_CONTEXT_KEYS) {
        if (key in inherited && props[key] === undefined) {
          props[key] = inherited[key];
        }
      }
    }

    if (props["operation"] === undefined && session.operation !== undefined) {
      props["operation"] = session.operation;
    }

    const inheritedIncludeHidden = parent
      ? parentProps?.["includeHidden"] === true
      : session.globals?.["includeHidden"] === true;
    const inheritedHidden = parent
      ? (parentProps?.["visibility"] as KeyValue | undefined)?.["hidden"] ===
        true
      : false;
    const ownVisibility = props["visibility"] as KeyValue | undefined;
    const ownHidden = ownVisibility?.["hidden"] === true;
    const includeHidden =
      inheritedIncludeHidden || props["includeHidden"] === true;
    const isHidden = inheritedHidden || ownHidden;
    if (isHidden && !includeHidden) return undefined;
    if (isHidden) {
      props["visibility"] = { ...(ownVisibility ?? {}), hidden: true };
      props["includeHidden"] = true;
    } else if (includeHidden) {
      props["includeHidden"] = true;
    }

    const operation = props["operation"] as string | undefined;
    const parentOperation = parentProps?.["operation"] as string | undefined;
    const parentReadonly = parent
      ? parentOperation === OperationKeys.READ ||
        parentOperation === OperationKeys.DELETE ||
        parentProps?.["readonly"] === true
      : false;
    const legacy = isLegacyReadonly(props, operation);
    const readonly =
      parentReadonly ||
      operation === OperationKeys.READ ||
      operation === OperationKeys.DELETE ||
      legacy;
    if (readonly) props["readonly"] = true;
    if (legacy) props["type"] = "text";
    delete props[HIDDEN_ON_KEY];

    let tag = opts.tagOverride ?? (raw["tag"] as string | undefined);
    if (!tag && opts.componentOverride) {
      tag =
        opts.componentOverride.displayName ??
        opts.componentOverride.name ??
        "component";
    }
    if (!tag) {
      throw new InternalError("No component tag could be resolved for the node.");
    }
    let kind: RgxComponentKind | undefined = opts.kindOverride;
    if (!kind) {
      try {
        kind = RgxComponentRegistry.entry(tag).kind;
      } catch (error) {
        if (!opts.componentOverride) throw error;
        kind = "display";
      }
    }

    if (opts.isRoot && session.formGroup === undefined && isFormOperation(operation)) {
      const pages = asLength(
        props["pages"] as number | unknown[] | undefined
      );
      session.formGroup =
        pages >= 1 || props["multiple"] === true
          ? new RgxFormArray()
          : new RgxFormGroup();
    }
    if (opts.isRoot) {
      if (session.formGroup !== undefined) props["formGroup"] = session.formGroup;
      else delete props["formGroup"];
    }
    if (!session.parentProps && props["pages"]) {
      session.parentProps = { pages: props["pages"] };
    }

    const hasPath =
      typeof props["path"] === "string" && props["path"].length > 0;
    if (
      parent &&
      hasPath &&
      session.formGroup !== undefined &&
      !parentReadonly &&
      !(legacy && operation === OperationKeys.UPDATE)
    ) {
      RgxFormService.addControlFromProps(
        session.formGroup,
        props as unknown as IFormComponentProperties,
        {
          ...((parentProps ?? {}) as Partial<IFormComponentProperties>),
          ...((session.parentProps ?? {}) as Partial<IFormComponentProperties>),
        },
        kind === "display"
      );
    }

    const name =
      typeof props["name"] === "string"
        ? (props["name"] as string)
        : undefined;
    const candidateId =
      opts.id ??
      (parent
        ? `${parent.id}.${
            name ?? (props["childOf"] as string | undefined) ?? String(opts.index ?? 0)
          }`
        : `${session.baseId ?? "node"}.${
            name ?? String(opts.index ?? 0)
          }`);
    const id = opts.id ?? session.reserveId(candidateId);

    const node = new RgxRenderNode({
      id,
      tag,
      name,
      kind,
      session,
      props,
      componentType: opts.componentOverride,
    });
    if (opts.track !== false) session.track(node);

    const children = (raw["children"] as ReactFieldDefinition[] | undefined) ?? [];
    for (let index = 0; index < children.length; index += 1) {
      const child = this.build(children[index], { parent: node, index });
      if (child) node.children.push(child);
    }

    return node;
  }
}
