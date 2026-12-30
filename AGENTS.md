# Catraca

Na raiz, `docker compose up --build --wait` sobe o ambiente local com dados de demonstração. `docker compose run --build --rm --no-deps app npm test` executa os testes em container separado. `docker compose down` encerra o ambiente e descarta o banco local do container.

Leia `docs/PRD.md`, `state.json` e `docs/F<n>/{spec,plan,contract}.md` antes de alterar uma feature. Respeite as dependências; F4 e F5 usam branches distintas. Consulte `integration.md` para a interface interna e `seed.js` para as contas públicas de demonstração.

Não salve cartão, não use pagamentos reais. Os dois canais compartilham vagas e preços. Check-in é independente do status. Nunca reverta cancelamento com uma resposta atrasada.

Após implementar, um agente de contexto novo executa o contrato. Grave cada avaliação em `docs/F<n>/reports/` com data, commit, ferramenta, modelo e evidência por item. Nunca reescreva relatório anterior. Atualize `state.json` e repita o fluxo completo após integração.
