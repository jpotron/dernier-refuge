# Armes vues à la première personne, avec avant-bras et gants (corps MPFB). x droite, y avant, z haut ; origine = œil du joueur.
# usage : blender -b --python arme.py -- <assets> <dossier d'aperçu> [arme|pistolet|fusil|grenade]   (arme = mitrailleuse, fusil = fusil à pompe)
import bpy, bmesh, sys, os, math, json, re
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
OUT, TMP, *RESTE = sys.argv[sys.argv.index('--') + 1:]; NOM = RESTE[0] if RESTE else 'arme'; PIST = NOM == 'pistolet'; GREN = NOM == 'grenade'; FUS = NOM == 'fusil'
bpy.ops.wm.read_factory_settings(use_empty=True)
# matière : couleur linéaire, métal, rugosité, détail (0 métal usé, 1 polymère, 2 tissu, 3 laiton)
MAT = dict(acier=((.045, .046, .050), .85, .42, 0), arete=((.20, .195, .185), .95, .30, 0), poly=((.022, .023, .022), 0, .58, 1), kaki=((.075, .078, .042), 0, .75, 2), laiton=((.50, .30, .09), 1, .28, 3), cuivre=((.42, .17, .07), 1, .3, 3),
           maillon=((.03, .03, .03), .7, .5, 0), culasse=((.060, .061, .064), .9, .36, 0), gant=((.050, .046, .038), 0, .80, 2), manche=((.095, .092, .060), 0, .92, 2), verre=((.5, .55, .6), 0, .08, 1), point=((.75, .78, .70), 0, .5, 1), caout=((.012, .012, .012), 0, .85, 1), olive=((.052, .060, .026), .15, .55, 0), jaune=((.42, .27, .03), 0, .6, 1), rouge=((.40, .030, .018), 0, .42, 1))
NOMS = list(MAT); MS = [bpy.data.materials.new(n) for n in NOMS]
for n, m in zip(NOMS, MS): m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs[0].default_value = (*MAT[n][0], 1); p.inputs['Metallic'].default_value = MAT[n][1]; p.inputs['Roughness'].default_value = MAT[n][2]
OBJ = []; G = Vector((-.150, .400, -.105)) if GREN else Vector((.060, .345, -.088)) if PIST else Vector((.105, .285, -.140)) if FUS else Vector((.115, .30, -.150))   # position de l'arme par rapport à l'œil
def fin(o, mat, bev=.0025, seg=2, groupe='arme'):
    o.data.materials.clear(); o.data.materials.append(MS[NOMS.index(mat)]); o.data.materials.append(MS[NOMS.index('arete' if mat in ('acier', 'culasse') else mat)])
    if bev: 
        m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = .6; m.material = 1; m.harden_normals = False
    o['g'] = groupe; OBJ.append(o); return o
