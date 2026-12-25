---
name: Revela
colors:
  fundo: "#0B0C0F"
  superficie: "#1A1C21"
  superficie-2: "#2A2D34"
  tinta: "#FFFFFF"
  tinta-2: "#C9CCD3"
  contorno: "#6E7480"
  guardada: "#00A4D1"
  revelada: "#FF5B2E"
  sobre-fase: "#0B0C0F"
  guardada-texto: "#4CC4E8"
  revelada-texto: "#FF8A66"
  acao: "#FFFFFF"
  acao-texto: "#0B0C0F"
  carimbo: "#FFA23A"
  papel: "#FFFFFF"
  ok: "#5BD6A0"
  erro: "#FF8095"
  foco: "#4CC4E8"
  claro-fundo: "#ECEEF1"
  claro-superficie: "#FFFFFF"
  claro-tinta: "#0B0C0F"
  claro-acao: "#0B0C0F"
---

# Design System: Revela

Partes 1–5 descrevem **o que o código tem hoje** (de onde: `web/src/styles/tokens.css`,
`web/src/styles/revela2.css`, `web/src/revela/screens/`, `design-system/revela/`). A Parte 6
traz **as regras que valem daqui pra frente**: onde o código diverge, a regra manda e a tela
é ajustada quando for mexida. A Parte 7 é a rotina de verificação obrigatória.

A especificação da marca está em `specs/projects/nova-marca/`. Os nomes dos tokens são os do
app (`--bg`, `--surface-1`, `--acao`, `--fase`…); não existe segundo sistema ao lado.

## 1. Atmosfera

**Negativo antes da hora, positivo depois.** A festa inteira é um filme: azul é foto guardada,
laranja, o inverso exato dele, é foto revelada. O resto é neutro frio. O laranja só aparece
quando a festa revela, por isso ele nunca é cor de botão comum.

Quem conta a história são as câmeras: a **turma** (mascotes de pelúcia, a lente é o olho) no
site, na espera, no vazio, na revelação e na prévia de link; a **câmera 3D** com a embalagem do
evento no assistente, na prévia do nome, no convite e na impressão. Mascote nunca aparece em
erro de pagamento ou exclusão.

Para quem: convidado à noite, no meio da festa, com uma mão ocupada; anfitrião de dia,
acompanhando o evento; visitante que chega pelo site.

Travas: divertido e dinâmico, nunca genérico; sem etiqueta em caixa alta; sem degradê
decorativo; sem violeta ou lilás; sem emoji na interface; sem prova social inventada; não
copiar marca, textos nem artes do app de referência (Memo - Capture momentos).

Tema por superfície (`components/revela/Superficie.tsx`):

| Superfície | Rotas | Aparência |
|---|---|---|
| site | `/`, `/blog`, `/precos`, `/oferta`, `/ajuda`, `/exemplo`, `/termos`, `/privacidade`, `/email/sair` | clara, fixa |
| anfitrião | `/criar`, `/entrar`, `/eventos`, `/painel`, `/conta` | segue o aparelho |
| convidado | `/e`, `/q`, `/c` | escura, fixa |
| sistema | `/offline`, erro, não encontrada | escura |
| Master | `/master` | estilo próprio (`master-mongarde.css`); só símbolo e tom do laranja são da marca |

## 2. Cores e papéis

Use sempre o token, nunca o hex solto. Hex só em `tokens.css` (teste `no-hex.test.ts`).
Token sem uso, nome da marca antiga e degradê fora da lista reprovam (`tokens-uso.test.ts`,
`tokens-proibidos.test.ts`).

