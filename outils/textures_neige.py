# Matières de la carte « L'avant-poste » (1024², répétables), calculées ici : neige, piste tassée, roche, gabion, feuillages enneigés, panneaux.
# usage : python3 outils/textures_neige.py [neige,piste,roche,gabion,feuillage,panneaux]     (numpy, scipy, opencv, Pillow ; Blender n'est pas nécessaire)
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); T = os.path.join(R, 'tex'); N = 1024; SEL = sys.argv[1].split(',') if len(sys.argv) > 1 else None
yy, xx = np.meshgrid(np.arange(N, dtype=np.float32) / N, np.arange(N, dtype=np.float32) / N, indexing='ij')
def val(n, s, m=None, x=None, y=None):
    m = m or n; t = np.random.default_rng(s).random((m, n), dtype=np.float32); u = (xx if x is None else x) * n; v = (yy if y is None else y) * m
    i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); i %= n; j %= m; i1 = (i + 1) % n; j1 = (j + 1) % m
    return (t[j, i] * (1 - a) + t[j, i1] * a) * (1 - b) + (t[j1, i] * (1 - a) + t[j1, i1] * a) * b
def fbm(n, s, o=5, m=None, x=None, y=None):
    r = 0; a = .5; q = 0
    for k in range(o): r = r + a * val(n * 2 ** k, s + k * 17, (m or n) * 2 ** k, x, y); q += a; a *= .5
    return r / q
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def voro(n, s, x=None, y=None):   # F1, F2, identifiant, écart au germe
    g = np.random.default_rng(s); jx, jy, idt, id2 = (g.random((n, n), dtype=np.float32) for _ in range(4)); u = (xx if x is None else x) * n; v = (yy if y is None else y) * n; i = np.floor(u).astype(int); j = np.floor(v).astype(int)
    f1 = np.full((N, N), 9, np.float32); f2 = f1.copy(); d_ = np.zeros((N, N), np.float32); e_ = d_.copy(); X = d_.copy(); Y = d_.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            I = (i + a) % n; J = (j + b) % n; dx = i + a + jx[J, I] - u; dy = j + b + jy[J, I] - v; d = np.hypot(dx, dy); c = d < f1
            f2 = np.where(c, f1, np.minimum(f2, d)); d_ = np.where(c, idt[J, I], d_); e_ = np.where(c, id2[J, I], e_); X = np.where(c, dx, X); Y = np.where(c, dy, Y); f1 = np.where(c, d, f1)
    return f1, f2, d_, e_, X, Y
flou = lambda a, r: nd.gaussian_filter(a, r, mode='wrap')
def norm(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-gx, gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=2, keepdims=True)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055)
C = lambda *c: np.ones((N, N, 3), np.float32) * np.array(c, np.float32)
mix = lambda a, b, w: a * (1 - w[..., None]) + b * w[..., None]
def garde(nom, alb, h, k, ro):
    n = norm(h, k); alb = np.clip(alb, 0, 1); im = lambda a, f, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6)
    im(srgb(alb), f'{T}/{nom}.webp', 86); im(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(ro, .03, 1)], -1), f'{T}/{nom}n.webp', 90)
    a, b = np.percentile(h, (1.5, 97)); H = np.clip((h - a) / (b - a), 0, 1).reshape(512, 2, 512, 2).mean((1, 3)); im(np.repeat(H[..., None], 3, 2), f'{T}/h/{nom}.webp', 80)
    print('MATIERE', nom, 'albedo moyen', [round(float(x), 3) for x in alb.mean((0, 1))], 'pente', round(float(np.abs(n[..., 0]).mean()), 3), flush=True)
