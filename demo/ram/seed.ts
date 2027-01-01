/**
 * @module app/ram/seed
 * @description In-memory database seeding helper for SessionRamAdapter.
 * @summary Ported from the for-angular demo seed: populates canonical seed data for
 * CategoryModel and ListOnlyModel in the SessionRamAdapter database, idempotently on
 * application bootstrap.
 */
import { Adapter, Repository } from "@decaf-ts/core";
import type { PrimaryKeyType } from "@decaf-ts/db-decorators";
import { Model, type ModelConstructor } from "@decaf-ts/decorator-validation";
import {
  DecafFakerRepository,
  SESSION_RAM_FLAVOUR,
  SessionRamAdapter,
} from "../../src/lib";
import {
  CATEGORY_PERIOD_OPTIONS,
  CategoryModel,
} from "../models/CategoryModel";
import { ListOnlyModel } from "../models/ListOnlyModel";

let adapter: SessionRamAdapter | undefined;

/**
 * @description Ensures a SessionRamAdapter instance is created and set as current.
 * @return {SessionRamAdapter} The active SessionRamAdapter instance.
 */
export function ensureRamAdapter(): SessionRamAdapter {
  try {
    adapter = Adapter.get(SESSION_RAM_FLAVOUR) as SessionRamAdapter;
  } catch {
    // Not registered yet
  }
  if (!adapter) {
    try {
      adapter = new SessionRamAdapter({ user: "user", dbName: "for-react" });
    } catch {
      try {
        adapter = Adapter.get(SESSION_RAM_FLAVOUR) as SessionRamAdapter;
      } catch {
        adapter = undefined;
      }
    }
  }
  Adapter.setCurrent(SESSION_RAM_FLAVOUR);
  return adapter as SessionRamAdapter;
}

const models: ModelConstructor<Model>[] = [CategoryModel, ListOnlyModel];

/**
 * @description Seeds CategoryModel and ListOnlyModel with faker records (six each).
 * @param {boolean} [reset=false] - When true, deletes existing records before seeding.
 * @return {Promise<void>} Resolves once the seed completes.
 */
export async function seedRamData(reset = false): Promise<void> {
  for (const model of models) {
    ensureRamAdapter();
    const repo = Repository.forModel(model);
    const existing = await repo.select().execute();
    const pk = Model.pk(model);

    if (reset) {
      for (const item of existing) {
        if (item[pk] !== undefined) {
          await repo.delete(item[pk] as unknown as PrimaryKeyType);
        }
      }
    }

    const currentRecords = reset ? [] : existing;
    if (model === CategoryModel && !reset) {
      for (const record of existing as CategoryModel[]) {
        if (
          !CATEGORY_PERIOD_OPTIONS.some(
            (option) => option.value === record.sets
          )
        ) {
          await repo.update(
            new CategoryModel({
              ...record,
              sets: CATEGORY_PERIOD_OPTIONS[0].value,
            })
          );
        }
      }
    }
    const data = DecafFakerRepository.generateData(model, 6);
    if (model === CategoryModel) {
      for (const category of data as CategoryModel[]) {
        category.sets = CATEGORY_PERIOD_OPTIONS[0].value;
      }
    }
    for (const seed of data.slice(currentRecords.length)) {
      await repo.create(seed);
    }
  }
}
