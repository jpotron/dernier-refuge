# Fabrique un zombie : corps MPFB + vêtements -> maillage allégé + atlas de textures (peau morte, sang, saleté)
# usage : blender -b --python zombie.py -- <dossier_sortie> <id> [maille]     (maille : refait le maillage seul, avec les cuissons déjà faites)
import bpy, bmesh, sys, os, math, json, time
T0 = time.time()
def top(n): print('CHRONO', n, round(time.time() - T0, 1), 's', flush=True)
import numpy as np
from mathutils import Vector, Quaternion, Matrix
from bl_ext.user_default.mpfb.services.humanservice import HumanService

OUT, PID, *RESTE = sys.argv[sys.argv.index('--') + 1:]; VITE = 'maille' in RESTE
os.makedirs(OUT, exist_ok=True)
RES = 1024
Z = {
 # m : 1 = barbe naissante ; asym : visage de travers ; mech : longueur des mèches (m) ; plaie : blessure principale (voir zombie_peau.py)
 'z1': dict(gender=1, age=.66, muscle=.38, weight=.22, height=.56, race='caucasian', skin='middleage_caucasian_male', hair='short04', cloth='male_casualsuit03', shoes='shoes02', seed=1, asym=('asym-jaw-1-l', 'asym-brown-1-r'), mech=(.02, .05), plaie='joue'),
 'z2': dict(gender=0, age=.62, muscle=.35, weight=.22, height=.50, race='caucasian', skin='middleage_caucasian_female', hair='long01', cloth='female_casualsuit01', shoes='shoes05', seed=2, asym=('asym-mouth-1-r', 'asym-eye-1-l'), mech=(.10, .24), plaie='cou'),
 'z3': dict(gender=1, age=.80, muscle=.55, weight=.60, height=.60, race='caucasian', skin='old_caucasian_male', hair=None, cloth='male_worksuit01', shoes='shoes06', seed=3, asym=('asym-jaw-2-r', 'asym-nose-1-l'), mech=None, plaie='crane'),
 'z4': dict(gender=1, age=.68, muscle=.40, weight=.28, height=.64, race='african', skin='middleage_african_male', hair='short01', cloth='male_elegantsuit01', shoes='shoes04', seed=4, asym=('asym-cheek-1-l', 'asym-mouth-2-l'), mech=(.012, .03), plaie='bouche'),
 'z5': dict(gender=1, age=.60, muscle=.45, weight=.26, height=.48, race='asian', skin='middleage_asian_male', hair='short02', cloth='male_casualsuit06', shoes='shoes05', seed=5, asym=('asym-eye-2-r', 'asym-jaw-3-l'), mech=(.03, .07), plaie='oeil'),
 'z6': dict(gender=0, age=.74, muscle=.32, weight=.30, height=.46, race='caucasian', skin='old_caucasian_female', hair='ponytail01', cloth='female_elegantsuit01', shoes='shoes04', seed=6, asym=('asym-jaw-1-r', 'asym-cheek-2-l'), mech=(.06, .16), plaie='joue'),
 'z7': dict(gender=1, age=.64, muscle=.50, weight=.80, height=.58, race='caucasian', skin='middleage_caucasian_male', hair='short03', cloth='male_casualsuit05', shoes='shoes06', seed=7, asym=('asym-nose-2-r', 'asym-brown-2-l'), mech=(.02, .055), plaie='cou'),
 'z8': dict(gender=1, age=.88, muscle=.28, weight=.10, height=.62, race='caucasian', skin='old_caucasian_male', hair=None, cloth='male_casualsuit01', shoes='shoes03', seed=8, asym=('asym-mouth-2-r', 'asym-temple-1-l'), mech=None, plaie='bouche'),
 # zombies spéciaux : fin = force des creux du visage et du corps ; plus : formes ajoutées ; nu : torse nu ; coupe : chemise arrachée sous cette part de la taille
 'z9': dict(gender=1, age=.62, muscle=1., weight=.78, height=.93, race='caucasian', skin='middleage_caucasian_male', hair=None, cloth='male_casualsuit04', shoes='shoes06', seed=9, asym=('asym-jaw-2-r', 'asym-brown-2-l'), mech=None, plaie='crane', fin=0, nu=True,
    plus=[('torso-muscle-pectoral-incr', 1.), ('torso-muscle-dorsi-incr', 1.), ('torso-vshape-incr', .8), ('torso-scale-horiz-incr', .8), ('torso-scale-depth-incr', .7), ('measure-neck-circ-incr', 1.), ('neck-scale-horiz-incr', .8), ('head-scale-horiz-decr', .4), ('head-scale-vert-decr', .5)] + [(f'{s}-{n}', v) for s in 'lr' for n, v in (('upperarm-muscle-incr', 1.), ('upperarm-shoulder-muscle-incr', 1.), ('upperarm-scale-horiz-incr', .8), ('upperarm-scale-depth-incr', .8), ('lowerarm-muscle-incr', 1.), ('lowerarm-scale-horiz-incr', .9), ('lowerarm-scale-depth-incr', .9), ('hand-scale-incr', 1.), ('upperleg-muscle-incr', .8), ('lowerleg-muscle-incr', .8))]),
 'z10': dict(gender=0, age=.70, muscle=.22, weight=.0, height=.66, race='caucasian', skin='old_caucasian_female', hair='long01', cloth='female_casualsuit02', shoes=None, seed=10, asym=('asym-jaw-1-l', 'asym-eye-1-r'), mech=(.16, .34), plaie='bouche', fin=1.,
    plus=[('mouth-scale-vert-incr', 1.), ('mouth-scale-horiz-incr', .5), ('measure-neck-height-incr', .8), ('head-scale-vert-incr', .5), ('torso-scale-horiz-decr', .4), ('stomach-tone-decr', .3), ('breast-volume-vert-down', .0)] + [(f'{s}-{n}', v) for s in 'lr' for n, v in (('lowerarm-scale-vert-incr', .7), ('upperarm-scale-vert-incr', .3), ('upperarm-muscle-decr', .8), ('lowerarm-muscle-decr', .8), ('upperleg-muscle-decr', .8), ('lowerleg-muscle-decr', .8))]),
 'z11': dict(gender=1, age=.66, muscle=.30, weight=1., height=.50, race='caucasian', skin='old_caucasian_male', hair='short04', cloth='male_casualsuit04', shoes='shoes05', seed=11, asym=('asym-cheek-2-l', 'asym-jaw-1-r'), mech=(.015, .04), plaie='joue', fin=0, coupe=.86, ventre=.115,
    plus=[('stomach-pregnant-incr', 1.), ('stomach-tone-decr', 1.), ('measure-waist-circ-incr', 1.), ('measure-underbust-circ-incr', .8), ('head-fat-incr', 1.), ('neck-double-incr', 1.), ('measure-neck-circ-incr', .8), ('hip-scale-horiz-incr', .5), ('torso-scale-depth-incr', .6)] + [(f'{s}-{n}', v) for s in 'lr' for n, v in (('upperarm-fat-incr', .8), ('lowerarm-fat-incr', .7), ('cheek-volume-incr', .8), ('upperleg-fat-incr', .6))]),

 # le partenaire du jeu à deux : bien vivant (visage intact, bouche fermée, mains prêtes à tenir une arme), peint par survivant_peau.py
 'z12': dict(gender=1, age=.52, muscle=.62, weight=.42, height=.62, race='caucasian', skin='young_caucasian_male', hair='short02', cloth='male_casualsuit02', shoes='shoes06', seed=12, asym=(), mech=None, plaie='', fin=0, vivant=True),
}
P = Z[PID]; rng = np.random.default_rng(P['seed'] * 77)

