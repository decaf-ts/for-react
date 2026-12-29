/**
 * @file General helper utilities used across the library.
 * @description Small, reusable helpers for window/document access, date handling,
 * string manipulation, simple mapping and environment detection.
 * @summary Backs the UI components and services with browser-safe utilities such as
 * {@link getWindow}, {@link getWindowDocument}, date formatting, item mapping and the
 * window event emitter. Individual exports are documented inline.
 */

import { OperationKeys } from '@decaf-ts/db-decorators';
import { InjectableRegistryImp, InjectablesRegistry } from '@decaf-ts/injectable-decorators';
import { Primitives } from '@decaf-ts/decorator-validation';
import { Logging } from '@decaf-ts/logging';
import { LayoutGridGaps } from '@decaf-ts/ui-decorators';
import { KeyValue, StringOrBoolean } from '../engine/types.js';
import type { IMenuItem } from '../engine/interfaces.js';
import { FunctionLike } from '../engine/types.js';
import type { RgxTranslateService } from '../services/RgxTranslateService.js';
import { ComponentKeys, FORM_LAYOUT_GAP, FormLayoutGaps, InputComponentErrors } from './constants.js';

const log = Logging.for('for-react');

/**
 * @description Supported form layout gap values.
 * @summary Derived from {@link FormLayoutGaps}: `default | small | medium | large | none`.
 * @memberOf module:for-react
 */
export type FormLayoutGap = (typeof FormLayoutGaps)[keyof typeof FormLayoutGaps];

/**
 * @description One-level partial override shape accepted by {@link mergeTheme}.
 * @summary Scalar keys keep the base type; object keys accept a partial of the nested map.
 * @memberOf module:for-react
 */
export type ThemeOverride<T extends object> = {
  [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K];
};

/**
 * @description Retrieves the global window object.
 * @summary Provides a safe way to access the global window object. It uses
 * `globalThis` to ensure compatibility across different JavaScript environments
 * and is the core function used by other window-related utilities.
 * @returns {Window} The global window object, augmented with arbitrary properties.
 * @memberOf module:for-react
 */
export function getWindow(): Window & KeyValue {
  return (globalThis as KeyValue)?.['window'] as Window & KeyValue;
}

let injectableRegistry: InjectablesRegistry;

/**
 * @description Retrieves the singleton instance of the injectables registry
 * @summary This function implements the singleton pattern for the InjectablesRegistry.
 * It returns the existing registry instance if one exists, or creates a new instance
 * if none exists. The registry is used to store and retrieve injectable dependencies
 * throughout the application.
 *
 * @return {InjectablesRegistry} The singleton injectables registry instance
 *
 * @function getInjectablesRegistry
 * @memberOf module:for-react
 */
export function getInjectablesRegistry(): InjectablesRegistry {
  if (!injectableRegistry)
    injectableRegistry = new InjectableRegistryImp();
  return injectableRegistry;
}

/**
 * @description Determines if the application is running in development mode
 * @summary This function checks whether the application is currently running in a development
 * environment. It inspects the Node `NODE_ENV` setting and, when a context string is
 * provided, checks the window environment and hostname against it. This is useful for
 * enabling development-specific features or logging.
 *
 * @param {string} [context='localhost'] - The context string to check against the current environment
 * @return {boolean} True if the application is running in development mode, false otherwise
 *
 * @function isDevelopmentMode
 * @memberOf module:for-react
 */
export function isDevelopmentMode(context: string = 'localhost'): boolean {
  const proc = (globalThis as KeyValue)['process'] as
    | { env?: Record<string, string | undefined> }
    | undefined;
  const isDev = proc?.env?.NODE_ENV !== 'production';
  if (!context)
    return isDev;
  const win = getWindow();
  const env = (win?.['env'] || {}) as KeyValue;
  return (
    isDev ||
    String(env['CONTEXT'] || '').toLowerCase() !== context.toLowerCase() ||
    !!win?.['location']?.hostname?.includes(context)
  );
}

/**
 * @description Dispatches a custom event to the document window
 * @summary This function creates and dispatches a custom event to the browser window.
 * It's useful for cross-component communication or for triggering application-wide events.
 * The function allows specifying the event name, detail data, and additional event properties.
 *
 * @param {string} name - The name of the custom event to dispatch
 * @param {unknown} detail - The data to include in the event's detail property
 * @param {object} [props] - Optional additional properties for the custom event
 * @return {void}
 *
 * @function windowEventEmitter
 * @memberOf module:for-react
 */
