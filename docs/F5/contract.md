# `cancel(db,eventId)` síncrono

**F5.A** — Como proprietário, enviar `POST /gestao/:id/cancelar` para publicado. Verificar `cancelled`, zero vagas, ausência em `/` e `GET /api/partner/events`. Tentar comprar pelos dois canais, editar e republicar: nenhuma operação deve alterar o evento ou criar ingresso. Repetição e tentativa em rascunho não têm efeito.

**F5.B** — Preparar confirmado, recusado e pendentes com aprovação e recusa tardias. Ao retornar (limite de 10 s), esperar `confirmed → refunded`, `pending → cancelled`, `declined` intacto. Consultar novamente após 45 s: mesmos estados. Outro evento e `checked_in` permanecem intactos. Falha na atualização dos ingressos deve desfazer também o cancelamento do evento.
