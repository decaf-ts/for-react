import { webcrypto } from "node:crypto";
import {
  DCF_SECURE_STORAGE_KEY_DB,
  DCF_SECURE_STORAGE_KEY_LABEL,
  DCF_SECURE_STORAGE_KEY_RECORD,
  DCF_SECURE_STORAGE_KEY_STORE,
  DCF_STORAGE_BASE64_CHUNK_SIZE,
  DCF_STORAGE_IV_LENGTH,
  DCF_STORAGE_PBKDF2_ITERATIONS,
  DCF_STORAGE_SALT_LENGTH,
} from "../../../src/lib/storage/constants";
import type {
  IDcfKeyProvider,
  IDcfStorageBackend,
} from "../../../src/lib/storage/interfaces";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { RgxIndexedDbKeyProvider } from "../../../src/lib/storage/RgxIndexedDbKeyProvider";
import * as StorageModule from "../../../src/lib/storage";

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

class MemoryStorageDriver implements IDcfStorageBackend {
  readonly values = new Map<string, string>();
  reads = 0;
  writes = 0;

  async get(key: string): Promise<string | null> {
    this.reads++;
    return this.values.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<boolean> {
    this.writes++;
    this.values.set(key, value);
    return true;
  }

  async remove(key: string): Promise<void> {
    this.values.delete(key);
  }

  async clear(): Promise<void> {
    this.values.clear();
  }
}

class MemoryIdbFactory {
  readonly records = new Map<string, unknown>();
  private created = false;

  open(name: string): IDBOpenDBRequest {
    const request: Record<string, unknown> = {};
    setTimeout(() => {
      if (name !== DCF_SECURE_STORAGE_KEY_DB) return;
      request["result"] = this.database();
      if (!this.created) {
        this.created = true;
        (request["onupgradeneeded"] as (() => void) | undefined)?.();
      }
      (request["onsuccess"] as (() => void) | undefined)?.();
    }, 0);
    return request as unknown as IDBOpenDBRequest;
  }

  private database(): IDBDatabase {
    return {
      objectStoreNames: {
        contains: (name: string) => name === DCF_SECURE_STORAGE_KEY_STORE,
      } as unknown as DOMStringList,
      createObjectStore: () => ({}) as IDBObjectStore,
      close: () => undefined,
      transaction: () => {
        const transaction = { error: null } as IDBTransaction;
        const makeRequest = <T>(run: () => T): IDBRequest<T> => {
          const request = {
            result: undefined,
            error: null,
            onsuccess: null,
          } as unknown as {
            result: T;
            error: DOMException | null;
            onsuccess: ((event: Event) => void) | null;
          };
          setTimeout(() => {
            request.result = run();
            request.onsuccess?.(new Event("success"));
            setTimeout(
              () => transaction.oncomplete?.(new Event("complete")),
              0
            );
          }, 0);
          return request as unknown as IDBRequest<T>;
        };
        transaction.objectStore = (() => ({
          get: (key: IDBValidKey) =>
            makeRequest(() =>
              this.records.get(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`
              )
            ),
          put: (value: unknown, key: IDBValidKey) =>
            makeRequest(() => {
              this.records.set(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`,
                value
              );
              return key;
            }),
          delete: (key: IDBValidKey) =>
            makeRequest(() =>
              void this.records.delete(
                `${DCF_SECURE_STORAGE_KEY_STORE}:${String(key)}`
              )
            ),
        })) as unknown as IDBTransaction["objectStore"];
        return transaction;
      },
    } as unknown as IDBDatabase;
  }
}

class TestKeyProvider implements IDcfKeyProvider {
  calls = 0;
  resets = 0;
  constructor(private readonly key: CryptoKey) {}
  async getKey(): Promise<CryptoKey> {
    this.calls++;
    return this.key;
  }
  async reset(): Promise<void> {
    this.resets++;
  }
}

