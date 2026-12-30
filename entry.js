export function checkIn(db,eventId,code) {
  const ticket = db.prepare(`SELECT t.id,t.status,t.checked_in,e.status AS event_status
    FROM tickets t JOIN events e ON e.id=t.event_id
    WHERE t.event_id=? AND t.code=?`).get(eventId,code)
  if (!ticket) return 'Ingresso inválido para este evento'
  if (ticket.event_status==='cancelled') return 'Evento cancelado'
  if (ticket.status!=='confirmed') return 'Ingresso não confirmado'
  if (ticket.checked_in) return 'Ingresso já utilizado'

  db.prepare('UPDATE tickets SET checked_in=1 WHERE id=?').run(ticket.id)
  return 'Entrada liberada'
}
