`POST /gestao/:id/check-in`, campo `code`, disponível ao proprietário em evento publicado ou cancelado. `events.js` chama `checkIn(db,eventId,code)` e escapa o texto retornado.

Primeira condição aplicável (R10):
1. F4.A: código inexistente ou de outro evento → Ingresso inválido para este evento
2. F4.A: evento cancelado → Evento cancelado
3. F4.B: status diferente de `confirmed` → Ingresso não confirmado
4. F4.B: `checked_in=1` → Ingresso já utilizado
5. F4.B: caso contrário → Entrada liberada

Somente a liberação altera dados: `checked_in` passa de 0 a 1 no ingresso correspondente, independentemente do canal.
