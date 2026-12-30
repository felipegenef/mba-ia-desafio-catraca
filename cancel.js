export function cancel(db,eventId) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const {changes} = db.prepare(`UPDATE events SET status='cancelled'
      WHERE id=? AND status='published'`).run(eventId)
    if (changes) {
      db.prepare(`UPDATE tickets SET status=CASE status
        WHEN 'confirmed' THEN 'refunded' WHEN 'pending' THEN 'cancelled' END
        WHERE event_id=? AND status IN ('confirmed','pending')`).run(eventId)
    }
    db.exec('COMMIT')
    if (!changes) return 'Cancelamento indisponível'
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}
