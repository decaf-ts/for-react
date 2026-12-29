/**
 * @description Async backend accepted directly, including an initialized Ionic Storage instance.
 * @interface IDcfStorageBackend
 * @memberOf module:lib/storage/interfaces
 */
export interface IDcfStorageBackend {
  /**
   * @description Reads a raw stored value for the given key.
   * @param {string} key - Storage key to read.
   * @return {Promise<unknown>} Raw value, or `null`/`undefined` when absent.
   * @memberOf module:lib/storage/interfaces
   */
  get(key: string): Promise<unknown>;
  /**
   * @description Writes a serialized value under the given key.
   * @param {string} key - Storage key to write.
   * @param {string} value - Serialized value to persist.
   * @return {Promise<unknown>} Backend-specific result; ignored by the storage API.
   * @memberOf module:lib/storage/interfaces
   */
  set(key: string, value: string): Promise<unknown>;
  /**
   * @description Removes a key from the backend.
   * @param {string} key - Storage key to remove.
   * @return {Promise<unknown>} Backend-specific result.
   * @memberOf module:lib/storage/interfaces
   */
  remove(key: string): Promise<unknown>;
  /**
   * @description Clears every value held by the backend.
   * @return {Promise<void>} Resolves when the backend has been cleared.
   * @memberOf module:lib/storage/interfaces
   */
  clear(): Promise<void>;
}

/**
 * @description Supplies a non-extractable AES-GCM 256-bit encryption key.
 * @interface IDcfKeyProvider
 * @memberOf module:lib/storage/interfaces
 */
export interface IDcfKeyProvider {
  /**
   * @description Resolves the encryption key used by {@link RgxStorage}.
   * @return {Promise<CryptoKey>} Non-extractable AES-GCM key.
   * @memberOf module:lib/storage/interfaces
   */
  getKey(): Promise<CryptoKey>;
  /**
   * @description Removes persisted key material and clears any cached key.
   * @return {Promise<void>} Resolves when the provider has been reset.
   * @memberOf module:lib/storage/interfaces
   */
  reset(): Promise<void>;
}

/**
 * @description Global storage configuration; encryption is opt-in through secret or keyProvider.
 * @interface IDcfStorageOptions
 * @memberOf module:lib/storage/interfaces
 */
export interface IDcfStorageOptions {
  /**
   * @description Backend driver; defaults to lazy `localStorage`.
   */
  driver?: IDcfStorageBackend;
  /**
   * @description Passphrase used to derive a PBKDF2 key when no explicit key provider is supplied.
   */
  secret?: string;
  /**
   * @description Explicit key provider; takes precedence over `secret` when both are supplied.
   */
  keyProvider?: IDcfKeyProvider;
}
