/**
 * @module lib/storage/RgxStorage
 * @description Async storage with optional AES-GCM encryption and a lazy localStorage default.
 * @summary Public operations contain storage and crypto failures; encrypted reads return the raw
 * value when decryption fails so legacy plaintext and unreadable ciphertext stay readable.
 */
import { DCF_STORAGE_IV_LENGTH } from "./constants.js";
import { base64ToBytes, bytesToBase64, getSubtle } from "./crypto.js";
import type {
  IDcfKeyProvider,
  IDcfStorageBackend,
  IDcfStorageOptions,
} from "./interfaces.js";
import { RgxPassphraseKeyProvider } from "./RgxPassphraseKeyProvider.js";

/**
 * @description Static async storage. Strings are read as strings; objects are serialized on write.
 * @summary Encryption is enabled only by an explicit secret or key provider. Public operations
 * contain storage and crypto failures; encrypted reads return the raw value if decryption fails.
 * @class RgxStorage
 * @example
 * ```typescript
 * await RgxStorage.initialize({ secret: applicationSecret });
 * await RgxStorage.set("language", "en");
 * const language = await RgxStorage.get("language");
 * ```
 */
export class RgxStorage {
  private static readonly defaultDriver: IDcfStorageBackend = {
    async get(key) {
      return RgxStorage.resolveStorage()?.getItem(key) ?? null;
    },
    async set(key, value) {
      const storage = RgxStorage.resolveStorage();
      if (!storage) {
        throw new DOMException("Storage is unavailable", "NotSupportedError");
      }
      storage.setItem(key, value);
    },
    async remove(key) {
      RgxStorage.resolveStorage()?.removeItem(key);
    },
    async clear() {
      RgxStorage.resolveStorage()?.clear();
    },
  };
  private static driver: IDcfStorageBackend = RgxStorage.defaultDriver;
  private static keyProvider: IDcfKeyProvider | undefined;
  private static configuredSecret: string | undefined;
  private static configuredKeyProvider: IDcfKeyProvider | undefined;

  /**
   * @description Configures one global backend and optional encryption. Does not erase stored key material.
   * @summary Re-initializing with the same driver, secret and key provider keeps the current
   * configuration, including any persisted salt. Providing `keyProvider` wins over `secret`.
   * @param {IDcfStorageOptions} [options={}] - Backend driver and optional encryption configuration.
   * @return {Promise<void>} Resolves after configuration is applied.
   * @memberOf module:lib/storage/RgxStorage
   */
  static async initialize(options: IDcfStorageOptions = {}): Promise<void> {
    try {
      const driver = options.driver ?? this.defaultDriver;
      if (
        this.driver === driver &&
        this.configuredSecret === options.secret &&
        this.configuredKeyProvider === options.keyProvider
      ) {
        return;
      }
      this.driver = driver;
      this.configuredSecret = options.secret;
      this.configuredKeyProvider = options.keyProvider;
      this.keyProvider =
        options.keyProvider ??
        (options.secret !== undefined
          ? new RgxPassphraseKeyProvider(options.secret, driver)
          : undefined);
    } catch {
      // Configuration access is best-effort, like all public storage operations.
    }
  }

  /**
   * @description Reads a string, null for absent/non-string values, or raw ciphertext on decrypt failure.
   * @param {string} key - Storage key to read.
   * @return {Promise<string | null>} Stored value, or `null` when absent, non-string or failing.
   * @memberOf module:lib/storage/RgxStorage
   */
  static async get(key: string): Promise<string | null> {
    try {
      const value = await this.driver.get(key);
      if (typeof value !== "string") {
        return null;
      }
      if (!this.keyProvider) {
        return value;
      }
      try {
        return await this.decrypt(value, this.keyProvider);
      } catch {
        return value;
      }
    } catch {
      return null;
    }
  }

