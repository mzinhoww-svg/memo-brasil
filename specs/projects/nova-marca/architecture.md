---
status: complete
---

# Arquitetura: nova marca

Detalhes por área em [`components/`](components/). Este arquivo fixa as decisões que valem para todas.

## 1. Situação hoje

- Cores em `web/src/styles/tokens.css`, protegidas por `no-hex.test.ts`. O conjunto `[data-theme="light"]` já existe, mas nenhuma rota do app o usa: `<html data-theme="dark">` é fixo.
- `var(--revela)` aparece 120 vezes em 36 arquivos e significa ação, seleção e marca ao mesmo tempo. Trocar só o valor deixaria tudo laranja antes da hora.
- 122 usos de tons marrons avulsos (`--k-*`), 108 deles em `revela2.css`.
- 69 camadas `.grain` sobre as telas, que também impedem medir contraste.
- Nenhum teste compara imagem ou cor.

## 2. Decisões

| Decisão | Escolha | Por quê |
|---|---|---|
| Estratégia | trocar tokens e migrar por significado, no lugar | mantém uma base só; um segundo conjunto de telas dobraria a manutenção |
| Chave de lançamento | nenhuma; a branch é a chave | duas marcas no mesmo CSS custam mais do que protegem; volta atrás é reverter o merge |
| Tema | `data-superficie` no layout de rota, lido por `html:has()` | cobre portais, fundo da rolagem e não pisca |
| Fase | `data-fase` no contêiner do evento, define `--fase*` | componente não decide cor |
| 3D da landing | `three` pelo npm, em arquivo próprio e carregado sob demanda | a CSP só aceita script do próprio domínio; o jsDelivr do protótipo seria bloqueado |
| Letras | `@fontsource/dela-gothic-one`, `@fontsource-variable/m-plus-2` | hospedagem própria, como hoje |

Sobre `/entrar` e `/conta`: mesma superfície do anfitrião.

## 3. Contrato dos tokens

```css
:root {                      /* escuro: padrão e reserva */ }
html:has([data-superficie="site"]) { /* claro */ color-scheme: light; }
@media not (prefers-color-scheme: dark) {
  html:has([data-superficie="anfitriao"]) { /* claro */ color-scheme: light; }
}
[data-fase="guardada"] { --fase: var(--guardado); --fase-texto: var(--guardado-texto); }
[data-fase="revelada"] { --fase: var(--revelado); --fase-texto: var(--revelado-texto); }
```

Os valores claros são escritos em dois blocos (não há como juntar um seletor dentro e outro fora de `@media`). Um teste garante que os dois são iguais.

`:has()` é relido quando o layout da rota muda, então a navegação no cliente troca o tema sem código. Só um `data-superficie` existe por vez; o teste de rotas confere.

```tsx
// web/src/components/revela/Superficie.tsx (server component)
export type TipoSuperficie = "site" | "anfitriao" | "convidado";
export function Superficie(props: { tipo: TipoSuperficie; children: React.ReactNode }): JSX.Element;
// <div data-superficie={tipo} style={{ display: "contents" }}>
```

Cada segmento ganha `layout.tsx` com `<Superficie>` e seu `viewport.themeColor` (no anfitrião, um par com `media`). Onde já existe layout, só envolve. A home usa o componente direto em `app/page.tsx`.

## 4. Classes de migração

Cada uso de `--revela*` cai em uma destas classes. A tabela completa está em [tokens.md](components/tokens.md).

| Classe | Token novo |
|---|---|
| ação | `--acao`, `--sobre-acao`, `--acao-suave` |
| seleção e progresso | `--selecao`, `--sobre-selecao` |
| fase | `--fase`, `--sobre-fase`, `--fase-texto` |
| guardada, sem depender da fase | `--guardado`, `--guardado-texto` |
| revelada, novidade | `--revelado`, `--revelado-texto` |
| foco | `--focus` |

Durante as fases 1 a 4, `--revela*` continua existindo como apelido de `--acao*`. Assim nada fica laranja por engano e a branch funciona em todo commit. A fase 7 apaga os apelidos e o teste passa a proibi-los.

## 5. Ordem de dependência

```
0 medição -> 1 fundação -> 2 componentes -> 3 convidado
                                         -> 4 anfitrião
                                         -> 5 landing
             3 + 4 + 5 -> 6 peças -> 7 limpeza e QA -> liberação
```

As fases 3, 4 e 5 não dependem uma da outra. Mexem em CSS diferente, menos `revela2.css`; por isso vão em sequência na mesma branch.

## 6. Erros e reservas

- Falha ao carregar o 3D: fica a imagem, sem mensagem. Registrar `console.warn` apenas em desenvolvimento.
- Falha de letra: `font-display: swap` com reserva do sistema e `size-adjust` calculado pelo `next/font`.
- `localStorage` indisponível: a revelação toca de novo; nunca bloqueia as fotos.

## 7. Testes

| Tipo | O que cobre | Onde |
|---|---|---|
| Vitest | paridade dos tokens claro/claro, contraste calculado, tokens proibidos, hex fora do lugar | `src/styles/*.test.ts` |
| Vitest | todo segmento de rota tem superfície | `src/app/superficie.test.ts` |
| Playwright | matriz de telas de `/dev/revela`, contraste em pixel, rolagem horizontal, texto a 200% | `e2e/marca-*.spec.ts`, `playwright.marca.config.ts` |
| Playwright | jornadas existentes, sem alteração além dos textos | já existem |
| Manual | iPhone e Android reais, claro e escuro, PWA instalado | roteiro na fase 7 |

**Base de comparação:** em 22/12/2026, no commit `77a08ec`, o Vitest passou com 223 arquivos e 1.745 testes. Tipos, lint, build e e2e **não** foram rodados neste planejamento; a fase 0 os registra antes de mudar qualquer coisa.

### Contraste em pixel

O axe não decide sobre foto, degradê e grão: no ensaio deixou 898 casos em aberto nas 74 telas. Sem a camada de grão caíram para 178, e surgiram 27 falhas reais em 13 telas. Os 178 restantes pedem medição:

1. Fotografar a tela em duas passadas: normal e com `color: transparent` em todo texto.
2. Para cada retângulo de texto (`Range.getClientRects`), amostrar o fundo na segunda passada.
3. Comparar a cor computada do texto com o percentil **desfavorável** (5% mais próximo dela) do fundo.
4. Falhar abaixo de 4,5:1, ou 3:1 para texto grande.

Ignorar `[aria-hidden]`, elementos desabilitados e texto dentro de foto do usuário.

## 8. Publicação e volta atrás

1. Tudo na branch `claude/project-thread-pe00op`, com PR em rascunho. A `main` é trazida para a branch no início de cada fase.
2. A Vercel pode gerar uma prévia da branch. **Antes de usar a prévia para criar eventos, conferir em qual banco ela escreve.** Até lá, teste só no modo local com `/dev/seed`.
3. Liberação do Mazinho com capturas lado a lado.
4. Conferir que não há evento ao vivo nem revelação marcada para as próximas horas. Preferir manhã de dia útil.
5. Merge. Conferir os dois projetos da Vercel, depois o roteiro de fumaça em produção.
6. **Volta atrás:** promover o deploy anterior na Vercel (imediato) e reverter o merge na `main`. Não há migração de banco, então nada precisa ser desfeito nos dados.

O e-mail da revelação é Edge Function e não sai com o merge. A função não está publicada de propósito; o novo modelo fica no repositório.
