/**
 * @module lib/storage/crypto
 * @description Shared WebCrypto and binary conversion helpers.
 * @summary Internal helpers used by {@link RgxStorage} and the key providers to
 * access WebCrypto and convert payloads to and from base64 without hitting the
 * argument limit of `String.fromCharCode`.
 */
import { DCF_STORAGE_BASE64_CHUNK_SIZE } from "./constants.js";

/**
 * @description Resolves WebCrypto or fails closed when it is unavailable.
 * @summary Used by the storage encryption path and both key providers so a
 * missing WebCrypto implementation rejects instead of falling back to plaintext.
 * @return {SubtleCrypto} The active WebCrypto subtle implementation.
 * @throws {DOMException} With name `NotSupportedError` when WebCrypto is unavailable.
 * @memberOf module:lib/storage/crypto
 */
export function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new DOMException("WebCrypto is unavailable", "NotSupportedError");
  }
  return subtle;
}

/**
 * @description Encodes bytes without exceeding the argument limit for large stored values.
 * @summary Converts the byte array in chunks so large values do not overflow the
 * `Function.prototype.apply` argument limit of `String.fromCharCode`.
 * @param {Uint8Array} bytes - Raw bytes to encode.
 * @return {string} Base64-encoded payload.
 * @memberOf module:lib/storage/crypto
 */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += DCF_STORAGE_BASE64_CHUNK_SIZE) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, offset + DCF_STORAGE_BASE64_CHUNK_SIZE)
    );
  }
  return btoa(binary);
}

/**
 * @description Decodes a base64 payload to bytes.
 * @param {string} value - Base64-encoded payload.
 * @return {Uint8Array<ArrayBuffer>} Decoded bytes.
 * @memberOf module:lib/storage/crypto
 */
export function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
