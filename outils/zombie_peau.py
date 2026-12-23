# Peint les textures d'un zombie (peau morte, plaies, sang séché, saleté) à partir des cuissons de zombie.py
# usage : blender -b --python zombie_peau.py -- <dossier> <id>          longueurs en mètres, couleurs linéaires
import bpy, sys, os, time
import numpy as np
OUT, PID = sys.argv[sys.argv.index('--') + 1:][:2]; T0 = time.time()
D = np.load(os.path.join(OUT, PID + '_cuisson.npz')); alb, ids, alp, nor, pos, ao = (D[k].astype(np.float32) for k in ('alb', 'ids', 'alp', 'nor', 'pos', 'ao'))
RES = alb.shape[0]; eL, eR = D['oeils'].astype(np.float32); ev, BO, MZ = D['ev'], D['bouche'].astype(np.float32), float(D['menton']); seed = int(D['seed']); PLAIE = str(D['plaie']); NOIR = str(D['race']) == 'african'; FEMME = bool(D['femme'])
COL, HUR, GON = PID == 'z9', PID == 'z10', PID == 'z11'; SPE = COL or HUR or GON   # colosse, hurleur, gonflé
rng = np.random.default_rng(seed * 77 + 1); sd = seed * 7; hc = (eL + eR) / 2; X, Y, ZZ = pos[..., 0], pos[..., 1], pos[..., 2]
HS = float(ZZ.max()) / 1.78 if SPE else 1.
TAB = np.random.default_rng(5).random((64, 64, 64), dtype=np.float32).ravel(); PLEIN = (ids.max(2) > .5).ravel()
def noise(p, f, s=0, st=(1, 1, 1)):   # par paquets qui tiennent dans le cache, pixels utiles seulement
    q = p.reshape(-1, 3)[PLEIN] * (np.float32(f) * np.array(st, np.float32)); n = len(q); res = np.empty(n, np.float32); dec = np.float32(s * 3.7 + 100)
    for k in range(0, n, 32768):
        u = q[k:k + 32768].T + dec; i = np.floor(u); t = u - i; t = t * t * (3 - 2 * t); i = i.astype(np.int32) & 63; j = (i + 1) & 63
        x0, x1, y0, y1, z0, z1 = i[0] << 12, j[0] << 12, i[1] << 6, j[1] << 6, i[2], j[2]; tx, ty, tz = t; g = lambda a, b, c: TAB[a + b + c]; L = lambda a, b, w: a + (b - a) * w
        res[k:k + 32768] = L(L(L(g(x0, y0, z0), g(x1, y0, z0), tx), L(g(x0, y1, z0), g(x1, y1, z0), tx), ty), L(L(g(x0, y0, z1), g(x1, y0, z1), tx), L(g(x0, y1, z1), g(x1, y1, z1), tx), ty), tz)
    o = np.full(RES * RES, .5, np.float32); o[PLEIN] = res; return o.reshape(RES, RES)
def fbm(p, f, s=0, o=4, st=(1, 1, 1)):
    r = 0; a = .5; t = 0
    for k in range(o): r = r + a * noise(p, f * 2 ** k, s + k * 13, st); t += a; a *= .5
    return r / t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C = lambda *v: np.array(v, np.float32)
