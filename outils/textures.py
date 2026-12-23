# Matériaux de la ville (1024², répétables) : photos Poly Haven CC0 + usure calculée.
# usage : blender -b --python textures.py -- <src textures> <sortie> [couches séparées par des virgules : 0 à 15, herbe, sousbois, rocaille, lino, carreau, plafond, murh, email]
import bpy, sys, os, time
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[:2]; SEL = A[2].split(',') if len(A) > 2 else None
os.makedirs(OUT, exist_ok=True); N = 1024
yy, xx = np.meshgrid(np.arange(N, dtype=np.float32) / N, np.arange(N, dtype=np.float32) / N, indexing='ij')
def val(n, s, m=None, x=None, y=None):
    m = m or n; t = np.random.default_rng(s).random((m, n), dtype=np.float32)
    u = (xx if x is None else x) * n; v = (yy if y is None else y) * m; i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
    i %= n; j %= m; i1 = (i + 1) % n; j1 = (j + 1) % m
    return (t[j, i] * (1 - a) + t[j, i1] * a) * (1 - b) + (t[j1, i] * (1 - a) + t[j1, i1] * a) * b
def fbm(n, s, o=5, m=None, x=None, y=None):
    r = 0; a = .5; q = 0
    for k in range(o): r = r + a * val(n * 2 ** k, s + k * 17, (m or n) * 2 ** k, x, y); q += a; a *= .5
    return r / q
def voro(n, s, x=None, y=None, m=None):
    m = m or n; g = np.random.default_rng(s); jx = g.random((m, n), dtype=np.float32); jy = g.random((m, n), dtype=np.float32); idt = g.random((m, n), dtype=np.float32)
    u = (xx if x is None else x) * n; v = (yy if y is None else y) * m; i = np.floor(u).astype(int); j = np.floor(v).astype(int)
    f1 = np.full((N, N), 9, np.float32); f2 = f1.copy(); d_ = np.zeros((N, N), np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            I = (i + a) % n; J = (j + b) % m; d = np.hypot(i + a + jx[J, I] - u, j + b + jy[J, I] - v)
            c = d < f1; f2 = np.where(c, f1, np.minimum(f2, d)); d_ = np.where(c, idt[J, I], d_); f1 = np.where(c, d, f1)
    return f1, f2, d_
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def mix(a, b, w): 
    a = np.asarray(a, np.float32); b = np.asarray(b, np.float32); w = np.asarray(w)
    return a * (1 - w[..., None]) + b * w[..., None]
C = lambda *c: np.ones((N, N, 3), np.float32) * np.array(c, np.float32)
def flou(a, r):
    f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.rfftfreq(N)[None, :] ** 2
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * r * r * f), (N, N)).astype(np.float32)
def photo(nom, f='diff', lineaire=True):
    im = bpy.data.images.load(os.path.join(SRC, nom, f + '.jpg')); im.colorspace_settings.name = 'Non-Color'
    if im.size[0] != N: im.scale(N, N)
    p = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(N, N, 4)[..., :3].copy()
    return np.where(p <= .04045, p / 12.92, ((p + .055) / 1.055) ** 2.4) if lineaire and f == 'diff' else p
def grain(nom, r=12):   # détail photographique seul, centré sur 1
    l = photo(nom).mean(2); return l / (flou(l, r) + 1e-3)
def norm(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-gx, -gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=2, keepdims=True)
def pn(n, k=1.): n = n * 2 - 1; n[..., :2] *= k; return n / np.linalg.norm(n, axis=2, keepdims=True)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055)
VIG = {}
def save(i, nom, alb, n, r):
    ref = f'{i:02d}' if isinstance(i, int) else i
    for suf, px3 in (('', srgb(np.clip(alb, 0, 1))), ('n', np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(r, .03, 1)], -1))):
        im = bpy.data.images.new(nom + suf, N, N); im.colorspace_settings.name = 'Non-Color'; px = np.ones((N, N, 4), np.float32); px[..., :3] = np.clip(px3, 0, 1)
        im.pixels.foreach_set(px.ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, f'{ref}{suf}.webp'); im.save(quality=84 if suf == '' else 88)
    m = np.concatenate([np.clip(srgb(np.clip(alb, 0, 1)), 0, 1)[::4, ::4], (n * .5 + .5)[::4, ::4], np.repeat(r[::4, ::4, None], 3, 2)], 0)
    np.save(os.path.join(OUT, f'v{ref}.npy'), m.astype(np.float16)); print('COUCHE', i, nom, 'albedo moyen', [round(float(x), 3) for x in alb.mean((0, 1))], flush=True)

