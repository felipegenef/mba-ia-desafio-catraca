## F6 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: F2 (lotação → A), F3 (vendas → B), F4 (entrada → C), F5 (cancelamento → D). Mapeamento por sufixo de F6: A → R04, R05, R12 · B → R03, R12 · C → R10, R12 · D → R11, R12.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/panel.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

Pré-requisitos: [ambiente do README](../../README.md#como-rodar), proprietário, participante, chave de demonstração e dois eventos publicados. Compare GET /gestao/:id com os valores abaixo. O teste isolado cria seus próprios dados em SQLite.

Ordem dos indicadores: Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (R$), Estornados. Em A, esperar (0,0,0,2,0,0) inicialmente. Em B, (2,1,0,0,200,0) e (3,0,0,0,350,0). Em C, (3,0,1,0,350,0). Em D, (0,0,0,0,0,1).

- F6.A: evento vazio com duas vagas; depois da expansão para três e três compras, zero vagas.
- F6.B: dois canais, duas compras de 100 e uma de 150. Antes da última confirmação, dois confirmados, um pendente, R$ 200,00; depois R$ 350,00.
- F6.C: duas leituras do mesmo ingresso deixam um check-in e R$ 350,00.
- F6.D: cancelar outro evento com um confirmado utilizado e um pendente; um estornado, demais indicadores zero e entrada bloqueada.
