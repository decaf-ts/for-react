# R33 post-commit fix: docs-consistency spec after R33 spec archive

Date: 2026-12-30
Base commit: 1300020
Scope: `tests/unit/docs-consistency.spec.ts` only (plus this evidence file).

## Cause

Test "leaves workdocs 5-HowToUse to R16 and reports any stale entry" read
`workdocs/ai/specs/features/demo-and-release-close/REPORT.md` directly, while
R33 archived the spec folder to `workdocs/ai/specs/.history/demo-and-release-close`.
The spec already resolves `specDir` through the `features` / `.history` fallback
(lines 6-8) and uses it for `evidence/`; the REPORT.md read bypassed it.

## Change

Replaced the hardcoded path read with `readFileSync(join(specDir, "REPORT.md"), "utf8")`.
Assertions unchanged (still requires `DECISION FLAGGED FOR REVIEW`,
`workdocs/5-HowToUse.md` and `R16` in the report).

Before: ENOENT on `workdocs/ai/specs/features/demo-and-release-close/REPORT.md`.

## Proofs

### docs-consistency spec

```
PASS tests/unit/docs-consistency.spec.ts
  R33 documentation consistency
    ✓ keeps the root workdocs sources current for the program surface (3 ms)
    ✓ regenerates README from the workdocs sources without template or stale text (1 ms)
    ✓ leaves workdocs 5-HowToUse to R16 and reports any stale entry (1 ms)
    ✓ matches the README subpath list to the package exports (2 ms)
    ✓ records the clean consumer evidence (1 ms)
    ✓ reconciles every roadmap row status and records the R18 exclusion (2 ms)
    ✓ archives the finished specs under history leaving the program folder (2 ms)
    ✓ records the archive evidence (3 ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
```

### lint

```
> @decaf-ts/for-react@0.0.1 lint
> eslint .
```

(exit 0)

### typecheck

```
npx tsc --noEmit -p tsconfig.json
EXIT:0
```

### full suite

```
Test Suites: 332 passed, 332 total
Tests:       3539 passed, 3539 total
Snapshots:   0 total
Time:        130.711 s
Ran all test suites matching /tests.
```

STATUS: DONE