export function windowEventEmitter(
  name: string,
  detail: unknown,
  props?: object
): void {
  const data = Object.assign(
    {
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: detail,
    },
    props || {}
  );
  (getWindow() as Window).dispatchEvent(new CustomEvent(name, data));
}
/**
 * @description Retrieves a property from the window's document object
 * @summary This function provides a safe way to access properties on the window's document object.
 * It uses the getWindowDocument function to get a reference to the document, then accesses
 * the specified property. This is useful for browser environment interactions that need
 * to access document properties.
 *
 * @param {string} key - The name of the property to retrieve from the document object
 * @return {any} The value of the specified property, or undefined if the document or property doesn't exist
 *
 * @function getOnWindowDocument
 * @memberOf module:for-react
 */
export function getOnWindowDocument(key: string): Document | undefined {
  const doc = getWindowDocument();
  if (!doc) return undefined;
  return ((doc as unknown as KeyValue)?.[key] as Document) || undefined;
}

/**
 * @description Retrieves the document object from the window
 * @summary This function provides a safe way to access the document object from the window.
 * It uses the getOnWindow function to retrieve the 'document' property from the window object.
 * This is useful for browser environment interactions that need access to the document.
 *
 * @return {Document | undefined} The window's document object, or undefined if it doesn't exist
 *
 * @function getWindowDocument
 * @memberOf module:for-react
 */
export function getWindowDocument(): Document | undefined {
  return getOnWindow('document') as Document;
}

/**
 * @description Retrieves a property from the window object
 * @summary This function provides a safe way to access properties on the window object.
 * It uses the getWindow function to get a reference to the window, then accesses
 * the specified property. This is useful for browser environment interactions that need
 * to access window properties or APIs.
 *
 * @param {string} key - The name of the property to retrieve from the window object
 * @return {unknown | undefined} The value of the specified property, or undefined if the window or property doesn't exist
 *
 * @function getOnWindow
 * @memberOf module:for-react
 */
export function getOnWindow(key: string): unknown | undefined {
  return getWindow()?.[key];
}

/**
 * @description Sets a property on the window object
 * @summary This function provides a way to set properties on the window object.
 * It uses the getWindow function to get a reference to the window, then sets
 * the specified property to the provided value. This is useful for storing
 * global data or functions that need to be accessible across the application.
 *
 * @param {string} key - The name of the property to set on the window object
 * @param {any} value - The value to assign to the property
 * @return {void}
 *
 * @function setOnWindow
 * @memberOf module:for-react
 */
export function setOnWindow(key: string, value: unknown): void {
  getWindow()[key] = value;
}

/**
 * @description Retrieves the width of the browser window
 * @summary This function provides a convenient way to get the current width of the browser window.
 * It uses the getOnWindow function to access the 'innerWidth' property of the window object.
 * This is useful for responsive design implementations and viewport-based calculations.
 *
 * @return {number | undefined} The current width of the browser window in pixels
 *
 * @function getWindowWidth
 * @memberOf module:for-react
 */
export function getWindowWidth(): number {
  return getOnWindow('innerWidth') as number || 0;
}

/**
 * @description Checks if a value is  not undefined
 * @summary This utility function determines whether a given value is not undefined.
 * It's a simple wrapper that makes code more readable when checking for defined values.
 * The function is particularly useful for checking StringOrBoolean properties that might be undefined.
 *
 * @param {StringOrBoolean | undefined} prop - The property to check
 * @return {boolean} True if the property is not undefined, false otherwise
 *
 * @function isNotUndefined
 * @memberOf module:for-react
 */
export function isNotUndefined(prop: StringOrBoolean | undefined): boolean {
  return (prop !== undefined) as boolean;
}

/**
 * @description Generates a locale string from a class name or instance
 * @summary This utility function converts a class name or instance into a locale string
 * that can be used for internationalization purposes. It handles different input types
 * (string, function, or object) and applies formatting rules to generate a consistent
 * locale identifier. For short names (less than 3 parts), it reverses the dot-separated
 * string. For longer names, it uses the last part as a prefix and joins the rest with
 * underscores. A string that already contains a dot is returned unchanged.
 *
 * @param {string|FunctionLike|object} instance - The input to generate the locale from (class name, constructor, or instance)
 * @param {string} [suffix] - Optional string to append to the instance name before processing
 * @return {string} A formatted locale string derived from the input
 *
 * @function getLocaleFromClassName
 * @memberOf module:for-react
 */
export function getLocaleFromClassName(
  instance: string | FunctionLike | KeyValue,
  suffix?: string
): string {
  if (typeof instance !== Primitives.STRING)
    instance = (instance as FunctionLike).name || (instance as object)?.constructor?.name;

  if (typeof instance === 'string' && instance.includes('.')) {
    return instance;
  }

  let name: string | string[] = instance as string;

  if (suffix)
    name = `${instance}${suffix.charAt(0).toUpperCase() + suffix.slice(1)}`;

  name = name.replace(/_|-/g, '').replace(/(?:^\w|[A-Z]|\b\w)/g, (word: string, index: number) => {
      if (index > 1) word = '.' + word;
      return word.toLowerCase();
    }).split('.');

  if (name.length < 3)
    return name.reverse().join('.');

  const preffix = name[name.length - 1];
  name.pop();
  name = name.join('_');
  return `${preffix}.${name}`;
}



