# Cancelamento

1. Usar a autorização de `events.js` e atualizar somente o evento publicado em transação SQLite.
2. Se houve transição, atualizar os ingressos por evento e situação. Confirmar tudo junto ou desfazer em caso de erro.
3. Executar `node --test tests/cancel.test.js` com SQLite em memória, falha induzida e relógio avançado em `settle`.
