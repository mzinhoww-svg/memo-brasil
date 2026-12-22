# Revela: brandkit

**Revela** é a câmera descartável coletiva para eventos. O anfitrião monta uma câmera para a festa, escolhendo a embalagem, e os convidados entram por QR code. Cada pessoa tem um número limitado de poses e não vê o que fotografou. Depois vem a **revelação**: todas as fotos aparecem para todos, ao mesmo tempo.

A ideia da marca é **negativo antes da hora, positivo depois**. Azul é foto guardada, laranja, o inverso exato dele, é foto revelada. O resto é neutro frio, e quem anima a festa são as câmeras.

> As regras de tela estão em `DESIGN.md` e a especificação em `specs/projects/nova-marca/`. As pastas `html/`, `master/html/`, `prototipos/` e os arquivos `codigo/revela-*.css` são o desenho anterior (2.0): valem pela estrutura das telas, não por cor, letra ou logo.

## Voz (PT-BR)

- Fala como quem organiza a festa: direta, animada sem exagero, sem exclamação em série.
- Verbo primeiro nos botões: **Montar câmera**, **Revelar a festa**, **Tirar fotos**.
- Caixa de frase em tudo. Caixa alta só no carimbo (`stamp`), porque ele imita a impressão da câmera.
- Vocabulário: **câmera** (o evento), **embalagem** (o visual da câmera), **pose** (foto disponível), **revelar / revelação**, **anfitrião**, **convidados**.
- Nunca: "upload", "feed", "conteúdo", emoji.

## Cor

- **Guardada** `#00A4D1` e **revelada** `#FF5B2E` são campo grande, sempre com tinta `#0B0C0F` por cima. Branco sobre elas reprova no contraste.
- As duas têm quase a mesma luminosidade (1,07:1): todo uso leva ícone e palavra. Cadeado para guardada, foto para revelada.
- Como texto, azul e laranja mudam de tom: `#4CC4E8` e `#FF8A66` no escuro, `#00617D` e `#B2320C` no claro.
- O laranja só aparece quando a festa revela. Botão comum é papel sobre tinta ou tinta sobre papel.
- Neutros frios: `#0B0C0F`, `#1A1C21`, `#2A2D34`, `#3A3E47` no escuro; `#ECEEF1`, `#FFFFFF`, `#DDE0E6` no claro.
- `carimbo` (`#FFA23A`) é só a data impressa na foto.
- `wrap-*` são as cores das embalagens. Não mudaram com a marca e não são cor de interface.
- Sem degradê decorativo, sem violeta ou lilás.

Valores para copiar: `codigo/tokens.css`.

## Tipografia

- **Dela Gothic One** (`display`): títulos, número de fase e a palavra "revela". Nunca em botão, campo ou texto longo.
- **M PLUS 2** (`sans`, variável): toda a interface, preços e números.
- **Share Tech Mono** (`stamp`): carimbo de data na foto e textos miúdos da embalagem.

As três vêm do pacote `@fontsource`, hospedadas no próprio domínio. E-mail usa a letra do sistema.

## O mundo 3D

Todos os objetos foram modelados e renderizados no Blender (Cycles), com as mesmas regras. Para criar objetos novos, siga as regras abaixo para manter a família visual.

- **Luz:** key quente à esquerda e acima, rim laranja atrás à direita, fill frio fraco embaixo. Cartões emissivos fora do quadro para reflexos em lente e metal.
- **Ângulo da câmera do evento:** 3/4 frontal, girada 34° para a direita, olho levemente acima. É o "retrato oficial" do objeto.
- **Materiais:** papelão impresso com verniz leve (coat 0.25), plástico preto acetinado, metal dourado polido, látex com verniz.
- **Fundo:** transparente nos objetos; nas cenas, salão escuro com bokeh quente.
- **Embalagens:** Festa (laranja), Casamento (marfim e faixa dourada, com o nome do casal em Dela), Aniversário (cobalto com confete), Noite (verde garrafa e champanhe). Texturas em `embalagens/wrap-*.png`; o rótulo aberto, sem os furos da câmera, em `label-*.jpg`.

### Renderizar de novo

Não precisa do Blender instalado: o módulo `bpy` do PyPI basta (testado com 5.3.1 e Python 3.13; cada câmera leva cerca de 40 s em 4 núcleos).