  /**
   * @description Serializes objects and reports success when the backend write completes without throwing.
   * @param {string} key - Storage key to write.
   * @param {string | object} value - String stored as-is; objects are JSON serialized.
   * @return {Promise<boolean>} `true` when the backend write completed without throwing, `false` otherwise.
   * @memberOf module:lib/storage/RgxStorage
   */
  static async set(key: string, value: string | object): Promise<boolean> {
    try {
      const serialized =
        typeof value === "string" ? value : JSON.stringify(value);
      if (serialized === undefined) {
        return false;
      }
      await this.driver.set(
        key,
        this.keyProvider
          ? await this.encrypt(serialized, this.keyProvider)
          : serialized
      );
      return true;
    } catch {
      return false;
    }
  }

  /**
   * @description Removes a value; unavailable or failing storage is ignored.
   * @param {string} key - Storage key to remove.
   * @return {Promise<void>} Resolves even when the backend is unavailable or throws.
   * @memberOf module:lib/storage/RgxStorage
   */
  static async remove(key: string): Promise<void> {
    try {
      await this.driver.remove(key);
    } catch {
      // Storage removal is best-effort.
    }
  }

  /**
   * @description Clears the backend and resets the encryption provider, even if backend clearing fails.
   * @return {Promise<void>} Resolves after both steps were attempted.
   * @memberOf module:lib/storage/RgxStorage
   */
  static async clear(): Promise<void> {
    try {
      await this.driver.clear();
    } catch {
      // Provider reset must still run when clearing storage fails.
    }
    try {
      await this.keyProvider?.reset();
    } catch {
      // Provider reset is best-effort.
    }
  }

  /**
   * @description Resolves the current global storage on each operation, including in restricted browsers.
   * @return {Storage | null} The current `localStorage`, or `null` when unavailable.
   * @memberOf module:lib/storage/RgxStorage
   */
  private static resolveStorage(): Storage | null {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  /**
   * @description Encrypts UTF-8 text as base64(iv12 || ciphertext-and-tag).
   * @param {string} value - Plaintext to encrypt.
   * @param {IDcfKeyProvider} keyProvider - Provider supplying the AES-GCM key.
   * @return {Promise<string>} Base64-encoded IV-prefixed ciphertext.
   * @memberOf module:lib/storage/RgxStorage
   */
  private static async encrypt(
    value: string,
    keyProvider: IDcfKeyProvider
  ): Promise<string> {
    const subtle = getSubtle();
    const iv = globalThis.crypto.getRandomValues(
      new Uint8Array(DCF_STORAGE_IV_LENGTH)
    );
    const ciphertext = await subtle.encrypt(
      { name: "AES-GCM", iv },
      await keyProvider.getKey(),
      new TextEncoder().encode(value)
    );
    const combined = new Uint8Array(iv.length + ciphertext.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(ciphertext), iv.length);
    return bytesToBase64(combined);
  }

  /**
   * @description Decrypts the compatible IV-prefixed AES-GCM payload.
   * @param {string} value - Base64-encoded IV-prefixed ciphertext.
   * @param {IDcfKeyProvider} keyProvider - Provider supplying the AES-GCM key.
   * @return {Promise<string>} Decrypted UTF-8 text.
   * @throws {DOMException} When the payload is invalid or decryption fails.
   * @memberOf module:lib/storage/RgxStorage
   */
  private static async decrypt(
    value: string,
    keyProvider: IDcfKeyProvider
  ): Promise<string> {
    const subtle = getSubtle();
    const combined = base64ToBytes(value);
    if (combined.length < DCF_STORAGE_IV_LENGTH + 16) {
      throw new DOMException("Invalid ciphertext", "DataError");
    }
    const plaintext = await subtle.decrypt(
      { name: "AES-GCM", iv: combined.slice(0, DCF_STORAGE_IV_LENGTH) },
      await keyProvider.getKey(),
      combined.slice(DCF_STORAGE_IV_LENGTH)
    );
    return new TextDecoder().decode(plaintext);
  }
}
