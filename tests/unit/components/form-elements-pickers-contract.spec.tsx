/**
 * @module tests/unit/components/form-elements-pickers-contract.spec
 * @description Contract spec for the R11 picker form elements: folder pattern files, type-only
 * theme modules, StrictMode and server rendering without `window`, no `forwardRef` or HTML sinks,
 * frozen props, the `onListenEvent` bridge and shipped catalog keys.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import {
  DecafSelect,
  type DecafSelectProps,
} from "../../../src/lib/components/form-elements/select/DecafSelect";
import { DecafMultiSelect } from "../../../src/lib/components/form-elements/multi-select/DecafMultiSelect";
import { DecafMultiInput } from "../../../src/lib/components/form-elements/multi-input/DecafMultiInput";
import { DecafFileInput } from "../../../src/lib/components/form-elements/file-input/DecafFileInput";

const ROOT = path.join(__dirname, "../../..");

interface IR11Component {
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

const COMPONENTS: IR11Component[] = [
  {
    name: "DecafSelect",
    folder: "src/lib/components/form-elements/select",
    component: "DecafSelect.tsx",
    theme: "src/lib/components/form-elements/select/theme.ts",
    readme: "src/lib/components/form-elements/select/README.md",
    story: "src/lib/components/form-elements/select/DecafSelect.stories.tsx",
    spec: "tests/unit/components/select.spec.tsx",
    extra: ["src/lib/components/form-elements/select/select-combobox.ts"],
  },
  {
    name: "DecafMultiSelect",
    folder: "src/lib/components/form-elements/multi-select",
    component: "DecafMultiSelect.tsx",
    theme: "src/lib/components/form-elements/multi-select/theme.ts",
    readme: "src/lib/components/form-elements/multi-select/README.md",
    story:
      "src/lib/components/form-elements/multi-select/DecafMultiSelect.stories.tsx",
    spec: "tests/unit/components/multi-select.spec.tsx",
  },
  {
    name: "DecafMultiInput",
    folder: "src/lib/components/form-elements/multi-input",
    component: "DecafMultiInput.tsx",
    theme: "src/lib/components/form-elements/multi-input/theme.ts",
    readme: "src/lib/components/form-elements/multi-input/README.md",
    story:
      "src/lib/components/form-elements/multi-input/DecafMultiInput.stories.tsx",
    spec: "tests/unit/components/multi-input.spec.tsx",
    css: "src/lib/components/form-elements/multi-input/multi-input.css",
  },
  {
    name: "DecafFileInput",
    folder: "src/lib/components/form-elements/file-input",
    component: "DecafFileInput.tsx",
    theme: "src/lib/components/form-elements/file-input/theme.ts",
    readme: "src/lib/components/form-elements/file-input/README.md",
    story:
      "src/lib/components/form-elements/file-input/DecafFileInput.stories.tsx",
    spec: "tests/unit/components/file-input.spec.tsx",
  },
];

const OPTIONS = [
  { value: "us", text: "United States" },
  { value: "br", text: "Brazil" },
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

describe("R11 form elements pickers contract", () => {
  it("gives every R11 component its folder README story and spec", () => {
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

  it("ships the ported stylesheets beside their components", () => {
    const expected: Record<string, string[]> = {
      "src/lib/components/form-elements/multi-input/multi-input.css": [
        "ion-reorder::part(icon)",
        "display: none",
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
      expect([
        entry.component,
        read(`${entry.folder}/${entry.component}`).includes(
          `./${entry.css.split("/").pop()}`
        ),
      ]).toEqual([entry.component, true]);
    }
  });

  it("keeps every R11 theme module free of runtime imports", () => {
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

  it("renders every R11 component under StrictMode and on the server without window", () => {
    const all = (
      <RgxServicesProvider>
        <DecafSelect name="contract-select" label="Select" options={OPTIONS} />
        <DecafMultiSelect
          name="contract-multi"
          label="Multi"
          options={OPTIONS}
        />
        <DecafSelect
          name="contract-ion"
          native={false}
          options={OPTIONS}
          label="Ion select"
        />
        <DecafMultiInput name="contract-multi-input" label="Multi input" maxItems={3} />
        <DecafFileInput name="contract-file" label="File" />
      </RgxServicesProvider>
    );
    const result = render(<React.StrictMode>{all}</React.StrictMode>);
    expect(result.container.querySelector("[role='combobox']")).toBeTruthy();
    expect(result.container.querySelector("ion-select")).toBeTruthy();
    result.unmount();

    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const html = renderToStaticMarkup(all);
      expect(html).toContain('role="combobox"');
      expect(html).toContain("ion-select");
      expect(html).toContain("ion-reorder-group");
      expect(html).toContain('type="file"');
      expect(html).toContain("Select");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("never uses forwardRef or dangerouslySetInnerHTML in an R11 component", () => {
    for (const entry of COMPONENTS) {
      for (const file of [
        `${entry.folder}/${entry.component}`,
        ...(entry.extra ?? []),
      ]) {
        const source = read(file);
        expect([file, /\bforwardRef\b/.test(source)]).toEqual([file, false]);
        expect([file, /dangerouslySetInnerHTML/.test(source)]).toEqual([
          file,
          false,
        ]);
      }
    }
  });

  it("renders a deep-frozen props object without mutation", () => {
    const props = deepFreeze<DecafSelectProps>({
      name: "frozen-select",
      label: "Frozen",
      options: OPTIONS,
      value: "br",
      hint: "Hint",
      theme: { hint: "frozen-hint" },
      onChange: jest.fn(),
    });
    const optionsBefore = JSON.stringify(props.options);
    const result = render(
      <RgxServicesProvider>
        <DecafSelect {...props} />
      </RgxServicesProvider>
    );
    expect(result.container.querySelector(".frozen-hint")).toBeTruthy();
    expect(JSON.stringify(props.options)).toBe(optionsBefore);
    expect(props.value).toBe("br");
    expect(props.theme).toEqual({ hint: "frozen-hint" });
  });

  it("forwards output events through onListenEvent with the output event name", () => {
    const onListenEvent = jest.fn();
    const select = render(
      <RgxServicesProvider>
        <DecafSelect
          name="listen-select"
          options={OPTIONS}
          onListenEvent={onListenEvent}
        />
      </RgxServicesProvider>
    );
    fireEvent.click(select.container.querySelector("[role='combobox']")!);
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({ name: "openEvent", component: "DecafSelect" })
    );
    fireEvent.click(
      select.container.querySelectorAll("[role='option']")[1] as HTMLElement
    );
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "changeEvent",
        component: "DecafSelect",
        value: "br",
      })
    );
    select.unmount();

    const multi = render(
      <RgxServicesProvider>
        <DecafMultiSelect
          name="listen-multi"
          options={OPTIONS}
          onListenEvent={onListenEvent}
        />
      </RgxServicesProvider>
    );
    fireEvent.click(multi.container.querySelector("[role='combobox']")!);
    fireEvent.click(
      multi.container.querySelectorAll("[role='option']")[0] as HTMLElement
    );
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "selectionChangeEvent",
        component: "DecafMultiSelect",
        value: ["us"],
      })
    );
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
      "src/lib/components/form-elements/select/DecafSelect.tsx": [
        "component.select.clear",
        "component.select.search",
        "component.select.no_results",
        "common.select",
      ],
      "src/lib/components/form-elements/multi-select/DecafMultiSelect.tsx": [
        "component.multi_select.remove_option",
        "component.multi_select.toggle_options",
        "component.select.search",
        "component.select.no_results",
        "common.select",
      ],
      "src/lib/components/form-elements/file-input/DecafFileInput.tsx": [
        "component.file_input.chosen",
        "component.file_input.removed",
        "component.file_input.selected_file",
        "component.file_input.remove_named",
        "component.file_upload.buttons.remove",
        "component.file_upload.errors.not_allowed",
        "component.file_upload.errors.max_size",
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
        const fragment = key.startsWith("component.file_upload.errors.")
          ? "component.file_upload.errors."
          : key;
        const present = key.startsWith("component.file_upload.errors.")
          ? source.includes(fragment)
          : source.includes(`"${fragment}"`) ||
            source.includes(`.${key.split(".").pop()}`);
        expect([file, key, present]).toEqual([file, key, true]);
      }
    }
    const multiInputFile =
      "src/lib/components/form-elements/multi-input/DecafMultiInput.tsx";
    const multiInputSource = read(multiInputFile);
    expect(multiInputSource).toContain('"component.multi_input"');
    for (const suffix of [
      "add",
      "add_first",
      "remove",
      "reorder",
      "row_label",
      "max_items",
      "max_items_reached",
    ]) {
      const key = `component.multi_input.${suffix}`;
      expect([key, hasKey(en, key), hasKey(pt, key)]).toEqual([
        key,
        true,
        true,
      ]);
      expect([
        key,
        multiInputSource.includes(`.${suffix}`) ||
          multiInputSource.includes(`"${suffix}"`),
      ]).toEqual([key, true]);
    }
  });
});
