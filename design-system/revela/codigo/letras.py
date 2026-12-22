"""Texto em curvas, com as letras da marca, para embalagens 3D e logos: o SVG sai igual em qualquer máquina, sem fonte instalada.
Requer: pip install uharfbuzz fonttools brotli  (letras vêm de web/node_modules/@fontsource)
"""
import io, os
from functools import lru_cache
import uharfbuzz as hb
from fontTools.ttLib import TTFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
MODULOS = os.path.join(RAIZ, 'web', 'node_modules')
DELA, MPLUS, CARIMBO = 'dela', 'mplus', 'carimbo'
ARQUIVO = {
    DELA: '@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2',
    MPLUS: '@fontsource-variable/m-plus-2/files/m-plus-2-latin-wght-normal.woff2',
    CARIMBO: '@fontsource/share-tech-mono/files/share-tech-mono-latin-400-normal.woff2',
}

def ttf(letra):
    """Bytes TTF da letra (woff2 aberto)."""
    f = TTFont(os.path.join(MODULOS, ARQUIVO[letra])); f.flavor = None
    b = io.BytesIO(); f.save(b)
    return b.getvalue()

@lru_cache(None)
def _fonte(letra, peso):
    face = hb.Face(ttf(letra)); f = hb.Font(face)
    if letra == MPLUS: f.set_variations({'wght': peso})
    return f, face.upem

def curvas(txt, x, y, corpo, letra=DELA, peso=400, espaco=0.0, ancora='start'):
    """Devolve (d, largura): o caminho SVG do texto com a linha de base em (x, y). `espaco` em unidades do desenho."""
    f, upem = _fonte(letra, peso); s = corpo / upem
    buf = hb.Buffer(); buf.add_str(txt); buf.guess_segment_properties(); hb.shape(f, buf)
    largura = sum(p.x_advance for p in buf.glyph_positions) * s + espaco * max(0, len(buf.glyph_infos) - 1)
    cx = x - (largura if ancora == 'end' else largura / 2 if ancora == 'middle' else 0)
    partes = []
    p = lambda a, b: f'{cx + a * s:.1f} {y - b * s:.1f}'
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        fn = hb.DrawFuncs()
        fn.set_move_to_func(lambda a, b, d: d.append('M' + p(a, b)))
        fn.set_line_to_func(lambda a, b, d: d.append('L' + p(a, b)))
        fn.set_quadratic_to_func(lambda a, b, c, e, d: d.append(f'Q{p(a, b)} {p(c, e)}'))
        fn.set_cubic_to_func(lambda a, b, c, e, g, h, d: d.append(f'C{p(a, b)} {p(c, e)} {p(g, h)}'))
        fn.set_close_path_func(lambda d: d.append('Z'))
        f.draw_glyph(info.codepoint, fn, partes)
        cx += pos.x_advance * s + espaco
    return ''.join(partes), largura
