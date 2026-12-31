/**
 * @module app/handlers/MathHandler
 * @description Handler for the math model route: LaTeX input evaluation, clear and example buttons.
 * @summary Ported from `../for-angular/src/app/handlers/MathHandler.ts`. The React engine
 * resolves handler members unbound and calls them bound to the node handle (AD-004), so the
 * render hook, input event and click handlers receive the node and write the captured sibling
 * nodes through `setInput`. The captured nodes, the ComputeEngine and the current LaTeX live in
 * static members because the engine instantiates one handler per resolved key.
 */
import type { ComputeEngine } from "@cortex-js/compute-engine";
import { RgxEventHandler } from "../../src/lib";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/** @description Model property name of the math input node. */
const INPUT_NAME = "input";
/** @description Model property name of the LaTeX badge node. */
const LATEX_NAME = "latex";
/** @description Model property name of the result badge node. */
const RESULT_NAME = "result";
/** @description LaTeX the demo starts with and the example buttons reset to. */
const DEFAULT_LATEX = "\\frac{1}{2} x^{2} + 3";
/** @description Example button property name to LaTeX. */
const EXAMPLES: Record<string, string> = {
  exampleQuadratic: "x^{2} - 4x + 4",
  exampleFraction: "\\frac{3}{4} + \\frac{1}{8}",
  exampleIntegral: "\\int_0^1 x^{2} \\, dx",
};
/** @description Badge text for the empty state; badges render raw content only. */
const RESULT_EMPTY = "";

/**
 * @description Evaluates the typed LaTeX and mirrors it into the output badges.
 * @class MathHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/MathHandler
 */
export class MathHandler extends RgxEventHandler {
  /** @description Math input node captured by the render hook. */
  static input?: IRgxNodeHandle;
  /** @description LaTeX badge node captured by the render hook. */
  static latexBadge?: IRgxNodeHandle;
  /** @description Evaluation badge node captured by the render hook. */
  static resultBadge?: IRgxNodeHandle;
  /** @description Current LaTeX. */
  static latex = DEFAULT_LATEX;
  /** @description Badge text for an uncomputable formula; badges render raw content only. */
  static readonly RESULT_ERROR_TEXT = "Not a computable formula.";

  /** @description Lazily created compute engine promise, cached on first evaluation. */
  private static enginePromise?: Promise<ComputeEngine>;
  /** @description Monotonic token ensuring stale async evaluations never overwrite newer badge state. */
  private static syncToken = 0;

  /**
   * @description Imports the compute engine module on demand.
   * @return {Promise<object>} The loaded module namespace.
   */
  protected static importComputeEngine(): Promise<typeof import("@cortex-js/compute-engine")> {
    return import("@cortex-js/compute-engine");
  }

  /**
   * @description Returns the lazily created compute engine, caching the in-flight promise.
   * @summary Clears the cached promise on failure so a subsequent evaluation can retry.
   * @return {Promise<ComputeEngine>} The shared engine instance.
   */
  private static getEngine(): Promise<ComputeEngine> {
    if (!MathHandler.enginePromise) {
      MathHandler.enginePromise = MathHandler.importComputeEngine()
        .then(({ ComputeEngine }) => new ComputeEngine())
        .catch((error) => {
          MathHandler.enginePromise = undefined;
          throw error;
        });
    }
    return MathHandler.enginePromise;
  }

  /**
   * @description Mirrors the current LaTeX into the badges and writes the evaluated result.
   * @summary Updates `latexBadge` and clears empty `resultBadge` synchronously before awaiting
   * the compute engine, and drops stale results when superseded by a newer `sync` call.
   * @return {Promise<void>} Resolves after evaluation settles or is superseded.
   */
  static async sync(): Promise<void> {
    const token = ++MathHandler.syncToken;
    MathHandler.latexBadge?.setInput("content", MathHandler.latex);
    const resultBadge = MathHandler.resultBadge;
    if (!resultBadge) return;
    const latex = MathHandler.latex.trim();
    if (!latex) {
      resultBadge.setInput("content", RESULT_EMPTY);
      return;
    }
    try {
      const engine = await MathHandler.getEngine();
      if (token !== MathHandler.syncToken || resultBadge !== MathHandler.resultBadge) return;
      const parsed = engine.parse(latex);
      if (!parsed.isValid) {
        resultBadge.setInput("content", MathHandler.RESULT_ERROR_TEXT);
        return;
      }
      const evaluated = parsed.evaluate();
      if (!evaluated.isValid) {
        resultBadge.setInput("content", MathHandler.RESULT_ERROR_TEXT);
        return;
      }
      const numeric = evaluated.N().valueOf();
      resultBadge.setInput(
        "content",
        typeof numeric === "number" || typeof numeric === "boolean" ? String(numeric) : evaluated.toString()
      );
    } catch {
      if (token !== MathHandler.syncToken || resultBadge !== MathHandler.resultBadge) return;
      resultBadge.setInput("content", MathHandler.RESULT_ERROR_TEXT);
    }
  }

  /**
   * @description Applies a LaTeX to the input and the badges.
   * @param {string} latex - LaTeX to apply.
   * @return {Promise<void>} Resolves once `sync()` finishes.
   */
  static applyLatex(latex: string): Promise<void> {
    MathHandler.latex = latex;
    MathHandler.input?.setInput("value", latex);
    return MathHandler.sync();
  }

  /**
   * @description Captures the rendered math input and badges.
   * @summary Called bound to the field node. The input is recognized by its property name; the
   * badges by their property names. A route re-entry (fresh nodes) resets the statics so the
   * page starts from the model's initial value.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @param {unknown} [value] - Field value.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown, value?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    if (name === INPUT_NAME) {
      ++MathHandler.syncToken;
      MathHandler.input = node;
      MathHandler.latexBadge = undefined;
      MathHandler.resultBadge = undefined;
      MathHandler.latex = typeof value === "string" ? value : "";
      return;
    }
    const initial = typeof value === "string" && value.length ? value : DEFAULT_LATEX;
    if (name === LATEX_NAME) {
      if (!MathHandler.latexBadge) {
        MathHandler.latexBadge = node;
        node.setInput("content", MathHandler.latex || initial);
      }
      return;
    }
    if (name === RESULT_NAME) {
      if (!MathHandler.resultBadge) {
        MathHandler.resultBadge = node;
        await MathHandler.sync();
      }
    }
  }

  /**
   * @description Handles the math input `inputEvent` output.
   * @summary Bound to the math input node by the engine; mirrors the typed value into the
   * node's `value` and the badges.
   * @param {unknown} component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Input event detail.
   * @return {void}
   */
  inputEvent(component: unknown, detail?: { value?: unknown }): void {
    const node = component as IRgxNodeHandle;
    MathHandler.latex = typeof detail?.value === "string" ? detail.value : "";
    node.setInput("value", MathHandler.latex);
    void MathHandler.sync();
  }

  /**
   * @description Dispatches the clear and example button clicks.
   * @param {unknown} _component - Node handle that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} name - Model property that owns the click.
   * @return {Promise<void>} Resolves after the action.
   */
  override async handleClick(_component: unknown, _event: unknown, name?: unknown): Promise<void> {
    if (name === "clear") {
      await MathHandler.applyLatex("");
      return;
    }
    const latex = EXAMPLES[String(name)];
    if (latex) await MathHandler.applyLatex(latex);
  }
}
