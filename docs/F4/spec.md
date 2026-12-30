# Entrada
- F4.A (F2, R04, R10): na gestão do proprietário, validar o vínculo do código com o evento antes de verificar cancelamento.
- F4.B (F3, R10): liberar uma única entrada por ingresso confirmado, tanto do participante quanto do parceiro. Preservar situação financeira e preço.

entry.js consulta por evento e código e grava apenas checked_in, sem operação assíncrona entre leitura e escrita no processo único.
