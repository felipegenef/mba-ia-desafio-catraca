# Matriz de conformidade local · 30/12/2026

Clone local limpo de `052d6c127fef9423499346159d1105de88a72769` com `git clone --no-local`, Compose 5.8.1, Node 24.24.0 no container e Node 26.13.0 para o cliente HTTP. Usei formulários via HTTP com cookies e leitura do HTML, sem navegador gráfico. O gateway operou com os tempos padrão. A revisão documental inclui os relatórios e o estado registrados depois desse teste. Esta matriz registra a situação anterior à publicação.

Ordem do painel nas evidências numéricas — confirmados, pendentes, check-ins, vagas disponíveis, receita em reais e estornados.

| Passo e requisito | Resultado | Evidência | Arquivo ou comando | Pendência |
|---|---|---|---|---|
| 1 Ambiente | Aprovado | Container healthy e login das três contas no clone | `docker compose up --build --wait` e `node fluxo.js` | — |
| 2 R02, R04 | Aprovado | E1 com URL própria, ausente da vitrine e da API. Prova extra em rascunho retornou 404 nos dois canais de compra | [fluxo](../fluxo.js), [F3.D](F3/reports/02.md) | — |
| 3 R01 | Aprovado | Ontem retornou 422. Doze tentativas inválidas de criação e edição também retornaram 422 | [F2.A](F2/reports/02.md) | — |
| 4 R02 | Aprovado | E1 publicado nos dois canais, 2 vagas, 10000 centavos | `node fluxo.js` | — |
| 5 R06, R08, R09 | Aprovado | Novo participante viu evento, código e pendente. Confirmação observada em 4515 ms. Histórico isolado | [F3.A](F3/reports/02.md), `node fluxo.js` | — |
| 6–7 R05, R06, R07 | Aprovado | 0004 retornou 202 pending. Zero vagas, 409 sold_out e “Ingressos esgotados” em 7 ms desde a compra | `node fluxo.js` | — |
| 8 R05, R08 | Aprovado | T2 declined e uma vaga após 45 s. T3 confirmado na leitura de 4508 ms | `node fluxo.js` | — |
| 9 R03, R12 | Aprovado | Redução para 1 retornou 409. Aumento para 3 e preço 150 retornou 303. Painel (3,0,0,0,350,0) | [F6.B](F6/reports/02.md), `node fluxo.js` | — |
| 10 R10, R12 | Aprovado | C1 liberado e depois já utilizado, C2 não confirmado, ZZZZZZZZ inválido. Mensagens exatas no HTML. Painel (3,0,1,0,350,0) | [F4.B](F4/reports/02.md), `node fluxo.js` | — |
| 11 R10, R13 | Aprovado | B sem E1 na lista, detalhe 404. Participante e visitante 403. Código de E2 inválido em E1. Ações externas bloqueadas | [F1](F1/reports/02.md), [F2.B](F2/reports/02.md), `node fluxo.js` | — |
| 12–13 R11 | Aprovado | E3 cancelado em 4571 ms desde T5. Ausente nos catálogos, compra 404 event_not_available, edição 409. T5 cancelled e T6 refunded observados em 69 ms após iniciar cancelamento. Republicação bloqueada | [F5](F5/reports/02.md), `node fluxo.js` | — |
| 14 R10, R11, R12 | Aprovado | Mesmos dois estados mais de 45 s após cancelamento. C6 retornou “Evento cancelado”. Painel (0,0,0,0,0,1) | [F4.A](F4/reports/02.md), `node fluxo.js` | — |
| 15 R07, R12 | Aprovado | E4 975c161e e E5 89f0c642 (prefixos). Cada rajada de 30 teve 5 × 202 e 25 × 409 sold_out. Painéis (5,0,0,0,50,0) em 5136 e 5230 ms | [rajada](../rajada.js) via `node fluxo.js`, Promise.all | — |
| 16 API | Aprovado | Seis respostas 401 unauthorized, cartão curto 422 invalid_request, ticket ausente 404 ticket_not_found. Campos e tipos, precedência de erros, ambos os canais e checkedIn conferidos | [F3.D](F3/reports/02.md), [testes](../tests/core.test.js) | — |
| Gateway R08 | Aprovado | Prova HTTP adicional no clone com 0001, 0002, 0003, 0004 e 9999. Todos pendentes em 1704 ms. Em 4205 e 29505 ms, confirmado, recusado, pendente, pendente, recusado. Em 37008 ms, 0003 confirmado e 0004 recusado | [Medições independentes F3.B](F3/reports/02.md), [liquidação](../tickets.js) | — |
| 17 Gates | Aprovado | 14 testes, 14 aprovados, zero falhas ou ignorados | `docker compose run --build --rm --no-deps app npm test` | — |
| 17 Encerramento | Aprovado | Nenhum container do projeto descartável, curl retornou erro 7 na porta 18347 | `docker compose down`, `docker ps`, `curl http://127.0.0.1:18347` | — |
| 17 Nova subida e seed | Aprovado | Healthy, 2 organizadores e 1 participante. Três logins 303. Reinício no mesmo banco manteve IDs, perfis e logins. Ambiente anterior restaurado ao final | `docker compose up --build --wait`, `docker compose restart app`, consulta de users | — |
| 18 Especificação e harness | Aprovado | 6 features, 5 waves, 11 dependências. Critérios F2.B, F3.A–B, F4.A–B, F5.A–B e F6.A–D cobrem as arestas. R01–R13, escopo, specs, planos, contratos e comandos | [PRD](PRD.md), [mapa](../README.md#como-acompanhar), [AGENTS](../AGENTS.md) | — |
| 18 Avaliação e estado | Aprovado | Seis agentes com contexto novo aprovaram 15 critérios em Node local. F1, F3 e F5 avaliaram 0f9a0fb. F2, F4 e F6 avaliaram 052d6c1. Só os scripts HTTP mudaram entre os hashes. Gates em Docker verificados separadamente | [Estado](../state.json), `git log --format="%h %ad" --date=iso -- caminho/do/relatorio.md` | — |
| 18 Wave local | Aprovado | Em 30/12/2026, UTC−03, ambas começaram às 16h32min33s. F4 terminou às 16h33min04s e F5 às 16h33min06s. Dois commits em cada comparação com base-wave-4. Merges locais 36ddd0b e c4c3a70 | `git log --all --graph --format="%h %p %aI %cI"` | — |
| 18 PRs integrados e links bilíngues | Reprovado | Remoto público sem referências na consulta inicial | `git ls-remote origin`, `gh repo view` | Publicar após aprovação e conferir os dois PRs |
| Reexecução na main pública | Não verificado | Apenas clone local disponível nesta rodada | [Comandos](../README.md#como-rodar) | Repetir após integração |
