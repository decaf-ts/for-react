/**
 * @module tests/unit/engine/contract/route-access-doc.spec
 * @description Documentation contract for the route guard decorators.
 * @summary Keeps the route decorator README aligned with the emitted decorator
 * and inheritance contract and records the absence of a local React route-access
 * skill.
 */
import { existsSync, readFileSync } from "fs";
import { join } from "path";

const skillFolder = join(process.cwd(), "workdocs/ai/skills/decaf-react-route-access");
const hasSkill = existsSync(skillFolder);
const readme = readFileSync(
  join(process.cwd(), "src/lib/engine/uidecorators/README.md"),
  "utf8"
);

describe("route access documentation contract", () => {
  it("documents the uiguard declaration contract slot decorators inheritance modes and blockOperations rules in the uidecorators README", () => {
    expect(readme).toContain("`@uiguard(config?, inheritKeys?, handler?)`");
    expect(readme).toContain(
      "a bare function or guard class (recorded as `canActivate`)"
    );
    expect(readme).toMatch(
      /a bare function or guard class as `canActivate`/i
    );
    expect(readme).toContain(
      "each slot decorator delegates to `@uiguard(undefined, true, { slot: fn })`"
    );
    for (const decorator of [
      "@uicanactivate(fn)",
      "@uicanactivatechild(fn)",
      "@uicanmatch(fn)",
      "@uicandeactivate(fn)",
    ]) {
      expect(readme).toContain(decorator);
    }
    for (const excluded of [
      "`loadChildren`",
      "`outlet`",
      "`canActivate`",
      "`canActivateChild`",
      "`canMatch`",
      "`canDeactivate`",
      "`children`",
      "`loadComponent`",
      "`component`",
      "`resolve`",
      "`menu`",
      "`data`",
      "`redirectTo`",
      "`pathMatch`",
      "`providers`",
    ]) {
      expect(readme).toContain(excluded);
    }
    expect(readme).toContain("An array: add the named keys");
    expect(readme).toContain("`false`: reset before the route receives parent keys");
    expect(readme).toContain("Arrays accumulate down the current branch");
    expect(readme).toContain("`route.data.blockOperations`");
    expect(readme).toContain("the page hides blocked operations");

    const legacyGuardProps =
      /@uiguard\s*\(\s*\{[^}]*\b(?:canActivate|canActivateChild|canMatch|canDeactivate|inheritKeys)\s*:/s;
    expect(readme).not.toMatch(legacyGuardProps);
  });

  it("keeps the route access guidance aligned when a route access skill exists and records its absence otherwise", () => {
    if (hasSkill) {
      const skill = readFileSync(join(skillFolder, "SKILL.md"), "utf8");
      for (const decorator of [
        "@uicanactivate",
        "@uicanactivatechild",
        "@uicanmatch",
        "@uicandeactivate",
      ]) {
        expect(skill).toContain(decorator);
      }
      expect(skill).toContain("`inheritKeys` omitted means `true`");
      expect(skill).toContain("an array adds named keys");
      expect(skill).toContain("`true`");
      expect(skill).toContain("`false`");
      expect(skill).toContain("resets before this route receives parent keys");
      expect(skill).toContain("throws `InternalError` naming the invalid key");
      expect(skill).toContain("`route.data.blockOperations`");
      expect(skill).toContain("the page hides blocked operations");
    } else {
      expect(readme).toContain(
        "There is no `decaf-react-route-access` skill in this repository"
      );
      expect(readme).toContain("decaf-angular-route-access");
    }
  });
});