```bash
cd web && npm ci && cd ../design-system/revela/codigo
pip install bpy cairosvg uharfbuzz fonttools brotli opencv-python-headless pillow
export REVELA_OBRA=/tmp/revela-obra
python blender/wraps.py                       # texturas: inteira, -limpa e label
python blender/r_stills.py cam-festa          # e casamento, aniversario, noite
python blender/r_stills.py cam-festa-limpa    # sem os textos do evento
python blender/r_stills.py cam-hero-tilt
python blender/r_scenes.py p-camera
python publicar.py                            # copia para 3d/, embalagens/ e cenas/
python logos.py
cd ../../../web && npm run gen:revela && npm run gen:previas
```

A câmera e a luz dos scripts não podem mudar sem refazer `homografia-embalagem.py`: é ela que põe o nome do evento na frente da câmera (`web/src/components/revela/camera-label-h.json`).

Objetos do kit (grupo **3D**): câmera nas 4 embalagens, câmera inclinada (herói), confete, globo espelhado, alianças, balões, bolo.

## Fotos de convidados (cenas)

Enquanto não há fotos reais, o sistema usa **cenas 3D fotografadas com flash** (pista, bolo, alianças, brinde, câmera na mesa, balões), com pós de câmera descartável: calor, halação nas altas luzes, vinheta, grão e carimbo laranja `'27 03 14`. Em produção, essas cenas dão lugar às fotos dos convidados; o pós de filme continua valendo como filtro "Filme 35mm".

## Movimento

Um momento autoral por tela, nunca efeito espalhado:

- **Abertura do app:** o símbolo sobre azul, até 600 ms.
- **Vídeo da câmera:** loop de 4 s. A câmera flutua girando de leve, o confete cai em loop contínuo e o flash dispara uma vez. Arquivo `revela-abertura.mp4`, em **Vídeo**.
- **Disparo:** ao tocar no obturador, um clarão `flash` de 120 ms (opacidade 0 → 0,9 → 0, ease-out exponencial) e o contador gira um número.
- **Revelação:** as fotos entram uma a uma como impressões caindo na mesa (rotação aleatória de −6° a 6°, sombra `shadow-print`), 70 ms entre cada.
- Confete só em dois lugares: abertura e evento publicado.
- Respeitar "reduzir movimento": troca vídeo por imagem estática e remove clarão.

## Componentes

No app, estão em `web/src/components/`:

- **Button**: principal `acao` com `sobre-acao`, discreto `acao-suave`. Canto 12px, altura 56px. Nunca azul ou laranja.
- **Print**: foto impressa com borda de papel, carimbo e sombra.
- **CameraStage**: render 3D sobre palco escuro, com sombra de chão e o nome da embalagem.
- **WrapPicker**: seletor de embalagem (amostras de material, não bolinhas de cor).
- **ShotCounter**: contador de poses em visor, como o da câmera física.
- **Field**, **ListRow**, **Toggle**, **TabBar**, **Sheet**, **PlanCard**, **Notice**.

## Logo

A câmera cortada ao meio: de um lado em negativo, do outro revelada. A lente inverte as cores do corpo.

| Arquivo em `logos/` | Onde usar |
|---|---|
| `revela-simbolo.svg` | fundo neutro, claro ou escuro |
| `revela-simbolo-sobre-cor.svg` | sobre azul, laranja ou foto |
| `revela-simbolo-tinta.svg`, `-papel.svg` | uma cor só: carimbo, gravação, impressão em preto |
| `revela-palavra-*.svg` | só a palavra, em curvas |
| `revela-marca-*.svg` | símbolo e palavra |
| `revela-icone-pequeno.svg` | até 32 px: sem brilho, com flash e pupila maiores |
| `revela-icone-mascaravel.svg`, `-apple.svg` | ícone do app: a cor vai até a borda, o sistema recorta |

Mínimos: 24 px o símbolo, 88 px de largura a marca. Não girar, não trocar as cores de lado, não pôr a versão colorida sobre azul ou laranja.

## Aplicando em outro projeto

1. Copie as variáveis de `tokens.css` e aplique `data-theme="dark"`.
2. Carregue as três fontes pelo `@fontsource`, sem buscar em outro domínio.
3. Mapeie primeiro as cores (fundo → `bg`, cards → `surface-1`, botão → `acao`, estado da festa → `fase`), depois a tipografia, depois os componentes.
4. Use os renders dos grupos **3D**, **Cenas**, **Efeitos** e **Vídeo**, ou siga as regras de luz e material para criar novos.

## Documentos de implementação
- `TELAS.md`: mapa de todas as telas por jornada.
- `JORNADA-CONVIDADO.md`: QR, cota, aviso e feed.
- `PAGAMENTO-E-PRECOS.md`: paywall com preços reais, checkout ValidaPay e edição de preços no Master.
