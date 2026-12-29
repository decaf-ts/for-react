/**
 * @module lib/engine/SessionRamAdapter
 * @description In-memory adapter flavour with opt-in web storage write-through persistence.
 * @summary Provides {@link SessionRamAdapter}, a thin {@link RamAdapter} extension registered
 * under the `session` alias that hydrates its RAM tables from a web storage entry on first
 * access and persists a full snapshot after every successful mutation.
 */
import {
  Adapter,
  SequenceModel,
  type Sequence,
  type SequenceOptions,
} from "@decaf-ts/core";
import {
  RamAdapter,
  RamConfig,
  RamContext,
  RamStorage,
  type RamFlags,
} from "@decaf-ts/core/ram";
import type { ContextualArgs } from "@decaf-ts/core";
import { onCreate, onUpdate, type PrimaryKeyType } from "@decaf-ts/db-decorators";
import { Metadata, type Constructor } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";

/**
 * @description Web storage-backed record snapshot format.
 * @summary Serialises one RAM table as an ordered list of `[id, record]` tuples, so
 * `Object.entries` round-trips into `Map` tables on hydration.
 */
type Snapshot = Record<string, [PrimaryKeyType, unknown][]>;

/** Fixed audit identity for in-memory sequence records, which have no user session. */
const SESSION_RAM_AUDIT_ACTOR = "session-ram";

function setSequenceActor(
  _context: unknown,
  _data: unknown,
  key: PropertyKey,
  model: Record<PropertyKey, unknown>
): void {
  model[key] = SESSION_RAM_AUDIT_ACTOR;
}

function hasProperty(
  clazz: Constructor<Model>,
  model: Record<string, unknown>,
  prop: string
): boolean {
  if (prop in model) return true;
  return !!Metadata.properties(clazz)?.includes(prop);
}

const SequencedModel = Model as typeof Model & {
  sequenceFor: (model: Constructor<Model>) => SequenceOptions;
  sequenceName: (model: Constructor<Model>, ...parts: string[]) => string;
  tableName: (model: Constructor<Model>) => string;
};

/**
 * @description Extends {@link RamConfig} with the web storage key backing the adapter.
 * @summary `dbName` names the storage entry the adapter hydrates from at boot and persists
 * to on mutations. Defaults to `for-react`.
 * @memberOf module:for-react
 */
export interface SessionRamConfig extends RamConfig {
  dbName?: string;
}

/**
 * @description In-memory adapter with web storage write-through persistence (`localStorage` by
 * default, see {@link SessionRamAdapter.storage}).
 * @summary A thin {@link RamAdapter} extension registered under its own alias (`session`). It
 * hydrates the underlying RAM `Map` storage once, on the first `client` access, from the
 * storage entry named by {@link SessionRamConfig | `conf.dbName`}, and write-through persists
 * the full snapshot after every successful `create` / `update` / `delete` mutation.
 *
 * Snapshots are cleartext JSON. Never store credentials, tokens or sensitive personal data
 * through this adapter.
 * @class SessionRamAdapter
 * @memberOf module:for-react
 */
export class SessionRamAdapter extends RamAdapter {
  private static backing?: Storage;

  /**
   * @description Web storage that backs every instance, `localStorage` unless replaced.
   * @summary Read on each hydrate and persist, so a consumer that keeps other data next to the
   * snapshot reads `SessionRamAdapter.storage` and stays on the same store. Assign
   * `sessionStorage` before the first repository access to drop the data with the tab; assign
   * `undefined` to go back to `localStorage`.
   * @type {Storage}
   */
  static get storage(): Storage {
    if (SessionRamAdapter.backing) return SessionRamAdapter.backing;
    return typeof localStorage !== "undefined"
      ? localStorage
      : (undefined as unknown as Storage);
  }

  static set storage(value: Storage | undefined) {
    SessionRamAdapter.backing = value;
  }

  private readonly persistentDbName: string;

