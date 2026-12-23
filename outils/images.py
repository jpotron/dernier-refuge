# Convertit les images du jeu : ciel photographique étalonné, carte de lumière et d'ensoleillement (sans perte), planches de texture.
# usage : blender -b --python images.py -- <dossier temporaire> <assets> ciel|lumiere     (carte « ville »)
#         blender -b --python images.py -- <dossier temporaire> <assets> carte <nom>   (autre carte : ciel, lumiere, soleil)
import bpy, sys, os, numpy as np
TMP, OUT, *Q = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(OUT)
def save(name, a, q):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h); im.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), np.float32); p[..., :3] = np.clip(a, 0, 1)
    im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, name + '.webp'); im.save(quality=q); print('IMAGE', name, w, h, os.path.getsize(im.filepath_raw) >> 10, 'Ko')
if 'ciel' in Q:
    im = bpy.data.images.load(os.path.join(TMP, 'belfast_sunset_puresky.hdr')); im.scale(2048, 1024); p = np.empty(2048 * 1024 * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(1024, 2048, 4)[512:, :, :3]
    p = np.minimum(p, 14); l = p.mean(2, keepdims=True); c = (l * .45 + p * .55) * np.array([1.10, .90, .66]) * .62   # même étalonnage que lumiere.js
    save('ciel', np.sqrt(c / 9.), 88)
if 'lumiere' in Q:
    for n in ('lumiere', 'soleil'):
        im = bpy.data.images.load(os.path.join(TMP, n + '.png')); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; p = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(p); save(n, p.reshape(h, w, 4)[..., :3], 100)

if 'carte' in Q:
    for n, q in (('lumiere', 100), ('soleil', 100), ('ciel', 94)):
        im = bpy.data.images.load(os.path.join(TMP, n + '.png')); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; p = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(p); save(Q[1] + '-' + n, p.reshape(h, w, 4)[..., :3], q)
