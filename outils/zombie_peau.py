# Peint les textures d'un zombie (peau morte, plaies, sang, saleté) à partir des cuissons de zombie.py
# usage : blender -b --python zombie_peau.py -- <dossier> <id>
import bpy, sys, os, time
import numpy as np
OUT, PID = sys.argv[sys.argv.index('--') + 1:][:2]; T0 = time.time()
D = np.load(os.path.join(OUT, PID + '_cuisson.npz')); alb, ids, alp, nor, pos, ao = (D[k].astype(np.float32) for k in ('alb', 'ids', 'alp', 'nor', 'pos', 'ao'))
RES = alb.shape[0]; ev, tv = D['ev'], D['tv']; seed = int(D['seed']); rng = np.random.default_rng(seed * 77 + 1); sd = seed * 7
TAB = np.random.default_rng(5).random((64, 64, 64), dtype=np.float32)
def noise(p, f, s=0, st=(1, 1, 1)):
    q = p * np.float32(f) * np.array(st, np.float32) + np.float32(s * 3.7 + 100); i = np.floor(q).astype(np.int32); t = q - i; t = t * t * (3 - 2 * t); i &= 63; j = (i + 1) & 63
    x0, y0, z0 = i[..., 0], i[..., 1], i[..., 2]; x1, y1, z1 = j[..., 0], j[..., 1], j[..., 2]; tx, ty, tz = t[..., 0], t[..., 1], t[..., 2]
    L = lambda a, b, w: a + (b - a) * w
    return L(L(L(TAB[x0, y0, z0], TAB[x1, y0, z0], tx), L(TAB[x0, y1, z0], TAB[x1, y1, z0], tx), ty), L(L(TAB[x0, y0, z1], TAB[x1, y0, z1], tx), L(TAB[x0, y1, z1], TAB[x1, y1, z1], tx), ty), tz)
def fbm(p, f, s=0, o=4, st=(1, 1, 1)):
    r = 0; a = .5; t = 0
    for k in range(o): r = r + a * noise(p, f * 2 ** k, s + k * 13, st); t += a; a *= .5
    return r / t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mixc = lambda a, b, w: a * (1 - w[..., None]) + np.asarray(b) * w[..., None]
r_, g_, b_ = (ids[..., k] > .5 for k in range(3))
isS, isC, isSh, isH, isE, isT = r_ & ~g_ & ~b_, g_ & ~r_ & ~b_, g_ & b_ & ~r_, b_ & ~r_ & ~g_, r_ & g_ & ~b_, r_ & b_ & ~g_
eL, eR = ev[ev[:, 0] > 0].mean(0), ev[ev[:, 0] < 0].mean(0); mouth = tv.mean(0); mouth[1] = tv[:, 1].min() - .008; hc = (eL + eR) / 2
lum = alb.mean(2, keepdims=True); rough = np.full((RES, RES), .88, np.float32); haut = np.zeros((RES, RES), np.float32)
n1 = fbm(pos, 9, sd); n2 = fbm(pos, 40, sd + 5); n3 = fbm(pos, 160, sd + 9, 3); n4 = fbm(pos, 420, sd + 3, 2)
w = pos + ((n2 - .5) * .02)[..., None]
vein = 1 - np.abs(fbm(w, 48, sd + 21, 2) * 2 - 1); vein2 = 1 - np.abs(fbm(w, 90, sd + 31, 2) * 2 - 1)
blood = np.array([.050, .0035, .0025], np.float32); chair = np.array([.075, .014, .010], np.float32)
# --- peau : cireuse, marbrée, pores ---
sk = (lum * .6 + alb * .4) * D['tint'] * (.55 + .60 * n1 + .30 * (n3 - .3))[..., None]
sk = mixc(sk, sk * np.array([.60, .42, .50]), ss(.50, .72, n1) * .75)
sk = mixc(sk, sk * np.array([.55, .60, .74]), np.maximum(ss(.93, .995, vein), ss(.95, .998, vein2) * .7) * .5 * ss(.35, .6, n1))
sk = mixc(sk, sk * np.array([.42, .34, .24]), ss(.52, .72, fbm(pos, 22, sd + 70)) * .65)
sk *= (.86 + .28 * n4)[..., None]; haut += (n4 - .5) * .35 + (n3 - .5) * .25
for e in (eL, eR):
    d = np.linalg.norm((pos - e) * np.array([1, .8, 1.15]), axis=2) + (n2 - .5) * .012
    sk = mixc(sk, sk * np.array([.20, .10, .10]), (1 - ss(.014, .036, d)) * .92)
fw = np.zeros((RES, RES))
for i in range(8):
    c = hc + np.array([rng.uniform(-.075, .075), rng.uniform(-.02, .05), rng.uniform(-.17, .08)]); r = rng.uniform(.008, .026)
    d = np.linalg.norm((pos - c) * np.array([1, 1, rng.uniform(.5, 1.4)]), axis=2) + (n2 - .5) * .030 + (n3 - .5) * .016; fw = np.maximum(fw, 1 - ss(r * .8, r * 1.05, d))
