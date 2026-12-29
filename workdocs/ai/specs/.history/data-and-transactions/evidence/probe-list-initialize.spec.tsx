/**
 * @module evidence/probe-list-initialize
 * @description Review probe: useRgxList exposes its own `data` getter and `initialize()` writes
 * the composed repository hook's state, so the list never surfaces the initialized data.
 */
import { act, renderHook } from "@testing-library/react";
import { Condition, pk } from "@decaf-ts/core";
import { Model, model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { provideDecafDbAdapter } from "../../../../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../../../../src/lib/engine/SessionRamAdapter";
import { getModelAndRepository } from "../../../../../../src/lib/engine/helpers";
import { useRgxList } from "../../../../../../src/lib/hooks/useRgxList";
import { useRgxRepository } from "../../../../../../src/lib/hooks/useRgxRepository";
import type { DecafRepository } from "../../../../../../src/lib/engine/types";

@model()
class ProbeListInitRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<ProbeListInitRecord> = {}) {
    super(args);
  }
}

describe("probe list initialize", () => {
  let repository: DecafRepository<ProbeListInitRecord>;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "probe-list-init",
    });
    repository = getModelAndRepository("ProbeListInitRecord")!
      .repository as DecafRepository<ProbeListInitRecord>;
    await repository.create(new ProbeListInitRecord({ id: 3, name: "three" }));
  });

  it("surfaces data after initialize on the repository hook", async () => {
    const { result } = renderHook(() =>
      useRgxRepository({
        modelName: "ProbeListInitRecord",
        filter: Condition.attribute<ProbeListInitRecord>("id" as keyof ProbeListInitRecord) as never,
        modelId: 3,
      })
    );
    await act(async () => result.current.initialize());
    // eslint-disable-next-line no-console
    console.log("REPO_DATA_AFTER_INITIALIZE", JSON.stringify(result.current.data));
    expect(result.current.data).toMatchObject([{ id: 3, name: "three" }]);
  });

  it("surfaces data after initialize on the list hook", async () => {
    const { result } = renderHook(() =>
      useRgxList({
        modelName: "ProbeListInitRecord",
        filter: Condition.attribute<ProbeListInitRecord>("id" as keyof ProbeListInitRecord) as never,
        modelId: 3,
      })
    );
    await act(async () => result.current.initialize());
    // eslint-disable-next-line no-console
    console.log("LIST_DATA_AFTER_INITIALIZE", JSON.stringify(result.current.data));
    expect(result.current.data).toMatchObject([{ id: 3, name: "three" }]);
  });
});
