/**
 * @module engine/form-controls
 * @description Snapshot-driven form control model for the React rendering engine.
 * @summary Mirrors the small subset of the Angular reactive-form control API used by the
 * for-angular contracts (`FormControl`, `FormGroup`, `FormArray`) without an Angular
 * dependency. Every control keeps a cached frozen snapshot for `useSyncExternalStore` and
 * notifies subscribers once per mutation.
 * @memberOf module:for-react
 */
import type { FieldProperties } from "@decaf-ts/ui-decorators";
import type { FieldUpdateMode, KeyValue } from "./types.js";

/**
 * @description Error map returned by a control validator.
 * @summary Maps validator keys to error details; `true` marks a failed check without a
 * custom message and strings or objects carry the error payload.
 * @memberOf module:for-react
 */
export type RgxValidationErrors = Record<string, unknown>;

/**
 * @description Validator signature used by the new form store.
 * @summary Receives the control being validated (and reaches siblings through its parent)
 * and returns an error map or `null` when the value passes.
 * @param {RgxAbstractControl} control - Control being validated.
 * @return {RgxValidationErrors | null} Error map, or `null` when valid.
 * @memberOf module:for-react
 */
export type RgxValidatorFn = (
  control: RgxAbstractControl
) => RgxValidationErrors | null;

/**
 * @description Immutable snapshot exposed by a form control.
 * @summary Cached and returned as the same object until the control changes, so React can
 * subscribe through `useSyncExternalStore`.
 * @memberOf module:for-react
 */
export interface IRgxFormSnapshot {
  /** @description Current control value. */
  value: unknown;
  /** @description Current error map, or `null` when valid. */
  errors: RgxValidationErrors | null;
  /** @description Whether the control is enabled and valid. */
  valid: boolean;
  /** @description Whether the control is enabled and invalid. */
  invalid: boolean;
  /** @description Whether the control is disabled. */
  disabled: boolean;
  /** @description Whether the control is enabled. */
  enabled: boolean;
  /** @description Whether the control has been changed. */
  dirty: boolean;
  /** @description Whether the control is unchanged. */
  pristine: boolean;
  /** @description Whether the control has been interacted with. */
  touched: boolean;
  /** @description Whether the control has not been interacted with. */
  untouched: boolean;
  /** @description Resolved control status. */
  status: "VALID" | "INVALID" | "DISABLED";
}

/**
 * @description Container parent of a form control.
 * @summary Either a {@link RgxFormGroup} or a {@link RgxFormArray}.
 * @memberOf module:for-react
 */
export type RgxFormParent = RgxFormGroup | RgxFormArray;

function normalizeValidators(
  validators?: RgxValidatorFn | RgxValidatorFn[] | null
): readonly RgxValidatorFn[] {
  if (!validators) return [];
  return Array.isArray(validators) ? [...validators] : [validators];
}

function mergeErrors(
  target: RgxValidationErrors,
  source: RgxValidationErrors | null
): void {
  if (!source) return;
  for (const key of Object.keys(source)) {
    if (!(key in target)) {
      target[key] = source[key];
      continue;
    }
    const existing = target[key];
    target[key] = Array.isArray(existing)
      ? [...existing, source[key]]
      : [existing, source[key]];
  }
}

/**
 * @description Base class of the React form store.
 * @summary Owns parent/root links, validity, dirty/touched flags, subscriber notifications
 * and the cached immutable snapshot. Leaf controls store a value directly; groups and
 * arrays aggregate their children.
 * @memberOf module:for-react
 */
export abstract class RgxAbstractControl {
  /** @description Read-only validators attached to this control. */
  readonly validators: readonly RgxValidatorFn[];
  /** @description Moment at which values commit validation. */
  readonly updateOn: FieldUpdateMode;
  protected _parent: RgxFormParent | null = null;
  protected _disabled = false;
  protected _dirty = false;
  protected _touched = false;
  protected _errors: RgxValidationErrors | null = null;
  protected _value: unknown = undefined;
  protected _snapshot: IRgxFormSnapshot | null = null;
  protected readonly _listeners = new Set<() => void>();