def asphalte():
    g = grain('coast_sand_01', 5); g2 = grain('aerial_grass_rock', 9); f1, f2, idc = voro(150, 3); st = ss(.42, .2, f1) * ss(.35, .75, idc)
    big = fbm(3, 11); wx = xx + (fbm(6, 21) - .5) * .06; wy = yy + (fbm(6, 22) - .5) * .06; a, b, _ = voro(5, 9, wx, wy); a2, b2, _ = voro(17, 10, wx, wy)
    cr = np.maximum(ss(.022, .006, b - a), ss(.040, .012, b2 - a2) * ss(.56, .66, big)); cr *= ss(.2, .45, fbm(30, 5, 2))
    alb = C(.060, .058, .056) * (.7 + .45 * g[..., None] * (.6 + .4 * g2[..., None])) * (.72 + .6 * big[..., None]); alb = mix(alb, C(.16, .15, .14) * (.6 + .8 * idc[..., None]), st * .55)
    alb = mix(alb, C(.012, .011, .010), cr * .9); alb = mix(alb, C(.085, .070, .052), ss(.55, .8, fbm(7, 31)) * .45); t = ss(.62, .66, fbm(4, 71, 3)); alb = mix(alb, alb * .62, t)
    h = st * .5 + g * .25 - cr * 2.2 + t * .3; return alb, norm(h, 1.3), .86 - .10 * st + .08 * (g - 1) - .12 * t
def trottoir():
    n = 3; u = xx * n; v = yy * n; fx = np.abs((u + .5) % 1 - .5); fy = np.abs((v + .5) % 1 - .5); w = (fbm(40, 2, 2) - .5) * .02; j = np.minimum(fx, fy) + w; jo = ss(.022, .010, j)
    idd = np.random.default_rng(4).random((n, n))[np.floor(v).astype(int) % n, np.floor(u).astype(int) % n]; g = grain('coast_sand_01', 7); big = fbm(4, 8)
    a, b, _ = voro(6, 19, xx + (fbm(8, 1) - .5) * .05, yy + (fbm(8, 2) - .5) * .05); cr = ss(.018, .005, b - a) * ss(.5, .6, fbm(3, 77))
    alb = C(.215, .200, .180) * (.72 + .28 * g[..., None]) * (.72 + .32 * idd[..., None]) * (.65 + .65 * big[..., None]); sp = ss(.70, .76, fbm(22, 40, 3)); alb = mix(alb, alb * .4, sp * .7)
    alb = mix(alb, C(.030, .027, .022), np.maximum(jo, cr) * .9); alb = mix(alb, C(.095, .075, .050), ss(.52, .8, fbm(5, 50)) * .55)
    return alb, norm(-jo * 2.4 - cr * 1.8 + g * .35 + idd * .3, 1.4), .82 - .1 * sp
def pierre():   # façade en pierre de taille, suie et coulures
    R = 8; v = yy * R; row = np.floor(v).astype(int) % R; u = (xx * 4 + .5 * (row % 2)); fx = np.abs((u + .5) % 1 - .5) / 4; fy = np.abs((v + .5) % 1 - .5) / R; j = np.minimum(fx, fy) + (fbm(60, 7, 2) - .5) * .002; jo = ss(.0052, .0024, j)
    idd = np.random.default_rng(6).random((R, 4))[row, np.floor(u).astype(int) % 4]; g = grain('coast_sand_01', 16); g3 = grain('rocky_terrain_02', 20); big = fbm(3, 15)
    alb = C(.43, .375, .295) * (.78 + .22 * g[..., None]) * (.90 + .10 * g3[..., None]) * (.80 + .24 * idd[..., None]) * (.66 + .62 * big[..., None])
    coul = fbm(26, 33, 4, 3); alb = mix(alb, C(.055, .048, .040), ss(.48, .82, coul * .65 + fbm(4, 34) * .4) * .72); ecl = ss(.67, .69, fbm(9, 60, 5)); alb = mix(alb, C(.50, .44, .35) * (.6 + .5 * g3[..., None]), ecl * .8)
    alb = mix(alb, C(.12, .10, .08), jo * .75); return alb, norm(-jo * 2 - ecl * 1.6 + g * .3 + g3 * .3, 1.4), .84 + .06 * (big - .5)
def brique():
    R = 28; K = 8; v = yy * R; row = np.floor(v).astype(int) % R; wob = (fbm(50, 3, 2) - .5) * .05; u = xx * K + .5 * (row % 2) + wob * .4; fx = np.abs((u + .5) % 1 - .5) / K; fy = np.abs((v + wob + .5) % 1 - .5) / R; j = np.minimum(fx, fy); jo = ss(.0052, .0030, j)
    r = np.random.default_rng(8); q = (row, np.floor(u).astype(int) % K); i1 = r.random((R, K))[q]; i2 = r.random((R, K))[q]; g = grain('coast_sand_01', 9); g3 = grain('rocky_terrain_02', 14); big = fbm(4, 25)
    alb = mix(C(.215, .070, .042), C(.105, .046, .034), i1) ; alb = mix(alb, C(.30, .13, .075), ss(.75, 1, i2) * .8); alb = alb * (.55 + .45 * g3[..., None]) * (.7 + .3 * g[..., None]) * (.65 + .7 * big[..., None])
    alb = mix(alb, C(.20, .185, .16) * (.5 + .5 * g[..., None]), jo); s = ss(.45, .85, fbm(22, 43, 4, 3) * .6 + fbm(4, 44) * .45); alb = mix(alb, C(.030, .026, .022), s * .72); m = ss(.70, .72, fbm(11, 70, 4)) * (1 - jo); alb = mix(alb, C(.26, .11, .07) * (.4 + .7 * g3[..., None]), m)
    return alb, norm(-jo * 1.9 - m * 1.5 + g3 * .45 + i1 * .35, 1.6), .87 - .05 * i1