/**
 * @description Retrieves the current locale language
 * @summary This utility function gets the current locale language based on the user's browser settings.
 * It provides a consistent way to access the user's language preference throughout the application.
 * The function returns the browser's navigator.language value, defaulting to 'en' if not available.
 *
 * @return {string} The current locale language (e.g., 'en', 'fr')
 *
 * @function getLocaleLanguage
 * @memberOf module:for-react
 */
export function getLocaleLanguage(): string {
  const win = getWindow();
  return (win as Window).navigator.language || "en";
  // return win?.[WINDOW_KEYS.LANGUAGE_SELECTED] || (win.navigator.language || '').split('-')[0] || "en";
}



/**
 * @description Generates a random string or number of specified length
 * @summary This utility function creates a random string of a specified length.
 * It can generate either alphanumeric strings (including uppercase and lowercase letters)
 * or numeric-only strings. This is useful for creating random IDs, temporary passwords,
 * or other random identifiers throughout the application.
 *
 * @param {number} [length=8] - The length of the random value to generate
 * @param {boolean} [onlyNumbers=false] - Whether to generate only numeric characters
 * @return {string} A randomly generated string of the specified length and character set
 *
 * @function generateRandomValue
 * @memberOf module:for-react
 */
export function generateRandomValue(length: number = 8, onlyNumbers: boolean = false): string {
  const chars = onlyNumbers
    ? '0123456789'
    : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++)
    result += chars.charAt(Math.floor(Math.random() * chars.length));

  return result;
}


/**
 * @description Converts a string representation of a boolean or a boolean value to a boolean type.
 * @summary This utility function handles conversion of string-based boolean values ('true', 'false')
 * to actual boolean types. It performs case-insensitive string comparison and returns the
 * corresponding boolean value. This is particularly useful when parsing configuration values,
 * URL parameters, or form inputs that may come as strings but need to be used as booleans.
 *
 * @param {'true' | 'false' | boolean} prop - The value to convert. Can be the string 'true', 'false', or a boolean
 * @returns {boolean} The boolean representation of the input value. Returns true if the input is the string 'true' or boolean true, false otherwise
 *
 * @function stringToBoolean
 * @memberOf module:for-react
 */
export function stringToBoolean(prop: 'true' | 'false' | boolean): boolean {
  if (typeof prop === 'string')
    prop = prop.toLowerCase() === 'true' ? true : false;
  return prop;
}


/**
 * @description Checks if a value is a valid Date object.
 * @summary This validation function determines whether a given value represents a valid date.
 * It handles multiple input types including Date objects, timestamp numbers, and date strings.
 * For string inputs, it supports ISO 8601 format (YYYY-MM-DD) with or without time components.
 * The function performs comprehensive validation including regex pattern matching and Date
 * object creation to ensure the date is not only parseable but also represents a real date.
 *
 * @param {string | Date | number} date - The value to check. Can be a Date object, a timestamp number, or a date string
 * @returns {boolean} Returns true if the value is a valid Date object (not NaN), otherwise false
 *
 * @function isValidDate
 * @memberOf module:for-react
 */
export function isValidDate(date: string | Date | number): boolean {
  try {
    return (date instanceof Date && !isNaN(date as unknown as number)) || (() => {
      const testRegex = new RegExp(/^\d{4}-\d{2}-\d{2}$/).test(date as string)
      if (typeof date !== Primitives.STRING || !(date as string)?.includes('T') && !testRegex)
         return false;

     date = (date as string).split('T')[0];
    if (!new RegExp(/^\d{4}-\d{2}-\d{2}$/).test(date))
      return false;

    return !!(new Date(date));
   })();
  } catch(error: unknown) {
    log.for(isValidDate).error(error as Error | string);
    return false;
  }
}

/**
 * @description Formats a date into a localized string representation.
 * @summary This function converts a date value into a formatted string according to a specified
 * or system locale. It accepts multiple input formats (Date objects, timestamps, or date strings)
 * and returns a consistently formatted date string in DD/MM/YYYY format. If the input date is
 * invalid, an invalid `Date` instance returns an empty string and any other input returns its
 * string form. The function automatically
 * uses the system locale if none is provided and handles string format conversions by replacing
 * forward slashes with hyphens for proper Date parsing.
 *
 * @param {string | Date | number} date - The date to format. Can be a Date object, a timestamp number, or a date string
 * @param {string} [locale] - The locale to use for formatting. If not provided, the system's locale will be used
 * @returns {Date | string} A formatted date string in the format DD/MM/YYYY according to the specified locale,
 *                          or `""` for an invalid `Date` instance, or the string form of any other invalid input
 *
 * @function formatDate
 * @memberOf module:for-react
 */
