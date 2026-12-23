# Peint le partenaire du jeu à deux (vivant : kaki, harnais, brassards orange) à partir des cuissons de zombie.py
# usage : blender -b --python survivant_peau.py -- <dossier> z12
import bpy, sys, os
import numpy as np
OUT, PID = sys.argv[sys.argv.index('--') + 1:][:2]
D = np.load(os.path.join(OUT, PID + '_cuisson.npz')); alb, ids, alp, nor, pos, ao = (D[k].astype(np.float32) for k in ('alb', 'ids', 'alp', 'nor', 'pos', 'ao'))
RES = alb.shape[0]; X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; HS = float(Z.max()) / 1.78; Z = Z / HS; ax = np.abs(X); MZ = float(D['menton']) / HS
TAB = np.random.default_rng(5).random((64, 64, 64), dtype=np.float32)
def noise(p, f, s=0):
    q = p * np.float32(f) + np.float32(s * 3.7 + 100); i = np.floor(q); t = q - i; t = t * t * (3 - 2 * t); i = i.astype(np.int32) & 63; j = (i + 1) & 63; g = lambda a, b, c: TAB[a[..., 0], b[..., 1], c[..., 2]]; L = lambda a, b, w: a + (b - a) * w
    return L(L(L(g(i, i, i), g(j, i, i), t[..., 0]), L(g(i, j, i), g(j, j, i), t[..., 0]), t[..., 1]), L(L(g(i, i, j), g(j, i, j), t[..., 0]), L(g(i, j, j), g(j, j, j), t[..., 0]), t[..., 1]), t[..., 2])
fbm = lambda p, f, s=0, o=4: sum(.5 ** (k + 1) * noise(p, f * 2 ** k, s + k * 13) for k in range(o)) / (1 - .5 ** o)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); C = lambda *v: np.array(v, np.float32)
mixc = lambda a, b, w: a * (1 - w[..., None]) + np.asarray(b, np.float32) * w[..., None]
def flou(a, r):
    for k in (0, 1):
        c = np.cumsum(np.concatenate([np.repeat(a.take([0], k), r + 1, k), a, np.repeat(a.take([-1], k), r, k)], k), k, dtype=np.float64); n = a.shape[k]; a = ((c.take(range(2 * r + 1, 2 * r + 1 + n), k) - c.take(range(0, n), k)) / (2 * r + 1)).astype(np.float32)
    return a
