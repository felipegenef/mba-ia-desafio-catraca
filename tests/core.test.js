import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { app } from '../server.js'
import { settle } from '../tickets.js'
import { accounts, partnerKey } from '../seed.js'

async function setup(t) {
  const db = new DatabaseSync(':memory:')
  const server = await app(db)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{ await server[Symbol.asyncDispose](); db.close() })
  const request = (path,cookie='',fields) => fetch(`http://127.0.0.1:${server.address().port}${path}`,{
    redirect:'manual',headers:{cookie},...(fields && {method:'POST',body:new URLSearchParams(fields)})
  })
  async function login(fields) {
    const response = await request('/login','',fields)
    assert.equal(response.status,303)
    return response.headers.get('set-cookie').split(';')[0]
  }
  const api = (path,data,key=partnerKey)=>fetch(`http://127.0.0.1:${server.address().port}/api/partner${path}`,{
    headers:{...(key && {'X-Api-Key':key}),'Content-Type':'application/json'},
    ...(data!==undefined && {method:'POST',body:JSON.stringify(data)})
  })
  async function publish(owner,fields=event) {
    const url = (await request('/gestao',owner,fields)).headers.get('location')
    assert.equal((await request(url+'/publicar',owner,{})).status,303)
    return url.split('/').at(-1)
  }
  return {db,request,login,api,publish}
}

test('F1.A cadastro, perfil e saída',async t=>{
  const {request,login} = await setup(t)
  const fields = {...accounts[0],name:'Nova',email:'nova@example.org'}
  assert.equal((await request('/cadastro','',fields)).status,303)
  const sid = await login(fields)
  assert.match(await (await request('/',sid)).text(),/Nova · Participante/)
  await request('/logout',sid,{})
  assert.doesNotMatch(await (await request('/',sid)).text(),/Nova/)
})

const event = {name:'Festival',location:'Praça',startsAt:'2099-06-01T15:00',capacity:'5',price:'100'}
test('F2.A validação e publicação nos dois canais',async t=>{
  const {request,login,api} = await setup(t)
  const owner = await login(accounts[0])
  const url = (await request('/gestao',owner,event)).headers.get('location')
  for (const path of ['/gestao',url]) {
    for (const bad of [{name:' '},{location:''},{startsAt:'2000-01-01'},{capacity:'1.5'},{capacity:'0'},{price:'0'}])
      assert.equal((await request(path,owner,{...event,...bad})).status,422)
  }
  assert.deepEqual(await (await api('/events')).json(),[])
  assert.doesNotMatch(await (await request('/')).text(),/Festival/)
  assert.equal((await request(url+'/publicar',owner,{})).status,303)
  assert.match(await (await request('/')).text(),/Festival/)
  assert.equal((await (await api('/events')).json())[0].priceCents,10000)
})

test('F2.B gestão exclusiva do dono',async t=>{
  const {request,login} = await setup(t)
  const owner = await login(accounts[0])
  const url = (await request('/gestao',owner,event)).headers.get('location')
  for (const sid of ['',await login(accounts[1]),await login(accounts[2])]) {
    assert.doesNotMatch(await (await request('/gestao',sid)).text(),/Festival/)
    assert.ok([403,404].includes((await request(url,sid)).status))
    for (const suffix of ['','/publicar','/cancelar','/check-in'])
      assert.ok([403,404].includes((await request(url+suffix,sid,event)).status))
  }
})

const payment = suffix=>({buyerEmail:accounts[2].email,cardNumber:'123456789012'+suffix})
test('F3.A histórico por conta, não por e-mail',async t=>{
  const {request,login,api,publish} = await setup(t)
  const id = await publish(await login(accounts[0]))
  const sid = await login(accounts[2])
  const partner = await (await api(`/events/${id}/purchases`,payment('0001'))).json()
  assert.equal((await request('/comprar/'+id,sid,payment('0001'))).status,303)
  const page = await (await request('/ingressos',sid)).text()
  assert.match(page,/Festival/)
  assert.match(page,/pendente/)
  const code = page.match(/<code>([^<]+)</)[1]
  assert.ok(!page.includes(partner.code))
  const other = {...accounts[2],email:'outro@example.org'}
  await request('/cadastro','',other)
  assert.ok(!(await (await request('/ingressos',await login(other))).text()).includes(code))
})