export function formatDate(date: string | Date | number, locale?: string | undefined): Date | string {

  if (!locale)
    locale = getLocaleLanguage();

  if (typeof date === 'string' || typeof date === 'number')
    date = new Date(typeof date === 'string' ? date.replace(/\//g, '-') : date);

  if (!isValidDate(date))
    return date instanceof Date ? '' : `${date}`;
  const r = date.toLocaleString(locale, {
      year: "numeric",
      day: "2-digit",
      month: '2-digit'
  });


  return r;
}

/**
 * @description Attempts to parse a date string, Date object, or number into a valid Date object.
 * @summary This function provides robust date parsing functionality that handles the specific
 * format "DD/MM/YYYY HH:MM:SS:MS". It first validates the input date, and if already valid,
 * returns it as-is. For string inputs, it parses the date and time components separately,
 * extracts numeric values, and constructs a new Date object. The function includes validation
 * to ensure the resulting Date object is valid and logs a warning if parsing fails.
 * Returns null for invalid or unsupported date formats.
 *
 * @param {string | Date | number} date - The date to parse. Can be a Date object, a timestamp number,
 *                                        or a date string in the format "DD/MM/YYYY HH:MM:SS:MS"
 * @returns {Date | null} A valid Date object if parsing is successful, or null if the date is invalid
 *                        or doesn't match the expected format
 *
 * @function parseToValidDate
 * @memberOf module:for-react
 */
export function parseToValidDate(date: string | Date | number): Date | null {
  if (isValidDate(date))
    return date as Date;

  if (!`${date}`.includes('/'))
    return null;

  const [dateString, timeString] = (date as string).split(' ');
  const [day, month, year] = dateString.split('/').map(Number);
  const [hours, minutes, seconds, milliseconds] = timeString.split(':').map(Number);
  date = new Date(year, month - 1, day, hours, minutes, seconds, milliseconds);

  if (!isValidDate(date)) {
    console.warn('parseToValidDate - Invalid date format', date);
    return null;
  }

  return date;
}


/**
 * @description Resolves the source property named by a mapper entry.
 * @summary String entries map directly; object entries use their property override
 * or mapper key. Nullish and non-object entries pass through unchanged.
 * @param {unknown} entry - Mapper entry to resolve.
 * @param {string} key - Output key associated with the entry.
 * @returns {unknown} Source property name or path.
 * @memberOf module:for-react
 */
export function mapperProperty(entry: unknown, key: string): unknown {
  if (entry === null || typeof entry !== 'object') return entry;
  return (entry as { property?: string }).property ?? key;
}

/**
 * @description Maps an item using direct property paths or unified mapper entries.
 * @summary Keeps legacy string behavior while resolving object entries through their
 * property override or mapper key. Dotted paths are walked through the source object;
 * date values are formatted and nullish mapped values fall back to the source property.
 * @param {KeyValue} item - Source record.
 * @param {KeyValue} mapper - Mapping rules keyed by output property.
 * @param {KeyValue} [props] - Additional properties merged into each mapped result.
 * @returns {KeyValue} The mapped item.
 * @function itemMapper
 * @memberOf module:for-react
 */
export function itemMapper(item: KeyValue, mapper: KeyValue, props?: KeyValue): KeyValue {
  return Object.entries(mapper).reduce((accum: KeyValue, [key, entry]) => {
    const prop = mapperProperty(entry, key) as string | null | undefined;
    let value: unknown = item?.[prop as string] || '';
    if (!prop) {
      accum[key] = prop;
    } else {
      const arrayValue = prop.split('.');
      if (arrayValue.length === 1) {
        accum[key] = value;
      } else {
        for (const propValue of arrayValue) {
          const current = value as KeyValue;
          value = !value
            ? item[propValue]
            : (typeof current === 'string' ? JSON.parse(current) : current)[propValue];
        }
        if (isValidDate(new Date(value as string | number | Date)))
          value = `${formatDate(value as string | number | Date)}`;
        accum[key] = value === null || value === undefined ? prop : value;
      }
    }
    return Object.assign({}, props || {}, accum);
  }, {});
}

/**
 * @description Maps an array of data objects using a provided mapper object.
 * @summary This function transforms an array of objects by applying mapping rules to each item
 * using the itemMapper function. It processes each element in the data array and creates
 * new mapped objects based on the mapper configuration. The function includes validation
 * to ensure meaningful data: if a mapped item contains only null/undefined values, it
 * preserves the original item instead. This prevents data loss during transformation.
 * Returns an empty array if the input data is null, undefined, or empty.
 *
 * @template T - The type of the resulting mapped items
 * @param {T[]} data - The array of data objects to be mapped
 * @param {KeyValue} mapper - An object that defines the mapping rules
 * @param {KeyValue} [props] - Additional properties to be included in the mapped items
 * @returns {T[]} The array of mapped items. If an item in the original array does not have any non-null values after mapping,
 *                the original item is returned instead
 *
 * @function dataMapper
 * @memberOf module:for-react
 */
export function dataMapper<T>(data: T[], mapper: KeyValue, props?: KeyValue): T[] {
  if (!data || !data.length) return [];
  return data.reduce((accum: T[], curr) => {
    const item = itemMapper(curr as KeyValue, mapper, props) as T;
    const hasValues =
      [...new Set(Object.values(item as T[]))].filter((value) => value).length >
      0;
    accum.push(hasValues ? item : curr);
    return accum;
  }, []);
}

/**
 * @description Removes focus from the currently active DOM element
 * @summary This utility function blurs the currently focused element in the document,
 * effectively removing focus traps that might prevent proper navigation or keyboard
 * interaction. It safely accesses the document's activeElement and calls blur() if
 * an element is currently focused. This is useful for accessibility and user experience
 * improvements, particularly when closing modals or dialogs.
 *
 * @return {void}
 *
 * @function removeFocusTrap
 * @memberOf module:for-react
 */
export function removeFocusTrap(): void {
  const doc = getWindowDocument();
  if (doc?.activeElement)
    (doc.activeElement as HTMLElement)?.blur();
}

/**
 * @description Cleans and normalizes whitespace in a string value
 * @summary This utility function trims leading and trailing whitespace from a string
 * and replaces multiple consecutive whitespace characters with a single space.
 * Optionally converts the result to lowercase for consistent text processing.
 * This is useful for normalizing user input, search terms, or data sanitization.
 *
 * @param {string} value - The string value to clean and normalize
 * @param {boolean} [lowercase=false] - Whether to convert the result to lowercase
 * @return {string} The cleaned and normalized string
 *
 * @function cleanSpaces
 * @memberOf module:for-react
 */
export function cleanSpaces(value: string = "", lowercase: boolean = false): string {
  value = `${value}`.trim().replace(/\s+/g, ' ');
  return lowercase ? value.toLowerCase() : value;
}


/**
 * @description Determines if the user's system is currently in dark mode
 * @summary This function checks the user's color scheme preference using the CSS media query
 * '(prefers-color-scheme: dark)'. It returns a boolean indicating whether the system is
 * currently set to dark mode. This is useful for implementing theme-aware functionality
 * and adjusting UI elements based on the user's preferred color scheme.
 *
 * @return {Promise<boolean>} True if the system is in dark mode, false otherwise
 *
 * @function isDarkMode
 * @memberOf module:for-react
 */
export async function isDarkMode(): Promise<boolean> {
  const {matches} = getWindow().matchMedia('(prefers-color-scheme: dark)');
  return matches;
}

/**
 * @description Filters out strings containing or not containing a specific substring from an array or space-separated string.
 * @summary This function removes or retains strings based on whether they include the specified substring.
 * If the input is a single string, it is split into an array using spaces as delimiters before filtering.
 *
 * @param {string | string[]} original - The input string or array of strings to filter.
 * @param {string} value - The substring to filter by.
 * @param {boolean} [contain=true] - Determines the filtering behavior. If true, retains strings containing the substring; otherwise, removes them.
 * @returns {string} A string that contains or excludes the specified substring based on the `contain` parameter.
 *
 * @function filterString
 * @memberOf module:for-react
 */
export function filterString(original: string | string[], value: string, contain: boolean = true): string {
  if (typeof original === Primitives.STRING)
    original = (original as string).split(' ');
   return ((original as string[]).filter(str =>
    contain ?
      str.includes(value) : !str.includes(value)
  ) || []).join(' ');
}

/**
 * @description Finds the icon for a menu entry by label.
 * @summary Performs a case-insensitive lookup of the label in the supplied menu
 * and returns the matching icon.
 * @param {string} label - The menu label to look up.
 * @param {IMenuItem[]} menu - The menu items to search.
 * @returns {string} The matching icon, or an empty string when no entry matches or it has no icon.
 * @memberOf module:for-react
 */
export function getMenuIcon(label: string, menu: IMenuItem[]): string {
  const item = menu.find((m) => m.label?.toLowerCase() === label.toLowerCase());
  return item?.icon || '';
}

/**
 * @description Converts a string or Date value into a Date.
 * @summary Returns Date instances unchanged and parses strings, appending a
 * midnight time when only a date portion is present.
 * @param {string | Date} value - The value to convert.
 * @returns {Date} The resulting Date instance.
 * @memberOf module:for-react
 */
export function dateFromString(value: string | Date): Date {
  if (value instanceof Date) return value;
  const dateArray = value.includes('T') ? value.split('T') : value.split(' ');
  return new Date(dateArray.length === 1 ? `${value}T00:00:00` : value);
}

/**
 * @description Checks whether a string is valid Base64 or a Base64 data URL.
 * @summary Validates against standard Base64 and data-URL patterns.
 * @param {string} value - The string to validate.
 * @returns {boolean} True when the value matches a supported Base64 form.
 * @memberOf module:for-react
 */
export function isValidBase64(value: string): boolean {
  if (!value?.trim()?.length) return false;
  const pure = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
  const dataUrl =
    /^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,[A-Za-z0-9+/]+={0,2}$/;
  return pure.test(value) || dataUrl.test(value);
}

/**
 * @description Removes HTML tags from a string.
 * @summary Strips markup from string input and returns non-string values
 * unchanged.
 * @param {string} content - The content to strip.
 * @returns {unknown} The stripped string, or the original non-string value.
 * @memberOf module:for-react
 */
export function stripHTML(content: string): unknown {
  if (typeof content === Primitives.STRING) {
    return content.replace(/<[^>]*>/g, '');
  }
  return content;
}

/**
 * @description Resolves a length from a number or array-like value.
 * @summary Returns numeric input unchanged and otherwise reads the `length`
 * property, defaulting to zero.
 * @param {number | unknown[] | undefined} value - The value to measure.
 * @returns {number} The resolved length.
 * @memberOf module:for-react
 */
export function asLength(value: number | unknown[] | undefined): number {
  if (typeof value === 'number') return value;
  return value?.length || 0;
}

/**
 * @description Reads a nested value by dot-notation path.
 * @summary Walks the object along the path, returning undefined when any segment
 * is missing.
 * @param {Record<string, unknown>} obj - The object to read from.
 * @param {string} path - The dot-separated path to resolve.
 * @returns {unknown} The resolved value, or undefined when the path cannot be followed.
 * @memberOf module:for-react
 */
export function getByPath(
  obj: Record<string, unknown>,
  path: string
): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>))
      return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj);
}

