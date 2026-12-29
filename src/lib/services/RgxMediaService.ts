/**
 * @module lib/services/RgxMediaService
 * @description Store for color scheme and viewport size, with dark-mode opt-in,
 * storage persistence, palette crossfades and sanitized SVG loading.
 * @summary The service exposes a cached immutable snapshot for
 * `useSyncExternalStore`, resolves the color scheme with the opt-in gate, persists
 * `dcf-color-scheme` through {@link RgxStorage}, applies `dcf-palette-dark` to the
 * document root and serves SVG markup through an allowlist sanitizer.
 */
import { ReactEngineKeys, WindowColorSchemes } from "../engine/constants.js";
import type { IWindowResizeEvent } from "../engine/interfaces.js";
import { RgxStorage } from "../storage/RgxStorage.js";
import { getWindow, getWindowDocument } from "../utils/helpers.js";

/**
 * @description Supported window color schemes derived from {@link WindowColorSchemes}.
 * @memberOf module:lib/services/RgxMediaService
 */
export type WindowColorScheme =
  (typeof WindowColorSchemes)[keyof typeof WindowColorSchemes];

/**
 * @description Immutable snapshot published by {@link RgxMediaService}.
 * @summary Used directly with `useSyncExternalStore`; the same object is returned
 * until the color scheme or the viewport size changes.
 * @memberOf module:lib/services/RgxMediaService
 */
export interface IRgxMediaSnapshot {
  /**
   * @description Active color scheme (`light` or `dark`).
   */
  colorScheme: WindowColorScheme;
  /**
   * @description Whether the active scheme is dark.
   */
  isDark: boolean;
  /**
   * @description Current viewport dimensions.
   */
  size: IWindowResizeEvent;
}

/**
 * @description Store for color scheme, dark-mode persistence, viewport size and
 * SVG loading.
 * @summary Resolves to light unless dark mode was opted in through
 * {@link RgxMediaService.allowDarkMode}; a stored `dcf-color-scheme` preference
 * and an explicit `initTheme` default still apply without the opt-in. Subscribers
 * receive a new snapshot only when the scheme or the viewport size changes.
 * @class RgxMediaService
 * @example
 * ```typescript
 * RgxMediaService.allowDarkMode();
 * const media = new RgxMediaService();
 * await media.initTheme();
 * const snapshot = media.getSnapshot();
 * ```
 */
export class RgxMediaService {
  /**
   * @description Key used to persist user theme preferences in storage.
   */
  public static readonly STORAGE_THEME_KEY = "dcf-color-scheme";

  /**
   * @description Whether the host application opted in to dark mode.
   * @summary Set to `true` by {@link RgxMediaService.allowDarkMode}. Without it the
   * service resolves to light unless a stored preference or an explicit
   * `initTheme` default supplies a scheme; the system preference is not followed.
   */
  private static darkModeAllowed = false;

  /**
   * @description Marks the dark-mode contract as opted in by the host application.
   * @summary Call before creating or hydrating the service. Without this opt-in the
   * service resolves to light and does not subscribe to system preference changes.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  public static allowDarkMode(): void {
    RgxMediaService.darkModeAllowed = true;
  }

  private readonly listeners = new Set<() => void>();
  private colorScheme: WindowColorScheme;
  private size: IWindowResizeEvent;
  private snapshot: IRgxMediaSnapshot;
  private resizeListenerBound = false;
  private mediaQueryListenerBound = false;
  private mediaQuery?: MediaQueryList;
  private mediaQueryHandler?: (event: MediaQueryListEvent) => void;
  private themeRevision = 0;
  private destroyed = false;
  private storageHydration?: Promise<WindowColorScheme | null>;
  private paletteTransition?: ViewTransition;
  private pendingScheme?: WindowColorScheme;
  private preferenceWrite: Promise<void> = Promise.resolve();

  constructor() {
    const initialScheme = this.resolveFallbackColorScheme();
    this.colorScheme = initialScheme;
    this.size = this.snapshotSize();
    this.snapshot = this.buildSnapshot();
    if (this.isBrowser()) {
      this.setupThemeListeners();
      void this.hydrateTheme();
    }
  }

  private readonly resizeHandler = (): void => {
    if (this.destroyed) return;
    const next = this.snapshotSize();
    if (
      next.width === this.size.width &&
      next.height === this.size.height
    ) {
      return;
    }
    this.size = next;
    this.snapshot = this.buildSnapshot();
    this.notify();
  };

  /**
   * @description Resolves the window object for the current runtime.
   * @return {Window | undefined} The active window, or `undefined` on the server.
   * @memberOf module:lib/services/RgxMediaService
   */
  private get windowRef(): Window | undefined {
    return getWindow() as Window | undefined;
  }