def beton():
    n = 2; fx = np.abs((xx * n + .5) % 1 - .5) / n; fy = np.abs((yy * n + .5) % 1 - .5) / n; j = np.minimum(fx, fy); jo = ss(.0036, .0016, j); g = grain('coast_sand_01', 18); big = fbm(3, 5); mid = fbm(12, 6)
    q = ((np.floor(yy * n) * 3 + np.floor(xx * n)) % 4) / 4; cx = np.minimum(np.abs((xx * n) % 1 - .2), np.abs((xx * n) % 1 - .8)); cy = np.minimum(np.abs((yy * n) % 1 - .2), np.abs((yy * n) % 1 - .8)); tr = ss(.016, .012, np.hypot(cx, cy))
    a, b, _ = voro(4, 29, xx + (fbm(7, 1) - .5) * .09, yy + (fbm(7, 2) - .5) * .09); cr = ss(.012, .003, b - a) * ss(.42, .55, fbm(3, 78)); bul = ss(.20, .10, voro(70, 12)[0]) * ss(.6, .9, voro(70, 12)[2])
    alb = C(.255, .245, .225) * (.80 + .20 * g[..., None]) * (.86 + .14 * q[..., None]) * (.62 + .50 * big[..., None] + .26 * mid[..., None]); alb = mix(alb, C(.045, .040, .034), ss(.46, .84, fbm(24, 63, 4, 2) * .62 + fbm(4, 64) * .43) * .75)
    ro = ss(.70, .80, fbm(20, 80, 4, 3)) * ss(.5, .7, fbm(4, 81)); alb = mix(alb, C(.17, .070, .025), ro * .7); alb = mix(alb, C(.03, .028, .025), np.maximum(np.maximum(jo * .7, tr * .9), np.maximum(cr, bul * .6)))
    return alb, norm(-jo - tr * 2 - cr * 2 - bul * 1.4 + g * .3 + mid * .8, 1.3), .83 - .06 * big
def ardoise(): a = photo('roof_slates_03'); r = photo('roof_slates_03', 'arm')[..., 1]; l = a.mean(2, keepdims=True); return (l * .6 + a * .4) * np.array([.62, .66, .74]) * (.6 + .6 * fbm(4, 3)[..., None]), pn(photo('roof_slates_03', 'nor')), np.clip(r * .9, .25, 1)
def bois(): a = photo('weathered_brown_planks'); return a * (.55 + .55 * fbm(4, 3)[..., None]), pn(photo('weathered_brown_planks', 'nor')), photo('weathered_brown_planks', 'arm')[..., 1]
def metal():    # tôle peinte (gris neutre, à teinter) mangée par la rouille
    big = fbm(4, 5, 6); n2 = fbm(18, 6, 5); f = big * .62 + n2 * .38; ro = ss(.505, .530, f); g = grain('rocky_terrain_02', 10); g1 = grain('coast_sand_01', 8); cloque = ss(.47, .505, f) * (1 - ro)
    alb = C(.46, .46, .46) * (.82 + .18 * g1[..., None]) * (.7 + .5 * fbm(6, 9)[..., None]); rc = mix(C(.135, .047, .016), C(.040, .017, .009), ss(.35, .65, fbm(26, 13))); rc = mix(rc, C(.25, .105, .035), ss(.62, .75, fbm(40, 14, 4)) * .7) * (.5 + .5 * g[..., None])
    alb = mix(alb, rc, ro); alb = mix(alb, C(.10, .05, .025), cloque * .5); co = ss(.55, .8, fbm(34, 23, 4, 3)) * (1 - ro); alb = mix(alb, C(.11, .055, .028), co * .55)
    return alb, norm(cloque * .8 - ro * .9 + ro * g * .7, 1.4), np.where(ro > .5, .86, .42 + .25 * co)
def gravats():   # débris de trois tailles, couverts de poussière de plâtre, quelques éclats de brique
    a = photo('rocky_terrain_02'); l = a.mean(2, keepdims=True); l = l / l.mean()
    def lit(n, s, amp, seuil):
        wx = xx + (fbm(n * 2, s + 1, 4) - .5) * amp; wy = yy + (fbm(n * 2, s + 2, 4) - .5) * amp; f1, f2, i = voro(n, s, wx, wy); e = ss(.03, .20, f2 - f1) * (i > seuil); an = i * 97.0; pente = np.sin(wx * 6.2832 * n * .5 + an) * np.cos(wy * 6.2832 * n * .5 + an * 1.7)
        return e, i, e * (.55 + .45 * i + .22 * pente)
    e1, i1, h1 = lit(13, 3, .075, .52); e2, i2, h2 = lit(31, 4, .034, .30); e3, i3, h3 = lit(74, 5, .014, .12)
    h = np.maximum(np.maximum(h1 * 1.25, h2 * .72), h3 * .40); quel = np.where(h1 * 1.25 >= h, i1, np.where(h2 * .72 >= h, i2, i3)); q2 = (quel * 41.7) % 1
    gris = C(.27, .25, .222) * (.62 + .62 * q2[..., None]); col = mix(gris, C(.20, .098, .066) * (.7 + .5 * q2[..., None]), (q2 > .80) * .85); col = mix(col, C(.40, .375, .33), (q2 < .13) * .8)
    pous = ss(.35, .75, fbm(5, 9, 6)); col = mix(col, C(.27, .245, .21), .35 + .35 * pous)
    alb = col * (.20 + .95 * ss(.0, .55, h)[..., None]) * (.45 + .55 * l) * (.8 + .4 * fbm(4, 19)[..., None]); return alb, norm(h * 3.4 + (l[..., 0] - 1) * .5, 1.5), np.full((N, N), .92)
