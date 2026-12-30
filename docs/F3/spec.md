# Bilheteria
- F3.A / R09: histórico por identidade de participante, nunca por e-mail da API.
- F3.B / R03,R05–R08: reservar uma vaga com preço congelado. Pendentes e confirmados contam contra a lotação. Recusa libera vaga.
- F3.C / R07: serializar disputa pela última vaga e sinalizar esgotamento.
- F3.D / R06,R08: autenticar antes de validar; não reservar para dados inválidos.

tickets.js reserva em um INSERT SELECT sobre inventory e gera UUIDs independentes para ID e código. O parceiro deixa user_id nulo. A decisão simulada e o vencimento substituem o cartão na gravação. settle verifica estado e publicação a cada 200 ms.