test('F3.B preço, ocupação, recusa, atraso e proteção contra cancelamento',async t=>{
  const {request,login,api,publish,db} = await setup(t)
  const owner = await login(accounts[0])
  const id = await publish(owner)
  const path = `/events/${id}/purchases`
  const sid = await login(accounts[2])
  const before = Date.now()
  await request('/comprar/'+id,sid,payment('0001'))
  const declined = await (await api(path,payment('0002'))).json()
  const edit = fields=>request('/gestao/'+id,owner,{...event,...fields})
  assert.equal((await edit({capacity:'1'})).status,409)
  assert.equal((await edit({price:'150'})).status,303)
  for (const suffix of ['0003','0004','9999']) assert.equal((await api(path,payment(suffix))).status,202)
  const get = ()=>db.prepare('SELECT price_cents,status FROM tickets ORDER BY rowid').all()
  assert.deepEqual(get().map(r=>r.price_cents),[10000,10000,15000,15000,15000])
  const seats = async()=> (await (await api('/events')).json())[0].availableSeats
  assert.equal(await seats(),0)
  settle(db,before+2999)
  assert.ok(get().every(r=>r.status==='pending'))
  settle(db,Date.now()+3000)
  assert.equal(await seats(),2)
  assert.deepEqual(await (await api('/tickets/'+declined.ticketId)).json(),
    {...declined,eventId:id,status:'declined',checkedIn:false})
  settle(db,before+34999)
  assert.deepEqual(get().map(r=>r.status),['confirmed','declined','pending','pending','declined'])
  settle(db,Date.now()+35000)
  assert.equal(await seats(),3)
  assert.deepEqual(get().map(r=>r.status),['confirmed','declined','confirmed','declined','declined'])
  await api(path,payment('0003'))
  db.prepare("UPDATE events SET status='cancelled' WHERE id=?").run(id)
  settle(db,Date.now()+45000)
  assert.equal(get().at(-1).status,'pending')
})

test('F3.C 2 rodadas de 30 compras para cinco vagas',async t=>{
  const {request,login,api,publish} = await setup(t)
  const owner = await login(accounts[0])
  for (let i=0;i<2;i++) {
    const id = await publish(owner)
    const responses = await Promise.all(Array.from({length:30},()=>api(`/events/${id}/purchases`,payment('0003'))))
    assert.equal(responses.filter(r=>r.status===202).length,5)
    const failures = responses.filter(r=>r.status===409)
    assert.equal(failures.length,25)
    for (const r of failures) assert.deepEqual(await r.json(),{error:'sold_out'})
    assert.equal((await (await request('/')).text()).match(/Ingressos esgotados/g).length,i+1)
  }
})

test('F3.D prioridade de erros e cartão inválido sem reserva',async t=>{
  const {api,publish,login,db} = await setup(t)
  const id = await publish(await login(accounts[0]),{...event,capacity:'1'})
  async function error(response,status,reason) {
    assert.equal(response.status,status)
    assert.deepEqual(await response.json(),{error:reason})
  }
  for (const key of ['','wrong']) {
    for (const [path,data] of [['/events'],['/tickets/x'],['/events/x/purchases',{}]])
      await error(await api(path,data,key),401,'unauthorized')
  }
  await error(await api('/tickets/x'),404,'ticket_not_found')
  await error(await api('/events/x/purchases',{}),422,'invalid_request')
  await error(await api('/events/x/purchases',payment('0001')),404,'event_not_available')
  const path = `/events/${id}/purchases`
  for (const buyerEmail of ['a@x..com','a..b@example.com','a@-host.org','@host.org'])
    await error(await api(path,{...payment('0001'),buyerEmail}),422,'invalid_request')
  await error(await api(path,payment('oops')),422,'invalid_request')
  assert.equal(db.prepare('SELECT count(*) n FROM tickets').get().n,0)
  assert.equal((await api(path,payment('0003'))).status,202)
  await error(await api(path,{}),422,'invalid_request')
  await error(await api(path,payment('0001')),409,'sold_out')
})