  /**
   * @description Creates a control with validation and update-mode defaults.
   * @param {RgxValidatorFn | RgxValidatorFn[] | null} [validators] - Control validators.
   * @param {FieldUpdateMode} [updateOn="change"] - When validation runs after value changes.
   * @param {boolean} [disabled=false] - Whether the control starts disabled.
   */
  protected constructor(
    validators?: RgxValidatorFn | RgxValidatorFn[] | null,
    updateOn: FieldUpdateMode = "change",
    disabled: boolean = false
  ) {
    this.validators = normalizeValidators(validators);
    this.updateOn = updateOn;
    this._disabled = disabled;
  }

  /** @description Parent group or array, or `null` at the root. */
  get parent(): RgxFormParent | null {
    return this._parent;
  }

  /** @description Root control of the tree containing this control. */
  get root(): RgxAbstractControl {
    return this._parent ? this._parent.root : this;
  }

  /** @description Current control value. */
  get value(): unknown {
    return this._value;
  }

  /** @description Current error map, or `null` when valid. */
  get errors(): RgxValidationErrors | null {
    return this._errors;
  }

  /** @description Whether the control is enabled and valid. */
  get valid(): boolean {
    return this.status === "VALID";
  }

  /** @description Whether the control is enabled and invalid. */
  get invalid(): boolean {
    return this.status === "INVALID";
  }

  /** @description Whether the control is disabled. */
  get disabled(): boolean {
    return this._disabled || !!this._parent?.disabled;
  }

  /** @description Whether the control is enabled. */
  get enabled(): boolean {
    return !this.disabled;
  }

  /** @description Whether the control has been changed. */
  get dirty(): boolean {
    return this._dirty;
  }

  /** @description Whether the control is unchanged. */
  get pristine(): boolean {
    return !this._dirty;
  }

  /** @description Whether the control has been interacted with. */
  get touched(): boolean {
    return this._touched;
  }

  /** @description Whether the control has not been interacted with. */
  get untouched(): boolean {
    return !this._touched;
  }

  /** @description Resolved control status. */
  get status(): "VALID" | "INVALID" | "DISABLED" {
    if (this.disabled) return "DISABLED";
    return this._errors ? "INVALID" : "VALID";
  }

  /**
   * @description Returns the raw value, including disabled descendants.
   * @return {unknown} The current value.
   */
  getRawValue(): unknown {
    return this.value;
  }

  /**
   * @description Resolves a descendant control by path.
   * @param {string | (string | number)[]} path - Dot path or path segments.
   * @return {RgxAbstractControl | null} The control, or `null` for a leaf control.
   */
  get(path: string | (string | number)[]): RgxAbstractControl | null {
    void path;
    return null;
  }

  /**
   * @description Attaches or detaches the parent container.
   * @param {RgxFormParent | null} parent - Owning group or array.
   * @return {void}
   * @internal
   */
  setParent(parent: RgxFormParent | null): void {
    this._parent = parent;
  }

  /**
   * @description Updates the control value.
   * @summary Marks the control dirty, runs validators when `updateOn` is `change`, and
   * publishes the new snapshot to subscribers once.
   * @param {unknown} value - New value.
   * @param {{ emitEvent?: boolean }} [options] - Pass `emitEvent: false` to skip notifications.
   * @return {void}
   */
  setValue(value: unknown, options: { emitEvent?: boolean } = {}): void {
    this._value = value;
    if (!this.disabled) this._dirty = true;
    const validate = this.updateOn === "change";
    this.refresh(options.emitEvent !== false, validate);
  }

  /**
   * @description Resets a leaf control to an empty value and pristine untouched state.
   * @param {unknown} [value] - Reset value; defaults to `null`.
   * @return {void}
   */
  reset(value?: unknown): void {
    this._value = value === undefined ? null : value;
    this._dirty = false;
    this._touched = false;
    this._errors = null;
    this.publish(true, true);
  }

  /**
   * @description Disables this control and every descendant.
   * @return {void}
   */
  disable(): void {
    this.setDisabledTree(true);
    this.publishTree(true);
    this.notifyParent();
  }

  /**
   * @description Enables this control and every descendant and revalidates the tree.
   * @return {void}
   */
  enable(): void {
    this.setDisabledTree(false);
    this.recomputeTree();
    this.publishTree(true);
    this.notifyParent();
  }