  /**
   * @description Constructs the adapter and names its storage entry.
   * @summary Delegates CRUD/query wiring to the base {@link RamAdapter}; only the storage key
   * (`dbName`, default `for-react`) and the fixed audit actor are captured here.
   * @param {Partial<SessionRamConfig>} [conf] - RAM config plus the backing storage key.
   * @param {string} [alias] - flavour alias to register the adapter under (default `session`).
   */
  constructor(
    conf: Partial<SessionRamConfig> = { user: "", dbName: "for-react" },
    alias: string = "session"
  ) {
    super({ user: conf?.user || SESSION_RAM_AUDIT_ACTOR }, alias);
    this.persistentDbName = conf?.dbName || "for-react";
    const currentAlias = Adapter.current?.alias;
    Adapter.setCurrent(this.alias);
    try {
      onCreate(setSequenceActor, undefined, { priority: 100 })(
        SequenceModel.prototype,
        "createdBy"
      );
      onCreate(setSequenceActor, undefined, { priority: 100 })(
        SequenceModel.prototype,
        "updatedBy"
      );
      onUpdate(setSequenceActor, undefined, { priority: 100 })(
        SequenceModel.prototype,
        "updatedBy"
      );
    } finally {
      if (currentAlias) Adapter.setCurrent(currentAlias);
    }
  }

  /** Syncs a model's sequence to the greatest numeric key currently in its table. */
  private async syncSequence(
    table: string,
    sequence: Sequence,
    minimum?: number
  ): Promise<void> {
    const records = this.client.get(table);
    const maxStored = records
      ? Array.from(records.keys())
          .map(Number)
          .filter((value) => Number.isFinite(value))
          .reduce((max, value) => Math.max(max, value), 0)
      : 0;
    const target = Math.max(maxStored, minimum ?? 0);
    if (target > 0) await sequence.ensureAtLeast(target);
  }

  /**
   * @description Hydrates first, then ensures generated numeric IDs start beyond persisted rows.
   * @param {SequenceOptions} options - Sequence configuration.
   * @param {Partial<RamFlags>} [overrides] - Flag overrides.
   * @return {Promise<Sequence>} The sequence, synced for numeric types.
   */
  override async Sequence(
    options: SequenceOptions,
    overrides?: Partial<RamFlags>
  ): Promise<Sequence> {
    const sequence = await super.Sequence(options, overrides);
    if (
      options.type !== Number &&
      options.type !== Number.name &&
      options.type !== "number"
    )
      return sequence;
    const table = Array.from(this.client.keys()).find(
      (name) => `${name}_pk` === options.name
    );
    if (table) await this.syncSequence(table, sequence);
    return sequence;
  }

  /**
   * @description Hydrates RAM storage from web storage once.
   * @summary Called by the base `Adapter` on the first `client` access; the resulting `Map`
   * is memoized for the adapter's lifetime. Missing, corrupt or unreadable entries hydrate
   * as empty RAM storage rather than failing boot.
   * @return {RamStorage} The hydrated in-memory storage.
   */
  protected override getClient(): RamStorage {
    const client: RamStorage = new Map();
    const storage = SessionRamAdapter.storage;
    if (!storage) return client;
    let raw: string | null = null;
    try {
      raw = storage.getItem(this.persistentDbName);
    } catch {
      return client;
    }
    if (!raw) return client;
    try {
      const snapshot = JSON.parse(raw) as Snapshot;
      if (snapshot && typeof snapshot === "object") {
        for (const [table, records] of Object.entries(snapshot)) {
          if (Array.isArray(records)) client.set(table, new Map(records as [PrimaryKeyType, unknown][]));
        }
      }
    } catch {
      try {
        storage.removeItem(this.persistentDbName);
      } catch {
        // ignore storage cleanup failures
      }
    }
    return client;
  }

