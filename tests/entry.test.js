import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { initEvents, manage } from '../events.js'
import { initTickets, reserve, settle } from '../tickets.js'
import { checkIn } from '../entry.js'

function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY);
    INSERT INTO users VALUES ('owner'),('buyer')`)
  initEvents(db)
  initTickets(db)
  const insert = db.prepare(`INSERT INTO events(id,owner_id,name,location,starts_at,capacity,price_cents,status)
    VALUES (?,'owner','Show','Praça','2099-01-01T00:00:00Z',10,10000,'published')`)
  insert.run('a')
  insert.run('b')
  function buy(eventId,userId=null) {
    const [status,ticket] = reserve(db,eventId,'0000000000000001','buyer@example.org',userId)
    assert.equal(status,202)
    return ticket.code
  }
  return {db,buy}
}

test('F4.A gestão valida o vínculo antes do cancelamento e da situação financeira',t=>{
  const {db,buy} = setup(t)
  const own = buy('a')
  const other = buy('b')
  db.prepare("UPDATE events SET status='cancelled' WHERE id=?").run('a')
  const rows = db.prepare('SELECT * FROM tickets ORDER BY id')
  const before = rows.all()
  for (const [code,message] of [
    ['desconhecido','Ingresso inválido para este evento'],
    [other,'Ingresso inválido para este evento'],
    [own,'Evento cancelado']
  ]) {
    const page = manage(db,{user:{id:'owner',role:'organizer'},path:'/gestao/a/check-in',
      post:true,form:{code},html:String,esc:String})
    assert.ok(page.includes(`<p role="status">${message}</p>`),page)
    assert.match(page,/name="code"/)
    assert.deepEqual(rows.all(),before)
  }
})

test('F4.B situação não confirmada prevalece sobre uso anterior',t=>{
  const {db,buy} = setup(t)
  const code = buy('a')
  const row = db.prepare('SELECT * FROM tickets WHERE code=?')
  for (const status of ['pending','declined','cancelled','refunded']) {
    db.prepare('UPDATE tickets SET status=?,checked_in=? WHERE code=?')
      .run(status,Number(status==='refunded'),code)
    const before = row.get(code)
    assert.equal(checkIn(db,'a',code),'Ingresso não confirmado')
    assert.deepEqual(row.get(code),before)
  }
})

test('F4.B libera uma vez por ingresso nos dois canais e preserva os demais campos',t=>{
  const {db,buy} = setup(t)
  const codes = [buy('a','buyer'),buy('a')]
  settle(db,Date.now()+4000)
  const row = db.prepare('SELECT * FROM tickets WHERE code=?')
  for (const code of codes) {
    const expected = row.get(code)
    assert.equal(expected.checked_in,0)
    expected.checked_in = 1
    assert.equal(checkIn(db,'a',code),'Entrada liberada')
    assert.deepEqual(row.get(code),expected)
    assert.equal(checkIn(db,'a',code),'Ingresso já utilizado')
    assert.deepEqual(row.get(code),expected)
  }
})
