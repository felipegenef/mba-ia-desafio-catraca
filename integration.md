# Integração Catraca

`node server.js` (Node 24 ESM) escuta em 3000. SQLite `catraca.db` no diretório pessoal do processo, gravável pelo usuário node no container. `await app(new DatabaseSync(':memory:'))` de server.js devolve servidor HTTP não iniciado, com seed e liquidação automática; fechar servidor antes do banco. Processo único, operações SQL síncronas, parâmetros `?`.

## Schema

- users(id TEXT PK, name, email UNIQUE NOCASE, hash BLOB, role organizer|participant); sessions temporária(sid PK,user_id).
- events(id TEXT PK, owner_id FK users, name, location, starts_at ISO UTC, capacity INTEGER, price_cents INTEGER, status draft|published|cancelled). Formulário recebe horário local do servidor e preço em reais.
- tickets(id TEXT PK, code TEXT UNIQUE, event_id FK events, user_id FK users NULL para parceiro, buyer_email, price_cents congelado, status pending|confirmed|declined|cancelled|refunded, checked_in INTEGER 0/1, due_at epoch ms, approved INTEGER 0/1). IDs e códigos UUID. Não armazenar cartões.
- View inventory = events mais available: capacity menos pending e confirmed, zero se cancelled. Índices por proprietário, evento/status, usuário e vencimento pendente.

## Extensões síncronas

`events.js` garante proprietário em GET /gestao/:id e POST nessa URL ou sufixos abaixo. Na criação POST /gestao; publicação POST /gestao/:id/publicar. Após cada operação relê evento e painel.

- `entry.js`: `checkIn(db,eventId,code)` → texto puro escapado pelo chamador. POST /gestao/:id/check-in, campo code, inclusive cancelado. Buscar por código e evento antes de verificar cancelamento. Atualizar somente checked_in.
- `cancel.js`: `cancel(db,eventId)` → mensagem opcional, POST /gestao/:id/cancelar para published. Transação para events.status=cancelled, confirmed→refunded, pending→cancelled. Não alterar declined. `settle(db,now)` de tickets.js processa apenas pending vencido em evento published a cada 200 ms e ao iniciar.
- `panel.js`: `panel(db,eventId)` → fragmento HTML confiável, escapar qualquer texto externo. Somar price_cents dos confirmed, não o preço atual.

`tickets.js`: `reserve(db,eventId,card,email,userId=null)` e `lookup(db,id)` retornam [statusHTTP, objeto]. Contrato parceiro em docs/F3/contract.md. Vitrine GET /, compra POST /comprar/:id, histórico GET /ingressos.
