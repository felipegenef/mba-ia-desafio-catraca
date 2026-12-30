## F1 · [Critérios do PRD](../PRD.md#critérios-de-aceite)

Dependências: Nenhuma. Mapeamento por sufixo de F1: A → R13.

Teste isolado após a subida: `docker compose run --rm --no-deps app node --test tests/core.test.js` (Node 24, SQLite em memória). Complemente com as verificações abaixo.

Pré-requisitos: [ambiente do README](../../README.md#como-rodar) com seed carregada, navegador sem sessão e e-mail ainda não cadastrado.

F1.A: tentar cadastrar com `role=organizer`. Após o login, o perfil deve ser Participante e `GET /gestao` deve retornar 403. As duas contas de organizador da seed devem conseguir acessar a gestão.

F1.A: POST /cadastro (name,email,password) → 303 /login; POST /login (email,password) → 303 / com sid HttpOnly ou 401. POST /logout → 303 /; sid anterior não identifica mais o usuário. GET / exibe perfil autenticado.
