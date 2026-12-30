// Run against a disposable local instance with the default gateway timings.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {burst} from './rajada.js'
import {accounts,partnerKey} from './seed.js'

const base='http://127.0.0.1:18347'
const stamp=Date.now()
const nextMonth=new Date(stamp)
nextMonth.setUTCMonth(nextMonth.getUTCMonth()+1,15)
function deadline(label,start,limit){
  const ms=Date.now()-start
  console.log(label,ms,'ms')
  assert.ok(ms<=limit,label)
}
function session(){
  let cookie=''
  return async (path,fields,status=200)=>{
    const res=await fetch(base+path,{headers:{cookie},redirect:'manual',
      ...(fields?{method:'POST',body:new URLSearchParams(fields)}:{})})
    cookie=res.headers.get('set-cookie')?.split(';')[0]??cookie
    const text=await res.text()
    assert.equal(res.status,status,path+': '+text.slice(-100))
    return res.headers.get('location')??text
  }
}
async function api(path,body,status=200,key=partnerKey){
  const res=await fetch(base+'/api/partner'+path,{
    headers:{'Content-Type':'application/json',...(key?{'X-Api-Key':key}:{})},
    ...(body?{method:'POST',body:JSON.stringify(body)}:{})})
  const data=await res.json()
  assert.equal(res.status,status,JSON.stringify(data))
  return data
}
const a=session(),b=session(),p=session(),guest=session(),seeded=session()
for(const [i,user] of [a,b,seeded].entries()) await user('/login',accounts[i],303)
const event=(n,capacity,price)=>({name:`Show-${stamp}-${n}`,location:'Bar',capacity,price,
  startsAt:nextMonth.toISOString().slice(0,16)})
async function create(user,fields,publish=true){
  const url=await user('/gestao',fields,303)
  if(publish) await user(url+'/publicar',{},303)
  return url.split('/').at(-1)
}
const card=n=>'400000000000000'+n
const buy=(id,n,status=202)=>api(`/events/${id}/purchases`,{buyerEmail:'test@example.com',cardNumber:card(n)},status)
const ticket=t=>api('/tickets/'+t.ticketId)
const listing=async id=>(await api('/events')).find(e=>e.id===id)
const manage=id=>'/gestao/'+id
const check=async(id,code,msg)=>assert.ok((await a(manage(id)+'/check-in',{code})).includes(`<p role="status">${msg}</p>`),msg)
async function panel(id,values){
  const html=await a(manage(id))
  const stats=Array.from(html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g),m=>[m[1],m[2]])
  const labels=['Confirmados','Pendentes','Check-ins','Vagas disponíveis','Receita','Estornados']
  assert.deepEqual(stats,labels.map((label,i)=>[label,String(values[i])]))
  console.log(id,values)
}
const first=event(1,2,100)
const e1=await create(a,first,false)
assert.equal(await listing(e1),undefined)
assert.ok(!(await guest('/')).includes(first.name))
await a('/gestao',{...first,startsAt:new Date(stamp-86400000).toISOString().slice(0,16)},422)
await a(manage(e1)+'/publicar',{},303)
assert.ok((await guest('/')).includes(first.name))
assert.equal((await listing(e1)).priceCents,10000)
assert.equal((await listing(e1)).availableSeats,2)
const profile={...accounts[2],email:`cliente${stamp}@example.com`}
assert.match(await p('/cadastro'),/name="email"/)
await p('/cadastro',profile,303)
await p('/login',profile,303)
assert.ok((await p('/')).includes('/comprar/'+e1))
const start1=Date.now()
await p('/comprar/'+e1,{cardNumber:card(1)},303)
const history=await p('/ingressos')
assert.match(history,/pendente/)
assert.ok(history.includes(first.name))
const c1=history.match(/<code>([^<]+)/)[1]
await wait(4500)
assert.match(await p('/ingressos'),/confirmado/)
deadline('C1 confirmado',start1,5000)
const start2=Date.now()
const t2=await buy(e1,4)
assert.equal(t2.status,'pending')
assert.equal((await listing(e1)).availableSeats,0)
assert.equal((await buy(e1,1,409)).error,'sold_out')
assert.match(await p('/'),/Ingressos esgotados/)
deadline('E1 esgotado',start2,29999)
console.log('E1: reserva e esgotamento OK')
await wait(45000)
assert.equal((await ticket(t2)).status,'declined')
assert.equal((await listing(e1)).availableSeats,1)
const start3=Date.now()
const t3=await buy(e1,1)
await wait(4500)
assert.equal((await ticket(t3)).status,'confirmed')
deadline('T3 confirmado',start3,5000)
await a(manage(e1),{...first,capacity:1},409)
await a(manage(e1),event(1,3,150),303)
await buy(e1,1)
await wait(4500)
await panel(e1,[3,0,0,0,'R$ 350,00',0])
await check(e1,c1,'Entrada liberada')
await check(e1,c1,'Ingresso já utilizado')
await check(e1,t2.code,'Ingresso não confirmado')
await check(e1,'ZZZZZZZZ','Ingresso inválido para este evento')
await panel(e1,[3,0,1,0,'R$ 350,00',0])
assert.ok(!(await b('/gestao')).includes(first.name))
const denied=async(user,status)=>{
  const html=await user(manage(e1),null,status)
  for(const value of [first.name,c1,t2.code,'<dl>','350,00']) assert.ok(!html.includes(value))
}
await denied(b,404)
const e2=await create(b,event(2,1,20))
const c3=(await buy((await listing(e2)).id,1)).code
await denied(seeded,403)
await denied(guest,403)
await check(e1,c3,'Ingresso inválido para este evento')
console.log('E1/E2: preço, entrada e isolamento OK')
const e3=await create(a,event(3,5,50))
assert.match(await a(manage(e3)),/Cancelar evento/)
const start5=Date.now()
const t5=await buy(e3,3),t6=await buy(e3,1)
await wait(4500)
assert.equal((await ticket(t6)).status,'confirmed')
const cancelStart=Date.now()
assert.doesNotMatch(await a(manage(e3)+'/cancelar',{}),/Salvar alterações/)
deadline('E3 cancelado',start5,29999)
assert.equal(await listing(e3),undefined)
assert.ok(!(await guest('/')).includes(event(3).name))
assert.equal((await buy(e3,1,404)).error,'event_not_available')
await a(manage(e3),event(3,8,80),409)
assert.equal((await ticket(t5)).status,'cancelled')
assert.equal((await ticket(t6)).status,'refunded')
deadline('Reversão',cancelStart,10000)
await wait(45000)
assert.equal((await ticket(t6)).status,'refunded')
assert.equal((await ticket(t5)).status,'cancelled')
await check(e3,t6.code,'Evento cancelado')
await panel(e3,[0,0,0,0,'R$ 0,00',1])
console.log('E3: resposta tardia ignorada')
for(const n of [4,5]){
  const id=await create(a,event(n,5,10))
  const start=Date.now()
  await burst(id)
  await panel(id,[5,0,0,0,'R$ 50,00',0])
  deadline('Painel E'+n,start,10000)
}
for(const key of ['', 'invalid']) for(const [path,body] of [['/events'],['/tickets/x'],[`/events/${e1}/purchases`,{}]])
  assert.deepEqual(await api(path,body,401,key),{error:'unauthorized'})
assert.equal((await api(`/events/${e1}/purchases`,{buyerEmail:'a@example.com',cardNumber:'123'},422)).error,'invalid_request')
assert.equal((await api('/tickets/x',null,404)).error,'ticket_not_found')
console.log('Fluxo HTTP concluído')
