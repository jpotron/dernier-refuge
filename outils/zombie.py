# Fabrique un zombie : corps MPFB + vêtements -> maillage allégé + atlas de textures (peau morte, sang, saleté)
# usage : blender -b --python zombie.py -- <dossier_sortie> <id>
import bpy, bmesh, sys, os, math, json, time
T0 = time.time()
def top(n): print('CHRONO', n, round(time.time() - T0, 1), 's', flush=True)
import numpy as np
from mathutils import Vector, Quaternion, Matrix
from bl_ext.user_default.mpfb.services.humanservice import HumanService

OUT, PID = sys.argv[sys.argv.index('--') + 1:][:2]
os.makedirs(OUT, exist_ok=True)
RES = 1024
Z = {
 'z1': dict(gender=1, age=.62, muscle=.45, weight=.35, height=.55, race='caucasian', skin='middleage_caucasian_male', hair='short04', cloth='male_casualsuit04', shoes='shoes05', seed=1, tint=(.80,.84,.70)),
 'z2': dict(gender=0, age=.60, muscle=.40, weight=.35, height=.50, race='caucasian', skin='middleage_caucasian_female', hair='bob01', cloth='female_casualsuit01', shoes='shoes04', seed=2, tint=(.84,.84,.76)),
 'z3': dict(gender=1, age=.70, muscle=.60, weight=.62, height=.60, race='caucasian', skin='old_caucasian_male', hair=None, cloth='male_worksuit01', shoes='shoes06', seed=3, tint=(.76,.84,.70)),
 'z4': dict(gender=1, age=.60, muscle=.45, weight=.40, height=.62, race='african', skin='middleage_african_male', hair='short03', cloth='male_elegantsuit01', shoes='shoes02', seed=4, tint=(.95,.95,.85)),
 'z5': dict(gender=1, age=.58, muscle=.55, weight=.38, height=.50, race='asian', skin='middleage_asian_male', hair='short02', cloth='male_casualsuit06', shoes='shoes01', seed=5, tint=(.80,.86,.74)),
}
P = Z[PID]; rng = np.random.default_rng(P['seed'] * 77)

bpy.ops.wm.read_factory_settings(use_empty=True)
info = HumanService._create_default_human_info_dict()
info['phenotype'].update({k: P[k] for k in ('gender', 'age', 'muscle', 'weight', 'height')})
info['phenotype']['race'] = {k: 1.0 if k == P['race'] else 0.0 for k in ('caucasian', 'asian', 'african')}
def T(n, v): return dict(target=n, value=v)
tg = [T('mouth-open', .55), T('mouth-upward-retraction', .5), T('mouth-depression-retraction', .45), T('nose-compression', .5)]
for s in ('left', 'right'): tg += [T(f'eyebrows-{s}-down', .8), T(f'nose-{s}-elevation', .4)]
for s in 'lr': tg += [T(f'{s}-cheek-volume-decr', .9), T(f'{s}-cheek-inner-decr', .7), T(f'{s}-cheek-bones-incr', .7), T(f'{s}-eye-push1-in', .5), T(f'{s}-eye-bag-incr', .8)]
tg += [T('head-fat-decr', .6), T('head-age-incr', .6)]
info['targets'] = tg
E = 'low-poly/low-poly.mhclo'
info.update(eyes=E, eyebrows='', eyelashes='', teeth='teeth_shape03/teeth_shape03.mhclo',
            hair=f"{P['hair']}/{P['hair']}.mhclo" if P['hair'] else '', skin_mhmat=f"{P['skin']}/{P['skin']}.mhmat",
            skin_material_type='ENHANCED', rig='game_engine',
            clothes=[f"{P['cloth']}/{P['cloth']}.mhclo", f"{P['shoes']}/{P['shoes']}.mhclo"], alternative_materials={})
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
            a = (.35 if j == 1 else .75 if j == 2 else .5) * k * float(rng.uniform(.6, 1.25))
            s = 1 if n.endswith('_l') else -1
            b = rig.data.bones[n]; d = (b.tail_local - b.head_local).normalized()
            palm = Vector((-s, 0, -.6)).normalized()  # la paume regarde vers le corps en pose A
            ax = d.cross(palm).normalized(); axl = b.matrix_local.to_3x3().inverted() @ ax
            pb.rotation_quaternion = Quaternion(axl, a)
bpy.context.view_layer.update()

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

top('pieces')
# --- allègement par pièce ---
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
GOAL = dict(skin=2600, cloth=2500, shoe=420, hair=900, eye=140, teeth=160)