/**
 * @description Checks whether a value represents a finite number.
 * @summary Rejects empty strings and values that do not coerce to a finite number.
 * @param {string | number} value - The value to test.
 * @returns {boolean} True when the value is a finite number.
 * @memberOf module:for-react
 */
export function isNumber(value: string | number): boolean {
  return String(value) !== '' && Number.isFinite(Number(value));
}

/**
 * @description Determines whether an operation owns reactive form state.
 * @summary READ and DELETE are display operations; all other or absent operations
 * remain form operations.
 * @param {string | undefined} operation - CRUD operation to classify.
 * @returns {boolean} True when the operation uses form state.
 * @function isFormOperation
 * @memberOf module:for-react
 */
export function isFormOperation(operation: string | undefined): boolean {
  return operation !== OperationKeys.READ && operation !== OperationKeys.DELETE;
}

/**
 * @description Resolves the final title text for a component.
 * @summary Applies the default title key when no title is provided and optionally
 * translates the resulting locale-qualified key through the translation service.
 * @param {string} title - The component title or translation key to resolve.
 * @param {string} locale - The locale prefix used when the title is not already qualified.
 * @param {boolean} [translatable=true] - Whether to translate the resolved title key.
 * @param {RgxTranslateService} translateService - The service used to resolve translated phrases.
 * @returns {Promise<string>} The translated title, or the original title when translation is
 * disabled or no translated phrase is available.
 * @function getComponentFinalTitle
 * @memberOf module:for-react
 */
