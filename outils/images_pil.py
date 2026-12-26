# Même rôle que images.py, sans Blender : range la lumière et le ciel calculés d'une carte dans assets/.
# usage : python3 outils/images_pil.py <dossier temporaire> <carte>
import sys, os
from PIL import Image
T, C = sys.argv[1:3]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
for n, q in (('lumiere', None), ('soleil', None), ('ciel', 90)):
    im = Image.open(os.path.join(T, n + '.png')); im = im.convert('RGB'); f = os.path.join(A, f'{C}-{n}.webp'); im.save(f, method=6, **(dict(quality=q) if q else dict(lossless=True, quality=70))); print('IMAGE', n, im.size, os.path.getsize(f) >> 10, 'Ko')