def neige():
    wx = xx + (fbm(3, 5, 3) - .5) * .10; wy = yy + (fbm(3, 6, 3) - .5) * .10
    ride = 1 - np.abs(fbm(5, 11, 4, 14, wx, wy) * 2 - 1); gros = fbm(4, 21, 4); mot = fbm(38, 31, 4); gr = np.random.default_rng(3).random((N, N), dtype=np.float32); g1 = flou(gr, 1.0); g1 = (g1 - g1.mean()) / g1.std(); f1 = voro(60, 8)[0]
    cail = ss(.34, .10, f1) * ss(.58, .72, fbm(9, 77, 3)); h = gros * .60 + ride * .30 + mot * .10 + cail * .035 + g1 * .0030
    cr = np.clip((flou(h, 14) - h) * 6, 0, 1); alb = C(.80, .835, .875) * (.94 + .10 * gros[..., None]) ; alb = mix(alb, C(.60, .69, .80), cr * .55); alb *= (1 + .020 * g1)[..., None]
    garde('neige', alb, h, 11, .62 - .10 * ride + .06 * mot)
def piste():   # neige tassée, traces de pas et de roues, un peu de terre
    gros = fbm(4, 121, 4); mot = fbm(26, 131, 4); gr = np.random.default_rng(13).random((N, N), dtype=np.float32); g1 = flou(gr, .9); g1 = (g1 - g1.mean()) / g1.std(); h = gros * .40 + mot * .22 + g1 * .005; pas = np.zeros((N, N), np.float32); r = np.random.default_rng(4)
    sem = np.zeros((90, 40), np.float32); cv2.ellipse(sem, (20, 26), (14, 23), 0, 0, 360, 1, -1); cv2.ellipse(sem, (20, 70), (11, 15), 0, 0, 360, 1, -1); sem[36:58] *= .6
    for i in range(0, 90, 7): sem[i:i + 3] *= .72
    for _ in range(64):
        a = r.uniform(0, 360) if r.random() < .5 else r.uniform(-25, 25); s = r.uniform(.72, .95); M = cv2.getRotationMatrix2D((20, 45), a, s); M[0, 2] += 60 - 20; M[1, 2] += 60 - 45; e = cv2.warpAffine(sem, M, (120, 120), flags=cv2.INTER_LINEAR); x, y = r.integers(0, N, 2); ix = (np.arange(120) + x) % N; iy = (np.arange(120) + y) % N; pas[np.ix_(iy, ix)] = np.maximum(pas[np.ix_(iy, ix)], e * r.uniform(.55, 1))
    bo = flou(pas, 5); h = h - pas * .20 + np.clip(bo - pas, 0, 1) * .16; sale = np.clip(ss(.50, .70, fbm(5, 141, 5)) * .55 + pas * .30 + ss(.62, .80, mot) * .25, 0, 1)
    alb = C(.60, .635, .67) * (.90 + .18 * gros[..., None]); alb = mix(alb, C(.30, .275, .245), sale * .62); alb = mix(alb, C(.42, .48, .56), np.clip((flou(h, 9) - h) * 5, 0, 1) * .45); alb *= (1 + .03 * g1)[..., None]
    garde('piste', alb, h, 18, .60 + .20 * sale - .16 * ss(.55, .75, gros))
def roche():   # facettes cassées à trois échelles, fissures, grain
    wx = xx + (fbm(4, 205, 4) - .5) * .16; wy = yy + (fbm(4, 206, 4) - .5) * .16; h = 0; fis = 0
    for n, s, k in ((4, 211, 1.25), (9, 222, .62), (23, 233, .24), (52, 244, .08)):
        f1, f2, a, b, X, Y = voro(n, s, wx, wy); t = a * 6.283; h = h + k * ((np.cos(t) * X + np.sin(t) * Y) * (.35 + .75 * b) + a * .34); fis = np.maximum(fis, ss(.05, .0, f2 - f1) * ss(.50, .66, fbm(6, s + 5, 3)) * (1 if n < 12 else 0))
    st = fbm(3, 241, 5, 11, wx, wy); gr = np.random.default_rng(9).random((N, N), dtype=np.float32); g1 = flou(gr, 1.1); g1 = (g1 - g1.mean()) / g1.std(); g2 = fbm(60, 251, 3); h = h * .42 + st * .20 + fbm(9, 261, 5) * .16 - fis * .030 + g1 * .0045 + g2 * .035
    cr = np.clip((flou(h, 10) - h) * 7, 0, 1); ec = np.clip((h - flou(h, 5)) * 9, 0, 1); ton = fbm(4, 271, 5)
    alb = mix(C(.128, .116, .102), C(.190, .182, .172), ss(.35, .7, ton)); alb = mix(alb, C(.110, .086, .062), ss(.55, .78, fbm(7, 281, 5)) * .5); alb *= (.70 + .60 * g2 + .05 * g1)[..., None]; alb = mix(alb, C(.040, .036, .032), np.clip(cr * .62 + fis * .45, 0, 1)); alb = mix(alb, C(.33, .32, .30), ec * .40)
    li = ss(.60, .72, fbm(14, 291, 4)) * ss(.45, .6, fbm(3, 299, 3)); alb = mix(alb, C(.24, .245, .20), li * .4); garde('roche', alb, h, 34, .80 + .14 * cr - .10 * ec)
