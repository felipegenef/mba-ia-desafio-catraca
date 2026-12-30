## F4 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: F2 (gestão → A), F3 (ingresso → B). Mapeamento por sufixo de F4: A → R04, R10 · B → R10.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/entry.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

Pré-requisitos: [ambiente do README](../../README.md#como-rodar), sessão do proprietário, dois eventos publicados e ingressos dos dois canais. Reservar um evento para testar o cancelamento com o campo de entrada disponível.

`POST /gestao/:id/check-in`, campo `code`, disponível ao proprietário em evento publicado ou cancelado. `events.js` chama `checkIn(db,eventId,code)` e escapa o texto retornado.

Primeira condição aplicável (R10):
1. F4.A: código inexistente ou de outro evento → Ingresso inválido para este evento
2. F4.A: evento cancelado → Evento cancelado
3. F4.B: status diferente de `confirmed` → Ingresso não confirmado
4. F4.B: `checked_in=1` → Ingresso já utilizado
5. F4.B: caso contrário → Entrada liberada

Somente a liberação altera dados: `checked_in` passa de 0 a 1 no ingresso correspondente, independentemente do canal.
