---
status: complete
---

# Landing e páginas do site

## Escopo

`features/home/HomeHero.tsx`, `revela/screens/Main.tsx`, `features/marketing/*`, `landing.css`; `/precos`, `/oferta`, `/ajuda`, `/exemplo`, termos e privacidade.

## Peças

```
features/marketing/nova/
  Topo.tsx          servidor: título fixo, frase, CTA, frase legal
  DemoFilme.tsx     cliente: 4 festas, 4 poses cada, revelar, novo filme
  demo-cenas.ts     eventos e fotos da demo
  Turma.tsx         cliente: imagem estática, 3D sob demanda
  turma3d.ts        three + cena, importado com import()
  Festa.tsx, Planos.tsx, Duvidas.tsx   servidor
```

- `Topo` recebe os avisos e estados que `HomeHero` já trata (seção 4 da especificação funcional).
- `Planos` recebe `loadPublicTiers()`; nenhum preço escrito no componente. Os valores do protótipo são ilustrativos.
- O h1 não muda. A troca visual do título na demo fica em outro elemento com `aria-hidden`.

## Demo

```ts
type Cena = { id: string; foto: string; alt: string; y: number };
type EventoDemo = { id: string; nome: string; frase: string; cenas: [Cena, Cena, Cena, Cena] };
```

Estado: `{ evento, poses: Cena[], fase: "guardada" | "revelada" }`. Trocar de festa começa um filme novo, muda a mascote e a palavra da frase ("do seu casamento", "da sua formatura"). Depois de cada disparo o visor vira para a próxima cena (0,38 s) e treme de leve por 4 s, como câmera na mão. Ao revelar, as quatro fotos caem como cópias de papel. Com movimento reduzido, nada disso se move. Disparo ignorado se passaram menos de 400 ms do anterior. Nada é enviado, e a câmera do aparelho não abre.

As 16 fotos da demo foram geradas por IA (1,1 MB no total em 960 × 720). Baixar só as quatro da festa escolhida. Trocar por fotos reais, com autorização de quem aparece, quando houver. Nunca apresentá-las como depoimento ou festa de cliente.

## 3D

- `npm i three@0.188.0`. O protótipo usou 0.180: conferir `turma.js` com a versão nova antes de portar.
- Medido com a cena do protótipo: 556 KB, **144,5 KB** comprimido. Só baixa quando a seção chega a 600 px da tela.
- Não baixa com `saveData`, movimento reduzido ou sem WebGL2. Para de desenhar fora da tela e em aba oculta.
- `next.config.ts` não muda: a CSP continua só com o próprio domínio.

## Orçamento

LCP até 2,5 s e CLS até 0,1 em celular simulado. Script inicial não pode crescer mais que 15 KB comprimidos sobre a landing atual. Fotos em WebP ou AVIF, 480 e 960 px, com medidas declaradas; só a primeira carrega com prioridade.

## Testes

- Existentes: `home-marca`, `home-exemplo`, `public-surface`, `produto*`, `Landing.test.tsx`, `PrecosView.test.tsx`, `seo.test.ts`.
- `marca-landing.spec.ts` (novo): 4 poses, revelar, novo filme, trocar evento, teclado; h1 constante; frase legal visível; nenhum pedido a domínio externo; sem WebGL fica a imagem.
