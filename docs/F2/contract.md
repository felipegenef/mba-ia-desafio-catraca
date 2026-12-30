F2.A: POST /gestao cria e redireciona para /gestao/:id; POST nessa URL edita (name,location,startsAt,capacity,price em reais), inválido → 422. POST /gestao/:id/publicar → 303. GET / e GET /api/partner/events com X-Api-Key mostram publicados.
F2.B: /gestao exige organizador, recurso alheio → 404, inclusive POST /check-in e /cancelar sob a URL do evento.
