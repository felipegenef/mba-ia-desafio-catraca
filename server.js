import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { seed, partnerKey } from './seed.js'
import { initEvents, catalog, manage } from './events.js'
import { initTickets, settle, reserve, lookup, history, validEmail } from './tickets.js'
import { homedir } from 'node:os'
import { join } from 'node:path'

const derive = promisify(scrypt)
export const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')

async function register(db, {name, email, password}, role = 'participant') {
  if (!name?.trim() || !validEmail(email) || !password?.trim()) return false
  const id = randomUUID()
  const hash = await derive(password, id, 64)
  return db.prepare(`INSERT INTO users(id,name,email,hash,role) VALUES(?,?,?,?,?)
    ON CONFLICT(email) DO NOTHING`).run(id,name.trim(),email,hash,role).changes
}

async function body(req) {
  let text = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    text += chunk
    if (text.length > 16384) return null
  }
  return text
}

export async function app(db) {
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,
      email TEXT UNIQUE COLLATE NOCASE NOT NULL,hash BLOB NOT NULL,role TEXT NOT NULL) STRICT;
    CREATE TEMP TABLE sessions(sid TEXT PRIMARY KEY,user_id TEXT NOT NULL) STRICT;`)
  await seed(account => register(db,account,account.role))
  initEvents(db)
  initTickets(db)

  async function route(req,res) {
    const path = new URL(req.url,'http://localhost').pathname
    const post = req.method === 'POST'
    const json = (status,data)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(data))
    if (path.startsWith('/api/partner/')) {
      if (req.headers['x-api-key']!==partnerKey) return json(401,{error:'unauthorized'})
      if (req.method==='GET' && path==='/api/partner/events')
        return json(200,catalog(db).map(({location,...event})=>event))
      const buy = /^\/api\/partner\/events\/([^/]+)\/purchases$/.exec(path)
      if (post && buy) {
        let data
        const text = await body(req)
        try { data = JSON.parse(text) }
        catch { return json(422,{error:'invalid_request'}) }
        return json(...reserve(db,buy[1],data?.cardNumber,data?.buyerEmail))
      }
      const ticket = /^\/api\/partner\/tickets\/([^/]+)$/.exec(path)
      if (req.method==='GET' && ticket) return json(...lookup(db,ticket[1]))
      return json(404,{error:'not_found'})
    }
    const sid = req.headers.cookie?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1] ?? ''
    const user = db.prepare(`SELECT id,name,email,role FROM users JOIN sessions ON id=user_id WHERE sid=?`).get(sid)
    const redirect = location => res.writeHead(303,{location}).end()
    const html = (content,status=200) => res.writeHead(status,{'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'no-store'}).end(`<!doctype html><html lang="pt-BR"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><title>Catraca</title>
      <style>body{font:1rem/1.6 system-ui;max-width:52rem;margin:auto;padding:1rem}
      label,input,button{display:block;margin:.5rem 0;font:inherit}article{border-top:1px solid #aaa}</style>
      <nav><a href="/">Eventos</a> ${user ? `${esc(user.name)} · ${user.role==='organizer'?'Organizador':'Participante'}
      ${user.role==='organizer'?'<a href="/gestao">Gestão de eventos</a>':'<a href="/ingressos">Meus ingressos</a>'}
      <form method="post" action="/logout"><button>Sair</button></form>` :
      '<a href="/login">Entrar</a> · <a href="/cadastro">Cadastrar</a>'}</nav><main>${content}</main></html>`)
    if (!post && req.method !== 'GET') return html('Método inválido',405)
    const form = post ? Object.fromEntries(new URLSearchParams(await body(req) ?? '')) : {}
    if (post && path==='/logout') {
      db.prepare('DELETE FROM sessions WHERE sid=?').run(sid)
      res.setHeader('Set-Cookie','sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax')
      return redirect('/')
    }
    if (path==='/login' || path==='/cadastro') {
      const signup = path==='/cadastro'
      const title = signup?'Cadastrar':'Entrar'
      if (!post) return html(`<h1>${title}</h1><form method="post">
        ${signup?'<label>Nome<input name="name" required></label>':''}
        <label>E-mail<input name="email" type="email" required></label>
        <label>Senha<input name="password" type="password" required></label><button>${title}</button></form>`)
      if (signup) return await register(db,form) ? redirect('/login') : html('Cadastro inválido ou e-mail em uso',422)
      const account = db.prepare('SELECT id,hash FROM users WHERE email=?').get(form.email??'')
      if (!account || !timingSafeEqual(account.hash,await derive(form.password??'',account.id,64)))
        return html('E-mail ou senha inválidos',401)
      const token = randomUUID()
      db.prepare('INSERT INTO sessions VALUES(?,?)').run(token,account.id)
      res.setHeader('Set-Cookie',`sid=${token}; Path=/; HttpOnly; SameSite=Lax`)
      return redirect('/')
    }
    if (path==='/gestao' || path.startsWith('/gestao/'))
      return manage(db,{user,path,post,form,html,redirect,esc})
    const buy = /^\/comprar\/([^/]+)$/.exec(path)
    if ((post && buy) || (!post && path==='/ingressos')) {
      if (user?.role!=='participant') return html('Acesso exclusivo de participante',403)
      if (!post) return html(history(db,user.id,esc))
      const [status] = reserve(db,buy[1],form.cardNumber,user.email,user.id)
      if (status===202) return redirect('/ingressos')
      return html(({422:'Cartão inválido',404:'Evento indisponível',409:'Ingressos esgotados'})[status],status)
    }
    if (path==='/' && !post) return html('<h1>Eventos</h1>'+catalog(db).map(e=>
      `<article><h2>${esc(e.name)}</h2>${esc(e.location)} · ${new Date(e.startsAt).toLocaleString('pt-BR')}
      · R$ ${(e.priceCents/100).toFixed(2).replace('.',',')} · Vagas: ${e.availableSeats}
      ${!e.availableSeats?'Ingressos esgotados':user?.role==='participant'?
        `<form method="post" action="/comprar/${e.id}"><label>Número do cartão (16 dígitos)
        <input name="cardNumber" inputmode="numeric" pattern="[0-9]{16}" autocomplete="off" required></label>
        <button>Comprar ingresso</button></form>`:!user?'<a href="/login">Entre para comprar</a>':''}</article>`).join(''))
    return html('Página não encontrada',404)
  }
  const server = createServer((req,res)=>route(req,res).catch(error=>{
    console.error('Erro na requisição',error.code ?? error.name)
    res.writeHead(500).end('Erro interno')
  }))
  settle(db)
  const timer = setInterval(()=>{
    try { settle(db) }
    catch (error) { console.error('Falha na liquidação',error.code ?? error.name) }
  },200).unref()
  server.once('close',()=>clearInterval(timer))
  return server
}

if (import.meta.main) {
  const server = await app(new DatabaseSync(join(homedir(),'catraca.db')))
  server.listen(3000)
}