bpy.ops.wm.read_factory_settings(use_empty=True)
info = HumanService._create_default_human_info_dict()
info['phenotype'].update({k: P[k] for k in ('gender', 'age', 'muscle', 'weight', 'height')})
info['phenotype']['race'] = {k: 1.0 if k == P['race'] else 0.0 for k in ('caucasian', 'asian', 'african')}
def T(n, v): return dict(target=n, value=v)
# visage : joues creusées, yeux enfoncés, lèvres rétractées, un peu de travers
GROS = P['weight'] > .5; k_ = P.get('fin', .45 if GROS else 1.0)
tg = [T('mouth-open', .42), T('mouth-upward-retraction', .55), T('mouth-depression-retraction', .55), T('nose-compression', .45), T('mouth-upperlip-height-decr', .8), T('mouth-lowerlip-height-decr', .8), T('mouth-upperlip-volume-decr', .8), T('mouth-lowerlip-volume-decr', .8),
      T('head-fat-decr', .9 * k_), T('head-age-incr', .9), T('nose-volume-decr', .5), T('chin-bones-incr', .4), T('neck-scale-horiz-decr', .45 * k_), T('measure-neck-circ-decr', .55 * k_), T('forehead-temple-decr', .8), T('torso-scale-depth-decr', .30 * k_)]
for s in ('left', 'right'): tg += [T(f'eyebrows-{s}-down', .85), T(f'nose-{s}-elevation', .5)]
tg += [T('eye-left-slit', .25), T('eye-right-slit', .05)]
for s in 'lr': tg += [T(f'{s}-cheek-volume-decr', 1.0 * k_), T(f'{s}-cheek-inner-decr', 1.0 * k_), T(f'{s}-cheek-bones-incr', .95), T(f'{s}-eye-push1-in', .75), T(f'{s}-eye-bag-incr', 1.0), T(f'{s}-eye-bag-in', .5),
                      T(f'{s}-upperarm-fat-decr', .7 * k_), T(f'{s}-lowerarm-fat-decr', .7 * k_), T(f'{s}-hand-fingers-diameter-decr', .5), T(f'{s}-hand-fingers-length-incr', .45), T(f'{s}-upperleg-fat-decr', .5 * k_), T(f'{s}-lowerleg-fat-decr', .5 * k_)]
