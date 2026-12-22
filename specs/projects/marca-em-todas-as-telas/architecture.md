---
status: complete
---

# Arquitetura

- Sem migração e sem Edge Function. Tudo em `web/`.
- `CamPelucia` usa `public/revela/turma/landing-<embalagem>.webp`. `CameraStage`, `CamRecorte`, `Cam3D` passam a desenhá-la, o que troca as telas de uma vez; os nomes ficam para não mexer em 20 chamadas.
- As imagens metálicas continuam em `public/` até 22/03/2027, pela regra de aparelhos com versão antiga (`VERSAO_ANTERIOR` em `pecas.test.ts`).
- `ScreenSkeleton`, `PainelBodySkeleton`, `Skeleton` e `CvSkeleton` viram invólucros de `Espera`. Assim os 50 `loading.tsx` mudam sem edição um a um. O texto que era só para leitor de tela passa a aparecer.
- Oferta: `WelcomeOffer` aponta para `/painel/<id>/checkout-validapay?plano=ate150&de=presente` quando `validapayCheckoutEnabled()`; sem ele, `/plano`. `ValidaPayCheckout` recebe `backHref`. O valor continua vindo da cotação do servidor.
- Placa: desenho em `<canvas>` a partir do mesmo modelo da prévia (`placa.ts`), 1748 × 2480 px, letras já carregadas pela página (`document.fonts`). Texto em `localStorage`, chave `revela:placa:<evento>`, com `try/catch`.
- Testes: vitest das peças; `marca-*.spec.ts` para contraste e sobra lateral; capturas novas comparadas lado a lado com as de 22/12.

## Riscos

| Risco | Cuidado |
|---|---|
| Espera piscar em carregamento rápido | aparece com 150 ms de atraso |
| Troca de imagem quebrar capturas ou testes de alt | manter o `alt` atual |
| Placa sair com letra errada | esperar `document.fonts.load` antes de desenhar |
