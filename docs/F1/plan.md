1. Persistir contas com e-mail único e senha derivada; iniciar seed idempotente.
2. Resolver cookie por requisição e invalidar na saída.
3. Rodar `node --test --test-name-pattern=F1 tests/core.test.js`: cadastrar, entrar, verificar perfil e repetir cookie após saída.
