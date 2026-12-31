# Decisões de preço do Revela

Leia antes de mudar preço, plano, desconto, presente ou o popup de oferta.

## A regra

1. **Um teste por vez.** Mude uma coisa só: preço, ou oferta, ou plano, ou texto.
2. **25 vendas de cada lado, no mínimo.** Com menos que isso, a resposta é "esperar", mesmo que a diferença pareça grande.
3. **Quem decide é o líquido por evento criado**, não a conversão: valor pago menos taxa da ValidaPay menos estorno, dividido por todos os eventos criados no grupo. Um preço maior pode vender menos e render mais.
4. **Antes e depois não é teste.** Se os dois lados não rodaram ao mesmo tempo, férias, campanha ou época de casamento podem explicar a diferença. Anote isso ao lado do número.
5. **Primeiro o funil.** Se ninguém chega ao limite do grátis, mudar preço não muda a receita. Veja em Master, Acessos, qual passo mais perde, e mexa nele.
6. **Toda decisão entra na tabela abaixo**, inclusive "esperar", com os números do dia.

A conta: `node scripts/preco.mjs comparar --a eventos,vendas,líquido --b eventos,vendas,líquido`. Quantos eventos um teste pede: `node scripts/preco.mjs amostra --conversao 4 --melhora 30`.

Os números de mercado de assinatura e de App Store não servem de meta: o Revela é pagamento único por evento, na web, com Pix.

## Preços de hoje (24/12/2026)

| Plano | Preço | Presente de 72 h | Convidados | Poses |
|---|---|---|---|---|
| Grátis | R$ 0 | | 10 | 10 |
| Até 50 | R$ 9,90 | sem desconto | 50 | 36 |
| Até 150 | R$ 29,90 | R$ 19,90 | 150 | 36 |
| Até 300 | R$ 53,90 | R$ 35,90 | 300 | 36 |

## Decisões

| Data | Decisão | Números na hora | Por quê |
|---|---|---|---|
| 16/12/2026 | Planos por faixa: 150 e 300 convidados, com presente de boas-vindas por 72 h | sem vendas | Aprovado pelo Mazinho |
| 23/12/2026 | "Até 50" por R$ 9,90 vira plano normal, sem contador e sem desconto | sem vendas | Aprovado pelo Mazinho |
| 23/12/2026 | Popup "Espera aí" ligado | sem vendas | Aprovado pelo Mazinho; decidir se fica depois de 30 aparições |
| 24/12/2026 | **Esperar.** Preços, presente e popup ficam como estão até 25 vendas | 52 eventos, 12 com convidado, 0 com 10 convidados, 0 vendas | O funil para antes do preço: 40 de 52 eventos não tiveram nenhum convidado |
| 31/12/2026 | **Cupons grátis nos reels**: `REVELA50` e `FESTAS50` liberam o "Até 50" (50 convidados, 36 poses) sem pagar. 100 eventos cada, até 31/01/2027. Preços, presente e popup não mudam | 0 vendas até 24/12 | Pedido do Mazinho, para testar "cupom grátis" como gancho. É o plano mais barato (R$ 9,90): no máximo 200 eventos, R$ 1.980 em preço de tabela |

## Cupons de campanha

- São códigos de cortesia (`courtesy_codes`), os mesmos de Master, Códigos. Um cupom de campanha é uma palavra de 8 caracteres com I, L, O ou 0, para aparecer na tela como foi divulgado.
- Entram por `/c/REVELA50`, pelo campo "Tenho um cupom" no fim da criação da câmera, ou em Plano, "Tenho um código". Valem uma vez por evento; a mesma pessoa pode usar em outro evento. O evento precisa ser criado e o cupom aplicado antes do fim da validade.
- Um código por série de reels, para saber qual gancho trouxe eventos: `REVELA50` nos reels de 8 passos, `FESTAS50` nos bumerangues. O número de usos fica em Master, Códigos.
- Evento com cupom não conta como venda. Ao ler um teste de preço, separe os eventos com cupom dos demais.
- Leitura em 01/02/2027: usos de cada código, eventos com convidado e eventos que passaram a um plano pago.

## Próxima leitura

30 dias depois da publicação do convite em um toque (fase 7 de `specs/projects/paywall-na-pratica`): eventos com convidado (era 23%), quem chega ao fim da criação (era 34 de 83 visitantes), eventos com 10 convidados, vendas.