tg += [T(n, .75) for n in P['asym']]
if P.get('vivant'): tg = []
tg = [t for t in tg if t['value'] > 0] + [T(n, v) for n, v in P.get('plus', []) if v > 0]
info['targets'] = tg
E = 'low-poly/low-poly.mhclo'
info.update(eyes=E, eyebrows='', eyelashes='', teeth='teeth_shape03/teeth_shape03.mhclo',
            hair=f"{P['hair']}/{P['hair']}.mhclo" if P['hair'] else '', skin_mhmat=f"{P['skin']}/{P['skin']}.mhmat",
            skin_material_type='ENHANCED', rig='game_engine',
            clothes=[f"{P['cloth']}/{P['cloth']}.mhclo", *([f"{P['shoes']}/{P['shoes']}.mhclo"] if P['shoes'] else [])], alternative_materials={})
st = HumanService.get_default_deserialization_settings(); st['subdiv_levels'] = 0
HumanService.deserialize_from_dict(info, st)
human = bpy.data.objects['Human']; rig = bpy.data.objects['Human.rig']
print('OBJETS', [(o.name, o.type) for o in bpy.data.objects])
if human.data.shape_keys: print('FORMES', len(human.data.shape_keys.key_blocks))

# doigts crispés (figés dans le maillage)
bpy.context.view_layer.objects.active = rig
for pb in rig.pose.bones:
    n = pb.name
    pb.rotation_mode = 'QUATERNION'
    for f, k in (('index', .55), ('middle', .7), ('ring', .85), ('pinky', .75)):
        if n.startswith(f):
            j = int(n.split('_')[1])
            # axe de flexion : perpendiculaire à l'os et à la paume, en espace os
            a = (.35 if j == 1 else .75 if j == 2 else .5) * (1.55 if P.get('vivant') else k * float(rng.uniform(.6, 1.25)))
            s = 1 if n.endswith('_l') else -1
            b = rig.data.bones[n]; d = (b.tail_local - b.head_local).normalized()
            palm = Vector((-s, 0, -.6)).normalized()  # la paume regarde vers le corps en pose A
            ax = d.cross(palm).normalized(); axl = b.matrix_local.to_3x3().inverted() @ ax
            pb.rotation_quaternion = Quaternion(axl, a)
bpy.context.view_layer.update()

# torse nu ou chemise arrachée : on retire le tissu et on remontre la peau que ce tissu cachait
if P.get('nu') or P.get('coupe'):
    co_ = next(o for o in bpy.data.objects if o.type == 'MESH' and P['cloth'] in o.name)
    dg = bpy.context.evaluated_depsgraph_get(); e_ = co_.evaluated_get(dg); cz = [(co_.matrix_world @ v.co) for v in e_.data.vertices]; par = list(range(len(cz)))
    def rac(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for ed_ in co_.data.edges: par[rac(ed_.vertices[0])] = rac(ed_.vertices[1])
    ile = {}
    for i in range(len(cz)): ile.setdefault(rac(i), []).append(i)
    haut_ = [l for l in ile.values() if sum(cz[i].z for i in l) / len(l) > .62 * max(c.z for c in cz)]; bas_ = [l for l in ile.values() if l not in haut_]; TA = max(cz[i].z for l in bas_ for i in l); hm = max(c.z for c in cz)
    CP = (P['coupe'] * hm if P.get('coupe') else 9.); print('TAILLE', round(TA, 3), 'coupe', round(CP, 3), 'iles', [(len(l), round(sum(cz[i].z for i in l) / len(l), 2)) for l in ile.values()])
    ot = {i for l in haut_ for i in l if cz[i].z < CP + .035 * math.sin(cz[i].x * 31 + 1) + .02 * math.sin(cz[i].x * 83 + cz[i].y * 40)}
    bm = bmesh.new(); bm.from_mesh(co_.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in ot], context='VERTS'); bm.to_mesh(co_.data); bm.free()
    for m in [m for m in human.modifiers if m.type == 'MASK']: m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); hz_ = [(human.matrix_world @ v.co).z for v in human.evaluated_get(dg).data.vertices]
    for m in [m for m in human.modifiers if m.type == 'MASK']:
        m.show_viewport = True; g_ = m.vertex_group; print('MASQUE', m.name, g_)
        if P['cloth'] in g_ or g_.lower().startswith('delete'): human.vertex_groups[g_].remove([i for i in range(len(human.data.vertices)) if TA - .035 < hz_[i] < CP + .03])
