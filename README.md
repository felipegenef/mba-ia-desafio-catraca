# Catraca — Do brief ao produto em modo agente (English version below)

## Descrição

Desafio do MBA em Engenharia de Software com IA da Full Cycle, módulo Desenvolvimento em modo agente. A Catraca é um MVP para vender ingressos de pequenos eventos pela vitrine e por uma API de parceiros.

O exercício é fazer as partes funcionarem juntas. Se duas pessoas disputam a última vaga, só uma pode comprar. Se o evento é cancelado, um pagamento atrasado não pode reativar o ingresso. O painel precisa refletir essas mesmas regras.

## Credenciais de demonstração local

| Perfil | E-mail | Senha fictícia |
|---|---|---|
| Organizador A | a@example.com | `Demo-A-2026!` |
| Organizador B | b@example.com | `Demo-B-2026!` |
| Participante | p@example.com | `Demo-P-2026!` |

Parceiro: `X-Api-Key: catraca-demo-local`. A [seed](seed.js) roda na inicialização e preserva contas existentes.

## Como rodar

Linux ou macOS, Git e Docker com Compose v2 ou superior. Porta 18347 livre. Node.js 24 LTS local apenas para os scripts HTTP opcionais. Na raiz do clone:

```sh
docker compose up --build --wait
```

**Endereços:** `$WEB` e `$API` = `http://127.0.0.1:18347`. [Vitrine](http://127.0.0.1:18347/) · [Gestão](http://127.0.0.1:18347/gestao) · [Meus ingressos](http://127.0.0.1:18347/ingressos).

Entre como A, crie um evento futuro e publique. Em outra janela privada, entre como participante e compre com `4000000000000001`. Recarregue após quatro segundos e use o código na gestão. Não use cartão real.

```sh
# Gates em banco isolado
docker compose run --build --rm --no-deps app npm test
# Opcional: fluxo HTTP de cerca de dois minutos; cria eventos e compras no ambiente ativo
node fluxo.js
# Derrubar e descartar os dados locais do container
docker compose down
```

## Como acompanhar

O [PRD](docs/PRD.md) organiza as entregas por dependência. Cada funcionalidade deve ter especificação, plano, contrato verificável e avaliação por outro agente. A última verificação é o fluxo completo em um clone limpo.

**Mapa:** [F1 Identidade](docs/F1/) · [F2 Eventos](docs/F2/) · [F3 Bilheteria](docs/F3/) · [F4 Entrada](docs/F4/) · [F5 Cancelamento](docs/F5/) · [F6 Painel](docs/F6/). Em cada pasta: `spec.md`, `plan.md`, `contract.md` e `reports/`. Consulte [estado](state.json), [instruções aos agentes](AGENTS.md) e [integração](integration.md).

[Auditoria local anterior à publicação](docs/auditoria.md) · [Contrato da API](docs/F3/contract.md)

**Wave 4** · [PR #1 — Entrada (F4)](https://github.com/felipegenef/mba-ia-desafio-catraca/pull/1) e [PR #2 — Cancelamento (F5)](https://github.com/felipegenef/mba-ia-desafio-catraca/pull/2) foram integrados à `main` por merge commits. Os intervalos de commits de `feature/entrada` (`1bbdd57` → `b3f9d97`) e `feature/cancelamento` (`50e502d` → `a989ab4`) se sobrepõem. Os PRs foram abertos após a integração local, a partir de `base-wave-4`.

## Decisões

- Node 24, HTML no servidor e SQLite em um único processo reduzem a infraestrutura para um container. O banco é descartável, adequado à avaliação local.
- **R07:** vitrine e API executam o mesmo `INSERT … SELECT` condicionado à disponibilidade. O SQLite serializa escritas e a reserva pendente já ocupa vaga. Não há intervalo entre conferir e reservar. `node rajada.js ID1 ID2` dispara 30 compras em cada evento novo de cinco vagas e exige cinco aceitações e 25 conflitos.
- **Gateway:** o ingresso guarda resultado simulado e vencimento, não o cartão. Um ciclo de 200 ms liquida somente pendentes de eventos publicados. Finais 0001 e 0003 aprovam; os demais recusam. 0003 e 0004 levam 35 segundos, os outros três segundos. Cancelamento reverte os ingressos em uma transação.
- **Avaliação:** agentes com contexto novo executam os contratos e registram data, commit, ferramenta, modelo e evidência por critério. A segunda rodada usa um subagente novo por feature, sem histórico da implementação. Cada relatório aponta para a revisão testada.

---

# Catraca — From brief to product in agent mode (Portuguese version above)

## Description

A Full Cycle MBA in Software Engineering with AI challenge for the Agent Mode Development module. Catraca is a ticketing MVP for small events, with a storefront and a partner API.

The exercise is about making features work together. Only one buyer can get the last seat. A late payment cannot reactivate a ticket after cancellation. The dashboard must follow the same rules.

## Local demo credentials

See the [demo accounts](#credenciais-de-demonstração-local) above for both organizers and the participant. Partner header: `X-Api-Key: catraca-demo-local`. Startup runs the idempotent [seed](seed.js).

## Following the work

The [PRD](docs/PRD.md) groups features by dependency. Each feature needs a specification, plan, testable contract and independent agent review. The final check runs the full flow from a clean clone.

## Running locally

Use Linux or macOS, Git and Docker Compose v2 or newer. Keep port 18347 free. Run `docker compose up --build --wait` from the repository root. Both the storefront (`$WEB`) and partner API (`$API`) use `http://127.0.0.1:18347`. Run `docker compose run --build --rm --no-deps app npm test` for isolated tests. Optionally run `node fluxo.js` with Node 24 LTS to exercise the live demo for about two minutes. `docker compose down` stops the app and discards local data.

## Decisions and artifacts

Node 24 serves HTML and uses SQLite in a single container to keep setup small and serialize writes. Both channels reserve seats with one conditional insert, counting pending tickets immediately. The simulated gateway settles only pending tickets for published events after 3 or 35 seconds. Cancellation updates all affected tickets atomically.

See the [pre-publication audit](docs/auditoria.md), [API contract](docs/F3/contract.md), [feature map](#como-acompanhar), [project state](state.json) and [agent instructions](AGENTS.md). One fresh evaluator per feature starts without the implementation conversation. Evaluators record date, commit, tool, model and evidence against each feature contract. [PR #1 — Check-in (F4)](https://github.com/felipegenef/mba-ia-desafio-catraca/pull/1) and [PR #2 — Cancellation (F5)](https://github.com/felipegenef/mba-ia-desafio-catraca/pull/2) were merged into `main` with merge commits. Their original commit intervals overlap. Both PRs were opened after local integration using `base-wave-4` as the initial public base.