def boite(c, s, mat, bev=.0025, rot=(0, 0, 0), effile=None, groupe='arme', seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object
    for v in o.data.vertices:
        if effile and v.co.z < 0: v.co.x *= effile[0]; v.co.y *= effile[1]; v.co.y += effile[2] / s[1]
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    o.rotation_euler = rot; o.location = G + Vector(c); return fin(o, mat, bev, seg, groupe)
def cyl(a, b, r, mat, r2=None, n=20, bev=0, groupe='arme'):
    a = G + Vector(a); b = G + Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length); o = bpy.context.active_object
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); o.location = (a + b) / 2; return fin(o, mat, bev, 1, groupe)
def mitrailleuse():
    # --- boîtier, couvercle, rail ---
    boite((0, .09, -.008), (.050, .38, .072), 'acier', .004); boite((0, .09, -.050), (.040, .30, .022), 'acier', .003)
    K = dict(groupe='capot')   # capot d'alimentation : pivote vers l'avant pendant le rechargement
    boite((0, .075, .040), (.058, .235, .030), 'acier', .006, seg=3, **K); boite((0, .075, .058), (.024, .22, .008), 'acier', .001, **K)
    for i in range(18): boite((0, -.022 + i * .0115, .0645), (.0215, .0062, .0055), 'acier', .0008, seg=1, **K)
    boite((0, .080, .0245), (.030, .150, .004), 'maillon', .001, **K); boite((0, .075, .0290), (.044, .200, .003), 'maillon', .0008); boite((-.016, .075, .0305), (.004, .13, .005), 'arete', .001); boite((.016, .075, .0305), (.004, .13, .005), 'arete', .001)
    boite((.0275, .10, -.004), (.006, .17, .034), 'acier', .002); boite((.031, .13, -.004), (.006, .055, .018), 'maillon', .001)      # fenêtre d'éjection
    boite((-.034, .075, .012), (.026, .075, .010), 'acier', .002); cyl((.027, .055, .010), (.062, .055, .010), .005, 'acier', n=12, bev=.001); cyl((.056, .055, .010), (.070, .055, .010), .0085, 'poly', n=14, bev=.002)
    for y in (-.06, -.02, .22, .25):
        for s in (-1, 1): cyl((s * .0245, y, -.022), (s * .0275, y, -.022), .0048, 'arete', n=10, bev=.0006)
    for y in (.18, -.04): cyl((-.031, y, .036), (.031, y, .036), .0052, 'arete', n=12, bev=.001)
    # hausse
    boite((0, -.045, .062), (.040, .030, .012), 'acier', .002); boite((-.014, -.047, .078), (.005, .016, .026), 'acier', .001); boite((.014, -.047, .078), (.005, .016, .026), 'acier', .001); cyl((-.018, -.047, .072), (.018, -.047, .072), .004, 'acier', n=12)
    # --- canon, emprunt de gaz, cache-flamme ---
    cyl((0, .27, .006), (0, .80, .006), .0115, 'acier', .0095, n=20); cyl((0, .27, .006), (0, .33, .006), .021, 'acier', n=20, bev=.002); cyl((0, .28, -.030), (0, .60, -.030), .0105, 'acier', n=16)
    boite((0, .595, -.012), (.026, .034, .058), 'acier', .003); cyl((0, .79, .006), (0, .865, .006), .0155, 'acier', .0165, n=20, bev=.0015); cyl((0, .862, .006), (0, .8665, .006), .0105, 'caout', n=16)
    for i in range(6):
        a = i / 6 * 6.283; boite((math.cos(a) * .0155, .832, .006 + math.sin(a) * .0155), (.0042, .044, .0042), 'maillon', .0004, seg=1)
    for i in range(9):   # tôle de protection ajourée
        for a in (-.9, -.45, 0, .45, .9): boite((math.sin(a) * .026, .345 + i * .027, .006 + math.cos(a) * .026), (.0095, .017, .0022), 'acier', .0007, rot=(0, a, 0), seg=1)
    for a in (-1.15, 1.15, -.225, .225, -.675, .675): boite((math.sin(a) * .026, .455, .006 + math.cos(a) * .026), (.0030, .25, .0022), 'acier', .0005, rot=(0, a, 0), seg=1)
    boite((0, .745, .022), (.012, .020, .022), 'acier', .002); boite((0, .745, .046), (.0028, .005, .030), 'acier', .0005, seg=1)
    for s in (-1, 1): boite((s * .010, .745, .044), (.003, .018, .030), 'acier', .001, rot=(0, s * .22, 0))
    # poignée de transport
    cyl((0, .325, .020), (.034, .335, .070), .006, 'acier', n=12); cyl((.034, .270, .074), (.034, .395, .074), .0125, 'poly', n=16, bev=.004)
    # --- garde-main, poignée, pontet, crosse ---
    boite((0, .385, -.052), (.054, .215, .042), 'poly', .011, seg=3, effile=(.78, 1, 0))
    for i in range(8):
        for s in (-1, 1): boite((s * .0262, .305 + i * .022, -.050), (.0045, .010, .026), 'poly', .0015, seg=1)
    boite((0, -.052, -.108), (.031, .050, .108), 'poly', .010, seg=3, rot=(-.30, 0, 0)); boite((0, .005, -.066), (.012, .010, .022), 'acier', .002, rot=(.35, 0, 0))
    for p, q in (((0, -.022, -.090), (0, .040, -.092)), ((0, .040, -.092), (0, .058, -.060))): cyl(p, q, .0036, 'acier', n=8)
    boite((0, -.105, -.010), (.044, .030, .066), 'poly', .008, seg=3); cyl((0, -.11, .010), (0, -.30, .006), .0105, 'acier', n=14); cyl((0, -.11, -.030), (0, -.30, -.055), .0085, 'acier', n=14); boite((0, -.305, -.030), (.032, .022, .115), 'caout', .008, seg=3)
    # lampe tactique et bipied replié
    cyl((-.040, .37, .004), (-.040, .465, .004), .0125, 'poly', n=16, bev=.001); cyl((-.040, .455, .004), (-.040, .490, .004), .0165, 'acier', n=18, bev=.0015); cyl((-.040, .488, .004), (-.040, .4915, .004), .0135, 'verre', n=16); boite((-.030, .41, .002), (.014, .035, .014), 'acier', .002)
    for s in (-1, 1): cyl((s * .017, .60, -.040), (s * .021, .40, -.083), .0062, 'acier', n=10); cyl((s * .021, .42, -.079), (s * .021, .385, -.086), .0085, 'caout', n=10, bev=.002)
    # --- caisse à munitions et bande ---
    K = dict(groupe='caisse')
    boite((-.028, .085, -.135), (.098, .125, .118), 'kaki', .009, seg=3, **K); boite((-.028, .085, -.073), (.102, .129, .012), 'kaki', .004, **K); boite((-.079, .085, -.105), (.005, .030, .050), 'poly', .001, **K); boite((-.028, .150, -.135), (.070, .004, .085), 'kaki', .0015, **K)
    path = [Vector((-.066, 0, -.072)), Vector((-.078, 0, -.045)), Vector((-.078, 0, -.015)), Vector((-.064, 0, .010)), Vector((-.045, 0, .021)), Vector((-.022, 0, .024)), Vector((.0, 0, .024))]
    def courbe(t):
        t = max(0, min(.9999, t)) * (len(path) - 1); i = int(t); f = t - i; P = lambda k: path[max(0, min(len(path) - 1, k))]
        a, b, c, d = P(i - 1), P(i), P(i + 1), P(i + 2); return .5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f ** 3)
    NB = 11; pasb = []
    for i in range(NB):
        p = courbe((i + .5) / NB); q = courbe((i + 1.5) / NB); pasb.append([(q - p).x, (q - p).z]); g = 'bande%d' % i
        cyl((p.x, .052, p.z), (p.x, .094, p.z), .0056, 'laiton', n=10, groupe=g); cyl((p.x, .094, p.z), (p.x, .101, p.z), .0056, 'laiton', .0032, n=10, groupe=g); cyl((p.x, .101, p.z), (p.x, .116, p.z), .0031, 'cuivre', .0006, n=8, groupe=g); boite((p.x, .068, p.z), (.0125, .010, .0125), 'maillon', .003, seg=1, groupe=g)
    return NB, pasb