  /**
   * @description Resolves the document object for the current runtime.
   * @return {Document | undefined} The active document, or `undefined` on the server.
   * @memberOf module:lib/services/RgxMediaService
   */
  private get documentRef(): Document | undefined {
    return (
      (typeof document !== "undefined" ? document : undefined) ??
      getWindowDocument()
    );
  }

  /**
   * @description Reports whether the runtime provides a browser window.
   * @return {boolean} True when a window is available.
   * @memberOf module:lib/services/RgxMediaService
   */
  private isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  /**
   * @description Builds a fresh immutable snapshot from the current state.
   * @return {IRgxMediaSnapshot} A new snapshot object.
   * @memberOf module:lib/services/RgxMediaService
   */
  private buildSnapshot(): IRgxMediaSnapshot {
    return {
      colorScheme: this.colorScheme,
      isDark: this.colorScheme === WindowColorSchemes.dark,
      size: this.size,
    };
  }

  /**
   * @description Notifies every subscriber after the snapshot changed.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }

  /**
   * @description Reads the current viewport dimensions.
   * @return {IWindowResizeEvent} Width and height of the active window, or zeros.
   * @memberOf module:lib/services/RgxMediaService
   */
  private snapshotSize(): IWindowResizeEvent {
    if (!this.isBrowser()) {
      return { width: 0, height: 0 };
    }
    const win = this.windowRef;
    return {
      width: win?.innerWidth || 0,
      height: win?.innerHeight || 0,
    };
  }

  /**
   * @description Resolves the fallback used until stored preferences are available:
   * the provided default, then the opted-in system preference, otherwise light.
   * @param {WindowColorScheme} [defaultScheme] - Explicit fallback scheme.
   * @return {WindowColorScheme} The resolved fallback scheme.
   * @memberOf module:lib/services/RgxMediaService
   */
  private resolveFallbackColorScheme(
    defaultScheme?: WindowColorScheme
  ): WindowColorScheme {
    if (!this.isBrowser()) {
      return defaultScheme || WindowColorSchemes.light;
    }
    if (!RgxMediaService.darkModeAllowed) {
      return defaultScheme || WindowColorSchemes.light;
    }
    if (
      defaultScheme === WindowColorSchemes.dark ||
      defaultScheme === WindowColorSchemes.light
    ) {
      return defaultScheme;
    }
    return this.getSystemColorScheme();
  }

  /**
   * @description Reads storage before applying a theme; later user actions supersede an in-flight read.
   * @param {WindowColorScheme} [defaultScheme] - Explicit fallback scheme.
   * @return {Promise<void>} Resolves after the hydration attempt.
   * @memberOf module:lib/services/RgxMediaService
   */
  private async hydrateTheme(defaultScheme?: WindowColorScheme): Promise<void> {
    const revision = ++this.themeRevision;
    const stored = await (this.storageHydration ??=
      this.getStoredColorScheme());
    if (this.destroyed || revision !== this.themeRevision) return;
    void this.applyColorScheme(
      stored ?? this.resolveFallbackColorScheme(defaultScheme),
      false
    );
  }

  /**
   * @description Initializes the application theme during bootstrap or module load.
   * @summary Adds the `has-dark-mode` marker, hydrates processed storage/default/OS
   * preferences and wires the system listeners.
   * @param {WindowColorScheme} [defaultScheme] - Optional fallback scheme when no stored preference exists.
   * @return {Promise<void>} Resolves after the theme was applied.
   * @memberOf module:lib/services/RgxMediaService
   */
  async initTheme(defaultScheme?: WindowColorScheme): Promise<void> {
    if (!this.isBrowser()) return;
    this.documentRef?.documentElement?.classList?.add("has-dark-mode");
    await this.hydrateTheme(defaultScheme);
    this.setupThemeListeners();
  }

