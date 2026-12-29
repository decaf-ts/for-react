/**
 * @module tests/unit/styling/package-peers.spec
 * @description Guard for the R05 dependency contract: required Ionic 9.1 and
 * React Router 7 peers, the Tailwind/Sass/Storybook/Tabler tooling ranges, the
 * styling scripts and the `./assets/*` export.
 */
import fs from "node:fs";
import path from "node:path";

interface PackageJson {
  scripts?: Record<string, string>;
  exports?: Record<string, unknown>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, unknown>;
  devDependencies?: Record<string, string>;
  dependencies?: Record<string, string>;
}

const ROOT = path.resolve(__dirname, "../../..");
const pkg = JSON.parse(
  fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
) as PackageJson;

describe("styling foundation package contract", () => {
  it("declares Ionic 9.1 and React Router 7 peers as required", () => {
    expect(pkg.peerDependencies?.["@ionic/react"]).toBe(">=9.1 <10");
    expect(pkg.peerDependencies?.["@ionic/react-router"]).toBe(">=9.1 <10");
    expect(pkg.peerDependencies?.["react-router"]).toBe(">=7.15 <8");
    expect(pkg.peerDependencies?.["react-router-dom"]).toBe(">=7.15 <8");
    expect(pkg.peerDependenciesMeta?.["@ionic/react"]).toBeUndefined();
  });

  it("declares Tailwind Storybook and icons tooling in the planned ranges", () => {
    const dev = pkg.devDependencies ?? {};
    expect(dev["@ionic/react"]).toBe("^9.1.2");
    expect(dev["@ionic/react-router"]).toBe("^9.1.2");
    expect(dev["react-router"]).toBe("^7.18.6");
    expect(dev["react-router-dom"]).toBe("^7.18.6");
    expect(dev["tailwindcss"]).toBe("^4.3.5");
    expect(dev["@tailwindcss/cli"]).toBe("^4.3.5");
    expect(dev["@tailwindcss/vite"]).toBe("^4.3.5");
    expect(dev["sass"]).toBe("^1.97.3");
    expect(dev["storybook"]).toBe("^10.6.9");
    expect(dev["@storybook/react-vite"]).toBe("^10.6.9");
    expect(dev["@storybook/addon-a11y"]).toBe("^10.6.9");
    expect(dev["@storybook/addon-docs"]).toBe("^10.6.9");
    expect(dev["eslint-plugin-storybook"]).toBe("^10.6.9");
    expect(pkg.dependencies?.["@tabler/icons-sprite"]).toBe("^3.47.0");
  });

  it("wires the styling build icons drift and storybook scripts", () => {
    const scripts = pkg.scripts ?? {};
    expect(scripts["build:icons"]).toBe("node scripts/build-icons-sprites.mjs");
    expect(scripts["build:lib-css"]).toBe("node scripts/build-lib-css.mjs");
    expect(scripts["check:theme-drift"]).toBe(
      "node scripts/check-theme-drift.mjs"
    );
    expect(scripts["storybook"]).toBeDefined();
    expect(scripts["build-storybook"]).toBeDefined();

    const buildProd = scripts["build:prod"] ?? "";
    const cssIndex = buildProd.indexOf("node scripts/build-lib-css.mjs");
    const bundleIndex = buildProd.indexOf("node scripts/bundle-styles.mjs");
    expect(cssIndex).toBeGreaterThanOrEqual(0);
    expect(bundleIndex).toBeGreaterThan(cssIndex);
  });

  it("maps the assets export to the emitted library folder", () => {
    expect(pkg.exports?.["./assets/*"]).toBe("./lib/assets/*");
  });
});