def pistolet():
    # 9 mm : axe du canon à z = 0, culasse mobile (groupe bande0), carcasse polymère, lampe sous le canon
    C = dict(groupe='bande0')
    boite((0, .050, .004), (.0265, .190, .0245), 'culasse', .0034, seg=3, **C); boite((0, .050, -.009), (.0275, .186, .010), 'culasse', .0012, **C)
    for i in range(8):
        for s in (-1, 1): boite((s * .0134, -.036 + i * .0052, .003), (.0016, .0024, .019), 'maillon', .0003, rot=(.18, 0, 0), seg=1, **C)
    for i in range(5):
        for s in (-1, 1): boite((s * .0134, .112 + i * .0052, .003), (.0016, .0024, .019), 'maillon', .0003, rot=(.18, 0, 0), seg=1, **C)
    boite((.0085, .050, .0125), (.0125, .036, .0095), 'caout', .0008, **C); boite((.0125, .0285, .004), (.0030, .012, .0050), 'arete', .0006, **C)
    boite((-.0068, -.036, .0195), (.0052, .009, .0075), 'acier', .0008, **C); boite((.0068, -.036, .0195), (.0052, .009, .0075), 'acier', .0008, **C); boite((0, -.036, .0170), (.0190, .009, .0035), 'acier', .0006, **C)
    for x in (-.0068, .0068): cyl((x, -.0409, .0200), (x, -.0402, .0200), .0013, 'point', n=10, **C)
    boite((0, .136, .0190), (.0034, .008, .0070), 'acier', .0006, **C); cyl((0, .1312, .0195), (0, .1320, .0195), .0013, 'point', n=10, **C)
    cyl((0, .040, .004), (0, .1475, .004), .0072, 'arete', n=18); cyl((0, .1472, .004), (0, .1479, .004), .0047, 'caout', n=14); cyl((0, .030, -.0085), (0, .1455, -.0085), .0042, 'acier', n=12)
    # carcasse, rail, pontet, détente
    boite((0, .040, -.0205), (.0270, .176, .0150), 'poly', .0030, seg=2); boite((0, -.040, -.012), (.0240, .022, .020), 'poly', .005, seg=3)
    for y in (.088, .100, .112): boite((0, y, -.0290), (.0250, .0050, .0040), 'poly', .0008, seg=1)
    pts = [(.012, -.030), (.016, -.052), (.026, -.0600), (.048, -.0600), (.060, -.050), (.064, -.028)]
    for p, q in zip(pts, pts[1:]): cyl((0, p[0], p[1]), (0, q[0], q[1]), .0044, 'poly', n=10)
    for p in pts[1:-1]: boite((0, p[0], p[1]), (.0088, .0080, .0080), 'poly', .003, seg=2)
    boite((0, .030, -.0385), (.0070, .0065, .0230), 'acier', .0016, rot=(-.28, 0, 0)); boite((-.0145, .034, -.0180), (.0030, .026, .0055), 'acier', .0010); boite((-.0145, .004, -.0215), (.0036, .010, .0080), 'acier', .0012)
    for y, z in ((.066, -.021), (.018, -.026)): cyl((-.0140, y, z), (.0140, y, z), .0022, 'arete', n=10)
    # crosse et chargeur
    boite((0, -.0250, -.0720), (.0300, .0480, .0980), 'poly', .0100, seg=3, rot=(-.30, 0, 0))
    K = dict(groupe='chargeur'); boite((0, -.0385, -.1235), (.0290, .0530, .0110), 'poly', .0035, seg=2, rot=(-.30, 0, 0), **K); boite((0, -.0245, -.0745), (.0200, .0330, .0980), 'acier', .0022, seg=1, rot=(-.30, 0, 0), **K)
    for i in range(5): boite((.0101, -.0275 - i * .0036, -.0560 - i * .0118), (.0006, .0040, .0040), 'laiton', .0003, rot=(-.30, 0, 0), seg=1, **K)
    cyl((0, -.0230, -.0250), (0, -.0030, -.0190), .0046, 'laiton', n=12, **K); cyl((0, -.0030, -.0190), (0, .0060, -.0163), .0045, 'cuivre', .0014, n=12, **K)
    for i in range(7):
        for s in (-1, 1): boite((s * .0150, -.0165 - i * .0031, -.0450 - i * .0098), (.0022, .034, .0036), 'caout', .0009, rot=(-.30, 0, 0), seg=1)
    # lampe
    boite((0, .101, -.0440), (.0250, .054, .0240), 'poly', .0050, seg=3); cyl((0, .120, -.0440), (0, .1420, -.0440), .0125, 'acier', n=20, bev=.0015); cyl((0, .1415, -.0440), (0, .1425, -.0440), .0102, 'verre', n=18); boite((0, .0715, -.0440), (.0200, .006, .0120), 'acier', .0015)
    return 1, [[0, 0, .034]]