mixc = lambda a, b, w: a * (1 - w[..., None]) + np.asarray(b, np.float32) * w[..., None]
def flou(a, r):   # moyenne glissante
    for ax in (0, 1):
        c = np.cumsum(np.concatenate([np.repeat(a.take([0], ax), r + 1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax), ax, dtype=np.float64); n = a.shape[ax]
        a = ((c.take(range(2 * r + 1, 2 * r + 1 + n), ax) - c.take(range(0, n), ax)) / (2 * r + 1)).astype(np.float32)
    return a
r_, g_, b_ = (ids[..., k] > .5 for k in range(3))
isS, isC, isSh, isH, isE, isT = r_ & ~g_ & ~b_, g_ & ~r_ & ~b_, g_ & b_ & ~r_, b_ & ~r_ & ~g_, r_ & g_ & ~b_, r_ & b_ & ~g_
val = r_ | g_ | b_; lum = alb.mean(2); rough = np.full((RES, RES), .88, np.float32); H = np.zeros((RES, RES), np.float32)
n1 = fbm(pos, 9, sd); n2 = fbm(pos, 40, sd + 5); n3 = fbm(pos, 160, sd + 9, 3); n4 = fbm(pos, 420, sd + 3, 2); n5 = noise(pos, 1300, sd + 17)
w = pos + ((n2 - .5) * .020)[..., None]; w2 = pos + ((fbm(pos, 26, sd + 44, 3) - .5) * .05)[..., None]
crete = lambda p, f, s, o=2, st=(1, 1, 1): 1 - np.abs(fbm(p, f, s, o, st) * 2 - 1)
def dist(c, st=(1, 1, 1)): return np.linalg.norm((pos - np.asarray(c, np.float32)) * C(*st), axis=2)
dB = dist(BO, (1, .7, 1)); dO = np.minimum(dist(eL, (1, .8, 1.1)), dist(eR, (1, .8, 1.1))); ax_ = np.abs(X); face = isS & (Y < hc[1] + .05) & (ZZ > MZ - .015); cou = ss(MZ + .010, MZ - .012, ZZ) * ss(MZ - .15, MZ - .09, ZZ)
# --- peau : teinte de mort marbrée ; de la photo on ne garde que le détail (pores, sourcils, rides) ---
m_ = isS.astype(np.float32); det = np.clip(lum / (flou(lum * m_, 26) / np.maximum(flou(m_, 26), .02) + 1e-4), .25, 1.7) ** 1.35
a_, b2, c_ = ss(.36, .62, fbm(w2, 13, sd + 2)), ss(.44, .66, fbm(w2, 17, sd + 8)), ss(.52, .70, fbm(pos, 24, sd + 70))
if NOIR: sk = mixc(mixc(np.broadcast_to(C(.066, .049, .037), alb.shape), C(.100, .083, .066), a_), C(.040, .034, .038), b2 * .8)
elif COL: sk = mixc(mixc(np.broadcast_to(C(.150, .092, .064), alb.shape), C(.100, .072, .055), a_), C(.085, .038, .032), b2 * .85)
elif HUR: sk = mixc(mixc(np.broadcast_to(C(.330, .320, .285), alb.shape), C(.235, .240, .230), a_), C(.185, .165, .185), b2 * .75)
elif GON: sk = mixc(mixc(np.broadcast_to(C(.225, .200, .092), alb.shape), C(.145, .155, .080), a_), C(.125, .070, .080), b2 * .9)
else: sk = mixc(mixc(np.broadcast_to(C(.215, .172, .112), alb.shape), C(.150, .146, .110), a_), C(.128, .088, .084), b2 * .75)
sk = mixc(sk, sk * C(.50, .42, .30), c_ * .7); sk = sk * (det * (.74 + .52 * n3))[..., None]
veine = np.maximum(ss(.955, .998, crete(w, 30, sd + 21, 2)), ss(.965, .999, crete(w, 62, sd + 31, 2)) * .8) * ss(.42, .60, fbm(pos, 16, sd + 33, 2)); sk = mixc(sk, sk * C(.42, .44, .60), veine * .75); H += veine * .0004
tronc = np.where(isS & (ZZ < MZ - .06), 1., 0.)
if SPE:   # veines gonflées et sombres, bien visibles de loin
    vg = np.maximum(ss(.93, .99, crete(w, 13, sd + 121, 2)), ss(.945, .995, crete(w, 27, sd + 131, 2)) * .8) * (ss(.35, .55, fbm(pos, 7, sd + 133, 2)) if not GON else 1.)
    sk = mixc(sk, C(.055, .018, .018) if COL else C(.10, .095, .15) if HUR else C(.060, .022, .050), vg * (.55 if COL else .60 if HUR else .72) * np.where(face, .7, 1.)); H += vg * (.0022 if COL else .0006 if HUR else .0012)
if COL:   # muscles à vif : fibres rouges là où la peau a cédé
    mf = ss(.570, .600, fbm(w2, 5.5, sd + 141, 4) + .05 * tronc) * np.where(face, 0., 1.); fi = fbm(w * C(1, 1, .16), 170, sd + 143, 4); sk = mixc(sk, sk * C(.40, .22, .20), ss(.525, .575, fbm(w2, 5.5, sd + 141, 4) + .05 * tronc) * np.where(face, 0., 1.) * .8)
    sk = mixc(sk, mixc(np.broadcast_to(C(.030, .0060, .0050), alb.shape), C(.135, .030, .021), ss(.34, .68, fi)), mf * .92); H += mf * ((fi - .5) * .0036 - .0014)
if GON:   # ventre tendu, taches violacées et pustules prêtes à crever
    vt = np.exp(-(dist((0, float(Y[isS].min()), .98 * HS), (1, .6, .9)) / .20) ** 2) * tronc; sk = mixc(sk, C(.150, .058, .070), vt * ss(.40, .62, fbm(w2, 9, sd + 151, 3)) * .85); sk = sk * (1 + .35 * vt)[..., None]
    for f_, r_p in ((17, .30), (29, .26)):
        q_ = pos * f_; ce = np.floor(q_); pp = np.stack([TAB[((ce[..., 0].astype(np.int64) * 131 + ce[..., 1].astype(np.int64) * 717 + ce[..., 2].astype(np.int64) * 59 + s_ * 977 + seed) * 7919) % TAB.size] for s_ in range(4)], 2)
        d_ = np.linalg.norm(q_ - ce - (.3 + .4 * pp[..., :3]), axis=2) / r_p; bo_ = (pp[..., 3] > .62) * np.where(isS, 1., 0.); sk = mixc(sk, C(.16, .022, .020), ss(1.5, .85, d_) * bo_ * .85); sk = mixc(sk, C(.50, .42, .13), ss(.70, .40, d_) * bo_ * .95); H += bo_ * .0045 * ss(1.05, .25, d_)
livide = np.where(ZZ < MZ, ss(1.05 * HS, .72 * HS, ZZ) * (.3 if HUR else .8), 0); sk = mixc(sk, sk * C(.55, .36, .42), livide * ss(.3, .6, n2))   # le sang descend dans les mains
# rides et peau parcheminée
H += (n5 - .5) * .00016 + (n4 - .5) * .00050 + (crete(w, 70, sd + 61, 3) - .6) * .0016 * (.45 + .55 * ss(.4, .6, n1))
fr_ = np.where(face, ss(.022, .032, ZZ - hc[2]) * ss(.078, .058, ZZ - hc[2]) * ss(.060, .040, ax_), 0); H += fr_ * .0011 * (crete(pos * C(.25, .25, 1), 105, sd + 3, 2) - .5) * 2
for e in (eL, eR):   # pattes d'oie et poches
    dx, dz = (X - e[0]) * np.sign(e[0]), ZZ - e[2]; d = np.sqrt(dx * dx + dz * dz); an = np.arctan2(dz, dx); H += np.where(face, .0008 * np.sin(an * 17 + n2 * 5) * ss(.013, .020, d) * ss(.044, .028, d) * ss(1.25, .7, np.abs(an)), 0)
    H += np.where(face, .0010 * np.sin((d + n2 * .004) * 1050) * ss(.012, .016, d) * ss(.030, .024, d) * ss(.1, -.6, dz / (d + 1e-5)), 0)
an = np.arctan2(ZZ - BO[2], X); H += np.where(face, .0010 * np.sin(an * 21 + n2 * 7) * ss(.012, .018, dB) * ss(.040, .024, dB), 0)
H += cou * .0030 * (crete(w * C(1, 1, .10), 42, sd + 81, 2) - .5)
cav = np.clip(1 + (H - flou(H, 5)) / .00045 * .30, .42, 1.22); sk = sk * cav[..., None]
# creux ombrés : orbites, joues, tempes, narines
rO = dO + (n2 - .5) * .012; sk = mixc(sk, sk * C(.24, .13, .13), np.where(face, ss(.036, .015, rO), 0) * .92); sk = mixc(sk, sk * C(.75, .28, .22), np.where(face, ss(.0185, .0135, dO), 0) * .75)
for s_ in (1, -1):
    sk = mixc(sk, sk * C(.50, .42, .40), np.where(isS, ss(.036, .010, dist((s_ * .050, hc[1] + .020, BO[2] + .014)) + (n2 - .5) * .016), 0) * .75); sk = mixc(sk, sk * C(.62, .52, .50), np.where(isS, ss(.034, .010, dist((s_ * .068, hc[1] + .026, hc[2] + .030))), 0) * .6)
nez = dist((0, BO[1] - .012, hc[2] - .038)); sk = mixc(sk, sk * C(.42, .30, .30), np.where(face, ss(.020, .008, nez + (n2 - .5) * .014), 0) * rng.uniform(.4, .95))
if D['cheveux']:   # cuir chevelu sous les cheveux
    cc = np.where(isS, ss(.0, .012, (ZZ - hc[2]) - (.058 - .62 * np.clip(Y - hc[1] - .02, 0, .2)) + (n3 - .5) * .012), 0); sk = mixc(sk, sk * C(.40, .33, .28), cc * .85)
sk_nu = sk.copy(); rs = .66 + .22 * (n3 - .5) - .10 * ss(.5, .7, n1); fw = np.zeros((RES, RES), np.float32)
# --- plaies ouvertes : bleu autour, bord séché retroussé, chair fibreuse et humide, os au fond ---
def plaie(c, r, st=(1, 1, 1), os_=0., dents=False, fib=(1, 1, .18), bruit=1., zone=None):
    global sk, H, rs, fw
    d = dist(c, st) / r + ((n2 - .5) * .85 + (n3 - .5) * .45) * bruit; z_ = isS if zone is None else zone; k = np.where(z_, 1., 0.)
    sk = mixc(sk, sk * C(.46, .25, .27), ss(2.1, 1.05, d) * k * .85); sk = mixc(sk, C(.030, .011, .008) * (.5 + n3[..., None]), ss(1.24, 1.06, d) * k * .92); H += k * .0016 * ss(1.34, 1.10, d) * ss(.90, 1.04, d)
    q = ss(1.02, .93, d) * k; f = fbm(w * C(*fib), 330, sd + 7, 3); ch = mixc(np.broadcast_to(C(.050, .0065, .0050), alb.shape), C(.125, .026, .017), ss(.40, .68, f)); ch = mixc(ch, C(.17, .098, .038), ss(.72, .95, d) * ss(.52, .66, n3) * .75); ch = mixc(ch, C(.012, .003, .003), ss(.56, .70, fbm(pos, 95, sd + 12, 2)) * .85)
    hh = -.0030 * ss(1.0, .75, d) + (f - .5) * .0022
    if os_: o_ = ss(os_ + .08, os_ - .04, d + (n3 - .5) * .3); ch = mixc(ch, C(.34, .275, .165) * (.45 + .9 * n3[..., None]), o_); ch = mixc(ch, C(.05, .015, .010), o_ * ss(.93, .985, crete(w, 55, sd + 5)) * .9); hh = hh * (1 - o_) - .0022 * o_
    if dents:
        s_ = np.arctan2(X, BO[1] + .055 - Y) * .046; zr = ZZ - BO[2]; t = (s_ / .0074) % 1; hd = np.abs(zr) / .0105; dm = (np.abs(t - .5) < .44) & (hd < 1 - .5 * np.abs(2 * t - 1) ** 3) & (np.abs(zr) > .0007); dm = np.where(dm & (d < .93), 1., 0.)
        ch = mixc(ch, C(.33, .255, .130) * (.35 + .75 * n3 + .25 * (1 - hd))[..., None] * C(1, .92, .75), dm); ch = mixc(ch, C(.010, .003, .003), np.where((np.abs(zr) < .0105) & (dm < .5) & (d < .93), .85, 0)); hh = np.where(dm > .5, -.0012 + .0018 * np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1)), hh)
    sk = mixc(sk, ch, q); H = H * (1 - q) + hh * q; rs = rs * (1 - q) + (.30 + .30 * f) * q; fw = np.maximum(fw, q)
