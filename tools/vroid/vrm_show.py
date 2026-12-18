# ZERO VRoid showcase (~60 s): Akira + Lyra in a moonlit graveyard, anime toon look, Blender 4.5 EEVEE (GPU).
# args: -- <blend_dir with akira_v7.blend + lyra_v7.blend> <out_dir> <mode: stills|frames|blend> [<data json>] [<frame range a-b or shot list s01,s04>]
import bpy, sys, os, math, json, random
import bmesh
from mathutils import Vector, Matrix, Quaternion, Euler

A = sys.argv[sys.argv.index('--') + 1:]
BD, OUT, MODE = A[0], A[1], A[2]
DATA = json.load(open(A[3])) if len(A) > 3 and A[3] not in ('', '-') else {}
SEL = A[4] if len(A) > 4 else ''
os.makedirs(OUT, exist_ok=True)
SC = bpy.context.scene
FPS = 24
SC.render.fps = FPS
END = 60.0
SC.frame_start, SC.frame_end = 0, int(END * FPS) - 1
random.seed(7)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def F(t):
    return int(round(t * FPS))


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def link(o, coll=None):
    (coll or SC.collection).objects.link(o)
    return o


# ------------------------------------------------------------------ bulk keyframes
def bulk(idb, path, idx, frames, vals, interp=None):
    if not frames:
        return None
    try:
        idb.keyframe_insert(data_path=path, index=idx, frame=frames[0])
        fc = idb.animation_data.action.fcurves.find(path, index=max(idx, 0))
        kp = fc.keyframe_points
        if len(kp) < len(frames):
            kp.add(len(frames) - len(kp))
        co = []
        for f, v in zip(frames, vals):
            co += [f, v]
        kp.foreach_set('co', co)
        if interp:
            for k in kp:
                k.interpolation = interp
        fc.update()
        return fc
    except Exception as e:
        print('BULK_FALLBACK', path, e)
        tgt = idb.path_resolve(path.rsplit('.', 1)[0]) if '.' in path else idb
        prop = path.rsplit('.', 1)[-1]
        for f, v in zip(frames, vals):
            arr = getattr(tgt, prop)
            if idx >= 0:
                arr[idx] = v
            else:
                setattr(tgt, prop, v)
            tgt.keyframe_insert(prop, index=idx, frame=f)
        return None


# ------------------------------------------------------------------ materials
def toon(name, base, shade=None, emit=0.0, outline=False, alpha=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = Vector(lin(base))
    s = Vector(lin(shade)) if shade else b * 0.42
    if emit > 0:
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (*b, 1)
        em.inputs['Strength'].default_value = emit
        sh = em
    else:
        df = nt.nodes.new('ShaderNodeBsdfDiffuse')
        s2r = nt.nodes.new('ShaderNodeShaderToRGB')
        nt.links.new(df.outputs[0], s2r.inputs[0])
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(s2r.outputs['Color'], bw.inputs[0])
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.interpolation = 'CONSTANT'
        cr.color_ramp.elements[0].color = (*s, 1)
        cr.color_ramp.elements[1].position = 0.22
        cr.color_ramp.elements[1].color = (*b, 1)
        el = cr.color_ramp.elements.new(0.75)
        el.color = (*(b * 1.18), 1)
        nt.links.new(bw.outputs[0], cr.inputs[0])
        # tint by the light colour (moon blue / lantern warm)
        mul = nt.nodes.new('ShaderNodeMix')
        mul.data_type = 'RGBA'
        mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 0.55
        nt.links.new(cr.outputs[0], mul.inputs['A'])
        hue = nt.nodes.new('ShaderNodeHueSaturation')
        hue.inputs['Value'].default_value = 1.0
        nt.links.new(s2r.outputs['Color'], hue.inputs['Color'])
        nrm = nt.nodes.new('ShaderNodeMix')
        nrm.data_type = 'RGBA'
        nrm.blend_type = 'DIVIDE'
        nrm.inputs['Factor'].default_value = 1.0
        nt.links.new(s2r.outputs['Color'], nrm.inputs['A'])
        mx = nt.nodes.new('ShaderNodeMath')
        mx.operation = 'MAXIMUM'
        mx.inputs[1].default_value = 0.05
        nt.links.new(bw.outputs[0], mx.inputs[0])
        nt.links.new(mx.outputs[0], nrm.inputs['B'])
        nt.links.new(nrm.outputs['Result'], mul.inputs['B'])
        em = nt.nodes.new('ShaderNodeEmission')
        nt.links.new(mul.outputs['Result'], em.inputs['Color'])
        sh = em
    if alpha is not None:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mixs = nt.nodes.new('ShaderNodeMixShader')
        if isinstance(alpha, (int, float)):
            mixs.inputs[0].default_value = alpha
        else:
            nt.links.new(alpha(nt), mixs.inputs[0])
        nt.links.new(tr.outputs[0], mixs.inputs[1])
        nt.links.new(sh.outputs[0], mixs.inputs[2])
        sh = mixs
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            m.blend_method = 'BLEND'
    nt.links.new(sh.outputs[0], out.inputs[0])
    return m


OLM = bpy.data.materials.new('ENV_OUTLINE')
OLM.use_nodes = True
_n = OLM.node_tree
_n.nodes.clear()
_e = _n.nodes.new('ShaderNodeEmission')
_e.inputs['Color'].default_value = (0.01, 0.008, 0.02, 1)
_o = _n.nodes.new('ShaderNodeOutputMaterial')
_n.links.new(_e.outputs[0], _o.inputs[0])
OLM.use_backface_culling = True


def ink(o, th=0.012):
    o.data.materials.append(OLM)
    md = o.modifiers.new('INK', 'SOLIDIFY')
    md.thickness = th
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.material_offset = len(o.data.materials) - 1


def mesh_obj(name, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False, coll=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    me.materials.append(mat)
    o.location = loc
    o.rotation_euler = rot
    return link(o, coll)


def bm_box(bm, c, s, rz=0.0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    M = Matrix.Translation(Vector(c)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm, matrix=M, verts=r['verts'])


def bm_cyl(bm, c, r1, r2, h, seg=10, rot=None):
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
    M = Matrix.Translation(Vector(c)) @ (rot or Matrix.Identity(4))
    bmesh.ops.transform(bm, matrix=M, verts=r['verts'])


def bm_seg(bm, a, b, r1, r2, seg=8):
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    M = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
    bm_cyl(bm, (0, 0, 0), r1, r2, d.length, seg, None)
    vs = [v for v in bm.verts if v.tag is False]
    return M


ENV = bpy.data.collections.new('ENV')
SC.collection.children.link(ENV)

# ------------------------------------------------------------------ world: night sky + stars
W = bpy.data.worlds.new('NIGHT')
SC.world = W
W.use_nodes = True
wn = W.node_tree
wn.nodes.clear()
wo = wn.nodes.new('ShaderNodeOutputWorld')
tc = wn.nodes.new('ShaderNodeTexCoord')
sep = wn.nodes.new('ShaderNodeSeparateXYZ')
wn.links.new(tc.outputs['Generated'], sep.inputs[0])
ramp = wn.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (*lin('#2c3f6e'), 1)
ramp.color_ramp.elements[1].position = 0.42
ramp.color_ramp.elements[1].color = (*lin('#070a1c'), 1)
e2 = ramp.color_ramp.elements.new(0.12)
e2.color = (*lin('#1a2550'), 1)
wn.links.new(sep.outputs['Z'], ramp.inputs[0])
vor = wn.nodes.new('ShaderNodeTexVoronoi')
vor.feature = 'DISTANCE_TO_EDGE' if False else 'F1'
vor.inputs['Scale'].default_value = 420.0
wn.links.new(tc.outputs['Generated'], vor.inputs['Vector'])
st = wn.nodes.new('ShaderNodeMapRange')
st.inputs['From Min'].default_value = 0.06
st.inputs['From Max'].default_value = 0.0
st.inputs['To Min'].default_value = 0.0
st.inputs['To Max'].default_value = 1.0
wn.links.new(vor.outputs['Distance'], st.inputs['Value'])
stp = wn.nodes.new('ShaderNodeMath')
stp.operation = 'POWER'
stp.inputs[1].default_value = 6.0
wn.links.new(st.outputs['Result'], stp.inputs[0])
hz = wn.nodes.new('ShaderNodeMapRange')
hz.inputs['From Min'].default_value = 0.02
hz.inputs['From Max'].default_value = 0.2
wn.links.new(sep.outputs['Z'], hz.inputs['Value'])
sm = wn.nodes.new('ShaderNodeMath')
sm.operation = 'MULTIPLY'
wn.links.new(stp.outputs[0], sm.inputs[0])
wn.links.new(hz.outputs['Result'], sm.inputs[1])
sm2 = wn.nodes.new('ShaderNodeMath')
sm2.operation = 'MULTIPLY'
sm2.inputs[1].default_value = 3.0
wn.links.new(sm.outputs[0], sm2.inputs[0])
add = wn.nodes.new('ShaderNodeMix')
add.data_type = 'RGBA'
add.blend_type = 'ADD'
add.inputs['Factor'].default_value = 1.0
wn.links.new(ramp.outputs[0], add.inputs['A'])
wn.links.new(sm2.outputs[0], add.inputs['B'])
bg = wn.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 1.0
wn.links.new(add.outputs['Result'], bg.inputs['Color'])
wo_light = wn.nodes.new('ShaderNodeBackground')
wo_light.inputs['Color'].default_value = (*lin('#4a5f9a'), 1)
wo_light.inputs['Strength'].default_value = 0.55
lp = wn.nodes.new('ShaderNodeLightPath')
mixw = wn.nodes.new('ShaderNodeMixShader')
wn.links.new(lp.outputs['Is Camera Ray'], mixw.inputs[0])
wn.links.new(wo_light.outputs[0], mixw.inputs[1])
wn.links.new(bg.outputs[0], mixw.inputs[2])
wn.links.new(mixw.outputs[0], wo.inputs[0])

# ------------------------------------------------------------------ moon
MOON_DIR = Vector((-0.5, 0.85, 0.0)).normalized()
MOON = MOON_DIR * 70 + Vector((0, 0, 30))
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=6.0)
mm = bpy.data.materials.new('MOON')
mm.use_nodes = True
mn = mm.node_tree
mn.nodes.clear()
mo_ = mn.nodes.new('ShaderNodeOutputMaterial')
me_ = mn.nodes.new('ShaderNodeEmission')
mt = mn.nodes.new('ShaderNodeTexNoise')
mt.inputs['Scale'].default_value = 1.6
mr = mn.nodes.new('ShaderNodeValToRGB')
mr.color_ramp.elements[0].color = (*lin('#c9d6f2'), 1)
mr.color_ramp.elements[1].color = (*lin('#fbfdff'), 1)
mr.color_ramp.elements[0].position = 0.4
mr.color_ramp.elements[1].position = 0.62
mn.links.new(mt.outputs['Fac'], mr.inputs[0])
mn.links.new(mr.outputs[0], me_.inputs['Color'])
me_.inputs['Strength'].default_value = 4.0
mn.links.new(me_.outputs[0], mo_.inputs[0])
moon = mesh_obj('moon', bm, mm, loc=MOON, coll=ENV)
moon.rotation_euler = (-MOON).to_track_quat('Z', 'Y').to_euler()
# halo
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=22.0)


def halo_alpha(nt):
    g = nt.nodes.new('ShaderNodeTexGradient')
    g.gradient_type = 'SPHERICAL'
    tc_ = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / 22.0, 1 / 22.0, 1)
    nt.links.new(tc_.outputs['Object'], mp.inputs[0])
    nt.links.new(mp.outputs[0], g.inputs[0])
    p = nt.nodes.new('ShaderNodeMath')
    p.operation = 'POWER'
    p.inputs[1].default_value = 2.6
    nt.links.new(g.outputs['Fac'], p.inputs[0])
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1.0
    k = nt.nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    k.inputs[1].default_value = 0.55
    nt.links.new(p.outputs[0], k.inputs[0])
    return k.outputs[0]