def fusil():
    # calibre 12 à pompe : axe du canon à z = +.012, tube magasin dessous, pompe coulissante (groupe pompe), crosse à poignée
    boite((0, .070, .002), (.040, .215, .062), 'acier', .007, seg=3); boite((0, .072, .033), (.026, .200, .008), 'acier', .003); boite((0, .055, -.032), (.034, .150, .016), 'acier', .004)
    for i in range(14): boite((0, -.005 + i * .0112, .0385), (.0200, .0060, .0050), 'maillon', .0007, seg=1)
    boite((.0200, .100, .010), (.0030, .082, .024), 'maillon', .0016); boite((.0212, .100, .0085), (.0022, .070, .0165), 'arete', .0010)      # fenêtre d'éjection et verrou
    boite((0, .092, -.0395), (.0225, .076, .0050), 'maillon', .0016); boite((0, .090, -.0375), (.0190, .070, .0030), 'caout', .0008)      # port de chargement, sous la carcasse
    for y in (-.012, .016, .146):
        for s in (-1, 1): cyl((s * .0195, y, -.018), (s * .0222, y, -.018), .0042, 'arete', n=10, bev=.0006)
    # canon, tube, collier, guidon
    cyl((0, .170, .012), (0, .705, .012), .0128, 'acier', .0118, n=22); cyl((0, .7045, .012), (0, .7055, .012), .0094, 'caout', n=18); cyl((0, .165, .012), (0, .205, .012), .0185, 'acier', .0150, n=22, bev=.002)
    cyl((0, .170, -.0185), (0, .640, -.0185), .0132, 'acier', n=20); cyl((0, .636, -.0185), (0, .668, -.0185), .0150, 'acier', .0135, n=20, bev=.0025)
    for i in range(8):
        a = i / 8 * 6.283; boite((math.cos(a) * .0145, .652, -.0185 + math.sin(a) * .0145), (.0030, .022, .0030), 'maillon', .0004, seg=1)
    boite((0, .618, -.003), (.0300, .020, .050), 'acier', .006, seg=3); cyl((-.0175, .618, -.003), (.0175, .618, -.003), .0036, 'arete', n=10, bev=.0005)
    boite((0, .688, .0265), (.0050, .013, .0075), 'acier', .0010, seg=1); cyl((0, .6810, .0312), (0, .6950, .0312), .0021, 'point', n=10)
    boite((0, .010, .0430), (.0250, .018, .0060), 'acier', .0014)
    for x in (-.0088, .0088): boite((x, .010, .0500), (.0046, .014, .0150), 'acier', .0010); cyl((x, .0025, .0540), (x, .0032, .0540), .0013, 'point', n=10)     # hausse à deux montants
    # pompe : fût strié en deux coquilles, tringles d'armement
    K = dict(groupe='pompe')
    cyl((0, .318, -.0185), (0, .505, -.0185), .0262, 'poly', n=26, bev=.006, **K)
    for i in range(11): cyl((0, .332 + i * .0152, -.0185), (0, .3395 + i * .0152, -.0185), .0282, 'poly', n=26, bev=.0014, **K)
    boite((0, .412, -.0425), (.0300, .176, .0100), 'poly', .004, seg=2, **K)
    for s in (-1, 1): boite((s * .0165, .245, -.0130), (.0026, .160, .0075), 'arete', .0008, **K)
    # crosse : poignée, talon, plaque de couche
    boite((0, -.052, -.098), (.031, .050, .108), 'poly', .010, seg=3, rot=(-.30, 0, 0)); boite((0, -.060, -.020), (.035, .080, .050), 'poly', .010, seg=3); boite((0, -.170, -.026), (.032, .180, .046), 'poly', .012, seg=3, rot=(.10, 0, 0)); boite((0, -.215, -.056), (.028, .090, .060), 'poly', .010, seg=3, rot=(.10, 0, 0)); boite((0, -.268, -.044), (.034, .020, .118), 'caout', .008, seg=3)
    for i in range(6):
        for s in (-1, 1): boite((s * .0156, -.045 - i * .0034, -.070 - i * .0110), (.0020, .036, .0040), 'caout', .0009, rot=(-.30, 0, 0), seg=1)
    # pontet, détente, sûreté
    pts = [(.034, -.036), (.036, -.058), (.026, -.069), (-.002, -.069), (-.016, -.058), (-.018, -.036)]
    for p, q in zip(pts, pts[1:]): cyl((0, p[0], p[1]), (0, q[0], q[1]), .0042, 'acier', n=10)
    boite((0, .006, -.050), (.0070, .0065, .0240), 'arete', .0016, rot=(-.28, 0, 0)); cyl((-.0215, -.024, -.012), (.0215, -.024, -.012), .0046, 'arete', n=12, bev=.0006)
    # porte-cartouches sur le flanc gauche : six cartouches rouges à culot de laiton
    boite((-.0235, .072, -.004), (.0050, .152, .040), 'poly', .0016)
    for i in range(6):
        y = .010 + i * .0246; cyl((-.0350, y, -.034), (-.0350, y, .020), .0098, 'rouge', n=16, bev=.0008); cyl((-.0350, y, -.0480), (-.0350, y, -.0335), .0102, 'laiton', n=16, bev=.0010); cyl((-.0350, y, -.0490), (-.0350, y, -.0478), .0030, 'arete', n=8); boite((-.0352, y, .000), (.0222, .0226, .0120), 'caout', .0040, seg=2)
    # lampe sous le canon, à droite du collier
    cyl((.0290, .560, -.0060), (.0290, .652, -.0060), .0120, 'poly', n=16, bev=.001); cyl((.0290, .640, -.0060), (.0290, .676, -.0060), .0158, 'acier', n=18, bev=.0015); cyl((.0290, .6745, -.0060), (.0290, .6775, -.0060), .0130, 'verre', n=16); boite((.0190, .618, -.0050), (.0140, .026, .0140), 'acier', .002)
    # cartouche tenue du bout des doigts pendant le rechargement (cachée le reste du temps)
    K = dict(groupe='cartouche'); cyl((-.004, .392, -.0600), (-.004, .446, -.0600), .0098, 'rouge', n=16, bev=.0008, **K); cyl((-.004, .378, -.0600), (-.004, .3925, -.0600), .0102, 'laiton', n=16, bev=.0010, **K)
    return 0, []
