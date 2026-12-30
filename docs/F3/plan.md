1. Usar inventário SQL compartilhado e reserva síncrona sem await. Persistir decisão simulada e vencimento, não o cartão.
2. Rodar `node --test tests/core.test.js`: F3.A comparar códigos do titular, outro participante e parceiro com mesmo e-mail.
3. F3.B alterar preço e capacidade com pendentes; avançar relógio da liquidação e conferir ocupação e valores.
4. F3.C disparar 2 × 30 POST concorrentes em eventos novos; conferir 5 aceites, 25 conflitos e texto HTML em cada rodada.
5. F3.D negar chave ausente nas três rotas, testar corpo inválido antes de evento inexistente, ingresso ausente e ausência de reservas.