f0 = fbm(pos, 15, sd + 40, 5); fw = np.maximum(fw, ss(.655, .675, f0))
halo = np.maximum(ss(.60, .66, f0), 0); sk = mixc(sk, sk * np.array([.45, .20, .18]), halo * .8)
fw = np.where(isS, fw, 0); sk = mixc(sk, chair * (.35 + 1.5 * n3[..., None]), fw * .97); haut -= fw * (1.6 + n3 * 1.4)
# --- sang : bouche, menton, cou, torse ---
dm = np.linalg.norm((pos - mouth) * np.array([1, .75, 1]), axis=2); run = fbm(pos, 75, sd + 60, 4, (1, 1, .10))
below = np.clip((mouth[2] - pos[..., 2]) / .45, 0, 1); front = ss(.10, -.02, pos[..., 1] - mouth[1] - .05)
bl = 1 - ss(.024, .032, dm + (n2 - .5) * .05 + (n3 - .5) * .02)
bl = np.maximum(bl, front * (pos[..., 2] < mouth[2]) * ss(.49 + .13 * below, .53 + .13 * below, run) * (1 - ss(.035 + .08 * below, .05 + .12 * below, np.abs(pos[..., 0]) + (n2 - .5) * .05)) * (below < 1))
gout = ss(.735, .76, fbm(pos, 70, sd + 90, 2)) * front * ss(1.5, .0, dm * 2.2); bl = np.maximum(bl, gout)
# --- vêtements ---
low = 1 - ss(.0, .60, pos[..., 2]); H = pos[..., 2].max()
dirt = np.clip(ss(.38, .70, n1) * .75 + low * ss(.25, .6, n2) * .95, 0, 1)
cl = mixc((lum * .55 + alb * .45) * .62, np.array([.050, .036, .023]) * (.4 + 1.2 * n3[..., None]), dirt * .82)
cl *= (.80 + .40 * n4)[..., None]
tn = fbm(pos, 8.5, sd + 80, 5, (1, 1, 1.6)) + (n3 - .5) * .05; tear = ss(.700, .708, tn); edge = ss(.672, .698, tn)
cl = mixc(cl, cl * np.array([.30, .24, .22]), edge); trou = np.array([.030, .010, .008]) * (.3 + 1.6 * n3[..., None]); cl = mixc(cl, trou, tear); haut += np.where(isC, edge * .8 - tear * 3, 0)
sp = np.zeros((RES, RES)); spl = fbm(pos, 30, sd + 55, 5)
for i in range(7):
    c = np.array([rng.uniform(-.2, .2), rng.choice([-.14, -.12, .1]), rng.uniform(.5, 1.45) * H / 1.78]); r = rng.uniform(.05, .13)
    d = np.linalg.norm((pos - c) * np.array([1, .9, .6]), axis=2) + (n1 - .5) * .15 + (spl - .5) * .22; sp = np.maximum(sp, 1 - ss(r * .82, r, d))
sp = np.where(isC, sp * (.65 + .35 * n2), 0)
out = np.where(isS[..., None], sk, alb); out = np.where(isC[..., None], cl, out)
out = np.where(isSh[..., None], mixc(lum * .38, np.array([.040, .030, .020]), ss(.3, .65, n1)), out)
out = np.where(isH[..., None], alb * np.array([.45, .38, .32]) * (.35 + n2[..., None]), out)
rough = np.where(isS, .60 - .15 * fw + .2 * (n3 - .5), rough)
bw = np.clip(np.maximum(np.where(isS | isC, bl, 0), sp), 0, 1); out = mixc(out, blood * (.55 + 1.3 * n3[..., None]), bw * .94); rough = rough * (1 - bw) + (.30 + .35 * n2) * bw; haut += bw * .5
out = np.where(isT[..., None], mixc(lum * np.array([.34, .24, .11]), blood, ss(.40, .60, n2) * .9), out); rough = np.where(isT, .35, rough)
# --- yeux voilés, injectés ---
f = ev[:, 1].min(); de = np.minimum(*(np.linalg.norm(pos - np.array([e[0], f, e[2]]), axis=2) for e in (eL, eR)))
ey = np.ones((RES, RES, 3)) * np.array([.42, .38, .28]); ey = mixc(ey, np.array([.22, .035, .02]), ss(.50, .85, vein2 * .7 + de * 25) * .85)
ey = mixc(ey, np.array([.34, .40, .39]), 1 - ss(.0054, .0064, de)); ey = mixc(ey, np.array([.07, .08, .08]), 1 - ss(.0014, .0026, de))
out = np.where(isE[..., None], ey, out); rough = np.where(isE, .12, rough); rough = np.where(isH, .5, rough)
out = out * (.30 + .70 * np.clip(ao * 1.2, 0, 1))[..., None]
alp = np.where(isH, np.clip(alp * 1.3 - .35 * ss(.5, .72, n1), 0, 1), 1.)
# relief fin ajouté au relief des vêtements
gy, gx = np.gradient(haut); val = (ids.max(2) > .5); val &= np.roll(val, 1, 0) & np.roll(val, -1, 0) & np.roll(val, 1, 1) & np.roll(val, -1, 1)
n = nor * 2 - 1; n[..., 0] -= np.where(val, np.clip(gx * 1.1, -.8, .8), 0); n[..., 1] -= np.where(val, np.clip(gy * 1.1, -.8, .8), 0); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-6
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055)
def save(name, rgb, a=None):
    im = bpy.data.images.new(name, RES, RES, alpha=a is not None); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color'
    px = np.ones((RES, RES, 4), np.float32); px[..., :3] = np.clip(rgb, 0, 1)
    if a is not None: px[..., 3] = a
    im.pixels.foreach_set(px.ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, name + '.webp'); im.save(quality=90)
save(PID, srgb(np.clip(out, 0, 1)), alp); nn = n * .5 + .5; nn[..., 2] = np.clip(rough, .05, 1); save(PID + 'n', nn)
print('PEAU OK', PID, round(time.time() - T0, 1), 's')