def grenade():
    # grenade à main ronde : corps en deux coques, bandeau jaune, bouchon allumeur, cuillère et anneau ; axe vertical, centre à l'origine
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=14, radius=.0315); o = bpy.context.active_object
    for v in o.data.vertices: v.co.z *= 1.08; v.co *= 1 + .010 * math.cos(v.co.z * 520)
    o.location = G; fin(o, 'olive', 0); cyl((0, 0, -.0016), (0, 0, .0016), .0322, 'olive', n=26, bev=.0006); cyl((0, 0, .0125), (0, 0, .0160), .0293, 'jaune', .0282, n=26)
    cyl((0, 0, .031), (0, 0, .040), .0125, 'acier', .0110, n=18, bev=.001); cyl((0, 0, .040), (0, 0, .054), .0085, 'acier', n=16, bev=.001); boite((0, .001, .0555), (.0115, .022, .0040), 'acier', .001)
    pts = [(.0110, .0565), (.0225, .0520), (.0315, .0400), (.0365, .0200), (.0375, -.004), (.0345, -.024)]
    for p, q in zip(pts, pts[1:]): m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); d = (q[0] - p[0], q[1] - p[1]); boite((0, m[0], m[1]), (.0105, math.hypot(*d) + .0012, .0016), 'arete', .0004, rot=(math.atan2(d[1], d[0]), 0, 0), seg=1)
    return 0, []
NB, pasb = grenade() if GREN else pistolet() if PIST else fusil() if FUS else mitrailleuse()
# --- bras : corps MPFB, cinématique inverse à deux os ---
from bl_ext.user_default.mpfb.services.humanservice import HumanService
info = HumanService._create_default_human_info_dict(); info['phenotype'].update(dict(gender=1.0, age=.5, muscle=.62, weight=.5, height=.5)); info['phenotype']['race'] = dict(caucasian=1., asian=0., african=0.); info.update(rig='game_engine', eyes='', skin_mhmat='', clothes=[])
st = HumanService.get_default_deserialization_settings(); st['subdiv_levels'] = 0; HumanService.deserialize_from_dict(info, st)
hu = bpy.data.objects['Human']; rig = bpy.data.objects['Human.rig']; B = rig.data.bones
for m in list(hu.modifiers):
    if m.type == 'SUBSURF': hu.modifiers.remove(m)
