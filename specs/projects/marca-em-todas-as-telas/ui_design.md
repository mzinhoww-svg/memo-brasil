---
status: complete
---

# Desenho

Linha de qualidade: parece um rolo de filme de festa, e uma pessoa ocupada resolve com um polegar.

## Peças novas

| Peça | O que é | Onde |
|---|---|---|
| `CamPelucia` | pelúcia da embalagem do evento, com entrada e leve respiro | toda tela que mostrava a câmera metálica |
| `Espera` | pelúcia dormindo, título em Dela, "o que está acontecendo", tira de filme que avança quadro a quadro, aviso de demora e nova tentativa | todos os `loading.tsx` e esperas de tela |
| `EsperaBloco` | a mesma ideia em faixa, para dentro de abas já abertas | abas do painel |
| `Vazio` | mascote, frase, uma ação | listas vazias |
| `Placa` | placa de mesa em cor cheia, QR em bloco branco | QR, convite, passo 2 do assistente |
| `TopoAba` | bloco de topo da aba: número ou estado grande, uma frase, uma ação | abas do painel |

A tira de filme da espera é a única animação em laço, e só enquanto há espera.

## Fim do cadastro, 390 × 844

```
[símbolo revela]            [Ir para o painel >]
┌ azul ───────────────────────────────┐
│          (pelúcia festa)             │
│  A câmera de Festa de Aurimar        │
│  está pronta                         │
└──────────────────────────────────────┘
┌ papel ───────────────────────────────┐
│ Presente por criar a câmera          │
│ R$ 19,90   de R$ 29,90               │
│ 150 convidados em vez de 10.         │
│ Vale até sexta, 25/12, às 11:01.     │
│ [ Quero 150 convidados            ]  │
└──────────────────────────────────────┘
[ Compartilhar convite ]
[ QR para as mesas ] [ Administrar ]
```

## Assistente, 390 × 844

```
[<]  ▬▬▬▬▬▬▬▬▬──────────────  1 de 7
Escolha a embalagem
É a cara da câmera...
┌ cor da embalagem ───────────────────┐
│            (pelúcia grande)          │
└──────────────────────────────────────┘
[f] [c] [a] [n]   quatro pelúcias
[ Próximo                             ]
```

## QR para as mesas

```
  ┌ azul, em pé ──────┐
  │ Fotografe.         │   frase grande
  │ Mas não vale       │
  │ espiar.            │
  │ ▓▓ QR ▓▓           │
  │ Aponte a câmera... │   instrução
  │ Festa de Aurimar   │
  └────────────────────┘
(azul)(laranja)(papel)(tinta)
Frase da placa    [___________]
Sugestões         [ ][ ][ ]
Instrução         [___________]
[ Baixar a placa ]  [ Só o QR code ]
```

## Letras e cores

As de `nova-marca/ui_design.md`. Texto sobre azul e laranja só em tinta.
