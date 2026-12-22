---
status: complete
---

# Anfitrião

## Escopo

`/criar`, `/entrar`, `/eventos`, `/painel`, `/conta`; `painel-fases.css`, `painel-frame.css`, `painel-scope.css`, `funil.css`, `login-wa.css`, `smart-album.css`, `carousel.css`; telas `Anfitriao*`, `Camera-*` do assistente, `Painel*`, `Pagamento*`, `Revelados*`.

## Mudanças

| Área | Mudança |
|---|---|
| Entrada | fundo claro; botão do Google sem alteração; campo de código em destaque quando vem de `#codigo` |
| Assistente | progresso em tinta; cartões de ocasião em superfície 2; câmera 3D sobre superfície 2; prévia do nome mantém as cores da embalagem |
| Eventos | etiqueta de fase no cartão; barra de abas no tema |
| Painel por fases | nomes "Preparar", "Festa", "Filme", "Revelado"; sem revelação, "Preparar", "Festa", "Depois" como hoje; bloco principal com `--fase`; trilho com a etapa atual em tinta |
| Plano | cartão atual em `--acao-suave`; preço sem quebra; sem selo de "mais popular" novo |
| Pagamento | só cores e letras. Nenhuma mudança em `features/payments`, 3DS, Pix ou nos campos do provedor |
| QR e A5 | prévia sobre branco nos dois temas |
| Excluir | botão cheio de erro só na confirmação |

`PainelFases.tsx` ainda diz "12 meses" num exemplo e nos dados fictícios de Downloads e Termos. A regra real é 90 dias (`domain/retention.ts`): corrigir os exemplos.

## Tema

Conferir em claro e escuro: iframe do 3DS, teclado de código, calendário, seletor de hora nativo (`color-scheme`), QR e gráficos.

## Testes

- Existentes: `wizard-*`, `revela-wizard`, `nome-previa`, `painel-*`, `plano*`, `pagamento-mobile`, `validapay-local`, `qr-*`, `eventos-rolagem`, `session`.
- `marca-tema.spec.ts` (novo): com `colorScheme` claro e escuro, fundo, `theme-color` e campos acompanham; troca com a página aberta também.
- `marca-precos.spec.ts` (novo): "R$ 189,90" em uma linha a 320 px.
