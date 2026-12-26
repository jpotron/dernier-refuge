# Tenue des soldats alliés (z13) : même corps et même relief que le survivant (z12), vêtements repeints en camouflage.
# usage : python3 outils/soldat_peau.py   → assets/morts/z13.webp
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.argv = ['x', 'rien']; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'textures_neige.py'), encoding='utf-8').read().replace("os.path.abspath(__file__)", repr(os.path.abspath(__file__))))
im = np.asarray(Image.open(f'{R}/morts/z12.webp').convert('RGBA')).astype(np.float32) / 255; c = im[..., :3]; r, g, b = c[..., 0], c[..., 1], c[..., 2]; l = c.mean(2)
orange = (r > .62) & (b < .32) & (r - b > .42) & (g < .72); orange = nd.binary_dilation(orange, iterations=4)
vert = (g > b * 1.10) & (g > r * .96) & (l > .16); gris = (abs(r - g) < .035) & (abs(g - b) < .05) & (l > .13) & (l < .52)
Y, X = np.mgrid[0:1024, 0:1024]; jean = ((X < 560) & (Y > 545) & gris); toile = vert | orange | jean | (gris & (X > 680) & (Y > 585)) | (gris & (X < 420) & (Y < 420) & (l > .22))
rouge = (r > .28) & (g < .22) & (b < .20); toile &= ~rouge; toile = nd.binary_opening(nd.binary_closing(toile, iterations=2), iterations=1); w = nd.gaussian_filter(toile.astype(np.float32), 1.2)[..., None]
ll = l.copy(); ll[orange] = np.nan; pl = np.where(orange, .30, l); rel = pl / (nd.gaussian_filter(pl, 24) + .03); rel = np.clip(nd.gaussian_filter(rel, .6), .55, 1.45)
a = fbm(7, 701, 4) + .34 * (fbm(17, 711, 3) - .5); e = fbm(8, 721, 4) + .30 * (fbm(19, 731, 3) - .5); d = fbm(10, 741, 4) + .2 * (fbm(21, 751, 3) - .5)
k = np.ones((1024, 1024, 3), np.float32) * np.array([.170, .160, .118]); m = lambda k, col, t: k * (1 - t[..., None]) + np.array(col) * t[..., None]; k = m(k, (.072, .082, .050), ss(.475, .50, a)); k = m(k, (.066, .054, .040), ss(.565, .585, e)); k = m(k, (.262, .250, .196), ss(.60, .62, d)); k = np.clip(k * 1.12, 0, 1) * rel[..., None] ** 1.3
o = c * (1 - w) + srgb(k) * w; o[..., :] = np.where((l > .02)[..., None], o, c); im = im.copy(); im[..., :3] = o
Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{R}/morts/z13.webp', quality=88, method=6, exact=True); print('SOLDAT', os.path.getsize(f'{R}/morts/z13.webp') >> 10, 'Ko')