hm = toon('HALO', '#8fb4ff', emit=1.2, alpha=halo_alpha)
halo = mesh_obj('halo', bm, hm, loc=MOON + MOON_DIR * 2, coll=ENV)
halo.rotation_euler = moon.rotation_euler

# ------------------------------------------------------------------ lights
sd = bpy.data.lights.new('moonlight', 'SUN')
sd.energy = 3.2
sd.color = lin('#b4c8ff')
sd.angle = math.radians(1.5)
sun = link(bpy.data.objects.new('moonlight', sd), ENV)
sun.rotation_euler = (-MOON.normalized()).to_track_quat('-Z', 'Y').to_euler()
LANT = [(-1.25, -0.55), (1.95, 2.0), (-2.6, 3.9), (3.4, -2.3)]

# ------------------------------------------------------------------ ground, graves, props
G_GRASS = toon('grass', '#2c4a45', '#14262c')
G_PATH = toon('path', '#4c5266', '#262a3c')
G_STONE = toon('stone', '#8e97b0', '#454c66')
G_STONE2 = toon('stone2', '#727b96', '#373d55')
G_DARK = toon('dark', '#262338', '#121020')
G_IRON = toon('iron', '#1c1b28', '#0c0b14')
G_WOOD = toon('wood', '#4a3a3a', '#241b22')
G_LILY = toon('lily', '#f4f6ff', '#9aa6d6')
G_LEAF = toon('leaf', '#3f7a5a', '#1d3d34')
G_MOUND = toon('mound', '#33503f', '#182a26')
G_HILL = toon('hill', '#141c33', '#0b1022')
G_WARM = toon('lamp', '#ffb35c', emit=7.0)
G_WIN = toon('win', '#ffcf7a', emit=3.0)

bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=60)
for v in bm.verts:
    x, y = v.co.x, v.co.y
    r = math.hypot(x, y)
    v.co.z = 0.0 if r < 9 else (r - 9) ** 1.35 * 0.06 * (1 + 0.4 * math.sin(x * 0.21) * math.cos(y * 0.17))
ground = mesh_obj('ground', bm, G_GRASS, coll=ENV)
# path from gate to graves
bm = bmesh.new()
pts = [(1.2, 7.6), (1.15, 5.5), (1.0, 3.5), (0.9, 1.8), (0.75, 0.6), (0.55, -1.6), (0.4, -5.0)]
for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
    bm_box(bm, ((x0 + x1) / 2, (y0 + y1) / 2, 0.004), (0.85, math.hypot(x1 - x0, y1 - y0) + 0.1, 0.008), -math.atan2(x1 - x0, y1 - y0))
mesh_obj('path', bm, G_PATH, coll=ENV)

GRAVES = [(0, -0.85, 0.0, 0)]
for gx in (-3.3, -1.75, 1.85, 3.4, 5.0, -4.9):
    GRAVES.append((gx + random.uniform(-0.2, 0.2), -0.85 + random.uniform(-0.25, 0.25), random.uniform(-0.12, 0.12), random.randint(0, 2)))
for gx in (-3.6, -2.0, -0.5, 2.3, 3.9, 5.4):
    GRAVES.append((gx + random.uniform(-0.2, 0.2), -3.4 + random.uniform(-0.3, 0.3), random.uniform(-0.15, 0.15), random.randint(0, 2)))
