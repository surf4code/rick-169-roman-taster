# Chibi style test: A) blocky chibi (procedural), B) VRoid chibi (Akira/Lyra v7 blends with a big head + short legs).
# args: -- <blend_dir> <out_dir>
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

A = sys.argv[sys.argv.index('--') + 1:]
BD, OUT = A[0], A[1]
os.makedirs(OUT, exist_ok=True)
SC = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def toon(name, base, shade=None, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = Vector(lin(base))
    s = Vector(lin(shade)) if shade else b * 0.55
    em = nt.nodes.new('ShaderNodeEmission')
    if emit:
        em.inputs['Color'].default_value = (*b, 1)
        em.inputs['Strength'].default_value = emit
    else:
        df = nt.nodes.new('ShaderNodeBsdfDiffuse')
        s2r = nt.nodes.new('ShaderNodeShaderToRGB')
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.interpolation = 'CONSTANT'
        cr.color_ramp.elements[0].color = (*s, 1)
        cr.color_ramp.elements[1].position = 0.3
        cr.color_ramp.elements[1].color = (*b, 1)
        e3 = cr.color_ramp.elements.new(0.8)
        e3.color = (*(b * 1.15), 1)
        nt.links.new(df.outputs[0], s2r.inputs[0])
        nt.links.new(s2r.outputs['Color'], bw.inputs[0])
        nt.links.new(bw.outputs[0], cr.inputs[0])
        nt.links.new(cr.outputs[0], em.inputs['Color'])
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


INK = toon('ink', '#120e14', emit=1.0)
INK.use_backface_culling = True


def ink(o, th=0.012):
    o.data.materials.append(INK)
    md = o.modifiers.new('INK', 'SOLIDIFY')
    md.thickness = th
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_rim = False
    md.material_offset = len(o.data.materials) - 1


def box(name, c, s, mat, parent=None, bev=0.02, rz=0.0, rx=0.0, outline=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    SC.collection.objects.link(o)
    me.materials.append(mat)
    o.location = c
    o.rotation_euler = (rx, 0, rz)
    if bev:
        b = o.modifiers.new('bev', 'BEVEL')
        b.width = bev
        b.segments = 3
    if outline:
        ink(o, 0.012)
    if parent:
        o.parent = parent
    return o


def disc(name, c, rx, rz, mat, y_off=0.0, rot=0.0):
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=1.0)
    bmesh.ops.scale(bm, vec=(rx, rz, 1), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    SC.collection.objects.link(o)
    me.materials.append(mat)
    o.location = c
    o.rotation_euler = (math.pi / 2, rot, 0)
    return o


SKIN = toon('skin', '#ffe1cc', '#e8a98f')
WHITE = toon('white', '#f4f6ff', '#a9b2d6')
EYEW = toon('eyew', '#ffffff', emit=1.0)
BLK = toon('blk', '#16151c', emit=1.0)
HL = toon('hl', '#ffffff', emit=1.6)
BLUSH = toon('blush', '#ff9a9a', emit=0.6)


def face(cx, fz, fy, iris, w=1.0, lash=False):
    # big anime eyes drawn as flat layers on the block face (-y side)
    for sx in (-1, 1):
        ex = cx + sx * 0.105 * w
        disc('ew', (ex, fy - 0.001, fz), 0.062, 0.078, EYEW)
        disc('ir', (ex, fy - 0.002, fz - 0.006), 0.048, 0.064, toon('iris', iris, emit=1.0))
        disc('pu', (ex, fy - 0.003, fz - 0.01), 0.022, 0.032, BLK)
        disc('h1', (ex + 0.018, fy - 0.004, fz + 0.022), 0.014, 0.016, HL)
        disc('h2', (ex - 0.014, fy - 0.004, fz - 0.03), 0.007, 0.008, HL)
        lid = disc('lid', (ex, fy - 0.004, fz + 0.07), 0.07, 0.012, BLK, rot=sx * -0.12)
        if lash:
            disc('lash', (ex + sx * 0.068, fy - 0.004, fz + 0.075), 0.02, 0.006, BLK, rot=sx * 0.5)
        disc('brow', (ex, fy - 0.004, fz + 0.12), 0.05, 0.008, toon('brow', '#3a2a2a', emit=1.0), rot=sx * 0.1)
        disc('bl', (ex + sx * 0.03, fy - 0.003, fz - 0.105), 0.035, 0.014, BLUSH)
    disc('mouth', (cx, fy - 0.003, fz - 0.15), 0.022, 0.009, toon('mouth', '#b8475a', emit=1.0))


def blocky_akira(x0):
    COAT, COAT_S = '#1d1c26', '#0c0b12'
    coat = toon('coat', COAT, COAT_S)
    pants = toon('pants', '#24242e', '#101016')
    tie = toon('tie', '#a3263a', '#5c1220')
    hair = toon('hairA', '#1b1d2b', '#0a0b12')
    shoe = toon('shoe', '#2a1c18', '#120c0a')
    # legs / feet
    for sx in (-1, 1):
        box('leg', (x0 + sx * 0.09, 0, 0.17), (0.15, 0.16, 0.3), pants)
        box('shoe', (x0 + sx * 0.09, -0.02, 0.035), (0.16, 0.22, 0.07), shoe)
    # torso: shirt + coat panels
    box('shirt', (x0, 0, 0.5), (0.34, 0.2, 0.38), WHITE)
    box('tie', (x0, -0.105, 0.52), (0.05, 0.01, 0.26), tie, bev=0.004, outline=False)
    for sx in (-1, 1):
        box('coatF', (x0 + sx * 0.13, -0.01, 0.44), (0.12, 0.23, 0.56), coat)
    box('coatB', (x0, 0.06, 0.44), (0.38, 0.12, 0.56), coat)
    for sx in (-1, 1):
        box('arm', (x0 + sx * 0.25, 0, 0.5), (0.12, 0.14, 0.36), coat, rz=0.0)
        box('hand', (x0 + sx * 0.25, 0, 0.29), (0.1, 0.11, 0.09), SKIN)
    # head
    hz = 0.98
    box('head', (x0, 0, hz), (0.56, 0.5, 0.5), SKIN, bev=0.06)
    face(x0, hz - 0.03, -0.252, '#3fb58a')
    # glasses: two rings
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.085, minor_radius=0.008, location=(x0 + sx * 0.105, -0.262, hz - 0.03), rotation=(math.pi / 2, 0, 0))
        g = bpy.context.active_object
        g.data.materials.append(BLK)
    # hair blocks (messy fringe)
    box('hairTop', (x0, 0.01, hz + 0.27), (0.62, 0.56, 0.12), hair)
    box('hairBack', (x0, 0.17, hz + 0.05), (0.62, 0.2, 0.5), hair)
    for sx in (-1, 1):
        box('hairSide', (x0 + sx * 0.3, 0.03, hz + 0.08), (0.08, 0.5, 0.36), hair)
    for i, (dx, dz, w) in enumerate(((-0.2, 0.16, 0.14), (-0.06, 0.13, 0.16), (0.09, 0.15, 0.15), (0.22, 0.17, 0.12))):
        box('bang', (x0 + dx, -0.25, hz + dz), (w, 0.06, 0.16), hair, rz=0.0, rx=0.15, bev=0.015).rotation_euler.y = (-0.25 + i * 0.17)
    for i in range(5):
        b_ = box('spike', (x0 - 0.22 + i * 0.11, 0.02, hz + 0.34), (0.1, 0.4, 0.12), hair, bev=0.015)
        b_.rotation_euler.y = (-0.4 + i * 0.2)


def blocky_lyra(x0):
    blazer = toon('blazer', '#1f2a4d', '#0f1428')
    skirt = toon('skirt', '#5a4a5e', '#2e2333')
    hair = toon('hairL', '#e6eaf5', '#9aa3c4')
    sock = toon('sock', '#1a1a22', '#0b0b10')
    bow = toon('bow', '#2b5a9e', '#163060')
    for sx in (-1, 1):
        box('leg', (x0 + sx * 0.075, 0, 0.17), (0.12, 0.13, 0.3), SKIN)
        box('sock', (x0 + sx * 0.075, 0, 0.09), (0.13, 0.14, 0.16), sock)
        box('shoe', (x0 + sx * 0.075, -0.02, 0.03), (0.14, 0.2, 0.06), toon('shoeL', '#3a2420', '#1a100e'))
    box('skirt', (x0, 0, 0.33), (0.4, 0.26, 0.16), skirt)
    box('blazer', (x0, 0, 0.53), (0.32, 0.2, 0.3), blazer)
    box('shirtV', (x0, -0.1, 0.6), (0.1, 0.01, 0.14), WHITE, bev=0.004, outline=False)
    box('bow', (x0, -0.112, 0.64), (0.12, 0.02, 0.05), bow, bev=0.01)
    for sx in (-1, 1):
        box('arm', (x0 + sx * 0.21, 0, 0.52), (0.1, 0.12, 0.32), blazer)
        box('hand', (x0 + sx * 0.21, 0, 0.33), (0.085, 0.1, 0.08), SKIN)
    hz = 0.97
    box('head', (x0, 0, hz), (0.54, 0.48, 0.5), SKIN, bev=0.06)
    face(x0, hz - 0.03, -0.242, '#7fb8ff', lash=True)
    # long silver hair: cap + back curtain + side locks + bangs + ahoge
    box('hairTop', (x0, 0.01, hz + 0.27), (0.6, 0.54, 0.12), hair)
    box('hairBack', (x0, 0.18, hz - 0.22), (0.62, 0.16, 1.0), hair)
    for sx in (-1, 1):
        box('lock', (x0 + sx * 0.3, -0.05, hz - 0.18), (0.08, 0.2, 0.9), hair)
    for i, dx in enumerate((-0.19, -0.065, 0.065, 0.19)):
        b_ = box('bang', (x0 + dx, -0.245, hz + 0.15), (0.14, 0.06, 0.18 if i in (1, 2) else 0.24), hair, bev=0.015)
        b_.location.z -= 0.03 if i in (0, 3) else 0.0
    a = box('ahoge', (x0 + 0.03, 0.0, hz + 0.4), (0.04, 0.04, 0.16), hair, bev=0.01)
    a.rotation_euler.y = 0.5


# ------------------------------------------------------------------ VRoid chibi
def vroid_chibi(name, x0, rot=0.0):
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
    for o in objs:
        SC.collection.objects.link(o)
    arm = next(o for o in objs if o.type == 'ARMATURE')
    if name == 'akira':
        hm = toon('akhair', '#262a3d', '#0c0d16')
        for o in objs:
            if o.type == 'MESH':
                for s_ in o.material_slots:
                    if s_.material and 'hair' in s_.material.name.lower():
                        s_.material = hm
    P = arm.pose.bones
    sc = {'J_Bip_C_Head': 1.5,
          'J_Bip_L_UpperLeg': 0.72, 'J_Bip_R_UpperLeg': 0.72,
          'J_Bip_L_UpperArm': 0.82, 'J_Bip_R_UpperArm': 0.82}
    for bn, s in sc.items():
        if bn in P:
            P[bn].scale = (s, s, s)
    # undo inherited scale on the leg children so feet are not tiny
    for bn in ('J_Bip_L_Foot', 'J_Bip_R_Foot'):
        if bn in P:
            P[bn].scale = (1.2, 1.2, 1.2)
    bpy.context.view_layer.update()
    meshes = [o for o in objs if o.type == 'MESH']
    dg = bpy.context.evaluated_depsgraph_get()
    lo = 1e9
    for o in meshes:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            lo = min(lo, (ev.matrix_world @ v.co).z)
        ev.to_mesh_clear()
    piv.location = (x0, 0, piv.location.z - lo)
    piv.rotation_euler.z += rot
    return piv


blocky_akira(-2.35)
blocky_lyra(-1.55)
vroid_chibi('akira', 0.95, 0.2)
vroid_chibi('lyra', 1.75, -0.2)

# ------------------------------------------------------------------ stage + render
for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        SC.render.engine = e
        break
    except Exception:
        pass
SC.view_settings.view_transform = 'Standard'
SC.eevee.taa_render_samples = 32
W = bpy.data.worlds.new('W')
SC.world = W
W.use_nodes = True
W.node_tree.nodes['Background'].inputs['Color'].default_value = (*lin('#dfe4f0'), 1)
W.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sd = bpy.data.lights.new('sun', 'SUN')
sd.energy = 2.6
sun = bpy.data.objects.new('sun', sd)
sun.rotation_euler = (math.radians(50), math.radians(12), math.radians(-28))
SC.collection.objects.link(sun)
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30)
me = bpy.data.meshes.new('floor')
bm.to_mesh(me)
fl = bpy.data.objects.new('floor', me)
me.materials.append(toon('floor', '#cfd6e6', '#aab3c9'))
SC.collection.objects.link(fl)
cd = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cd)
SC.collection.objects.link(cam)
SC.camera = cam


def shot(path, loc, tgt, lens, rx=1920, ry=1080):
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cd.lens = lens
    SC.render.resolution_x, SC.render.resolution_y = rx, ry
    SC.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('WROTE', path)


shot(os.path.join(OUT, 'style_A_blocky.png'), (-1.95, -3.2, 0.85), (-1.95, 0, 0.62), 50, 1280, 1080)
shot(os.path.join(OUT, 'style_B_vroid_chibi.png'), (1.35, -3.6, 0.95), (1.35, 0, 0.62), 50, 1280, 1080)
shot(os.path.join(OUT, 'style_A_face.png'), (-2.15, -1.7, 1.0), (-2.0, 0, 0.94), 70, 1280, 1080)
shot(os.path.join(OUT, 'style_B_face.png'), (1.2, -2.0, 1.0), (1.35, 0, 0.9), 70, 1280, 1080)
print('STYLE_DONE')
