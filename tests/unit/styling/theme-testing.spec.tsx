/**
 * @module tests/unit/styling/theme-testing.spec
 * @description Proves the React theme-override helper: walks every string leaf,
 * proves at least one leaf, restores defaults, throws for an active unproven
 * slot, skips inactive or duplicate slots, reads the supplied container or
 * `document.body`, and imports neither a test runner nor React.
 */
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { mergeTheme, type ThemeOverride } from "../../../src/lib/utils/helpers";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";

interface ProbeTheme {
  root: string;
  label: string;
  inactive: string;
  duplicateA: string;
  duplicateB: string;
}

const BASE_THEME: ProbeTheme = {
  root: "probe-root-default",
  label: "probe-label-default",
  inactive: "probe-inactive-default",
  duplicateA: "probe-shared-duplicate",
  duplicateB: "probe-shared-duplicate",
};

function ProbeComponent(props: {
  theme?: ThemeOverride<ProbeTheme>;
  ignoreLabelOverride?: boolean;
  renderInactive?: boolean;
}) {
  const resolved = mergeTheme(BASE_THEME, props.theme);
  const label = props.ignoreLabelOverride ? BASE_THEME.label : resolved.label;
  return (
    <div className={resolved.root}>
      <span className={label} />
      <span className={BASE_THEME.duplicateA} />
      {props.renderInactive ? <span className={resolved.inactive} /> : null}
    </div>
  );
}

describe("theme-testing", () => {
  it("passes for a component that renders merged theme classes and restores defaults", () => {
    const result = render(<ProbeComponent />);
    const rerender = (theme?: ThemeOverride<ProbeTheme>) => {
      result.rerender(<ProbeComponent theme={theme} />);
    };

    expect(() =>
      expectThemeOverrideRendered({
        theme: BASE_THEME,
        rerender,
        container: result.container,
      })
    ).not.toThrow();

    const markup = result.container.innerHTML;
    expect(markup).toContain("probe-root-default");
    expect(markup).toContain("probe-label-default");
    expect(markup).not.toContain("theme-probe-slot");
    result.unmount();
  });

  it("throws when an active theme slot does not reach the DOM", () => {
    const result = render(<ProbeComponent ignoreLabelOverride />);
    const rerender = (theme?: ThemeOverride<ProbeTheme>) => {
      result.rerender(<ProbeComponent theme={theme} ignoreLabelOverride />);
    };

    expect(() =>
      expectThemeOverrideRendered({
        theme: BASE_THEME,
        rerender,
        container: result.container,
      })
    ).toThrow(
      "slot label default classes were rendered but the theme override did not reach the DOM"
    );
    result.unmount();
  });

  it("skips inactive and duplicate slots and requires a proven leaf", () => {
    const result = render(<ProbeComponent ignoreLabelOverride />);
    const rerender = (theme?: ThemeOverride<ProbeTheme>) => {
      result.rerender(<ProbeComponent theme={theme} ignoreLabelOverride />);
    };

    expect(() =>
      expectThemeOverrideRendered({
        theme: {
          duplicateA: BASE_THEME.duplicateA,
          duplicateB: BASE_THEME.duplicateB,
          inactive: BASE_THEME.inactive,
          root: BASE_THEME.root,
        },
        rerender,
        container: result.container,
      })
    ).not.toThrow();
    result.unmount();

    const quiet = render(<div />);
    expect(() =>
      expectThemeOverrideRendered({
        theme: BASE_THEME,
        rerender: () => {
          quiet.rerender(<div />);
        },
        container: quiet.container,
      })
    ).toThrow(/no theme override reached the DOM/);
    quiet.unmount();
  });

  it("inspects the supplied container and defaults to document.body", () => {
    const supplied = document.createElement("div");
    supplied.innerHTML = `<div class="${BASE_THEME.root}"><span class="${BASE_THEME.label}"></span></div>`;
    const suppliedRerender = (theme?: ThemeOverride<ProbeTheme>) => {
      const resolved = mergeTheme(BASE_THEME, theme);
      const target = supplied.firstElementChild as HTMLElement;
      target.className = resolved.root;
      (target.firstElementChild as HTMLElement).className = resolved.label;
    };
    expect(() =>
      expectThemeOverrideRendered({
        theme: BASE_THEME,
        rerender: suppliedRerender,
        container: supplied,
      })
    ).not.toThrow();

    const attached = document.createElement("div");
    attached.innerHTML = `<div class="${BASE_THEME.root}"><span class="${BASE_THEME.label}"></span></div>`;
    document.body.appendChild(attached);
    const bodyRerender = (theme?: ThemeOverride<ProbeTheme>) => {
      const resolved = mergeTheme(BASE_THEME, theme);
      const target = attached.firstElementChild as HTMLElement;
      target.className = resolved.root;
      (target.firstElementChild as HTMLElement).className = resolved.label;
    };
    expect(() =>
      expectThemeOverrideRendered({
        theme: BASE_THEME,
        rerender: bodyRerender,
      })
    ).not.toThrow();
    attached.remove();
  });

  it("imports neither a test runner nor React", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../../../src/lib/shared/theme-testing.ts"),
      "utf8"
    );
    expect(source).not.toMatch(/from\s+["'](jest|vitest|react|@testing-library)/);
    expect(source).not.toMatch(/import\s+React/);
    expect(source).not.toMatch(/require\(/);
  });
});
