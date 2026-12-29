import { sanitizeHtml } from "../utils/helpers.js";

/**
 * @description Shortens text to a maximum length, appending a trail.
 * @summary Strips HTML tags and trims the input, then truncates to `limit`
 * characters and appends `trail` only when the cleaned text is longer. Returns
 * an empty string for null, undefined or empty input.
 * @param {string} value - The text to shorten.
 * @param {number} [limit=30] - Maximum number of characters to keep.
 * @param {string} [trail="..."] - Suffix appended when truncation occurs.
 * @returns {string} The truncated, tag-free text.
 * @memberOf module:for-react
 * @example
 * truncate("<b>Hello world</b>", 5); // "Hello..."
 */
export function truncate(value: string, limit = 30, trail = "..."): string {
  if (!value) return "";
  const sanitized = (sanitizeHtml(value) as string).trim();
  return sanitized.length > limit
    ? `${sanitized.substring(0, limit)}${trail}`
    : sanitized;
}