  /** @description Marks the control dirty and notifies subscribers on change. */
  markAsDirty(): void {
    if (this._dirty) return;
    this._dirty = true;
    this.publish(true);
  }

  /** @description Marks the control pristine and notifies subscribers on change. */
  markAsPristine(): void {
    if (!this._dirty) return;
    this._dirty = false;
    this.publish(true);
  }

  /** @description Marks the control touched and notifies subscribers on change. */
  markAsTouched(): void {
    if (this._touched) return;
    this._touched = true;
    this.publish(true);
  }

  /** @description Marks the control untouched and notifies subscribers on change. */
  markAsUntouched(): void {
    if (!this._touched) return;
    this._touched = false;
    this.publish(true);
  }

  /**
   * @description Replaces the control error map.
   * @param {RgxValidationErrors | null} errors - Error map, or `null` to clear errors.
   * @return {void}
   */
  setErrors(errors: RgxValidationErrors | null): void {
    this._errors = errors;
    this.publish(true, true);
  }

  /**
   * @description Recomputes validity and notifies subscribers.
   * @param {{ emitEvent?: boolean }} [options] - Pass `emitEvent: false` to skip notifications.
   * @return {void}
   */
  updateValueAndValidity(options: { emitEvent?: boolean } = {}): void {
    this.refresh(options.emitEvent !== false, true);
  }

  /**
   * @description Subscribes to snapshot changes.
   * @param {() => void} listener - Callback invoked after each mutation.
   * @return {() => void} Unsubscribe function.
   */
  subscribe(listener: () => void): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * @description Returns the cached immutable snapshot.
   * @return {IRgxFormSnapshot} The same object until the control changes.
   */
  getSnapshot(): IRgxFormSnapshot {
    if (!this._snapshot) this._snapshot = this.buildSnapshot();
    return this._snapshot;
  }

  /**
   * @description Recomputes errors and publishes a fresh snapshot.
   * @param {boolean} emitEvent - Whether listeners are notified.
   * @param {boolean} validate - Whether validators run before publishing.
   * @return {void}
   * @internal
   */
  protected refresh(emitEvent: boolean, validate: boolean): void {
    if (validate) this._errors = this.computeErrors();
    this.publish(emitEvent, true);
  }

  /**
   * @description Recomputes errors, publishes and propagates to the parent.
   * @param {boolean} [emitEvent=true] - Whether listeners are notified up the tree.
   * @return {void}
   * @internal
   */
  childChanged(emitEvent: boolean = true): void {
    this._errors = this.computeErrors();
    this.publish(emitEvent, true);
  }

  /**
   * @description Publishes a snapshot and optionally notifies listeners and the parent.
   * @param {boolean} emitEvent - Whether listeners are notified.
   * @param {boolean} [propagate=false] - Whether the parent recomputes validity.
   * @return {void}
   * @protected
   */
  protected publish(emitEvent: boolean, propagate: boolean = false): void {
    this._snapshot = this.buildSnapshot();
    if (emitEvent) {
      for (const listener of [...this._listeners]) listener();
    }
    if (propagate) this.notifyParent(emitEvent);
  }

  /**
   * @description Rebuilds and notifies snapshots of this control and descendants.
   * @param {boolean} emitEvent - Whether listeners are notified.
   * @return {void}
   * @protected
   */
  protected publishTree(emitEvent: boolean): void {
    this.publish(emitEvent, false);
    for (const child of this.childControls()) child.publishTree(emitEvent);
  }

  /**
   * @description Sets the disabled flag on this control and its descendants.
   * @param {boolean} disabled - New disabled state.
   * @return {void}
   * @internal
   */
  setDisabledTree(disabled: boolean): void {
    this._disabled = disabled;
    for (const child of this.childControls()) {
      child.setDisabledTree(disabled);
    }
  }

  /**
   * @description Recomputes validity bottom-up for this control and its descendants.
   * @return {void}
   * @protected
   */
  protected recomputeTree(): void {
    for (const child of this.childControls()) child.recomputeTree();
    this._errors = this.computeErrors();
  }

  /**
   * @description Notifies the parent that this control changed.
   * @param {boolean} [emitEvent=true] - Whether listeners are notified up the tree.
   * @return {void}
   * @protected
   */
  protected notifyParent(emitEvent: boolean = true): void {
    if (this._parent) this._parent.childChanged(emitEvent);
  }

