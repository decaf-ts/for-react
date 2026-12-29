/**
 * @module tests/unit/components/form-elements-contract.spec
 * @description Contract spec for the R10 form elements: shared vocabulary, the pure field
 * helpers, pattern files and type-only theme modules, StrictMode and server rendering without
 * `window`, no `forwardRef` or HTML sinks, frozen props, the `onListenEvent` bridge, shipped
 * catalog keys and the ported stylesheets.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import {
  effectiveError,
  effectiveSuccess,
  matchesFieldValue,
  resolveDescribedBy,
} from "../../../src/lib/components/form-elements/form-field-props";
import { DecafLabel } from "../../../src/lib/components/form-elements/label/DecafLabel";
import { DecafFieldError } from "../../../src/lib/components/form-elements/error-message/DecafFieldError";
import {
  DecafInputField,
  type DecafInputFieldProps,
} from "../../../src/lib/components/form-elements/input-field/DecafInputField";
import { DecafPasswordField } from "../../../src/lib/components/form-elements/password-field/DecafPasswordField";
import { DecafTextArea } from "../../../src/lib/components/form-elements/text-area/DecafTextArea";
import { DecafRange } from "../../../src/lib/components/form-elements/range/DecafRange";
import {
  DecafPin,
  type DecafPinHandle,
} from "../../../src/lib/components/form-elements/pin/DecafPin";
import { DecafCheckbox } from "../../../src/lib/components/form-elements/checkbox/DecafCheckbox";
import { DecafRadio } from "../../../src/lib/components/form-elements/radio/DecafRadio";

const ROOT = path.join(__dirname, "../../..");

interface IR10Component {
  name: string;
  folder: string;
  component: string;
  theme: string;
  readme: string;
  story: string;
  spec: string;
  css?: string;
  cssImport?: string;
  extra?: string[];
}

const COMPONENTS: IR10Component[] = [
  {
    name: "DecafLabel",
    folder: "src/lib/components/form-elements/label",
    component: "DecafLabel.tsx",
    theme: "src/lib/components/form-elements/label/theme.ts",
    readme: "src/lib/components/form-elements/label/README.md",
    story: "src/lib/components/form-elements/label/DecafLabel.stories.tsx",
    spec: "tests/unit/components/label.spec.tsx",
  },
  {
    name: "DecafFieldError",
    folder: "src/lib/components/form-elements/error-message",
    component: "DecafFieldError.tsx",
    theme: "src/lib/components/form-elements/error-message/theme.ts",
    readme: "src/lib/components/form-elements/error-message/README.md",
    story:
      "src/lib/components/form-elements/error-message/DecafFieldError.stories.tsx",
    spec: "tests/unit/components/field-error.spec.tsx",
    css: "src/lib/components/form-elements/error-message/error-message.css",
    cssImport: "./error-message.css",
  },
  {
    name: "DecafInputField",
    folder: "src/lib/components/form-elements/input-field",
    component: "DecafInputField.tsx",
    theme: "src/lib/components/form-elements/input-field/theme.ts",
    readme: "src/lib/components/form-elements/input-field/README.md",
    story:
      "src/lib/components/form-elements/input-field/DecafInputField.stories.tsx",
    spec: "tests/unit/components/input-field.spec.tsx",
  },
  {
    name: "DecafPasswordField",
    folder: "src/lib/components/form-elements/password-field",
    component: "DecafPasswordField.tsx",
    theme: "src/lib/components/form-elements/password-field/theme.ts",
    readme: "src/lib/components/form-elements/password-field/README.md",
    story:
      "src/lib/components/form-elements/password-field/DecafPasswordField.stories.tsx",
    spec: "tests/unit/components/password-field.spec.tsx",
  },
  {
    name: "DecafTextArea",
    folder: "src/lib/components/form-elements/text-area",
    component: "DecafTextArea.tsx",
    theme: "src/lib/components/form-elements/text-area/theme.ts",
    readme: "src/lib/components/form-elements/text-area/README.md",
    story:
      "src/lib/components/form-elements/text-area/DecafTextArea.stories.tsx",
    spec: "tests/unit/components/text-area.spec.tsx",
  },
  {
    name: "DecafRange",
    folder: "src/lib/components/form-elements/range",
    component: "DecafRange.tsx",
    theme: "src/lib/components/form-elements/range/theme.ts",
    readme: "src/lib/components/form-elements/range/README.md",
    story: "src/lib/components/form-elements/range/DecafRange.stories.tsx",
    spec: "tests/unit/components/range.spec.tsx",
    css: "src/lib/components/form-elements/range/range.css",
    cssImport: "./range.css",
  },
  {
    name: "DecafPin",
    folder: "src/lib/components/form-elements/pin",
    component: "DecafPin.tsx",
    theme: "src/lib/components/form-elements/pin/theme.ts",
    readme: "src/lib/components/form-elements/pin/README.md",
    story: "src/lib/components/form-elements/pin/DecafPin.stories.tsx",
    spec: "tests/unit/components/pin.spec.tsx",
    extra: ["src/lib/components/form-elements/pin/pin-modal.ts"],
  },
  {
    name: "DecafCheckbox",
    folder: "src/lib/components/form-elements/checkbox",
    component: "DecafCheckbox.tsx",
    theme: "src/lib/components/form-elements/checkbox/theme.ts",
    readme: "src/lib/components/form-elements/checkbox/README.md",
    story:
      "src/lib/components/form-elements/checkbox/DecafCheckbox.stories.tsx",
    spec: "tests/unit/components/checkbox.spec.tsx",
  },
  {
    name: "DecafRadio",
    folder: "src/lib/components/form-elements/radio",
    component: "DecafRadio.tsx",
    theme: "src/lib/components/form-elements/radio/theme.ts",
    readme: "src/lib/components/form-elements/radio/README.md",
    story: "src/lib/components/form-elements/radio/DecafRadio.stories.tsx",
    spec: "tests/unit/components/radio.spec.tsx",
    css: "src/lib/components/form-elements/radio/radio.css",
    cssImport: "./radio.css",
  },
];

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreeze(child);
    }
  }
  return value;
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R10 form elements contract", () => {
  it("exports InputFieldSize from the shared types and the public api", () => {
    const source = read("src/lib/shared/types.ts");
    expect(/export type InputFieldSize\s*=/.test(source)).toBe(true);
    expect(source).toContain('"small" | "default" | "large"');
    expect(read("src/lib/public-apis.ts")).toContain(
      'export * from "./shared/types.js"'
    );
  });

  it("resolves described-by ids in caller error helper order without duplicates", () => {
    expect(
      resolveDescribedBy({
        callerIds: "a b",
        errorId: "e",
        helperId: "h",
        error: true,
        hasControl: true,
      })
    ).toBe("a b e");
    expect(
      resolveDescribedBy({
        callerIds: "a a h",
        errorId: "e",
        helperId: "h",
        error: true,
        inCrudField: true,
        hasHelper: true,
      })
    ).toBe("a e h");
    expect(
      resolveDescribedBy({
        callerIds: "help",
        errorId: "e",
        helperId: "help",
        error: false,
        hasHelper: true,
      })
    ).toBe("help");
    expect(
      resolveDescribedBy({
        callerIds: "",
        errorId: "e",
        helperId: "h",
        error: true,
        hasControl: false,
        inCrudField: false,
      })
    ).toBeUndefined();
    expect(
      resolveDescribedBy({
        callerIds: "   ",
        errorId: "e",
        helperId: "h",
        error: false,
        hasHelper: false,
      })
    ).toBeUndefined();
  });

  it("matches field values with string equality empty equivalence and number-only numeric equivalence", () => {
    expect(matchesFieldValue(null, undefined, "text")).toBe(true);
    expect(matchesFieldValue("", null, "number")).toBe(true);
    expect(matchesFieldValue("abc", "abc", "text")).toBe(true);
    expect(matchesFieldValue(1, "1", "text")).toBe(true);
    expect(matchesFieldValue("01", "1", "text")).toBe(false);
    expect(matchesFieldValue("01", "1", "number")).toBe(true);
    expect(matchesFieldValue("1.", "1", "number")).toBe(true);
    expect(matchesFieldValue("1e", "", "number")).toBe(false);
    expect(matchesFieldValue("abc", "1", "number")).toBe(false);
  });

  it("applies explicit error and success overrides over control-derived state", () => {
    expect(effectiveError(true, false)).toBe(true);
    expect(effectiveError(false, true)).toBe(false);
    expect(effectiveError(undefined, true)).toBe(true);
    expect(effectiveError(undefined, false)).toBe(false);
    expect(effectiveSuccess(true, false)).toBe(true);
    expect(effectiveSuccess(false, true)).toBe(false);
    expect(effectiveSuccess(undefined, true)).toBe(true);
    expect(effectiveSuccess(undefined, false)).toBe(false);
  });

  it("ships the ported stylesheets beside their components", () => {
    const expected: Record<string, string[]> = {
      "src/lib/components/form-elements/error-message/error-message.css": [
        ".dcf-error-message",
        "display: block",
        "max-width: 100%",
        "min-width: 0",
        "var(--dcf-color-danger)",
        "var(--text-xs)",
      ],
      "src/lib/components/form-elements/range/range.css": [
        ".dcf-range-input",
        "background-image: linear-gradient",
        "--dcf-range-fill",
        "::-webkit-slider-thumb",
        "::-moz-range-thumb",
        ":disabled::-webkit-slider-thumb",
        ":disabled::-moz-range-thumb",
        ".dcf-range-input.dcf-palette-dark",
        "var(--color-primary-500, #5b2ecc)",
        "var(--color-primary-400, #7d56dd)",
      ],
      "src/lib/components/form-elements/radio/radio.css": [
        ".radio-dot",
        ".radio-input:checked + .radio-control .radio-dot",
        "prefers-reduced-motion",
        "transform: scale(0)",
      ],
    };
    for (const entry of COMPONENTS) {
      if (!entry.css) continue;
      expect([entry.css, exists(entry.css)]).toEqual([entry.css, true]);
      const source = read(entry.css);
      expect([entry.css, source.trim().length > 0]).toEqual([entry.css, true]);
      for (const token of expected[entry.css] ?? []) {
        expect([entry.css, source.includes(token)]).toEqual([entry.css, true]);
      }
      if (entry.cssImport) {
        expect([entry.story, read(entry.story).includes(entry.cssImport)]).toEqual([
          entry.story,
          true,
        ]);
      }
    }
  });

  it("gives every R10 component its folder README story and spec", () => {
    for (const entry of COMPONENTS) {
      for (const file of [
        `${entry.folder}/${entry.component}`,
        entry.theme,
        entry.readme,
        entry.story,
        entry.spec,
        ...(entry.extra ?? []),
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
    }
  });

  it("keeps every R10 theme module free of runtime imports", () => {
    for (const entry of COMPONENTS) {
      const file = entry.theme;
      const source = read(file);
      const imports = source
        .split("\n")
        .filter((line) => /^\s*import\s/.test(line));
      for (const line of imports) {
        expect([file, line, /^\s*import\s+type\s/.test(line)]).toEqual([
          file,
          line,
          true,
        ]);
      }
      expect([file, source.includes("require(")]).toEqual([file, false]);
    }
  });

  it("renders every R10 component under StrictMode and on the server without window", () => {
    const pinRef = React.createRef<DecafPinHandle>();
    const all = (
      <RgxServicesProvider>
        <DecafLabel label="Contract" for="contract-input" required />
        <DecafFieldError error="Contract error" errorId="contract-error" />
        <DecafInputField name="contract-email" label="Email" hint="Hint" />
        <DecafPasswordField name="contract-password" label="Password" required />
        <DecafTextArea name="contract-bio" label="Bio" rows={2} />
        <DecafRange name="contract-range" label="Range" value={35} />
        <DecafPin key="contract-pin" ref={pinRef} name="contract-pin" label="PIN" />
        <DecafCheckbox name="contract-checkbox" label="Checkbox" />
        <DecafRadio name="contract-radio" label="Radio" options={[{ value: "a", text: "A" }]} />
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector("label")).toBeTruthy();
    expect(result.container.querySelector("[role='alert']")).toBeTruthy();
    expect(result.container.querySelector("input[type='password']")).toBeTruthy();
    expect(result.container.querySelector("textarea")).toBeTruthy();
    expect(result.container.querySelector("input[type='range']")).toBeTruthy();
    expect(result.container.querySelector("input[autocomplete='one-time-code']")).toBeTruthy();
    expect(result.container.querySelector("input[type='checkbox']")).toBeTruthy();
    expect(result.container.querySelector("input[type='radio']")).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      expect(html).toContain("Contract");
      expect(html).toContain('role="alert"');
      expect(html).toContain("dcf-error-message");
      expect(html).toContain('type="password"');
      expect(html).toContain("<textarea");
      expect(html).toContain('type="range"');
      expect(html).toContain("one-time-code");
      expect(html).toContain('type="checkbox"');
      expect(html).toContain('type="radio"');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef or dangerouslySetInnerHTML in an R10 component", () => {
    for (const entry of COMPONENTS) {
      const file = `${entry.folder}/${entry.component}`;
      const source = read(file);
      expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
      expect([file, /dangerouslySetInnerHTML/.test(source)]).toEqual([
        file,
        false,
      ]);
    }
  });

  it("renders a deep-frozen props object without mutation", () => {
    const props = deepFreeze<DecafInputFieldProps>({
      name: "frozen-email",
      label: "Email",
      value: "x",
      hint: "Hint",
      theme: { hint: "frozen-hint" },
      onInput: jest.fn(),
    });
    const result = render(
      <RgxServicesProvider>
        <DecafInputField {...props} />
      </RgxServicesProvider>
    );
    expect(result.container.querySelector(".frozen-hint")).toBeTruthy();
    expect(props.value).toBe("x");
    expect(props.theme).toEqual({ hint: "frozen-hint" });
  });

  it("forwards output events through onListenEvent with the output event name", () => {
    const onListenEvent = jest.fn();
    const result = render(
      <RgxServicesProvider>
        <DecafInputField name="listen-email" onListenEvent={onListenEvent} />
      </RgxServicesProvider>
    );
    const input = result.container.querySelector("input") as HTMLInputElement;
    fireEvent.input(input, { target: { value: "a@b.c" } });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "inputEvent",
        component: "DecafInputField",
        value: "a@b.c",
      })
    );
    fireEvent.change(input, { target: { value: "x@y.z" } });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafInputField",
        value: "x@y.z",
      })
    );
  });

  it("renders label text from label or text as text never as markup", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafLabel label="<em>Contract label</em>" />
      </RgxServicesProvider>
    );
    const label = result.container.querySelector("label") as HTMLElement;
    expect(label.textContent).toContain("<em>Contract label</em>");
    expect(result.container.querySelector("em")).toBeNull();
  });

  it("uses only shipped catalog keys for visible strings", () => {
    const en = JSON.parse(read("src/lib/i18n/data/en.json"));
    const pt = JSON.parse(read("src/lib/i18n/data/pt.json"));
    const hasKey = (catalog: unknown, key: string): boolean =>
      key
        .split(".")
        .reduce<unknown>(
          (acc, part) =>
            acc && typeof acc === "object"
              ? (acc as Record<string, unknown>)[part]
              : undefined,
          catalog
        ) !== undefined;
    const keysByFile: Record<string, string[]> = {
      "src/lib/components/form-elements/input-field/DecafInputField.tsx": [
        "component.input_field.clear",
      ],
      "src/lib/components/form-elements/password-field/DecafPasswordField.tsx":
        ["common.show_password", "common.hide_password"],
      "src/lib/components/form-elements/range/DecafRange.tsx": [
        "component.range.aria_label",
      ],
      "src/lib/components/form-elements/pin/DecafPin.tsx": [
        "component.pin.intro",
        "component.pin.confirm",
        "component.pin.mismatch",
        "component.pin.digit",
      ],
      "src/lib/components/form-elements/checkbox/DecafCheckbox.tsx": [
        "common.yes",
        "common.no",
        "common.enabled",
        "common.disabled",
      ],
    };
    for (const [file, keys] of Object.entries(keysByFile)) {
      const source = read(file);
      for (const key of keys) {
        expect([file, key, hasKey(en, key), hasKey(pt, key)]).toEqual([
          file,
          key,
          true,
          true,
        ]);
        expect([file, key, source.includes(`"${key}"`)]).toEqual([
          file,
          key,
          true,
        ]);
      }
    }
  });
});
