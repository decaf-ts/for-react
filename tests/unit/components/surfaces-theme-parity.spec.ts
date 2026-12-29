/**
 * @module tests/unit/components/surfaces-theme-parity.spec
 * @description Theme parity spec for the R07 surfaces: every theme constant deep-equals the
 * for-angular entry at the pinned reference checkout (`../for-angular`, commit `dade7939`).
 */
import fs from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import {
  CARD_BORDER_SHADES,
  CARD_COLOR_CLASSES,
  cardDescriptionTheme,
  cardMetaTheme,
  cardSubtitleTheme,
  cardTheme,
  cardTitleTheme,
  type CardSize,
} from "../../../src/lib/components/card/theme";
import {
  ContainerSizeClasses,
  ContainerVerticalPaddingClass,
  ContainerVerticalPaddingClasses,
  containerTheme,
} from "../../../src/lib/components/container/theme";
import {
  ALERT_ASSERTIVE_COLORS,
  alertTheme,
} from "../../../src/lib/components/alert/theme";
import { emptyStateTheme } from "../../../src/lib/components/empty-state/theme";
import { imageGridTheme, imageTheme } from "../../../src/lib/components/image/theme";
import { responsiveImageTheme } from "../../../src/lib/components/image/responsive-image/theme";
import { twoColumnImageGridTheme } from "../../../src/lib/components/image/two-column-image-grid/theme";
import { threeColumnImageGridTheme } from "../../../src/lib/components/image/three-column-image-grid/theme";

const REFERENCE = path.join(__dirname, "../../../../for-angular");

/**
 * Transpiles and evaluates a for-angular theme module, eliding its import statements so the
 * pure class-string constants can be compared without loading the Angular reference tree.
 */
function loadReference(relativePath: string): Record<string, unknown> {
  const source = fs
    .readFileSync(path.join(REFERENCE, relativePath), "utf8")
    .replace(/^import\s+.*;\s*$/gm, "");
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const exportsObj: Record<string, unknown> = {};
  const moduleObj = { exports: exportsObj };
  new Function("exports", "require", "module", js)(
    exportsObj,
    () => ({}),
    moduleObj
  );
  return moduleObj.exports as Record<string, unknown>;
}

describe("R07 surfaces theme parity", () => {
  it("matches every R07 theme constant to the for-angular reference", () => {
    const card = loadReference("src/lib/components/card/theme.ts");
    const referenceCardTheme = card.cardTheme as Record<string, unknown> & {
      bodyWrap: (size: CardSize) => string;
    };
    const { bodyWrap: actualBodyWrap, ...actualCardRest } = cardTheme;
    const { bodyWrap: referenceBodyWrap, ...referenceCardRest } =
      referenceCardTheme;
    expect(actualCardRest).toEqual(referenceCardRest);
    for (const size of [
      "blank",
      "small",
      "default",
      "medium",
      "large",
    ] as CardSize[]) {
      expect([size, actualBodyWrap(size)]).toEqual([
        size,
        referenceBodyWrap(size),
      ]);
    }
    expect(CARD_COLOR_CLASSES).toEqual(card.CARD_COLOR_CLASSES);
    expect(CARD_BORDER_SHADES).toEqual(card.CARD_BORDER_SHADES);
    expect(cardMetaTheme).toEqual(card.cardMetaTheme);
    expect(cardSubtitleTheme).toEqual(card.cardSubtitleTheme);
    expect(cardTitleTheme).toEqual(card.cardTitleTheme);
    expect(cardDescriptionTheme).toEqual(card.cardDescriptionTheme);

    const container = loadReference("src/lib/components/container/theme.ts");
    expect(containerTheme).toEqual(container.containerTheme);
    expect(ContainerSizeClasses).toEqual(container.ContainerSizeClasses);
    expect(ContainerVerticalPaddingClasses).toEqual(
      container.ContainerVerticalPaddingClasses
    );
    expect(ContainerVerticalPaddingClass).toEqual(
      container.ContainerVerticalPaddingClass
    );

    const alert = loadReference("src/lib/components/alert/theme.ts");
    expect(alertTheme).toEqual(alert.alertTheme);
    expect(ALERT_ASSERTIVE_COLORS).toEqual(alert.ALERT_ASSERTIVE_COLORS);

    expect(emptyStateTheme).toEqual(
      loadReference("src/lib/components/empty-state/theme.ts").emptyStateTheme
    );

    const image = loadReference("src/lib/components/image/image.theme.ts");
    expect(imageTheme).toEqual(image.imageTheme);
    const imageGrid = loadReference(
      "src/lib/components/image/image-grid.theme.ts"
    );
    expect(imageGridTheme).toEqual(imageGrid.imageGridTheme);
    expect(responsiveImageTheme).toEqual(
      loadReference("src/lib/components/image/responsive-image/theme.ts")
        .responsiveImageTheme
    );
    expect(twoColumnImageGridTheme).toEqual(
      loadReference("src/lib/components/image/two-column-image-grid/theme.ts")
        .twoColumnImageGridTheme
    );
    expect(threeColumnImageGridTheme).toEqual(
      loadReference(
        "src/lib/components/image/three-column-image-grid/theme.ts"
      ).threeColumnImageGridTheme
    );
  });
});