  /**
   * @description Child controls aggregated by this control.
   * @return {RgxAbstractControl[]} Direct children.
   * @protected
   */
  protected childControls(): RgxAbstractControl[] {
    return [];
  }

  /**
   * @description Computes this control's error map.
   * @return {RgxValidationErrors | null} The error map, or `null` when valid.
   * @protected
   */
  protected computeErrors(): RgxValidationErrors | null {
    const errors: RgxValidationErrors = {};
    let hasError = false;
    for (const validator of this.validators) {
      const result = validator(this);
      if (!result) continue;
      hasError = true;
      mergeErrors(errors, result);
    }
    return hasError ? errors : null;
  }

  /**
   * @description Builds the immutable snapshot for the current state.
   * @return {IRgxFormSnapshot} A frozen snapshot object.
   * @protected
   */
  protected buildSnapshot(): IRgxFormSnapshot {
    const status = this.status;
    return Object.freeze({
      value: this.value,
      errors: this._errors,
      valid: status === "VALID",
      invalid: status === "INVALID",
      disabled: this.disabled,
      enabled: this.enabled,
      dirty: this._dirty,
      pristine: this.pristine,
      touched: this._touched,
      untouched: this.untouched,
      status,
    });
  }
}

/**
 * @description Leaf form control holding one value.
 * @summary Runs its validators according to `updateOn` and exposes the value to the
 * snapshot-driven form store.
 * @memberOf module:for-react
 */
export class RgxFormControl extends RgxAbstractControl {
  /**
   * @description Creates a leaf control.
   * @param {unknown} [value] - Initial value.
   * @param {{ validators?: RgxValidatorFn | RgxValidatorFn[] | null; updateOn?: FieldUpdateMode; disabled?: boolean }} [options]
   * Validation options.
   */
  constructor(
    value?: unknown,
    options: {
      validators?: RgxValidatorFn | RgxValidatorFn[] | null;
      updateOn?: FieldUpdateMode;
      disabled?: boolean;
    } = {}
  ) {
    super(options.validators, options.updateOn ?? "change", options.disabled);
    this._value = value;
    this._errors = this.computeErrors();
    this._snapshot = this.buildSnapshot();
  }
}

/**
 * @description Group of named controls forming an object value.
 * @summary Aggregates enabled child validity, resolves dot and array paths and supports
 * adding, removing and querying controls.
 * @memberOf module:for-react
 */
export class RgxFormGroup extends RgxAbstractControl {
  /** @description Named child controls. */
  controls: Record<string, RgxAbstractControl>;
  /** @description Component metadata attached to this group. */
  componentProps?: Partial<FieldProperties> & { model?: KeyValue };

  /**
   * @description Creates a form group.
   * @param {Record<string, RgxAbstractControl>} [controls] - Initial child controls.
   * @param {{ validators?: RgxValidatorFn | RgxValidatorFn[] | null; updateOn?: FieldUpdateMode; disabled?: boolean }} [options]
   * Validation options.
   */
  constructor(
    controls: Record<string, RgxAbstractControl> = {},
    options: {
      validators?: RgxValidatorFn | RgxValidatorFn[] | null;
      updateOn?: FieldUpdateMode;
      disabled?: boolean;
    } = {}
  ) {
    super(options.validators, options.updateOn ?? "change", options.disabled);
    this.controls = {};
    for (const [name, control] of Object.entries(controls)) {
      control.setParent(this);
      this.controls[name] = control;
    }
    if (this._disabled) this.setDisabledTree(true);
    this._errors = this.computeErrors();
    this._snapshot = this.buildSnapshot();
    if (this._disabled) this.publishTree(false);
  }

  /** @description Object of child values. */
  override get value(): Record<string, unknown> {
    const value: Record<string, unknown> = {};
    for (const [name, control] of Object.entries(this.controls)) {
      value[name] = control.value;
    }
    return value;
  }

  /**
   * @description Adds or replaces a named control.
   * @param {string} name - Control name.
   * @param {RgxAbstractControl} control - Control to add.
   * @return {void}
   */
  addControl(name: string, control: RgxAbstractControl): void {
    control.setParent(this);
    this.controls[name] = control;
    if (this.disabled) control.setDisabledTree(true);
    this.refresh(true, true);
  }