for gx in (-3.2, -1.6, -0.3, 2.4, 3.9, -4.8, 5.3):
    GRAVES.append((gx + random.uniform(-0.2, 0.2), 2.6 + random.uniform(-0.3, 0.3), random.uniform(-0.15, 0.15), random.randint(0, 2)))
for gx in (-4.0, -2.4, -0.6, 2.6, 4.2, 5.8):
    GRAVES.append((gx + random.uniform(-0.25, 0.25), 5.2 + random.uniform(-0.3, 0.3), random.uniform(-0.2, 0.2), random.randint(0, 2)))
STONES = []
for i, (gx, gy, rz, kind) in enumerate(GRAVES):
    bm = bmesh.new()
    h = 0.78 if i == 0 else random.uniform(0.55, 0.85)
    w = 0.52 if i == 0 else random.uniform(0.38, 0.55)
    if kind == 2:   # cross
        bm_box(bm, (0, 0, h * 0.55), (0.1, 0.1, h * 1.1))
        bm_box(bm, (0, 0, h * 0.78), (w * 0.8, 0.1, 0.1))
    else:
        bm_box(bm, (0, 0, h * 0.42), (w, 0.13, h * 0.84))
        bm_cyl(bm, (0, 0, h * 0.84), w / 2, w / 2, 0.13, 16, Matrix.Rotation(math.pi / 2, 4, 'X'))
        bm_box(bm, (0, 0, 0.04), (w + 0.14, 0.24, 0.08))
    tilt = random.uniform(-0.07, 0.07) if i else 0.0
    o = mesh_obj('grave%02d' % i, bm, G_STONE if i % 3 else G_STONE2, loc=(gx, gy + 0.0, 0), rot=(tilt, random.uniform(-0.05, 0.05) if i else 0, rz), coll=ENV)
    bv = o.modifiers.new('bev', 'BEVEL')
    bv.width = 0.015
    bv.segments = 2
    ink(o, 0.010)
    STONES.append(o)
    # mound in front (toward +y? graves face +y: the mound lies on -y side of the stone)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0)
    bmesh.ops.scale(bm, vec=(0.36, 0.78, 0.09), verts=bm.verts)
    mesh_obj('mound%02d' % i, bm, G_MOUND, loc=(gx, gy - 0.85, 0), rot=(0, 0, rz), smooth=True, coll=ENV)
# Akira's grave faces him: rotate it to face +y (he stands on +y side) -> his grave mound is behind the stone at -y
STONES[0].rotation_euler.z = 0.0


def lily(loc, s=1.0, rz=0.0):
    bm = bmesh.new()
    for k in range(3):
        a = k * 2.1 + 0.3
        bx, by = math.cos(a) * 0.05, math.sin(a) * 0.05
        top = (bx, by, 0.22)
        bm_cyl(bm, (bx * 0.5, by * 0.5, 0.11), 0.004, 0.004, 0.22, 6)
        for p in range(5):
            pa = p * 2 * math.pi / 5
            q = Matrix.Translation(Vector(top)) @ Matrix.Rotation(pa, 4, 'Z') @ Matrix.Rotation(1.0, 4, 'X')
            r = bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=0.0, radius2=0.022, depth=0.07)
            bmesh.ops.transform(bm, matrix=q @ Matrix.Translation((0, 0, 0.035)), verts=r['verts'])
    o = mesh_obj('lily', bm, G_LILY, loc=loc, rot=(0, 0, rz), coll=ENV)
    o.scale = (s, s, s)
    return o


lily((0.05, -0.62, 0.02), 1.1)
lily((-1.75, -0.65, 0.02), 0.8, 1.0)
lily((2.3, 2.75, 0.02), 0.8, 2.0)

# lanterns
LAMP_LIGHTS = []
for i, (lx, ly) in enumerate(LANT):
    bm = bmesh.new()
    bm_box(bm, (0, 0, 0.6), (0.06, 0.06, 1.2))
    bm_box(bm, (0, 0.12, 1.18), (0.03, 0.28, 0.03))
    po = mesh_obj('lpost%d' % i, bm, G_IRON, loc=(lx, ly, 0), coll=ENV)
    ink(po, 0.006)
    bm = bmesh.new()
    bm_box(bm, (0, 0.24, 1.0), (0.13, 0.13, 0.2))
    gl = mesh_obj('lglass%d' % i, bm, G_WARM, loc=(lx, ly, 0), coll=ENV)
    ld = bpy.data.lights.new('lamp%d' % i, 'POINT')
    ld.energy = 55.0
    ld.color = lin('#ffa64d')
    ld.shadow_soft_size = 0.08
    lo_ = link(bpy.data.objects.new('lamp%d' % i, ld), ENV)
    lo_.location = (lx, ly + 0.24, 1.0)
    LAMP_LIGHTS.append(lo_)

# fence + gate at y = 7.6
bm = bmesh.new()
x = -11.0
while x < 11.0:
    if not (0.1 < x < 2.3):
        bm_cyl(bm, (x, 7.6, 0.75), 0.016, 0.016, 1.5, 6)
        bm_cyl(bm, (x, 7.6, 1.55), 0.035, 0.0, 0.12, 4)
    x += 0.22
for z in (0.35, 1.3):
    bm_box(bm, (-5.45, 7.6, z), (11.1, 0.03, 0.04))
    bm_box(bm, (6.65, 7.6, z), (8.7, 0.03, 0.04))
fence = mesh_obj('fence', bm, G_IRON, coll=ENV)
for px in (0.0, 2.4):
    bm = bmesh.new()
    bm_box(bm, (0, 0, 1.0), (0.38, 0.38, 2.0))
    bm_box(bm, (0, 0, 2.08), (0.5, 0.5, 0.16))
    bm_cyl(bm, (0, 0, 2.3), 0.16, 0.16, 0.28, 12)
    o = mesh_obj('pillar', bm, G_STONE2, loc=(px, 7.6, 0), coll=ENV)
    ink(o, 0.012)
bm = bmesh.new()   # open gate leaves
for side, px, ang in ((1, 0.2, -1.1), (-1, 2.2, 1.1)):
    M = Matrix.Translation((px, 7.6, 0)) @ Matrix.Rotation(ang, 4, 'Z')
    tmp = bmesh.new()
    for k in range(6):
        bm_cyl(tmp, (side * (0.08 + k * 0.17), 0, 0.85), 0.015, 0.015, 1.6, 6)
    bm_box(tmp, (side * 0.5, 0, 0.3), (1.0, 0.03, 0.04))
    bm_box(tmp, (side * 0.5, 0, 1.45), (1.0, 0.03, 0.04))
    bmesh.ops.transform(tmp, matrix=M, verts=tmp.verts)
    me_t = bpy.data.meshes.new('t')
    tmp.to_mesh(me_t)
    tmp.free()
    bm.from_mesh(me_t)
mesh_obj('gate', bm, G_IRON, coll=ENV)


# dead tree (recursive branches)
def tree(base, h=4.2, seed=3):
    rnd = random.Random(seed)
    bm = bmesh.new()

    def br(a, d, L, r, depth):
        b = a + d * L
        q = Vector((0, 0, 1)).rotation_difference(d)
        r_ = bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=r, radius2=r * 0.66, depth=L)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4(), verts=r_['verts'])
        if depth == 0 or r < 0.012:
            return
        for k in range(2 if depth < 3 else 3):
            nd = (d + Vector((rnd.uniform(-0.9, 0.9), rnd.uniform(-0.9, 0.9), rnd.uniform(-0.1, 0.5)))).normalized()
            br(b, nd, L * rnd.uniform(0.6, 0.78), r * 0.62, depth - 1)
    br(Vector((0, 0, 0)), Vector((0.08, 0.05, 1)).normalized(), h * 0.38, 0.2, 5)
    o = mesh_obj('tree', bm, G_DARK, loc=base, coll=ENV)
    ink(o, 0.01)
    return o