# --- atlas UV : îlots d'origine, tête agrandie ---
for kind, c, _ in parts:
    uv = c.data.uv_layers
    a = np.empty(len(c.data.loops) * 2, np.float32); uv['src'].data.foreach_get('uv', a); uv['atlas'].data.foreach_set('uv', a)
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
    k = dict(skin=1.0, cloth=.95, shoe=.5, hair=.8, eye=1.1, teeth=.6)[kind]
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
        a[m_] *= 2.5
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
alb = bake('b_alb', 'EMIT', emit(lambda k, i: i['cols'].get('dif', (.5, .45, .4))))
ids = bake('b_id', 'EMIT', emit(lambda k, i: CODE[k]))
alp = bake('b_alp', 'EMIT', emit(lambda k, i: i['cols']['a'] if k == 'hair' and 'a' in i['cols'] else (1., 1., 1.)))[:, :, 0]
nor = bake('b_nor', 'NORMAL', shade)
pos = bake('b_pos', 'POSITION', shade)
ao = bake('b_ao', 'AO', shade, 6)[:, :, 0]
print('CUISSON OK', alb.mean(), pos.min((0, 1)), pos.max((0, 1)))

eyeo = next(c for k, c, _ in parts if k == 'eye'); teeo = next(c for k, c, _ in parts if k == 'teeth')
np.savez(os.path.join(OUT, PID + '_cuisson.npz'), alb=alb.astype(np.float16), ids=ids.astype(np.float16), alp=alp.astype(np.float16), nor=nor.astype(np.float16), pos=pos.astype(np.float32), ao=ao.astype(np.float16),
         ev=np.array([v.co[:] for v in eyeo.data.vertices]), tv=np.array([v.co[:] for v in teeo.data.vertices]), seed=P['seed'], tint=P['tint'])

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
CV = lambda v: (v.x, v.z, -v.y)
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
            if kind in ('eye', 'teeth', 'hair') : w = {5: 1.}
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
                    k = seen[key] = base + len(seen); VV.append((*CV(me.vertices[vi].co), *CV(n), *CV(t), l.bitangent_sign, u.x, 1 - u.y, *W[vi]))
                II.append(k)
        base += len(seen)
    return VV, II
lods = []
for lod, r in ((0, 1.), (1, .26)):
    objs = []
    for kind, c, _ in parts:
        o = c.copy(); o.data = c.data.copy(); bpy.context.collection.objects.link(o)
        if lod == 1 and kind == 'teeth': continue
        for mod in list(o.modifiers): o.modifiers.remove(mod)
        n = tris(o); g = GOAL[kind] * r
        if n > g:
            sel(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = g / n; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
        else:
            sel(o); m = o.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
        for q in o.data.polygons: q.use_smooth = True
        objs.append((kind, o))
    VV, II = finish(objs); lods.append((VV, II)); print('LOD', lod, len(VV), 'sommets', len(II) // 3, 'triangles')
    if lod == 0: lod0 = [o for _, o in objs]
    else:
        for _, o in objs: o.hide_render = True
A = np.array(lods[0][0] + lods[1][0], np.float64); mn = A[:, :3].min(0); mx = A[:, :3].max(0)
nv = len(A); buf = np.zeros(nv, dtype=[('p', '<u2', 4), ('n', 'i1', 4), ('t', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)])
buf['p'][:, :3] = np.round((A[:, :3] - mn) / (mx - mn) * 65535)
buf['n'][:, :3] = np.round(A[:, 3:6] * 127); buf['t'][:, :3] = np.round(A[:, 6:9] * 127); buf['t'][:, 3] = A[:, 9] * 127
buf['uv'] = np.round(np.clip(A[:, 10:12], 0, 1) * 65535); buf['j'] = A[:, 12:16]; buf['w'] = A[:, 16:20]
i0 = np.array(lods[0][1], np.uint16); i1 = np.array(lods[1][1], np.uint16) + len(lods[0][0])
open(os.path.join(OUT, PID + '.bin'), 'wb').write(buf.tobytes() + i0.tobytes() + i1.astype(np.uint16).tobytes())
json.dump(dict(nv=nv, lod=[[0, len(i0)], [len(i0), len(i1)]], min=mn.tolist(), max=mx.tolist(), os=BONES, tetes=np.round(heads, 4).tolist(), bouts=np.round(tails, 4).tolist()), open(os.path.join(OUT, PID + '.json'), 'w'))
top('fin'); print('ZOMBIE OK', PID)