dg = bpy.context.evaluated_depsgraph_get()
def find_img(nt, key=None, d=0):
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE' and n.image and (key is None or key in n.image.name.lower()): return n.image
        if n.type == 'GROUP' and n.node_tree and d < 4:
            r = find_img(n.node_tree, key, d + 1)
            if r: return r
    return None
parts = []
helpers = {g.index for g in human.vertex_groups if 'helper' in g.name.lower() or 'joint' in g.name.lower()}
for o in list(bpy.data.objects):
    if o.type != 'MESH': continue
    for m in list(o.modifiers):
        if m.type == 'SUBSURF': o.modifiers.remove(m)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    n = o.name
    kind = 'skin' if n == 'Human' else 'eye' if 'low-poly' in n else 'teeth' if 'teeth' in n else 'hair' if P['hair'] and P['hair'] in n else 'shoe' if 'shoes' in n else 'cloth'
    c = bpy.data.objects.new('P_' + kind, me); bpy.context.collection.objects.link(c)
    for g in o.vertex_groups: c.vertex_groups.new(name=g.name)
    if kind == 'skin' and helpers:
        bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if any(k in helpers and w > .5 for k, w in v[dl].items())], context='VERTS')
        bm.to_mesh(me); bm.free()
    mats = [s.material for s in o.material_slots if s.material]
    m = mats[0] if mats else None
    c['dif'] = ''; imgs = {}
    if m:
        imgs['dif'] = find_img(m.node_tree, 'diffuse') or find_img(m.node_tree)
        imgs['nor'] = find_img(m.node_tree, 'normal')
        base = os.path.dirname(bpy.path.abspath(imgs['dif'].filepath)) if imgs['dif'] else ''
        for f in (os.listdir(base) if base and os.path.isdir(base) else []):
            if f.lower().endswith('_ao.png'): imgs['ao'] = bpy.data.images.load(os.path.join(base, f))
            if 'normal' in f.lower() and not imgs['nor']: imgs['nor'] = bpy.data.images.load(os.path.join(base, f))
    print('PIECE', kind, n, len(me.polygons), {k: v.name if v else None for k, v in imgs.items()})
    parts.append((kind, c, imgs))
    bpy.data.objects.remove(o)

CODE = dict(skin=(1, 0, 0), cloth=(0, 1, 0), shoe=(0, 1, 1), hair=(0, 0, 1), eye=(1, 1, 0), teeth=(1, 0, 1))
for kind, c, imgs in parts:
    m = bpy.data.materials.new('M_' + kind); m.use_nodes = True; nt = m.node_tree
    p = nt.nodes['Principled BSDF']; uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = c.data.uv_layers[0].name
    em = nt.nodes.new('ShaderNodeEmission'); em.name = 'EM'
    cols = {}
    if imgs.get('dif'):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = imgs['dif']; nt.links.new(uvn.outputs[0], t.inputs[0]); cols['dif'] = t.outputs[0]; cols['a'] = t.outputs[1]
        if imgs.get('ao'):
            t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = imgs['ao']; imgs['ao'].colorspace_settings.name = 'Non-Color'; nt.links.new(uvn.outputs[0], t2.inputs[0])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            nt.links.new(t.outputs[0], mx.inputs[6]); nt.links.new(t2.outputs[0], mx.inputs[7]); cols['dif'] = mx.outputs[2]
    if imgs.get('nor'):
        imgs['nor'].colorspace_settings.name = 'Non-Color'
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = imgs['nor']; nt.links.new(uvn.outputs[0], t.inputs[0])
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = c.data.uv_layers[0].name; nm.inputs[0].default_value = 1.3
        nt.links.new(t.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], p.inputs['Normal'])
    c.data.materials.clear(); c.data.materials.append(m)
    c['k'] = kind; imgs['cols'] = cols; imgs['mat'] = m
    for q in c.data.polygons: q.material_index = 0; q.use_smooth = True
    c.data.uv_layers[0].name = 'src'
    while len(c.data.uv_layers) > 1: c.data.uv_layers.remove(c.data.uv_layers[-1])
    c.data.uv_layers.new(name='atlas'); c.data.uv_layers['atlas'].active = True
    for uvn_ in [x for x in nt.nodes if x.type in ('UVMAP', 'NORMAL_MAP')]: uvn_.uv_map = 'src'

# --- repères du visage et sculpture (creux des joues, tempes, orbites) ---
def moy(o, f=lambda v: True):
    l = [v.co for v in o.data.vertices if f(v.co)]; return sum(l, Vector()) / len(l)
