import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { initEvents } from '../events.js'
import { initTickets, reserve, settle } from '../tickets.js'
import { checkIn } from '../entry.js'
import { cancel } from '../cancel.js'
import { panel } from '../panel.js'

test('F6.A–D painel nos dois canais e cancelamento isolado',t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES ('a'),('p')")
  initEvents(db)
  initTickets(db)
  for(const id of ['x','y']) db.prepare(`INSERT INTO events
    (id,owner_id,name,location,starts_at,capacity,price_cents,status)
    VALUES (?,'a','Jazz','Bar','2099-01-01T00:00:00Z',2,10000,'published')`).run(id)
  const stats=id=>Array.from(panel(db,id).matchAll(/<dd>(.*?)<\/dd>/g),m=>m[1]).join('|')
  const buy=(id,user)=>reserve(db,id,'4000000000000001','test@example.com',user)[1].code
  assert.equal(stats('x'),'0|0|0|2|R$ 0,00|0')
  const code=buy('x','p')
  buy('x')
  settle(db,Date.now()+5000)
  db.exec("UPDATE events SET capacity=3,price_cents=15000 WHERE id='x'")
  buy('x')
  assert.equal(stats('x'),'2|1|0|0|R$ 200,00|0')
  const other=buy('y')
  settle(db,Date.now()+5000)
  checkIn(db,'x',code)
  checkIn(db,'x',code)
  assert.equal(stats('x'),'3|0|1|0|R$ 350,00|0')
  checkIn(db,'y',other)
  buy('y','p')
  cancel(db,'y')
  assert.equal(stats('y'),'0|0|0|0|R$ 0,00|1')
  assert.equal(checkIn(db,'y',other),'Evento cancelado')
})
