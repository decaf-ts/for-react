# Dependency audit - R17 agent-removal

Measured 2026-12-30 at base `d42839210fd30e6b0f590e90489b445699e421cd` on the shared working tree.

## Current uses outside node_modules/lib/dist/dist-demo

Command:

```bash
grep -rn --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist \
  --exclude-dir=dist-demo --exclude-dir=lib \
  -E "from ['\"](ai|@ai-sdk/react|zustand|zod)(/|['\"])" src demo tests scripts .storybook
```

Result (all hits are in files R17 deletes):

- `ai` (8 files): `src/agent/services/{AgentChatLegacyChatTransportAdapter,agentEnvelopeChunks,GraphRunAgentChatTransport}.ts`,
  `src/agent/types.ts`, `tests/integration/agent/{chat-approval.spec.tsx,pure-envelope-chunks.spec.ts,pure-graph-transport.spec.ts,pure-legacy-adapter.spec.ts}`.
- `@ai-sdk/react` (1 file): `src/agent/react/useAgentChat.ts:13`.
- `zustand` (2 files): `src/agent/react/AgentChatProvider.tsx:19`, `src/agent/react/agentChatStore.ts:12`.
- `zod` (0 files): no direct import or require in `src`, `demo`, `.storybook`, `tests` or `scripts`.

Targeted fallback grep for `zod` across `src demo tests scripts .storybook package.json workdocs/ai/skills AGENTS.md`
(excluding generated assets/dist) found only `package.json:303` (peerDependencies `^3.25.76 || ^4.1.8`) and
`package.json:367` (devDependencies `^4.6.7`). `src/diagrams/catalog/GraphNodeManifestSnapshot.ts:29` contains
the string `"ai"` in a catalog value, not an import; `tests/unit/components/folder-paths.spec.ts` has `"ai"` as
folder label data.

## Manifest sections at base

| Dependency | Section | Range | Added with |
| --- | --- | --- | --- |
| `@ai-sdk/react` | `dependencies` | `^4.0.181` | agent export commit `cb499ace` ("DECAF-895: add agent subpath export") |
| `ai` | `dependencies` | `^7.0.177` | same commit |
| `zustand` | `dependencies` | `^5.1.0` | same commit |
| `zod` | `peerDependencies` | `^3.25.76 || ^4.1.8` | same commit (matches `ai`'s peer range) |
| `zod` | `devDependencies` | `^4.6.7` | same commit |

`package-lock.json` lockfileVersion 3 root package entries: lines 12 (`@ai-sdk/react`), 27 (`ai`), 30 (`zustand`),
92 (`zod` dev), 122 (`zod` peer); `node_modules/ai`, `node_modules/@ai-sdk/react`, `node_modules/zustand` and
`node_modules/zod` exist as packages.

## Transitive handling after removal

`@decaf-ts/as-graph` (the `./diagrams` optional peer, also a devDependency) depends on `@decaf-ts/as-zod`, which
depends on `zod` `^4.6.7` as a regular dependency (`package-lock.json` `node_modules/@decaf-ts/as-zod`). Therefore
the offline lock refresh will normally keep `node_modules/zod` and the transitive entries while dropping the root
package's direct declarations; the requirement is only that the root package entry has no direct `ai`,
`@ai-sdk/react`, `zustand` or `zod` declaration.

## Planned procedure (re-check each before removal)

1. After deleting `src/agent`, `tests/integration/agent` and the edited callers, run the grep above for each of
   `ai`, `@ai-sdk/react`, `zustand`, `zod` and save the commands and outputs in `evidence/after-agent-removal.md`.
2. Remove a dependency only when its grep result is empty; if any use remains, keep that dependency and record a
   `DECISION FLAGGED FOR REVIEW` with the file and line in `REPORT.md`.
3. Edit only `package.json` (remove the five declarations listed above); refresh `package-lock.json` only with
   `npm install --package-lock-only --offline --ignore-scripts` (no network, no `node_modules` change, no hand
   edit); if the offline refresh fails, stop and flag it instead of editing the lock by hand.
