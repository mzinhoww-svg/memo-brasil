"""Leva os renders e texturas de $REVELA_OBRA para design-system/revela (3d, embalagens e cenas)."""
import os, shutil, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, 'blender'))
from filmlook import film

DS = os.path.join(AQUI, '..')
OBRA = os.environ.get('REVELA_OBRA', '/tmp/revela-obra')
for w in ('festa', 'casamento', 'aniversario', 'noite'):
    shutil.copy(f'{OBRA}/renders/cam-{w}.png', f'{DS}/3d/cam-{w}.png')
    shutil.copy(f'{OBRA}/renders/cam-{w}-limpa.png', f'{DS}/3d/clean/cam-{w}.png')
    shutil.copy(f'{OBRA}/tex/wrap-{w}.png', f'{DS}/embalagens/wrap-{w}.png')
    Image.open(f'{OBRA}/tex/label-{w}.png').convert('RGB').save(f'{DS}/embalagens/label-{w}.jpg', quality=88)
shutil.copy(f'{OBRA}/renders/cam-hero-tilt.png', f'{DS}/3d/cam-hero.png')
film(f'{OBRA}/renders/p-camera.png', f'{OBRA}/sc-camera.jpg')
Image.open(f'{OBRA}/sc-camera.jpg').resize((720, 960), Image.LANCZOS).save(f'{DS}/cenas/sc-camera.jpg', quality=84)