RZ = Matrix.Rotation(math.pi, 4, 'Z'); eye = B['head'].head_local + Vector((0, -.09, .075)); TR = Matrix.Translation(-(RZ @ eye)) @ RZ   # l'œil vient à l'origine, regard vers +y
TR = Matrix.Translation((0, -.02, .03)) @ TR; inv = TR.inverted(); R3 = inv.to_3x3()
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for n in ('upperarm_l', 'upperarm_r'): rig.data.edit_bones[n].use_connect = False
bpy.ops.object.mode_set(mode='OBJECT'); COUPE = []
def pose(n, M): pb = rig.pose.bones[n]; pb.matrix = M; bpy.context.view_layer.update()
def orient(n, tete, d): b = B[n]; q = (b.tail_local - b.head_local).rotation_difference(d) @ b.matrix_local.to_quaternion(); pose(n, Matrix.Translation(tete) @ q.to_matrix().to_4x4())
CURL = {}
def bras(s, poignet, f, paume, pole, doigts, pouce):
    T = inv @ (G + Vector(poignet)); f = (R3 @ Vector(f)).normalized(); p = (R3 @ Vector(paume)); p = (p - f * p.dot(f)).normalized(); pole = (R3 @ Vector(pole)).normalized()
    S = rig.pose.bones['upperarm' + s].head.copy(); a = (B['lowerarm' + s].head_local - B['upperarm' + s].head_local).length; b = (B['hand' + s].head_local - B['lowerarm' + s].head_local).length
    d = T - S; S = T - d.normalized() * min(d.length, (a + b) * .94); d = T - S; L = min(d.length, (a + b) * .995); print('BRAS', s, 'distance', round(d.length, 3), 'portée', round(a + b, 3)); dn = d.normalized(); x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(0, a * a - x * x)); po = (pole - dn * pole.dot(dn)).normalized(); E = S + dn * x + po * h
    COUPE.append(((TR @ T), (TR.to_3x3() @ (T - E)).normalized()))
    orient('upperarm' + s, S, E - S); orient('lowerarm' + s, E, T - E)
    H = B['hand' + s]; f0 = (B['middle_01' + s].head_local - H.head_local).normalized(); th = (B['index_01' + s].head_local - B['pinky_01' + s].head_local).normalized(); p0 = f0.cross(th).normalized(); sg = 1 if s == '_l' else -1
    if p0.dot(Vector((-sg, 0, -.6))) < 0: p0 = -p0
    fr = lambda u, v: Matrix((u, v, u.cross(v))).transposed(); R = fr(f, p) @ fr(f0, p0).transposed()
    pose('hand' + s, Matrix.Translation(T) @ (R @ H.matrix_local.to_3x3()).to_4x4())
    for nom, vs in list(doigts.items()) + [('thumb', pouce)]:   # une liste = directions voulues, dans le repère de la vue
        for j, v in enumerate(vs if isinstance(vs, list) else []):
            pb = rig.pose.bones[f'{nom}_0{j + 1}{s}']; bpy.context.view_layer.update(); q = (pb.tail - pb.head).normalized().rotation_difference((R3 @ Vector(v)).normalized()); o = Matrix.Translation(pb.head)
            pb.matrix = o @ q.to_matrix().to_4x4() @ o.inverted() @ pb.matrix
    for nom, ang in [(n, a_) for n, a_ in list(doigts.items()) + [('thumb', pouce)] if not isinstance(a_, list)]:
        for j, a_ in enumerate(ang):
            b_ = B[f'{nom}_0{j + 1}{s}']; d_ = (b_.tail_local - b_.head_local).normalized(); ax = d_.cross(p0).normalized()
            if nom == 'thumb': ax = d_.cross((p0 * .75 - th * .66)).normalized()
            pb = rig.pose.bones[b_.name]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Quaternion(b_.matrix_local.to_3x3().inverted() @ ax, a_)
    bpy.context.view_layer.update()
    for nom in ('thumb', 'index', 'middle', 'pinky'): print('DOIGT', s, nom, *[tuple(round(c, 3) for c in (TR @ rig.pose.bones[f'{nom}_0{j}{s}'].tail) - G) for j in (1, 2, 3)])   # articulations dans le repère de l'arme
if GREN:   # paume vers l'avant et le haut, doigts refermés sur la boule
    bras('_l', (.004, -.078, -.052), (.10, .56, .82), (.12, .80, -.58), (-.7, -.2, -1), dict(index=(.62, .70, .45), middle=(.68, .74, .50), ring=(.74, .78, .50), pinky=(.80, .80, .50)), [(.80, .40, .45), (.62, .74, .24), (.40, .90, .05)])
elif PIST:
    bras('_r', (.042, -.108, -.050), (-.20, 1, -.12), (-1, -.05, .02), (.75, -.30, -1), dict(index=[(.26, .96, -.05), (-.88, .46, -.08), (-.74, -.64, .0)], middle=(1.02, 1.30, .75), ring=(1.10, 1.30, .75), pinky=(1.15, 1.25, .75)), [(-.92, .38, .10), (-.50, .86, -.02), (.0, 1, -.10)])
    bras('_l', (-.058, -.072, -.098), (.36, .93, .06), (.93, -.36, .10), (-.8, -.25, -1), dict(index=(.95, 1.05, .55), middle=(1.0, 1.05, .55), ring=(1.05, 1.05, .55), pinky=(1.1, 1.05, .55)), [(.10, .90, .42), (.12, .98, .10), (.10, .99, -.06)])