SK = next(c for k, c, _ in parts if k == 'skin'); EY = next(c for k, c, _ in parts if k == 'eye'); TE = next(c for k, c, _ in parts if k == 'teeth')
eL, eR = moy(EY, lambda c: c.x > 0), moy(EY, lambda c: c.x < 0); HC = (eL + eR) / 2; zt = [v.co.z for v in TE.data.vertices]; yt = min(v.co.y for v in TE.data.vertices)
# fente de la bouche : milieu du vide entre dents du haut et du bas, sur le devant
fr = sorted(v.co.z for v in TE.data.vertices if v.co.y < yt + .012); mi_ = (min(zt) + max(zt)) / 2; ga = max(range(len(fr) - 1), key=lambda i: (fr[i + 1] - fr[i]) * (abs((fr[i + 1] + fr[i]) / 2 - mi_) < .010)); BO = Vector((0, yt - .006, (fr[ga] + fr[ga + 1]) / 2)); print('BOUCHE', [round(c, 3) for c in BO], 'ouverture', round(fr[ga + 1] - fr[ga], 4), 'dents', round(min(zt), 3), round(max(zt), 3), 'YEUX', [round(c, 3) for c in HC])
creux = []
for s_ in (1, -1): creux += [(Vector((s_ * .047, HC.y + .022, BO.z + .012)), .030, .0065 * k_), (Vector((s_ * .066, HC.y + .028, HC.z + .030)), .026, .0045), (Vector((s_ * abs(HC.x + eL.x), HC.y - .010, HC.z - .021)), .013, .0028)]
if P.get('vivant'): creux = []
SK.data.update(); nm_ = [v.normal.copy() for v in SK.data.vertices]
for v, n_ in zip(SK.data.vertices, nm_):
    for c_, r_, p_ in creux:
        d_ = (v.co - c_).length / r_
        if d_ < 1: v.co -= n_ * p_ * (1 - d_ * d_) ** 2
SK.data.update()
# os de la mâchoire (n° 22) : part d'une peau qui suit l'ouverture de la bouche
JP = Vector((0, HC.y + .068, HC.z - .024)); LV = math.atan2(BO.z - JP.z, JP.y - BO.y); SS = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
MZ = min(v.co.z for v in SK.data.vertices if v.co.y < HC.y + .012 and v.co.z > BO.z - .075 and abs(v.co.x) < .02)
def machoire(kind, c):
    if kind == 'teeth': return 1. if c.z < BO.z else 0.
    if kind != 'skin' or c.z > HC.z or c.z < BO.z - .14: return 0.
    f = JP.y - c.y
    if f < .004: return 0.
    a = LV - math.atan2(c.z - JP.z, f); l = SS(.020, .040, abs(c.x)); b = (1 - l) * .004 + l * .24
    return SS(-b, b * 1.25, a) * SS(.004, .034, f) * (1 - SS(.0, .050, MZ - c.z))
# ventre gonflé : on pousse la peau et le tissu vers l'avant et les côtés, autour du nombril
if P.get('ventre'):
    hv = max(v.co.z for v in SK.data.vertices); cv = Vector((0, .02, hv * .625))
    for kind, c, _ in parts:
        if kind not in ('skin', 'cloth'): continue
        for v in c.data.vertices:
            d_ = v.co - cv
            if abs(d_.x) > .30: continue
            q_ = (d_.x / .40) ** 2 + (d_.z / .30) ** 2 + (max(0, d_.y + .02) / .10) ** 2
            if q_ < 1: v.co += Vector((d_.x * .9, d_.y - .16, d_.z * .35 - .02)).normalized() * P['ventre'] * (1 - q_) ** 1.5
        c.data.update()
top('pieces')
# --- allègement par pièce ---
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
GOAL = dict(skin=4300 if P.get('nu') or P.get('coupe') else 3300, cloth=1500 if P.get('nu') else 2500, shoe=420, hair=760, eye=140, teeth=300)

# --- atlas UV : îlots d'origine, tête agrandie ---
for kind, c, _ in parts:
    uv = c.data.uv_layers
    a = np.empty(len(c.data.loops) * 2, np.float32); uv['src'].data.foreach_get('uv', a); uv['atlas'].data.foreach_set('uv', a)