  /**
   * @description Removes a named control.
   * @param {string} name - Control name.
   * @return {void}
   */
  removeControl(name: string): void {
    const control = this.controls[name];
    if (!control) return;
    delete this.controls[name];
    control.setParent(null);
    this.refresh(true, true);
  }

  /**
   * @description Checks whether a named control exists.
   * @param {string} name - Control name.
   * @return {boolean} `true` when the group contains the control.
   */
  contains(name: string): boolean {
    return name in this.controls;
  }

  /**
   * @description Resolves a control by dot path or path segment array.
   * @param {string | (string | number)[]} path - Dot path or segments.
   * @return {RgxAbstractControl | null} The control, or `null` when absent.
   */
  get(path: string | (string | number)[]): RgxAbstractControl | null {
    const tokens = Array.isArray(path)
      ? path
      : String(path).split(".").filter((part) => part.length > 0);
    return resolvePath(this, tokens);
  }

  /**
   * @description Updates child controls from an object value.
   * @param {unknown} value - Object of child values.
   * @param {{ emitEvent?: boolean }} [options] - Pass `emitEvent: false` to skip notifications.
   * @return {void}
   */
  override setValue(
    value: unknown,
    options: { emitEvent?: boolean } = {}
  ): void {
    const source = (value ?? {}) as KeyValue;
    for (const [name, control] of Object.entries(this.controls)) {
      if (name in source)
        control.setValue(source[name], { emitEvent: false });
    }
    if (!this.disabled) this._dirty = true;
    this.refresh(options.emitEvent !== false, true);
  }

  /**
   * @description Resets every child control and this group's state.
   * @param {unknown} [value] - Optional object of reset values.
   * @return {void}
   */
  override reset(value?: unknown): void {
    const source = value && typeof value === "object" ? (value as KeyValue) : undefined;
    for (const [name, control] of Object.entries(this.controls)) {
      control.reset(source ? source[name] : undefined);
    }
    this._dirty = false;
    this._touched = false;
    this._errors = null;
    this.publish(true, true);
  }

  /** @description Direct child controls. */
  protected override childControls(): RgxAbstractControl[] {
    return Object.values(this.controls);
  }

  /** @description Aggregates enabled child validity and own validators. */
  protected override computeErrors(): RgxValidationErrors | null {
    const errors: RgxValidationErrors = {};
    let hasError = false;
    for (const [name, child] of Object.entries(this.controls)) {
      if (child.disabled) continue;
      if (!child.valid) {
        hasError = true;
        errors[name] = child.errors ?? { invalid: true };
      }
    }
    for (const validator of this.validators) {
      const result = validator(this);
      if (!result) continue;
      hasError = true;
      mergeErrors(errors, result);
    }
    return hasError ? errors : null;
  }
}

/**
 * @description Ordered array of controls forming an array value.
 * @summary Aggregates enabled child validity, resolves numeric indices and supports
 * push, insert, removeAt and length.
 * @memberOf module:for-react
 */
export class RgxFormArray extends RgxAbstractControl {
  /** @description Child controls in order. */
  controls: RgxAbstractControl[];
  /** @description Component metadata attached to this array. */
  componentProps?: Partial<FieldProperties> & { model?: KeyValue };

  /**
   * @description Creates a form array.
   * @param {RgxAbstractControl[]} [controls] - Initial child controls.
   * @param {{ validators?: RgxValidatorFn | RgxValidatorFn[] | null; updateOn?: FieldUpdateMode; disabled?: boolean }} [options]
   * Validation options.
   */
  constructor(
    controls: RgxAbstractControl[] = [],
    options: {
      validators?: RgxValidatorFn | RgxValidatorFn[] | null;
      updateOn?: FieldUpdateMode;
      disabled?: boolean;
    } = {}
  ) {
    super(options.validators, options.updateOn ?? "change", options.disabled);
    this.controls = [];
    for (const control of controls) {
      control.setParent(this);
      this.controls.push(control);
    }
    if (this._disabled) this.setDisabledTree(true);
    this._errors = this.computeErrors();
    this._snapshot = this.buildSnapshot();
    if (this._disabled) this.publishTree(false);
  }