def terre(): a = photo('brown_mud_leaves_01'); return a * .85, pn(photo('brown_mud_leaves_01', 'nor')), np.clip(photo('brown_mud_leaves_01', 'arm')[..., 1], .3, 1)
def rideau():
    R = 24; v = (yy * R) % 1; h = np.sin(v * np.pi) ** .6; big = fbm(4, 5, 6); f = big * .6 + fbm(20, 6, 5, 5) * .4; ro = ss(.53, .56, f); g = grain('rocky_terrain_02', 10); s = fbm(30, 9, 4, 3)
    alb = C(.33, .335, .33) * (.45 + .6 * h[..., None]) * (.6 + .7 * s[..., None]); alb = mix(alb, C(.13, .048, .018) * (.45 + .6 * g[..., None]), ro); alb = mix(alb, C(.07, .045, .03), ss(.5, .8, s) * .5); alb = mix(alb, C(.02, .017, .015), ss(.12, .03, v) * .85)
    return alb, norm(h * 3.2 - ro * .4, 1.3), np.where(ro > .5, .85, .50)
def crepi():    # enduit qui tombe et laisse voir la brique
    ab, nb, _ = brique(); f = fbm(4, 45, 6); p = ss(.560, .572, f); bord = ss(.535, .565, f) * (1 - p); g = grain('coast_sand_01', 14); big = fbm(3, 16); a, b, _ = voro(6, 49, xx + (fbm(9, 1) - .5) * .08, yy + (fbm(9, 2) - .5) * .08); cr = ss(.014, .004, b - a) * ss(.40, .52, f) * (1 - p)
    alb = C(.42, .345, .235) * (.76 + .24 * g[..., None]) * (.62 + .62 * big[..., None]); alb = mix(alb, C(.055, .046, .038), ss(.48, .84, fbm(24, 53, 4, 3) * .62 + fbm(4, 54) * .42) * .75); alb = mix(alb, C(.50, .46, .38), bord * .5); alb = mix(alb, C(.04, .035, .03), cr * .9); alb = mix(alb, ab * .85, p)
    n = norm((1 - p) * 3.5 + g * .3 - cr * 1.5, 1.4); n = np.where(p[..., None] > .5, nb, n); return alb, n, np.full((N, N), .88)
def interieur():    # papier peint défraîchi, plâtre, moisissure
    m = (np.sin(xx * 2 * np.pi * 12) * .5 + .5); r = ss(.72, .9, np.sin(xx * 2 * np.pi * 12) * np.cos(yy * 2 * np.pi * 12)); f = fbm(4, 65, 6); p = ss(.55, .565, f); g = grain('coast_sand_01', 16)
    alb = mix(C(.27, .235, .165), C(.21, .19, .145), ss(.4, .6, m)); alb = mix(alb, C(.16, .10, .07), r * .6); alb = mix(alb, C(.36, .34, .30), p); alb = alb * (.8 + .2 * g[..., None]) * (.55 + .7 * fbm(3, 7)[..., None])
    alb = mix(alb, C(.035, .035, .022), ss(.52, .8, fbm(7, 88, 6)) * .85); alb = mix(alb, C(.12, .085, .045), ss(.5, .8, fbm(20, 89, 4, 3)) * .55); return alb, norm((1 - p) * 1.4 + g * .3, 1.2), np.full((N, N), .86)
def tissu():
    t = np.sin(xx * 2 * np.pi * 110) * .5 + .5; u = np.sin(yy * 2 * np.pi * 110) * .5 + .5; ch = ((np.floor(xx * 220) + np.floor(yy * 220)) % 2); h = np.where(ch > 0, t, u); pl = fbm(5, 3, 4, 9); big = fbm(4, 4)
    alb = C(.34, .33, .31) * (.6 + .4 * h[..., None]) * (.6 + .7 * pl[..., None]); alb = mix(alb, C(.07, .055, .038), ss(.45, .78, big) * .75); return alb, norm(h * .4 + pl * 5, 1.2), np.full((N, N), .93)
