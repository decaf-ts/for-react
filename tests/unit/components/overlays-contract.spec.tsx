/**
 * @jest-environment node
 * @module tests/unit/components/overlays-contract.spec
 * @description Contract spec for the R09 overlays: pattern files, type-only theme modules,
 * StrictMode and SSR without `window`, no `forwardRef`, the shared vocabulary, legacy removal,
 * registered engine tags and root exports. Runs under the node environment so the server render
 * runs with no `document`; the StrictMode case installs a JSDOM instance itself.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import { OperationKeys } from "@decaf-ts/db-decorators";
import * as api from "../../../src/lib/public-apis";
import {
  ActionRoles,
  DefaultModalOptions,
  DEFAULT_SPINNER_OPTIONS,
  DEFAULT_TOAST_OPTIONS,
} from "../../../src/lib/public-apis";
import { DecafModal } from "../../../src/lib/components/modal/DecafModal";
import { DecafModalConfirm } from "../../../src/lib/components/modal/DecafModalConfirm";
import { DecafOffcanvas } from "../../../src/lib/components/offcanvas/DecafOffcanvas";
import { DecafToast } from "../../../src/lib/components/toast/DecafToast";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { modalTheme } from "../../../src/lib/components/modal/theme";

const ROOT = path.join(__dirname, "../../..");

interface IR09Component {
  name: string;
  folder: string;
  component: string;
  theme: string;
  readme: string;
  story: string;
  spec: string;
  css: string;
}

const COMPONENTS: IR09Component[] = [
  {
    name: "DecafModal",
    folder: "src/lib/components/modal",
    component: "DecafModal.tsx",
    theme: "src/lib/components/modal/theme.ts",
    readme: "src/lib/components/modal/README.md",
    story: "src/lib/components/modal/DecafModal.stories.tsx",
    spec: "tests/unit/components/modal.spec.tsx",
    css: "modal.css",
  },
  {
    name: "DecafModalConfirm",
    folder: "src/lib/components/modal",
    component: "DecafModalConfirm.tsx",
    theme: "src/lib/components/modal/theme.ts",
    readme: "src/lib/components/modal/README.md",
    story: "src/lib/components/modal/DecafModalConfirm.stories.tsx",
    spec: "tests/unit/components/modal-confirm.spec.tsx",
    css: "modal.css",
  },
  {
    name: "DecafOffcanvas",
    folder: "src/lib/components/offcanvas",
    component: "DecafOffcanvas.tsx",
    theme: "src/lib/components/offcanvas/theme.ts",
    readme: "src/lib/components/offcanvas/README.md",
    story: "src/lib/components/offcanvas/DecafOffcanvas.stories.tsx",
    spec: "tests/unit/components/offcanvas.spec.tsx",
    css: "offcanvas.css",
  },
  {
    name: "DecafToast",
    folder: "src/lib/components/toast",
    component: "DecafToast.tsx",
    theme: "src/lib/components/toast/theme.ts",
    readme: "src/lib/components/toast/README.md",
    story: "src/lib/components/toast/DecafToast.stories.tsx",
    spec: "tests/unit/components/toast.spec.tsx",
    css: "toast.css",
  },
];

const TYPE_ONLY_THEME_MODULES = [
  "src/lib/components/modal/theme.ts",
  "src/lib/components/offcanvas/theme.ts",
  "src/lib/components/toast/theme.ts",
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R09 overlays contract", () => {
  it("exports the R09 shared vocabulary from the shared modules and root", () => {
    const source = read("src/lib/shared/types.ts");
    for (const name of ["ToastPosition", "ToastOptions", "ActionRole"]) {
      expect(new RegExp(`export (type|interface) ${name}\\b`).test(source)).toBe(
        true
      );
    }
    for (const name of [
      "DecafSpinnerOptions",
      "DecafToastOptions",
      "DecafToastRole",
      "IDecafToast",
      "IDecafSpinner",
    ]) {
      expect(source).toContain(name);
    }
    expect(source).toContain("@decaf-ts/ui-decorators");
    const publicApis = read("src/lib/public-apis.ts");
    for (const entry of [
      'export * from "./shared/types.js"',
      'export * from "./engine/index.js"',
      'export * from "./utils/index.js"',
    ]) {
      expect(publicApis).toContain(entry);
    }
    expect(exists("src/lib/shared/types.ts")).toBe(true);
  });

  it("exports the overlay defaults and ActionRoles matching for-angular", () => {
    expect(ActionRoles).toEqual({
      cancel: "cancel",
      confirm: "confirm",
      submit: "submit",
      clear: "clear",
      close: "close",
      back: "back",
      [OperationKeys.CREATE]: OperationKeys.CREATE,
      [OperationKeys.READ]: OperationKeys.READ,
      [OperationKeys.UPDATE]: OperationKeys.UPDATE,
      [OperationKeys.DELETE]: OperationKeys.DELETE,
    });
    expect(DefaultModalOptions).toEqual({
      component: "",
      showBackdrop: true,
      backdropDismiss: false,
      animated: true,
      canDismiss: true,
      showBackdropTapClose: true,
      focusTrap: true,
    });
    expect(DEFAULT_SPINNER_OPTIONS).toEqual({
      cssClass: "decaf-loading",
      duration: undefined,
      message: "Loading...",
      spinner: "crescent",
      backdropDismiss: false,
      showBackdrop: true,
      animated: true,
    });
    expect(DEFAULT_TOAST_OPTIONS).toEqual({
      duration: 3000,
      position: "top",
      animated: true,
    });
  });

  it("gives every R09 component its pattern files and non-empty spec", () => {
    for (const entry of COMPONENTS) {
      for (const file of [
        `${entry.folder}/${entry.component}`,
        entry.theme,
        entry.readme,
        entry.story,
        entry.spec,
      ]) {
        expect([file, exists(file)]).toEqual([file, true]);
        expect([file, read(file).trim().length > 0]).toEqual([file, true]);
      }
      expect([entry.story, read(entry.story).includes(entry.css)]).toEqual([
        entry.story,
        true,
      ]);
    }
  });

  it("keeps every R09 theme module free of runtime imports", () => {
    for (const file of TYPE_ONLY_THEME_MODULES) {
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

  it("renders every R09 component under StrictMode and on the server without window", async () => {
    const tree = (
      <>
        <DecafModal uid="contract-modal" title="Contract" />
        <DecafModalConfirm uid="contract-confirm" title="Confirm" alert />
        <DecafOffcanvas uid="contract-offcanvas" title="Contract" isOpen />
        <DecafToast uid="contract-toast" message="Contract" />
      </>
    );
    const html = renderToStaticMarkup(tree);
    expect(html).toContain("<ion-modal");
    expect(html).toContain("show-backdrop");
    expect(html).toContain("dcf-offcanvas-panel");

    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    const globals = globalThis as unknown as Record<string, unknown>;
    globals["window"] = dom.window;
    globals["document"] = dom.window.document;
    globals["navigator"] = dom.window.navigator;
    globals["HTMLElement"] = dom.window.HTMLElement;
    globals["Node"] = dom.window.Node;
    globals["CustomEvent"] = dom.window.CustomEvent;
    globals["Event"] = dom.window.Event;
    globals["Element"] = dom.window.Element;
    globals["DocumentFragment"] = dom.window.DocumentFragment;
    globals["NodeFilter"] = dom.window.NodeFilter;
    globals["SVGElement"] = dom.window.SVGElement;
    globals["MutationObserver"] = dom.window.MutationObserver;

    const { createRoot } = await import("react-dom/client");
    const { flushSync } = await import("react-dom");
    const host = dom.window.document.createElement("div");
    dom.window.document.body.appendChild(host);
    const root = createRoot(host);
    try {
      flushSync(() => {
        root.render(<React.StrictMode>{tree}</React.StrictMode>);
      });
      const elements = dom.window.document.querySelectorAll("ion-modal");
      expect(elements.length).toBe(2);
      for (const element of Array.from(elements)) {
        expect(element.classList.contains(modalTheme.host)).toBe(true);
      }
      const offcanvasPanel = dom.window.document.querySelector(
        ".dcf-offcanvas-panel"
      );
      expect(offcanvasPanel).toBeTruthy();
    } finally {
      root.unmount();
    }
  });

  it("never uses forwardRef in a R09 component source", () => {
    for (const entry of COMPONENTS) {
      const file = `${entry.folder}/${entry.component}`;
      expect([file, /\bforwardRef\b/.test(read(file))]).toEqual([file, false]);
    }
  });

  it("removes the legacy RgxModal file and its exported names", () => {
    expect(exists("src/lib/components/modal/RgxModal.tsx")).toBe(false);
    const exported = api as unknown as Record<string, unknown>;
    for (const removed of [
      "RgxModal",
      "RgxModalConfirm",
      "presentRgxModal",
      "PresentedModal",
    ]) {
      expect([removed, exported[removed]]).toEqual([removed, undefined]);
    }
  });

  it("registers the four R09 engine tags to the Decaf components", () => {
    registerDefaultComponents();
    expect(RgxComponentRegistry.get("ngx-decaf-modal")).toBe(DecafModal);
    expect(RgxComponentRegistry.get("ngx-decaf-modal-confirm")).toBe(
      DecafModalConfirm
    );
    expect(RgxComponentRegistry.get("ngx-decaf-offcanvas")).toBe(
      DecafOffcanvas
    );
    expect(RgxComponentRegistry.get("ngx-decaf-toast")).toBe(DecafToast);
  });

  it("exports the R09 components helpers and services from the package root", () => {
    const exported = api as unknown as Record<string, unknown>;
    for (const name of [
      "DecafModal",
      "DecafModalConfirm",
      "DecafOffcanvas",
      "DecafToast",
      "presentModal",
      "presentModalConfirm",
      "presentModalAlert",
      "mountOverlay",
      "RgxSpinner",
      "RgxToast",
      "getRgxSpinner",
      "getRgxToast",
      "ActionRoles",
      "DefaultModalOptions",
      "DEFAULT_SPINNER_OPTIONS",
      "DEFAULT_TOAST_OPTIONS",
    ]) {
      expect([name, exported[name]]).not.toEqual([name, undefined]);
    }
    expect(exists("src/lib/components/offcanvas/DecafOffcanvas.tsx")).toBe(true);
    expect(exists("src/lib/components/toast/DecafToast.tsx")).toBe(true);
    expect(exists("src/lib/components/modal/modal.helpers.ts")).toBe(true);
  });
});