def gabion():   # toile épaisse tendue derrière un treillis soudé, un motif = 1,2 m
    f = 16; u = xx * f; v = yy * f; du = np.abs(u - np.round(u)) / f; dv = np.abs(v - np.round(v)) / f; r = .0021; fil = np.maximum(ss(r * 1.5, r * .6, du), ss(r * 1.5, r * .6, dv)); gon = (np.sin(np.pi * (u % 1)) * np.sin(np.pi * (v % 1))) ** .6
    tr = (np.sin(xx * 6.2832 * 170) * np.sin(yy * 6.2832 * 170)); gros = fbm(4, 311, 5); pl = fbm(7, 321, 4, 3); h = gon * .085 + pl * .22 + tr * .0045 + fil * .10
    cou = ss(.52, .78, fbm(6, 331, 5, 2)); alb = C(.300, .288, .255) * (.72 + .55 * gros[..., None]); alb = mix(alb, C(.165, .152, .130), cou * .60); alb = mix(alb, C(.42, .41, .385), ss(.6, .8, fbm(9, 341, 4)) * .35); alb *= (1 + .05 * tr - .16 * (1 - gon))[..., None]; alb = mix(alb, C(.15, .148, .142), fil * .85); garde('gabion', alb, h, 20, .90 - .45 * fil)
