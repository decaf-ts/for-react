/**
 * @module lib/components/crud-form/types
 * @description Shared types of the CRUD form and field components.
 * @summary Defines the CRUD field options union, the runtime field-options store channel
 * and the button configuration accepted by {@link DecafCrudForm}.
 */
import type { CrudOperations } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { RgxFormParent } from "../../engine/form-controls.js";
import type { InputOption } from "../../engine/interfaces.js";
import type { ButtonExpand } from "../button/theme.js";
import type { ElementColor, ElementFill } from "../../shared/types.js";

/**
 * @description Options accepted by a CRUD field source.
 * @summary Either a ready option array, a sync or async resolver returning options, or a
 * resolver whose result is a registered model class queried through its repository.
 * @typeDef CrudFormFieldOptions
 * @memberOf module:lib/components/crud-form/types
 */
export type CrudFormFieldOptions =
  | InputOption[]
  | (() => InputOption[] | Promise<InputOption[]> | (new (...args: never[]) => Model));

/**
 * @description Subscribable store of per-field CRUD options.
 * @summary Published in the render session globals under `fieldOptionsRegistry` so any
 * depth of CRUD field reads and subscribes to its entry without re-materializing the tree.
 * @interface RgxFieldOptionsStore
 * @memberOf module:lib/components/crud-form/types
 */
export interface RgxFieldOptionsStore {
  /** @description Registers a listener invoked when the registry contents change. */
  subscribe(listener: () => void): () => void;
  /** @description Returns the current immutable registry snapshot. */
  getSnapshot(): Readonly<Record<string, CrudFormFieldOptions>>;
  /** @description Writes the options entry of one field name and notifies listeners. */
  set(name: string, options: CrudFormFieldOptions): void;
  /** @description Replaces the whole registry snapshot and notifies listeners once. */
  replace(options: Record<string, CrudFormFieldOptions>): void;
  /** @description Clears every entry and notifies listeners. */
  reset(): void;
}

/**
 * @description Context handed to a configured `buttons.secondary.disabled` function.
 * @summary Carries the bound model, the CRUD operation and the active form group for form
 * operations only.
 * @interface ICrudFormSecondaryContext
 * @memberOf module:lib/components/crud-form/types
 */
export interface ICrudFormSecondaryContext {
  model?: Model;
  operation?: CrudOperations;
  formGroup?: RgxFormParent;
}

/**
 * @description Shared shape of the configurable form action buttons.
 * @summary Carries the optional icon, its slot and the button presentation overrides.
 * @interface ICrudFormButtonBase
 * @memberOf module:lib/components/crud-form/types
 */
export interface ICrudFormButtonBase {
  icon?: string;
  iconSlot?: "start" | "end";
  expand?: ButtonExpand;
  color?: ElementColor;
  fill?: ElementFill;
}

/**
 * @description Configuration of the CRUD form action buttons.
 * @summary Mirrors the for-angular `ICrudFormButtons`: submit, clear (boolean or object),
 * delete and the optional secondary handler action.
 * @interface ICrudFormButtons
 * @memberOf module:lib/components/crud-form/types
 */
export interface ICrudFormButtons {
  submit?: ICrudFormButtonBase & {
    label?: string;
  };
  clear?:
    | boolean
    | (ICrudFormButtonBase & {
        text?: string;
      });
  delete?: ICrudFormButtonBase & {
    text?: string;
  };
  secondary?: ICrudFormButtonBase & {
    text?: string;
    event?: string;
    disabled?:
      | boolean
      | ((context: ICrudFormSecondaryContext) => boolean);
  };
}
