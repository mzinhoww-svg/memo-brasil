---
status: complete
---

# Paywall na prática

Aplicar no Revela o que a avaliação do `paywall-expert` mostrou (24/12/2026): https://claude.ai/artifact/5fY4RXoiiJLJoUZxdjGoL6

## Problema

O Revela ainda não vendeu para cliente. O motivo aparece antes do preço: quase nenhum evento chega a ter convidado.

| De 24/10 a 24/12, sem testes e sem equipe | Eventos |
|---|---|
| Criados | 52 |
| Com pelo menos 1 convidado | 12 |
| Com 10 convidados (limite do grátis) | 0 |
| Pagos | 0 |

E dois defeitos no caminho:

1. **Festa daqui a mais de 30 dias não pode ser criada.** O app grava o começo como "agora" e o banco recusa duração acima de 720 horas. A pessoa lê só "Não deu para criar o evento". Conclusão da leitura do código e da regra do banco de produção; não criei evento lá para provar.
2. **A data de começo escolhida é jogada fora.** Por isso o painel diz "A festa começou!" logo depois de criar, e os lembretes de 3 dias e de véspera nunca saem. Pelo menos 21 dos 52 eventos duravam 30 horas ou mais, sinal de festa em outro dia; 3 deles tiveram convidado.

## Objetivo

1. Toda festa futura pode ser criada, com a data certa.
2. Mais eventos chegam ao primeiro convidado.
3. A compra é clara, honesta e testada com dinheiro de verdade.
4. O Master mostra em que passo os eventos param.
5. Preço só muda com venda suficiente para comparar.

## Fora do escopo

Assinatura, teste A/B, mudança de preço, ligar o cartão, novo popup, lembrete por e-mail, pagamento depois que o evento acaba.
