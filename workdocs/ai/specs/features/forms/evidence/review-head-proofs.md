# Review head proofs - R03 forms

Reviewer run, 2026-12-29. From `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, one heavy
command at a time. Base: `e9747b2`. Head under review: `a6cb60c`, plus the reviewer's docs-only
commit `462f770` (three comment lines only; no code semantics changed).

## Gates at head

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, `eslint .` clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, `TypeScript: No errors found` |
| Full tests | `npm run test:all` | exit 0, `Test Suites: 177 passed, 177 total`, `Tests: 2565 passed, 2565 total`, 60.741 s |
| Build | `npm run build:prod` | exit 0, `Command - Scripts built successfully.`, declaration specifiers repaired |
| Built artifacts | `npm run test:lib` | exit 0, `test:lib OK — 13 esm, 12 cjs and 50 declared targets verified` |
| Circular | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

## `checks.md` proof groups at head

| Run group | Command | Result |
| --- | --- | --- |
| form-model | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/engine/forms/form-controls.spec.ts` | PASS, 7 passed (C1-C7) |
| form-service | `... tests/unit/engine/forms/form-service.spec.ts` | PASS, 17 passed (C12-C26) |
| validator-factory | `... tests/unit/engine/forms/validator-factory.spec.ts` | PASS, 12 passed (C27-C37) |
| contract-display | `... tests/unit/engine/contract/form-display-elements.spec.tsx` | PASS, 33 passed (C8-C17, C50, C53) |
| contract-read-delete | `... tests/unit/engine/contract/read-delete-no-form-group.spec.tsx` | PASS, 12 passed (C8-C11, C54) |
| contract-node-change | `... tests/unit/engine/contract/node-change-dispatch.spec.tsx` | PASS, 4 passed (C55, C58) |
| hook-parent | `... tests/unit/hooks/useRgxParent.spec.tsx` | PASS, 4 passed (C47-C48) |
| hook-field | `... tests/unit/hooks/useRgxField.spec.tsx` | PASS, 9 passed (C38-C44) |
| hook-selector | `... tests/unit/hooks/useRgxSelectorField.spec.tsx` | PASS, 5 passed (C45-C46) |
| hook-form | `... tests/unit/hooks/useRgxForm.spec.tsx` | PASS, 6 passed (C49-C52) |
| engine-core | `... tests/unit/engine/core tests/unit/engine/contract` | PASS, 19 suites, 192 passed (C56, C58) |
| legacy | `... tests/unit/engine.spec.ts tests/unit/validation.spec.ts tests/unit/rendering.spec.tsx tests/unit/visibility.spec.tsx tests/unit/form-validation-parity.spec.tsx tests/unit/components-behavior.spec.tsx tests/unit/crud-field-provider-sync.spec.tsx tests/unit/surface.spec.ts` | PASS, 8 suites, 74 passed (C57) |

Every test name printed by these runs matches the `Proof:` lines in `checks.md`.

Regression-test evidence: the eight legacy compatibility specs have no diff versus base
(`git diff --stat e9747b2..HEAD -- <those 8 files>` is empty) and pass at head; the R01 engine
core and contract specs pass (192 tests).

## Reviewer probes at head (refusing findings)

Both probes run against `lib/cjs` built by `npm run build:prod` at `a6cb60c` (the later
`462f770` changed comments only).

### Probe 1 - `parentForm: RgxFormControl` on a create render

Command:

```bash
node -e '
const React = require("react");
const { RgxRenderingEngine } = require("./lib/cjs/lib/engine/RgxRenderingEngine.cjs");
const { RgxFormControl, RgxFormGroup } = require("./lib/cjs/lib/engine/form-controls.cjs");
const Form = (p) => React.createElement("form", null, p.children);
const Field = (p) => React.createElement("div", null);
RgxRenderingEngine.registerComponent("probe-form", Form, { kind: "display" });
RgxRenderingEngine.registerComponent("probe-field", Field, { kind: "field" });
const engine = new RgxRenderingEngine();
const run = (label, parentForm, childProps) => {
  try {
    const res = engine.renderRequest({ id: label, operation: "create", parentForm, source: { kind: "component", component: "probe-form", props: {}, children: [{ tag: "probe-field", props: childProps }] } });
    const child = res.root.children[0];
    console.log(label + ": ok, root props.formGroup is parentForm=" + (res.root.props.formGroup === parentForm) + ", child props.formControl=" + String(child.props.formControl) + ", parent controls=" + (parentForm.controls ? Object.keys(parentForm.controls).join(",") : "n/a"));
  } catch (e) { console.log(label + ": THREW " + e.message); }
};
run("leaf-parent-flat", new RgxFormControl("root"), { name: "code", path: "code", type: "text" });
run("leaf-parent-nested", new RgxFormControl("root"), { name: "code", path: "user.code", childOf: "user", type: "text" });
run("group-parent-nested", new RgxFormGroup({}), { name: "code", path: "user.code", childOf: "user", type: "text" });
'
```