  /**
   * @description Retrieves the user's stored theme preference.
   * @return {Promise<WindowColorScheme | null>} Stored scheme or `null` if none is set or invalid.
   * @memberOf module:lib/services/RgxMediaService
   */
  async getStoredColorScheme(): Promise<WindowColorScheme | null> {
    await this.preferenceWrite;
    const stored = await RgxStorage.get(RgxMediaService.STORAGE_THEME_KEY);
    if (
      stored === WindowColorSchemes.dark ||
      stored === WindowColorSchemes.light
    ) {
      return stored;
    }
    return null;
  }

  /**
   * @description Queries the operating system preference via CSS media query.
   * @return {WindowColorScheme} `dark` if the system prefers dark mode, otherwise `light`.
   * @memberOf module:lib/services/RgxMediaService
   */
  getSystemColorScheme(): WindowColorScheme {
    if (!this.isBrowser()) return WindowColorSchemes.light;
    try {
      const win = this.windowRef;
      if (typeof win?.matchMedia === "function") {
        return win.matchMedia(
          `(prefers-color-scheme: ${WindowColorSchemes.dark})`
        ).matches
          ? WindowColorSchemes.dark
          : WindowColorSchemes.light;
      }
    } catch {
      // Fallback on error.
    }
    return WindowColorSchemes.light;
  }

  /**
   * @description Clears the stored theme preference, returning theme resolution to the system preference.
   * @return {Promise<void>} Resolves when the preference is removed and the scheme applied.
   * @memberOf module:lib/services/RgxMediaService
   */
  async clearStoredColorScheme(): Promise<void> {
    this.themeRevision++;
    this.storageHydration = undefined;
    const removal = (this.preferenceWrite = this.preferenceWrite.then(() =>
      RgxStorage.remove(RgxMediaService.STORAGE_THEME_KEY)
    ));
    const systemScheme = this.getSystemColorScheme();
    const applied = this.applyColorScheme(systemScheme, true);
    await Promise.all([removal, applied]);
  }

  /**
   * @description Sets the application color scheme explicitly.
   * @summary Persists the preference through {@link RgxStorage} and updates the
   * document root class; `'system'` clears the preference and follows OS settings.
   * @param {WindowColorScheme | 'system'} scheme - Target color scheme or `'system'`.
   * @return {Promise<void>} Resolves when the write and the apply completed.
   * @memberOf module:lib/services/RgxMediaService
   */
  async setColorScheme(scheme: WindowColorScheme | "system"): Promise<void> {
    if (scheme === "system") {
      await this.clearStoredColorScheme();
      return;
    }
    if (
      scheme !== WindowColorSchemes.dark &&
      scheme !== WindowColorSchemes.light
    ) {
      return;
    }
    this.themeRevision++;
    this.storageHydration = undefined;
    const persistence = (this.preferenceWrite = this.preferenceWrite.then(
      async () => {
        await RgxStorage.set(RgxMediaService.STORAGE_THEME_KEY, scheme);
      }
    ));
    const applied = this.applyColorScheme(scheme, true);
    await Promise.all([persistence, applied]);
  }

  /**
   * @description Toggles between light and dark color schemes.
   * @summary Inverts the current or pending scheme, persists the preference and returns the new scheme.
   * @return {WindowColorScheme} The newly applied color scheme.
   * @memberOf module:lib/services/RgxMediaService
   */
  toggleDarkMode(): WindowColorScheme {
    const current = this.pendingScheme ?? this.colorScheme;
    const next: WindowColorScheme =
      current === WindowColorSchemes.dark
        ? WindowColorSchemes.light
        : WindowColorSchemes.dark;
    void this.setColorScheme(next);
    return next;
  }

