# Project state

## Decisions

Only decisions the owner made. AD-004 to AD-013 accept or change the recommendations of the program roadmap, questions Q1 to Q10.

| ID | Decision | Rationale | Status | Date |
| --- | --- | --- | --- | --- |
| AD-001 | A component that does not exist in for-angular today must not exist in for-react | Owner, verbatim: "componentes que não estão mais no for angular atualmente, tmbm nao devem estar no react" | active | 2026-12-28 |
| AD-002 | The components are rewritten to the current for-angular pattern on a new branch, and the engine is adapted to React where React needs it | Owner, verbatim: "num novo branch reescrever os componentes já no padrão novo. adequando o que for necessario da engine para react, logicamente" | active | 2026-12-28 |
| AD-003 | The work is a roadmap that starts with `src/lib` and then goes to the other folders of `src` | Owner, verbatim: "cria no padrão de roadmap, para iniciar com src/lib e depois ir para os demais em src" | active | 2026-12-28 |
| AD-004 | Handlers and events receive the plain node handle `IRgxNode`, not an object that imitates Angular signals | Owner, answer to Q1: "1 ok" | active | 2026-12-28 |
| AD-005 | Components use the `Rgx` prefix, with no `*Component` or unprefixed alias; tags stay `ngx-decaf-*` | Owner, answer to Q2: "2,4,5 ok" | superseded by AD-015 | 2026-12-28 |
| AD-006 | Themes and tokens are copied from for-angular; no shared package now | Owner, answer to Q3: "3 copia" | active | 2026-12-28 |
| AD-007 | `src/lib` does not use Ionic; native and top-layer elements are used | Owner, answer to Q4: "2,4,5 ok" | superseded by AD-014 | 2026-12-28 |
| AD-008 | for-react adopts Storybook, with one story per component | Owner, answer to Q5: "2,4,5 ok" | active | 2026-12-28 |
| AD-009 | for-react requires React 19 (`react` and `react-dom` peers `>=19`) | Owner, answer to Q6: "6 ok, 19" | active | 2026-12-28 |
| AD-010 | The graph editor (`src/diagrams`) is out of the program and stays as it is | Owner, answer to Q7, whether it enters: "7 nao" | active | 2026-12-28 |
| AD-011 | `src/agent` and its export are deleted; the code stays in git history at `9b91152` | Owner, answer to Q8: "8 ok" | active | 2026-12-28 |
| AD-012 | `DecafAxiosHttpAdapter` is removed; the re-export of `ModelBuilder` and `AttributeBuilder` stays | Owner, answer to Q9: "9 ok" | active | 2026-12-28 |
| AD-013 | for-react gets an `AGENTS.md` and, after the button sets the pattern, a `decaf-react-component` skill | Owner, answer to Q10: "10 ok" | active | 2026-12-28 |
| AD-014 | `src/lib` uses Ionic 9 where for-angular does. `@ionic/react` and `@ionic/react-router` `>=9.1` and React Router `>=7.15 <8` are required peers | Owner, changing Q4: "sim, tem que usar o ionic 9, eh o mesmo que estamos no for angular"; without Ionic there is more code to write and maintain and part of the mobile behaviour is lost, and it stays if it "não for representativo na parte do bundle final". Measured by the coordinator: about 110 KB gzip of JS and 2.5 KB of core CSS (POLICY.md, Ionic) | active | 2026-12-28 |
| AD-015 | Names use the `Decaf` prefix (`DecafButton`, `IDecafNode`, `useDecafBase`), with no `*Component` or unprefixed alias; tags stay `ngx-decaf-*`. The `Rgx` symbols R01 built are renamed at the start of R02; other `Rgx` names leave when their row rewrites them | Owner: "so, muda a convenção ai, vamos reescrever todos mesmo" | active | 2026-12-28 |