def fenetres():
    """atlas 4 x 2 : 0 sale, 1 rideaux, 2 fêlée, 3 béante, 4 planches, 5 volets, 6 vitrine sale, 7 vitrine brisée"""
    alb = np.zeros((N, N, 3), np.float32); h = np.zeros((N, N), np.float32); r = np.full((N, N), .8, np.float32); pl = photo('weathered_brown_planks'); pn_ = pn(photo('weathered_brown_planks', 'nor')); nn = None
    W, H_ = 256, 512; ov = {}
    for k in range(8):
        c, l = k % 4, k // 4; sl = (slice(l * H_, l * H_ + H_), slice(c * W, c * W + W)); u = (np.arange(W) + .5)[None, :] / W * np.ones((H_, 1)); v = (np.arange(H_) + .5)[:, None] / H_ * np.ones((1, W)); d = fbm(6, 100 + k)[sl]; d2 = fbm(40, 120 + k, 3)[sl]; coul = fbm(40, 140 + k, 4, 6)[sl]
        if k in (4, 5):
            if k == 4:
                a = np.full((H_, W, 3), .012, np.float32); hh = np.zeros((H_, W)); g = np.random.default_rng(3)
                for i in range(7):
                    yc = .06 + i * .143 + g.uniform(-.02, .02); an = g.uniform(-.10, .10); t = v - yc - (u - .5) * an * .5; m = (np.abs(t) < .058) & (u > g.uniform(0, .05)) & (u < 1 - g.uniform(0, .05)); oy = g.integers(0, 900); P = np.roll(pl.transpose(1, 0, 2), oy, 0)[:H_, :W]; a = np.where(m[..., None], P * g.uniform(.6, 1.1), a); hh = np.where(m, 1 + i % 2 * .5 + ss(.058, .05, np.abs(t)) * .3, hh)
                rr = np.full((H_, W), .85)
            else:
                la = (v * 26) % 1; cad = (u % .5 < .05) | (u % .5 > .45) | (v < .03) | (v > .97) | (np.abs(v - .5) < .025); hh = np.where(cad, 1.2, la); a = np.array([.085, .125, .11]) * (.35 + .75 * np.where(cad, 1, la))[..., None] * (.5 + .8 * d[..., None]); e = ss(.55, .6, d * .6 + d2 * .4); a = mix(a, np.array([.20, .16, .12]) * (.4 + d2[..., None]), e * .8); a[np.abs(u - .5) < .006] *= .15; rr = np.full((H_, W), .75)
        else:
            shop = k >= 6; bx = .045 if not shop else .03; by = .03 if not shop else .02
            cad = (u < bx) | (u > 1 - bx) | (v < by) | (v > 1 - by)
            if not shop: cad |= (np.abs(u - .5) < .04) | (np.abs(v - .36) < .012) | (np.abs(v - .68) < .012)
            verre = np.array([.030, .036, .038]) * (.5 + d[..., None]); sale = ss(.35, .75, d * .5 + coul * .5); verre = mix(verre, np.array([.115, .10, .078]) * np.ones((H_, W, 3)), sale * .75); rr = .07 + .55 * sale
            if k == 1: ri = .5 + .5 * np.sin(u * 60 + 3 * np.sin(v * 5)); m = ss(.32, .28, np.minimum(u, 1 - u)); verre = mix(verre, np.array([.21, .18, .14]) * (.35 + .65 * ri[..., None]) * (.4 + .8 * d[..., None]), m * .85)
            if k in (2, 3, 7):
                g = np.random.default_rng(50 + k); cx, cy = g.uniform(.3, .7), g.uniform(.35, .7); an = np.arctan2((v - cy) * 2, u - cx); ra = np.hypot((v - cy) * 2, u - cx); star = np.interp(an, np.linspace(-np.pi, np.pi, 40), np.r_[(lambda q: q)(g.uniform(.25, 1, 39)), 0.5]); R_ = {2: .30, 3: 1.6, 7: 1.0}[k] * star; tr = ra < R_
                ray = np.abs(((an / np.pi * 11 + (d2 - .5) * .4) % 1) - .5) < .02 + .004 / (ra + .05); fel = (ray & (ra < R_ * 2.6)) & ~tr; verre = np.where(fel[..., None], .32, verre); verre = np.where(tr[..., None], np.array([.007, .006, .006]), verre); rr = np.where(tr, .97, np.where(fel, .5, rr))
                bo = (np.abs(ra - R_) < .012); verre = np.where(bo[..., None], .22, verre)
            cb = np.array([.36, .34, .30]) if not shop else np.array([.060, .065, .06]); ca = cb * (.45 + .75 * d[..., None]); e = ss(.52, .58, d * .5 + d2 * .5); ca = mix(ca, np.array([.13, .095, .065]) * np.ones((H_, W, 3)), e * .8); a = np.where(cad[..., None], ca, verre); hh = np.where(cad, 1.0, 0); rr = np.where(cad, .72, rr)
        alb[sl] = a; h[sl] = hh; r[sl] = rr
    return alb, norm(h * 1.3, 1.2), r