  /**
   * @description Applies the scheme to the document root and notifies subscribers.
   * @summary A user change crossfades with a view transition when the browser has
   * one and motion is not reduced; class and snapshot then change together one
   * frame later. Startup and system changes apply at once.
   * @param {WindowColorScheme} scheme - Scheme to apply.
   * @param {boolean} byUser - Whether the user asked for it.
   * @return {Promise<void>} Resolves when the class and snapshot carry the scheme.
   * @memberOf module:lib/services/RgxMediaService
   */
  private applyColorScheme(
    scheme: WindowColorScheme,
    byUser: boolean
  ): Promise<void> {
    this.paletteTransition?.skipTransition();
    this.paletteTransition = undefined;
    this.pendingScheme = undefined;

    const doc = this.isBrowser() ? this.documentRef : undefined;
    const root = doc?.documentElement;
    root?.removeAttribute("data-dcf-palette-transition");
    const fade =
      byUser &&
      typeof doc?.startViewTransition === "function" &&
      !this.windowRef?.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
      root?.classList.contains(ReactEngineKeys.DARK_PALETTE_CLASS) !==
        (scheme === WindowColorSchemes.dark);
    if (!fade || !doc || !root) {
      this.commitColorScheme(scheme);
      return Promise.resolve();
    }

    this.pendingScheme = scheme;
    root.setAttribute("data-dcf-palette-transition", "");
    const transition = doc.startViewTransition(() => {
      const pending = this.pendingScheme;
      if (!pending || this.destroyed) return;
      this.pendingScheme = undefined;
      this.commitColorScheme(pending);
    });
    this.paletteTransition = transition;
    const done = (): void => {
      if (this.paletteTransition !== transition) return;
      this.paletteTransition = undefined;
      root.removeAttribute("data-dcf-palette-transition");
    };
    transition.ready.catch(() => undefined);
    transition.finished.then(done, done);
    return transition.updateCallbackDone.catch(() => undefined);
  }

  /**
   * @description Puts the palette class on the document and then notifies subscribers.
   * @param {WindowColorScheme} scheme - Scheme to apply.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  private commitColorScheme(scheme: WindowColorScheme): void {
    if (this.isBrowser()) {
      this.applyDarkModeClass(scheme === WindowColorSchemes.dark);
    }
    if (this.colorScheme !== scheme) {
      this.colorScheme = scheme;
      this.snapshot = this.buildSnapshot();
      this.notify();
    }
  }

  /**
   * @description Adds or removes the dark palette class on the document root element.
   * @param {boolean} isDark - Whether dark mode is active.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  applyDarkModeClass(isDark: boolean): void {
    const root = this.documentRef?.documentElement;
    if (!root?.classList) return;
    if (isDark) {
      root.classList.add(ReactEngineKeys.DARK_PALETTE_CLASS);
    } else {
      root.classList.remove(ReactEngineKeys.DARK_PALETTE_CLASS);
    }
  }

  /**
   * @description Wires the viewport resize listener and, when dark mode was opted
   * in, the system color-scheme listener. Listeners are wired once.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  private setupThemeListeners(): void {
    if (!this.isBrowser()) return;
    const win = this.windowRef;
    if (!win) return;
    if (!this.resizeListenerBound && typeof win.addEventListener === "function") {
      win.addEventListener("resize", this.resizeHandler);
      this.resizeListenerBound = true;
    }
    if (
      !this.mediaQueryListenerBound &&
      RgxMediaService.darkModeAllowed &&
      typeof win.matchMedia === "function"
    ) {
      const mediaQuery = win.matchMedia(
        `(prefers-color-scheme: ${WindowColorSchemes.dark})`
      );
      const handler = (event: MediaQueryListEvent): void => {
        const revision = ++this.themeRevision;
        void this.getStoredColorScheme().then((stored) => {
          if (stored || this.destroyed || revision !== this.themeRevision) {
            return;
          }
          const newScheme = event.matches
            ? WindowColorSchemes.dark
            : WindowColorSchemes.light;
          void this.applyColorScheme(newScheme, false);
        });
      };
      mediaQuery.addEventListener?.("change", handler);
      this.mediaQuery = mediaQuery;
      this.mediaQueryHandler = handler;
      this.mediaQueryListenerBound = true;
    }
  }

  /**
   * @description Synchronous check whether dark mode is currently active.
   * @return {boolean} True when the current color scheme is dark.
   * @memberOf module:lib/services/RgxMediaService
   */
  isDark(): boolean {
    return this.colorScheme === WindowColorSchemes.dark;
  }

