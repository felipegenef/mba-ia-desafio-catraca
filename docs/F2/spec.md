# Eventos
F2.A (R01, R02, R04): validar todos os campos ao criar e editar; publicar explicitamente para aparecer nos dois catálogos.
F2.B (R13): somente organizador proprietário lista, lê e opera a gestão.

events.js filtra por owner_id antes de operar. O formulário recebe data e hora do servidor e reais, persistidos como ISO UTC e centavos. catalog seleciona publicados para os dois canais.