export async function getComponentFinalTitle(
  title: string,
  locale: string,
  translatable: boolean = true,
  translateService: RgxTranslateService
): Promise<string> {
  title = title?.length ? title : ComponentKeys.title;
  if (translatable) {
    let composed = title?.length ? title : ComponentKeys.title;
    // An undefined/empty locale would prefix the literal `undefined.`; compose
    // only bare titles for a real locale namespace.
    if (locale && !composed.includes('.')) {
      composed = `${locale}.${title}`;
    }
    return (await translateService.phrase(composed)) ?? title;
  }
  return title;
}

/**
 * @description Removes HTML tags from string content.
 * @summary Returns string content with markup removed and leaves non-string
 * values unchanged for callers that pass through loosely typed input.
 * @param {string} content - Content to sanitize.
 * @returns {unknown} Sanitized text or the original non-string value.
 * @function sanitizeHtml
 * @memberOf module:for-react
 */
export function sanitizeHtml(content: string): unknown {
  if (typeof content === Primitives.STRING) {
    return content.replace(/<[^>]*>/g, '');
  }
  return content;
}

/**
 * @description Joins a file `accept` list into the native input attribute value.
 * @summary Lets the `accept` input be authored as a `string | string[]` while
 * the native `<input type="file">` attribute always receives a comma-separated string.
 * @param {string | string[] | undefined} accept - The configured accept list.
 * @returns {string} The comma-separated accept attribute value, or an empty string when unset.
 * @function resolveAcceptAttribute
 * @memberOf module:for-react
 */
