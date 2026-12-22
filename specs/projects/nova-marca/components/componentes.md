---
status: complete
---

# Componentes compartilhados

## Escopo

`revela.css`, `revela2.css`, `sheet-revela.css`, `globals.css`, `components/revela/*`. As telas só recebem o resultado.

## Trabalho

1. **Botões.** Primário, secundário, texto, destrutivo e revelar. Sem brilho interno nem sombra colorida. `rv-btn--paper` (5 usos) vira secundário.
2. **Campos.** Contorno `--contorno`, foco externo de 3 px, erro com ícone. `.otp` igual.
3. **Seleção.** Todo selecionado ganha visto, além da inversão de cor.
4. **Folhas e portais.** Fundo por token. `.sheet-scr` deixa de ser marrom. `MasterModal` e `painel-ui` herdam o tema por `html:has()`.
5. **Barra de abas.** `--nav-glass` vira `--surface-1` sólido. Saem os `backdrop-filter`.
6. **Contador.** `.rv-counter` sem visor de LED. O texto "restantes" deixa de ter largura fixa de 54 px, que o cortava.
7. **Grão.** Remover as 69 camadas `.grain` e a regra. O grão do filme nas fotos é outro código e fica.
8. **Tons avulsos.** Os 122 `--k-*` viram token ou somem. Cartões de ocasião e corpo da câmera usam superfície 2.
9. **Degradês.** Ficam só os que protegem texto sobre foto (`--shade*`).
10. **Etiquetas em caixa alta** (18): viram texto normal ou saem.

## Quebras achadas no ensaio

| Tela | Problema |
|---|---|
| Camera-nome | texto a 1,37:1 e 1,94:1 sobre faixa marrom |
| Camera-poses | 1,89:1 e 2,41:1 sobre visor escuro |
| Pagamento-3ds, Painel-excluir, Apoio-excluir-conta | 1,01:1, texto escuro sobre fundo escuro |
| Anfitriao-inicio, Revelados-galeria, Voce | 1,09:1 e 2,17:1: barra de abas escura no tema claro |
| Painel-convites | 2,09:1 e 3,04:1 em item apagado |
| Convidado-programacao | 2,67:1 |
| Feed-comentarios, Feed-denunciar | 2,31:1 e 3,07:1 |
| Feed-email | 2,04:1 e 2,5:1 sobre papel creme |

Cada linha é um caso obrigatório do teste de contraste.

## Testes

- `marca-contraste.spec.ts`: matriz de telas nos temas que cada uma usa.
- `marca-layout.spec.ts`: 320, 390, 768 e 1440 px, sem rolagem horizontal; texto a 200% sem corte.
- `revela-a11y.spec.ts`, `sheet-layout.spec.ts`: sem alteração.
