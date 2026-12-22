"""Gera os logos do Revela em design-system/revela/logos: símbolo, palavra "revela" (Dela, em curvas), marca completa e ícones do app.
Os traços do símbolo são os de web/src/components/revela/Simbolo.tsx (web/src/features/share/pecas.test.ts confere que continuam iguais).
Uso: python logos.py   Requer: pip install cairosvg uharfbuzz fonttools brotli. Depois: cd web && npm run gen:revela
"""
import os
import cairosvg
from letras import curvas, DELA

DESTINO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'logos')
AZUL, LARANJA, TINTA, PAPEL = '#00A4D1', '#FF5B2E', '#0B0C0F', '#FFFFFF'
QUADRO_DIREITO = 'M32 0h17a15 15 0 0 1 15 15v34a15 15 0 0 1-15 15H32z'
DISCO_ESQUERDO = 'M32 18a18 18 0 0 0 0 36z'
DISCO_DIREITO = 'M32 18a18 18 0 0 1 0 36z'
VAZADO = 'M15 0h34a15 15 0 0 1 15 15v34a15 15 0 0 1-15 15H15A15 15 0 0 1 0 49V15A15 15 0 0 1 15 0zM14 36a18 18 0 0 0 36 0a18 18 0 0 0-36 0zM24 36a8 8 0 0 0 16 0a8 8 0 0 0-16 0zM26.6 33a2.4 2.4 0 0 0 4.8 0a2.4 2.4 0 0 0-4.8 0zM45.5 8h8A2.5 2.5 0 0 1 56 10.5v3a2.5 2.5 0 0 1-2.5 2.5h-8a2.5 2.5 0 0 1-2.5-2.5v-3A2.5 2.5 0 0 1 45.5 8z'

def lente(esq, dir):
    return (f'<path d="{DISCO_ESQUERDO}" fill="{esq}"/><path d="{DISCO_DIREITO}" fill="{dir}"/>'
            f'<rect x="43" y="8" width="13" height="8" rx="2.5" fill="{PAPEL}"/>'
            f'<circle cx="32" cy="36" r="8" fill="{TINTA}"/><circle cx="29" cy="33" r="2.4" fill="{PAPEL}"/>')

MARCA = f'<rect width="64" height="64" rx="15" fill="{AZUL}"/><path d="{QUADRO_DIREITO}" fill="{LARANJA}"/>' + lente(LARANJA, AZUL)
SOBRE_COR = f'<rect width="64" height="64" rx="15" fill="{TINTA}"/>' + lente(AZUL, LARANJA)
uma_cor = lambda cor: f'<path d="{VAZADO}" fill="{cor}" fill-rule="evenodd"/>'
# Até 32 px: sem o brilho da lente, com flash e pupila maiores, para não virar mancha.
PEQUENO = (f'<rect width="64" height="64" rx="14" fill="{AZUL}"/><path d="M32 0h18a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H32z" fill="{LARANJA}"/>'
           f'<path d="M32 16a20 20 0 0 0 0 40z" fill="{LARANJA}"/><path d="M32 16a20 20 0 0 1 0 40z" fill="{AZUL}"/>'
           f'<circle cx="32" cy="36" r="10" fill="{TINTA}"/><rect x="44" y="4" width="16" height="8" rx="2" fill="{PAPEL}"/>')

def campo_cheio(escala):
    """As duas cores vão até a borda (o sistema recorta) e o desenho encolhe para caber na área segura."""
    m = 32 * (1 - escala)
    return f'<path d="M0 0h32v64H0z" fill="{AZUL}"/><path d="M32 0h32v64H32z" fill="{LARANJA}"/><g transform="translate({m:g} {m:g}) scale({escala:g})">{lente(LARANJA, AZUL)}</g>'

def svg(corpo, w=64, h=64, escala=1):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{w * escala:g}" height="{h * escala:g}">{corpo}</svg>\n'

def palavra(cor, x=0, base=0, corpo=100):
    d, w = curvas('revela', x, base, corpo, DELA, espaco=-0.02 * corpo)
    return f'<path fill="{cor}" d="{d}"/>', w

def so_palavra(cor):
    p, w = palavra(cor, 0, 80)
    return svg(p, round(w), 82)

def completa(simbolo, cor):
    # proporção do componente Logo: símbolo de 1,4815 em, espaço de 0,4 em, palavra centrada pela altura do x
    corpo = 64 / 1.4815
    p, w = palavra(cor, 64 + 0.4 * corpo, 32 + 0.36 * corpo, corpo)
    return svg(simbolo + p, round(64 + 0.4 * corpo + w), 64)

ARQUIVOS = {
    'revela-simbolo': svg(MARCA), 'revela-simbolo-sobre-cor': svg(SOBRE_COR), 'revela-simbolo-tinta': svg(uma_cor(TINTA)), 'revela-simbolo-papel': svg(uma_cor(PAPEL)),
    'revela-palavra-tinta': so_palavra(TINTA), 'revela-palavra-papel': so_palavra(PAPEL),
    'revela-marca-tinta': completa(MARCA, TINTA), 'revela-marca-papel': completa(MARCA, PAPEL), 'revela-marca-sobre-cor': completa(SOBRE_COR, TINTA),
    'revela-icone-pequeno': svg(PEQUENO), 'revela-icone-mascaravel': svg(campo_cheio(0.74)), 'revela-icone-apple': svg(campo_cheio(0.9)),
}
EXPORTA = ['revela-simbolo', 'revela-simbolo-sobre-cor', 'revela-marca-tinta', 'revela-marca-papel', 'revela-icone-apple']

if __name__ == '__main__':
    os.makedirs(f'{DESTINO}/export', exist_ok=True)
    for nome, conteudo in ARQUIVOS.items():
        open(f'{DESTINO}/{nome}.svg', 'w').write(conteudo)
    for nome in EXPORTA:
        cairosvg.svg2png(url=f'{DESTINO}/{nome}.svg', write_to=f'{DESTINO}/export/{nome}.png', output_width=1024 if 'marca-' not in nome else 2000)
    print(len(ARQUIVOS), 'logos')