tree((-5.2, 4.4, 0), 4.6, 3)
tree((6.8, 1.0, 0), 3.6, 11)
tree((-8.5, -3.0, 0), 4.0, 5)

# chapel + bell tower (silhouette with warm windows)
bm = bmesh.new()
bm_box(bm, (0, 0, 2.6), (5.0, 7.0, 5.2))
r_ = bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=4.4, radius2=0.0, depth=3.2)
bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 6.8)) @ Matrix.Rotation(math.pi / 4, 4, 'Z') @ Matrix.Diagonal((0.85, 1.15, 1, 1)), verts=r_['verts'])
bm_box(bm, (0, -4.3, 4.6), (2.2, 2.2, 9.2))
r_ = bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=1.75, radius2=0.0, depth=4.0)
bmesh.ops.transform(bm, matrix=Matrix.Translation((0, -4.3, 11.2)) @ Matrix.Rotation(math.pi / 4, 4, 'Z'), verts=r_['verts'])
ch = mesh_obj('chapel', bm, G_DARK, loc=(-10.5, 15.0, 0), rot=(0, 0, 0.35), coll=ENV)
bm = bmesh.new()
for (wx, wz) in ((-2.52, 2.4), (-2.52, 4.0)):
    for wy in (-2.0, 0.0, 2.0):
        bm_box(bm, (wx, wy, wz), (0.05, 0.45, 0.9))
bm_box(bm, (-1.12, -4.3, 7.2), (0.05, 0.5, 0.9))
mesh_obj('chapel_win', bm, G_WIN, loc=(-10.5, 15.0, 0), rot=(0, 0, 0.35), coll=ENV)

# distant academy skyline + hills
bm = bmesh.new()
for (tx, ty, th, tr) in ((14, 42, 16, 1.6), (18, 45, 22, 2.0), (22, 41, 13, 1.4), (10, 46, 11, 1.2), (26, 47, 18, 1.8)):
    bm_cyl(bm, (tx, ty, th / 2), tr, tr, th, 12)
    bm_cyl(bm, (tx, ty, th + tr * 1.6), tr * 1.25, 0.0, tr * 3.2, 12)
bm_box(bm, (18, 44, 5), (16, 4, 10))
mesh_obj('academy', bm, G_HILL, coll=ENV)
bm = bmesh.new()
for (tx, ty, th) in ((14, 40.5, 6), (18, 42.9, 9), (18, 42.9, 13), (22, 39.5, 7), (26, 45.1, 10), (11, 41.9, 4), (20, 41.9, 3)):
    bm_box(bm, (tx, ty, th), (0.4, 0.05, 0.6))
mesh_obj('academy_win', bm, G_WIN, coll=ENV)
for (hx, hy, s) in ((-30, 55, (40, 14, 9)), (35, 60, (45, 15, 12)), (0, 75, (60, 18, 14)), (-50, 20, (25, 30, 7))):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=1.0)
    bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    mesh_obj('hill', bm, G_HILL, loc=(hx, hy, -2), smooth=True, coll=ENV)


# low mist sheets (soft noise alpha)
def mist_alpha(strength):
    def f(nt):
        tc_ = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 0.18
        nz.inputs['Detail'].default_value = 3.0
        nt.links.new(tc_.outputs['Object'], nz.inputs['Vector'])
        mr_ = nt.nodes.new('ShaderNodeMapRange')
        mr_.inputs['From Min'].default_value = 0.45
        mr_.inputs['From Max'].default_value = 0.7
        mr_.inputs['To Min'].default_value = 0.0
        mr_.inputs['To Max'].default_value = strength
        nt.links.new(nz.outputs['Fac'], mr_.inputs['Value'])
        return mr_.outputs['Result']
    return f


for i, z in enumerate((0.12, 0.38)):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=26)
    mo = mesh_obj('mist%d' % i, bm, toon('mist%d' % i, '#9fb6e6', emit=0.35, alpha=mist_alpha(0.45 - 0.2 * i)), loc=(i * 3.0, i * 2.0, z), coll=ENV)