Output:

```
decaf's react rendering engine loaded
leaf-parent-flat: ok, root props.formGroup is parentForm=true, child props.formControl=null, parent controls=n/a
leaf-parent-nested: THREW currentGroup.addControl is not a function
group-parent-nested: ok, root props.formGroup is parentForm=true, child props.formControl=[object Object], parent controls=user
```

Required by plan door 2 / AC8: `IRgxRenderRequest.parentForm` accepts `RgxFormParent | RgxFormControl`
for every operation and "each controlled child carries `props.formControl`". A `RgxFormGroup`
parentForm attaches the child (`group-parent-nested`); a `RgxFormControl` parentForm on create
silently leaves the flat child control unattached (`props.formControl=null`) and throws
`currentGroup.addControl is not a function` for a nested path.

### Probe 2 - group/array subscriber notifications

Command:

```bash
node -e '
const { RgxFormGroup, RgxFormControl } = require("./lib/cjs/lib/engine/form-controls.cjs");
const a = new RgxFormControl("a"), b = new RgxFormControl("b");
const group = new RgxFormGroup({ a, b });
let calls = 0;
group.subscribe(() => calls++);
group.setValue({ a: "x", b: "y" });
console.log("group.setValue({a,b}) -> group subscriber calls:", calls);
calls = 0;
group.setValue({ a: "x", b: "y" }, { emitEvent: false });
console.log("group.setValue emitEvent:false -> group subscriber calls:", calls);
const one = new RgxFormControl("a");
const g1 = new RgxFormGroup({ one });
let c = 0;
g1.subscribe(() => c++);
g1.setValue({ one: "b" });
console.log("1-child group setValue -> group calls:", c);
c = 0;
g1.setValue({ one: "b" }, { emitEvent: false });
console.log("1-child emitEvent:false -> group calls:", c);
'
```

Output:

```
group.setValue({a,b}) -> group subscriber calls: 3
group.setValue emitEvent:false -> group subscriber calls: 2
1-child group setValue -> group calls: 2
1-child emitEvent:false -> group calls: 1
```

Required by plan door 1 (`setValue(value, options?: { emitEvent?: boolean })`, JSDoc "Pass
`emitEvent: false` to skip notifications") and AC2 ("each subscriber SHALL be notified once"
per mutation). `RgxFormGroup.setValue`/`RgxFormArray.setValue` notify the group subscriber once
per child (through `childChanged`) plus once more at the end, and `emitEvent: false` still
notifies it.

## Sensitive data

`git diff e9747b2..HEAD | grep -nEi "(api[_-]?key|secret|password\s*[:=]|token\s*[:=]|bearer
|-----BEGIN|mongodb://|postgres://|@[a-z0-9.-]+\.(com|io|net|org)|IP pattern)"` returns only test
fixture identifiers and class strings (`password` / `secret` field names and a weak-password test
literal in `validator-factory.spec.ts`). `grep -rnEi` over `workdocs/ai/specs/features/forms/`
returns only the theme class strings in `plan.md`. No credential, token, key, connection string,
infrastructure detail, PII or client data in the diff or the flow folder. No
`workdocs/ai/project/secret-allowlist.md` exists.

## Code-reviewer scripts

- `pr_analyzer.py --base e9747b2 --head HEAD --json`: complexity 9/10, 34 files, 9 commits.
  One `critical` heuristic: `hardcoded_secrets` in `tests/unit/engine/forms/validator-factory.spec.ts`
  (matches the `password: "same"` test fixture of the comparison-validator case at line 283, not
  a credential). `csharp_blocking_async` hits on `useRgxField.spec.tsx` / `useRgxForm.spec.tsx`
  are the C#-only heuristic (React Testing Library `act`/async calls). False positives.
- `code_quality_checker.py src/lib/engine --json`: average 93.2, grade A; RgxFormService.ts
  scored 34/F on structural heuristics only (>500-line file, parser grouping methods as one
  function). `src/lib/hooks --json`: average 92.8, grade A. Structural heuristics only; noted,
  not refusing.
- `review_report_generator.py`: combines the hits above; `Block` comes from the false-positive
  `hardcoded_secrets` hit. No real critical issue.

## Documentation fix

`462f770 DECAF-895: docs(engine): correct renderRequest, spawn and validateFields docs`
(comments only). After the commit: `npx tsc --noEmit -p tsconfig.json` exit 0,
`npm run lint` exit 0.
