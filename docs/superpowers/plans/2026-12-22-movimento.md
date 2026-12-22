# Movimento no site, no app e no Master

**Objetivo:** doze mudanças de movimento aprovadas em 22/12/2026, que ligam telas hoje trocadas por corte seco. Nenhuma mexe em dados.

**Como:** View Transitions (`<ViewTransition>` do React nas rotas, `withTransition` nas trocas de estado) para o que é "a mesma coisa em outro lugar"; Web Animations para as cenas do site. Tudo que é novo em CSS mora em `web/src/styles/movimento.css` (e `landing.css` para o site). `revela-motion.css` não muda.

**Vale para todas:** com "reduzir movimento" a tela fica parada e completa; a navegação nunca espera a animação; azul é foto guardada, laranja é revelada; nada em laço; só tokens; sem animação o conteúdo é o mesmo.

| # | Mudança | Onde | Prova |
|---|---------|------|-------|
| 1 | No celular a câmera de teste cabe na primeira tela; tocar na foto dispara | `nova/Topo.tsx`, `DemoFilme.tsx`, `landing.css` | e2e: visor inteiro dentro da tela em 390x844, 390x664 e 360x640; toque na foto gasta uma pose, arrasto não |
| 2 | "Da mesa ao álbum" é uma cena: QR, celular, foto, a mesma foto cai revelada | `nova/Festa.tsx`, `nova/cena-festa.ts` | e2e: estado final igual ao parado; reduzido nunca esconde |
| 3 | A demonstração tira a primeira foto sozinha, uma vez, e para no primeiro toque | `nova/useDemoSozinha.ts` | vitest |
| 4 | Dígitos do preço rolam e o cartão novo entra | `nova/Calculadora.tsx`, `nova/rolar-preco.ts` | vitest e e2e |
| 5 | A mascote escolhida segue até a criação | `lib/motion/voo-mascote.ts`, `nova/Turma.tsx`, assistente | vitest e e2e |
| 6 | Da embalagem ao nome, a câmera aproxima até o rótulo; voltar desfaz | `WizardSheet.tsx`, `CameraNome.tsx`, `wizard.tsx` | vitest e e2e |
| 7 | A linha tocada no painel vira o título; voltar cai na mesma linha | `PainelFases.tsx`, `PainelFrame.tsx`, `PainelShell.tsx` | vitest e e2e |
| 8 | Número do bloco azul rola | `PainelFases.tsx` | vitest |
| 9 | Confete atrás do texto | `CameraPronta.tsx`, `PagamentoAprovado.tsx` | captura |
| 10 | As fotos da revelação viram as primeiras da lista | `RevealIntro`, `FeedRevelou`, `RevealedFeed` | vitest e e2e |
| 11 | O gráfico do Master responde sem recarregar | `MasterVisaoAtividade.tsx` e peça de cliente | vitest |
| 12 | A linha da tabela vira o título da ficha; voltar mantém filtro e posição | `master/ficha.tsx`, listas e fichas | vitest |

**O que pode dar errado:** navegador sem View Transitions (troca na hora); toque durante a transição (a camada não recebe toque); voltar pelo navegador; destino que ainda carrega; aba escondida no meio da cena.
