/**
 * @module tests/unit/engine/data/faker-repository.spec
 * @description DecafFakerRepository static metadata-driven generation specs (S1).
 */
import { pk } from "@decaf-ts/core";
import {
  DBKeys,
  InternalError,
  OperationKeys,
  generated,
  onUpdate,
} from "@decaf-ts/db-decorators";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { DecafFakerRepository } from "../../../../src/lib/utils/DecafFakerRepository";

@model()
class FakerFixtureRecord extends Model {
  @pk({ type: String })
  id!: string;

  @required()
  name!: string;

  @required()
  email!: string;

  @required()
  age!: number;

  @required()
  active!: boolean;

  @required()
  website!: string;

  @required()
  tags!: string[];

  @required()
  created!: Date;

  constructor(args: ModelArg<FakerFixtureRecord> = {}) {
    super(args);
  }
}

@model()
class FakerGeneratedRecord extends Model {
  @pk({ type: String })
  id!: string;

  @required()
  @generated("username")
  alias!: string;

  @required()
  @generated(DBKeys.TIMESTAMP)
  updatedStamp!: Date;

  constructor(args: ModelArg<FakerGeneratedRecord> = {}) {
    super(args);
  }
}

function touchUpdatedStamp() {
  return new Date();
}

@model()
class FakerOperationRecord extends Model {
  @pk({ type: String })
  id!: string;

  @required()
  @generated("username")
  alias!: string;

  @required()
  @generated(DBKeys.TIMESTAMP)
  @onUpdate(touchUpdatedStamp)
  updatedStamp!: Date;

  constructor(args: ModelArg<FakerOperationRecord> = {}) {
    super(args);
  }
}

describe("DecafFakerRepository", () => {
  it("generates registered model records with type-aware values", () => {
    const records = DecafFakerRepository.generateData(FakerFixtureRecord);
    expect(records).toHaveLength(12);
    for (const record of records) {
      expect(record).toBeInstanceOf(FakerFixtureRecord);
      expect(typeof record.id).toBe("string");
      expect(record.id.length).toBeGreaterThan(0);
      expect(typeof record.name).toBe("string");
      expect(record.name.length).toBeGreaterThan(0);
      expect(record.email).toContain("@");
      expect(record.age).toBeGreaterThanOrEqual(1);
      expect(record.age).toBeLessThanOrEqual(5);
      expect(typeof record.active).toBe("boolean");
      expect(record.website).toContain("http");
      expect(Array.isArray(record.tags)).toBe(true);
      expect(record.tags.length).toBeGreaterThanOrEqual(2);
      expect(typeof record.created).toBe("string");
    }
  });

  it("fills generated properties and respects operation handlers", () => {
    const generatedRecords = DecafFakerRepository.generateData(
      FakerGeneratedRecord,
      3
    );
    expect(generatedRecords).toHaveLength(3);
    for (const record of generatedRecords) {
      expect(typeof record.alias).toBe("string");
      expect(record.alias.length).toBeGreaterThan(0);
      expect(typeof record.updatedStamp).toBe("string");
    }

    const operationRecords = DecafFakerRepository.generateData(
      FakerOperationRecord,
      2,
      OperationKeys.UPDATE
    );
    expect(operationRecords).toHaveLength(2);
    for (const record of operationRecords) {
      expect(record.updatedStamp).toBeDefined();
      expect(typeof record.updatedStamp).toBe("string");
      expect(record.alias).toBeUndefined();
    }
  });

  it("throws for an unregistered model", () => {
    expect(() =>
      DecafFakerRepository.generateData("MissingFakerModel")
    ).toThrow(InternalError);
    expect(() =>
      DecafFakerRepository.generateData("MissingFakerModel")
    ).toThrow(
      "Cannot find model MissingFakerModel. Was it registered with @model?"
    );
  });
});
