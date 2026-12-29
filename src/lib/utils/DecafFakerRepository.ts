/** @module lib/utils/DecafFakerRepository */
import { DBKeys, InternalError, OperationKeys, Operations } from "@decaf-ts/db-decorators";
import { Constructor, Metadata } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import { faker } from "@faker-js/faker/locale/en";
import { formatDate } from "./helpers.js";
import type { FunctionLike } from "../engine/types.js";

type FakerModel<T extends Model> = string | Model | Constructor<T>;

/**
 * @description Static Faker helpers for generating records from Decaf model metadata.
 * @summary Builds registered model instances with type-aware values, primary-key values,
 * `@generated` property handling and optional operation-aware generation.
 * @class DecafFakerRepository
 * @memberOf module:for-react
 */
export class DecafFakerRepository {
  /**
   * @description Generates Faker-backed model instances.
   * @param {string | Model | Constructor<T>} model - Registered model name, instance or constructor.
   * @param {number} [limit=12] - Number of records to generate.
   * @param {OperationKeys} [operation] - Operation whose handlers gate `@generated` properties.
   * @return {T[]} The generated model instances.
   * @throws {InternalError} When the model is not registered with `@model`.
   */
  static generateData<T extends Model>(
    model: FakerModel<T>,
    limit = 12,
    operation?: OperationKeys
  ): T[] {
    const modelName =
      typeof model === "string"
        ? model
        : typeof model === "function"
          ? model.name
          : model.constructor.name;
    const constructor = Model.get(modelName);
    if (!constructor)
      throw new InternalError(
        `Cannot find model ${modelName}. Was it registered with @model?`
      );
    const instance = new constructor();
    const pk = Model.pk(constructor) as string;
    const generated = this.generatedProps(instance, constructor);
    const properties = Object.keys(instance).filter((prop) => prop !== pk);
    const generators: Record<string, FunctionLike> = {
      [pk]: this.getPkValueFn(constructor, pk),
    };
    for (const prop of properties) {
      if (generated[prop]) {
        if (operation && !this.hasOperationHandler(constructor, prop, operation))
          continue;
        generators[prop] = this.getGeneratedValueFn(
          constructor,
          prop,
          generated[prop]
        );
      } else {
        generators[prop] = this.getPropValueFn(constructor, prop, pk);
      }
    }

    return this.getFakerData<T>(limit, generators, modelName);
  }

  /** Generates primary-key values from the declared key type. */
  private static getPkValueFn(
    constructor: Constructor<Model>,
    pk: string
  ): FunctionLike {
    const type = Metadata.type(constructor, pk)?.name.toLowerCase();
    switch (type) {
      case "number": {
        let value = 0;
        return () => ++value;
      }
      case "array":
        return () => [faker.string.uuid()];
      case "boolean":
        return () => faker.datatype.boolean();
      default:
        return () => faker.string.uuid();
    }
  }

  /** Generates Faker values for model properties. */
  private static getPropValueFn(
    constructor: Constructor<Model>,
    prop: string,
    pk: string
  ): FunctionLike {
    const property = prop.toLowerCase();
    if (property.includes("email")) return () => faker.internet.email();
    if (property.includes("url") || property.includes("website"))
      return () => faker.internet.url();
    if (property.includes("password") || property.includes("secret")) {
      return () =>
        `${faker.string.alpha({ length: 1, casing: "upper" })}${faker.string.alpha({ length: 5, casing: "lower" })}${faker.number.int({ min: 0, max: 9 })}@`;
    }
    if (property === "name") return () => faker.person.fullName();
    const type = Metadata.type(constructor, prop)?.name.toLowerCase();
    switch (type) {
      case "string":
        return () =>
          `${faker.lorem.word()} ${pk === prop ? ` - ${faker.number.int({ min: 1, max: 200 })}` : ""}`;
      case "step":
        return () => faker.lorem.word();
      case "email":
        return () => faker.internet.email();
      case "number":
        return () => faker.number.int({ min: 1, max: 5 });
      case "boolean":
        return () => faker.datatype.boolean();
      case "date":
        return () => new Date();
      case "url":
        return () => faker.internet.url();
      case "array":
        return () => faker.lorem.words({ min: 2, max: 5 }).split(" ");
      default:
        return () => undefined;
    }
  }

  /** Generates values for properties managed by repository decorators. */
  private static getGeneratedValueFn(
    constructor: Constructor<Model>,
    prop: string,
    kind: string
  ): FunctionLike {
    if (kind !== DBKeys.TIMESTAMP) return () => faker.internet.username();
    const handlers = Operations.get(
      constructor,
      prop,
      OperationKeys.ON + OperationKeys.UPDATE
    ) as unknown[] | undefined;
    return handlers?.length
      ? () => faker.date.recent()
      : () => faker.date.past();
  }

  /** Builds generated values as registered Decaf model instances. */
  private static getFakerData<T extends Model>(
    limit: number,
    data: Record<string, FunctionLike>,
    model: string
  ): T[] {
    return Array.from({ length: limit }, () => {
      const item: Record<string, unknown> = {};
      for (const [key, generate] of Object.entries(data)) {
        const value = generate();
        item[key] =
          (value as { constructor?: unknown })?.constructor === Date
            ? formatDate(value as Date)
            : typeof value === "string"
              ? value.trim()
              : value;
      }
      return Model.build(item, model) as T;
    });
  }

  /** Whether the property registers an operation handler for the requested operation. */
  private static hasOperationHandler(
    constructor: Constructor<Model>,
    prop: string,
    operation: OperationKeys
  ): boolean {
    const handlers = Operations.get(
      constructor,
      prop,
      OperationKeys.ON + operation
    ) as unknown[] | undefined;
    return !!handlers?.length;
  }

  /** Collects `@generated` properties and their metadata kinds. */
  private static generatedProps(
    model: Model,
    constructor: Constructor<Model>
  ): Record<string, string> {
    const props: Record<string, string> = {};
    for (const prop of Object.keys(model)) {
      const kind = Metadata.get(
        constructor,
        Metadata.key(DBKeys.GENERATED, prop)
      );
      if (typeof kind !== "string") continue;
      props[prop] = kind;
    }
    return props;
  }
}