elif FUS:
    bras('_r', (.030, -.135, -.078), (-.16, 1, -.10), (-1, -.05, .02), (.7, -.35, -1), dict(index=(.35, .45, .25), middle=(1.05, 1.25, .7), ring=(1.12, 1.25, .7), pinky=(1.15, 1.2, .7)), (.25, .35, .3))
    bras('_l', (-.046, .318, -.092), (.40, .91, .10), (.30, -.12, 1), (-.8, -.1, -1), dict(index=(.80, .95, .6), middle=(.88, 1.0, .62), ring=(.92, 1.0, .62), pinky=(.96, .98, .55)), (.05, .30, .25))
else:
    bras('_r', (.030, -.135, -.088), (-.16, 1, -.10), (-1, -.05, .02), (.7, -.35, -1), dict(index=(.35, .45, .25), middle=(1.05, 1.25, .7), ring=(1.12, 1.25, .7), pinky=(1.15, 1.2, .7)), (.25, .35, .3))
    bras('_l', (-.048, .300, -.118), (.42, .90, .12), (.30, -.12, 1), (-.8, -.1, -1), dict(index=(.72, .85, .5), middle=(.80, .90, .55), ring=(.85, .92, .55), pinky=(.9, .9, .5)), (.05, .30, .25))
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(hu.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(TR @ hu.matrix_world)
aid = {g.index: g.name for g in hu.vertex_groups}; mainre = re.compile(r'^(hand|thumb|index|middle|ring|pinky)_')
for genre in ('gant', 'manche'):
    bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active; kill = []
    for v in bm.verts:
        wh = wl = wo = 0; hp = False
        for k, w in v[dl].items():
            n = aid[k]
            if 'helper' in n.lower() or 'joint' in n.lower(): hp = hp or w > .5
            elif mainre.match(n): wh += w
            elif n.startswith('lowerarm'): wl += w
            elif n.startswith('upperarm'): wo += w
        ok = (wh + wl > .3) if genre == 'gant' else (wl + wo + wh > .3)
        if hp or not ok or (GREN and v.co.x > .10): kill.append(v)
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    for i, (pt, d) in enumerate(COUPE):   # coupe nette au poignet, côté par côté
        cote = [v for v in bm.verts if (v.co - pt).length < .75 and min(range(len(COUPE)), key=lambda j: abs((v.co - COUPE[j][0]).cross(COUPE[j][1]).length)) == i]; ens = set(cote)
        geom = cote + [e for e in bm.edges if e.verts[0] in ens and e.verts[1] in ens] + [f for f in bm.faces if all(v in ens for v in f.verts)]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=pt - d * (.052 if genre == 'gant' else .030), plane_no=d, clear_inner=genre == 'gant', clear_outer=genre == 'manche')
    bm.normal_update(); k = .0022 if genre == 'gant' else .011
    from mathutils import noise as mn
    for v in bm.verts: v.co += v.normal * (k + (0 if genre == 'gant' else .0055 * mn.noise(v.co * 26) + .004 * math.sin(v.co.y * 95 + 6 * mn.noise(v.co * 9))))
    m2 = bpy.data.meshes.new(genre); bm.to_mesh(m2); bm.free(); o = bpy.data.objects.new(genre, m2); bpy.context.collection.objects.link(o)
    for q in m2.polygons: q.use_smooth = True; q.material_index = 0
    if genre == 'manche': bpy.context.view_layer.objects.active = o; md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = -.004
    fin(o, genre, 0, 0, 'bras'); print('PIECE', genre, len(m2.polygons))
for o in (hu, rig): o.hide_render = True
# --- export : occlusion par lancer de rayons ---
dg = bpy.context.evaluated_depsgraph_get(); TV, TF = [], []; data = []
for o in OBJ:
    m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); m.transform(o.matrix_world); bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.triangulate(bm, faces=bm.faces)
    if o['g'] != 'bras':
        for f in bm.faces: f.smooth = True
        for e in bm.edges: e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > .62)
    bm.to_mesh(m); bm.free(); b0 = len(TV); TV += [v.co.copy() for v in m.vertices]; TF += [[b0 + i for i in p.vertices] for p in m.polygons]; data.append((o['g'], o, m))
bvh = BVHTree.FromPolygons(TV, TF); rng = np.random.default_rng(1); DIR = rng.normal(size=(40, 3)); DIR = [Vector(d / np.linalg.norm(d)) for d in DIR]; cache = {}
def ao(p, n):
    k = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 1), round(n.y, 1), round(n.z, 1))
    if k in cache: return cache[k]
    s = t = 0; o = p + n * .0008
    for d in DIR:
        c = d.dot(n)
        if c < .05: d = -d; c = -c
        if c < .05: continue
        h = bvh.ray_cast(o, d, .16); t += c; s += c if h[0] is None else c * min(1, h[3] / .16) ** .8
    cache[k] = s / max(t, 1e-3); return cache[k]
