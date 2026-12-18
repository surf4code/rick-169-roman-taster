# ZERO - character builder v7 (coat Akira, v6 Lyra) (Blender 4.5, EEVEE on GPU).
# args: -- <base vrm> <outdir> <addon_zip>. Recipe chosen by base file name (akira / lyra_s8).
# Kitbash: parts from other permissively-licensed VRoid models are fitted onto the base rig.
import bpy, sys, os, math
import bmesh
import numpy as np
from collections import defaultdict
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

A = sys.argv[sys.argv.index('--') + 1:]
VRM, OUT, ZIP = A[0], A[1], A[2]
VD = os.path.dirname(VRM)
NAME = os.path.basename(VRM)[:-4]
os.makedirs(OUT, exist_ok=True)
SC = bpy.context.scene


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def has_vrm():
    try:
        bpy.ops.import_scene.vrm.get_rna_type()
        return True
    except Exception:
        return False


if not has_vrm():
    try:
        bpy.ops.extensions.package_install_files(filepath=ZIP, repo='user_default', enable_on_install=True)
    except Exception as e:
        print('addon try failed:', e)
print('VRM_ADDON', has_vrm())
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def imp(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.vrm(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    return arm, [o for o in new if o.type == 'MESH'], new


def mname(ob, i):
    m = ob.material_slots[i].material if i < len(ob.material_slots) else None
    return m.name.lower() if m else ''


def is_hair(n):
    return 'hair' in n


def is_face(ob):
    return bool(ob.data.shape_keys) and any('Fcl_' in k.name for k in ob.data.shape_keys.key_blocks)


def keep_faces(ob, pred):
    """Keep only polygons whose material name satisfies pred (in place)."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    kill = [f for f in bm.faces if not pred(mname(ob, f.material_index))]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()
    return len(ob.data.polygons)


def dup(ob, name):
    n = bpy.data.objects.new(name, ob.data.copy())
    SC.collection.objects.link(n)
    n.matrix_world = ob.matrix_world.copy()
    for md in ob.modifiers:
        if md.type == 'ARMATURE':
            a = n.modifiers.new('Armature', 'ARMATURE')
            a.object = md.object
    return n


def bone_w(arm, name, tail=False):
    b = arm.data.bones.get(name)
    return arm.matrix_world @ (b.tail_local if tail else b.head_local) if b else None


def eyes(arm):
    return bone_w(arm, 'J_Adj_L_FaceEye'), bone_w(arm, 'J_Adj_R_FaceEye')


def rebind(ob, darm, tarm):
    """Map vertex groups to bones that exist on the target (walk up the donor bone chain)."""
    tb = set(b.name for b in tarm.data.bones)
    mp = {}
    for g in ob.vertex_groups:
        n, b = g.name, darm.data.bones.get(g.name) if darm else None
        while n not in tb and b is not None:
            b = b.parent
            n = b.name if b else None
        mp[g.index] = n if n in tb else ('J_Bip_C_Head' if 'Hair' in g.name or 'Face' in g.name else None)
    acc = [defaultdict(float) for _ in ob.data.vertices]
    for v in ob.data.vertices:
        for ge in v.groups:
            t = mp.get(ge.group)
            if t:
                acc[v.index][t] += ge.weight
    ob.vertex_groups.clear()
    byg = defaultdict(lambda: defaultdict(list))
    for i, d in enumerate(acc):
        for n, w in d.items():
            byg[n][round(min(w, 1.0), 3)].append(i)
    for n, ws in byg.items():
        g = ob.vertex_groups.new(name=n)
        for w, idx in ws.items():
            g.add(idx, w, 'REPLACE')


def attach(ob, tarm):
    for md in list(ob.modifiers):
        ob.modifiers.remove(md)
    mw = ob.matrix_world.copy()
    ob.parent = tarm
    ob.matrix_world = mw
    a = ob.modifiers.new('Armature', 'ARMATURE')
    a.object = tarm


def bake_world(ob, fn=None, dg_eval=False):
    """Write world-space (optionally deformed + transformed) coords into the mesh, identity matrix."""
    me = ob.data
    if dg_eval:
        for md in list(ob.modifiers):
            if md.type != 'ARMATURE':
                ob.modifiers.remove(md)
        if me.shape_keys:
            ob.shape_key_clear()
        dg = bpy.context.evaluated_depsgraph_get()
        ev = ob.evaluated_get(dg)
        m2 = ev.to_mesh()
        co = [ob.matrix_world @ v.co for v in m2.vertices]
        ev.to_mesh_clear()
        if len(co) != len(me.vertices):
            print('BAKE_MISMATCH', ob.name)
            return
        for v, c in zip(me.vertices, co):
            v.co = fn(c) if fn else c
    else:
        mw = ob.matrix_world.copy()
        if me.shape_keys:
            for kb in me.shape_keys.key_blocks:
                for d in kb.data:
                    d.co = fn(mw @ d.co) if fn else mw @ d.co
        for v in me.vertices:
            v.co = fn(mw @ v.co) if fn else mw @ v.co
    ob.parent = None
    ob.matrix_world = Matrix.Identity(4)
    me.update()


def take(src, tarm, picks):
    """picks: list of (kind, pred) kind 'skin' (fit by bones) or 'head' (rigid by eyes). Returns new objects."""
    darm, dmesh, dnew = imp(os.path.join(VD, src))
    out = []
    te, de = eyes(tarm), eyes(darm)
    s = (te[0] - te[1]).length / max((de[0] - de[1]).length, 1e-6)
    tc, dc = (te[0] + te[1]) / 2, (de[0] + de[1]) / 2
    head_fn = lambda p: tc + (p - dc) * s
    print('TAKE', src, 'scale', round(s, 3))
    if any(p_ == 'BIGGEST' for _, p_ in picks):
        best, bv = None, 0
        for o in dmesh:
            mw_ = o.matrix_world
            for i in range(len(o.material_slots)):
                n = mname(o, i)
                if 'cloth' not in n or any(k in n for k in ('shoe', 'sock', 'bottom', 'leg')):
                    continue
                vs = set()
                for pl in o.data.polygons:
                    if pl.material_index == i:
                        vs.update(pl.vertices)
                if not vs:
                    continue
                P = [mw_ @ o.data.vertices[j].co for j in vs]
                vol = 1.0
                for ax in range(3):
                    vol *= max(q[ax] for q in P) - min(q[ax] for q in P) + 1e-3
                print('CLOTH', n, len(vs), round(vol, 4))
                if vol > bv:
                    best, bv = n, vol
        print('ROBE_PICK', best)
        picks = [(k, (lambda n, b_=best: n == b_) if p_ == 'BIGGEST' else p_) for k, p_ in picks]
    if any(k == 'skin' for k, _ in picks):
        for b in darm.data.bones:
            if b.name in tarm.data.bones and b.name.startswith('J_Bip'):
                b.inherit_scale = 'NONE'
        for pb in darm.pose.bones:
            if pb.name in tarm.data.bones and pb.name.startswith('J_Bip'):
                c = pb.constraints.new('COPY_LOCATION')
                c.target, c.subtarget = tarm, pb.name
                c2 = pb.constraints.new('STRETCH_TO')
                c2.target, c2.subtarget = tarm, pb.name
                c2.head_tail = 1.0
                c2.volume = 'NO_VOLUME'
                c2.rest_length = pb.bone.length
        darm.data.pose_position = 'POSE'
        bpy.context.view_layer.update()
    for kind, pred in picks:
        for o in dmesh:
            if kind == 'face':
                if not is_face(o):
                    continue
                n = dup(o, 'X_face')
            else:
                if not any(pred(mname(o, i)) for i in range(len(o.material_slots))) or is_face(o):
                    continue
                n = dup(o, 'X_' + o.name)
                if keep_faces(n, pred) == 0:
                    bpy.data.objects.remove(n, do_unlink=True)
                    continue
            if kind == 'skin':
                bake_world(n, dg_eval=True)
            else:
                bake_world(n, head_fn)
            rebind(n, darm, tarm)
            attach(n, tarm)
            out.append(n)
            print('TOOK', src, kind, n.name, len(n.data.vertices))
    for o in dnew:
        bpy.data.objects.remove(o, do_unlink=True)
    return out


def imgs_of(mats):
    seen = {}
    for m in mats:
        if m and m.node_tree:
            for nd in m.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image:
                    seen[nd.image.name] = nd.image
    return list(seen.values())


def recolor(img, fn):
    px = np.empty(len(img.pixels), np.float32)
    img.pixels.foreach_get(px)
    a = px.reshape(-1, 4)
    a[:, :3] = fn(a[:, :3])
    img.pixels.foreach_set(px)
    img.update()


def hair_white(rgb):
    lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    lo, hi = np.percentile(lum, 3), np.percentile(lum, 99)
    l = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1) ** 0.75
    shade, light = np.array([0.48, 0.52, 0.68], np.float32), np.array([0.93, 0.945, 0.985], np.float32)
    return shade + np.outer(l, light - shade)


def hair_black(rgb):
    lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    return 0.012 + np.outer(lum ** 1.15 * 0.32, np.array([0.55, 0.6, 0.85], np.float32))


def mtoon_factors(m, base=None, shade=None):
    try:
        ext = m.vrm_addon_extension.mtoon1
        if base:
            ext.pbr_metallic_roughness.base_color_factor = (*base, 1.0)
        if shade:
            ext.extensions.vrmc_materials_mtoon.shade_color_factor = shade
    except Exception as e:
        print('mtoon factor', m.name, e)


# ------------------------------------------------------------------ build
arm, meshes, _ = imp(VRM)
print('IMPORTED', arm.name, len(meshes), 'meshes')
CH = 'akira' if NAME.startswith('akira') else 'lyra'
extra = []
if CH == 'akira':
    for o in meshes:
        if not is_face(o) and not any(is_hair(mname(o, i)) for i in range(len(o.material_slots))):
            keep_faces(o, lambda n: not ('tops' in n or 'accessory' in n))
    extra += take('coat.vrm', arm, [('skin', lambda n: 'tops' in n)])
    hair_fn = hair_black
else:
    # base lyra_s8: keep body + uniform, keep only the ahoge from its hair, take face (s6) + ponytail hair (ponyt)
    for o in list(meshes):
        if is_face(o):
            bpy.data.objects.remove(o, do_unlink=True)
            meshes.remove(o)
            continue
        hm = [i for i in range(len(o.material_slots)) if is_hair(mname(o, i))]
        if not hm:
            continue
        if len(hm) == len(o.material_slots):   # the hair mesh: keep the highest island (ahoge)
            bm = bmesh.new()
            bm.from_mesh(o.data)
            mw = o.matrix_world
            isl, seen = [], set()
            for f in bm.faces:
                if f.index in seen:
                    continue
                st, comp = [f], []
                seen.add(f.index)
                while st:
                    g = st.pop()
                    comp.append(g)
                    for e in g.edges:
                        for h in e.link_faces:
                            if h.index not in seen:
                                seen.add(h.index)
                                st.append(h)
                isl.append(comp)
            top = max(isl, key=lambda c: max((mw @ v.co).z for f in c for v in f.verts))
            nv = len(set(v for f in top for v in f.verts))
            keep = set(f.index for f in top) if nv < 0.2 * len(bm.verts) else set()
            print('AHOGE', len(isl), 'islands, keep verts', nv if keep else 0)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context='FACES')
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
            bm.to_mesh(o.data)
            bm.free()
        else:
            keep_faces(o, lambda n: not is_hair(n))
    extra += take('lyra_s6.vrm', arm, [('face', None), ('head', is_hair)])
    fo = next(o for o in extra if o.name.startswith('X_face'))
    EYE = ('eyeiris', 'eyehighlight', 'eyewhite', 'eyeline', 'eyelash', 'eye_')
    ev = set()
    for p_ in fo.data.polygons:
        if any(k in mname(fo, p_.material_index) for k in EYE):
            ev.update(p_.vertices)
    eL_, eR_ = eyes(arm)
    cx_, dd = (eL_.x + eR_.x) / 2, abs(eL_.x - eR_.x) * 0.07
    blocks = [kb.data for kb in fo.data.shape_keys.key_blocks] if fo.data.shape_keys else []
    for i in ev:
        for arr in [fo.data.vertices] + blocks:
            c_ = arr[i].co
            c_.x -= dd if c_.x > cx_ else -dd
    print('EYES_CLOSER', len(ev))
    hair_fn = hair_white
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
hair_mats = set()
for o in meshes:
    for s in o.material_slots:
        if s.material and is_hair(s.material.name.lower()):
            hair_mats.add(s.material)
for img in imgs_of(hair_mats):
    recolor(img, hair_fn)
    try:   # keep the recolour in the saved .blend
        img.filepath_raw = os.path.join(OUT, 'tex_%s_%s.png' % (CH, ''.join(ch_ if ch_.isalnum() else '_' for ch_ in img.name)))
        img.file_format = 'PNG'
        img.save()
        img.pack()
        print('PACKED', img.name)
    except Exception as e:
        print('PACK_FAIL', img.name, e)
for m in hair_mats:
    mtoon_factors(m, base=(1, 1, 1), shade=(0.7, 0.74, 0.88) if CH == 'lyra' else (0.6, 0.6, 0.7))
print('HAIR_RECOLOR', len(hair_mats))
for o in meshes:
    print('MODS', o.name, [(m.type, m.name) for m in o.modifiers][:4])

for m in bpy.data.materials:
    m.use_backface_culling = False
    try:
        m.vrm_addon_extension.mtoon1.double_sided = True
    except Exception:
        pass


def reshape(o, fn):
    mw = o.matrix_world
    mi = mw.inverted().to_3x3()
    gi = {g.index: g.name for g in o.vertex_groups}
    arrs = [kb.data for kb in o.data.shape_keys.key_blocks] if o.data.shape_keys else []
    n = 0
    for v in o.data.vertices:
        ws = {gi[g.group]: g.weight for g in v.groups if g.group in gi}
        p = mw @ v.co
        q = fn(p, ws)
        if q is None:
            continue
        d = mi @ (q - p)
        v.co += d
        for a in arrs:
            a[v.index].co += d
        n += 1
    return n


if CH == 'lyra':
    hips, chest = bone_w(arm, 'J_Bip_C_Hips'), bone_w(arm, 'J_Bip_C_Chest')
    span = chest.z - hips.z
    zw = hips.z + 0.55 * span
    LEG = {s_: (bone_w(arm, 'J_Bip_%s_UpperLeg' % s_), bone_w(arm, 'J_Bip_%s_LowerLeg' % s_)) for s_ in 'LR'}

    def curvy(p, ws):
        out, ch = p.copy(), False
        g = math.exp(-((p.z - zw) / (0.35 * span)) ** 2)
        if g > 0.02 and p.z > hips.z - 0.02:
            out = Vector((hips.x + (p.x - hips.x) * (1 - 0.11 * g), hips.y + (p.y - hips.y) * (1 - 0.06 * g), p.z))
            ch = True
        for s_ in 'LR':
            w = ws.get('J_Bip_%s_UpperLeg' % s_, 0)
            if w > 0:
                a, b = LEG[s_]
                ax = b - a
                L = ax.length
                ax.normalize()
                t = max(0.0, min(1.0, (p - a).dot(ax) / L))
                pr = a + ax * (t * L)
                out = pr + (out - pr) * (1 + 0.10 * w * max(0.0, 1 - t * 1.15))
                ch = True
        return out if ch else None
    for o in meshes:
        if is_face(o) or any(is_hair(mname(o, i)) for i in range(len(o.material_slots))):
            continue
        print('CURVY', o.name, reshape(o, curvy))

# ------------------------------------------------------------------ pose + facing
pivot = bpy.data.objects.new('PIVOT', None)
SC.collection.objects.link(pivot)
for o in list(bpy.data.objects):
    if o.parent is None and o is not pivot and o.type in ('ARMATURE', 'MESH', 'EMPTY'):
        o.parent = pivot
hb = arm.data.bones.get('J_Bip_C_Head')
eL, eR = eyes(arm)
base = math.pi if eL.y > (arm.matrix_world @ hb.head_local).y else 0.0
arm.data.pose_position = 'POSE'
AW = arm.matrix_world.to_3x3().normalized()


def set_world_rot(bname, Rw):
    b = arm.data.bones.get(bname)
    if b is None:
        return
    Ra = AW.inverted() @ Rw @ AW
    Mb = b.matrix_local.to_3x3()
    pb = arm.pose.bones[bname]
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = (Mb.inverted() @ Ra @ Mb).to_quaternion()


for s_ in 'LR':
    b = arm.data.bones.get('J_Bip_%s_UpperArm' % s_)
    d = (AW @ (b.tail_local - b.head_local)).normalized()
    set_world_rot(b.name, d.rotation_difference(Vector((math.copysign(0.25, d.x), 0.04, -0.97)).normalized()).to_matrix())
pivot.rotation_euler = (0, 0, base)
bpy.context.view_layer.update()

# ------------------------------------------------------------------ outlines (inverted hull, like ink lines)
OLM = bpy.data.materials.new('OUTLINE')
OLM.use_nodes = True
nt = OLM.node_tree
nt.nodes.clear()
em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = (0.018, 0.012, 0.016, 1)
mo = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(em.outputs[0], mo.inputs[0])
OLM.use_backface_culling = True
BAD = ('eye', 'brow', 'mouth', 'lash', 'line', 'highlight', 'tooth', 'teeth', 'tongue')
for o in meshes:
    for md in list(o.modifiers):
        if md.type == 'NODES' and 'utline' in md.name:
            o.modifiers.remove(md)
    idx = [i for i in range(len(o.material_slots)) if mname(o, i) and not any(k in mname(o, i) for k in BAD)]
    vs = set()
    for p in o.data.polygons:
        if p.material_index in idx:
            vs.update(p.vertices)
    if not vs:
        continue
    g = o.vertex_groups.new(name='OL')
    g.add(list(vs), 1.0, 'REPLACE')
    o.data.materials.append(OLM)
    md = o.modifiers.new('OL', 'SOLIDIFY')
    md.thickness = 0.0013 if is_face(o) else (0.0019 if any(is_hair(mname(o, i)) for i in idx) else 0.0024)
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.use_even_offset = False
    md.material_offset = len(o.material_slots)
    md.vertex_group = 'OL'
    md.thickness_vertex_group = 0.0
print('OUTLINES_DONE')

# ------------------------------------------------------------------ measure
bpy.context.view_layer.update()
DG = bpy.context.evaluated_depsgraph_get()
lo = Vector((1e9,) * 3)
hi = Vector((-1e9,) * 3)
for o in meshes:
    ev = o.evaluated_get(DG)
    me = ev.to_mesh()
    mw = o.matrix_world
    for v in list(me.vertices)[::7]:
        p = mw @ v.co
        lo = Vector(map(min, lo, p))
        hi = Vector(map(max, hi, p))
    ev.to_mesh_clear()
H = hi.z - lo.z
head_w = arm.matrix_world @ arm.pose.bones['J_Bip_C_Head'].head
print('HEIGHT', round(H, 3))
face_o = next((o for o in meshes if is_face(o)), None)


def pbw(name):
    pb = arm.pose.bones.get(name)
    return arm.matrix_world @ pb.head if pb else None


def cast(objs, origin, d, maxd=3.0):
    best = None
    for o in objs:
        t = BVHTree.FromObject(o, DG)
        mi = o.matrix_world.inverted()
        hit = t.ray_cast(mi @ origin, (mi.to_3x3() @ d).normalized(), maxd)
        if hit[0] is not None:
            pw = o.matrix_world @ hit[0]
            nw = (o.matrix_world.to_3x3() @ hit[1]).normalized()
            dist = (pw - origin).length
            if best is None or dist < best[2]:
                best = (pw, nw, dist)
    return best


def mk_mat(name, hexc, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*lin(hexc), 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    return m


def add_obj(name, bm_, mat, bone='J_Bip_C_Head'):
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    SC.collection.objects.link(ob)
    ob.parent = arm
    ob.parent_type = 'BONE'
    ob.parent_bone = bone if bone in arm.pose.bones else 'J_Bip_C_Head'
    bpy.context.view_layer.update()
    ob.matrix_world = Matrix.Identity(4)
    return ob


# ------------------------------------------------------------------ Akira: glasses, scar, crest
if CH == 'akira' and face_o:
    ey = [pbw('J_Adj_L_FaceEye'), pbw('J_Adj_R_FaceEye')]
    fwd = Vector((0, -1, 0)) if base == 0 else Vector((0, 1, 0))
    gm = mk_mat('glasses', '#1d1b1f', 0.3, 0.8)
    bm_ = bmesh.new()
    ys = []
    for e in ey:
        h = cast([face_o], e + fwd * 1.0, -fwd, 2.0)
        ys.append(h[0].y if h else e.y + fwd.y * 0.03)
    yg = (min(ys) if fwd.y < 0 else max(ys)) + fwd.y * 0.02
    eye_dx = abs(ey[0].x - ey[1].x)
    rr = eye_dx * 0.54
    for e in ey:
        c = Vector((e.x * 1.22, yg, e.z - eye_dx * 0.02))
        ring = []
        for q in range(32):
            a_ = 2 * math.pi * q / 32
            ring.append([bm_.verts.new(c + Vector((math.cos(a_), 0, math.sin(a_))) * (rr + 0.0022 * math.cos(2 * math.pi * w / 6))
                                       + Vector((0, 0.0022 * math.sin(2 * math.pi * w / 6), 0))) for w in range(6)])
        for q in range(32):
            for w in range(6):
                bm_.faces.new((ring[q][w], ring[(q + 1) % 32][w], ring[(q + 1) % 32][(w + 1) % 6], ring[q][(w + 1) % 6]))
        sg = 1 if e.x > 0 else -1
        a = c + Vector((sg * rr, 0, 0))
        b = Vector((sg * (abs(e.x) + rr + 0.02), head_w.y - fwd.y * 0.02, e.z + 0.005))
        L = (b - a).length
        bmesh.ops.create_cone(bm_, cap_ends=True, segments=6, radius1=0.0018, radius2=0.0018, depth=L,
                              matrix=Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    bc = Vector((0, yg, (ey[0].z + ey[1].z) / 2 - eye_dx * 0.02 + rr * 0.25))
    bmesh.ops.create_cone(bm_, cap_ends=True, segments=6, radius1=0.0018, radius2=0.0018, depth=max(eye_dx * 1.22 - 2 * rr, 0.004),
                          matrix=Matrix.Translation(bc) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    add_obj('glasses', bm_, gm)
    # lightning scar on forehead (character's right)
    sx = (ey[0].x if ey[0].x < 0 else ey[1].x) * 0.55
    bm_ = bmesh.new()
    prev = None
    for px_, pz in ((sx - 0.004, 0.072), (sx + 0.006, 0.058), (sx - 0.003, 0.054), (sx + 0.007, 0.038)):
        h = cast([face_o], Vector((px_, head_w.y + fwd.y, ey[0].z + pz)), -fwd, 2.0)
        if not h:
            continue
        p = h[0] + fwd * 0.0012
        if prev is not None:
            d = p - prev
            nx = Vector((-d.z, 0, d.x)).normalized() * 0.0015
            bm_.faces.new([bm_.verts.new(x) for x in (prev + nx, prev - nx, p - nx, p + nx)])
        prev = p
    add_obj('scar', bm_, mk_mat('scar', '#a8544c', 0.6))
    # striped house tie on the shirt
    neck = pbw('J_Bip_C_Neck')
    bodyo = [o for o in meshes if not o.name.startswith('X_') and not is_face(o)]
    path = []
    for k in range(10):
        z = neck.z - 0.035 - 0.30 * k / 9
        h = cast(bodyo, Vector((0, head_w.y + fwd.y, z)), -fwd, 2.0)
        if h:
            path.append(h[0] + fwd * 0.005)
    if len(path) > 4:
        tm = bpy.data.materials.new('tie')
        tm.use_nodes = True
        nt_ = tm.node_tree
        pb_ = nt_.nodes['Principled BSDF']
        tc_ = nt_.nodes.new('ShaderNodeTexCoord')
        wv = nt_.nodes.new('ShaderNodeTexWave')
        wv.wave_type, wv.bands_direction = 'BANDS', 'DIAGONAL'
        wv.inputs['Scale'].default_value = 40
        nt_.links.new(tc_.outputs['Object'], wv.inputs['Vector'])
        cr = nt_.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.interpolation = 'CONSTANT'
        cr.color_ramp.elements[0].color = (*lin('#7a1a1f'), 1)
        cr.color_ramp.elements[1].position = 0.68
        cr.color_ramp.elements[1].color = (*lin('#c99a2e'), 1)
        nt_.links.new(wv.outputs['Fac'], cr.inputs['Fac'])
        nt_.links.new(cr.outputs['Color'], pb_.inputs['Base Color'])
        pb_.inputs['Roughness'].default_value = 0.55
        bm_ = bmesh.new()
        prevL = None
        for j, p in enumerate(path):
            w_ = 0.014 + 0.016 * j / (len(path) - 1)
            L_, R_ = bm_.verts.new(p + Vector((-w_, 0, 0))), bm_.verts.new(p + Vector((w_, 0, 0)))
            if prevL:
                bm_.faces.new((prevL[0], prevL[1], R_, L_))
            prevL = (L_, R_)
        tip = bm_.verts.new(path[-1] + Vector((0, 0, -0.03)))
        bm_.faces.new((prevL[0], prevL[1], tip))
        bmesh.ops.create_uvsphere(bm_, u_segments=12, v_segments=8, radius=0.015,
                                  matrix=Matrix.Translation(path[0] + fwd * 0.004 + Vector((0, 0, 0.006))))
        add_obj('tie', bm_, tm, bone='J_Bip_C_UpperChest')
    # academy crest on coat, character's left chest
    shz = pbw('J_Bip_L_UpperArm').z
    cx = 0.075 if base == 0 else -0.075
    h = cast([o for o in meshes if o.name.startswith('X_')], Vector((cx, head_w.y + fwd.y, shz - 0.17)), -fwd, 2.0)
    if h:
        c, n = h[0], h[1]
        xd = Vector((0, 0, 1)).cross(n).normalized()
        yd = n.cross(xd).normalized()
        for sc_, off, col, met in ((1.0, 0.002, '#d4a83a', 0.7), (0.72, 0.0035, '#8e1f24', 0.0)):
            bm_ = bmesh.new()
            vs = [bm_.verts.new(c + n * off + xd * (px * 0.024 * sc_) + yd * (py * 0.028 * sc_))
                  for px, py in ((-1, 1), (1, 1), (1, 0.1), (0.75, -0.55), (0, -1.1), (-0.75, -0.55), (-1, 0.1))]
            bm_.faces.new(vs)
            add_obj('crest', bm_, mk_mat('crest', col, 0.35, met), bone='J_Bip_C_UpperChest')
    print('AKIRA_EXTRAS_DONE')

# ------------------------------------------------------------------ look
for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        SC.render.engine = e
        break
    except Exception:
        pass
print('ENGINE', SC.render.engine)
SC.view_settings.view_transform = 'Standard'
SC.eevee.taa_render_samples = 32
w = bpy.data.worlds.new('W')
SC.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (*lin('#ece6de'), 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
sd = bpy.data.lights.new('sun', 'SUN')
sd.energy = 2.2
sun = bpy.data.objects.new('sun', sd)
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
SC.collection.objects.link(sun)
fme = bpy.data.meshes.new('floor')
fme.from_pydata([(-20, -20, lo.z), (20, -20, lo.z), (20, 20, lo.z), (-20, 20, lo.z)], [], [(0, 1, 2, 3)])
fl = bpy.data.objects.new('floor', fme)
fme.materials.append(mk_mat('floor', '#e4ddd3', 0.9))
SC.collection.objects.link(fl)
cd = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cd)
SC.collection.objects.link(cam)
SC.camera = cam


def aim(loc, tgt):
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def render(path, rx, ry):
    SC.render.resolution_x, SC.render.resolution_y = rx, ry
    SC.render.resolution_percentage = 100
    SC.render.filepath = path
    bpy.ops.render.render(write_still=True)


pivot.name = CH + '_PIVOT'
if face_o and face_o.data.shape_keys and face_o.data.shape_keys.animation_data:
    face_o.data.shape_keys.animation_data_clear()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, CH + '_v7.blend'))
if os.environ.get('BUILD_ONLY'):
    print('BUILD_DONE', CH)
    sys.exit(0)
cz = lo.z + H * 0.5
cd.lens = 85
dist = H * 3.6
aim((0, -dist, cz + H * 0.08), (0, 0, cz))
render(os.path.join(OUT, 'front.png'), 1080, 1620)
N = 60
os.makedirs(os.path.join(OUT, 'turn'), exist_ok=True)
for i in range(N):
    pivot.rotation_euler = (0, 0, base + 2 * math.pi * i / N)
    render(os.path.join(OUT, 'turn', 'f%03d.png' % i), 600, 900)
pivot.rotation_euler = (0, 0, base + math.radians(-28))
aim((0, -H * 1.1, head_w.z - H * 0.06), (0, 0, head_w.z - H * 0.09))
render(os.path.join(OUT, 'q34.png'), 900, 900)
pivot.rotation_euler = (0, 0, base)

# ------------------------------------------------------------------ expressions
if face_o and face_o.data.shape_keys.animation_data:
    face_o.data.shape_keys.animation_data_clear()
KB = face_o.data.shape_keys.key_blocks if face_o else []


def key(suffix):
    return next((k for k in KB if k.name.endswith(suffix)), None)


EX = [('NEUTRAL', None), ('HAPPY', 'Fcl_ALL_Joy'), ('ANGRY', 'Fcl_ALL_Angry'), ('SAD', 'Fcl_ALL_Sorrow'),
      ('SURPRISED', 'Fcl_ALL_Surprised'), ('FUN', 'Fcl_ALL_Fun')]
print('EXKEYS', [k.name for k in KB if 'ALL' in k.name][:8])
aim((0, -H * 0.62, head_w.z + H * 0.01), (0, 0, head_w.z - H * 0.012))
for i, (lab, kn) in enumerate(EX):
    for k in KB:
        if any(t in k.name for t in ('Fcl_ALL', 'Fcl_EYE', 'Fcl_MTH', 'Fcl_BRW')):
            k.value = 0.0
    if kn and key(kn):
        key(kn).value = 1.0
    render(os.path.join(OUT, 'ex%d.png' % i), 560, 640)
open(os.path.join(OUT, 'ex.txt'), 'w').write(','.join(e[0] for e in EX))
print('SHEET_DONE')
