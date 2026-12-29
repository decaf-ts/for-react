/**
 * @module tests/unit/components/theme-parity.spec
 * @description Proves every R06 component theme constant deep-equals the for-angular reference
 * theme entry at `../for-angular` commit `dade7939`.
 */
import { buttonTheme } from "../../../src/lib/components/button/theme";
import { iconTheme } from "../../../src/lib/components/icon/theme";
import { badgeTheme } from "../../../src/lib/components/badge/theme";
import {
  spinnerLoadingKey,
  spinnerTheme,
} from "../../../src/lib/components/spinner/theme";
import { loadingTheme } from "../../../src/lib/components/loading/theme";
import {
  progressSizes,
  progressTheme,
} from "../../../src/lib/components/progress/theme";
import { textTheme } from "../../../src/lib/text/theme";
import { linkTheme } from "../../../src/lib/link/theme";
import { logoTheme } from "../../../src/lib/components/utils/logo/theme";

import { buttonTheme as referenceButtonTheme } from "../../../../for-angular/src/lib/components/button/theme";
import { iconTheme as referenceIconTheme } from "../../../../for-angular/src/lib/components/icon/theme";
import { badgeTheme as referenceBadgeTheme } from "../../../../for-angular/src/lib/components/badge/theme";
import {
  spinnerLoadingKey as referenceSpinnerLoadingKey,
  spinnerTheme as referenceSpinnerTheme,
} from "../../../../for-angular/src/lib/components/spinner/theme";
import { loadingTheme as referenceLoadingTheme } from "../../../../for-angular/src/lib/components/loading/theme";
import {
  progressSizes as referenceProgressSizes,
  progressTheme as referenceProgressTheme,
} from "../../../../for-angular/src/lib/components/progress/theme";
import { textTheme as referenceTextTheme } from "../../../../for-angular/src/lib/text/theme";
import { linkTheme as referenceLinkTheme } from "../../../../for-angular/src/lib/link/theme";
import { logoTheme as referenceLogoTheme } from "../../../../for-angular/src/lib/components/utils/logo/theme";

describe("R06 theme parity with for-angular", () => {
  it("matches every component theme constant to the for-angular reference", () => {
    expect(buttonTheme).toEqual(referenceButtonTheme);
    expect(iconTheme).toEqual(referenceIconTheme);
    expect(badgeTheme).toEqual(referenceBadgeTheme);
    expect(spinnerTheme).toEqual(referenceSpinnerTheme);
    expect(spinnerLoadingKey).toEqual(referenceSpinnerLoadingKey);
    expect(loadingTheme).toEqual(referenceLoadingTheme);
    expect(progressTheme).toEqual(referenceProgressTheme);
    expect(progressSizes).toEqual(referenceProgressSizes);
    expect(textTheme).toEqual(referenceTextTheme);
    expect(linkTheme).toEqual(referenceLinkTheme);
    expect(logoTheme).toEqual(referenceLogoTheme);
  });
});
