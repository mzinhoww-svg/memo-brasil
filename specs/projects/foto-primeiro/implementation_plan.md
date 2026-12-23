---
status: complete
---

# Plano de implementação

Fases 1 a 5 ficam no PR 89, um commit por fase, para dar para desfazer uma sem mexer nas outras. A fase 6 é outro PR. Nada é juntado sem o ok do Mazinho.

- [x] Fase 1: Avisos sobre a revelação (functional 1). Pode ir ao ar sozinha, se ele quiser os erros corrigidos antes
- [x] Fase 2: Festa do convidado (functional 2)
- [x] Fase 3: Painel com as últimas fotos (functional 3)
- [x] Fase 4: Câmera com o nome, voo e saída do 3D (functional 4)
- [x] Fase 5: Topo no celular e preços (functional 5 e 6), mais a conferência geral
- [x] Fase 6: R$ 9,90 sem contador (functional 7), no branch `claude/foto-primeiro-preco`. Muda preço público e banco: escrito, **não aplicado**. Ordem para publicar: migração, web, função `funnel-lead`

## Cada fase termina com

Tipos, lint e vitest verdes; testes de navegador da área; axe nas telas mexidas; revisão de código contra esta spec; captura em 390 e 1440, comparada com a página de antes e depois.

## Conferência geral (fase 5)

- `layout-e2e`, `ux-browser` e `web` verdes na CI.
- De 320 a 1440 px sem rolagem lateral; claro, escuro, menos movimento e letra a 200%.
- Endereço de prévia da Vercel para ele ver no próprio celular antes de juntar.

## Voltar atrás

Fases 1 a 5: reverter o commit da fase, ou promover na Vercel a publicação anterior. Fase 6: reverter a web e a função, depois migração com `offer_only = true` e a cotação anterior.

## Fica para depois

Trocar as fotos geradas por IA da home por fotos de festas reais, com autorização. Teste em iPhone e Android reais (`nova-marca/roteiro_aparelhos.md`).
