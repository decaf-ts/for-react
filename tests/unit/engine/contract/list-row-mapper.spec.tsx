/**
 * @module tests/unit/engine/contract/list-row-mapper.spec
 * @description Contract tests for the shared list and table row mapper (ported from
 * for-angular `list-row-mapper-contract.spec.ts`).
 * @summary Pins the mapper entry shapes, retained parser references and defensive cache copies
 * returned by {@link RgxRenderingEngine.toItemDefinition}.
 */
import { Model, model } from "@decaf-ts/decorator-validation";
import {
  UIKeys,
  uitablecol,
  uilistmodel,
  uilistprop,
} from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";

const valueParserFn = (): string => "formatted";
const columnParserFn = (): string => "column";

@uilistmodel("ngx-decaf-list-item")
@model()
class ListRowMapperFixture extends Model {
  /** @description Plain title position. */
  @uilistprop("title")
  title!: string;

  /** @description Parser entry mapped from another property. */
  @uilistprop("info", { valueParserFn })
  createdAt!: string;

  /** @description Aliased plain position. */
  @uilistprop("alias")
  aliasValue!: string;

  /** @description Non-table-col sequence decoration kept as a plain string. */
  @uilistprop("sequencedAlias", { sequence: 2 })
  sequenceValue!: string;

  /** @description Extra mapper props outside the contract are dropped. */
  @uilistprop("extra", { class: "ignored-class", valueParserFn })
  extraValue!: string;

  /** @description First table column with a parser. */
  @uitablecol(UIKeys.FIRST, columnParserFn)
  firstColumn!: string;

  /** @description Second table column without a parser. */
  @uitablecol(2)
  secondColumn!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

@uilistmodel("ngx-decaf-list-item")
@model()
class CachedListRowMapperFixture extends Model {
  /** @description Plain title position. */
  @uilistprop("title")
  title!: string;

  /** @description Parser entry mapped from another property. */
  @uilistprop("info", { valueParserFn })
  createdAt!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

@uilistmodel("ngx-decaf-list-item")
@model()
class LateListRowMapperFixture extends Model {
  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

describe("list row mapper contract", () => {
  it("LRM-C1: keeps plain strings for plain and non-column sequence decorations", () => {
    const mapper = RgxRenderingEngine.toItemDefinition(ListRowMapperFixture.name)
      ?.mapper as Record<string, unknown>;
    expect(mapper["title"]).toBe("title");
    expect(mapper["alias"]).toBe("aliasValue");
    expect(mapper["sequencedAlias"]).toBe("sequenceValue");
  });

  it("LRM-C2: stores parser entries with their source property and parser reference", () => {
    const mapper = RgxRenderingEngine.toItemDefinition(ListRowMapperFixture.name)
      ?.mapper as Record<string, unknown>;
    expect(mapper["info"]).toEqual({ property: "createdAt", valueParserFn });
  });

  it("LRM-C3: stores table columns with sequence and optional parser only", () => {
    const mapper = RgxRenderingEngine.toItemDefinition(ListRowMapperFixture.name)
      ?.mapper as Record<string, unknown>;
    expect(mapper["firstColumn"]).toEqual({
      sequence: UIKeys.FIRST,
      valueParserFn: columnParserFn,
    });
    expect(mapper["firstColumn"]).not.toHaveProperty("property");
    expect(mapper["secondColumn"]).toEqual({ sequence: 2 });
    expect(mapper["secondColumn"]).not.toHaveProperty("valueParserFn");
  });

  it("LRM-C4: drops mapper props outside the row entry contract", () => {
    const mapper = RgxRenderingEngine.toItemDefinition(ListRowMapperFixture.name)
      ?.mapper as Record<string, unknown>;
    const entry = mapper["extra"] as Record<string, unknown>;
    expect(entry).toEqual({ property: "extraValue", valueParserFn });
    expect(Object.keys(entry).sort()).toEqual(["property", "valueParserFn"]);
  });

  it("LRM-C5: reuses the cached read and returns independent mapper copies", () => {
    uilistprop("late")(LateListRowMapperFixture.prototype, "late");
    const lateMapper = RgxRenderingEngine.toItemDefinition(
      LateListRowMapperFixture.name
    )?.mapper as Record<string, unknown>;
    expect(lateMapper["late"]).toBe("late");

    const first = RgxRenderingEngine.toItemDefinition(
      CachedListRowMapperFixture.name
    )!;
    const firstMapper = first.mapper as Record<string, unknown>;
    const originalMapper = Object.fromEntries(
      Object.entries(firstMapper).map(([key, entry]) => [
        key,
        typeof entry === "object" && entry !== null ? { ...entry } : entry,
      ])
    );
    const firstEntry = firstMapper["info"];
    if (firstEntry && typeof firstEntry === "object") {
      (firstEntry as Record<string, unknown>)["property"] = "mutated";
    } else {
      firstMapper["info"] = "mutated";
    }
    firstMapper["title"] = "mutated";
    firstMapper["newSlot"] = "extra";
    uilistprop("late")(CachedListRowMapperFixture.prototype, "late");

    const second = RgxRenderingEngine.toItemDefinition(
      CachedListRowMapperFixture.name
    )!;

    expect(second.mapper).toEqual(originalMapper);
    expect((second.mapper as Record<string, unknown>)["late"]).toBeUndefined();
    if (firstEntry && typeof firstEntry === "object") {
      expect((second.mapper as Record<string, unknown>)["info"]).not.toBe(
        firstEntry
      );
    }
  });
});
