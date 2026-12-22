---
status: complete
---

# Fase 3: Convidado e momento da revelação

## O que faz

O convidado vê a fase em toda tela: azul com cadeado enquanto o filme está guardado, laranja com ícone de foto depois. A passagem de uma para a outra vira o momento da marca, em 1,6 s. "Laboratório" vira "filme" em tudo que o convidado lê. Nenhuma foto guardada é desenhada nem pedida antes da hora.

## Passos

1. **Fase no evento**: `EventTheme` recebe `fase` e grava `data-fase` ao lado de `data-wrap`. `faseDe(status)` em `domain/reveal.ts` decide: só `pendente` é guardada; evento sem revelação nasce revelado. O layout do convidado segura a troca até o fim da animação; convite usa a mesma função.
2. **Etiqueta de fase** (`revela/convidado/EtiquetaFase.tsx`): campo na cor da fase, tinta por cima, cadeado e "No filme" ou foto e "Reveladas". Entra em Festa e Fotos.
3. **Festa guardada**: cartão azul cheio com a quantidade em Dela, convidados e mascote; contagem; cartão das poses com um quadro por pose (azul com cadeado na usada, vazio na livre).
4. **Quadro guardado** (`CvPrint locked/veiled`): azul liso, cadeado, pose e hora em tinta. Círculos lisos em posições alternadas quebram a repetição. A virada do feed deixa de borrar a foto: o azul some por cima dela.
5. **Barra**: aba atual em papel com tinta, obturador na cor da fase; símbolo no cabeçalho.
6. **Câmera**: corpo grafite em toda embalagem, obturador da fase com aro de papel, cadeado na pilha do filme.
7. **Mascotes**: quatro imagens em `public/revela/turma/` geradas do protótipo, usadas em vazio, espera e revelação.
8. **Telas**: fim do filme, laboratório, minhas poses, carregando, fotos vazias, denúncia sem vão.
9. **Revelação**: `revealMoment` vira a sequência azul, varredura laranja, foto por opacidade e confete. "Pular" e Esc encerram; movimento reduzido usa 200 ms de opacidade. Aviso falado no fim. `RevealedFeed` mantém o controle de uma vez.
10. **Folha de comentários e denúncia**: foco entra, Tab fica dentro, Esc fecha, foco volta.
11. **Texto**: "laboratório" e "feed" saem das telas do convidado e dos testes que os citam.

CSS novo em `styles/convidado-fase.css`; as folhas compartilhadas não mudam. Textos do anfitrião (painel, assistente) ficam para a fase 4.

## Testes

- `EventTheme` e `faseDe`: sem revelação, pendente e revelada.
- `FeedRevelou`: aviso falado e `onTurn` só no fim; "Pular" encerra na hora; movimento reduzido em 200 ms.
- `CommentsOverlay`: foco dentro, Esc fecha, foco volta.
- `CvPrint` guardado ou velado não monta `<img>` antes da hora.
- `marca-guardada.spec.ts`: antes da revelação nenhum pedido de foto do álbum e nenhum `<img>` nos quadros guardados.
- `marca-fase.spec.ts`: `data-fase` e etiqueta antes e depois, evento sem revelação, anúncio em `aria-live`.
- `marca-contraste`, `marca-layout` e os e2e do convidado sem afrouxar.