  /**
   * @description Synchronous getter for the current color scheme.
   * @return {WindowColorScheme} Current scheme.
   * @memberOf module:lib/services/RgxMediaService
   */
  getColorScheme(): WindowColorScheme {
    return this.colorScheme;
  }

  /**
   * @description Returns the cached immutable snapshot for `useSyncExternalStore`.
   * @return {IRgxMediaSnapshot} The current snapshot object.
   * @memberOf module:lib/services/RgxMediaService
   */
  getSnapshot(): IRgxMediaSnapshot {
    return this.snapshot;
  }

  /**
   * @description Subscribes to snapshot changes.
   * @param {() => void} listener - Callback invoked when the scheme or size changes.
   * @return {() => void} Unsubscribe function.
   * @memberOf module:lib/services/RgxMediaService
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * @description Sanitizes SVG string content with an ALLOWLIST policy.
   * @summary Keeps only structural and presentational SVG elements and attributes;
   * drops script, style, foreignObject, SMIL and other breakout elements, every
   * `on*` handler and any non-internal `href`/`xlink:href`. Returns an empty string
   * when parsing fails or the root is not `<svg>`.
   * @param {string} svgText - The SVG text content to sanitize.
   * @return {string} The sanitized SVG string.
   * @memberOf module:lib/services/RgxMediaService
   */
  private sanitizeSvg(svgText: string): string {
    if (!svgText || typeof svgText !== "string") {
      return "";
    }
    if (typeof DOMParser === "undefined") return "";
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, "image/svg+xml");
      if (doc.querySelector("parsererror")) {
        return "";
      }
      const root = doc.documentElement;
      if (!root || root.tagName.toLowerCase() !== "svg") {
        return "";
      }

      const ALLOWED_TAGS = new Set([
        "svg",
        "g",
        "defs",
        "symbol",
        "use",
        "path",
        "circle",
        "ellipse",
        "rect",
        "line",
        "polyline",
        "polygon",
        "text",
        "tspan",
        "title",
        "desc",
        "lineargradient",
        "radialgradient",
        "stop",
        "clippath",
        "mask",
        "pattern",
        "marker",
        "a",
      ]);
      const ALLOWED_ATTRS = new Set([
        "id",
        "class",
        "width",
        "height",
        "x",
        "y",
        "x1",
        "x2",
        "y1",
        "y2",
        "cx",
        "cy",
        "r",
        "rx",
        "ry",
        "d",
        "points",
        "transform",
        "fill",
        "fill-opacity",
        "fill-rule",
        "stroke",
        "stroke-width",
        "stroke-opacity",
        "stroke-linecap",
        "stroke-linejoin",
        "stroke-dasharray",
        "stroke-dashoffset",
        "opacity",
        "offset",
        "stop-color",
        "stop-opacity",
        "viewbox",
        "preserveaspectratio",
        "version",
        "xmlns",
        "xmlns:xlink",
        "clip-path",
        "clip-rule",
        "clippathunits",
        "maskunits",
        "maskcontentunits",
        "patternunits",
        "patterncontentunits",
        "patterntransform",
        "markerwidth",
        "markerheight",
        "refx",
        "refy",
        "orient",
        "markerunits",
        "gradientunits",
        "gradienttransform",
        "spreadmethod",
        "fx",
        "fy",
        "text-anchor",
        "dominant-baseline",
        "font-family",
        "font-size",
        "font-weight",
        "font-style",
        "xml:space",
        "xml:lang",
        "aria-hidden",
        "focusable",
        "href",
        "xlink:href",
      ]);

