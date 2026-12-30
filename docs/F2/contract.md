## F2 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: F1 (sessão e perfil → B). Mapeamento por sufixo de F2: A → R01, R02, R04 · B → R13.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/core.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

Pré-requisitos: [ambiente do README](../../README.md#como-rodar), sessões separadas para os dois organizadores, participante e visitante, e chave de demonstração para a API.

F2.A: antes de publicar, verificar ausência do rascunho nos dois catálogos. Testar criação e edição com nome ou local vazio, início passado, lotação zero ou fracionária e preço zero, um erro por tentativa.

F2.B: o evento de A não aparece na lista de B. Visitante e participante recebem 403 na lista e no detalhe.

F2.A: POST /gestao cria e redireciona para /gestao/:id; POST nessa URL edita (name,location,startsAt,capacity,price em reais), inválido → 422. POST /gestao/:id/publicar → 303. GET / e GET /api/partner/events com X-Api-Key mostram publicados.
F2.B: /gestao exige organizador, recurso alheio → 404, inclusive POST /check-in e /cancelar sob a URL do evento.
