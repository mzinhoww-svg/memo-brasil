---
status: complete
---

# Desenho

Referência visual: as telas "depois" em https://claude.ai/artifact/WQMvko5P47q69oNQ1ZsMEQ. Regras de cor, letra e botão: `DESIGN.md`. Azul é guardada, laranja é revelada, sempre com ícone e palavra.

## Festa, 390 × 844

```
Sáb · ao vivo
Casamento Ana & Leo
[revelada] desde 8h
(!) O jantar sai às 21h.
16 fotos de 5 pessoas     [lista][grade]
(Todas) (Bia) (Caio) (Duda) (Edu) >
┌──────────────────────────────┐ <= 450 px
│            foto               │
```

## Painel, 390 × 844                Painel, 1440

```
┌ cor da fase ───────────┐     ┌ menu ┐ ┌ número ──────┐ ┌ próximo ─────┐
│ 128 fotos              │     │      │ │ 128 fotos    │ │ Baixe o álbum│
│ o———o———●———o          │     │      │ │ o——o——●——o   │ │ [ Abrir ]    │
└────────────────────────┘     │      │ └──────────────┘ └──────────────┘
[ próximo passo          ]     │      │ Últimas fotos           Ver todas
Últimas fotos    Ver todas     │      │ [ ][ ][ ][ ]
[ ][ ][ ][ ]                   │      │ [ ][ ][ ][ ]
lista de áreas                 └──────┘
```

Antes da revelação: `No filme`, e cada quadro é azul com cadeado.

## Câmera com o nome

```
celular                          computador
Escolha quem vai à sua festa.    ┌ título ────────┐ ┌ foto foto ───────┐
┌ fotos + câmera + placa ┐       │ [c][a][n][f]   │ │   (câmera)       │
└────────────────────────┘       │ Nome da festa  │ │  [ Ana & Leo ]   │
[c][a][n][f]                     │ [____________] │ │        foto      │
Nome da festa [________]         │ [Usar esta]    │ └──────────────────┘
[ Usar esta câmera     ]         └────────────────┘
```

- Câmera escolhida: contorno **e** `aria-pressed`, nunca só cor.
- A troca de câmera não muda a altura da seção.
- A ordem do teclado segue a ordem da tela no celular e no computador.
- A placa é decorativa para leitor de tela: o campo já diz o que foi digitado. Sem anúncio a cada letra.

## Acessibilidade

Alvos de 44 px, contraste AA medido em pixel (`marca-contraste`), foco visível, sem rolagem lateral de 320 a 1440 px, letra em 200% sem corte.
