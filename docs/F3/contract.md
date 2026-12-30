F3.A: POST /comprar/:id (cardNumber) → 303 /ingressos; GET /ingressos lista evento, código e situação do participante.
F3.B: edição abaixo da ocupação → 409; decisão após 3 s (0001 confirma, demais recusam) ou 35 s (0003 confirma, 0004 recusa).
F3.C: esgotado → 409 sold_out e “Ingressos esgotados”.
F3.D: X-Api-Key obrigatório (401 unauthorized). Sob /api/partner, GET /events retorna array {id,name,startsAt,priceCents,availableSeats}; POST /events/:id/purchases (JSON buyerEmail,cardNumber string de 16 dígitos) → 422 invalid_request, 404 event_not_available, 409 sold_out ou 202 {ticketId,code,status:pending}. GET /tickets/:id → {ticketId,code,eventId,status,checkedIn} ou 404 ticket_not_found. Erros JSON {error}.