FACE = np.array([p.center.y < HC.y + .036 and HC.z + .062 > p.center.z > MZ - .012 and abs(p.center.x) < .085 for p in SK.data.polygons])
FL = np.repeat(FACE, [p.loop_total for p in SK.data.polygons]); a = np.empty(len(SK.data.loops) * 2, np.float32); SK.data.uv_layers['atlas'].data.foreach_get('uv', a); a = a.reshape(-1, 2); a[FL] += 7; SK.data.uv_layers['atlas'].data.foreach_set('uv', a.ravel()); print('VISAGE', FACE.sum(), 'faces')
sel(parts[0][1])
for _, c, _ in parts: c.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
headz = (rig.matrix_world @ rig.data.bones['neck_01'].head_local).z
for kind, c, _ in parts:
    me = c.data; nl = len(me.loops)
    a = np.empty(nl * 2, np.float32); me.uv_layers['atlas'].data.foreach_get('uv', a); a = a.reshape(-1, 2)
    vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    k = dict(skin=1.0, cloth=.92, shoe=.5, hair=.7, eye=1.5, teeth=.8)[kind]
    if kind == 'skin':
        # agrandit les îlots de la tête (îlot entier : on teste la hauteur moyenne par îlot via propagation)
        import collections
        par = np.arange(len(me.vertices))
        def f(x):
            while par[x] != x: par[x] = par[par[x]]; x = par[x]
            return x
        for e in me.edges: 
            x, y = f(e.vertices[0]), f(e.vertices[1])
            if x != y: par[x] = y
        root = np.array([f(i) for i in range(len(par))]); hz = {r: co[root == r, 2].max() for r in np.unique(root)}
        m_ = np.array([hz[r] > headz + .05 for r in root])[vi]
        a[m_ & ~FL] *= 1.35 if P['hair'] else 1.75; a[FL] *= 3.7
    a *= k
    me.uv_layers['atlas'].data.foreach_set('uv', a.ravel())
sel(parts[0][1])
for _, c, _ in parts: c.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin=.003, scale=True)
bpy.ops.object.mode_set(mode='OBJECT')

