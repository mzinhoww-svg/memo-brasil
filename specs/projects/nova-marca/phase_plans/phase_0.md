---
status: complete
---

# Fase 0: Medição

## O que faz

Registra a base antes de qualquer mudança visual e deixa prontos os medidores que as fases 1 a 7 usam. Nenhum código do app muda.

## Passos

1. `web/e2e/marca/telas.ts`: lista única das 74 telas de `/dev/revela` (fora o Master) mais a landing, com a superfície e os temas de cada uma. Quebra se o registro ganhar tela sem superfície.
2. `web/e2e/marca/contraste.ts`: medidor em pixel da seção 7 da arquitetura. `medirContraste(page)` devolve `medidas` e `semMedida`, com o motivo.
3. `web/e2e/marca/corte.ts`: rolagem horizontal, texto cortado e botão coberto. `marca-layout.spec.ts` lista os cobertos de propósito.
4. `web/playwright.marca.config.ts`: servidor do build existente, em paralelo, binário do Chromium por variável de ambiente.
5. Specs `marca-contraste`, `marca-layout` e `marca-capturas` (só com `MARCA_CAPTURAS`). Fora da CI até a fase 2.
6. `web/scripts/medir-landing.mjs`: LCP, CLS e script inicial em celular simulado. A fase 5 roda o mesmo.
7. Capturas de antes em `/mnt/project-files/revela-marca-nova/antes/`.

## Testes

- `marca-medidor.spec.ts`, contraste: acusa par ruim, texto da cor do fundo, esmaecido (cor, `opacity`, `filter`), sob véu ou degradê translúcido, fundo ruim só em parte, texto cortado abaixo da dobra e cartão de carrossel no meio da página; aceita par bom e texto grande a 3:1. Texto sem medida falha, salvo motivo da lista.
- `marca-medidor.spec.ts`, layout: acusa rolagem de lado (da página ou de área fora da lista de carrosséis), corte nos dois eixos e nos lados da janela, e botão coberto no centro ou na borda; reticências só perdoam o próprio eixo.

## Resultado da base (22/12/2026, código do app em `77a08ec`)

Só nesta fase o resultado mora aqui, como pede o plano.

| Verificação | Resultado |
|---|---|
| Tipos | passa, 16 s |
| Lint | 0 erros, 27 avisos, 30 s |
| Build | passa, 30 s |
| JS em `.next/static` | 4,2 MB, 1.336 KB com gzip por arquivo; CSS 227 KB |
| JS da primeira carga, com gzip | `/` 252 KB, `/criar` 266 KB, `/painel/[id]` 267 KB, `/e/[code]/agora` 317 KB |
| Vitest e e2e da CI (`ux`, `layout`, `validapay`) | passam na CI da base |

### Landing atual

`node scripts/medir-landing.mjs`, build público em modo local, 4G lento, processador 4x mais lento, mediana de 5 rodadas:

| LCP | CLS | CLS rolando | Script inicial | Script sem rolar | Tudo sem rolar |
|---|---|---|---|---|---|
| 1,34 s (o h1) | 0 | 0 | 263,6 KB | 298,1 KB | 1.084 KB |

Orçamento da fase 5: script inicial até 278,6 KB.

### E2E fora da CI, em modo local

187 passam, 3 falham e 49 são pulados (quase todos pedem Supabase ou Mercado Pago). Na primeira volta, com três processos, 6 falharam por disputa de máquina e passaram sozinhos: `a11y` (dia e noite), 3 de `flows` e `painel-mobile-layout` (abas).

Falhas que já existem:

- `public-surface`: 3 de 4. Procuram "Entrar com código", "Confirme o seu evento" e o grupo "Convidados", que não existem mais.
- `camera-fila` (3 disparos), `motion-moments` (disparo e virada do feed): só ao gravar o vídeo de prova, depois das conferências até ali. É o ffmpeg deste ambiente.

Não rodados: `audit-*`, `capture-screens`, `remote*` e `*prod-smoke`, que são auditoria, captura ou ambiente publicado.

### Contraste em pixel

122 medições em 75 telas (o site também a 1440 px); 39 falham, em 27 telas. A pior de cada uma:

| Tela | Razão | Texto |
|---|---|---|
| Pagamento-cartao | 1,33 | "R$ 189" âmbar sobre o cartão |
| Feed-comentarios | 1,34 | fundo apagado atrás da folha |
| Cadastro-perfil | 1,53 | data âmbar sobre papel |
| Convidado-camera, -consentimento, -flash, -permissao, Apoio-offline | 1,86 | "poses restantes" vaza do visor para o corpo da câmera |
| Convidado-laboratorio | 2,28 | "NO LABORATÓRIO" sob a sombra da cópia |
| Voce | 2,43 | inicial no avatar |
| Painel-convites | 2,45 | "Revogado", linha a 45% |
| Convidado-programacao | 2,67 | momentos passados a 45% |
| Pagamento-3ds, Painel-excluir, Feed-denunciar, Apoio-excluir-conta | 2,72 | título a 35% atrás da folha |
| Main | 2,75 | título sobre o balão, a 1440 px |
| landing | 2,83 | "Tenho um convite" sobre a foto |
| Convidado-entrar, Apoio-ajuda | 3,10 e 3,09 | texto de exemplo do campo |
| Revelados-galeria, Feed-revelou, Convidado-minhas | 3,36, 4,34 e 4,41 | data ou hora na cópia, sob sombra |
| Feed-email | 3,84 | remetente |
| Camera-publicar, Pagamento-trocar-plano | 3,98 | "10 convidados" no plano |
| Convidado-editar | sem medida | filtro "Vintage" nunca aparece |

Na landing a 390 px, "feito com Revela" também não tem medida: a barra fixa cobre o fim do rodapé.

### Layout

36 das 75 telas falham; 19 já em tamanho normal:

- Rolagem de lado a 320 px dentro da tela: Anfitriao-ajustes (6 px) e Convidado-entrar (18 px). A página em si não rola em nenhuma largura.
- Texto cortado: Convidado-editar (filtros, em todas as larguras); só a 320 × 640, Convidado-voce, Feed-email, Feed-retrospectiva, Revelados-album, Revelados-galeria e Apoio-precos.
- Landing a 320 e 390 px: a barra fixa cobre o contato do rodapé, e a página não rola além disso.
- Botão coberto numa borda: "Voltar" e "Próximo" (ou "Continuar") de sete passos do assistente (Camera-*), por `.sheet-body`, em todas as larguras; "Fechar" em Convidado-lotado; Feed-reacoes a 320 px.

A 200%, 34 telas cortam, cobrem ou rolam de lado, quase sempre porque `.scr` e `.rv-group` escondem a sobra sem rolar.

A moldura de `/dev/revela` corta telas que no app rolam. As do painel e o Feed-evento são medidos com a regra da rota real (lista em `web/e2e/marca/pagina.ts`).
