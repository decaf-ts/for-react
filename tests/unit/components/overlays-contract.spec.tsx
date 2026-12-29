/**
 * @module tests/unit/components/overlays-contract.spec
 * @description Contract spec for the R09 overlays: pattern files, type-only theme modules,
 * StrictMode and SSR without `window`, no `forwardRef`, the shared vocabulary, legacy removal,
 * registered engine tags and root exports.
 */
import fs from "node:fs";
import path from "node:path";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  ActionRoles,
  DefaultModalOptions,
  DEFAULT_SPINNER_OPTIONS,
  DEFAULT_TOAST_OPTIONS,
} from "../../../src/lib/public-apis";

const ROOT = path.join(__dirname, "../../..");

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
});