def cotes(m):   # chaque bras est une pièce d'un seul tenant : gauche ou droite selon le poignet qu'elle entoure
    pa = list(range(len(m.vertices)))
    def ra(i):
        while pa[i] != i: pa[i] = pa[pa[i]]; i = pa[i]
        return i
    for e in m.edges: a, b = ra(e.vertices[0]), ra(e.vertices[1]); pa[a] = b
    vo = {}
    for v in m.vertices:
        q = vo.setdefault(ra(v.index), [0, 0])
        for k, (pt, d) in enumerate(COUPE): q[k] += (v.co - (pt - d * .041)).length < .055
    return lambda p: 'brasD' if vo[ra(p.vertices[0])][0] >= vo[ra(p.vertices[0])][1] else 'brasG'
groupes = ['arme'] + (['bras'] if GREN else ['brasD', 'brasG', 'chargeur'] if PIST else ['brasD', 'brasG', 'pompe', 'cartouche'] if FUS else ['brasD', 'brasG', 'capot', 'caisse']) + ['bande%d' % i for i in range(NB)]; V, I, tab = [], [], {}
COTE = {} if GREN else {o.name: cotes(m) for gg, o, m in data if gg == 'bras'}
for g in groupes:
    deb = len(I)
    for gg, o, m in data:
        if gg != g and not (gg == 'bras' and g.startswith('bras')): continue
        seen = {}
        for p in m.polygons:
            if g in ('brasD', 'brasG') and COTE[o.name](p) != g: continue
            mt = MAT[m.materials[p.material_index].name.split('.')[0]]
            for li in p.loop_indices:
                vi = m.loops[li].vertex_index; n = m.corner_normals[li].vector; k = (vi, round(n.x * 40), round(n.y * 40), round(n.z * 40), p.material_index)
                if k not in seen:
                    c = m.vertices[vi].co; seen[k] = len(V); a = ao(c, n); V.append((c.x, c.z, -c.y, n.x, n.z, -n.y, *[min(1, x) ** .5 for x in mt[0]], a, mt[1], mt[2], mt[3] / 3))
                I.append(seen[k])
    tab[g] = [deb, len(I) - deb]
A = np.array(V); print('ARME', len(A), 'sommets', len(I) // 3, 'triangles', {k: v[1] // 3 for k, v in tab.items() if 'bande' not in k})
buf = np.zeros(len(A), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4), ('m', 'u1', 4)]); buf['p'] = A[:, :3]; buf['n'][:, :3] = np.round(A[:, 3:6] * 127); buf['c'] = np.round(np.clip(A[:, 6:10], 0, 1) * 255); buf['m'][:, :3] = np.round(A[:, 10:13] * 255)
FICHIER = dict(arme='mitrailleuse', pistolet='pistolet9').get(NOM, NOM)
open(os.path.join(OUT, FICHIER + '.bin'), 'wb').write(buf.tobytes() + np.array(I, np.uint16).tobytes())
json.dump(dict(nv=len(A), ni=len(I), groupes=tab, bande=pasb, centre=[G.x, G.z, -G.y], **({} if GREN else dict(axe=[0, -.9553, .2955]) if PIST else dict(port=[G.x, G.z - .040, -(G.y + .092)], cartouche=[G.x - .004, G.z - .060, -(G.y + .412)]) if FUS else dict(capot=[G.x, G.z + .034, -(G.y + .186)])), **(dict(bouche=[G.x, G.z + .004, -(G.y + .150)], ejection=[G.x + .014, G.z + .014, -(G.y + .050)], lampe=[G.x, G.z - .044, -(G.y + .143)]) if PIST else dict(bouche=[G.x, G.z + .012, -(G.y + .72)], ejection=[G.x + .026, G.z + .010, -(G.y + .10)], lampe=[G.x + .029, G.z - .006, -(G.y + .678)]) if FUS else dict(bouche=[G.x, G.z + .006, -(G.y + .87)], ejection=[G.x + .034, G.z - .004, -(G.y + .13)], lampe=[G.x - .04, G.z + .004, -(G.y + .49)]))), open(os.path.join(OUT, FICHIER + '.json'), 'w'))
# --- aperçus (sauf si « vite » est demandé) ---
if 'vite' in RESTE: sys.exit(0)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 10; sc.cycles.use_denoising = True; w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .55, 1); sc.world = w
bpy.ops.object.light_add(type='SUN'); s = bpy.context.active_object; s.data.energy = 4; s.rotation_euler = (.8, .5, .3); sc.render.resolution_x = 760; sc.render.resolution_y = 430
def vue(nom, loc, rot, fov):
    bpy.ops.object.camera_add(location=loc, rotation=rot); c = bpy.context.active_object; c.data.clip_start = .01; c.data.angle = fov; sc.camera = c; sc.render.filepath = os.path.join(TMP, nom); bpy.ops.render.render(write_still=True)
vue(NOM + '_vue.png', (0, 0, 0), (math.pi / 2, 0, 0), math.radians(75)); vue(NOM + '_cote.png', (-.62, .40, .0) if GREN else (-.42, .42, .02) if PIST else (-1.0, .45, .15), (math.radians(72 if PIST else 78), 0, math.radians(-90)), math.radians(52))
if PIST: vue(NOM + '_droite.png', (.50, .40, .02), (math.radians(72), 0, math.radians(90)), math.radians(52))