r_, g_, b_ = (ids[..., k] > .5 for k in range(3)); isS, isC, isSh, isH, isE, isT = r_ & ~g_ & ~b_, g_ & ~r_ & ~b_, g_ & b_ & ~r_, b_ & ~r_ & ~g_, r_ & g_ & ~b_, r_ & b_ & ~g_; val = r_ | g_ | b_
lum = alb.mean(2); n1, n2, n3, n4 = fbm(pos, 9, 3), fbm(pos, 40, 8), fbm(pos, 160, 12, 3), fbm(pos, 420, 5, 2); H = np.zeros((RES, RES), np.float32); rough = np.full((RES, RES), .85, np.float32)
# peau : la photo, un peu hâlée et salie ; gants noirs
sk = alb * C(.86, .80, .74); sk = mixc(sk, sk * C(.50, .42, .34), ss(.50, .68, fbm(pos, 21, 40)) * .55); rough = np.where(isS, .52 + .2 * (n3 - .5), rough)
gant = np.where(isS & (ax > .24) & (Z < 1.12), 1., 0.); sk = mixc(sk, C(.020, .020, .022) * (.6 + .9 * n3[..., None]), gant); rough = np.where(gant > .5, .62, rough); H += gant * (n4 - .5) * .0006
# vêtements : le motif d'origine disparaît, on ne garde que les plis
m_ = isC.astype(np.float32); pli = np.clip(lum / (flou(lum * m_, 30) / np.maximum(flou(m_, 30), .02) + 1e-4), .55, 1.35); pli = np.where((Z > 1.0) & (ax < .19), 1., pli); haut = ss(.965, .975, Z)
cl = mixc(np.broadcast_to(C(.040, .040, .043), alb.shape), C(.098, .092, .052), haut) * (pli * (.72 + .56 * n4))[..., None]; cl = mixc(cl, C(.060, .048, .033) * (.5 + n3[..., None]), np.clip(ss(.45, .75, n1) * .5 + ss(.5, .0, Z) * ss(.3, .6, n2) * .7, 0, 1) * .6)
H += np.where(isC, (n4 - .5) * .0005, 0)
# harnais : bretelles, ceinture, poches sur la poitrine, plaque dans le dos
buste = isC & (ax < .20); av = Y < float(np.median(Y[buste])); bret = ss(.030, .024, np.abs(ax - .098)) * ss(1.02, 1.04, Z) * np.where(isC & (ax < .16), 1., 0.); cein = ss(.028, .023, np.abs(Z - 1.005)) * np.where(buste, 1., 0.)
poc = np.where(buste & av & (ax < .150), 1., 0.) * ss(.060, .055, np.abs(Z - 1.135)); fente = ss(.0035, .0015, np.abs((ax * 1. / .050) % 1 - .5) * .050) * poc; plaq = np.where(buste & ~av & (ax < .125), 1., 0.) * ss(.155, .150, np.abs(Z - 1.24)); sangle = ss(.013, .010, np.abs(Z - 1.255)) * np.where(buste, 1., 0.)
har = np.clip(np.maximum.reduce([bret, cein, poc, plaq, sangle]), 0, 1); cl = mixc(cl, C(.026, .027, .024) * (.65 + .7 * n4[..., None]), har); cl = mixc(cl, C(.008, .008, .008), fente * .9); H += har * .0040 + poc * .0040 - fente * .0060; rough = np.where((har > .5) & isC, .70, rough)
# orange vif : brassards, bande de poitrine et de dos, pour être reconnu de loin
bras = np.where(isC & (ax > .20) & (Z > 1.05), 1., 0.) * ss(.030, .025, np.abs(ax - .295)); bande = np.where(buste, 1., 0.) * ss(.020, .016, np.abs(Z - 1.335)); dos = plaq * ss(.030, .026, np.abs(Z - 1.20)); ora = np.clip(bras + bande + dos, 0, 1)
cl = mixc(cl, C(.78, .20, .018) * (.62 + .55 * n2[..., None]), ora); H += ora * .0012
out = np.where(isS[..., None], sk, alb); out = np.where(isC[..., None], cl, out); out = np.where(isSh[..., None], mixc(lum[..., None] * C(.13, .115, .10), C(.040, .032, .024), ss(.35, .7, n1) * .6), out); rough = np.where(isSh, .7, rough)
out = np.where(isH[..., None], lum[..., None] * C(.55, .40, .28), out); rough = np.where(isH, .55, rough); rough = np.where(isE, .12, rough); rough = np.where(isT, .3, rough); out = out * (.25 + .75 * np.clip(ao * 1.25, 0, 1))[..., None]; al = np.where(isH, np.clip(alp * 1.3, 0, 1), 1.)
dedans = val & np.roll(val, 1, 0) & np.roll(val, -1, 0) & np.roll(val, 1, 1) & np.roll(val, -1, 1); taille = lambda a: np.clip(np.linalg.norm(np.gradient(pos, axis=a), axis=2), 1.5e-4, 4e-3); gy, gx = np.gradient(H); n = nor * 2 - 1
n[..., 0] -= np.where(dedans, np.clip(gx / taille(1), -1, 1), 0); n[..., 1] -= np.where(dedans, np.clip(gy / taille(0), -1, 1), 0); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-6
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055); fond = np.where(val[..., None], out, 0); pv = val.astype(np.float32)
for r in (2, 4, 9, 24):
    fb, pb = np.stack([flou(fond[..., i] * pv, r) for i in range(3)], 2), flou(pv, r); vide = (pv < .5) & (pb > 1e-3); fond = np.where(vide[..., None], fb / np.maximum(pb, 1e-3)[..., None], fond); pv = np.where(vide, 1., pv).astype(np.float32)
out = np.where(val[..., None], out, fond)
def save(name, rgb, a=None, qu=88):
    im = bpy.data.images.new(name, RES, RES, alpha=a is not None); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color'; px = np.ones((RES, RES, 4), np.float32); px[..., :3] = np.clip(rgb, 0, 1)
    if a is not None: px[..., 3] = a
    im.pixels.foreach_set(px.ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, name + '.webp'); im.save(quality=qu)
save(PID, srgb(np.clip(out, 0, 1)), al if isH.any() else None); nn = n * .5 + .5; nn[..., 2] = np.clip(rough, .05, 1); save(PID + 'n', nn, None, 86); print('PEAU OK', PID)