describe("RgxStorage", () => {
  let driver: MemoryStorageDriver;
  let indexedDb: MemoryIdbFactory;

  beforeEach(async () => {
    restoreGlobals();
    jest.restoreAllMocks();
    stubGlobal("crypto", webcrypto as unknown as Crypto);
    indexedDb = new MemoryIdbFactory();
    stubGlobal("indexedDB", indexedDb as unknown as IDBFactory);
    driver = new MemoryStorageDriver();
    await RgxStorage.initialize({ driver, secret: "test-secret" });
  });

  afterEach(() => {
    restoreGlobals();
    jest.restoreAllMocks();
  });

  it("exports the storage api and constants", () => {
    const exported = StorageModule as unknown as Record<string, unknown>;
    [
      "RgxStorage",
      "RgxIndexedDbKeyProvider",
      "RgxPassphraseKeyProvider",
      "DCF_SECURE_STORAGE_KEY_LABEL",
      "DCF_SECURE_STORAGE_KEY_DB",
      "DCF_SECURE_STORAGE_KEY_STORE",
      "DCF_SECURE_STORAGE_KEY_RECORD",
      "DCF_STORAGE_IV_LENGTH",
      "DCF_STORAGE_BASE64_CHUNK_SIZE",
      "DCF_STORAGE_SALT_LENGTH",
      "DCF_STORAGE_PBKDF2_ITERATIONS",
    ].forEach((name) => expect(exported[name]).toBeDefined());
    expect(DCF_SECURE_STORAGE_KEY_LABEL).toBe("__dcfGK");
    expect(DCF_SECURE_STORAGE_KEY_DB).toBe("dcf-secure-storage");
    expect(DCF_SECURE_STORAGE_KEY_STORE).toBe("dcf-keys");
    expect(DCF_SECURE_STORAGE_KEY_RECORD).toBe("dcf-secure-storage-key");
    expect(DCF_STORAGE_IV_LENGTH).toBe(12);
    expect(DCF_STORAGE_BASE64_CHUNK_SIZE).toBe(0x8000);
    expect(DCF_STORAGE_SALT_LENGTH).toBe(16);
    expect(DCF_STORAGE_PBKDF2_ITERATIONS).toBe(100_000);
  });

  it("round trips secret shortcut strings and json with ciphertext stored in the driver", async () => {
    expect(await RgxStorage.set("message", "plain needle")).toBe(true);
    expect(await RgxStorage.get("message")).toBe("plain needle");
    expect(await RgxStorage.set("record", { count: 4 })).toBe(true);
    expect(await RgxStorage.get("record")).toBe('{"count":4}');

    const encrypted = driver.values.get("message");
    expect(encrypted).toBeTruthy();
    expect(encrypted).not.toContain("plain needle");
    expect(atob(encrypted as string).length).toBeGreaterThanOrEqual(12 + 16);
  });

  it("uses a fresh iv for each encryption of the same value", async () => {
    await RgxStorage.set("first", "same");
    await RgxStorage.set("second", "same");
    expect(driver.values.get("first")).not.toBe(driver.values.get("second"));
  });

  it("keeps legacy plaintext readable when encryption is enabled later", async () => {
    await RgxStorage.initialize({ driver });
    expect(await RgxStorage.set("legacy", "plain legacy value")).toBe(true);
    await RgxStorage.initialize({ driver, secret: "test-secret" });
    expect(await RgxStorage.get("legacy")).toBe("plain legacy value");
  });

  it("stores plain strings by default", async () => {
    await RgxStorage.initialize({ driver });
    expect(await RgxStorage.set("plain", "visible")).toBe(true);
    expect(driver.values.get("plain")).toBe("visible");
    expect(await RgxStorage.get("plain")).toBe("visible");
  });

  it("returns null for missing or non-string values", async () => {
    await RgxStorage.initialize({ driver });
    expect(await RgxStorage.get("missing")).toBeNull();
    jest
      .spyOn(driver, "get")
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce(42);
    for (const raw of [undefined, null, { ok: true }, 42]) {
      expect(await RgxStorage.get(`raw-${String(raw)}`)).toBeNull();
    }
  });

  it("returns ciphertext when a different passphrase is configured", async () => {
    await RgxStorage.set("value", "secret data");
    const ciphertext = driver.values.get("value");
    await RgxStorage.initialize({ driver, secret: "different-secret" });
    expect(await RgxStorage.get("value")).toBe(ciphertext);
  });

  it("uses the explicit IndexedDB provider for string and JSON round trips", async () => {
    await RgxStorage.initialize({
      driver,
      keyProvider: new RgxIndexedDbKeyProvider(indexedDb as unknown as IDBFactory),
    });
    expect(await RgxStorage.set("message", "indexed plaintext")).toBe(true);
    expect(await RgxStorage.get("message")).toBe("indexed plaintext");
    expect(await RgxStorage.set("json", { ok: true })).toBe(true);
    expect(await RgxStorage.get("json")).toBe('{"ok":true}');
    expect(driver.values.get("message")).not.toContain("indexed plaintext");
    expect(
      indexedDb.records.get(
        `${DCF_SECURE_STORAGE_KEY_STORE}:${DCF_SECURE_STORAGE_KEY_RECORD}`
      )
    ).toMatchObject({ type: "secret", extractable: false });
  });

  it("returns raw ciphertext when the explicit IndexedDB key is reset", async () => {
    await RgxStorage.initialize({
      driver,
      keyProvider: new RgxIndexedDbKeyProvider(indexedDb as unknown as IDBFactory),
    });
    await RgxStorage.set("value", "secret data");
    const ciphertext = driver.values.get("value");
    await RgxStorage.clear();
    expect(
      indexedDb.records.has(
        `${DCF_SECURE_STORAGE_KEY_STORE}:${DCF_SECURE_STORAGE_KEY_RECORD}`
      )
    ).toBe(false);
    await driver.set("value", ciphertext as string);
    expect(await RgxStorage.get("value")).toBe(ciphertext);
  });

  it("fails closed when indexeddb is unavailable and leaves the driver untouched", async () => {
    const untouched = new MemoryStorageDriver();
    stubGlobal("indexedDB", undefined);
    await RgxStorage.initialize({
      driver: untouched,
      keyProvider: new RgxIndexedDbKeyProvider(),
    });
    expect(await RgxStorage.set("blocked", "must not persist")).toBe(false);
    expect(untouched.writes).toBe(0);
    expect(await RgxStorage.get("blocked")).toBeNull();
    expect(untouched.reads).toBe(1);
    expect(untouched.writes).toBe(0);
  });

  it("fails closed when webcrypto is unavailable", async () => {
    const untouched = new MemoryStorageDriver();
    await RgxStorage.initialize({
      driver: untouched,
      keyProvider: new RgxIndexedDbKeyProvider(),
    });
    stubGlobal("crypto", {
      getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    });
    expect(await RgxStorage.set("blocked", "must not persist")).toBe(false);
    expect(untouched.writes).toBe(0);
    expect(await RgxStorage.get("blocked")).toBeNull();
    expect(untouched.writes).toBe(0);
  });

  it("honors a custom key provider and resets it during clear", async () => {
    const provider = new TestKeyProvider(
      (await webcrypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      )) as unknown as CryptoKey
    );
    await RgxStorage.initialize({ driver, keyProvider: provider });
    expect(await RgxStorage.set("custom", "provider value")).toBe(true);
    expect(await RgxStorage.get("custom")).toBe("provider value");
    expect(provider.calls).toBeGreaterThan(0);
    await RgxStorage.clear();
    expect(provider.resets).toBe(1);
  });

  it("retains the passphrase salt when initialized again with the same configuration", async () => {
    await RgxStorage.set("stable", "same config");
    const entries = [...driver.values.entries()];
    await RgxStorage.initialize({ driver, secret: "test-secret" });
    expect(await RgxStorage.get("stable")).toBe("same config");
    expect([...driver.values.entries()]).toEqual(entries);
  });

  it("round trips a large string", async () => {
    const largeValue = "large-value-".repeat(16_667);
    expect(await RgxStorage.set("large", largeValue)).toBe(true);
    expect(await RgxStorage.get("large")).toBe(largeValue);
  });

  it("gives an explicit key provider precedence over the secret", async () => {
    const provider = new TestKeyProvider(
      (await webcrypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      )) as unknown as CryptoKey
    );
    await RgxStorage.initialize({ driver, secret: "ignored", keyProvider: provider });
    await RgxStorage.set("value", "custom");
    expect(driver.values.size).toBe(1);
    expect(await RgxStorage.get("value")).toBe("custom");
    expect(provider.calls).toBe(2);
  });

  it("normalizes backend read values and counts every non-throwing write as successful", async () => {
    class IonicStorage {
      readonly values = new Map<string, unknown>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async get(key: string): Promise<any> {
        return this.values.get(key);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async set(key: string, value: any): Promise<any> {
        this.values.set(key, value);
        return value;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async remove(key: string): Promise<any> {
        return this.values.delete(key);
      }
      async clear(): Promise<void> {
        this.values.clear();
      }
    }
    const ionicStorage = new IonicStorage();
    const compatible: IDcfStorageBackend = ionicStorage;
    expect(compatible).toBe(ionicStorage);
    await RgxStorage.initialize({ driver: ionicStorage });
    expect(await RgxStorage.set("value", "")).toBe(true);
    expect(await RgxStorage.get("value")).toBe("");
    expect(await RgxStorage.set("object", { ok: true })).toBe(true);
    expect(ionicStorage.values.get("object")).toBe('{"ok":true}');
    for (const value of [undefined, null, { ok: true }, 42]) {
      ionicStorage.values.set("raw", value);
      expect(await RgxStorage.get("raw")).toBeNull();
    }
    await RgxStorage.remove("value");
    expect(await RgxStorage.get("value")).toBeNull();
    await RgxStorage.clear();
    expect(ionicStorage.values.size).toBe(0);
    jest.spyOn(ionicStorage, "set").mockResolvedValue(false);
    expect(await RgxStorage.set("false-result", "value")).toBe(true);
    jest.restoreAllMocks();
    await RgxStorage.initialize({ driver: ionicStorage, secret: "ionic-secret" });
    expect(await RgxStorage.set("encrypted", "secret value")).toBe(true);
    expect(ionicStorage.values.get("encrypted")).not.toBe("secret value");
    expect(await RgxStorage.get("encrypted")).toBe("secret value");
  });

  it("contains serialization and backend errors and resets providers even after clear failure", async () => {
    const cyclic: Record<string, unknown> = {};
    cyclic["self"] = cyclic;
    expect(await RgxStorage.set("cyclic", cyclic)).toBe(false);
    expect(await RgxStorage.set("undefined", { toJSON: () => undefined })).toBe(
      false
    );
    jest.spyOn(driver, "get").mockRejectedValue(new Error("read failed"));
    expect(await RgxStorage.get("key")).toBeNull();
    jest.spyOn(driver, "set").mockRejectedValue(new Error("write failed"));
    expect(await RgxStorage.set("key", "value")).toBe(false);
    jest.spyOn(driver, "remove").mockRejectedValue(new Error("remove failed"));
    await expect(RgxStorage.remove("key")).resolves.toBeUndefined();
    const provider: IDcfKeyProvider = {
      getKey: jest.fn(),
      reset: jest.fn().mockRejectedValue(new Error("reset failed")),
    };
    await RgxStorage.initialize({ driver, keyProvider: provider });
    jest.spyOn(driver, "clear").mockRejectedValue(new Error("clear failed"));
    await expect(RgxStorage.clear()).resolves.toBeUndefined();
    expect(provider.reset).toHaveBeenCalledTimes(1);
  });
});

function createStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: jest.fn(() => entries.clear()),
    key: jest.fn((index: number) => Array.from(entries.keys())[index] ?? null),
    getItem: jest.fn((key: string) => entries.get(key) ?? null),
    removeItem: jest.fn((key: string) => void entries.delete(key)),
    setItem: jest.fn((key: string, value: string) => void entries.set(key, value)),
  };
}

describe("RgxStorage browser default", () => {
  beforeEach(async () => {
    restoreGlobals();
    jest.restoreAllMocks();
    await RgxStorage.initialize({ driver: new MemoryStorageDriver() });
    await RgxStorage.initialize();
  });
  afterEach(() => {
    restoreGlobals();
    jest.restoreAllMocks();
  });

  it("reads writes removes and clears lazy local storage", async () => {
    const storage = createStorage();
    stubGlobal("localStorage", storage);
    expect(await RgxStorage.get("missing")).toBeNull();
    expect(await RgxStorage.set("key", "value")).toBe(true);
    expect(await RgxStorage.get("key")).toBe("value");
    expect(await RgxStorage.set("record", { count: 3 })).toBe(true);
    expect(storage.getItem("record")).toBe('{"count":3}');
    await RgxStorage.remove("key");
    expect(storage.getItem("key")).toBeNull();
    await RgxStorage.clear();
    expect(storage.length).toBe(0);
  });

  it("resolves storage again for each call", async () => {
    const first = createStorage();
    const second = createStorage();
    stubGlobal("localStorage", first);
    await RgxStorage.set("key", "first");
    stubGlobal("localStorage", second);
    expect(await RgxStorage.get("key")).toBeNull();
    await RgxStorage.set("key", "second");
    expect(first.getItem("key")).toBe("first");
    expect(second.getItem("key")).toBe("second");
  });

  it("contains ssr denied property access quota and operation errors", async () => {
    stubGlobal("localStorage", undefined);
    expect(await RgxStorage.get("key")).toBeNull();
    expect(await RgxStorage.set("key", "value")).toBe(false);
    await expect(RgxStorage.remove("key")).resolves.toBeUndefined();
    await expect(RgxStorage.clear()).resolves.toBeUndefined();
    const storage = createStorage();
    stubGlobal("localStorage", storage);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("blocked");
      },
    });
    expect(await RgxStorage.get("key")).toBeNull();
    expect(await RgxStorage.set("key", "value")).toBe(false);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      writable: true,
      value: storage,
    });
    for (const operation of ["getItem", "setItem", "removeItem", "clear"] as const) {
      jest.spyOn(storage, operation).mockImplementation(() => {
        throw new Error("storage failed");
      });
    }
    expect(await RgxStorage.get("key")).toBeNull();
    expect(await RgxStorage.set("key", "value")).toBe(false);
    await expect(RgxStorage.remove("key")).resolves.toBeUndefined();
    await expect(RgxStorage.clear()).resolves.toBeUndefined();
  });
});
