---
status: complete
---

# Especificação funcional

## 1. Data da festa

| Situação | O que acontece |
|---|---|
| Começo no futuro | O evento guarda o dia e a hora escolhidos |
| Começo que já passou, fim no futuro | O evento começa agora e termina na hora escolhida |
| Fim em menos de 30 minutos | "Escolha um horário no futuro, pelo menos 30 minutos a partir de agora." (já existe) |
| Começo a mais de 365 dias | "Escolha uma data dentro de um ano." |
| Termina antes ou na mesma hora do começo | Termina no dia seguinte (já existe) |

No assistente nada vem escolhido. A pessoa toca em **É hoje** ou **Outro dia**.

- **É hoje:** da próxima meia hora cheia, por 6 horas. Pode ajustar.
- **Outro dia:** abre o calendário. Horário sugerido de 19:00 à 01:00. Sem dia, "Continuar" mostra "Escolha o dia da festa."

A pergunta existe porque o padrão atual (hoje, 6 horas) é aceito sem ler: metade dos eventos durou menos de 7 horas.

## 2. Antes da festa

Decisão: **a câmera funciona antes do começo.** Travar faria o convidado que testa em casa desistir. Hoje já é assim, só o texto diz o contrário.

| Tela | Texto |
|---|---|
| Assistente, legenda | "A câmera fecha no fim da festa. Antes disso, dá para entrar e testar." |
| Convidado antes do começo | "A festa é sábado, 16:30. Você já pode entrar." |
| Painel | Lembretes que já existem: criado, faltam 2 ou 3 dias, véspera |
| Meus eventos | Data da festa no lugar de "ao vivo" |

## 3. Mudar a data depois

Em Ajustes, "Data da festa" abre os mesmos campos do assistente.

- Só enquanto o evento não acabou. Depois do fim com fotos, continua valendo "não dá para reabrir".
- Se já há convidados: "Quem já entrou continua. Mande o convite de novo com a data nova."
- Revelação "quando a festa acabar" acompanha o fim novo. Revelação em dia fixo anda os mesmos dias que a festa, e a folha mostra a data nova antes de salvar. Se ainda ficar antes do fim, pede outra data.
- Presente de boas-vindas já criado não ganha prazo.

## 4. Até o primeiro convidado

**Câmera pronta.** Ordem dos botões: **Mandar no WhatsApp** (principal, abre `wa.me` com o convite), **Copiar link**, **QR para as mesas**. O presente fica abaixo dos botões.

**Painel com zero convidados.** O primeiro cartão mostra um passo só, conforme a data:

| Quando | Título | Botão |
|---|---|---|
| Mais de 3 dias antes | Mande o convite no grupo da festa | Mandar no WhatsApp |
| 2 ou 3 dias antes | Faltam N dias | Mandar no WhatsApp |
| Véspera | Amanhã é o grande dia! | Imprimir o QR |
| Durante | A festa começou! | Mostrar o QR |

O cartão some no primeiro convidado. A oferta de plano só aparece depois dele, a não ser que a pessoa abra a tela de plano.

**WhatsApp do anfitrião.** Só 2 dos 52 eventos são de anfitriões com cadastro de WhatsApp. A pergunta passa a dizer o dia: "Quer um lembrete na véspera, sexta, 14 de março?". Evento de hoje não mostra essa pergunta. Consentimento, SAIR e ritmo de envio não mudam.

## 5. Compra

- Nenhuma tela promete cartão enquanto `validapay_card` está desligada. Ligou no Master, o texto volta sozinho.
- "Os dados do cartão não passam pelo Revela" só aparece com o cartão disponível.
- Com desconto, o pagamento mostra o preço cheio riscado, o preço final e até quando vale. O número vem da cotação.
- "Quem chegar depois vê 'câmera lotada'" vira "No grátis cabem 10 convidados.", porque há uma folga configurável e a frase atual pode ser falsa.

## 6. Funil no Master

Por semana de criação do evento, os mesmos eventos em todas as colunas:

criado → convite enviado → 1º convidado → 10 convidados → viu os planos → abriu o pagamento → pagou

- Número e porcentagem sobre "criado". Testes e equipe fora.
- Abaixo: vendas por plano e receita líquida (pago menos taxa e estorno; sem taxa informada, "taxa não informada").
- Menos de 25 vendas em um plano: "Poucas vendas para comparar (N de 25)".
- "Convite enviado" significa que tocou no botão. O app não sabe se a mensagem foi mandada.

## 7. Regra de decisão

1. Preço, planos, ofertas e popup ficam como estão até 25 vendas pagas.
2. Antes disso só se corrige erro ou promessa falsa.
3. Depois, compara-se receita líquida por evento criado, não a quantidade de vendas. Uma venda de R$ 29,90 vale três de R$ 9,90.
4. Um teste por vez, 25 vendas em cada lado. Senão, a resposta é "esperar".
5. Toda decisão entra em `docs/decisoes-de-preco.md`: data, mudança, motivo, número antes, número depois, veredito.

No ritmo atual (6 a 7 eventos por semana), descobrir se a venda foi de 5% para 10% pediria 432 eventos por lado, mais de dois anos. Por isso a ordem é convidado primeiro, preço depois.
