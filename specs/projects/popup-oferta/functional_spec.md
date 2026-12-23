---
status: draft
---

# O que muda

## 1. Popup antes de pagar

Aparece por cima do resumo do pagamento quando **tudo** isto é verdade:

| Condição | Por quê |
|---|---|
| A chave "Popup de oferta" está ligada no Master, ou o evento é de teste | dá para testar no celular sem mostrar a clientes |
| Quem está vendo é o anfitrião do evento | convidado e equipe não compram |
| O plano escolhido é o de 50 | é a única troca oferecida |
| O evento nunca teve pedido de pagamento | não atrapalhar quem está com Pix aberto ou tentando de novo |
| O de 50 e o de 150 podem ser comprados agora | nada de oferecer o que o pagamento vai recusar |
| O de 150 custa mais que o de 50 | senão "por mais R$" não faz sentido |
| A pessoa não disse no quiz que a festa é de até 50 | 150 não serve para ela |
| O popup ainda não apareceu neste evento, em nenhum aparelho | uma vez só |
| A pessoa ainda não mexeu no pagamento e a resposta veio em até 2 s | não interromper quem já está pagando |

Se qualquer consulta falhar, o popup não aparece e o pagamento segue igual a hoje.

### O presente

Ao abrir, o sistema registra o presente de boas-vindas, se o evento tiver direito (criado há menos de 24 h, plano grátis). É o mesmo presente de quem termina o cadastro no plano grátis: 72 horas ou até o fim da festa, o que vier antes.

Consequência a saber: esse registro também agenda o WhatsApp "oferta presente" para 10 minutos depois. Ele só sai para quem autorizou ofertas e **não pagou nada**. Quem paga o de 50 ou o de 150 não recebe.

### Textos

Todos os números vêm do banco na hora. Os valores abaixo são os de hoje.

| Parte | Com presente ou desconto valendo | Sem desconto |
|---|---|---|
| Balão | Espera aí! | Espera aí! |
| Título | Por mais R$ 10, cabem 150 convidados | Por mais R$ 20, cabem 150 convidados |
| Item 1 | Cabem **100 convidados a mais** | igual |
| Item 2 | As mesmas 36 poses para cada um: até **5.400 fotos** no filme | igual |
| Item 3 | Se aumentar depois, custa R$ 20 a mais | Pagamento único, sem assinatura |
| Preço de 50 | Até 50: R$ 9,90 | igual |
| Preço de 150 | Até 150: ~~R$ 29,90~~ **R$ 19,90** | Até 150: **R$ 29,90** |
| Nota | Seu presente vale até sábado, 26/12, às 10h | Aumentar depois custa os mesmos R$ 20 |
| Botão 1 | Quero 150 por R$ 19,90 | Quero 150 por R$ 29,90 |
| Botão 2 | Fico com 50 por R$ 9,90 | igual |

- Se o desconto for outro (os 20% de quem lotou o grátis, os 15% do próximo evento), a nota diz "Este preço vale até…". "Presente" fica só para o presente.
- Valor quebrado aparece inteiro: "Por mais R$ 14,02".
- O prazo é o do banco, no fuso do evento.
- "Se aumentar depois…" só aparece quando aumentar depois for mesmo mais caro.
- Plano com poses diferentes entre si, ou sem limite: o item 2 sai.

### Ações

| Ação | Resultado |
|---|---|
| Quero 150 | botão ocupado, o pagamento recarrega com o plano de 150 e o mesmo preço do popup |
| Fico com 50, X, Esc, toque fora, arrastar, voltar do celular | o popup fecha e o pagamento de 50 está como estava |
| Recarregar a página | não aparece de novo |
| Voltar do navegador depois de escolher 150 | volta ao pagamento de 50, sem popup |
| O prazo vence com o popup aberto | o pagamento cota de novo e mostra o valor cheio antes de cobrar |

O popup **nunca** cobra. Quem cobra é a tela de pagamento, com o valor que o banco devolve ali.

## 2. Ligar, desligar e medir

- Em Master, Configurações, Recursos: chave "Popup de oferta", desligada de início. Pede motivo e fica na auditoria, como as outras.
- Abaixo dela, os últimos 30 dias sem eventos de teste: "Apareceu 12 vezes. 4 quiseram 150. 3 pagaram 150, 6 pagaram algum plano."
- Para comparar: só decidir se fica depois de umas **30 aparições**. Antes disso o número engana. O sinal ruim é cair a parte de quem paga **algum** plano, porque aí o popup está atrapalhando.
- A comparação entre os planos de 50 e 150, combinada para 6/1, precisa separar os eventos que viram o popup, se ele estiver ligado até lá.

## 3. Popup no painel, quando o grátis enche (opcional)

Só se ele escolher os dois. Aparece ao abrir o painel com 10 de 10 convidados, uma vez por evento, antes de a festa acabar e sem pagamento em aberto.

| Parte | Texto |
|---|---|
| Balão e título | A câmera encheu! / Abra espaço para mais 140 convidados |
| Itens | De 10 para **150 convidados**; de 10 para **36 poses** cada um, inclusive quem já entrou; o QR e o link continuam os mesmos |
| Preço | Até 150: ~~R$ 29,90~~ R$ 23,92, com o prazo real (R$ 19,90 se o presente ainda valer) |
| Botões | Quero 150 por R$ 23,92 / Quero 50 por R$ 9,90 |

- O X só fecha. O aviso que já existe no painel continua lá.
- Nunca diz que ninguém mais entra: há uma folga e o 11º convidado ainda consegue.
- Por que ficou para depois: o painel já mostra esse aviso com o mesmo desconto, e o WhatsApp de limite também sai. Seria o terceiro aviso da mesma coisa.

## Fica igual

Preços, regras de desconto, tela de pagamento, WhatsApp, painel (enquanto o item 3 não for feito), convidado e site.
