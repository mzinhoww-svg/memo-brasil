---
name: Revela
colors:
  fundo: "#0E0C0B"
  superficie: "#191614"
  rebaixo: "#24201D"
  tinta: "#F6EFE6"
  tinta-2: "#B5AA9F"
  linha: "#3E3732"
  acao: "#FF4D1F"
  acao-texto: "#1A0700"
  acao-texto-sobre-fundo: "#FF8A5E"
  carimbo: "#FFA23A"
  champanhe: "#E8CF9E"
  papel: "#F7F2EA"
  ok: "#5BC98F"
  erro: "#FF6B6B"
  foco: "#FFB199"
  dia-fundo: "#F6F0E7"
  dia-superficie: "#FFFFFF"
  dia-tinta: "#17120F"
  dia-acao: "#E23E12"
---

# Design System: Revela

Partes 1–5 descrevem **o que o código tem hoje** (de onde: `web/src/styles/tokens.css`,
`web/src/styles/revela2.css`, `web/src/revela/screens/`, `design-system/revela/`). A Parte 6
traz **as regras que valem daqui pra frente**: onde o código diverge, a regra manda e a tela
é ajustada quando for mexida. A Parte 7 é a rotina de verificação obrigatória.

Método: skill `cara-propria` (github.com/matheusmongarde/cara-propria). Os nomes dos tokens
são os do app (`--bg`, `--surface-1`, `--revela`…); não existe segundo sistema ao lado.

## 1. Atmosfera

O mundo é **a câmera descartável em cima da mesa da festa, fotografada com flash**.
Material: papelão impresso e papel de foto sob luz dura. Luz: fundo escuro, sombra marcada
com deslocamento (`--shadow-print`), nunca halo sem deslocamento. Cor de ação: o laranja
`--revela`, um bloco cheio por tela. Voz da letra: Gloock (convite impresso) + Schibsted
Grotesk (interface) + Share Tech Mono (carimbo, datas e contadores).

Para quem: anfitrião (casal, cerimonial) e convidados, no celular, em salão escuro, com
pressa e mão ocupada. O painel e o app do convidado são uma coluna mobile de 480px.

Travas: sem violeta ou lilás; sem emoji; sem glow decorativo; sem prova social inventada;
não copiar marca, textos nem artes do app de referência (Memo - Capture momentos).

Temas: **Noite** (`data-theme="dark"`) é o app. **Dia** (`data-theme="light"`) é para
site, e-mail e impressos.

## 2. Cores e papéis

Use sempre o token, nunca o hex solto. Hex só em `tokens.css` (teste `no-hex.test.ts`).

| Token | Noite | Dia | Papel |
|---|---|---|---|
| `--bg` | `#0E0C0B` | `#F6F0E7` | fundo |
| `--surface-1` / `-2` / `-3` | `#191614` / `#24201D` / `#302A26` | `#FFFFFF` / `#EEE6DB` / `#E2D8CB` | degraus de superfície |
| `--ink` | `#F6EFE6` | `#17120F` | tinta principal |
| `--ink-muted` | `#B5AA9F` | `#62574F` | tinta secundária (4,5:1 sobre `--bg`) |
| `--ink-faint` | `#776D65` | `#A3978C` | só ornamento; **nunca texto** (não passa 4,5:1) |
| `--line` | `#3E3732` | `#D5C9BA` | linha fina |
| `--revela` / `--on-revela` | `#FF4D1F` / `#1A0700` | `#E23E12` / `#1A0700` | ação: botão principal, obturador, seleção, bloco cheio |
| `--revela-text` | `#FF8A5E` | `#B3300C` | laranja usado como texto ou ícone |
| `--carimbo` | `#FFA23A` | `#9E5400` | exclusivo de datas, contadores e poses (mono, brilho suave). Não vira botão |
| `--champanhe` | `#E8CF9E` | `#7E5F22` | casamento e plano Ouro; barras de progresso de pessoa |
| `--paper` / `--on-paper` | `#F7F2EA` / `#17120F` | `#FFFFFF` / `#17120F` | quando algo vira papel: foto impressa, convite, QR |
| `--success` / `--danger` | `#5BC98F` / `#FF6B6B` | `#1E7F52` / `#C42B3E` | só estado |
| `--focus` | `#FFB199` | `#B3300C` | anel de foco |
| `--wrap-*` | festa, casamento, aniversário, noite | igual | cores das embalagens: material, não cor de UI |

## 3. Tipografia

- **Gloock** (`--font-display`, peso 400, tracking −0,02em): títulos, nome do evento,
  número gigante do resumo. O tamanho dá a hierarquia, nunca o peso.
- **Schibsted Grotesk** (`--font-sans`, 400–800): toda a interface. Corpo 16px; leitura ≥ 15px.
- **Share Tech Mono** (`--font-stamp`): carimbo de data nas fotos, contador de poses,
  contagem para revelar e sobrelinha. Nada mais.

Escala 1,25 a partir de 16px: 20 · 25 · 31 · 39 · 49 · 61 · 76 · 96. Rótulo 12–13px.
Sobrelinha em mono maiúsculo com tracking +0,1em (é carimbo: a única caixa alta
permitida). Números sempre `tabular-nums`. Títulos e botões em caixa de frase.

