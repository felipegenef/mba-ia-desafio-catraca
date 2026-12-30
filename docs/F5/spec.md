# Cancelamento (R02, R11)

Somente o proprietário pode cancelar um evento publicado. O cancelamento é definitivo: o evento sai dos dois catálogos, fica sem vagas e não permite venda, edição ou republicação.

Na mesma transação, estornar confirmados e cancelar pendentes de ambos os canais. Preservar recusados, registros de entrada e demais eventos. Respostas de pagamento tardias não alteram o resultado.

cancel.js usa BEGIN IMMEDIATE e atualizações condicionais por evento. Falha em qualquer escrita exige rollback. O filtro de settle exclui cancelados.
