import { randomUUID } from 'node:crypto'

export function validEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return false
  const [local,domain,...extra] = value.split('@')
  if (extra.length || !domain?.includes('.') || local.length > 64) return false
  return local.split('.').every(part=>/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/i.test(part)) &&
    domain.split('.').every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
}

export function initTickets(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS tickets(
    id TEXT PRIMARY KEY,code TEXT UNIQUE NOT NULL,event_id TEXT NOT NULL REFERENCES events(id),
    user_id TEXT REFERENCES users(id),buyer_email TEXT NOT NULL,price_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','declined','cancelled','refunded')),
    checked_in INTEGER NOT NULL DEFAULT 0 CHECK(checked_in IN (0,1)),
    due_at INTEGER NOT NULL,approved INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS occupancy ON tickets(event_id,status);
    CREATE INDEX IF NOT EXISTS history ON tickets(user_id);
    CREATE INDEX IF NOT EXISTS settlements ON tickets(due_at) WHERE status='pending';
    DROP VIEW IF EXISTS inventory;
    CREATE VIEW inventory AS SELECT e.*,CASE WHEN e.status='cancelled' THEN 0 ELSE
      e.capacity-(SELECT count(*) FROM tickets t WHERE t.event_id=e.id
        AND t.status IN ('pending','confirmed')) END AS available FROM events e;`)
}

export function settle(db,now=Date.now()) {
  db.prepare(`UPDATE tickets SET status=CASE approved WHEN 1 THEN 'confirmed' ELSE 'declined' END
    WHERE status='pending' AND due_at<=? AND EXISTS(
      SELECT 1 FROM events WHERE id=tickets.event_id AND status='published')`).run(now)
}

export function reserve(db,eventId,card,email,userId=null) {
  if (!validEmail(email) ||
      typeof card!=='string' || !/^\d{16}$/.test(card)) return [422,{error:'invalid_request'}]
  const suffix = card.slice(-4)
  const due = Date.now()+(['0003','0004'].includes(suffix)?35000:3000)
  const approved = Number(['0001','0003'].includes(suffix))
  const ticketId = randomUUID()
  const code = randomUUID()
  // Uma única instrução verifica a vaga e congela o preço na gravação.
  const {changes} = db.prepare(`INSERT INTO tickets(id,code,event_id,user_id,buyer_email,price_cents,due_at,approved)
    SELECT ?,?,id,?,?,price_cents,?,? FROM inventory
    WHERE id=? AND status='published' AND available>0`).run(ticketId,code,userId,email,due,approved,eventId)
  if (changes) return [202,{ticketId,code,status:'pending'}]
  return db.prepare("SELECT 1 FROM events WHERE id=? AND status='published'").get(eventId)
    ? [409,{error:'sold_out'}] : [404,{error:'event_not_available'}]
}

export function lookup(db,id) {
  const row = db.prepare(`SELECT id AS ticketId,code,event_id AS eventId,status,checked_in AS checkedIn
    FROM tickets WHERE id=?`).get(id)
  return row ? [200,{...row,checkedIn:Boolean(row.checkedIn)}] : [404,{error:'ticket_not_found'}]
}

const labels = {pending:'pendente',confirmed:'confirmado',declined:'recusado',cancelled:'cancelado',refunded:'estornado'}
export function history(db,userId,esc) {
  const rows = db.prepare(`SELECT e.name,t.code,t.status,t.price_cents FROM tickets t
    JOIN events e ON e.id=t.event_id WHERE t.user_id=? ORDER BY t.rowid DESC`).all(userId)
  return '<h1>Meus ingressos</h1>'+rows.map(row=>`<article><h2>${esc(row.name)}</h2>
    Código: <code>${row.code}</code> · Status: ${labels[row.status]} · R$ ${(row.price_cents/100).toFixed(2).replace('.',',')}
    </article>`).join('')
}
