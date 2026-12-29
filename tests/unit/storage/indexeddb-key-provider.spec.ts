import { webcrypto } from "node:crypto";
import {
  DCF_SECURE_STORAGE_KEY_DB,
  DCF_SECURE_STORAGE_KEY_RECORD,
  DCF_SECURE_STORAGE_KEY_STORE,
} from "../../../src/lib/storage/constants";
import { RgxIndexedDbKeyProvider } from "../../../src/lib/storage/RgxIndexedDbKeyProvider";

const savedDescriptors = new Map<string, PropertyDescriptor | undefined>();

function stubGlobal(name: string, value: unknown): void {
  if (!savedDescriptors.has(name)) {
    savedDescriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  });
}

function restoreGlobals(): void {
  for (const [name, descriptor] of savedDescriptors) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete (globalThis as unknown as Record<string, unknown>)[name];
    }
  }
  savedDescriptors.clear();
}

class MemoryIdbFactory {
  readonly records = new Map<string, unknown>();
  private created = false;
  private transactionTail: Promise<void> = Promise.resolve();

  open(name: string): IDBOpenDBRequest {
    const request: Record<string, unknown> = {};
    setTimeout(() => {
      if (name !== DCF_SECURE_STORAGE_KEY_DB) {
        (request["onerror"] as (() => void) | undefined)?.();
        return;
      }
      const database = this.createDatabase();
      request["result"] = database;
      if (!this.created) {
        this.created = true;
        (request["onupgradeneeded"] as (() => void) | undefined)?.();
      }
      (request["onsuccess"] as (() => void) | undefined)?.();
    }, 0);
    return request as unknown as IDBOpenDBRequest;
  }

  storedKey(): unknown {
    return this.records.get(
      `${DCF_SECURE_STORAGE_KEY_STORE}:${DCF_SECURE_STORAGE_KEY_RECORD}`
    );
  }

  private createDatabase(): IDBDatabase {
    const database: Record<string, unknown> = {
      objectStoreNames: {
        contains: (name: string) => name === DCF_SECURE_STORAGE_KEY_STORE,
      },
      createObjectStore: () => ({}),
      close: () => undefined,
      transaction: () => {
        const transaction: Record<string, unknown> = {
          error: null,
          pending: 0,
          completeQueued: false,
        };
        const ready = this.transactionTail;
        let releaseTransaction: () => void = () => undefined;
        this.transactionTail = new Promise<void>(
          (resolve) => (releaseTransaction = resolve)
        );
        const completeIfReady = () => {
          if (
            (transaction["pending"] as number) !== 0 ||
            transaction["completeQueued"]
          ) {
            return;
          }
          transaction["completeQueued"] = true;
          setTimeout(() => {
            (transaction["oncomplete"] as (() => void) | undefined)?.();
            releaseTransaction();
          }, 0);
        };
        const enqueue = <T>(action: () => T): IDBRequest<T> => {
          transaction["pending"] = (transaction["pending"] as number) + 1;
          const request: Record<string, unknown> = {
            result: undefined,
            error: null,
          };
          setTimeout(
            () =>
              void ready.then(() => {
                try {
                  request["result"] = action();
                  (request["onsuccess"] as (() => void) | undefined)?.();
                } catch (error) {
                  request["error"] = error;
                  (request["onerror"] as (() => void) | undefined)?.();
                  transaction["error"] = error;
                  (transaction["onerror"] as (() => void) | undefined)?.();
                } finally {
                  transaction["pending"] = (transaction["pending"] as number) - 1;
                  completeIfReady();
                }
              }),
            0
          );
          return request as unknown as IDBRequest<T>;
        };
        transaction["objectStore"] = () => ({
          get: (key: IDBValidKey) =>
            enqueue(() =>
              this.records.get(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`
              )
            ),
          put: (value: unknown, key: IDBValidKey) =>
            enqueue(() => {
              this.records.set(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`,
                value
              );
              return key;
            }),
          delete: (key: IDBValidKey) =>
            enqueue(() => {
              this.records.delete(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`
              );
            }),
        });
        return transaction as unknown as IDBTransaction;
      },
    };
    return database as unknown as IDBDatabase;
  }
}

describe("RgxIndexedDbKeyProvider", () => {
  let factory: MemoryIdbFactory;

  beforeEach(() => {
    restoreGlobals();
    jest.restoreAllMocks();
    stubGlobal("crypto", webcrypto as unknown as Crypto);
    factory = new MemoryIdbFactory();
  });

  afterEach(() => {
    restoreGlobals();
    jest.restoreAllMocks();
  });

  it("creates one non-extractable key and reuses the stored cryptokey object across providers", async () => {
    const firstProvider = new RgxIndexedDbKeyProvider(
      factory as unknown as IDBFactory
    );
    const key = await firstProvider.getKey();
    const secondProvider = new RgxIndexedDbKeyProvider(
      factory as unknown as IDBFactory
    );

    expect(key.extractable).toBe(false);
    expect(key.algorithm).toMatchObject({ name: "AES-GCM", length: 256 });
    expect(key.usages).toEqual(["encrypt", "decrypt"]);
    expect(factory.storedKey()).toBe(key);
    expect(await secondProvider.getKey()).toBe(key);
    await expect(webcrypto.subtle.exportKey("raw", key)).rejects.toThrow();
  });

  it("memoizes concurrent first calls into one key creation", async () => {
    const provider = new RgxIndexedDbKeyProvider(
      factory as unknown as IDBFactory
    );
    const keys = await Promise.all(
      Array.from({ length: 6 }, () => provider.getKey())
    );

    expect(new Set(keys).size).toBe(1);
    expect(factory.storedKey()).toBe(keys[0]);
  });

  it("chooses the transaction winner across concurrent provider instances", async () => {
    const providers = Array.from(
      { length: 2 },
      () => new RgxIndexedDbKeyProvider(factory as unknown as IDBFactory)
    );
    const keys = await Promise.all(providers.map((provider) => provider.getKey()));
    const stored = factory.storedKey();

    expect(stored).toBe(keys[0]);
    expect(stored).toBe(keys[1]);
  });

  it("deletes persisted key material on reset so the next key is new", async () => {
    const provider = new RgxIndexedDbKeyProvider(
      factory as unknown as IDBFactory
    );
    const previous = await provider.getKey();
    await provider.reset();
    expect(factory.storedKey()).toBeUndefined();

    const next = await provider.getKey();
    expect(next).not.toBe(previous);
    expect(factory.storedKey()).toBe(next);
  });

  it("rejects if indexeddb is unavailable", async () => {
    const provider = new RgxIndexedDbKeyProvider(undefined);
    await expect(provider.getKey()).rejects.toThrow("IndexedDB is unavailable");
  });

  it("rejects if webcrypto is unavailable", async () => {
    stubGlobal("crypto", {
      getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    });
    const provider = new RgxIndexedDbKeyProvider(
      factory as unknown as IDBFactory
    );
    await expect(provider.getKey()).rejects.toThrow("WebCrypto is unavailable");
  });
});