top('uv')
# --- cuissons ---
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
sc.render.bake.margin = 6; sc.render.bake.use_clear = False
def bake(name, typ, setup, samples=1, flt=False):
    im = bpy.data.images.new(name, RES, RES, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.generated_color = (0, 0, 0, 1)
    for kind, c, imgs in parts:
        nt = imgs['mat'].node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        setup(kind, nt, out, imgs)
        t = nt.nodes.get('CIBLE') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'CIBLE'; t.image = im; nt.nodes.active = t
    sel(parts[0][1])
    for _, c, _ in parts: c.select_set(True)
    sc.cycles.samples = samples
    kw = dict(type=typ, uv_layer='atlas')
    bpy.ops.object.bake(**kw)
    top(name)
    px = np.empty(RES * RES * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(RES, RES, 4)[:, :, :3].copy()
def emit(src):
    def s(kind, nt, out, imgs):
        em = nt.nodes['EM']
        for l in list(em.inputs[0].links): nt.links.remove(l)
        v = src(kind, imgs)
        if isinstance(v, tuple): em.inputs[0].default_value = (*v, 1)
        else: nt.links.new(v, em.inputs[0])
        nt.links.new(em.outputs[0], out.inputs[0])
    return s
def shade(kind, nt, out, imgs): nt.links.new(nt.nodes['Principled BSDF'].outputs[0], out.inputs[0])
if VITE: alp = np.load(os.path.join(OUT, PID + '_cuisson.npz'))['alp'].astype(np.float32)
else:
  alb = bake('b_alb', 'EMIT', emit(lambda k, i: i['cols'].get('dif', (.5, .45, .4))))
  ids = bake('b_id', 'EMIT', emit(lambda k, i: CODE[k]))
  if P['hair']:
      tous = parts; parts = [p for p in tous if p[0] == 'hair']; alp = bake('b_alp', 'EMIT', emit(lambda k, i: i['cols']['a'] if 'a' in i['cols'] else (1., 1., 1.)))[:, :, 0]; parts = tous
  else: alp = np.ones((RES, RES), np.float32)
  nor = bake('b_nor', 'NORMAL', shade)
  pos = bake('b_pos', 'POSITION', shade)
  ao = bake('b_ao', 'AO', shade, 6)[:, :, 0]
  print('CUISSON OK', alb.mean(), pos.min((0, 1)), pos.max((0, 1)))

  eyeo = next(c for k, c, _ in parts if k == 'eye'); teeo = next(c for k, c, _ in parts if k == 'teeth')
  np.savez(os.path.join(OUT, PID + '_cuisson.npz'), alb=alb.astype(np.float16), ids=ids.astype(np.float16), alp=alp.astype(np.float16), nor=nor.astype(np.float16), pos=pos.astype(np.float32), ao=ao.astype(np.float16),
           ev=np.array([v.co[:] for v in eyeo.data.vertices]), tv=np.array([v.co[:] for v in teeo.data.vertices]), seed=P['seed'], bouche=np.array(BO), oeils=np.array([eL, eR]), menton=MZ, race=P['race'], plaie=P['plaie'], cheveux=bool(P['hair']), femme=P['gender'] < .5)

# --- squelette allégé ---
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
         'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r']
names = {b.name.lower(): b.name for b in rig.data.bones}
def anc(n):
    b = rig.data.bones.get(n)
    while b:
        if b.name.lower() in BONES: return BONES.index(b.name.lower())
        b = b.parent
    return 0
CV = lambda v: (v.x, v.z, -v.y); MATIERE = dict(skin=0, cloth=.2, shoe=.4, hair=.6, eye=.8, teeth=1.)
heads = [CV(rig.matrix_world @ rig.data.bones[names[b]].head_local) for b in BONES]; tails = [CV(rig.matrix_world @ rig.data.bones[names[b]].tail_local) for b in BONES]

def finish(objs):
    """données GPU d'un ensemble de pièces"""
    VV, II, base = [], [], 0
    for kind, c in objs:
        me = c.data; me.calc_loop_triangles(); me.uv_layers['atlas'].active = True
        me.calc_tangents(uvmap='atlas')
        gi = {g.index: anc(g.name) for g in c.vertex_groups if g.name in rig.data.bones}
        W = []
        for v in me.vertices:
            w = {}
            for g in v.groups:
                if g.group in gi: w[gi[g.group]] = w.get(gi[g.group], 0) + g.weight
            if kind in ('eye', 'teeth'): w = {5: 1.}
            elif kind == 'hair':   # le bas des cheveux longs suit le cou et les épaules
                h_ = SS(MZ - .01, MZ - .12, v.co.z); w = {5: 1 - h_ * .75, 4: h_ * .35, 3: h_ * .40}
            mj = machoire(kind, v.co)
            if mj > .01: w = {k: x * (1 - mj) for k, x in w.items()}; w[22] = mj * (sum(w.values()) / (1 - mj) if mj < .999 and w else 1.)
            t = sorted(w.items(), key=lambda x: -x[1])[:4] or [(0, 1.)]; s = sum(x[1] for x in t) or 1
            q = [round(x[1] / s * 255) for x in t]; q[0] += 255 - sum(q); t = [x[0] for x in t]
            W.append((t + [0] * 4)[:4] + (q + [0] * 4)[:4])
        uv = me.uv_layers['atlas'].data; seen = {}
        for lt in me.loop_triangles:
            for li in lt.loops:
                l = me.loops[li]; vi = l.vertex_index; u = uv[li].uv; n = l.normal; t = l.tangent
                key = (vi, round(u.x * 4096), round(u.y * 4096), round(n.x * 20), round(n.y * 20), round(n.z * 20))
                k = seen.get(key)
                if k is None:
                    k = seen[key] = base + len(seen); VV.append((*CV(me.vertices[vi].co), *CV(n), *CV(t), l.bitangent_sign, u.x, 1 - u.y, *W[vi], MATIERE[kind]))
                II.append(k)
        base += len(seen)
    return VV, II
def meches(src, n, lo, hi):
    me = src.data; me.calc_loop_triangles(); uv = me.uv_layers['atlas'].data; T_ = [t for t in me.loop_triangles if t.area > 1e-8]; ar = np.array([t.area for t in T_]); ch = rng.choice(len(T_), n * 6, p=ar / ar.sum()); V_, F_, U_ = [], [], []; fait = 0
    HA = Vector((0, HC.y + .075, HC.z + .02))
    for i in ch:
        if fait >= n: break
        t = T_[i]; p = [me.vertices[j].co for j in t.vertices]; q = [uv[j].uv.copy() for j in t.loops]; a, b = rng.random(2)
        if a + b > 1: a, b = 1 - a, 1 - b
        o = p[0] + (p[1] - p[0]) * a + (p[2] - p[0]) * b; u0 = q[0] + (q[1] - q[0]) * a + (q[2] - q[0]) * b
        x_, y_ = int(u0.x * RES) % RES, int(u0.y * RES) % RES
        if alp[y_, x_] < .75 or (o.y < HC.y - .0 and o.z < HC.z + .035 and abs(o.x) < .045): continue
        n_ = t.normal.copy(); ra = (o - HA); ra.z *= .3; ra.normalize()
        if n_.dot(ra) < 0: n_ = -n_
        e1, e2 = p[1] - p[0], p[2] - p[0]; det = e1.length_squared * e2.length_squared - e1.dot(e2) ** 2
        if det < 1e-16: continue
        def versUV(d): x = d.dot(e1); y = d.dot(e2); al = (x * e2.length_squared - y * e1.dot(e2)) / det; be = (y * e1.length_squared - x * e1.dot(e2)) / det; return (q[1] - q[0]) * al + (q[2] - q[0]) * be
        L_ = float(rng.uniform(lo, hi)); lg = SS(.05, .14, L_); d = (n_ * float(rng.uniform(.10, .30 + .4 * lg)) + Vector((float(rng.normal(0, .30)), float(rng.normal(-.10, .30)), -.55))).normalized(); w0 = float(rng.uniform(.0016, .0030 + .0018 * lg)); sg = 3; c = o + n_ * .001; b0 = len(V_); lar = d.cross(n_).normalized()
        dv = versUV(Vector((0, 0, -1))); dv = dv.normalized() * min(.012, dv.length * L_) if dv.length > 0 else dv; dl = Vector((-dv.y, dv.x)).normalized() * .0022 if dv.length > 0 else dv
        for k in range(sg + 1):
            f = k / sg; w_ = w0 * (1 - f) + .0004
            for s_ in (-1, 1): V_.append((c + lar * w_ * s_, n_)); U_.append(u0 + dv * (f - .5) + dl * s_ * (1 - f * .8))
            d = (d + Vector((float(rng.normal(0, .14)), float(rng.normal(0, .14)), -.42))).normalized(); c = c + d * (L_ / sg); r_ = c - HA; m_ = Vector((r_.x / .084, r_.y / .104, max(0, r_.z) / .118)).length
            if m_ < 1 and c.z > MZ - .02: k_ = 1 / max(m_, .5); c = HA + Vector((r_.x * k_, r_.y * k_, r_.z * (k_ if r_.z > 0 else 1)))
        for k in range(sg): x = b0 + k * 2; F_.append((x, x + 1, x + 3, x + 2))
        fait += 1
    m = bpy.data.meshes.new('meches'); m.from_pydata([v for v, _ in V_], [], F_); l = m.uv_layers.new(name='atlas')
    for p_ in m.polygons:
        p_.use_smooth = True
        for li in p_.loop_indices: l.data[li].uv = U_[m.loops[li].vertex_index]
    m.normals_split_custom_set_from_vertices([tuple(n) for _, n in V_]); o = bpy.data.objects.new('P_meches', m); bpy.context.collection.objects.link(o); print('MECHES', fait); return o
lods = []
for lod, r in ((0, 1.), (1, .26)):
    objs = []
    for kind, c, _ in parts:
        o = c.copy(); o.data = c.data.copy(); bpy.context.collection.objects.link(o)
        if lod == 1 and kind == 'teeth': continue
        for mod in list(o.modifiers): o.modifiers.remove(mod)
        n = tris(o); g = GOAL[kind] * r
        if n > g:
            sel(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = g / n
            if kind == 'skin' and lod == 0:   # le visage garde sa finesse
                vg = o.vertex_groups.new(name='garde')
                for v in o.data.vertices: vg.add([v.index], .12 if v.co.y < HC.y + .04 and v.co.z > MZ - .01 else 1., 'REPLACE')
                m.vertex_group = 'garde'
            m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
        else:
            sel(o); m = o.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
        for q in o.data.polygons: q.use_smooth = True
        objs.append((kind, o))
    if P['mech'] and lod == 0: objs.append(('hair', meches(next(c for k, c, _ in parts if k == 'hair'), 95, *P['mech'])))
    VV, II = finish(objs); lods.append((VV, II)); print('LOD', lod, len(VV), 'sommets', len(II) // 3, 'triangles')
    if lod == 0: lod0 = [o for _, o in objs]
    else:
        for _, o in objs: o.hide_render = True
A = np.array(lods[0][0] + lods[1][0], np.float64); mn = A[:, :3].min(0); mx = A[:, :3].max(0)
nv = len(A); buf = np.zeros(nv, dtype=[('p', '<u2', 4), ('n', 'i1', 4), ('t', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)])
buf['p'][:, :3] = np.round((A[:, :3] - mn) / (mx - mn) * 65535); buf['p'][:, 3] = np.round(A[:, 20] * 65535)
buf['n'][:, :3] = np.round(A[:, 3:6] * 127); buf['t'][:, :3] = np.round(A[:, 6:9] * 127); buf['t'][:, 3] = A[:, 9] * 127
buf['uv'] = np.round(np.clip(A[:, 10:12], 0, 1) * 65535); buf['j'] = A[:, 12:16]; buf['w'] = A[:, 16:20]
i0 = np.array(lods[0][1], np.uint16); i1 = np.array(lods[1][1], np.uint16) + len(lods[0][0])
open(os.path.join(OUT, PID + '.bin'), 'wb').write(buf.tobytes() + i0.tobytes() + i1.astype(np.uint16).tobytes())
json.dump(dict(nv=nv, lod=[[0, len(i0)], [len(i0), len(i1)]], min=mn.tolist(), max=mx.tolist(), os=BONES, tetes=np.round(heads, 4).tolist(), bouts=np.round(tails, 4).tolist(), machoire=[round(c, 4) for c in CV(JP)], bouche=[round(c, 4) for c in CV(BO)]), open(os.path.join(OUT, PID + '.json'), 'w'))
top('fin'); print('ZOMBIE OK', PID)