export function resolveAcceptAttribute(accept: string | string[] | undefined): string {
  if (!accept) return '';
  return Array.isArray(accept) ? accept.join(',') : accept;
}

/**
 * @description Validates a selected file against accepted types and a maximum size.
 * @summary Enforces `accept` and `maxFileSize` consistently: `accept` entries may be
 * `*`, `mime/*` wildcards, exact mime types or extensions; `maxFileSize` is compared
 * in bytes.
 * @param {File} file - The file to validate.
 * @param {string | string[] | undefined} accept - The accepted types, or `undefined`/`*` to allow any.
 * @param {number | undefined} maxFileSize - The maximum allowed size in bytes, or `undefined`/`0` to skip the check.
 * @returns {true | string} `true` when the file passes both checks, otherwise the matching
 * {@link InputComponentErrors} key.
 * @function validateFileConstraints
 * @memberOf module:for-react
 */
export function validateFileConstraints(
  file: File,
  accept: string | string[] | undefined,
  maxFileSize: number | undefined
): true | string {
  if (accept && accept !== '*') {
    const acceptedExtensions = (Array.isArray(accept) ? accept : accept.split(',')).map((ext) =>
      ext.trim().toLowerCase()
    );
    const accepted = acceptedExtensions.some((ext) => {
      if (ext === '*') return true;
      if (ext.endsWith('/*')) return file.type.toLowerCase().startsWith(ext.slice(0, -1));
      if (ext.includes('/')) return file.type.toLowerCase() === ext;
      return file.name.toLowerCase().endsWith(`.${ext.replace(/^\./, '')}`);
    });
    if (!accepted) return InputComponentErrors.notAllowed;
  }
  if (maxFileSize && file.size > maxFileSize) return InputComponentErrors.maxSize;
  return true;
}

/**
 * @description Copies a string to the system clipboard.
 * @summary Writes the text with the async Clipboard API (`navigator.clipboard.writeText`)
 * when running in a secure context. When the API is unavailable or `writeText`
 * rejects, falls back to a hidden `<textarea>` with `document.execCommand('copy')`.
 * Always resolves without throwing.
 * @param {string} data - The text to copy to the clipboard.
 * @returns {Promise<void>} Resolves once the copy attempt has completed.
 * @function copyToClipboard
 * @memberOf module:for-react
 */
export async function copyToClipboard(data: string): Promise<void> {
  const win = getWindow() as (Window & KeyValue) | undefined;
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (clipboard && win?.isSecureContext) {
    try {
      await clipboard.writeText(data);
      return;
    } catch {
      // Fall through to the textarea fallback.
    }
  }
  if (typeof document === 'undefined' || !document.body) return;
  const textarea = document.createElement('textarea');
  textarea.value = data;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    if (typeof document.execCommand === 'function') {
      document.execCommand('copy');
    }
  } catch {
    // Copy failures are swallowed; the call always resolves.
  } finally {
    document.body.removeChild(textarea);
  }
}

/**
 * @description Escapes HTML-significant characters in a plain string.
 * @summary Replaces `&`, `<`, `>`, `"` and `'` with their HTML entities so untrusted
 * text can be embedded in markup or `{0}`-style interpolations destined for HTML
 * bindings without executing.
 * @param {unknown} value - The value to convert to text and escape.
 * @returns {string} The escaped text.
 * @function escapeHtml
 * @memberOf module:for-react
 */
export function escapeHtml(value: unknown): string {
  return `${value}`.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string
  );
}

/**
 * @description Checks whether a value can be accessed as a string-keyed object.
 * @summary Arrays also satisfy this runtime object check; no prototype or own-property validation is performed.
 * @param value - Value to inspect.
 * @returns Whether `value` is a non-null object.
 * @function isObject
 * @memberOf module:for-react
 */
export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * @description Reads a property from an unknown object-like value.
 * @summary Returns `undefined` when the source is not an object or the property is nullish;
 * otherwise returns the property unchanged without validating or cloning it.
 * @param source - Object-like value to read.
 * @param key - Property name to read.
 * @returns Property value, or `undefined` when unavailable.
 * @function getInObject
 * @memberOf module:for-react
 */
export const getInObject = (source: unknown, key: string): unknown | undefined => {
  if (!isObject(source)) return undefined;
  const value = source[key];
  return value ?? undefined;
};

/**
 * @description Reads the resolved hidden flag from definition properties.
 * @summary Evaluates `props.visibility.hidden === true` without inspecting authored `props.hidden`.
 * @param {Record<string, unknown> | undefined} props - Definition properties object.
 * @returns {boolean} `true` when `props.visibility.hidden` is `true`, otherwise `false`.
 * @function isDefinitionVisibilityHidden
 * @memberOf module:for-react
 */
