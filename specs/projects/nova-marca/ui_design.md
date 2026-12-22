---
status: complete
---

# Desenho das telas

## 1. Letras

| Uso | Letra | Tamanho / linha |
|---|---|---|
| Título de tela | Dela Gothic One | 28–34 / 1,1 |
| Título da landing | Dela Gothic One | `clamp(2.5rem, 7vw, 5.5rem)` / 1,0 |
| Número de fase (contagem) | Dela Gothic One | `clamp(4.5rem, 24vw, 6.5rem)` / 0,9 |
| Título de cartão | M PLUS 2, 700 | 17–20 / 1,25 |
| Corpo e botões | M PLUS 2, 400 e 700 | 16–17 / 1,45 |
| Legenda | M PLUS 2, 500 | 13 / 1,35 (mínimo 12) |
| Preço e número em cartão | M PLUS 2, 800, `tabular-nums`, `nowrap` | 20–32 |
| Carimbo de data em foto | Share Tech Mono | como hoje |

Dela só em título e número grande. Nunca em botão, campo ou texto do usuário com mais de duas linhas. Nome de evento em Dela usa `overflow-wrap: anywhere`.

## 2. Cores

| Papel | Escuro | Claro |
|---|---|---|
| fundo | `#0B0C0F` | `#ECEEF1` |
| superfície 1 / 2 / 3 | `#1A1C21` / `#2A2D34` / `#3A3E47` | `#FFFFFF` / `#ECEEF1` / `#DDE0E6` |
| texto | `#FFFFFF` | `#0B0C0F` |
| texto secundário | `#C9CCD3` | `#4A4F59` |
| texto fraco | `#9A9FAA` | `#5B606B` |
| contorno de controle | `#6E7480` | `#7E8491` |
| guardada, campo | `#00A4D1` | `#00A4D1` |
| guardada, texto | `#4CC4E8` | `#00617D` |
| revelada, campo | `#FF5B2E` | `#FF5B2E` |
| revelada, texto | `#FF8A66` | `#B2320C` |
| erro | `#FF8095` | `#B4123C` |
| certo | `#5BD6A0` | `#0F6B45` |

Contraste calculado: todo texto passa de 4,5:1 nas superfícies 1 e 2. Exceções a respeitar: texto fraco no escuro dá 4,0:1 sobre a superfície 3, então ali usa-se o secundário. Contorno de controle no claro dá 2,84:1 sobre a superfície 3, então campo não fica sobre ela. Sobre azul e laranja, só tinta `#0B0C0F`.

## 3. Componentes

| Componente | Novo desenho |
|---|---|
| Botão principal | escuro: fundo branco, texto tinta. Claro: fundo tinta, texto branco. 56 px, cantos em pílula |
| Botão secundário | contorno de 1,5 px na cor de contorno, sem fundo |
| Botão destrutivo | texto e contorno de erro, ícone; cheio só na confirmação final |
| Campo | superfície 1, contorno 1,5 px, 56 px. Foco: 3 px na cor de foco, afastado 2 px. Erro abaixo, com ícone |
| Chip e segmento | selecionado cheio em tinta (ou branco no escuro) com marca de visto |
| Chave | ligada em tinta/branco com visto dentro |
| Cartão | superfície 1, cantos 18 px, sem sombra; separação por fundo |
| Folha | superfície 1, cantos 28 px no topo, alça, botão fechar |
| Barra de abas | sólida, linha superior de 1 px, ícone + nome, `aria-current` |
| Contador de poses | número M PLUS 2 sobre superfície 2; sem brilho de LED |
| Etiqueta de fase | campo azul ou laranja, texto tinta, cadeado ou foto |
| Foto guardada | quadro `#00A4D1` liso, cadeado em tinta |
| Esqueleto | superfície 2, brilho parado com movimento reduzido |

Foco: `#4CC4E8` no escuro, `#00617D` no claro.

## 4. Telas

### Landing

```
390 px                       1440 px
[símbolo Revela] [entrar]    [Revela]  Preços  Ajuda  [Tenho convite] [Entrar]
Título fixo                  Título (7 colunas)      | turma 3D (5 colunas)
frase + CTA + legal          frase + CTA + legal     |
turma (imagem -> 3D)         ------------------------------------------------
demo: 4 fotos -> revelar     demo jogável | o que está acontecendo, em texto
três perguntas da festa      convidado / anfitrião lado a lado
planos (3 níveis reais)      planos em linha, o gratuito com mesmo peso
FAQ, contato, rodapé         FAQ em 2 colunas, contato, rodapé
[CTA fixo]
```

### Convidado

- **Festa:** título do evento, etiqueta de fase, contagem. Depois publicações. Barra: Festa, obturador azul, Fotos, Você.
- **Câmera:** visor em tela cheia sobre preto, corpo grafite em vez de creme, poses restantes por extenso, obturador azul de 72 a 96 px. Depois da última pose: "Acabou o filme" e o horário da revelação.
- **Fotos:** guardadas em azul com cadeado; reveladas normais. "Todas" e "Minhas" como hoje.
- **Você:** lista simples; sair e excluir no fim, com cor de erro.
- **Espera:** mascote dormindo, horário grande, uma ação ("Me avise").
- **Revelação:** ver seção 5.

### Anfitrião

- **Eventos:** cartão por evento com etiqueta de fase, data e próxima ação.
- **Assistente:** progresso em tinta. A câmera 3D continua como prévia do objeto configurado, sobre superfície 2 em vez de fundo marrom.
- **Painel por fases:** trilho com quatro fases, a atual em tinta. O bloco principal usa `--fase` como campo cheio. Um só botão principal por fase.
- **Plano e pagamento:** preço em M PLUS 2, sem quebra. Marcas de cartão e Pix sem alteração.
- **QR e convite:** prévia sobre papel branco nos dois temas.

### Estados

Vazio, carregando, erro, sem rede e sem permissão têm texto que diz o próximo passo. Mascote só em vazio, espera e revelação, nunca em erro de pagamento ou exclusão.

## 5. Momento da revelação

Duração total de 1,6 s, uma vez por evento e aparelho, com botão "Pular".

1. 0–300 ms: a tela fica azul com o símbolo.
2. 300–900 ms: o laranja cobre o azul da esquerda para a direita, na linha que divide a câmera do símbolo.
3. 900–1600 ms: a primeira foto surge por opacidade; confete em azul, laranja e papel.

Movimento reduzido: esmaecimento de 200 ms do azul para a foto, sem confete. A tela anuncia "As fotos foram reveladas" por `aria-live`.

## 6. Mascotes e câmeras

| Usa mascote | Usa câmera 3D |
|---|---|
| landing, abertura, estado vazio, espera, revelação, prévia de link | assistente, prévia do nome, loja de impressão, convite |

## 7. Textos novos (sugestões)

| Hoje | Novo |
|---|---|
| Laboratório / No laboratório | Filme / No filme |
| Foi para o laboratório | Foi para o filme |
| Suas 5 fotos estão no laboratório | Suas 5 fotos estão guardadas no filme |
| RESTANTES | restantes |
