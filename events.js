import { randomUUID } from 'node:crypto'
import { checkIn } from './entry.js'
import { cancel } from './cancel.js'
import { panel } from './panel.js'

export function initEvents(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS events(
    id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id),name TEXT NOT NULL,
    location TEXT NOT NULL,starts_at TEXT NOT NULL,capacity INTEGER NOT NULL CHECK(capacity>0),
    price_cents INTEGER NOT NULL CHECK(price_cents>0),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','cancelled'))) STRICT;
    CREATE INDEX IF NOT EXISTS owner_events ON events(owner_id);
    CREATE VIEW IF NOT EXISTS inventory AS SELECT *,capacity AS available FROM events;`)
}

export function catalog(db) {
  return db.prepare(`SELECT id,name,location,starts_at AS startsAt,price_cents AS priceCents,
    available AS availableSeats FROM inventory WHERE status='published' ORDER BY starts_at`).all()
}

function values(form) {
  const {name,location,startsAt,capacity,price} = form
  const cents = Math.round(Number(price?.replace(',','.'))*100)
  if (!name?.trim() || !location?.trim() || !(Date.parse(startsAt)>Date.now()) ||
      !/^\d+$/.test(capacity) || !Number.isSafeInteger(+capacity) || +capacity<1 ||
      !/^\d+([.,]\d{1,2})?$/.test(price) || !Number.isSafeInteger(cents) || cents<1) return
  return [name.trim(),location.trim(),new Date(startsAt).toISOString(),+capacity,cents]
}

function editor(esc,event) {
  const date = event && new Date(event.starts_at)
  const local = date ? new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16) : ''
  return `<form method="post">
    <label>Nome<input name="name" required value="${esc(event?.name??'')}"></label>
    <label>Local<input name="location" required value="${esc(event?.location??'')}"></label>
    <label>Início<input type="datetime-local" name="startsAt" required value="${local}"></label>
    <label>Lotação<input type="number" min="1" name="capacity" required value="${event?.capacity??''}"></label>
    <label>Preço (R$)<input name="price" inputmode="decimal" required value="${event?event.price_cents/100:''}"></label>
    <button>${event?'Salvar alterações':'Criar evento'}</button></form>`
}

const labels = {draft:'Rascunho',published:'Publicado',cancelled:'Cancelado'}
export function manage(db,{user,path,post,form,html,redirect,esc}) {
  if (user?.role!=='organizer') return html('Acesso negado',403)
  const missing = ()=>html('Evento não encontrado',404)
  const invalid = ()=>html('Informe nome, local, início futuro, lotação inteira positiva e preço positivo.',422)
  if (path==='/gestao') {
    if (post) {
      const fields = values(form)
      if (!fields) return invalid()
      const id = randomUUID()
      db.prepare(`INSERT INTO events(id,owner_id,name,location,starts_at,capacity,price_cents)
        VALUES(?,?,?,?,?,?,?)`).run(id,user.id,...fields)
      return redirect(`/gestao/${id}`)
    }
    const rows = db.prepare('SELECT id,name,status FROM events WHERE owner_id=? ORDER BY starts_at').all(user.id)
    return html(`<h1>Meus eventos</h1>${rows.map(e=>`<p><a href="/gestao/${e.id}">${esc(e.name)}</a>
      · ${labels[e.status]}</p>`).join('')}<h2>Novo evento</h2>${editor(esc)}`)
  }
  const match = /^\/gestao\/([^/]+)(?:\/(publicar|cancelar|check-in))?$/.exec(path)
  if (!match || (!post && match[2])) return missing()
  const [,id,action] = match
  const url = `/gestao/${id}`
  const own = db.prepare('SELECT * FROM inventory WHERE id=? AND owner_id=?')
  let event = own.get(id,user.id)
  if (!event) return missing()
  let message = ''
  if (post) {
    if (action==='check-in' && event.status!=='draft') {
      message = checkIn(db,id,form.code?.trim()??'')
    } else if (action==='cancelar' && event.status==='published') {
      message = cancel(db,id) ?? 'Evento cancelado'
    } else if (action==='publicar' && event.status==='draft' && Date.parse(event.starts_at)>Date.now()) {
      db.prepare("UPDATE events SET status='published' WHERE id=?").run(id)
      return redirect(url)
    } else if (!action && event.status!=='cancelled') {
      const fields = values(form)
      if (!fields) return invalid()
      if (fields[3]<event.capacity-event.available) return html('Lotação inferior às vagas ocupadas',409)
      db.prepare(`UPDATE events SET name=?,location=?,starts_at=?,capacity=?,price_cents=? WHERE id=?`).run(...fields,id)
      return redirect(url)
    } else return html('Operação indisponível',409)
    event = own.get(id,user.id)
  }
  const button = (suffix,label)=>`<form method="post" action="${url}/${suffix}"><button>${label}</button></form>`
  return html(`<h1>${esc(event.name)}</h1><p>${labels[event.status]}</p><p role="status">${esc(message)}</p>
    ${panel(db,id)}${event.status==='cancelled'?'':`<section>${editor(esc,event)
      .replace('<form ',`<form action="${url}" `)}</section>`}
    ${event.status==='draft'?button('publicar','Publicar'):`<form method="post" action="${url}/check-in">
      <label>Código do ingresso<input name="code" required></label><button>Check-in</button></form>`}
    ${event.status==='published'?button('cancelar','Cancelar evento'):''}`)
}
