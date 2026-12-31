/**
 * @module code-editor/components/code-editor
 * @description Code and formula editor component.
 * @summary Exposes {@link DecafCodeEditor}, a React 19 CodeMirror editor with a native
 * textarea fallback. CodeMirror remains lazy-loaded so importing the entry does not load its
 * optional peer packages.
 */
import React, {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { loadCodeMirror, type CodeMirrorModules } from "./code-editor-loader.js";
import type { CodeEditorMode, ICodeEditorTheme } from "./theme.js";
import { codeEditorTheme } from "./theme.js";

type CodeMirrorCompartment = import("@codemirror/state").Compartment;
type CodeMirrorExtension = import("@codemirror/state").Extension;
type CodeMirrorState = import("@codemirror/state").EditorState;
type CodeMirrorView = import("@codemirror/view").EditorView;

/**
 * @description Public props accepted by {@link DecafCodeEditor}.
 * @summary Keeps every for-angular input name, default and union; Angular model and output
 * bindings become callback props and `node.emit(...)`, the theme override merges one level
 * deep over {@link codeEditorTheme}, and the imperative API is exposed through the React 19
 * `ref` prop.
 * @interface DecafCodeEditorProps
 * @memberOf module:for-react
 */
export interface DecafCodeEditorProps {
  /** @description Engine node handle used to emit `codeChange` events; optional. */
  node?: IRgxNode;
  /** @description Editing surface; default `"code"`. */
  mode?: CodeEditorMode;
  /** @description Controlled document content mirrored by the editor; default `""`. */
  code?: string;
  /** @description Placeholder shown in the native textarea fallback; default `""`. */
  placeholder?: string;
  /** @description Accessible name; an empty value uses the translated catalog label; default `""`. */
  ariaLabel?: string;
  /** @description Additional CSS classes appended to the host theme classes; default `""`. */
  className?: string;
  /** @description CSS height of the editor in code mode; empty uses `--code-editor-height`, then 160px. Ignored in formula mode. Default `""`. */
  height?: string;
  /** @description CSS minimum height of the editor in code mode; empty uses `--code-editor-min-height`, then 160px. Ignored in formula mode. Default `""`. */
  minHeight?: string;
  /** @description Gates the host `dcf-palette-dark` class toggle; the CodeMirror surface stays One Dark. Default `true`. */
  enableDarkMode?: boolean;
  /** @description Stable identifier for this component instance; defaults to a generated React id. */
  uid?: string;
  /** @description Current locale, retained as part of the component contract; default `""`. */
  locale?: string;
  /** @description Refresh state, retained as part of the component contract; default `false`. */
  refreshing?: boolean;
  /** @description Handler callbacks accepted for rendering-engine parity; default `{}`. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Event callbacks accepted for rendering-engine parity; default `{}`. */
  events?: Record<string, UIFunctionLike>;
  /** @description Consumer theme override merged one level deep over {@link codeEditorTheme}. */
  theme?: ThemeOverride<ICodeEditorTheme>;
  /** @description Called with the full document after each CodeMirror or fallback edit. */
  onCodeChange?: (value: string) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onModeChange?: (mode: CodeEditorMode) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onLocaleChange?: (locale: string) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onRefreshingChange?: (refreshing: boolean) => void;
  /** @description Accepted for model parity and not invoked by this component. */
  onListen?: (event: unknown) => void;
  /** @description React 19 ref exposing the imperative {@link DecafCodeEditorHandle}. */
  ref?: React.Ref<DecafCodeEditorHandle>;
}

/**
 * @description Imperative handle exposed through the React 19 `ref` prop of {@link DecafCodeEditor}.
 * @summary Gives host integrations and tests access to the underlying CodeMirror `EditorView`,
 * its `EditorState` and editor element, plus a programmatic `focus()`. The view-backed members
 * are `undefined` before the editor mounts and after it unmounts.
 * @interface DecafCodeEditorHandle
 * @memberOf module:for-react
 */
export interface DecafCodeEditorHandle {
  /** @description The CodeMirror editor DOM element when the editor is mounted. */
  readonly editor?: HTMLDivElement | null;
  /** @description The current CodeMirror editor state. */
  readonly state?: CodeMirrorState;
  /** @description The current CodeMirror view. */
  readonly view?: CodeMirrorView;
  /** @description Moves focus into the editor; a no-op before the view mounts. */
  focus(): void;
}

/**
 * @description Builds the mode-specific extensions: code mode enables line numbers, folding,
 * the lint gutter and the compile-only `Syntax:` JavaScript linter; formula mode installs only
 * the compact formula theme.
 * @param {CodeMirrorModules} cm - Loaded CodeMirror module record.
 * @param {CodeEditorMode} mode - Active editing mode.
 * @returns {CodeMirrorExtension[]} Extensions installed inside the mode compartment.
 * @function modeExtensions
 */
function modeExtensions(
  cm: CodeMirrorModules,
  mode: CodeEditorMode
): CodeMirrorExtension[] {
  if (mode === "formula") {
    return [
      cm.EditorView.theme({
        "&": { minHeight: "calc(var(--dcf-control-height) - 0.5rem)" },
        ".cm-scroller": { overflowX: "auto", whiteSpace: "nowrap" },
      }),
    ];
  }
  const syntaxLinter = cm.linter(
    (view) => {
      const doc = view.state.doc.toString();
      if (!doc.trim()) return [];
      try {
        new Function(doc);
        return [];
      } catch (error) {
        return [
          {
            from: 0,
            to: doc.length,
            severity: "error" as const,
            message: `Syntax: ${(error as Error).message}`,
          },
        ];
      }
    },
    { delay: 0 }
  );
  return [
    cm.lineNumbers(),
    cm.foldGutter(),
    ...(cm.foldKeymap ? [cm.keymap.of(cm.foldKeymap)] : []),
    syntaxLinter,
    cm.lintGutter(),
  ];
}

/**
 * @description Builds the install-time theme extensions: One Dark applied unconditionally in
 * both palettes, the recoloured syntax highlight style and the rules ported from the
 * reference component stylesheet under CodeMirror's `EditorView.theme()`.
 * @param {CodeMirrorModules} cm - Loaded CodeMirror module record.
 * @returns {CodeMirrorExtension[]} Extensions installed inside the theme compartment.
 * @function themeExtensions
 */
function themeExtensions(cm: CodeMirrorModules): CodeMirrorExtension[] {
  const surfaceTheme = cm.EditorView.theme({
    "&": {
      height: "100%",
      fontFamily:
        'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace',
      fontSize: "var(--text-sm)",
    },
    "&.cm-focused": {
      outline: "2px solid transparent",
      outlineOffset: "-2px",
    },
  });
  // One Dark is applied unconditionally: the dark editor surface on a light page
  // is the intended look, not a dark-mode-only style.
  return [cm.oneDarkTheme, cm.syntaxHighlighting(cm.oneDarkHighlightStyle), surfaceTheme];
}

/**
 * @description Controlled CodeMirror 6 editor for code and formula input.
 * @summary Renders a host element that lazily loads the optional CodeMirror packages in an
 * effect and mounts one `EditorView` with the reference base extensions, mode/theme/aria-label
 * compartments and a native `textarea` fallback when a module cannot load. The editor never
 * executes or persists the document: `code` is the source of truth, `onCodeChange` and
 * `node.emit("codeChange", value)` report the full document after every edit, and echo updates
 * are suppressed so the cursor and selection survive a parent round-trip. The surface is
 * statically One Dark; `enableDarkMode` only toggles the host `dcf-palette-dark` class. Safe
 * under `StrictMode` and on the server without `window`.
 * @param {DecafCodeEditorProps} props - Mode, controlled document, sizing, accessible name,
 * theme override, callbacks, node handle and React 19 ref.
 * @returns {React.ReactElement} The host element and, when needed, the fallback textarea.
 * @function DecafCodeEditor
 * @example
 * ```tsx
 * import { useState } from "react";
 * import { DecafCodeEditor } from "@decaf-ts/for-react/code-editor";
 *
 * export function ExpressionEditor() {
 *   const [source, setSource] = useState("return value * 2;");
 *   return (
 *     <DecafCodeEditor
 *       mode="code"
 *       code={source}
 *       ariaLabel="Transform expression"
 *       onCodeChange={setSource}
 *     />
 *   );
 * }
 * ```
 * @memberOf module:for-react
 */
export function DecafCodeEditor(
  props: DecafCodeEditorProps
): React.ReactElement {
  const {
    node,
    mode = "code",
    code = "",
    placeholder = "",
    ariaLabel = "",
    className = "",
    height = "",
    minHeight = "",
    enableDarkMode = true,
    uid = "",
    locale: _locale,
    refreshing: _refreshing,
    handlers: _handlers,
    events: _events,
    theme,
    onCodeChange,
    onModeChange: _onModeChange,
    onLocaleChange: _onLocaleChange,
    onRefreshingChange: _onRefreshingChange,
    onListen: _onListen,
    ref,
  } = props;
  // Accepted for contract parity; the reference component never writes them itself.
  void _locale;
  void _refreshing;
  void _handlers;
  void _events;
  void _onModeChange;
  void _onLocaleChange;
  void _onRefreshingChange;
  void _onListen;

  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<ICodeEditorTheme>(codeEditorTheme, theme);
  const resolvedAriaLabel =
    ariaLabel || translate("component.code_editor.aria_label");
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedUid = uid || reactUid;
  const darkClass = isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "";

  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<CodeMirrorView | null>(null);
  const applyingCodeRef = useRef(false);
  const cmRef = useRef<CodeMirrorModules | null>(null);
  const modeCompartmentRef = useRef<CodeMirrorCompartment | null>(null);
  const ariaLabelCompartmentRef = useRef<CodeMirrorCompartment | null>(null);
  const [showFallback, setShowFallback] = useState(false);

  const latestRef = useRef({
    code,
    mode,
    resolvedAriaLabel,
    onCodeChange,
    node,
  });
  useEffect(() => {
    latestRef.current = {
      code,
      mode,
      resolvedAriaLabel,
      onCodeChange,
      node,
    };
  });

  useImperativeHandle(
    ref,
    () => ({
      get editor() {
        return viewRef.current?.dom as HTMLDivElement | undefined;
      },
      get state() {
        return viewRef.current?.state;
      },
      get view() {
        return viewRef.current ?? undefined;
      },
      focus() {
        viewRef.current?.focus();
      },
    }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    let mountedView: CodeMirrorView | null = null;
    void loadCodeMirror().then((cm) => {
      if (cancelled) return;
      const host = hostRef.current;
      if (!cm || !host) {
        setShowFallback(true);
        return;
      }
      cmRef.current = cm;
      const modeCompartment = new cm.Compartment();
      const themeCompartment = new cm.Compartment();
      const ariaLabelCompartment = new cm.Compartment();
      modeCompartmentRef.current = modeCompartment;
      ariaLabelCompartmentRef.current = ariaLabelCompartment;
      const latest = latestRef.current;
      const extensions: CodeMirrorExtension[] = [
        cm.history(),
        cm.drawSelection(),
        ariaLabelCompartment.of(
          cm.EditorView.contentAttributes.of({
            "aria-label": latest.resolvedAriaLabel,
          })
        ),
        cm.EditorState.allowMultipleSelections.of(true),
        cm.indentOnInput(),
        cm.bracketMatching(),
        cm.closeBrackets(),
        cm.autocompletion(),
        cm.highlightActiveLine(),
        cm.keymap.of([
          ...cm.closeBracketsKeymap,
          ...cm.defaultKeymap,
          ...cm.historyKeymap,
          ...cm.completionKeymap,
        ]),
        cm.javascript({ typescript: false }),
        modeCompartment.of(modeExtensions(cm, latest.mode)),
        themeCompartment.of(themeExtensions(cm)),
        cm.EditorView.updateListener.of((update) => {
          if (!update.docChanged || applyingCodeRef.current) return;
          const value = update.state.doc.toString();
          latestRef.current.onCodeChange?.(value);
          latestRef.current.node?.emit("codeChange", value);
        }),
      ];
      mountedView = new cm.EditorView({
        state: cm.EditorState.create({ doc: latest.code, extensions }),
        parent: host,
        root: document,
      });
      viewRef.current = mountedView;
    });
    return () => {
      cancelled = true;
      mountedView?.destroy();
      mountedView = null;
      viewRef.current = null;
      cmRef.current = null;
      modeCompartmentRef.current = null;
      ariaLabelCompartmentRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === code) return;
    applyingCodeRef.current = true;
    try {
      view.dispatch({ changes: { from: 0, to: current.length, insert: code } });
    } finally {
      applyingCodeRef.current = false;
    }
  }, [code]);

  useEffect(() => {
    const cm = cmRef.current;
    const view = viewRef.current;
    const compartment = modeCompartmentRef.current;
    if (!cm || !view || !compartment) return;
    view.dispatch({
      effects: compartment.reconfigure(modeExtensions(cm, mode)),
    });
  }, [mode]);

  useEffect(() => {
    const cm = cmRef.current;
    const view = viewRef.current;
    const compartment = ariaLabelCompartmentRef.current;
    if (!cm || !view || !compartment) return;
    view.dispatch({
      effects: compartment.reconfigure(
        cm.EditorView.contentAttributes.of({
          "aria-label": resolvedAriaLabel,
        })
      ),
    });
  }, [resolvedAriaLabel]);

  const handleFallbackChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ): void => {
    const value = event.target.value;
    onCodeChange?.(value);
    node?.emit("codeChange", value);
  };

  const isFormula = mode === "formula";
  const hostClasses = [
    resolvedTheme.host,
    isFormula ? resolvedTheme.hostFormula : resolvedTheme.hostSized,
    className,
    darkClass,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const hostStyle: React.CSSProperties = isFormula
    ? {}
    : {
        ...(height ? { height } : {}),
        ...(minHeight ? { minHeight } : {}),
      };
  const fallbackClasses = [
    resolvedTheme.fallback,
    isFormula ? resolvedTheme.fallbackFormula : "",
    darkClass,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <>
      <div
        ref={hostRef}
        id={resolvedUid}
        className={hostClasses}
        style={hostStyle}
      />
      {showFallback ? (
        <textarea
          className={fallbackClasses}
          value={code}
          placeholder={placeholder}
          rows={isFormula ? 1 : 8}
          aria-label={resolvedAriaLabel}
          onChange={handleFallbackChange}
        />
      ) : null}
    </>
  );
}
