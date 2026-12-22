---
status: complete
---

# Fase 5: Landing e páginas do site

## O que faz

Leva o protótipo aprovado da landing para a home, com o conteúdo comercial das fontes reais, e dá o mesmo acabamento às páginas do site e às telas de não encontrada e erro.

## Passos

1. `three@0.188` pelo npm. `features/marketing/nova/turma3d.ts` recebe a cena do protótipo (só a forma câmera), com a licença MIT do estilo Mongarde no cabeçalho. Importado com `import()` por `Turma.tsx` quando a seção chega a 600 px; sem WebGL2, com economia de dados ou movimento reduzido fica a imagem.
2. Imagens em `public/revela/demo/landing-<festa>-<n>-{480,960}.webp` e `public/revela/turma/landing-*.webp`.
3. `demo-cenas.ts` (dados), `demo-estado.ts` (`reduzir(estado, acao)`) e `DemoFilme.tsx`. Foto guardada é quadro azul com cadeado, não negativo (especificação, seção 1, regra 8).
4. `Topo.tsx`: barra, promessa, avisos, ações e demo. `HomeHero` continua dono da sessão e dos avisos e passa tudo por propriedades. `Main` vira o mesmo topo com os dados do desenho.
5. `Tier` ganha `maxGuests`. `Planos.tsx` monta as faixas com `loadPublicTiers()`, a oferta de `offer-terms.ts` e o contato de vendas; `Calculadora.tsx` escolhe pelo número de convidados.
6. `Festa.tsx`, `Duvidas.tsx`, `Fim.tsx` e o rodapé laranja. O botão fixo some quando o fim da página entra na tela.
7. `landing.css` refeito com classes `nv-`, só tokens. Sai o vídeo da abertura (`Abertura.tsx`, arquivos e CSS); `.sobre-video` vira `.sobre-tinta`.
8. `/precos`, `/ajuda`, `/termos`, `/privacidade`, `/email/sair` e `/oferta` com a moldura do site em `site.css`; `/exemplo` com corpo grafite; `not-found.tsx`, `error.tsx` e `global-error.tsx` com mascote.
9. `/criar?embalagem=<id>`: "Usar esta" abre o assistente com a embalagem escolhida.

## Testes

- `demo-estado.test.ts`: quatro poses, disparo a mais ignorado, revelar só com o filme cheio, trocar de festa zera.
- `Planos.test.tsx`: preço e link de cada faixa vêm dos níveis recebidos; a oferta leva os UTMs; número de convidados escolhe a faixa certa.
- `Landing.test.tsx`: títulos novos, FAQ, JSON-LD e oferta.
- `marca-landing.spec.ts`: quatro poses, revelar, filme novo, trocar festa, teclado, h1 constante, frase legal, nenhum pedido externo, sem WebGL fica a imagem, 3D só ao chegar perto, botão fixo fora do rodapé.