# matières de la vallée : elles remplacent des couches inutilisées par cette carte (voir « couches » dans js/cartes.js)
def lum1(a): l = a.mean(2, keepdims=True); return l / l.mean()
def herbe():    # herbe rase mouillée, brins couchés, quelques feuilles mortes
    a = photo('forrest_ground_01'); l = lum1(a); vert = ss(-.02, .05, a[..., 1] - a[..., 0]); g = grain('forrest_ground_01', 14); big = fbm(3, 211); mid = fbm(9, 212)
    br = np.clip(fbm(90, 213, 3, 26, xx + (fbm(5, 214) - .5) * .25, yy + (fbm(5, 215) - .5) * .12), 0, 1); br2 = np.clip(fbm(34, 216, 3, 96, xx + (fbm(6, 217) - .5) * .12, yy + (fbm(6, 218) - .5) * .25), 0, 1); br = np.where(fbm(7, 219) > .5, br, br2)
    col = mix(C(.060, .072, .024), C(.105, .098, .038), ss(.35, .7, big * .6 + mid * .4)); col = mix(col, C(.115, .085, .045), (1 - vert) * .55); alb = col * (.35 + 1.3 * br[..., None]) * (.45 + .55 * l) * (.75 + .5 * mid[..., None])
    return alb, norm(br * 2.6 + g * .5 + mid * 2, 1.4), np.clip(.80 - .12 * br, .3, 1)
def sousbois():    # aiguilles, brindilles et feuilles mortes
    a = np.rot90(photo('forrest_ground_01')).copy(); l = lum1(a); g = np.rot90(grain('forrest_ground_01', 10)).copy(); big = fbm(3, 231); mid = fbm(11, 232)
    ai = fbm(70, 233, 3, 70, xx + (fbm(26, 234, 3) - .5) * .10, yy + (fbm(26, 235, 3) - .5) * .10); col = mix(C(.082, .052, .030), C(.050, .036, .022), ss(.35, .65, big)); col = mix(col, C(.058, .066, .024), ss(.56, .70, fbm(5, 236)) * .75)
    alb = col * (.30 + .85 * l) * (.55 + .85 * ai[..., None]) * (.75 + .5 * mid[..., None]); return alb, norm(ai * 1.8 + g * .9 + mid * 2.5, 1.5), np.full((N, N), .88)
def rocaille():    # paroi : bancs de roche érodés, fissures, lichen et mousse dans les creux
    wx = xx + (fbm(4, 251) - .5) * .22; wy = yy + (fbm(4, 252) - .5) * .13; rid = lambda n, s, m, o=4: 1 - np.abs(2 * fbm(n, s, o, m, wx, wy) - 1)
    st = fbm(3, 253, 6, 11, wx, wy); r1 = rid(4, 254, 7); r2 = rid(11, 255, 17); r3 = rid(30, 256, 40, 3); g = grain('aerial_grass_rock', 12); g2 = grain('rocky_terrain_02', 10); big = fbm(3, 257)
    banc = np.abs(((wy * 9 + st * 2.2) % 1) - .5) * 2; h = st * 1.7 + r1 * .55 + r2 * .30 + r3 * .13 + ss(.0, .35, banc) * .35; fi = np.maximum(ss(.965, .995, r1), ss(.955, .99, r2) * .7) * ss(.35, .6, big)
    cr = ss(.55, 1.5, h - .55); alb = mix(C(.118, .112, .102), C(.225, .212, .188), cr) * (.55 + .45 * g[..., None]) * (.72 + .28 * g2[..., None]) * (.75 + .5 * fbm(9, 258)[..., None]); li = ss(.60, .72, fbm(14, 259)) * cr; alb = mix(alb, C(.30, .29, .24) * (.7 + .3 * g[..., None]), li * .45)
    m = ss(.50, .66, fbm(5, 260) * .7 + (1 - cr) * .30); alb = mix(alb, C(.052, .058, .026) * (.45 + .7 * g[..., None]), m * .75); alb = mix(alb, C(.018, .017, .016), fi * .85); return alb * .82, norm(h * 4.2 - fi * 1.6 + g * .3, 1.6), .86 - .10 * cr
# matières de l'hôpital (carreaux de 30 cm sur 3 m, faïence de 12,5 cm sur 2 m, dalles de 60 cm sur 2,4 m, mur de 3 m de haut)
def cases(n, s, w=.0): # joints d'un carrelage n x n, et un tirage au hasard par carreau
    u = xx * n; v = yy * n; j = np.minimum(np.abs((u + .5) % 1 - .5), np.abs((v + .5) % 1 - .5)) + w; i = (np.floor(v).astype(int) % n, np.floor(u).astype(int) % n); g = np.random.default_rng(s); return j, g.random((n, n))[i], g.random((n, n))[i], (np.floor(u) + np.floor(v)) % 2, u % 1, v % 1
