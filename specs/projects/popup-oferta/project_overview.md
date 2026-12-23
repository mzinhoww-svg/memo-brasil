---
status: complete
---

# Popup "Espera aí!"

Pedidos do Mazinho, 23/12/2026:

> to pensando em por um popup nesse estilo para clientes, obviamente com a minha estrutura do revela

> siga, usando /spec desenha a implementacao

A referência é um popup de compra: "espera aí!", "Por mais R$ X", três miniaturas, lista de vantagens, preço riscado e dois botões.

Desenho das telas: https://claude.ai/artifact/5wLVC2NffxzMwBgd3BT2Qb

## O problema

Desde 23/12, quem escolhe o plano de 50 convidados (R$ 9,90) vai direto ao pagamento. Essa pessoa nunca fica sabendo que, nas primeiras 24 horas do evento, tem direito ao plano de 150 por R$ 19,90. Se descobrir depois de pagar, o presente já não vale e o aumento custa R$ 20.

## Resultado esperado

Antes de pagar R$ 9,90, o anfitrião vê uma vez, com preço real, quanto custa levar 150 convidados. Escolhe em um toque e segue para o pagamento, com 50 ou com 150.

## Limites

- **Nada vai para produção sem o ok do Mazinho.** Juntar na main publica sozinho. Por isso o popup nasce **desligado** e só aparece quando ele ligar no Master.
- Só para o anfitrião. O convidado nunca vê.
- Sem contador correndo, sem preço inventado e sem prazo que não exista no banco.
- Fora do escopo: mudar preços, planos ou textos do WhatsApp; vender o plano de 300; popup no site público.

## Tamanho da aposta

São poucos casos: 9 eventos de clientes nos 14 dias até 23/12 e nenhum pedido de pagamento desde 13/11. O popup não traz gente nova, só pode aumentar o valor de quem já ia pagar. Por isso a primeira entrega é pequena, e nasce desligada. Em 23/12 ele escolheu fazer também a versão do painel, na fase 4.
