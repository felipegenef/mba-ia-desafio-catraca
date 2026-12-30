# Identidade
F1.A / R13: cadastro público sempre participante, mesmo com perfil forjado. Organizadores vêm exclusivamente da seed. Sessão revogável no logout.

server.js deriva a senha com scrypt, usa e-mail único sem distinguir maiúsculas e resolve sid em tabela temporária. A seed pode repetir a inserção sem substituir contas.