export function isDefinitionVisibilityHidden(props: Record<string, unknown> | undefined): boolean {
  return (props?.['visibility'] as Record<string, unknown> | undefined)?.['hidden'] === true;
}

/**
 * @description Result of evaluating resolved visibility and `includeHidden` inheritance for a definition node.
 * @interface IDefinitionVisibility
 * @memberOf module:for-react
 */
export interface IDefinitionVisibility {
  /** @description Whether the definition is denied by a render/show gate. */
  renderDenied: boolean;
  /** @description Whether the definition (or an ancestor) is hidden by `props.visibility.hidden === true`. */
  isBooleanHidden: boolean;
  /** @description Whether `includeHidden` is active on the node or inherited from its context. */
  includeHidden: boolean;
  /** @description Whether the node should be omitted from rendering, forms and layout. */
  shouldSkip: boolean;
  /** @description Whether the node should be rendered visually hidden (`visibility.hidden === true` with `includeHidden === true`). */
  shouldRenderHidden: boolean;
}

/**
 * @description Resolves visibility and `includeHidden` opt-in for a definition node.
 * @summary Reads only `props.visibility.hidden === true`, never authored `props.hidden`,
 * and inherits both `hidden` and `includeHidden` from the supplied context.
 * @param {Record<string, unknown> | undefined} definition - Definition node (or object carrying `props` and `renderSatisfied`).
 * @param {Object} [context] - Inherited visibility context from an ancestor or session.
 * @param {boolean} [context.inheritedHidden=false] - Whether an ancestor is hidden.
 * @param {boolean} [context.inheritedIncludeHidden=false] - Whether an ancestor or session sets `includeHidden: true`.
 * @param {string} [context.operation] - Active CRUD operation context (kept for signature compatibility).
 * @returns {IDefinitionVisibility} Resolved visibility flags.
 * @function resolveDefinitionVisibility
 * @memberOf module:for-react
 */
export function resolveDefinitionVisibility(
  definition: Record<string, unknown> | undefined,
  context: {
    inheritedHidden?: boolean;
    inheritedIncludeHidden?: boolean;
    operation?: string;
  } = {}
): IDefinitionVisibility {
  const props = (definition?.['props'] as Record<string, unknown> | undefined) ?? {};
  const renderDenied = definition?.['renderSatisfied'] === false;
  const includeHidden = Boolean(context.inheritedIncludeHidden) || props['includeHidden'] === true;
  const isBooleanHidden = Boolean(context.inheritedHidden) || isDefinitionVisibilityHidden(props);
  return {
    renderDenied,
    isBooleanHidden,
    includeHidden,
    shouldSkip: renderDenied || (isBooleanHidden && !includeHidden),
    shouldRenderHidden: !renderDenied && isBooleanHidden && includeHidden,
  };
}

/**
 * @description Resolves the gap of a form component's own layout grid.
 * @summary Returns the value when it is one of `FormLayoutGaps`. The grid vocabulary
 * of `LayoutGridGaps` is accepted too, with its grid meaning: `collapse` resolves to
 * `none` and the empty `LayoutGridGaps.none` to `default`. Anything else (unset or
 * unknown) resolves to {@link FORM_LAYOUT_GAP} (`medium`).
 * @param {unknown} value - The `gap` input, or the `gap` model prop when the input is unset.
 * @returns {FormLayoutGap} A valid form gap.
 * @function resolveFormLayoutGap
 * @memberOf module:for-react
 */
export function resolveFormLayoutGap(value: unknown): FormLayoutGap {
  if (value === LayoutGridGaps.collapse) return FormLayoutGaps.none;
  if (value === LayoutGridGaps.none) return FormLayoutGaps.default;
  return (Object.values(FormLayoutGaps) as unknown[]).includes(value) ? (value as FormLayoutGap) : FORM_LAYOUT_GAP;
}

/**
 * @description Merges a partial theme override over a base theme, one level deep.
 * @summary Returns a new object; every top-level key absent from `override` (or set
 * to `undefined`) keeps the base value. When both the base and override values for a
 * key are plain objects, they are merged one level; any other value replaces the base
 * value. Neither argument is mutated.
 * @template T - Theme object type.
 * @param {T} base - Base theme object (never mutated).
 * @param {Partial<T>} [override] - Optional partial theme override.
 * @returns {T} A new theme object with the override applied.
 * @function mergeTheme
 * @memberOf module:for-react
 */
export function mergeTheme<T extends object>(base: T, override?: ThemeOverride<T>): T {
  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  if (!override) return merged as T;
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const baseValue = merged[key];
    merged[key] =
      isObject(value) &&
      !Array.isArray(value) &&
      isObject(baseValue) &&
      !Array.isArray(baseValue)
        ? { ...baseValue, ...value }
        : value;
  }
  return merged as T;
}