def lino():     # sol plastique en dalles : traces de roues, crasse, quelques dalles arrachées
    j, i1, i2, dam, fu, fv = cases(10, 301, (fbm(60, 302, 2) - .5) * .02); jo = ss(.020, .008, j); big = fbm(3, 303); mid = fbm(9, 304); g = grain('coast_sand_01', 6); mo = val(220, 305) * .5 + val(130, 306) * .5
    alb = mix(C(.255, .262, .235), C(.150, .178, .160), dam * .85) * (.86 + .22 * i1[..., None]) * (.82 + .32 * mo[..., None]) * (.90 + .10 * g[..., None])
    tr = np.zeros((N, N), np.float32)
    for k in range(5): c = (xx * (1 if k % 2 else 0) + yy * (0 if k % 2 else 1) + (fbm(2 + k % 3, 310 + k, 3) - .5) * .30 + k * .21) % 1; tr = np.maximum(tr, ss(.0045, .0015, np.abs(c - .5)) * ss(.42, .60, fbm(5, 330 + k)))
    alb = mix(alb, C(.035, .034, .032), tr * .65); sal = ss(.42, .78, big * .6 + mid * .4); alb = mix(alb, C(.070, .060, .044), sal * .62); alb = mix(alb, C(.030, .027, .022), jo * .85)
    arr = (i2 > .955) & (j > .03 + (fbm(24, 340, 4) - .5) * .14); alb = mix(alb, C(.125, .115, .100) * (.55 + .6 * g[..., None]), arr * 1.); f1, f2, idc = voro(60, 341); ec = ss(.16, .08, f1) * (idc > .93); alb = mix(alb, C(.20, .19, .17), ec * .8)
    ro = np.clip(.30 + .42 * sal + .10 * mid + .25 * jo, .1, 1); ro = np.where(arr, .92, ro); return alb, norm(-jo * .9 - arr * 1.6 + mo * .06 + i1 * .12, 1.2), ro
def carreau():  # faïence blanche : joints noirs, coulures de rouille, carreaux cassés ou tombés
    j, i1, i2, _, fu, fv = cases(16, 351); jo = ss(.050, .022, j); big = fbm(3, 352); mid = fbm(11, 353); g = grain('coast_sand_01', 9); g3 = grain('rocky_terrain_02', 14)
    alb = C(.56, .575, .545) * (.90 + .13 * i1[..., None]) * (.95 + .05 * g[..., None]); cou = fbm(30, 354, 4, 3); s = ss(.44, .84, cou * .62 + fbm(4, 355) * .44); alb = mix(alb, C(.115, .085, .048), s * .62); alb = mix(alb, C(.30, .29, .24), ss(.5, .8, mid) * .35)
    ch = (i2 > .965) | ((i2 > .93) & (fu + fv < .75 + (fbm(40, 356, 3) - .5) * .8)); f1, f2, _ = voro(3, 357, xx + (fbm(8, 358) - .5) * .10, yy + (fbm(8, 359) - .5) * .10); cr = ss(.010, .003, f2 - f1) * ss(.48, .58, fbm(3, 360)) * (1 - ch); alb = mix(alb, C(.045, .040, .034), np.maximum(jo * .85, cr * .9))
    alb = mix(alb, C(.21, .195, .17) * (.45 + .6 * g3[..., None]), ch * 1.); ro = np.clip(.10 + .45 * s + .5 * jo, .06, 1); ro = np.where(ch, .93, ro); bomb = ss(.0, .16, j)
    return alb, norm(bomb * .9 - ch * 1.8 + ch * g3 * .5 - cr + (i1 - .5) * .10, 1.2), ro
def plafond():  # faux plafond : dalles minérales piquetées, ossature métallique, auréoles d'humidité
    n = 4; j, i1, i2, _, fu, fv = cases(n, 371); tt = ss(.024, .019, j); omb = ss(.050, .024, j) * (1 - tt); f1, _, idc = voro(120, 372); pic = ss(.30, .14, f1) * (idc > .35); big = fbm(3, 373); g = grain('coast_sand_01', 8)
    alb = C(.46, .455, .43) * (.88 + .14 * i1[..., None]) * (.90 + .10 * g[..., None]) * (.78 + .36 * big[..., None]); alb = mix(alb, C(.16, .155, .145), pic * .75); h = fbm(5, 374, 6); au = ss(.56, .63, h); bo = ss(.545, .565, h) * ss(.60, .575, h); alb = mix(alb, alb * np.array([.62, .46, .28]), au * .85); alb = mix(alb, C(.105, .065, .030), bo * .8)
    mo = ss(.60, .78, fbm(9, 375, 6)) * au; alb = mix(alb, C(.030, .034, .024), mo * .85); alb = mix(alb, C(.02, .02, .02), omb * .55); alb = mix(alb, C(.42, .42, .41) * (.7 + .4 * g[..., None]), tt)
    return alb, norm(tt * 1.5 - pic * .35 - omb * .6 + (i1 - .5) * .2, 1.2), np.where(tt > .5, .45, .92)