g = 1. if seed % 2 else -1.
if PLAIE == 'joue': plaie((g * .046, BO[1] + .034, BO[2] + .003), .024, (1, .75, 1.15), dents=True, bruit=.55); plaie((-g * .040, hc[1] + .0, hc[2] + .050), .011)
if PLAIE == 'cou': plaie((g * .052, hc[1] + .085, MZ - .030), .034, (1, .8, .85), fib=(1, 1, .10)); plaie((-g * .052, hc[1] + .012, hc[2] - .035), .013)
if PLAIE == 'crane': plaie((g * .055, hc[1] + .045, hc[2] + .078), .036, (1, .8, 1), os_=.70, bruit=.8); plaie((-g * .036, BO[1] + .018, BO[2] - .028), .012)
if PLAIE == 'bouche': plaie((0, BO[1] + .006, BO[2] - .004), .031, (.82, .5, 1.1), dents=True, bruit=.55); plaie((g * .058, hc[1] + .020, hc[2] - .018), .014, os_=.45)
if PLAIE == 'oeil': e = eL if g > 0 else eR; plaie(e, .024, (1, .7, 1.05), bruit=.5); plaie((-g * .045, BO[1] + .030, BO[2] - .012), .015)
for i in range(4): plaie(hc + C(rng.uniform(-.07, .07), rng.uniform(-.01, .06), rng.uniform(-.085, .085)), rng.uniform(.0035, .0075))
f0 = fbm(pos, 15, sd + 40, 5); dp = (.700 - f0) / .030 + 1; k = np.where(isS & ~face, 1., 0.)   # chairs rongées sur les bras, le cou, les jambes
sk = mixc(sk, sk * C(.46, .26, .27), ss(2.6, 1.05, dp) * k * .8); sk = mixc(sk, C(.030, .011, .008), ss(1.35, 1.08, dp) * k * .9); f = fbm(w, 300, sd + 7, 3); q = ss(1.02, .95, dp) * k
sk = mixc(sk, mixc(np.broadcast_to(C(.050, .007, .005), alb.shape), C(.12, .026, .017), ss(.40, .68, f)), q); H = H * (1 - q) + (-.0026 + (f - .5) * .002) * q; rs = rs * (1 - q) + .38 * q; fw = np.maximum(fw, q)
# --- sang : vieille tache brune étendue, cœur plus frais, coulures, gouttes, mains souillées ---
run = fbm(pos, 95, sd + 60, 4, (1, 1, .07)); below = np.clip((BO[2] - ZZ) / .42, 0, 1); front = ss(.115, .0, Y - BO[1]); lar = np.abs(X) + (n2 - .5) * .04
vieux = 1 - ss(.026, .036, dB + (n2 - .5) * .038 + (n3 - .5) * .016); coul = front * (ZZ < BO[2] + .004) * (below < 1) * ss(.030 + .075 * below, .018 + .05 * below, lar)
vieux = np.maximum(vieux, coul * ss(.47 + .12 * below, .52 + .12 * below, run)); frais = np.maximum((1 - ss(.012, .022, dB + (n2 - .5) * .030)) * .9, coul * ss(.585 + .08 * below, .61 + .08 * below, run))
gouttes = np.maximum(ss(.775, .79, noise(pos, 190, sd + 90)), ss(.80, .81, noise(pos, 105, sd + 95))) * front * ss(.45, .05, dist(BO, (1, 1, .8))) * ss(.42, .55, n2); vieux = np.maximum(vieux, gouttes)
main = np.where(isS & (ZZ < 1.05 * HS), ss(1.02 * HS, .80 * HS, ZZ), 0) * ss(.44, .60, fbm(pos, 34, sd + 71)) * (ZZ > .55 * HS) * (np.abs(X) > .20 if SPE else 1.); vieux = np.maximum(vieux, main * .95); frais = np.maximum(frais, main * ss(.60, .72, n2) * .8)
vieux = np.maximum(vieux, fw * 0)
# --- vêtements : passés, crasseux, déchirés ; la peau se voit par les trous ---
orange = np.where(isC & (alb[..., 0] > 1.18 * alb[..., 2]) & (alb[..., 0] > .10), 1., 0.) if PID == 'z2' or SPE else np.zeros((RES, RES)); base = mixc(alb, np.repeat(lum[..., None], 3, 2) * .42, orange)
if HUR or GON: base = np.clip(lum / (np.median(lum[isC]) + 1e-4), .35, 1.6)[..., None] * (np.where((ZZ > .98 * HS)[..., None], C(.105, .115, .140), C(.038, .040, .050)) if HUR else np.where((ZZ > 1.02 * HS)[..., None], C(.24, .20, .13), C(.075, .085, .105)))
if COL: base = lum[..., None] * C(.40, .37, .33)
low = 1 - ss(.0, .62, ZZ); crasse = np.clip(ss(.40, .72, n1) * .62 + low * ss(.22, .58, n2) * .95 + ss(.55, .75, fbm(pos, 5, sd + 23, 3)) * .4, 0, 1); lb = base.mean(2, keepdims=True)
cl = (lb * .45 + base * .55) * .70; cl = mixc(cl, C(.052, .039, .026) * (.35 + 1.3 * n3[..., None]), crasse * .80); cl = mixc(cl, cl * C(.55, .50, .44), ss(.54, .60, fbm(pos, 11, sd + 66, 4)) * .55); cl = mixc(cl, cl * .5 + C(.050, .046, .040), ss(.62, .74, fbm(pos, 7, sd + 14, 4)) * .35)
cl *= (.78 + .44 * n4)[..., None]; H += np.where(isC, (n4 - .5) * .0005 + (crete(w, 24, sd + 19, 2) - .6) * .0030, 0)
tn = fbm(pos, 9.5, sd + 80, 5, (1, 1, 1.7)) + (n3 - .5) * .05; fil = noise(pos * C(1, 1, .06), 700, sd + 3) * ss(.735, .705, tn); tear = ss(.692, .698, tn) * (fil < .55); cl = mixc(cl, cl * 1.35 + .012, ss(.672, .690, tn) * .7); cl = mixc(cl, cl * .35, ss(.655, .675, tn) * ss(.684, .674, tn) * .6)
trou = mixc(sk_nu * .55, C(.055, .009, .007) * (.4 + 1.2 * n3[..., None]), ss(.42, .56, n2)); cl = mixc(cl, trou, tear); H += np.where(isC, ss(.678, .690, tn) * .0012 - tear * .0030, 0)
tache = np.zeros((RES, RES), np.float32); spl = fbm(pos, 30, sd + 55, 5); HT = ZZ.max()
for i in range(5):
    c = C(rng.uniform(-.2, .2), rng.choice([-.15, -.12, .1]), rng.uniform(.45, 1.35) * HT / 1.78); r = rng.uniform(.045, .115); tache = np.maximum(tache, 1 - ss(r * .80, r * 1.02, dist(c, (1, .9, .55)) + (n1 - .5) * .15 + (spl - .5) * .24))
