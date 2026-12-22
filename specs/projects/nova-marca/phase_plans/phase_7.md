---
status: complete
---

# Fase 7: Limpeza dos nomes antigos, documentação e QA completo

## O que faz

Apaga o que só existia para a migração, percorre o aceite da especificação no app de verdade e corrige o que ainda parecer inacabado. Ao fim, o teste de proibidos deixa de ser uma contagem que diminui e vira uma lista fechada.

## Passos

1. **Tokens**: saem os apelidos `--revela*`, `--champanhe`, os `--wrap-*` e demais tokens sem uso. O que usava champanhe passa a texto secundário ou a revelado, conforme o papel.
2. **Código morto**: regras de CSS cuja classe não aparece em nenhuma tela, componentes sem importador, letras antigas. Ferramentas que reintroduziriam o nome antigo (`css-from-reference.py`) saem junto se nada as usa.
3. **Imagens**: sai de `web/public` o que nada cita. Ficam as que um link, e-mail, convite ou aviso já enviado pode pedir: `og/`, `pwa/`, `opengraph-image.jpg`.
4. **Texto**: "laboratório" some de tudo que se lê; nome de arquivo e de rota interna fica.
5. **Aceite**: seção 7 item a item; seção 4 "No app"; seção 5 caso a caso.
6. **Jornadas**: criar, entrar, fotografar, revelar, álbum, painel, pagar (simulado) e excluir, a 390 px, convidado no escuro e anfitrião nos dois temas. Concordância de número, etiqueta, palavra solta, cor de fase e tela vazia corrigidas na origem.
7. **Medição**: build de produção e `medir-landing.mjs`. Orçamento: LCP até 2,5 s, CLS até 0,1, script inicial até 278,6 KB.
8. **Roteiro dos aparelhos**: `roteiro_aparelhos.md`.

## Testes

- `tokens-proibidos.test.ts`: lista fechada do que é permitido e por quê; apelido, `--k-`, champanhe e grão em zero, sem lista.
- `tokens-uso.test.ts`: todo token de `tokens.css` tem uso; todo `var(--x)` sem reserva tem definição.
- `texto-visivel.test.ts`: "laboratório" não aparece em texto de tela.
- `marca-bordas.spec.ts`: sem `:has()`, sem WebGL, economia de dados, movimento reduzido, nome com emoji e latim estendido, alvos de 44 px.
- Unidade dos textos com número (0, 1 e muitos) onde a jornada mostrar erro.
- Todas as configurações de e2e da CI e as de fora da CI que passavam na base.
