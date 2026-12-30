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

Parceiro: `X-Api-Key: catraca-demo-local`. Dados definidos em [seed.js](seed.js); integração com o banco pendente.

## Como acompanhar

O [PRD](docs/PRD.md) organiza as entregas por dependência. Cada funcionalidade deve ter especificação, plano, contrato verificável e avaliação por outro agente. A última verificação é o fluxo completo em um clone limpo.

**Estado:** planejamento local, sem publicação. Os comandos e as evidências serão registrados após validação.

---

# Catraca — From brief to product in agent mode (Portuguese version above)

## Description

A Full Cycle MBA in Software Engineering with AI challenge for the Agent Mode Development module. Catraca is a ticketing MVP for small events, with a storefront and a partner API.

The exercise is about making features work together. Only one buyer can get the last seat. A late payment cannot reactivate a ticket after cancellation. The dashboard must follow the same rules.

## Local demo credentials

See the [demo accounts](#credenciais-de-demonstração-local) above for both organizers and the participant. Partner header: `X-Api-Key: catraca-demo-local`. Fixtures are defined in [seed.js](seed.js); database integration is pending.

## Following the work

The [PRD](docs/PRD.md) groups features by dependency. Each feature needs a specification, plan, testable contract and independent agent review. The final check runs the full flow from a clean clone.

**Status:** local planning, unpublished. Commands and evidence will be added after validation.