  /**
   * @description Persists the full current storage snapshot to web storage.
   * @summary Serialisation is write-through on successful mutations only; it never writes on
   * reads, so hydration-once semantics stay consistent.
   * @return {void}
   */
  private persistToStorage(): void {
    const snapshot: Snapshot = {};
    for (const [table, records] of this.client.entries())
      snapshot[table] = Array.from(records.entries());
    const storage = SessionRamAdapter.storage;
    if (!storage) return;
    try {
      storage.setItem(this.persistentDbName, JSON.stringify(snapshot));
    } catch {
      // ignore quota / privacy mode failures
    }
  }

  /**
   * @description Creates a record, stamps `createdAt` when present and write-through persists.
   * @summary Delegates to `super.create`, syncs numeric sequences once the mutation succeeds
   * and persists the full storage snapshot.
   * @param {Constructor<M>} clazz - Model class being persisted.
   * @param {PrimaryKeyType} id - Primary key of the record.
   * @param {Record<string, unknown>} model - Record payload.
   * @param {...ContextualArgs<RamContext>} args - Contextual arguments.
   * @return {Promise<Record<string, unknown>>} The created record.
   */
  override async create<M extends Model>(
    clazz: Constructor<M>,
    id: PrimaryKeyType,
    model: Record<string, unknown>,
    ...args: ContextualArgs<RamContext>
  ): Promise<Record<string, unknown>> {
    if (hasProperty(clazz, model, "createdAt")) {
      model = Object.assign(model, { createdAt: new Date() });
    }
    const result = await super.create<M>(clazz, id, model, ...args);
    if (typeof id === "number" && Number.isFinite(id)) {
      const sequenceOptions = SequencedModel.sequenceFor(clazz);
      if (
        sequenceOptions.generated &&
        (sequenceOptions.type === Number || sequenceOptions.type === Number.name)
      ) {
        const name =
          sequenceOptions.name || SequencedModel.sequenceName(clazz, "pk");
        const sequence = await super.Sequence({ ...sequenceOptions, name });
        await this.syncSequence(SequencedModel.tableName(clazz), sequence, id);
      }
    }
    this.persistToStorage();
    return result;
  }

  /**
   * @description Updates a record, stamps `updatedAt` when present and write-through persists.
   * @param {Constructor<M>} clazz - Model class being persisted.
   * @param {PrimaryKeyType} id - Primary key of the record.
   * @param {Record<string, unknown>} model - Record payload.
   * @param {...ContextualArgs<RamContext>} args - Contextual arguments.
   * @return {Promise<Record<string, unknown>>} The updated record.
   */
  override async update<M extends Model>(
    clazz: Constructor<M>,
    id: PrimaryKeyType,
    model: Record<string, unknown>,
    ...args: ContextualArgs<RamContext>
  ): Promise<Record<string, unknown>> {
    if (hasProperty(clazz, model, "updatedAt")) {
      model = Object.assign(model, { updatedAt: new Date() });
    }
    const result = await super.update<M>(clazz, id, model, ...args);
    this.persistToStorage();
    return result;
  }

  /**
   * @description Deletes a record and write-through persists the snapshot.
   * @param {Constructor<M>} clazz - Model class being persisted.
   * @param {PrimaryKeyType} id - Primary key of the record.
   * @param {...ContextualArgs<RamContext>} args - Contextual arguments.
   * @return {Promise<Record<string, unknown>>} The deleted record.
   */
  override async delete<M extends Model>(
    clazz: Constructor<M>,
    id: PrimaryKeyType,
    ...args: ContextualArgs<RamContext>
  ): Promise<Record<string, unknown>> {
    const result = await super.delete<M>(clazz, id, ...args);
    this.persistToStorage();
    return result;
  }
}

/**
 * @description Flavour alias the {@link SessionRamAdapter} registers itself under.
 * @summary Mirrors the constructor's default `alias` argument so consumers can reference the
 * `session` flavour symbolically.
 * @memberOf module:for-react
 */
export const SESSION_RAM_FLAVOUR = "session";
