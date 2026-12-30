import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { partnerKey } from './seed.js';

const root = 'http://127.0.0.1:18347/api/partner';
const headers = { 'X-Api-Key': partnerKey, 'Content-Type': 'application/json' };
async function get(path) {
  const res = await fetch(root + path, { headers });
  assert.equal(res.status, 200);
  return res.json();
}
export async function burst(id) {
  const seats = async () => (await get('/events')).find(event => event.id === id)?.availableSeats;
  assert.equal(await seats(), 5);
  const results = await Promise.all(Array.from({ length: 30 }, async (_, index) => {
    const response = await fetch(`${root}/events/${encodeURIComponent(id)}/purchases`, {
      method: 'POST', headers,
      body: JSON.stringify({ buyerEmail: `carga${index}@example.com`, cardNumber: '4000000000000001' })
    });
    const body = await response.json();
    if (response.status === 409) {
      assert.deepEqual(body, { error: 'sold_out' });
      return null;
    }
    assert.equal(response.status, 202);
    assert.equal(body.status, 'pending');
    assert.equal(typeof body.ticketId, 'string');
    return body;
  }));
  const accepted = results.filter(Boolean);
  assert.equal(accepted.length, 5);
  assert.equal(new Set(accepted.map(t => t.code)).size, 5);
  assert.equal(await seats(), 0);
  await wait(5100);
  for (const {ticketId} of accepted) {
    const ticket = await get(`/tickets/${encodeURIComponent(ticketId)}`);
    assert.equal(ticket.eventId, id);
    assert.equal(ticket.status, 'confirmed');
  }
  assert.equal(await seats(), 0);
  console.log(`${id}: 5 × 202, 25 × 409 sold_out, 5 confirmados, 0 vagas`);
}

if (import.meta.main) {
  const ids = process.argv.slice(2);
  assert.ok(ids.length >= 2 && new Set(ids).size === ids.length, 'Informe dois ou mais IDs distintos de eventos novos com cinco vagas');
  for (const id of ids) await burst(id)
}
