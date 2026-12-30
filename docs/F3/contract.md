## F3 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: F1 (titular → A), F2 (evento e preço → B, C, D). Mapeamento por sufixo de F3: A → R09 · B → R03, R05, R06, R07, R08 · C → R07 · D → R06, R08.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/core.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

Pré-requisitos: [ambiente do README](../../README.md#como-rodar), Node LTS para a rajada, dois participantes, organizador, chave de demonstração e eventos publicados. Usar o gateway padrão.

F3.A: a compra da vitrine aparece só para o titular. Uma compra da API com o mesmo e-mail não aparece no histórico dele. Os códigos são distintos.

F3.B: em ambos os canais, conferir que a resposta precede a liquidação, a reserva pendente reduz as vagas e a confirmação mantém a ocupação. Recusa libera a vaga. Alterar o preço entre compras e verificar os valores originais no painel conforme F6.B.

F3.C: criar dois eventos novos com cinco vagas cada. Rodar `node rajada.js ID1 ID2` substituindo os IDs. Em cada rodada de 30 compras simultâneas, exigir cinco respostas 202, 25 respostas 409 e zero vagas.

F3.D: nas três rotas testar chave ausente e inválida. Na compra, exigir prioridade 401 → 422 → 404 → 409. Cartão inválido ou e-mail malformado não altera as vagas.

F3.A: POST /comprar/:id (cardNumber) → 303 /ingressos; GET /ingressos lista evento, código e situação do participante.
F3.B: edição abaixo da ocupação → 409. Final 0001 confirma em 3 s; 0003 confirma em 35 s; 0004 recusa em 35 s; qualquer outro final, inclusive 0002, recusa em 3 s.
F3.C: esgotado → 409 sold_out e “Ingressos esgotados”.
F3.D: X-Api-Key obrigatório (401 unauthorized). Sob /api/partner, GET /events retorna array {id,name,startsAt,priceCents,availableSeats}; POST /events/:id/purchases (JSON buyerEmail,cardNumber string de 16 dígitos) → 422 invalid_request, 404 event_not_available, 409 sold_out ou 202 {ticketId,code,status:pending}. GET /tickets/:id → {ticketId,code,eventId,status,checkedIn} ou 404 ticket_not_found. Erros JSON {error}.

F3.D: listagem e consulta bem-sucedidas retornam 200 JSON. IDs e códigos são strings, startsAt é ISO 8601, preço e vagas são inteiros. Consultar também ingresso web pelo ID obtido no banco de teste. checkedIn é booleano e passa a true após entrada sem mudar confirmed. Testar campo ausente, evento inexistente, rascunho e cancelado.

F3.B: medir com relógio real. Aceitar respostas do gateway em 2–5 s ou 30–40 s conforme o final. Testar também 9999 e cartão curto na vitrine (422, sem ingresso).
