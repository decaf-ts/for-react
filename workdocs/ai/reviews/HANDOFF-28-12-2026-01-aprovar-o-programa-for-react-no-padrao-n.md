---
author: claude/opus-5.6
session: 7c98e41e-76c8-4bd4-ade7-25a2e767765a
date: 2026-12-28
time: "13:25 (-03:00)"
created_at: "2026-12-28T13:25:27-03:00"
para: dono
goal: "Aprovar o programa for-react no padrao novo"
---

# Revisão pedida: Aprovar o programa for-react no padrao novo

Criado em 28/12/2026 às 13:25 por `claude/opus-5.6`.

## O que revisar

- [roadmap.md](file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/workdocs/ai/specs/features/for-react-new-pattern-program/roadmap.md) — a ordem das 35 linhas e, no fim, as perguntas Q1 a Q10.
- [plan.md da linha R01](file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/workdocs/ai/specs/features/react-engine-core/plan.md) — as cinco portas de mão única em `Landing` e os 33 critérios.
- [inventory.md](file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/workdocs/ai/specs/features/for-react-new-pattern-program/inventory.md) — a seção 3, com o que sai do for-react.
- [POLICY.md](file:///home/demerson/development/pdm/decaf/decaf-ts/for-react/workdocs/ai/specs/features/for-react-new-pattern-program/POLICY.md) — como cada peça do Angular vira React.

## O que eu preciso ver

- As respostas de Q1 (o objeto que os handlers recebem) e Q2 (nomes e tags). Sem elas a linha R01 não começa.
- As respostas de Q3 a Q6 antes da parte visual (R05 e R06). Q9 trava a R04 e a R16. Q7 e Q8 só
  travam as linhas do editor de grafos e da remoção do `agent`. Q10 não trava nada.
- A aprovação do plano da R01, nas suas palavras. Ela vai para a linha `**Approved**` do arquivo.
- As suposições marcadas com `n` no fim do plano. Se discordar de alguma, o plano muda antes da implementação.

## Contexto

Pedido seu de 28/12/2026: spec em formato de roadmap para reescrever os componentes do for-react no padrão atual do
for-angular. Nenhum componente foi implementado. As dependências não foram instaladas, então não se sabe se os testes atuais do
for-react passam: a R01 começa medindo isso.

## Como conferir

Na raiz do for-react, com o for-angular ao lado:

`node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`

Ele falha se algum arquivo do for-angular ficou fora do inventário, ou se algum arquivo dos dois repositórios ficou sem linha
no roadmap.

## Fechamento

Depois da revisão, este arquivo é movido para `workdocs/ai/reviews/.history/` com o `close_artifact.py` da skill `handoff` (`--resolution reviewed`). Movido para o histórico, está fechado.
