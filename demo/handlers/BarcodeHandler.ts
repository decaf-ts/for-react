/**
 * @module app/handlers/BarcodeHandler
 * @description Handler for the barcode model route: payload textarea, symbology select and scale range,
 * live preview and translated character-count text, and reset.
 * @summary Ported from `../for-angular/src/app/handlers/BarcodeHandler.ts`. The React engine calls
 * handler members bound to the node handle (AD-004): the render hook, input and change events and
 * the reset click receive the node and write the captured sibling nodes through `setInput`.
 */
import { defaultTranslateService, RgxEventHandler } from "../../src/lib";
import type { BarcodeRenderOptions, BarcodeType } from "../../src/barcode";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/** @description Payload the demo starts with and resets to. */
const DEFAULT_PAYLOAD = "DECAF-1234-5678";
/** @description Symbology the demo starts with and resets to. */
const DEFAULT_SYMBOLOGY = "datamatrix";
/** @description Scale the demo starts with and resets to. */
const DEFAULT_SCALE = 4;
/** @description Translation key of the character-count text, parameterized by `count`. */
const CHAR_COUNT_KEY = "barcodePage.char_count";

/**
 * @description Translates the character-count text for a payload length.
 * @param {number} count - Number of characters encoded.
 * @return {string} The translated text.
 */
function translateCount(count: number): string {
  return String(defaultTranslateService.instant(CHAR_COUNT_KEY, { count }));
}

/**
 * @description Applies the barcode toolbar to the preview and resets the demo.
 * @class BarcodeHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/BarcodeHandler
 */
export class BarcodeHandler extends RgxEventHandler {
  /** @description Payload textarea node captured by the render hook. */
  static textarea?: IRgxNodeHandle;
  /** @description Symbology select node captured by the render hook. */
  static symbology?: IRgxNodeHandle;
  /** @description Scale range input node captured by the render hook. */
  static scale?: IRgxNodeHandle;
  /** @description Barcode preview node captured by the render hook. */
  static barcode?: IRgxNodeHandle;
  /** @description Character-count node captured by the render hook. */
  static badge?: IRgxNodeHandle;

  /** @description Current payload, mirrored from the textarea. */
  private static payload = DEFAULT_PAYLOAD;
  /** @description Language-change subscription, kept for the whole app. */
  private static unsubscribeLang?: () => void;

  /**
   * @description Writes the translated payload character count into the count node; blank
   * payloads clear it.
   * @return {void}
   */
  static sync(): void {
    const payload = BarcodeHandler.payload;
    BarcodeHandler.badge?.setInput(
      "content",
      payload.trim() ? translateCount(payload.length) : ""
    );
  }

  /**
   * @description Restores the demo defaults on every captured node.
   * @return {void}
   */
  static reset(): void {
    BarcodeHandler.payload = DEFAULT_PAYLOAD;
    BarcodeHandler.textarea?.setInput("value", DEFAULT_PAYLOAD);
    BarcodeHandler.symbology?.setInput("value", DEFAULT_SYMBOLOGY);
    BarcodeHandler.scale?.setInput("value", DEFAULT_SCALE);
    BarcodeHandler.barcode?.setInput("value", DEFAULT_PAYLOAD);
    BarcodeHandler.barcode?.setInput("type", DEFAULT_SYMBOLOGY);
    BarcodeHandler.barcode?.setInput("options", { scale: DEFAULT_SCALE });
    BarcodeHandler.sync();
  }

  /**
   * @description Re-translates the count when the active language changes (subscribed once).
   * @return {void}
   */
  private static wireLanguage(): void {
    if (BarcodeHandler.unsubscribeLang) return;
    BarcodeHandler.unsubscribeLang = defaultTranslateService.subscribe(() =>
      BarcodeHandler.sync()
    );
  }

  /**
   * @description Captures the rendered textarea, select, range, barcode and count nodes.
   * @summary Called bound to the field node; the node's property name identifies it.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @param {unknown} [value] - Field value.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(
    component: unknown,
    name?: unknown,
    value?: unknown
  ): Promise<void> {
    BarcodeHandler.wireLanguage();
    const node = component as IRgxNodeHandle;
    if (name === "payload") {
      BarcodeHandler.textarea = node;
      BarcodeHandler.payload =
        typeof value === "string" ? value : DEFAULT_PAYLOAD;
    } else if (name === "symbology") {
      BarcodeHandler.symbology = node;
    } else if (name === "scale") {
      BarcodeHandler.scale = node;
    } else if (name === "preview") {
      BarcodeHandler.barcode = node;
      BarcodeHandler.sync();
    } else if (name === "count") {
      BarcodeHandler.badge = node;
      BarcodeHandler.sync();
    }
  }

  /**
   * @description Handles `inputEvent` on the payload textarea and the scale range.
   * @param {unknown} component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Input event detail.
   * @return {void}
   */
  inputEvent(component: unknown, detail?: { value?: unknown }): void {
    BarcodeHandler.applyInput(component as IRgxNodeHandle, detail);
  }

  /**
   * @description Applies an input or change detail of the payload textarea or scale range.
   * @param {IRgxNodeHandle} node - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Event detail.
   * @return {void}
   */
  private static applyInput(node: IRgxNodeHandle, detail?: { value?: unknown }): void {
    if (node.name === "payload") {
      const value = typeof detail?.value === "string" ? detail.value : "";
      BarcodeHandler.payload = value;
      node.setInput("value", value);
      BarcodeHandler.barcode?.setInput("value", value);
      BarcodeHandler.sync();
      return;
    }
    if (node.name === "scale") {
      const value = Number(detail?.value);
      if (Number.isFinite(value) && value >= 1) {
        node.setInput("value", value);
        BarcodeHandler.barcode?.setInput("options", {
          scale: value,
        } as BarcodeRenderOptions["options"]);
      }
    }
  }

  /**
   * @description Handles `changeEvent` on the symbology select.
   * @param {unknown} component - Emitting node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @return {void}
   */
  changeEvent(component: unknown, detail?: { value?: unknown }): void {
    const node = component as IRgxNodeHandle;
    if (node.name === "symbology") {
      if (typeof detail?.value === "string") {
        node.setInput("value", detail.value);
        BarcodeHandler.barcode?.setInput("type", detail.value as BarcodeType);
      }
      return;
    }
    if (node.name === "payload" || node.name === "scale") {
      BarcodeHandler.applyInput(node, detail);
    }
  }

  /**
   * @description Resets the demo when the reset button is clicked.
   * @param {unknown} _component - Node handle that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} name - Model property that owns the click.
   * @return {Promise<void>} Resolves after the reset.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    name?: unknown
  ): Promise<void> {
    if (name === "reset") BarcodeHandler.reset();
  }
}