| Token | Escuro | Claro | Papel |
|---|---|---|---|
| `--bg` | `#0B0C0F` | `#ECEEF1` | fundo |
| `--surface-1` / `-2` / `-3` | `#1A1C21` / `#2A2D34` / `#3A3E47` | `#FFFFFF` / `#ECEEF1` / `#DDE0E6` | degraus de superfície |
| `--ink` | `#FFFFFF` | `#0B0C0F` | texto |
| `--ink-muted` | `#C9CCD3` | `#4A4F59` | texto secundário |
| `--ink-faint` | `#9A9FAA` | `#5B606B` | texto fraco; não usar sobre `--surface-3` no escuro |
| `--contorno` | `#6E7480` | `#7E8491` | contorno de controle (3:1) |
| `--acao` / `--sobre-acao` | `#FFFFFF` / `#0B0C0F` | `#0B0C0F` / `#FFFFFF` | ação: continuar, salvar, criar, pagar |
| `--selecao` | igual à ação | igual à ação | chip, aba, etapa, rádio, chave; sempre com visto ou outra forma |
| `--guardado` / `--guardado-texto` | `#00A4D1` / `#4CC4E8` | `#00A4D1` / `#00617D` | foto guardada |
| `--revelado` / `--revelado-texto` | `#FF5B2E` / `#FF8A66` | `#FF5B2E` / `#B2320C` | foto revelada, novidade, botão "Revelar agora" |
| `--sobre-fase` | `#0B0C0F` | `#0B0C0F` | a única tinta sobre azul e laranja (6,7:1 e 6,3:1). Branco reprova |
| `--carimbo` | `#FFA23A` | `#9E5400` | data. Na foto é sempre `--carimbo-foto` |
| `--paper` / `--on-paper` | `#FFFFFF` / `#0B0C0F` | iguais | foto impressa, convite, QR |
| `--success` / `--danger` | `#5BD6A0` / `#FF8095` | `#0F6B45` / `#B4123C` | estado, com ícone e texto |
| `--focus` | `#4CC4E8` | `#00617D` | anel de foco, 3 px |
| `--wrap-*` | festa, casamento, aniversário, noite | iguais | embalagens: material, espelha as texturas 3D. Não é cor de interface |

### Regra de fase

| Situação do evento | Cor | Sempre com |
|---|---|---|
| antes, durante e com fotos guardadas | azul | cadeado + palavra ("Guardada", "Revela às 23h") |
| fotos reveladas, ou evento sem revelação | laranja | ícone de foto + palavra ("Revelada", "Fotos na hora") |

- O contêiner do evento leva `data-fase`; o componente usa `--fase` e não decide a cor.
- Azul e laranja têm quase a mesma luminosidade (1,07:1). Quem não distingue as cores precisa
  entender pelo ícone e pela palavra. Nunca os dois lado a lado como única diferença.
- Os dois são campo grande com tinta por cima. Como texto, só nas versões `-texto`.
- Foto guardada é quadro azul liso com cadeado. Nunca o negativo da foto: ele se desfaz em segundos.
- "Revelar agora" é o único botão laranja, porque ele causa a revelação.

## 3. Tipografia

- **Dela Gothic One** (`--font-marca`, `--font-display`): título de tela (28–34 px), título do
  site e número de fase. Peso único. Nunca em botão, campo ou texto longo. É larga: nome de
  evento usa `overflow-wrap: anywhere`.
- **M PLUS 2** (`--font-sans`, variável): toda a interface. Corpo 16–17 px, legenda 13 px
  (mínimo 12). Preço e número em cartão são M PLUS 2 800 com `tabular-nums` e `nowrap`.
- **Share Tech Mono** (`--font-stamp`): só o carimbo de data na foto e na embalagem.

Títulos, botões e etiquetas em caixa de frase. E-mail usa a letra do sistema.

## 4. Componentes

- **Símbolo** (`Simbolo`, `Logo`): a câmera com uma metade em negativo e a outra revelada.
  `marca` em fundo neutro, `tinta` sobre azul ou laranja, `atual` em uma cor só. Mínimo de 24 px;
  abaixo disso, `revela-icone-pequeno.svg`. Arquivos em `design-system/revela/logos`.
- **Botão:** principal em `--acao`, 56 px, pílula; secundário com contorno de 1,5 px; destrutivo
  em cor de erro com ícone. Alvo ≥ 44 px. Verbo primeiro: "Tirar foto", "Baixar álbum".
- **Etiqueta de fase (`FaseTag`):** campo azul ou laranja, tinta, cadeado ou foto.
- **Foto impressa (`.rv-print`):** borda de papel, canto de 3 px, carimbo, `--shadow-print`.
- **Bloco principal do painel (`.pr-hero`):** campo cheio em `--fase`.
- **Lista de atalhos (`.pgrid` / `.pcard`):** linha de 56 px, ícone, título, apoio, seta.
- **Cartão:** superfície 1, 18 px, sem sombra; separação pelo fundo. Nunca cartão dentro de cartão.
- **Folha:** superfície 1, 28 px no topo, alça e botão fechar; confirmação destrutiva em folha própria.
- **Estado vazio:** uma frase com o próximo passo, a ação e, se couber, um mascote.

### Peças fora da tela

- **QR:** tinta sobre branco, margem de 4 módulos, correção H. O símbolo entra num vão branco de
  até 24% do lado, e só com H. Teste: `qr-marca.test.ts`.
