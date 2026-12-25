# Hauteurs des matières (512², gris), retrouvées à partir de leur relief : elles servent à creuser joints, briques et pavés (moteur commun).
# usage : blender -b --factory-startup --python outils/hauteurs.py   → assets/tex/h/<matière>.webp
import bpy, os
import numpy as np
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex'); os.makedirs(os.path.join(T, 'h'), exist_ok=True)
for nom, r in (('00', 40), ('01', 60), ('02', 60), ('03', 40), ('04', 50), ('05', 60), ('06', 50), ('08', 90), ('09', 50), ('11', 70), ('carreau', 40), ('email', 40), ('herbe', 50), ('plafond', 50), ('rocaille', 130), ('sousbois', 50)):
    im = bpy.data.images.load(os.path.abspath(os.path.join(T, nom + 'n.webp'))); im.colorspace_settings.name = 'Non-Color'; N = im.size[0]; p = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(N, N, 4)
    x, y = p[..., 0] * 2 - 1, p[..., 1] * 2 - 1; z = np.sqrt(np.clip(1 - x * x - y * y, .05, 1)); gx, gy = -x / z, -y / z; gx -= gx.mean(); gy -= gy.mean()
    fx = np.fft.rfftfreq(N)[None, :] * 2 * np.pi; fy = np.fft.fftfreq(N)[:, None] * 2 * np.pi; sx, sy = np.sin(fx), np.sin(fy); d = sx * sx + sy * sy + 1e-4; H = (-1j * sx * np.fft.rfft2(gx) - 1j * sy * np.fft.rfft2(gy)) / d; H[0, 0] = 0
    H *= 1 - np.exp(-2 * (r ** 2) * (fx ** 2 + fy ** 2) / 4); h = np.fft.irfft2(H, (N, N)); k = N // 512; h = h.reshape(512, k, 512, k).mean((1, 3)); a, b = np.percentile(h, (1.5, 97)); h = np.clip((h - a) / (b - a), 0, 1)
    o = bpy.data.images.new(nom, 512, 512); o.colorspace_settings.name = 'Non-Color'; q = np.ones((512, 512, 4), np.float32); q[..., :3] = h[..., None]; o.pixels.foreach_set(q.ravel()); o.file_format = 'WEBP'; o.filepath_raw = os.path.abspath(os.path.join(T, 'h', nom + '.webp')); o.save(quality=80); print('HAUTEUR', nom, N, round(float(h.mean()), 2), flush=True)
