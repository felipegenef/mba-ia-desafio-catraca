import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { app } from '../server.js'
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
  return {db,request,login,api}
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