plas = ss(.05, .24, BO[2] - ZZ) * ss(.62, .34, BO[2] - ZZ) * front * ss(.15, .05, lar) * ss(.40, .56, spl); vieux = np.maximum(vieux, np.where(isC, np.maximum(tache * (.55 + .45 * n2), plas), 0)); frais = np.maximum(frais, np.where(isC, plas * ss(.56, .66, run), 0))
# --- assemblage ---
out = np.where(isS[..., None], sk, alb); out = np.where(isC[..., None], cl, out); rough = np.where(isS, rs, rough)
out = np.where(isSh[..., None], mixc(np.repeat(lum[..., None], 3, 2) * .30, C(.044, .034, .023) * (.5 + n3[..., None]), ss(.28, .62, n1)), out); rough = np.where(isSh, .72, rough)
str_ = fbm(pos * C(1, 1, .045), 620, sd + 4, 2); lh = np.clip(lum / (np.median(lum[isH]) + 1e-4), .2, 2.2) if isH.any() else lum; th = {'z6': C(.115, .100, .080), 'z7': C(.060, .042, .028), 'z2': C(.036, .025, .018), 'z10': C(.285, .275, .245)}.get(PID, C(.022, .018, .015))
ha = th * (lh * (.25 + 1.5 * str_))[..., None]; ha = mixc(ha, C(.060, .046, .032) * (.4 + 1.2 * n3[..., None]), ss(.5, .72, n2) * .45); out = np.where(isH[..., None], ha, out); rough = np.where(isH, .62, rough); H += np.where(isH, (str_ - .5) * .0022, 0)
souille = np.where(isS | isC | isH, 1., 0.); v = np.clip(vieux, 0, 1) * souille * (1 - .75 * fw); out = mixc(out, C(.040, .0105, .0060) * (.40 + 1.25 * n3[..., None]), v * .90); rough = rough * (1 - v) + (.70 + .2 * n4) * v; H += v * .0003 * n4
fr = np.clip(frais, 0, 1) * np.where(isS | isC, 1., 0.); out = mixc(out, C(.052, .0032, .0022) * (.55 + .9 * n3[..., None]), fr * .93); rough = rough * (1 - fr) + (.26 + .22 * n2) * fr; H += fr * .0004
gen = (alb[..., 0] > alb[..., 1] * 1.55); te = mixc(lum[..., None] * C(.40, .285, .125) * (.5 + .8 * n3[..., None]), C(.055, .013, .011), np.where(gen, 1., 0.)); te = mixc(te, C(.030, .004, .003), ss(.42, .62, n2) * .80); out = np.where(isT[..., None], te, out); rough = np.where(isT, .30, rough)
# --- yeux voilés, injectés ---
f = ev[:, 1].min(); de = np.minimum(*(np.linalg.norm(pos - np.array([e[0], f, e[2]]), axis=2) for e in (eL, eR))); ve = ss(.80, .97, crete(pos, 420, sd + 6, 2))
ey = np.ones((RES, RES, 3)) * C(.30, .255, .165); ey = mixc(ey, C(.20, .022, .014), np.clip(ve * ss(.004, .010, de) + ss(.0085, .0125, de) * .8, 0, 1) * .85); ey = mixc(ey, C(.10, .115, .115), 1 - ss(.0056, .0062, de)); ey = mixc(ey, C(.31, .35, .345) * (.6 + .8 * n4[..., None]), 1 - ss(.0044, .0054, de)); ey = mixc(ey, C(.085, .10, .10), 1 - ss(.0012, .0026, de))
if PLAIE == 'oeil': ey = mixc(ey, C(.022, .0030, .0025), np.where(X * g > 0, 1., 0.))
out = np.where(isE[..., None], ey, out); rough = np.where(isE, .10, rough); out = out * (.22 + .78 * np.clip(ao * 1.25, 0, 1))[..., None]
alp = np.where(isH, np.clip(alp * 1.35 - .55 * ss(.55, .72, fbm(pos, 26, sd + 29, 3)) - .5 * ss(.62, .45, str_) * ss(.85, .4, alp), 0, 1), 1.)
# relief ajouté au relief des vêtements : pente réelle = variation de hauteur / taille du pixel sur le corps
dedans = val & np.roll(val, 1, 0) & np.roll(val, -1, 0) & np.roll(val, 1, 1) & np.roll(val, -1, 1); taille = lambda ax: np.clip(np.linalg.norm(np.gradient(pos, axis=ax), axis=2), 1.5e-4, 4e-3); gy, gx = np.gradient(H); sx, sy = gx / taille(1), gy / taille(0); FO = np.where(isC, .9, 1.15)
n = nor * 2 - 1; n[..., 0] -= np.where(dedans, np.clip(sx * FO, -1.1, 1.1), 0); n[..., 1] -= np.where(dedans, np.clip(sy * FO, -1.1, 1.1), 0); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-6
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055)
# le fond prend la couleur voisine : pas de liseré noir sur les images réduites
fond = np.where(val[..., None], out, 0); pv = val.astype(np.float32)
for r in (2, 4, 9, 24):
    fb, pb = np.stack([flou(fond[..., i] * pv, r) for i in range(3)], 2), flou(pv, r); vide = (pv < .5) & (pb > 1e-3); fond = np.where(vide[..., None], fb / np.maximum(pb, 1e-3)[..., None], fond); pv = np.where(vide, 1., pv).astype(np.float32)
out = np.where(val[..., None], out, fond)
def save(name, rgb, a=None, qu=88):
    im = bpy.data.images.new(name, RES, RES, alpha=a is not None); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color'
    px = np.ones((RES, RES, 4), np.float32); px[..., :3] = np.clip(rgb, 0, 1)
    if a is not None: px[..., 3] = a
    im.pixels.foreach_set(px.ravel()); im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, name + '.webp'); im.save(quality=qu)
save(PID, srgb(np.clip(out, 0, 1)), alp if isH.any() else None); nn = n * .5 + .5; nn[..., 2] = np.clip(rough, .05, 1); save(PID + 'n', nn, None, 86)
print('PEAU OK', PID, round(time.time() - T0, 1), 's')