def murh():     # mur d'hôpital sur 3 m : plinthe, bas vert d'eau, lisse de protection, haut crème ; écaillé, griffé, humide
    v = yy * 3; g = grain('coast_sand_01', 12); g3 = grain('rocky_terrain_02', 16); big = fbm(3, 381); mid = fbm(10, 382); on = (fbm(8, 383, 2) - .5) * .004
    pl = v < .10; li = (v > 1.06 + on) & (v < 1.20 + on); bas = (v < 1.06 + on)
    alb = np.where(bas[..., None], np.array([.150, .262, .232]), np.array([.445, .430, .365])).astype(np.float32) * (.88 + .12 * g[..., None]) * (.80 + .36 * big[..., None])
    cou = fbm(28, 384, 4, 2); s = ss(.46, .84, cou * .60 + fbm(4, 385) * .44) * ss(-.2, 1.2, v / 3 + .15); alb = mix(alb, C(.105, .086, .055), s * .62)
    hu = ss(.55, .05, v + (mid - .5) * .9); alb = mix(alb, C(.045, .046, .032), hu * .60)            # humidité au ras du sol
    e = fbm(5, 386, 6) * .7 + fbm(24, 387, 3) * .3; dec = ss(.575, .585, e); bd = ss(.555, .575, e) * (1 - dec); alb = mix(alb, C(.37, .355, .325) * (.62 + .45 * g3[..., None]) * (.8 + .3 * mid[..., None]), dec); alb = mix(alb, alb * 1.25, bd * .5)
    gr = np.zeros((N, N), np.float32)
    for k in range(9): y0 = .55 + .085 * k + (k * .37 % 1) * .06; gr = np.maximum(gr, ss(.0055, .0015, np.abs(v - y0 - (fbm(3, 390 + k, 3) - .5) * .10)) * ss(.55, .64, fbm(6, 400 + k)))   # coups de brancard
    alb = mix(alb, C(.36, .35, .32), gr * .55); a, b, _ = voro(3, 410, xx + (fbm(9, 411) - .5) * .12, yy + (fbm(9, 412) - .5) * .12); cr = ss(.010, .003, b - a) * ss(.50, .60, fbm(3, 413)); alb = mix(alb, C(.045, .040, .034), cr * .85)
    lb = C(.215, .150, .095) * (.70 + .5 * fbm(4, 414, 4, 60)[..., None]); alb = mix(alb, lb, li * 1.); bord = ss(.012, .0, np.minimum(np.abs(v - 1.06 - on), np.abs(v - 1.20 - on))); alb = mix(alb, C(.03, .025, .02), bord * .8); alb = mix(alb, C(.045, .047, .046) * (.7 + .6 * mid[..., None]), pl * 1.); alb = mix(alb, C(.015, .015, .014), ss(.012, .0, np.abs(v - .10)) * .8)
    h = li * 2.6 + pl * 1.6 - dec * (1 - li) * .8 - cr * 1.2 - gr * .4 + g * .16 + g3 * dec * .35; ro = np.where(li, .48, np.where(pl, .55, .46 + .28 * s + .3 * hu)); ro = np.where(dec > .5, .92, ro); return alb, norm(h, 1.2), np.clip(ro, .2, 1)
def email():    # tôle émaillée (à teinter) : éraflures, traces de mains, éclats, à peine de rouille
    g = grain('coast_sand_01', 10); big = fbm(3, 421); mid = fbm(12, 422); alb = C(.46, .46, .455) * (.95 + .05 * g[..., None]) * (.84 + .28 * big[..., None])
    cou = fbm(26, 423, 4, 3); s = ss(.50, .86, cou * .60 + fbm(4, 424) * .44); alb = mix(alb, C(.16, .135, .10), s * .50); alb = mix(alb, C(.24, .22, .19), ss(.54, .78, mid) * .30)
    e = fbm(20, 425, 5) * .6 + fbm(5, 426) * .4; ec = ss(.640, .652, e); bo = ss(.612, .640, e) * (1 - ec); alb = mix(alb, C(.115, .062, .034) * (.5 + .5 * g[..., None]), ec); alb = mix(alb, C(.24, .17, .11), bo * .5)
    gr = np.zeros((N, N), np.float32)
    for k in range(12): c = (xx * np.cos(k * 1.3).round() + yy * np.sin(k * 1.3).round() + (fbm(3, 430 + k, 3) - .5) * .22 + k * .083) % 1; gr = np.maximum(gr, ss(.0022, .0006, np.abs(c - .5)) * ss(.54, .66, fbm(7, 450 + k)))
    alb = mix(alb, C(.20, .19, .18), gr * .6); return alb, norm(-ec * .8 - gr * .3 + fbm(3, 470, 3) * 3.0, 1.0), np.clip(.30 + .30 * s + .5 * ec + .12 * mid, .1, 1)
EXTRA = dict(email=email, lino=lino, carreau=carreau, plafond=plafond, murh=murh, herbe=herbe, sousbois=sousbois, rocaille=rocaille)
L = [asphalte, trottoir, pierre, brique, beton, ardoise, bois, metal, gravats, terre, rideau, crepi, fenetres, interieur, None, tissu]
for i, f in enumerate(L):
    if f is None or (SEL and str(i) not in SEL): continue
    t = time.time(); save(i, f.__name__, *f()); print('   ', round(time.time() - t, 1), 's', flush=True)
for n in EXTRA:
    if SEL and n in SEL: save(n, n, *EXTRA[n]())
