# Catraca — requisitos do MVP

Objetivo: vender uma vaga por compra sem ultrapassar a lotação e manter ingresso, entrada e receita coerentes nos dois canais.

## Dependências e waves

Cada seta indica que o destino consome a saída da origem.

| Wave | ID | Provê | Consome |
|---|---|---|---|
| 1 | F1 Identidade | sessão, perfil e autorização | — |
| 2 | F2 Eventos | gestão, catálogo e preço | F1 |
| 3 | F3 Bilheteria | reserva, pagamento, ingresso e consulta nos dois canais | F1, F2 |
| 4 paralela | F4 Entrada | validação e registro da entrada | F2, F3 |
| 4 paralela | F5 Cancelamento | encerramento e reversão dos ingressos | F2, F3 |
| 5 | F6 Painel | indicadores por evento | F2, F3, F4, F5 |

```mermaid
graph LR
 F1 --> F2
 F1 --> F3
 F2 --> F3
 F2 --> F4
 F3 --> F4
 F2 --> F5
 F3 --> F5
 F2 --> F6
 F3 --> F6
 F4 --> F6
 F5 --> F6
```

## Critérios de aceite

- F1.A (R13): visitante pode se cadastrar com nome, e-mail e senha, entrar como participante e sair. Só a seed cria organizadores.
- F2.A (R01, R02, R04): exigir nome, local, início futuro, lotação inteira positiva e preço positivo na criação e edição. Rascunho tem URL de gestão própria e só aparece nos dois canais ao publicar.
- F2.B (F1 → F2, R13): outro organizador, participante ou visitante não obtém dados nem opera o evento pela URL direta ou lista.
- F3.A (F1 → F3, R09): cada participante vê somente suas compras, com evento, código único e status. Compra de parceiro com mesmo e-mail não aparece.
- F3.B (F2 → F3, R03, R05, R06, R07, R08): reservar imediatamente ao preço atual nos dois canais, sem aguardar pagamento. Bloquear redução abaixo de pendentes + confirmados. Recusa libera vaga; aprovação mantém ocupação.
- F3.C (R07): duas rodadas em eventos novos de cinco vagas, cada uma com 30 compras simultâneas: exatamente cinco 202 e 25 respostas 409 sold_out. Vitrine exibe “Ingressos esgotados”.
- F3.D (R06, R08): API exige chave nas três rotas, respeita prioridade 401/422/404/409 na compra e retorna 404 para ingresso inexistente. Cartão inválido não gera reserva.
- F4.A (F2 → F4, R04, R10): na gestão, código desconhecido ou de outro evento tem prioridade sobre evento cancelado quando o campo está disponível.
- F4.B (F3 → F4, R10): aceitar uma única vez o confirmado de qualquer canal, rejeitar não confirmado e reutilização, sem alterar o status financeiro.
- F5.A (F2 → F5, R02, R11): cancelar publicado remove dos dois catálogos, impede venda, edição e republicação definitivamente.
- F5.B (F3 → F5, R11): em até 10 s, confirmado vira estornado e pendente vira cancelado. Ambos permanecem assim após 45 s.
- F6.A (F2 → F6, R04, R05, R12): gestão mostra disponíveis conforme lotação atual menos ocupação, zero após cancelamento.
- F6.B (F3 → F6, R03, R12): duas vendas a R$ 100 e uma a R$ 150 nos dois canais somam R$ 350 quando confirmadas. Pendentes não geram receita.
- F6.C (F4 → F6, R10, R12): uma entrada aumenta check-ins em um, não reduz confirmados nem receita. Repetição não altera totais.
- F6.D (F5 → F6, R11, R12): cancelar com um confirmado e um pendente exibe um estornado e os demais cinco indicadores zerados; entrada bloqueada.

## Fora de escopo

Deploy, pagamento real, notificações, app móvel, cadastro público de organizador, carrinho com múltiplos ingressos, assentos marcados, transferência, cancelamento individual e atualização em tempo real.