# ------------------------------------------------------------------ characters
def tuck_shirt(meshes, d=0.012):
    # the donor coat mesh carries its own white shirt; it pokes through the coat at the shoulders when posed.
    # Pull every light-coloured (shirt) vertex of the donor mesh a few mm inward along its normal.
    import numpy as np
    for o in meshes:
        me = o.data
        if not me.uv_layers:
            continue
        uv = me.uv_layers.active.data
        lum = {}
        for mi, slot in enumerate(o.material_slots):
            m = slot.material
            img = None
            mnl = m.name.lower() if m else ''
            if not any(k in mnl for k in ('cloth', 'tops')) or any(k in mnl for k in ('skin', 'face', 'hair', 'eye')):
                continue
            if m and m.node_tree:
                ims = [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
                img = max(ims, key=lambda im: im.size[0] * im.size[1]) if ims else None
            if not img or img.size[0] == 0:
                continue
            w, h = img.size
            px = np.empty(w * h * 4, np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(h, w, 4)
            for p in me.polygons:
                if p.material_index != mi:
                    continue
                for li in p.loop_indices:
                    u, v = uv[li].uv
                    c = px[int((v % 1.0) * (h - 1)), int((u % 1.0) * (w - 1))]
                    lum.setdefault(me.loops[li].vertex_index, []).append(0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2])
        n = 0
        kbs = [kb.data for kb in me.shape_keys.key_blocks] if me.shape_keys else []
        for vi, ls in lum.items():
            if sum(ls) / len(ls) > 0.55:
                v = me.vertices[vi]
                dv = v.normal * d
                v.co -= dv
                for kd in kbs:
                    kd[vi].co -= dv
                n += 1
        me.update()
        print('TUCK', o.name, n, 'of', len(me.vertices))


CH = {}
for name in ('akira', 'lyra'):
    path = os.path.join(BD, name + '_v7.blend')
    with bpy.data.libraries.load(path, link=False) as (src, dst):
        dst.objects = list(src.objects)
    piv = next(o for o in dst.objects if o and o.name.startswith(name + '_PIVOT'))
    objs = []

    def walk(o):
        objs.append(o)
        for c in [c for c in dst.objects if c and c.parent == o]:
            walk(c)
    walk(piv)
    coll = bpy.data.collections.new(name.upper())
    SC.collection.children.link(coll)
    for o in objs:
        coll.objects.link(o)
    root = link(bpy.data.objects.new(name + '_ROOT', None), coll)
    piv.parent = root
    arm = next(o for o in objs if o.type == 'ARMATURE')
    meshes = [o for o in objs if o.type == 'MESH']
    bpy.context.view_layer.update()
    lo = min((o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box)
    piv.location.z -= lo
    face = next((o for o in meshes if o.data.shape_keys and any(k.name.endswith('Fcl_MTH_A') for k in o.data.shape_keys.key_blocks)), None)
    try:
        arm.data.vrm_addon_extension.spring_bone1.enable_animation = False
    except Exception:
        pass
    for o in meshes:
        if o.data.shape_keys and o.data.shape_keys.animation_data:
            o.data.shape_keys.animation_data_clear()
    if arm.animation_data:
        arm.animation_data_clear()
    if name == 'akira':
        tuck_shirt(meshes)
        # black anime hair: the packed MToon recolour does not survive the reload, so give the hair a toon material
        HM = toon('akira_hair', '#262a3d', '#0c0d16')
        for o in meshes:
            for s_ in o.material_slots:
                if s_.material and 'hair' in s_.material.name.lower():
                    s_.material = HM
        print('AKIRA_HAIR_TOON')
    CH[name] = dict(root=root, piv=piv, arm=arm, face=face, meshes=meshes)
    print('CHAR', name, len(objs), 'objs, feet', round(lo, 3), 'face', face.name if face else None)
bpy.context.view_layer.update()

# ------------------------------------------------------------------ rig helpers (armature space)
for name, c in CH.items():
    arm = c['arm']
    B = arm.data.bones
    hip, head = B['J_Bip_C_Hips'].head_local, B['J_Bip_C_Head'].head_local
    up = (head - hip).normalized()
    eL, eR = B.get('J_Adj_L_FaceEye'), B.get('J_Adj_R_FaceEye')
    em_ = (eL.head_local + eR.head_local) / 2 if eL and eR else head + Vector((0, -0.1, 0.05))
    fw = em_ - head
    fw = (fw - up * fw.dot(up)).normalized()
    c['up'], c['fw'], c['rt'] = up, fw, fw.cross(up).normalized()
    c['rest'] = {b.name: b.matrix_local.to_3x3() for b in B}
    c['qbase'] = {pb.name: pb.rotation_quaternion.copy() for pb in arm.pose.bones}
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    print('AXES', name, [round(x, 2) for x in fw], [round(x, 2) for x in c['rt']])


def R(axis, deg):
    return Matrix.Rotation(math.radians(deg), 3, axis)


def arm_dir(c, side, f, o):
    # side 'R' / 'L' (character's own side); f = forward swing deg from hanging, o = outward deg
    up, fw, rt = c['up'], c['fw'], c['rt']
    sv = rt if side == 'R' else -rt
    f_, o_ = math.radians(f), math.radians(o)
    return (-up * math.cos(f_) * math.cos(o_) + fw * math.sin(f_) * math.cos(o_) + sv * math.sin(o_)).normalized()


SPINE = ['J_Bip_C_Spine', 'J_Bip_C_Chest', 'J_Bip_C_UpperChest', 'J_Bip_C_Neck', 'J_Bip_C_Head']


def pose_at(c, P):
    """P: dict of semantic params -> {bone: local quaternion}"""
    arm = c['arm']
    B = arm.data.bones
    up, fw, rt = c['up'], c['fw'], c['rt']
    cum = {}
    out = {}
    sp = P.get('sp', 0.0)
    hy, hp, hr = P.get('hy', 0.0), P.get('hp', 0.0), P.get('hr', 0.0)
    br = P.get('breath', 0.0)
    tw = P.get('tw', 0.0)   # torso twist
    want = {
        'J_Bip_C_Spine': R(rt, -sp * 0.35) @ R(up, tw * 0.3),
        'J_Bip_C_Chest': R(rt, -sp * 0.7 - br) @ R(up, tw * 0.65),
        'J_Bip_C_UpperChest': R(rt, -sp - br * 1.4) @ R(up, tw),
    }
    want['J_Bip_C_Neck'] = R(up, hy * 0.4) @ R(rt, -hp * 0.4) @ R(fw, hr * 0.4) @ want['J_Bip_C_UpperChest']
    want['J_Bip_C_Head'] = R(up, hy) @ R(rt, -hp) @ R(fw, hr) @ want['J_Bip_C_UpperChest']
    uc = want['J_Bip_C_UpperChest'] if 'J_Bip_C_UpperChest' in B else want['J_Bip_C_Chest']
    for s in 'LR':
        ua, la, hd = 'J_Bip_%s_UpperArm' % s, 'J_Bip_%s_LowerArm' % s, 'J_Bip_%s_Hand' % s
        if ua not in B:
            continue
        d = uc @ arm_dir(c, s, P.get(s + 'f', 3.0), P.get(s + 'o', 13.0))
        rest_d = (B[ua].tail_local - B[ua].head_local).normalized()
        Rua = rest_d.rotation_difference(d).to_matrix()
        bend = P.get(s + 'b', 6.0)
        e = (R(uc @ rt, bend) @ d) if True else d
        e = R(d, P.get(s + 'tw', 0.0)) @ e
        rest_e = (B[la].tail_local - B[la].head_local).normalized()
        Rla = rest_e.rotation_difference(e).to_matrix()
        want[ua] = Rua
        want[la] = Rla
        want[hd] = R(uc @ rt, P.get(s + 'h', 0.0)) @ Rla
    for bn, Rw in want.items():
        if bn not in B:
            continue
        b = B[bn]
        par = b.parent.name if b.parent else None
        Rp = want.get(par)
        if Rp is None and par in ('J_Bip_L_Shoulder', 'J_Bip_R_Shoulder'):
            Rp = uc
        Rp = Rp if Rp is not None else Matrix.Identity(3)
        Mb = c['rest'][bn]
        out[bn] = (Mb.inverted() @ (Rp.inverted() @ Rw) @ Mb).to_quaternion()
    # eyes
    for s in 'LR':
        bn = 'J_Adj_%s_FaceEye' % s
        if bn in B:
            Mb = c['rest'][bn]
            Rh = want['J_Bip_C_Head']
            Rw = R(up, P.get('ey', 0.0)) @ R(rt, -P.get('ep', 0.0)) @ Rh
            out[bn] = (Mb.inverted() @ (Rh.inverted() @ Rw) @ Mb).to_quaternion()
    return out


# ------------------------------------------------------------------ layout
AK0 = Vector((0.0, 0.0, 0.0))
LY_FAR = Vector((1.05, 5.0, 0.0))
LY_MID = Vector((1.15, 2.25, 0.0))
LY_NEAR = Vector((1.28, 0.75, 0.0))


def yaw_to(a, b):
    d = b - a
    return math.degrees(math.atan2(d.x, -d.y))


# semantic keys: name -> list of (t, {param: value}); equal times = hard cut
K = {'akira': [], 'lyra': []}


def key(ch, t, **p):
    K[ch].append((t, p))


# Akira: stands at his grave (faces -y), head down
key('akira', 0.0, x=0.0, y=0.0, by=0.0, hp=18, hy=0, sp=6, Rf=4, Lf=4, Ro=12, Lo=12, sorrow=0.35, ep=-6)
key('akira', 12.6, hp=18, ep=-8)
key('akira', 13.6, hp=8, ep=4, ey=10)          # senses someone
key('akira', 15.0, hp=10, ep=0, ey=8)
key('akira', 17.9, by=0.0, hy=0, hp=10, tw=0)
key('akira', 18.5, by=24.0, hy=58, hp=2, tw=18, ey=14, sorrow=0.1)   # looks over his shoulder
key('akira', 21.8, by=24.0, hy=58, hp=2, tw=18)
key('akira', 28.0, by=55.0, hy=30, hp=0, tw=10, sorrow=0.0, ey=0)
key('akira', 33.4, by=55.0, hy=25, hp=-4)
key('akira', 33.5, by=20.0, hy=-6, hp=-8, tw=0, Rf=4, Ro=12, Rb=6)     # hero shot (cut)
key('akira', 34.2, Rf=4, Ro=12, Rb=6)
key('akira', 35.6, Rf=96, Ro=22, Rb=18, Rh=-25, hp=-14, joy=0.0)       # raises his hand, spirits rise
key('akira', 39.9, Rf=104, Ro=24, Rb=14, Rh=-25, hp=-16)
key('akira', 45.4, by=20.0, hy=-6, Rf=104, Rb=14, Rh=-25, hp=-16)
key('akira', 45.5, by=120.0, hy=0, hp=6, tw=0, Rf=4, Ro=12, Rb=6, Rh=0, ey=0, ep=0)   # faces Lyra (cut)
key('akira', 48.6, joy=0.0)
key('akira', 49.4, joy=0.55, hp=4)
key('akira', 53.4, joy=0.6)
key('akira', 56.0, hp=-12, joy=0.5, ep=-10)
# Lyra
key('lyra', 0.0, x=300.0, y=300.0, by=yaw_to(LY_FAR, AK0), hp=4, Rf=6, Lf=6, Ro=10, Lo=10, Rb=40, Lb=40, Rtw=0)
key('lyra', 14.9, x=LY_FAR.x, y=LY_FAR.y)
key('lyra', 15.0, hy=0, hp=4)
key('lyra', 16.3, hp=-2, hr=-6)
key('lyra', 21.79, x=LY_FAR.x, y=LY_FAR.y, by=yaw_to(LY_FAR, AK0))
key('lyra', 21.8, x=LY_MID.x, y=LY_MID.y, by=yaw_to(LY_MID, AK0), hp=6, hr=-8, joy=0.35, Rb=40, Lb=40)
key('lyra', 24.5, hr=-4, hy=-12, joy=0.25)
key('lyra', 27.99, x=LY_MID.x, y=LY_MID.y, by=yaw_to(LY_MID, AK0))
key('lyra', 28.0, x=LY_NEAR.x, y=LY_NEAR.y, by=yaw_to(LY_NEAR, AK0), hp=0, hy=0, hr=0, joy=0.1, surprised=0.0)
key('lyra', 29.4, surprised=0.0, hy=0)
key('lyra', 30.4, surprised=0.7, hy=-32, hp=-14, ep=-8, Rf=30, Rb=95, Lf=8)     # looks at the rising lights
key('lyra', 33.4, surprised=0.6, hy=20, hp=-18)
key('lyra', 35.0, surprised=0.25, hy=-20, hp=-10)
key('lyra', 40.0, surprised=0.1, hy=-8, hp=-22, ep=-10, joy=0.45, Rf=24, Rb=100)
key('lyra', 42.0, joy=0.6, hp=-16)
key('lyra', 45.5, hy=0, hp=-2, ep=0, joy=0.3, surprised=0.0, Rf=6, Rb=40, Lf=6)
key('lyra', 48.2, joy=0.15, sorrow=0.15, hp=-4)
key('lyra', 51.3, joy=0.7, sorrow=0.0, hp=-6, hr=-6)
key('lyra', 56.0, hp=-14, ep=-12, joy=0.6)


def sample(ch, t):
    P = {}
    params = set(k for _, p in K[ch] for k in p)
    for pn in params:
        ks = [(tt, p[pn]) for tt, p in K[ch] if pn in p]
        ks.sort(key=lambda z: z[0])
        if t <= ks[0][0]:
            P[pn] = ks[0][1]
            continue
        v = ks[-1][1]
        for (t0, v0), (t1, v1) in zip(ks, ks[1:]):
            if t0 <= t < t1:
                u = (t - t0) / (t1 - t0) if t1 > t0 else 1.0
                u = u * u * (3 - 2 * u)
                if pn in ('x', 'y') or (t1 - t0) < 0.05:
                    u = 0.0 if t1 - t0 >= 0.05 else 1.0
                v = v0 + (v1 - v0) * u
                break
        P[pn] = v
    # idle life: breathing + tiny head drift
    ph = 0.0 if ch == 'akira' else 1.7
    P['breath'] = 1.1 * math.sin(2 * math.pi * t / 3.6 + ph)
    P['hy'] = P.get('hy', 0) + 1.6 * math.sin(t * 0.73 + ph) + 0.8 * math.sin(t * 1.9 + ph * 2)
    P['hp'] = P.get('hp', 0) + 1.0 * math.sin(t * 0.61 + ph * 3)
    return P


EXPR = {'joy': [('Fcl_MTH_Fun', 0.7), ('Fcl_BRW_Fun', 0.6), ('Fcl_EYE_Fun', 0.25)],
        'sorrow': [('Fcl_BRW_Sorrow', 0.9), ('Fcl_MTH_Sorrow', 0.4), ('Fcl_EYE_Sorrow', 0.3)],
        'surprised': [('Fcl_BRW_Surprised', 1.0), ('Fcl_EYE_Surprised', 0.7), ('Fcl_MTH_Surprised', 0.3)]}
VOW = ['Fcl_MTH_A', 'Fcl_MTH_I', 'Fcl_MTH_U', 'Fcl_MTH_E', 'Fcl_MTH_O']

frames = list(range(SC.frame_start, SC.frame_end + 1, 2))
for name, c in CH.items():
    arm, root = c['arm'], c['root']
    tracks = {}
    rx, ry, rz = [], [], []
    for f in frames:
        t = f / FPS
        P = sample(name, t)
        rx.append(P.get('x', 0.0))
        ry.append(P.get('y', 0.0))
        rz.append(math.radians(P.get('by', 0.0)))
        for bn, q in pose_at(c, P).items():
            tracks.setdefault(bn, []).append(q)
    bulk(root, 'location', 0, frames, rx, 'LINEAR')
    bulk(root, 'location', 1, frames, ry, 'LINEAR')
    bulk(root, 'rotation_euler', 2, frames, rz)
    for bn, qs in tracks.items():
        p = 'pose.bones["%s"].rotation_quaternion' % bn
        for i in range(4):
            bulk(arm, p, i, frames, [q[i] for q in qs])
    # hair / coat / skirt wind: noise on secondary bones
    nsec = 0
    for pb in arm.pose.bones:
        if not pb.name.startswith('J_Sec_') or 'Bust' in pb.name:
            continue
        depth, pp = 0, pb.parent
        while pp is not None and pp.name.startswith('J_Sec_'):
            depth += 1
            pp = pp.parent
        amp = math.radians(min(3.0 + 2.6 * depth, 14.0)) * (0.5 if 'Skirt' in pb.name else 1.0)
        pb.rotation_mode = 'XYZ'
        for ax in (0, 2):
            pb.rotation_euler[ax] = 0.0
            arm.keyframe_insert('pose.bones["%s"].rotation_euler' % pb.name, index=ax, frame=0)
            fc = arm.animation_data.action.fcurves.find('pose.bones["%s"].rotation_euler' % pb.name, index=ax)
            if fc:
                md = fc.modifiers.new('NOISE')
                md.scale = random.uniform(16, 26)
                md.strength = amp * (1.0 if ax == 0 else 0.6)
                md.phase = random.uniform(0, 100) + depth * 0.35
        nsec += 1
    # face: expressions, blinks, lipsync
    face = c['face']
    if face:
        KB = face.data.shape_keys.key_blocks
        kf = lambda suf: next((k for k in KB if k.name.endswith(suf)), None)
        vals = {}
        for f in frames:
            t = f / FPS
            P = sample(name, t)
            for ex, lst in EXPR.items():
                for kn, w in lst:
                    vals.setdefault(kn, []).append(max(0.0, min(1.0, P.get(ex, 0.0) * w)))
        for kn, vs in vals.items():
            k = kf(kn)
            if k:
                bulk(face.data.shape_keys, 'key_blocks["%s"].value' % k.name, -1, frames, vs)
        # blinks
        kb = kf('Fcl_EYE_Close')
        if kb:
            bf, bv, t = [0], [0.0], 1.2 + random.random()
            while t < END:
                f0 = F(t)
                bf += [f0, f0 + 2, f0 + 4]
                bv += [0.0, 1.0, 0.0]
                t += random.uniform(2.4, 4.6)
            bulk(face.data.shape_keys, 'key_blocks["%s"].value' % kb.name, -1, bf, bv)
        # lipsync from the voice envelope
        mouth = DATA.get('mouth', {}).get(name, [])
        if mouth:
            mf = list(range(0, len(mouth)))
            rnd = random.Random(11 if name == 'akira' else 23)
            cur = 'Fcl_MTH_A'
            mv = {v: [] for v in VOW}
            for i, a in enumerate(mouth):
                if i % 3 == 0:
                    cur = rnd.choices(VOW, weights=(0.4, 0.12, 0.1, 0.14, 0.24))[0]
                for v in VOW:
                    mv[v].append(a * (0.9 if v == 'Fcl_MTH_A' else 0.75) if v == cur else 0.0)
            for v, vs in mv.items():
                k = kf(v)
                if k:
                    bulk(face.data.shape_keys, 'key_blocks["%s"].value' % k.name, -1, mf, vs)
    print('ANIM', name, 'bones', len(tracks), 'sec', nsec)

# ------------------------------------------------------------------ spirit wisps
WM = toon('wisp', '#a8ecff', emit=14.0)
WISPS = []
rnd = random.Random(5)
NW = 44
bmw = bmesh.new()
bmesh.ops.create_icosphere(bmw, subdivisions=2, radius=1.0)
wme = bpy.data.meshes.new('wisp')
bmw.to_mesh(wme)
bmw.free()
wme.materials.append(WM)
for p in wme.polygons:
    p.use_smooth = True
srcs = [STONES[i].location.copy() for i in range(len(STONES))]
for i in range(NW):
    o = link(bpy.data.objects.new('wisp%02d' % i, wme), ENV)
    g = srcs[i % len(srcs)]
    t_app = 29.0 + rnd.uniform(0, 4.5) if i < 26 else 34.6 + rnd.uniform(0, 2.5)
    rad = rnd.uniform(0.75, 1.9)
    hgt = rnd.uniform(0.5, 2.3)
    ph = rnd.uniform(0, 2 * math.pi)
    spd = rnd.uniform(0.35, 0.7) * (1 if i % 2 else -1)
    sz = rnd.uniform(0.015, 0.03)
    fr, X, Y, Z, S = [], [], [], [], []
    for f in range(0, SC.frame_end + 1, 3):
        t = f / FPS
        if t < t_app:
            p, s = g + Vector((0, 0, 0.1)), 0.0
        else:
            u = t - t_app
            orbit = AK0 + Vector((math.cos(ph + spd * u) * rad, math.sin(ph + spd * u) * rad, hgt + 0.15 * math.sin(u * 1.3 + ph)))
            gather = min(1.0, max(0.0, (t - 34.8) / 3.0))      # drawn to Akira when he raises his hand
            gather = gather * gather * (3 - 2 * gather)
            drift = g + Vector((0.2 * math.sin(u * 0.9 + ph), 0.2 * math.cos(u * 0.7 + ph), 0.15 + 0.35 * min(u, 3.0)))
            p = drift.lerp(orbit, gather)
            rise = max(0.0, t - 53.0)                           # finale: they rise to the moon
            p = p + Vector((MOON_DIR.x, MOON_DIR.y, 1.4)) * (rise ** 1.6) * 0.55
            s = sz * min(1.0, u / 0.6) * (1.0 + 0.25 * math.sin(u * 5 + ph))
        fr.append(f)
        X.append(p.x)
        Y.append(p.y)
        Z.append(p.z)
        S.append(s)
    bulk(o, 'location', 0, fr, X)
    bulk(o, 'location', 1, fr, Y)
    bulk(o, 'location', 2, fr, Z)
    for ax in range(3):
        bulk(o, 'scale', ax, fr, S)
    WISPS.append(o)
# blue spirit light that follows the swarm (lights faces in the magic beats)
sl = bpy.data.lights.new('spiritlight', 'POINT')
sl.color = lin('#8fdcff')
sl.shadow_soft_size = 0.5
slo = link(bpy.data.objects.new('spiritlight', sl), ENV)
slo.location = (0.55, -0.25, 1.9)
bulk(sl, 'energy', -1, [0, F(29.0), F(33.0), F(35.0), F(37.5), F(53.0), F(59.9)], [0, 0, 30, 30, 120, 110, 40])

# ------------------------------------------------------------------ cameras
def headpos(ch, t, dz=0.0):
    SC.frame_set(F(t))
    c = CH[ch]
    pb = c['arm'].pose.bones['J_Bip_C_Head']
    return c['arm'].matrix_world @ (pb.head + (pb.tail - pb.head) * 0.45) + Vector((0, 0, dz))


def rootpos(ch, t):
    SC.frame_set(F(t))
    return CH[ch]['root'].matrix_world.translation.copy()


SHOTS = []


def shot(name, t0, t1, keys, focus=None, fstop=2.8, still=0.5):
    SHOTS.append(dict(name=name, t0=t0, t1=t1, keys=keys, focus=focus, fstop=fstop, still=still))


# keys: (u 0..1, cam loc, target, lens). Vectors are evaluated lazily (lambdas) after the animation exists.
hA = lambda t, dz=0.0: headpos('akira', t, dz)
hL = lambda t, dz=0.0: headpos('lyra', t, dz)
V = Vector
shot('s01_est', 0.0, 6.0, [(0, lambda: V((6.8, -9.8, 7.6)), lambda: V((-1.5, 3.0, 4.0)), 26), (1, lambda: V((3.0, -5.8, 1.55)), lambda: V((-0.3, 0.6, 1.25)), 30)], focus=lambda: hA(5.0), fstop=8.0)
shot('s02_akira_ms', 6.0, 11.0, [(0, lambda: V((-1.15, -2.45, 0.85)), lambda: hA(6.0, -0.25), 38), (1, lambda: V((-0.95, -2.05, 0.92)), lambda: hA(11.0, -0.22), 40)], focus=lambda: hA(8.0), fstop=2.2)
shot('s03_akira_cu', 11.0, 15.0, [(0, lambda: hA(11.0) + V((0.42, -1.15, -0.02)), lambda: hA(11.0, -0.03), 85), (1, lambda: hA(15.0) + V((0.36, -1.0, -0.01)), lambda: hA(15.0, -0.03), 85)], focus=lambda: hA(13.0), fstop=2.0)
shot('s04_rack', 15.0, 17.9, [(0, lambda: V((0.5, -1.75, 1.32)), lambda: V((0.75, 3.0, 1.15)), 50), (1, lambda: V((0.55, -1.7, 1.3)), lambda: V((0.85, 3.0, 1.12)), 52)], focus=('rack', 'akira', 'lyra', 0.25, 0.55), fstop=1.6)
shot('s05_akira_turn', 17.9, 21.8, [(0, lambda: hA(18.0) + V((0.85, -1.25, 0.02)), lambda: hA(18.0, -0.05), 55), (1, lambda: hA(21.5) + V((0.8, -1.1, 0.02)), lambda: hA(21.5, -0.05), 60)], focus=lambda: hA(19.5), fstop=2.0)
shot('s06_lyra_mcu', 21.8, 28.0, [(0, lambda: hL(22.0) + (hA(22.0) - hL(22.0)).normalized() * 1.25 + V((0.12, 0, -0.02)), lambda: hL(22.0, -0.06), 70), (1, lambda: hL(27.5) + (hA(27.5) - hL(27.5)).normalized() * 1.1 + V((0.12, 0, -0.02)), lambda: hL(27.5, -0.06), 72)], focus=lambda: hL(24.0), fstop=2.0)
shot('s07_wide2', 28.0, 33.5, [(0, lambda: V((-2.7, -3.7, 1.05)), lambda: V((0.6, 0.35, 1.05)), 30), (1, lambda: V((-1.9, -4.0, 1.0)), lambda: V((0.65, 0.4, 1.15)), 32)], focus=lambda: hA(30.0), fstop=4.0)
shot('s08_hero', 33.5, 40.0, [(0, lambda: V((1.75, -0.75, 0.42)), lambda: V((0.0, 0.0, 1.45)), 24), (0.5, lambda: V((1.5, -1.35, 0.45)), lambda: V((0.0, 0.0, 1.6)), 25), (1, lambda: V((1.0, -1.85, 0.5)), lambda: V((0.0, 0.0, 1.75)), 26)], focus=lambda: hA(36.0), fstop=2.8)
shot('s09_lyra_cu', 40.0, 45.5, [(0, lambda: hL(40.5) + (hA(40.5) - hL(40.5)).normalized() * 1.45 + V((0.3, -0.15, -0.2)), lambda: hL(40.5, -0.04), 75), (1, lambda: hL(45.0) + (hA(45.0) - hL(45.0)).normalized() * 1.3 + V((0.3, -0.15, -0.18)), lambda: hL(45.0, -0.04), 80)], focus=lambda: hL(42.5, 0.02), fstop=2.8)
MID = (AK0 + LY_NEAR) / 2
PERP = -V((MOON_DIR.x, MOON_DIR.y, 0)).normalized()   # camera sits opposite the moon: moon between the two
shot('s10_moon2', 45.5, 53.5, [(0, lambda: MID + PERP * 3.6 + V((0, 0, 0.85)), lambda: MID + V((0, 0, 1.55)), 34), (1, lambda: MID + PERP * 3.0 + V((0, 0, 0.9)), lambda: MID + V((0, 0, 1.6)), 38)], focus=lambda: (hA(48.0) + hL(48.0)) / 2, fstop=2.8)
shot('s11_crane', 53.5, 60.0, [(0, lambda: MID + PERP * 3.0 + V((0, 0, 0.9)), lambda: MID + V((0, 0, 1.6)), 38), (0.55, lambda: MID + PERP * 3.6 + V((0, 0, 3.2)), lambda: MID + V((MOON_DIR.x, MOON_DIR.y, 0)) * 10 + V((0, 0, 7)), 32), (1, lambda: MID + PERP * 4.2 + V((0, 0, 4.6)), lambda: MOON, 30)], focus=lambda: (hA(54.0) + hL(54.0)) / 2, fstop=5.6)

for m in list(SC.timeline_markers):
    SC.timeline_markers.remove(m)
for s in SHOTS:
    cd = bpy.data.cameras.new('C_' + s['name'])
    cam = link(bpy.data.objects.new('C_' + s['name'], cd))
    cd.sensor_width = 36
    cd.clip_start = 0.05
    cd.clip_end = 400
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = s['fstop']
    foc = link(bpy.data.objects.new('FOC_' + s['name'], None))
    cd.dof.focus_object = foc
    prev = None
    ks = s['keys']
    for (u, lf, tf, lens) in ks:
        t = s['t0'] + u * (s['t1'] - s['t0'] - 1.0 / FPS)
        loc, tgt = lf(), tf()
        cam.location = loc
        e = (tgt - loc).to_track_quat('-Z', 'Y').to_euler('XYZ', prev) if prev else (tgt - loc).to_track_quat('-Z', 'Y').to_euler()
        cam.rotation_euler = e
        prev = e
        cd.lens = lens
        cam.keyframe_insert('location', frame=F(t))
        cam.keyframe_insert('rotation_euler', frame=F(t))
        cd.keyframe_insert('lens', frame=F(t))
    fo = s['focus']
    if isinstance(fo, tuple) and fo[0] == 'rack':
        _, a, b, u0, u1 = fo
        for u, who in ((0.0, a), (u0, a), (u1, b), (1.0, b)):
            t = s['t0'] + u * (s['t1'] - s['t0'])
            foc.location = headpos(who, t)
            foc.keyframe_insert('location', frame=F(t))
    elif fo:
        foc.location = fo()
    mk = SC.timeline_markers.new(s['name'], frame=F(s['t0']))
    mk.camera = cam
    s['cam'] = cam
SC.camera = SHOTS[0]['cam']

# ------------------------------------------------------------------ render look
for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        SC.render.engine = e
        break
    except Exception:
        pass
SC.render.resolution_x, SC.render.resolution_y, SC.render.resolution_percentage = 1920, 1080, 100
SC.view_settings.view_transform = 'Standard'
SC.view_settings.look = 'None'
SC.view_settings.exposure = 0.0
SC.eevee.taa_render_samples = int(os.environ.get('SAMPLES', '24'))
try:
    SC.eevee.use_shadows = True
    SC.eevee.shadow_ray_count = 1
    SC.eevee.shadow_pool_size = '1024'
except Exception:
    pass
SC.render.film_transparent = False
try:
    COMP = True
    SC.use_nodes = True
    nt = SC.node_tree
except Exception as e:
    COMP = False
    print('NO_COMPOSITOR', e)
try:
    SC.render.compositor_device = 'GPU'
    print('COMP_GPU')
except Exception as e:
    print('COMP_CPU', e)
if COMP:
  try:
    _comp_ok = True
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    gl = nt.nodes.new('CompositorNodeGlare')
    for gt in ('FOG_GLOW', 'BLOOM'):
        try:
            gl.glare_type = gt
            break
        except Exception:
            pass
    for attr, val in (('threshold', 0.75), ('size', 8), ('mix', 0.0), ('quality', 'HIGH')):
        try:
            setattr(gl, attr, val)
        except Exception:
            try:
                gl.inputs[attr.capitalize()].default_value = val
            except Exception:
                pass
    nt.links.new(rl.outputs['Image'], gl.inputs['Image'])
    # vignette
    el = nt.nodes.new('CompositorNodeEllipseMask')
    el.width, el.height = 0.95, 0.85
    bl = nt.nodes.new('CompositorNodeBlur')
    bl.size_x = bl.size_y = 120
    try:
        bl.use_relative = False
    except Exception:
        pass
    nt.links.new(el.outputs['Mask'], bl.inputs[0])
    mx = nt.nodes.new('CompositorNodeMixRGB')
    mx.blend_type = 'MULTIPLY'
    nt.links.new(gl.outputs['Image'], mx.inputs[1])
    mr2 = nt.nodes.new('CompositorNodeMapRange')
    mr2.inputs['To Min'].default_value = 0.55
    mr2.inputs['To Max'].default_value = 1.0
    nt.links.new(bl.outputs[0], mr2.inputs['Value'])
    nt.links.new(mr2.outputs[0], mx.inputs[2])
    mx.inputs[0].default_value = 1.0
    co = nt.nodes.new('CompositorNodeComposite')
    nt.links.new(mx.outputs['Image'], co.inputs['Image'])

  except Exception as e:
    print('COMP_FAIL', e)
    SC.use_nodes = False
print('SCENE_READY', len(SHOTS), 'shots')
if MODE == 'blend':
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'zero_show.blend'))
elif MODE == 'stills':
    pick = [s for s in SHOTS if not SEL or s['name'][:3] in SEL.split(',')]
    for s in pick:
        t = s['t0'] + s['still'] * (s['t1'] - s['t0'])
        if s['name'].startswith('s04'):
            t = s['t0'] + 0.8 * (s['t1'] - s['t0'])
        SC.frame_set(F(t))
        SC.camera = s['cam']
        SC.render.filepath = os.path.join(OUT, s['name'] + '.png')
        bpy.ops.render.render(write_still=True)
        print('WROTE', s['name'], F(t))
    print('STILLS_DONE')
elif MODE == 'frames':
    a, b = (SEL or '0-%d' % SC.frame_end).split('-')
    SC.frame_start, SC.frame_end = int(a), int(b)
    SC.frame_step = int(os.environ.get('STEP', '1'))
    SC.render.resolution_percentage = int(os.environ.get('RES_PCT', '100'))
    SC.render.image_settings.file_format = 'PNG'
    SC.render.image_settings.color_depth = '8'
    SC.render.image_settings.compression = 15
    SC.render.filepath = os.path.join(OUT, 'f')
    SC.render.use_overwrite = False
    SC.render.use_placeholder = True
    bpy.ops.render.render(animation=True)
    print('FRAMES_DONE', a, b)