      const elements = [root, ...Array.from(root.querySelectorAll("*"))];
      for (const el of elements) {
        const localTag = (el.localName || el.tagName || "").toLowerCase();
        if (!ALLOWED_TAGS.has(localTag)) {
          el.remove();
          continue;
        }

        const attrNames = Array.from(el.attributes).map((attr) => attr.name);
        for (const name of attrNames) {
          const lowerName = name.toLowerCase();
          const val = el.getAttribute(name) || "";

          if (!ALLOWED_ATTRS.has(lowerName)) {
            el.removeAttribute(name);
            continue;
          }

          if (lowerName === "href" || lowerName.endsWith(":href")) {
            // eslint-disable-next-line no-control-regex
            let cleanVal = val.replace(/[\u0000- ]/g, "");
            try {
              cleanVal = decodeURIComponent(cleanVal);
            } catch {
              // Ignore malformed URI percent-encoding.
            }
            // eslint-disable-next-line no-control-regex
            cleanVal = cleanVal.replace(/[\u0000- ]/g, "").toLowerCase();

            if (
              cleanVal.startsWith("javascript:") ||
              cleanVal.startsWith("data:") ||
              cleanVal.startsWith("vbscript:")
            ) {
              el.removeAttribute(name);
            } else if (!val.trim().startsWith("#")) {
              el.removeAttribute(name);
            }
          }
        }
      }

      if (typeof XMLSerializer === "undefined") return "";
      return new XMLSerializer().serializeToString(root);
    } catch {
      return "";
    }
  }

  /**
   * @description Loads SVG content from a URL or accepts raw SVG markup, sanitizing it for safe rendering.
   * @summary Direct `<svg` markup is sanitized and returned without a request. A
   * path fetches the file, sanitizes it and injects it into `target` when supplied.
   * Backslash and network-path (`//`) paths are rejected before fetching.
   * @param {string} source - URL path or raw SVG markup string.
   * @param {HTMLElement} [target] - Optional target element that receives the sanitized SVG.
   * @return {Promise<string>} The sanitized SVG markup, or `""` when rejected or unparseable.
   * @memberOf module:lib/services/RgxMediaService
   */
  async loadSvg(source: string, target?: HTMLElement): Promise<string> {
    if (!source || typeof source !== "string") {
      return "";
    }
    const trimmed = source.trim();
    if (trimmed.startsWith("<svg") || trimmed.includes("<svg")) {
      const sanitized = this.sanitizeSvg(trimmed);
      if (target) {
        target.innerHTML = sanitized;
      }
      return sanitized;
    }
    if (trimmed.includes("\\") || trimmed.startsWith("//")) {
      return "";
    }
    if (typeof fetch !== "function") {
      return "";
    }
    try {
      const response = await fetch(source);
      const svg = await response.text();
      const sanitized = this.sanitizeSvg(svg);
      if (target) {
        target.innerHTML = sanitized;
      }
      return sanitized;
    } catch {
      return "";
    }
  }

  /**
   * @description Releases window and media-query listeners and stops further notifications.
   * @return {void}
   * @memberOf module:lib/services/RgxMediaService
   */
  dispose(): void {
    this.destroyed = true;
    this.paletteTransition?.skipTransition();
    this.paletteTransition = undefined;
    this.pendingScheme = undefined;
    if (this.isBrowser()) {
      const win = this.windowRef;
      if (this.resizeListenerBound) {
        win?.removeEventListener?.("resize", this.resizeHandler);
        this.resizeListenerBound = false;
      }
      if (this.mediaQueryListenerBound && this.mediaQueryHandler) {
        this.mediaQuery?.removeEventListener?.("change", this.mediaQueryHandler);
        this.mediaQueryListenerBound = false;
      }
    }
    this.mediaQuery = undefined;
    this.mediaQueryHandler = undefined;
    this.documentRef?.documentElement?.removeAttribute(
      "data-dcf-palette-transition"
    );
    this.listeners.clear();
  }
}

/**
 * @description Shared default media service instance.
 * @summary Used by {@link RgxServicesProvider} and the base hook when no custom
 * media service is supplied.
 * @memberOf module:lib/services/RgxMediaService
 */
export const defaultMediaService = new RgxMediaService();
