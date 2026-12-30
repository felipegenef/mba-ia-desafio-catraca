## F5 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: F2 (publicação → A), F3 (estados → B). Mapeamento por sufixo de F5: A → R02, R11 · B → R11.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/cancel.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

# `cancel(db,eventId)` síncrono

Pré-requisitos: [ambiente do README](../../README.md#como-rodar), sessão do proprietário, um rascunho e dois eventos publicados. Use os finais 0001 e 0002 para obter confirmado e recusado antes de comprar com 0003 e 0004. Cancele antes de 30 s das compras lentas. Para testar rollback, execute `docker compose run --rm --no-deps app node --test tests/cancel.test.js` após a subida.

**F5.A** — Como proprietário, enviar `POST /gestao/:id/cancelar` para publicado. Verificar `cancelled`, zero vagas, ausência em `/` e `GET /api/partner/events`. Tentar comprar pelos dois canais, editar e republicar: nenhuma operação deve alterar o evento ou criar ingresso. Repetição e tentativa em rascunho não têm efeito.

**F5.B** — Preparar confirmado, recusado e pendentes com aprovação e recusa tardias. Ao retornar (limite de 10 s), esperar `confirmed → refunded`, `pending → cancelled`, `declined` intacto. Consultar novamente após 45 s: mesmos estados. Outro evento e `checked_in` permanecem intactos. Falha na atualização dos ingressos deve desfazer também o cancelamento do evento.
