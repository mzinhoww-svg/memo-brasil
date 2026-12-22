---
status: complete
---

# Revisão Apple da proposta

Artefato revisado: protótipos da landing e do app, mais o ensaio das cores e letras em 74 telas do repositório. As páginas do guia da Apple não estão neste ambiente. As citações abaixo nomeiam a página de memória e **não foram conferidas com o texto original**.

**Nota: precisa de trabalho antes; boa depois das correções.** A tese é forte e própria: a festa inteira é um filme que passa de negativo a positivo.

## Crítico

| O quê | Por quê | Correção | Situação |
|---|---|---|---|
| Fase só pela cor | Azul e laranja têm 1,07:1 entre si. Em cinza são iguais (Color › Inclusive color) | Cadeado ou foto + palavra em todo uso | regra na spec |
| Azul e laranja como texto ou barra fina no claro | 2,5 a 3,1:1 sobre névoa e papel (Accessibility › contrast) | Só como campo grande com tinta por cima. Barra e marcador em tinta | protótipo corrigido |
| Texto branco sobre azul ou laranja | 2,9:1 e 3,09:1 | Tinta sobre os dois: 6,73:1 e 6,32:1 | regra na spec |

## Alto

| O quê | Por quê | Correção | Situação |
|---|---|---|---|
| Obturador laranja antes da hora | Contradiz o significado do laranja (Color › One meaning) | Obturador azul. Laranja só na revelação | protótipo corrigido |
| Painel com aparência fixa | App deve respeitar claro e escuro do aparelho (Dark Mode) | Painel segue o aparelho; convidado fica escuro pelo ambiente da festa | na spec |
| Vermelho de erro perto do laranja | Erro parecia revelação | `#FF8095` no escuro, `#B4123C` no claro, com ícone | na spec |
| Título da landing trocando de texto | Leitor de tela e busca perdem o h1 (VoiceOver) | h1 fixo; troca visual com `aria-hidden` | protótipo corrigido |
| Frase legal sumiu do CTA | Consentimento precisa estar no ponto da ação (Privacy) | Frase de volta junto ao botão | protótipo corrigido |

## Médio

- Flash limitado a 2,5 por segundo (Motion).
- Barra de abas sólida, sem desfoque.
- Um só movimento orquestrado: azul para laranja na revelação.
- Dela Gothic One é larga e quebra preço em cartão. Preço e número pequeno usam M PLUS 2.
- Saem etiquetas em caixa alta, bordas laterais coloridas, grão e degradês marrons.

## O que funciona

- Uma ideia que explica o produto sem texto.
- Personagens que vêm das embalagens que já existem.
- Navegação familiar: abas, folhas e voltar ficam como estão. A ousadia fica na cor, na letra e na revelação.