def feuillage():
    im = np.asarray(Image.open(f'{R}/feuillage.webp').convert('RGBA')).astype(np.float32) / 255; O = im.copy(); r = np.random.default_rng(6); br = lambda n, s, o=4: fbm(n, s, o)
    blanc = lambda k: np.stack([.86 * k, .90 * k, .95 * k], -1); g1 = br(70, 501, 3); g2 = br(24, 511, 4); g3 = br(9, 521, 4)
    O[..., :3] = np.clip(O[..., :3] * np.array([.80, .86, .90]), 0, 1)     # aiguilles plus sombres et plus froides
    for y0, h0 in ((6, 268), (284, 240)):       # branches vues de dessus : la neige s'amasse le long de la tige et sur les rameaux
        s = np.s_[y0:y0 + h0, 392:1018]; a = O[s][..., 3]; hh, ww = a.shape; Y, X = np.mgrid[0:hh, 0:ww].astype(np.float32); d = np.abs(Y - hh / 2) / (hh / 2); t = X / ww; plein = flou(a, 5); q = .66 - d * .62 + (g2[s] - .5) * 1.5 + (g3[s] - .5) * 1.0 - .30 * ss(.80, 1.0, t); k = ss(.42, .56, q) * ss(.35, .60, plein)
        om = np.clip(.80 + .30 * (g1[s] - .5) * 2 + .16 * ss(.42, .75, q) - .10, .55, 1.04); O[s][..., :3] = O[s][..., :3] * (1 - k[..., None]) + blanc(om) * k[..., None]; O[s][..., 3] = np.maximum(a, k)
    s = np.s_[4:1018, 4:380]; a = O[s][..., 3]; L = O[s][..., :3].mean(2); hh, ww = a.shape      # sapin entier : neige sur le dessus de chaque branche
    des = np.clip(L - np.roll(flou(L, 3), -7, 0) * .0 - flou(L, 9), -1, 1); vide = 1 - np.roll(flou(a, 2.5), 5, 0); q = ss(.0, .05, des) * .50 + vide * .75 + (g2[s] - .5) * 1.5 + (g3[s] - .5) * .5; k = ss(.40, .62, q) * ss(.30, .6, flou(a, 1.6)); om = np.clip(.78 + .5 * (g1[s] - .5), .5, 1.0)
    O[s][..., :3] = O[s][..., :3] * (1 - k[..., None]) + blanc(om) * k[..., None]; O[s][..., 3] = np.maximum(a, k * .98)
    for (x0, y0, w, h0), se in (((394, 536, 312, 232), 0), ((710, 536, 310, 232), 1)):      # herbes sèches givrées
        s = np.s_[y0:y0 + h0, x0:x0 + w]; c = O[s][..., :3].mean(2, keepdims=True); O[s][..., :3] = np.clip(c * np.array([1.35, 1.18, .88]) * .95, 0, 1); Y = np.mgrid[0:h0, 0:w][0] / h0; k = ss(.45, .7, g2[s] + .35 * (1 - Y) - .1) * .75; O[s][..., :3] = O[s][..., :3] * (1 - k[..., None]) + blanc(np.full((h0, w), .92)) * k[..., None]
    # drapeau, à la place des fougères et des ronces : (392, 780) 452 × 238
    D = 4; W, H = 452 * D, 238 * D; d = Image.new('RGB', (W, H)); g = ImageDraw.Draw(d)
    for i in range(13): g.rectangle((0, H * i / 13, W, H * (i + 1) / 13), fill=(172, 30, 45) if i % 2 == 0 else (238, 236, 230))
    cw, ch = W * .40, H * 7 / 13; g.rectangle((0, 0, cw, ch), fill=(38, 44, 86)); ra = H * .0308
    for j in range(9):
        for i in range(6 if j % 2 == 0 else 5):
            cx = cw * ((i * 2 + 1 if j % 2 == 0 else i * 2 + 2) / 12); cy = ch * (j + 1) / 10; g.polygon([(cx + np.sin(k * np.pi / 5) * ra * (1 if k % 2 == 0 else .382), cy - np.cos(k * np.pi / 5) * ra * (1 if k % 2 == 0 else .382)) for k in range(10)], fill=(240, 238, 232))
    O[770:1024, 384:1024] = 0; f = np.asarray(d.resize((452, 238), Image.LANCZOS)).astype(np.float32) / 255; tr = .94 + .06 * np.sin(np.arange(238)[:, None] * 2.1) * np.sin(np.arange(452)[None] * 2.1); s = np.s_[780:1018, 392:844]; O[s][..., :3] = f * tr[..., None]; O[s][..., 3] = 1
    # buisson nu et enneigé : (850, 780) 170 × 238
    d = Image.new('RGBA', (170 * D, 238 * D), (0, 0, 0, 0)); g = ImageDraw.Draw(d)
    def tige(x, y, a, l, e, n):
        X, Y = x + np.cos(a) * l, y + np.sin(a) * l; g.line((x, y, X, Y), fill=(70, 58, 48, 255), width=max(3, int(e)))
        if e > 5 or r.random() < .6: g.line((x, y - e * .7, X, Y - e * .6), fill=(226, 233, 242, 255), width=max(3, int(e * .8)))
        if n:
            for _ in range(3): tige(x + (X - x) * r.uniform(.5, 1), y + (Y - y) * r.uniform(.5, 1), a + r.uniform(-.75, .75), l * r.uniform(.55, .8), e * .62, n - 1)
    for _ in range(9): tige(85 * D + r.uniform(-60, 60), 236 * D, -np.pi / 2 + r.uniform(-.75, .75), 78 * D * r.uniform(.6, 1), 13, 4)
    O[780:1018, 850:1020] = np.asarray(d.resize((170, 238), Image.LANCZOS)).astype(np.float32) / 255
    # couleur étendue sous les bords transparents : pas de liseré sombre
    c = O[..., :3].copy(); a = O[..., 3]; p = (a > .5).astype(np.float32); s1 = np.stack([nd.gaussian_filter(c[..., i] * p, 3) for i in range(3)], -1); w = nd.gaussian_filter(p, 3)[..., None]; c = np.where((a > .5)[..., None], c, s1 / np.maximum(w, 1e-3)); O[..., :3] = c
    Image.fromarray((np.clip(O, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{R}/feuillage-neige.webp', quality=90, method=6, exact=True); print('FEUILLAGE', os.path.getsize(f'{R}/feuillage-neige.webp') >> 10, 'Ko')
def panneaux():
    im = Image.open(f'{R}/enseignes.webp').convert('RGB'); g = ImageDraw.Draw(im); r = np.random.default_rng(8); P = [p for p in ('/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(p)][0]
    def pan(x, y, w, h, fond, enc, L, bord=None, rayures=False):
        D = 3; q = Image.new('RGB', (w * D, h * D), fond); d = ImageDraw.Draw(q)
        if rayures:
            for i in range(-h, w, 28): d.polygon([(i * D, 14 * D), ((i + 14) * D, 14 * D), ((i + 28) * D, 0), ((i + 14) * D, 0)], fill=(24, 23, 21))
        if bord: d.rectangle((5 * D, 5 * D, w * D - 5 * D, h * D - 5 * D), outline=bord, width=2 * D)
        for t, cy, s in L:
            f = ImageFont.truetype(P, int(s * D)); b = d.textbbox((0, 0), t, font=f)
            while b[2] - b[0] > w * D * .90: s *= .95; f = ImageFont.truetype(P, int(s * D)); b = d.textbbox((0, 0), t, font=f)
            d.text((w * D / 2 - (b[0] + b[2]) / 2, cy * h * D - (b[1] + b[3]) / 2), t, font=f, fill=enc)
        im.paste(q.resize((w, h), Image.LANCZOS), (x, y))
    creme = (222, 216, 200); pan(0, 384, 512, 144, (46, 58, 44), creme, [('AVANT-POSTE NORD', .36, 56), ('ALTITUDE 1 840 m', .74, 30)], creme); pan(512, 384, 512, 256, (196, 154, 34), (26, 24, 20), [('ACCÈS INTERDIT', .40, 66), ('ZONE MILITAIRE', .66, 40), ('LES SENTINELLES TIRENT SANS SOMMATION', .85, 21)], (26, 24, 20), True)
    pan(0, 528, 256, 48, (46, 58, 44), creme, [('HÉLIPORT  →', .5, 32)], creme); pan(256, 528, 256, 48, (150, 34, 26), creme, [('MUNITIONS', .5, 32)], creme); pan(0, 576, 256, 64, (222, 218, 206), (28, 28, 28), [('PARC À VÉHICULES', .5, 30)], (28, 28, 28)); pan(256, 576, 256, 64, (222, 218, 206), (160, 30, 24), [('INFIRMERIE', .5, 36)], (160, 30, 24)); pan(512, 640, 512, 144, (46, 58, 44), creme, [('HÉLIPORT', .40, 72), ('POINT D’ÉVACUATION', .80, 28)], creme)
    a = np.asarray(im).astype(np.float32) / 255; b = lambda n, s: fbm(n, s, 5); us = ss(.60, .72, b(9, 601)) * .55; gr = .84 + .26 * b(30, 611); coul = 1 - .22 * ss(.5, .8, fbm(26, 621, 4, 4)); m = np.zeros((N, N), np.float32); m[384:528, :512] = 1; m[384:640, 512:] = 1; m[528:640, :512] = 1; m[640:784, 512:] = 1; z = a * (gr * coul)[..., None]; z = z * (1 - us[..., None]) + np.array([.34, .32, .29]) * gr[..., None] * us[..., None]; ne = ss(.60, .75, b(14, 631)) * .8; z = z * (1 - ne[..., None]) + np.array([.86, .89, .93]) * ne[..., None]; a = a * (1 - m[..., None]) + z * m[..., None]
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{R}/enseignes-avantposte.webp', quality=88, method=6); print('PANNEAUX ok')
for n, f in dict(neige=neige, piste=piste, roche=roche, gabion=gabion, feuillage=feuillage, panneaux=panneaux).items():
    if not SEL or n in SEL: f()
