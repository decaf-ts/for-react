/**
 * @file Demo page for the `@decaf-ts/for-react/barcode` subpath.
 * @description Exercises {@link DecafBarcode} and {@link BarcodeTypes} with a
 * live payload, symbology picker and scale control.
 */
import React, { useState } from "react";
import {
  DecafBarcode,
  BarcodeTypes,
  type BarcodeType,
} from "../../src/barcode";
import { useTranslate } from "../../src/lib";
import { CardTitle } from "../components/CardTitle";

const DEFAULT_PAYLOAD = "DECAF-1234-5678";
const SYMBOLOGIES: BarcodeType[] = Object.values(BarcodeTypes);

/**
 * @description Interactive demo of the barcode component.
 * @summary Lets a visitor edit the payload, switch symbology and scale, and see
 * the validated barcode, empty state or encoded/validation error state.
 * @returns {React.ReactElement} The barcode demo page.
 */
export function BarcodePage() {
  const translate = useTranslate();
  const [payload, setPayload] = useState(DEFAULT_PAYLOAD);
  const [symbology, setSymbology] = useState<BarcodeType>(
    BarcodeTypes.datamatrix
  );
  const [scale, setScale] = useState(4);

  const onPayloadChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPayload(event.target.value);
  };

  const onSymbologyChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSymbology(event.target.value as BarcodeType);
  };

  const onScaleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setScale(Number(event.target.value) || 1);
  };

  const reset = () => {
    setPayload(DEFAULT_PAYLOAD);
    setSymbology(BarcodeTypes.datamatrix);
    setScale(4);
  };

  return (
    <section className="app-page barcode-page" aria-labelledby="barcode-title">
      <CardTitle title="barcode.title" subtitle="barcode.intro" />
      <h2 id="barcode-title" className="app-visually-hidden">
        {translate("barcode.title")}
      </h2>

      <div className="barcode-page__layout">
        <section
          className="barcode-page__controls"
          aria-label={translate("barcode.title")}
        >
          <label className="barcode-page__field">
            <span>{translate("barcode.payload_label")}</span>
            <textarea
              data-testid="barcode-payload"
              rows={3}
              value={payload}
              placeholder={translate("barcode.payload_placeholder")}
              onChange={onPayloadChange}
            />
          </label>

          <label className="barcode-page__field">
            <span>{translate("barcode.symbology_label")}</span>
            <select
              data-testid="barcode-symbology"
              value={symbology}
              onChange={onSymbologyChange}
            >
              {SYMBOLOGIES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="barcode-page__field">
            <span>{translate("barcode.scale_label")}</span>
            <input
              data-testid="barcode-scale"
              type="range"
              min={1}
              max={10}
              step={1}
              value={scale}
              onChange={onScaleChange}
            />
            <output>{scale}&times;</output>
          </label>

          <button
            type="button"
            className="barcode-page__reset"
            data-testid="barcode-reset"
            onClick={reset}
          >
            {translate("barcode.reset")}
          </button>
        </section>

        <section className="barcode-page__preview" aria-live="polite">
          <DecafBarcode
            value={payload.trim()}
            type={symbology}
            options={{ scale }}
            className="barcode-page__canvas"
            label={translate("barcode.preview_aria")}
          />
          <p className="barcode-page__meta" data-testid="barcode-chars">
            {translate("barcode.char_count", { count: payload.length })}
          </p>
        </section>
      </div>
    </section>
  );
}
