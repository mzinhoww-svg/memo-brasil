"""Gera as texturas da embalagem (wrap) da câmera descartável Revela, frente e topo.
Frente: 2600x1400 px = 13 x 7 cm (200 px/cm). Lente centrada em (480, 760) r=330.
Flash: x 1780-2420, y 150-470. Visor: x 1300-1560, y 170-330.
Letras em curvas (letras.py). Para cada embalagem sai a versão inteira e a `-limpa`, sem os textos que mudam por evento:
nome, data e poses entram por cima na tela (web/src/components/revela/CameraStage.tsx).
Uso: python wraps.py  (saída em $REVELA_OBRA/tex)
"""
import os, re, sys
import cairosvg
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from letras import curvas, DELA, MPLUS, CARIMBO
OBRA = os.environ.get('REVELA_OBRA', '/tmp/revela-obra')
OUT = f'{OBRA}/tex'

def texto(x, y, txt, cor, corpo, letra, peso=400, ls=0, ancora='start'):
    d, _ = curvas(txt, x, y, corpo, letra, peso, ls, ancora)
    return f'<path d="{d}" fill="{cor}"/>'

def palavra(x, y, corpo, cor):
    """"revela" em Dela, com a linha de base em y. Fica abaixo do flash: a haste do "l" não pode passar por trás dele."""
    return texto(x, y, 'revela', cor, corpo, DELA, ls=-0.02 * corpo)

def cutouts(c):
    # áreas onde ficam lente, flash e visor (pintadas escuras, ficam atrás das peças 3D)
    return (f'<g class="recorte"><circle cx="480" cy="760" r="350" fill="{c}"/>'
            f'<rect x="1770" y="140" width="660" height="340" rx="40" fill="{c}"/>'
            f'<rect x="1290" y="160" width="280" height="180" rx="30" fill="{c}"/></g>')

def svg(body, w=2600, h=1400):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'

def fine(x, y, txt, color, size=54, anchor='start', weight=600):
    return texto(x, y, txt, color, size, MPLUS, weight, 0, anchor)

def carimbo(x, y, txt, color, size=58, anchor='start'):
    return texto(x, y, txt, color, size, CARIMBO, 400, 6, anchor)

def evento(svg_txt):
    """Marca um texto que muda por evento: fica fora da versão limpa."""
    return f'<g class="evento">{svg_txt}</g>'

WRAPS = {}

# 1 · Festa — laranja revela
b = ['<rect width="2600" height="1400" fill="#FF4D1F"/>',
     '<rect y="1040" width="2600" height="360" fill="#1A0700"/>',
     palavra(1000, 860, 392, '#1A0700'),
     evento(fine(1010, 1000, 'câmera do evento · 27 poses · ISO 400', '#1A0700', 62)),
     carimbo(90, 1250, 'FESTA · FLASH · 400', '#FF4D1F', 58, 'start'),
     evento(carimbo(2520, 1250, 'REVELA EM 12H', '#FFB27A', 58, 'end')),
     cutouts('#120500')]
WRAPS['festa'] = svg(''.join(b))

# 2 · Casamento — marfim e dourado
b = ['<rect width="2600" height="1400" fill="#F1E7D6"/>',
     '<rect y="1000" width="2600" height="400" fill="#C9A35B"/>',
     '<rect y="980" width="2600" height="8" fill="#A8843F"/>',
     evento(texto(1020, 760, 'Ana & Leo', '#2A211A', 230, DELA)),
     evento(fine(1030, 900, '14 · 03 · 2027 · câmera dos convidados', '#6A5A48', 60, weight=500)),
     palavra(1030, 1260, 216, '#2A211A'),
     evento(carimbo(2520, 1250, '27 POSES', '#2A211A', 60, 'end')),
     cutouts('#1A140E')]
WRAPS['casamento'] = svg(''.join(b))

# 3 · Aniversário — azul cobalto com confete
import random
random.seed(7)
conf = []
for i in range(130):
    x, y = random.uniform(900, 2600), random.uniform(0, 1000)
    c = random.choice(['#FFD23F', '#FF4D1F', '#F6EFE6', '#7FD6FF'])
    r = random.uniform(-60, 60)
    na_letra = 960 < x < 2520 and 510 < y < 1010  # o confete não passa por trás do que se lê
    tira = random.random() < .5
    if na_letra: continue
    if tira:
        conf.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="46" height="18" rx="4" fill="{c}" transform="rotate({r:.0f} {x:.0f} {y:.0f})"/>')
    else:
        conf.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="13" fill="{c}"/>')
b = ['<rect width="2600" height="1400" fill="#2340D8"/>', ''.join(conf),
     '<rect y="1040" width="2600" height="360" fill="#0E1A66"/>',
     palavra(1000, 860, 392, '#F6EFE6'),
     evento(fine(1010, 990, 'aniversário · 27 poses', '#F6EFE6', 62)),
     carimbo(90, 1250, 'ANIVERSÁRIO · 400', '#FFD23F', 58, 'start'),
     evento(carimbo(2520, 1250, '30 ANOS DO RAFA', '#FFD23F', 58, 'end')),
     cutouts('#060B2E')]
WRAPS['aniversario'] = svg(''.join(b))

# 4 · Noite — verde garrafa e champanhe
b = ['<rect width="2600" height="1400" fill="#17392C"/>',
     '<rect y="1040" width="2600" height="360" fill="#0B1F17"/>',
     '<rect y="1040" width="2600" height="6" fill="#E8CF9E"/>',
     palavra(1000, 860, 392, '#E8CF9E'),
     evento(fine(1010, 990, 'happy hour · 27 poses · flash', '#E8CF9E', 62)),
     carimbo(90, 1250, 'NOITE · FLASH', '#E8CF9E', 58, 'start'),
     carimbo(2520, 1250, 'ISO 800', '#E8CF9E', 58, 'end'),
     cutouts('#06120D')]
WRAPS['noite'] = svg(''.join(b))

COLORS = {'festa': ('#FF4D1F', '#1A0700'), 'casamento': ('#F1E7D6', '#C9A35B'),
          'aniversario': ('#2340D8', '#0E1A66'), 'noite': ('#17392C', '#0B1F17')}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, s in WRAPS.items():
        for nome, desenho in ((k, s), (f'{k}-limpa', re.sub(r'<g class="evento">.*?</g>', '', s))):
            cairosvg.svg2png(bytestring=desenho.encode(), write_to=f'{OUT}/wrap-{nome}.png')
        # rótulo aberto: a mesma arte sem os recortes de lente, visor e flash
        cairosvg.svg2png(bytestring=re.sub(r'<g class="recorte">.*?</g>', '', s).encode(), write_to=f'{OUT}/label-{k}.png', output_width=1300, output_height=700)
        print(k)