- **Prévia de link:** `npm run gen:previas`. Azul e laranja meio a meio, turma, título em Dela, sem preço.
- **Ícones:** `npm run gen:revela`. O mascarável tem as cores até a borda e o desenho no círculo de 80%.
- **Imagem que muda ganha nome novo**: navegador e WhatsApp guardam pelo endereço. A antiga só
  fica em `web/public/` se um link, aviso ou busca já a citou (`og/`, `pwa/`, `revela-mark.svg`).
- **Câmeras 3D:** receita em `design-system/revela/README.md`.

## 5. Layout

- Coluna de celular de 480 px centralizada (`.pf`, `.scr`); margem lateral 16–20 px.
- Espaço: base 8 px (`--space-*`; 4 px só dentro de componente pequeno).
- Raios: foto 3 px, controle pequeno 12 px, cartão 18 px, folha 28 px, botão em pílula.
- Sombras: `--shadow-print` (foto), `--sombra-objeto` (câmera 3D), `--shadow-sheet` (folha).
- Movimento: um momento autoral, a revelação (1,6 s, azul vira laranja, uma vez por evento e
  aparelho, com "Pular"). Flash no máximo 2,5 por segundo. Abertura do app instalado até 600 ms.
  Tudo vira esmaecimento com `prefers-reduced-motion: reduce`.

## 6. Regras daqui pra frente

### 6.1 Moldura igual em toda tela
Título em Dela, uma linha de subtítulo, controles à direita (no celular descem). Sem sobrelinha
em caixa alta.

### 6.2 Miolo diferente em cada tela
Cada tela tem UMA estrutura dominante, nomeada antes de montar. Duas telas seguidas com a
mesma forma é reprovação.

### 6.3 Números
Número grande, `tabular-nums`, com rótulo pequeno. Onde cabe um número, não vai parágrafo.

### 6.4 Um campo de fase por tela
Um único bloco cheio em `--fase`, e um único botão principal em `--acao`. O resto em superfície.

### 6.5 Imagem e ícones
Imagem real sempre que existir; sem ela, as cenas 3D de `design-system/revela/`. Ícones só do
conjunto do app (traço 1,75, `currentColor`). Emoji como ícone: proibido.

### 6.6 Pouco texto e voz
Voz de quem organiza a festa: direta, sem exclamação em série. Vocabulário: câmera, embalagem,
pose, filme (onde as fotos ficam guardadas), revelar, anfitrião, convidados. Nunca "upload", "feed", "conteúdo".

### 6.7 Acessibilidade e responsivo
AA (4,5:1 texto, 3:1 elemento grande) nos dois temas; leitura ≥ 15px; funciona a 320px sem
rolagem horizontal; toque ≥ 44px; texto a 200% sem corte; foco visível de 3px; `prefers-reduced-motion`. O botão
principal nunca fica atrás da barra de abas.

### 6.8 Estrutura dominante de cada tela

| Tela | Estrutura dominante | Por quê |
|---|---|---|
| Início do convidado (antes de revelar) | visor de poses + pilha de fotos trancada + contagem | quem vai fotografar precisa saber quantas poses tem e que não vê o resultado |
| Resumo do painel (`PainelResumo`) | fase do evento em bloco cheio, com o número de fotos | é o que o anfitrião confere ao abrir; o resto é apoio e atalho |
| Galeria revelada | mesa de impressões inclinadas | a revelação é um momento físico: fotos caindo na mesa |
| Câmera | visor com obturador | uma ação só: fotografar |
| Programação | linha do tempo vertical | evento é sequência de horários |

## 7. Rotina de verificação visual

Obrigatória em toda tarefa que mexe em tela. Só commitar depois de passar.

1. Subir o app: `cd web && NEXT_PUBLIC_MM_DEV_TOOLS=1 npm run dev`.
2. Telas de referência com dados de exemplo em `/dev/revela/<tela>` (ex.: `Painel-resumo`,
   `Convidado-laboratorio`); a festa de exemplo em `/dev/seed`.
3. Abrir a tela mexida em 320, 390, 768 e 1440px, no claro e no escuro que a superfície usar.
4. Contraste em pixel, layout e capturas: `npx playwright test --config playwright.marca.config.ts`.
5. Comparar com as regras da Parte 6 e com `specs/projects/nova-marca/ui_design.md`.
6. `npm run typecheck`, `npm run lint` e `npm test` verdes. Prints não vão para o repositório.
