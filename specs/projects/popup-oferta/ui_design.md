---
status: complete
---

# Desenho

Referência visual: https://claude.ai/artifact/5wLVC2NffxzMwBgd3BT2Qb. Regras de cor, letra e botão: `DESIGN.md`.

## Celular, 390 × 844                 Computador, 480 px no centro

```
│ (resumo do pagamento)  │           ┌──────────────────────────────┐
┌────────── ── ─────────┐            │ [mascote] ( Espera aí! )   X │
│ [mascote] (Espera aí!) X│          │ Por mais R$ 10,              │
│ Por mais R$ 10,        │           │ cabem 150 convidados         │
│ cabem 150 convidados   │           │ [foto][foto][foto]           │
│ [foto][foto][foto]     │           │ (v) (v) (v)                  │
│ (v) 100 a mais         │           │ Até 50: 9,90  Até 150: 19,90 │
│ (v) até 5.400 fotos    │           │ [ Quero 150 por R$ 19,90   ] │
│ (v) depois, R$ 20      │           │ [ Fico com 50 por R$ 9,90  ] │
│ 50: 9,90   150: 19,90  │           └──────────────────────────────┘
│ Presente até sáb, 26/12│
│ [Quero 150 por R$ 19,90]│ <- fixos embaixo
│ [Fico com 50 R$ 9,90   ]│
└────────────────────────┘
```

## Medidas e cores

- Base: a folha que o app já usa (`Sheet`), com canto de 28 px, fundo `--surface-1` e o tema do aparelho.
- Mascote `landing-oi`, 72 px, com o balão ao lado. Decorativa para leitor de tela; "Espera aí!" é lido antes do título.
- Título em Dela, 25 px (21 px em telas de até 340 px).
- Fotos: três cópias quadradas com margem e `--shadow-print`, a do meio reta e as outras com 3 graus. Vêm das fotos de exemplo do site, conforme a câmera ou o tipo do evento. São decorativas e nunca se apresentam como fotos da festa da pessoa.
- Itens: círculo `--guardado` com o visto em tinta.
- Preço novo em 700; o antigo riscado, com "de R$ 29,90 por" escondido para leitor de tela.
- Botão 1 em tinta, 56 px. Botão 2 com contorno, mesma largura, 48 px. X com alvo de 44 px.
- O botão 2 é legível e do mesmo tamanho de letra do 1. Nada de "Não, prefiro perder a oferta".

## Comportamento

- O foco começa no X, para um Enter sem querer não trocar de plano, e fica dentro da folha até fechar.
- Entrada e saída são as da folha. Com menos movimento, só aparece.
- Botões sempre visíveis, com o meio rolando em tela baixa. De 320 a 1440 px sem rolagem lateral; letra a 200% sem corte.
- Enquanto troca de plano: "Abrindo pagamento…", os dois botões travados.
- As fotos têm espaço reservado. Se não carregarem, a fileira inteira some.
- Sem emoji, sem etiqueta em maiúsculas, sem contador.

## Master, Configurações, Recursos

```
Popup de oferta                                          ( o)
Chave popup_oferta. Mostra "Espera aí!" a quem escolheu 50 e a quem encheu o grátis.
Apareceu 12 vezes em 30 dias. 4 quiseram 150. 3 pagaram 150, 6 pagaram algum plano.
```

Sem nenhum caso: "Ainda não apareceu para ninguém nos últimos 30 dias."