## 4. Componentes

- **Botão:** primário `--revela` (um por tela), papel `--paper`, discreto `--surface-3`.
  Raio 12px (`--radius-md`). CTA da tela: 56px de altura e o maior alvo. Demais: ≥ 44px.
  Verbo primeiro: "Tirar foto", "Baixar álbum".
- **Foto impressa (`.rv-print`):** borda de papel, canto de 3px, carimbo, `--shadow-print`.
  Inclinação entre −6° e 6°.
- **Visor de poses (`.lab-poses`):** número mono com brilho de carimbo e cantos de visor
  em `--carimbo`; fica logo acima do botão da câmera.
- **Bloco-herói do painel (`.pr-hero`):** o número principal em Gloock sobre `--revela`.
- **Lista de atalhos (`.pgrid` / `.pcard`):** linha de 56px, ícone, título, apoio à direita,
  seta. Separada por `--line`. Lista é lista: não vira grade de cards.
- **Card:** sombra **ou** borda de 1px, nunca as duas. Nunca card dentro de card.
- **Gaveta / modal:** gaveta de baixo (`--shadow-sheet`) no celular; confirmação destrutiva
  sempre em gaveta própria.
- **Estado vazio:** uma frase com o que fazer, e a ação. Sem ilustração genérica.

## 5. Layout

- Coluna mobile de 480px centralizada (`.pf`, `.scr`); margem lateral 16–20px.
- Espaço: base 8px (`--space-*`; 4px só dentro de componente pequeno).
- Raios: foto 3px (`--radius-print`), controle e card pequeno 12px, bloco grande 18px,
  pílula só em toggle e zoom.
- Sombras: `--shadow-print` (foto, visor), `--shadow-object` (câmera 3D), `--shadow-sheet` (gaveta).
- Movimento: um momento autoral por tela, nunca efeito espalhado. Disparo (clarão de 120ms),
  revelação (impressões caem a 70ms uma da outra), confete só na abertura e no evento
  publicado. Curva `--rv-ease-out`. Tudo some com `prefers-reduced-motion: reduce`.

## 6. Regras daqui pra frente

### 6.1 Moldura igual em toda tela
Sobrelinha em mono maiúsculo (`--carimbo`), título em Gloock com ponto final, uma linha de
subtítulo, controles à direita (no celular descem).

### 6.2 Miolo diferente em cada tela
Cada tela tem UMA estrutura dominante, nomeada antes de montar. Duas telas seguidas com a
mesma forma é reprovação.

### 6.3 Números
Número grande, `tabular-nums`, com rótulo pequeno. Onde cabe um número, não vai parágrafo.

### 6.4 Um bloco cheio por tela
Um único bloco na cor de ação por tela: o botão principal **ou** o número herói. O resto em
superfície.

### 6.5 Imagem e ícones
Imagem real sempre que existir; sem ela, as cenas 3D de `design-system/revela/`. Ícones só do
conjunto do app (traço 1,75, `currentColor`). Emoji como ícone: proibido.

### 6.6 Pouco texto e voz
Voz de quem organiza a festa: direta, sem exclamação em série. Vocabulário: câmera, embalagem,
pose, revelar, anfitrião, convidados. Nunca "upload", "feed", "conteúdo".

### 6.7 Acessibilidade e responsivo
AA (4,5:1 texto, 3:1 elemento grande) nos dois temas; leitura ≥ 15px; funciona a 360px sem
rolagem horizontal; toque ≥ 44px; foco visível de 2px; `prefers-reduced-motion`. O botão
principal nunca fica atrás da barra de abas.

### 6.8 Estrutura dominante de cada tela

| Tela | Estrutura dominante | Por quê |
|---|---|---|
| Início do convidado (antes de revelar) | visor de poses + pilha de fotos trancada + contagem | quem vai fotografar precisa saber quantas poses tem e que não vê o resultado |
| Resumo do painel (`PainelResumo`) | número de fotos guardadas, gigante, em bloco cheio | é o que o anfitrião confere ao abrir; o resto é apoio e atalho |
| Galeria revelada | mesa de impressões inclinadas | a revelação é um momento físico: fotos caindo na mesa |
| Câmera | visor com obturador | uma ação só: fotografar |
| Programação | linha do tempo vertical | evento é sequência de horários |

## 7. Rotina de verificação visual

Obrigatória em toda tarefa que mexe em tela. Só commitar depois de passar.

1. Varredura: `node <pasta-da-skill>/scripts/varredura.mjs web/src` sem ERRO.
2. Subir o app: `cd web && NEXT_PUBLIC_MM_DEV_TOOLS=1 npm run dev`.
3. Telas de referência com dados de exemplo em `/dev/revela/<tela>` (ex.: `Painel-resumo`,
   `Convidado-laboratorio`); a festa de exemplo em `/dev/seed`.
4. Abrir a tela mexida em 360, 390 e 1440px, Noite e Dia.
5. Rodar `scripts/medir-no-navegador.js` da skill no console.
6. Comparar com as regras da Parte 6 e com a lista anti-IA da skill.
7. `npm run typecheck`, `npm run lint` e `npm test` verdes. Prints não vão para o repositório.