  /** @description Number of controls in the array. */
  get length(): number {
    return this.controls.length;
  }

  /** @description Array of child values. */
  override get value(): unknown[] {
    return this.controls.map((control) => control.value);
  }

  /**
   * @description Returns the control at an index.
   * @param {number} index - Array index.
   * @return {RgxAbstractControl | undefined} The control, when present.
   */
  at(index: number): RgxAbstractControl | undefined {
    return this.controls[index];
  }

  /**
   * @description Appends a control.
   * @param {RgxAbstractControl} control - Control to append.
   * @return {void}
   */
  push(control: RgxAbstractControl): void {
    control.setParent(this);
    if (this.disabled) control.setDisabledTree(true);
    this.controls.push(control);
    this.refresh(true, true);
  }

  /**
   * @description Inserts a control at an index.
   * @param {number} index - Insertion index.
   * @param {RgxAbstractControl} control - Control to insert.
   * @return {void}
   */
  insert(index: number, control: RgxAbstractControl): void {
    control.setParent(this);
    if (this.disabled) control.setDisabledTree(true);
    this.controls.splice(index, 0, control);
    this.refresh(true, true);
  }

  /**
   * @description Removes the control at an index.
   * @param {number} index - Index to remove.
   * @return {void}
   */
  removeAt(index: number): void {
    const [removed] = this.controls.splice(index, 1);
    if (!removed) return;
    removed.setParent(null);
    this.refresh(true, true);
  }

  /**
   * @description Resolves a control by path or numeric index.
   * @param {string | (string | number)[]} path - Dot path or segments.
   * @return {RgxAbstractControl | null} The control, or `null` when absent.
   */
  get(path: string | (string | number)[]): RgxAbstractControl | null {
    const tokens = Array.isArray(path)
      ? path
      : String(path).split(".").filter((part) => part.length > 0);
    return resolvePath(this, tokens);
  }

  /**
   * @description Updates child controls from an array value.
   * @param {unknown} value - Array of child values.
   * @param {{ emitEvent?: boolean }} [options] - Pass `emitEvent: false` to skip notifications.
   * @return {void}
   */
  override setValue(
    value: unknown,
    options: { emitEvent?: boolean } = {}
  ): void {
    const source = Array.isArray(value) ? value : [];
    this.controls.forEach((control, index) => {
      if (index < source.length)
        control.setValue(source[index], { emitEvent: false });
    });
    if (!this.disabled) this._dirty = true;
    this.refresh(options.emitEvent !== false, true);
  }

  /**
   * @description Resets every child control and this array's state.
   * @param {unknown} [value] - Optional array of reset values.
   * @return {void}
   */
  override reset(value?: unknown): void {
    const source = Array.isArray(value) ? value : undefined;
    this.controls.forEach((control, index) => {
      control.reset(source ? source[index] : undefined);
    });
    this._dirty = false;
    this._touched = false;
    this._errors = null;
    this.publish(true, true);
  }

  /** @description Direct child controls. */
  protected override childControls(): RgxAbstractControl[] {
    return this.controls;
  }

  /** @description Aggregates enabled child validity and own validators. */
  protected override computeErrors(): RgxValidationErrors | null {
    const errors: RgxValidationErrors = {};
    let hasError = false;
    this.controls.forEach((child, index) => {
      if (child.disabled) return;
      if (!child.valid) {
        hasError = true;
        errors[String(index)] = child.errors ?? { invalid: true };
      }
    });
    for (const validator of this.validators) {
      const result = validator(this);
      if (!result) continue;
      hasError = true;
      mergeErrors(errors, result);
    }
    return hasError ? errors : null;
  }
}

function resolvePath(
  root: RgxFormGroup | RgxFormArray,
  tokens: (string | number)[]
): RgxAbstractControl | null {
  let current: RgxAbstractControl | null = root;
  for (const token of tokens) {
    if (current instanceof RgxFormGroup) {
      current = current.controls[String(token)] ?? null;
    } else if (current instanceof RgxFormArray) {
      const index = Number(token);
      current = Number.isInteger(index)
        ? (current.controls[index] ?? null)
        : null;
    } else {
      return null;
    }
    if (!current) return null;
  }
  return current;
}
