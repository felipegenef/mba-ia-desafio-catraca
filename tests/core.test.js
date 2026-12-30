import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { app } from '../server.js'
import { accounts } from '../seed.js'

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
  return {db,request,login,server}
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
