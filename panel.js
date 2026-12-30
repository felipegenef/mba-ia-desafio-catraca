export function panel(db,eventId) {
  const row=db.prepare(`SELECT i.available,
    count(*) FILTER (WHERE t.status='confirmed') confirmed,
    count(*) FILTER (WHERE t.status='pending') pending,
    count(*) FILTER (WHERE t.status='confirmed' AND t.checked_in=1) entries,
    coalesce(sum(t.price_cents) FILTER (WHERE t.status='confirmed'),0) revenue,
    count(*) FILTER (WHERE t.status='refunded') refunded
    FROM inventory i LEFT JOIN tickets t ON i.id=t.event_id
    WHERE i.id=? GROUP BY i.id`).get(eventId)
  const values={
    Confirmados:row.confirmed, Pendentes:row.pending, 'Check-ins':row.entries,
    'Vagas disponíveis':row.available, Receita:`R$ ${(row.revenue/100).toFixed(2).replace('.',',')}`,
    Estornados:row.refunded
  }
  return `<h2>Painel</h2><dl>${Object.entries(values).map(([label,n])=>
    `<dt>${label}</dt><dd>${n}</dd>`).join('')}</dl>`
}
