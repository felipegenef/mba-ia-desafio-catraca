import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { cancel } from '../cancel.js'
import { initEvents, catalog, manage } from '../events.js'
import { initTickets, reserve, settle, lookup } from '../tickets.js'

function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY);
    INSERT INTO users VALUES ('owner'),('buyer')`)
  initEvents(db)
  initTickets(db)
  const insert = db.prepare(`INSERT INTO events VALUES
    (?,'owner','Show','Praça','2099-01-01T12:00:00Z',10,10000,?)`)
  insert.run('a','published')
  insert.run('b','published')
  insert.run('c','draft')
  return db
}

const buy = (db,eventId,suffix,user=null) =>
  reserve(db,eventId,suffix.padStart(16,'0'),'buyer@example.org',user)

test('F5.A cancelamento definitivo na gestão e nos canais de venda',t=>{
  const db = setup(t)
  const post = suffix=>manage(db,{
    user:{id:'owner',role:'organizer'},path:'/gestao/a'+suffix,post:true,
    form:{},esc:String,html:(_,status=200)=>status
  })
  cancel(db,'c')
  assert.equal(db.prepare("SELECT status FROM events WHERE id='c'").get().status,'draft')
  assert.equal(post('/cancelar'),200)
  for (const suffix of ['/cancelar','/publicar','']) assert.equal(post(suffix),409)
  assert.deepEqual(catalog(db).map(event=>event.id),['b'])
  assert.equal(db.prepare("SELECT available FROM inventory WHERE id='a'").get().available,0)
  for (const user of [null,'buyer']) assert.equal(buy(db,'a','0001',user)[0],404)
})

test('F5.B estorno imediato e cancelamento resistem a respostas tardias',t=>{
  const db = setup(t)
  const ids = ['0001','0002','0003','0004'].map((suffix,i)=>
    buy(db,'a',suffix,i%2 ? null : 'buyer')[1].ticketId)
  const other = buy(db,'b','0003')[1].ticketId
  const states = ()=>ids.map(id=>lookup(db,id)[1].status)
  settle(db,Date.now()+5000)
  assert.deepEqual(states(),['confirmed','declined','pending','pending'])
  db.prepare('UPDATE tickets SET checked_in=1 WHERE id=?').run(ids[0])
  cancel(db,'a')
  const expected = ['refunded','declined','cancelled','cancelled']
  assert.deepEqual(states(),expected)
  assert.equal(lookup(db,ids[0])[1].checkedIn,true)
  settle(db,Date.now()+45000)
  assert.deepEqual(states(),expected)
  assert.equal(lookup(db,other)[1].status,'confirmed')
})

test('falha nos ingressos desfaz a transação inteira',t=>{
  const db = setup(t)
  const {ticketId} = buy(db,'a','0001')[1]
  db.exec(`CREATE TRIGGER falha AFTER UPDATE ON tickets BEGIN
    SELECT RAISE(ABORT,'falha simulada'); END`)
  assert.throws(()=>cancel(db,'a'),/falha simulada/)
  assert.equal(db.isTransaction,false)
  assert.equal(db.prepare("SELECT status FROM events WHERE id='a'").get().status,'published')
  assert.equal(lookup(db,ticketId)[1].status,'pending')
})
