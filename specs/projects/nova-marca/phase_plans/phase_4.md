---
status: complete
---

# Fase 4: Anfitrião, claro e escuro

## O que faz

Leva a marca às telas de quem faz a festa: a cor passa a dizer a fase do evento, os vazios e desalinhos apontados na revisão somem e as telas valem nos dois temas do aparelho. Nenhuma regra, rota, preço ou passo de pagamento muda.

## Passos

1. **Fase** (`components/revela/FaseTag.tsx`): `faseDe(event, now)` devolve "guardada" ou "revelada" por `isRevealed`; `FaseTag` é a etiqueta com ícone e palavra. `PainelShell` grava `data-fase` no quadro e no pagamento; `/eventos` grava em cada cartão. Evento sem revelação é sempre "revelada", com o texto "Fotos na hora".
2. **Painel por fases** (`PainelFases`, `PhaseRail`, `NextStep`, `painel-fases.css`, `app/painel/[id]/page.tsx`): bloco principal no topo com ícone, palavra, número em uma linha e o trilho dentro, em tinta; próximo passo em cartão com ícone, sem borda lateral, e o único botão cheio; atalhos em cartão. "Laboratório" vira "Filme". Os textos do bloco saem para `features/admin/bloco-principal.ts`, com teste.
3. **Eventos** (`AnfitriaoInicio`, `app/eventos`): câmera grande sem a borda vazia do arquivo, etiqueta de fase no cartão, nas câmeras da prateleira e nas festas em que a pessoa entrou; prateleira vazia não mostra título; tela sem eventos ganha a câmera 3D.
4. **Entrada** (`ConvidadoCodigo`, `app/entrar`): campo em destaque quando chega por `#codigo`; câmera 3D no espaço livre.
5. **Assistente**: "filme" no lugar de "laboratório"; "Revela" em laranja na linha do tempo, com ícone; câmera sobre superfície 2.
6. **Plano e pagamento**, só aparência: plano atual em `--acao-suave`; preço do resumo alinhado e em uma linha; recusa sem foto azul, com cartão neutro e carimbo; 3DS sem bloco vazio atrás, como tela inteira; ícone do botão de acordo com o texto.
7. **Excluir** (evento e conta): tela inteira no lugar da folha com fundo vazio.
8. **Dados de exemplo**: 90 dias no lugar de 12 meses em Downloads, Termos e painel. Os 12 meses da selfie ficam: são outra regra.
9. **Tema**: calendário, hora, 3DS, QR e A5 conferidos em claro e escuro.

CSS novo em `styles/anfitriao.css`; nos arquivos compartilhados, só o indispensável.

## Testes

- `FaseTag.test.tsx`: cor sempre com ícone e palavra; sem revelação nunca é "guardada".
- `bloco-principal.test.ts`: texto e número por fase, com e sem revelação.
- `PainelFases.test.tsx`: nomes das fases, etapa atual, um só botão cheio, sem "laboratório" nem "12 meses".
- `PagamentoFalhou.test.tsx`: sem foto guardada; ícone segue o texto do botão.
- `eventos.test.tsx` e `entrar`: etiqueta, prateleira vazia e destaque por `#codigo`.
- `marca-tema.spec.ts`: claro e escuro, barra do navegador, campos e troca com a página aberta.
- `marca-precos.spec.ts`: "R$ 189,90" em uma linha a 320 px.
- As duas novas entram no comando da marca em `ci.yml`; os testes do anfitrião existentes continuam sem afrouxar.
