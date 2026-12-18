# ZERO mikolab: 3D toon inserts rendered in Blender EEVEE (GPU), transparent PNGs 1920x1080.
# Run: blender -b --factory-startup -noaudio -P zero_assets.py -- [out_dir] [only,names]
import bpy, math, os, sys
from mathutils import Vector, Quaternion, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/content/zero_assets'
ONLY = set(argv[1].split(',')) if len(argv) > 1 and argv[1] else None
os.makedirs(OUT, exist_ok=True)
INK = '#1E1A2C'


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


_mats = {}
def toon(hexcol, shade=0.6, glow=0.0, dark=None):
    key = (hexcol, shade, glow, dark)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new('t' + hexcol); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse')
    s = nt.nodes.new('ShaderNodeShaderToRGB'); r = nt.nodes.new('ShaderNodeValToRGB'); e = nt.nodes.new('ShaderNodeEmission')
    c = lin(hexcol); cr = r.color_ramp; cr.interpolation = 'CONSTANT'
    dk = lin(dark) if dark else [x * shade for x in c]
    cr.elements[0].position = 0.0; cr.elements[0].color = (*dk, 1)
    mid = cr.elements.new(0.07); mid.color = (*[(a + b) / 2 for a, b in zip(dk, c)], 1)
    cr.elements[-1].position = 0.24; cr.elements[-1].color = (*c, 1)
    nt.links.new(d.outputs[0], s.inputs[0]); nt.links.new(s.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.0 + glow
    nt.links.new(e.outputs[0], out.inputs[0])
    _mats[key] = m; return m


def ink_mat():
    if 'ink' in _mats: return _mats['ink']
    m = bpy.data.materials.new('ink'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*lin(INK), 1); nt.links.new(e.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    _mats['ink'] = m; return m


def finish(ob, col, line=0.006, shade=0.6, glow=0.0, dark=None):
    """toon material + inverted-hull outline"""
    ob.data.materials.clear(); ob.data.materials.append(toon(col, shade, glow, dark)); ob.data.materials.append(ink_mat())
    for p in ob.data.polygons: p.use_smooth = True
    if line > 0:
        m = ob.modifiers.new('ol', 'SOLIDIFY'); m.thickness = line; m.offset = 1.0
        m.use_flip_normals = True; m.use_rim = False; m.material_offset = 1
    return ob


def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob


_mb = [0]
def meta(elems, col, line=0.006, res=0.004, thr=0.2, dark=None):
    """elems: (kind, co, radius, size, quat). Converted to a mesh so it can carry an outline."""
    _mb[0] += 1; name = 'MB%03d' % _mb[0]
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = thr
    ob = link(bpy.data.objects.new(name, mb))
    for kind, co, r, size, q in elems:
        e = mb.elements.new(type=kind); e.co = co; e.radius = r
        if kind == 'CAPSULE': e.size_x = size
        if kind == 'ELLIPSOID': e.size_x, e.size_y, e.size_z = size
        if q is not None: e.rotation = q
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    mo = link(bpy.data.objects.new(name + 'm', me)); bpy.data.objects.remove(ob)
    return finish(mo, col, line, dark=dark)


def cap(a, b, rad):
    """capsule element between points a and b with visible radius rad (threshold 0.2)"""
    a, b = Vector(a), Vector(b); d = b - a; q = Vector((1, 0, 0)).rotation_difference(d.normalized())
    return ('CAPSULE', (a + b) / 2, rad / 0.73, d.length / 2, q)


def ball(c, rad): return ('BALL', c, rad / 0.73, None, None)
def ell(c, rad, sx, sy, sz): return ('ELLIPSOID', c, rad / 0.73, (sx, sy, sz), None)


def box(loc, size, col, rot=(0, 0, 0), line=0.01, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot); ob = bpy.context.object
    ob.scale = (size[0] / 2, size[1] / 2, size[2] / 2); bpy.ops.object.transform_apply(scale=True)
    if bevel:
        m = ob.modifiers.new('bv', 'BEVEL'); m.width = bevel; m.segments = 2
    finish(ob, col, line)
    for p in ob.data.polygons: p.use_smooth = False
    return ob


def cyl(loc, r, depth, col, rot=(0, 0, 0), line=0.008, verts=24, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.object; finish(ob, col, line)
    for p in ob.data.polygons: p.use_smooth = len(p.vertices) == 4
    return ob


def rod(a, b, r, col, line=0.008):
    a, b = Vector(a), Vector(b); d = b - a
    ob = cyl((a + b) / 2, r, d.length, col, line=line)
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return ob


def torus(loc, R, r, col, rot=(0, 0, 0), line=0.006, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=R, minor_radius=r, major_segments=40, minor_segments=12)
    ob = bpy.context.object; ob.scale = scale; bpy.ops.object.transform_apply(scale=True); return finish(ob, col, line)


def disc(loc, r, col, scale=(1, 1, 1), line=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=r, fill_type='NGON', location=loc, rotation=rot)
    ob = bpy.context.object; ob.scale = scale; bpy.ops.object.transform_apply(scale=True); return finish(ob, col, line)


def ground(z, col, size=60):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z)); ob = bpy.context.object; finish(ob, col, 0)
    for p in ob.data.polygons: p.use_smooth = False
    return ob


def reset(cam_loc, look, lens, sun=(50, 0, 30), strength=3.2):
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear()
    sc = bpy.context.scene
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in ids else 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.filter_size = 1.2
    try: sc.eevee.taa_render_samples = 32
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.02, 0.03, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.3
    cd = bpy.data.cameras.new('cam'); cd.lens = lens; cam = link(bpy.data.objects.new('cam', cd)); cam.location = cam_loc
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (Vector(look) - Vector(cam_loc)).to_track_quat('-Z', 'Y'); sc.camera = cam
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = strength * 2.6; ld.angle = math.radians(3)
    s = link(bpy.data.objects.new('sun', ld)); s.rotation_euler = Euler([math.radians(a) for a in sun])
    return sc


def render(name):
    p = os.path.join(OUT, name + '.png'); bpy.context.scene.render.filepath = p
    bpy.ops.render.render(write_still=True); print('WROTE', p, flush=True)


# ------------------------------------------------------------------ hands
SKIN, SLEEVE, FROST = '#F4E0CC', '#1E1C26', '#E8F4FF'


def hand(cx, side, fist, frost):
    """side=+1: hand on screen right, thumb toward screen centre (-x). palm faces -y (camera)."""
    s = side; X = lambda x: cx + s * x
    el = [ell((X(0), 0, 0.02), 0.05, 1.0, 0.42, 1.12), ball((X(0.0), 0, -0.035), 0.035), cap((X(0), 0, -0.04), (X(0), 0.0, -0.12), 0.03)]
    xs = [-0.031, -0.010, 0.011, 0.031]; L = [0.055, 0.064, 0.06, 0.047]
    if not fist:
        for i, x in enumerate(xs):
            tilt = (i - 1.5) * 0.012
            el.append(cap((X(x), 0, 0.07), (X(x + tilt * 4.5), -0.004, 0.07 + L[i]), 0.0118 - abs(i - 1.5) * 0.0004))
        el.append(cap((X(-0.042), -0.004, -0.005), (X(-0.078), -0.016, 0.032), 0.0145))
    else:
        for i, x in enumerate(xs):
            el.append(ball((X(x), -0.006, 0.075), 0.0145))
            el.append(cap((X(x), -0.022, 0.07), (X(x), -0.036, 0.022), 0.0135))
        el.append(cap((X(-0.05), -0.03, 0.005), (X(0.0), -0.045, 0.028), 0.0135))
    meta(el, SKIN, line=0.0042)
    rod((X(0), 0.01, -0.105), (X(0), 0.02, -0.42), 0.046, SLEEVE, line=0.004)
    torus((X(0), 0.012, -0.11), 0.046, 0.009, '#2E2A3A', line=0.003)
    if frost and not fist:
        for (x, z, a) in [(-0.02, 0.03, 20), (0.018, 0.045, -30), (0.0, 0.0, 60), (0.028, -0.005, 10), (-0.028, -0.01, -45), (-0.005, 0.105, 0)]:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.009, location=(X(x), -0.026, z))
            ob = bpy.context.object; ob.scale = (0.6, 0.35, 1.5); ob.rotation_euler = (0, math.radians(a * s), 0)
            finish(ob, FROST, line=0.0018, shade=0.8, glow=0.4)
            for p in ob.data.polygons: p.use_smooth = False
        # thin pale lines across the palm: the cold biting in
        for (x0, z0, x1, z1) in [(-0.03, 0.05, 0.025, 0.035), (-0.02, -0.015, 0.03, 0.0)]:
            rod((X(x0), -0.034, z0), (X(x1), -0.034, z1), 0.0018, '#C8D8EC', line=0)


# ------------------------------------------------------------------ cart with an iron cage
WOOD, WOOD2, WHEEL, IRON, BONE, DIRT = '#7A5A3A', '#6A4C30', '#5A4030', '#5A5E68', '#ECE6D6', '#2A2E24'


def wheel(loc, r=0.38):
    torus(loc, r, 0.045, WHEEL, rot=(math.radians(90), 0, 0), line=0.01)
    cyl(loc, 0.07, 0.12, '#3A2A20', rot=(math.radians(90), 0, 0), line=0.008)
    for k in range(8):
        a = k * math.pi / 4; e = Vector(loc) + Vector((math.cos(a) * r, 0, math.sin(a) * r))
        rod(loc, e, 0.022, WHEEL, line=0.006)


def cart_body(parent_tf):
    """builds the cart around the origin (wheels on the ground at z=0), returns objects"""
    before = set(bpy.context.scene.objects); obs = []
    for k, z in enumerate([0.55, 0.7, 0.85]):
        obs.append(box((0, -0.45, z), (1.7, 0.06, 0.14), WOOD if k % 2 == 0 else WOOD2, line=0.012))
        obs.append(box((0, 0.45, z), (1.7, 0.06, 0.14), WOOD2, line=0.012))
        obs.append(box((0.85, 0, z), (0.06, 0.96, 0.14), WOOD, line=0.012)); obs.append(box((-0.85, 0, z), (0.06, 0.96, 0.14), WOOD2, line=0.012))
    obs.append(box((0, 0, 0.48), (1.74, 0.96, 0.06), WOOD2, line=0.012))
    for x in (-0.6, 0.0, 0.6):
        obs.append(box((x, -0.485, 0.7), (0.08, 0.03, 0.46), '#4A3626', line=0.01))
    for x in [-0.75 + i * 0.3 for i in range(6)]:
        for y in (-0.42, 0.42):
            obs.append(rod((x, y, 0.92), (x, y, 1.62), 0.025, IRON, line=0.008))
    for y in (-0.42, 0.42):
        obs.append(rod((-0.8, y, 1.6), (0.8, y, 1.6), 0.03, IRON, line=0.008))
    for x in (-0.8, 0.8):
        obs.append(rod((x, -0.42, 1.6), (x, 0.42, 1.6), 0.03, IRON, line=0.008))
    obs.append(rod((0.85, -0.3, 0.5), (1.9, -0.3, 0.32), 0.035, WOOD, line=0.01))
    obs.append(rod((0.85, 0.3, 0.5), (1.9, 0.3, 0.32), 0.035, WOOD, line=0.01))
    wheel((-0.45, -0.56, 0.38)); wheel((-0.45, 0.56, 0.38))
    bpy.context.view_layer.update()
    obs = [o for o in bpy.context.scene.objects if o not in before]
    for o in obs:
        o.matrix_world = parent_tf @ o.matrix_world
    return obs


def bony_hand(base, up=1.0, spread=0.0, s=1.0, arm=0.3):
    bx, by, bz = 0.0, 0.0, 0.0
    el = [cap((bx, by, bz - arm * s), (bx, by, bz + 0.05 * s), 0.025 * s), ball((bx, by, bz + 0.08 * s), 0.04 * s)]
    for i in range(4):
        x = bx + (i - 1.5) * 0.032 * s
        el.append(cap((x, by, bz + 0.1 * s), (x + (i - 1.5) * (0.02 + spread) * s, by - 0.02 * s, bz + (0.24 - abs(i - 1.5) * 0.02) * s * up), 0.011 * s))
    el.append(cap((bx - 0.05 * s, by, bz + 0.07 * s), (bx - 0.11 * s, by - 0.02 * s, bz + 0.16 * s), 0.011 * s))
    ob = meta(el, BONE, line=0.006 * s, res=0.006 * s); ob.location = base; return ob


def mound(loc, r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=24, ring_count=12)
    ob = bpy.context.object; ob.scale = (1.4, 1.0, 0.32); bpy.ops.object.transform_apply(scale=True)
    finish(ob, '#3A3428', 0.01)


def cart(flipped, name):
    reset((2.7, -3.3, 1.35), (0.15, 0, 0.7), 35, sun=(52, 0, 35), strength=3.2)
    ground(0, DIRT)
    from mathutils import Matrix
    if not flipped:
        cart_body(Matrix.Identity(4))
    else:
        tf = Matrix.Translation((0.1, 0.1, 1.78)) @ Matrix.Rotation(math.radians(172), 4, 'X') @ Matrix.Rotation(math.radians(8), 4, 'Y')
        cart_body(tf)
        for (x, y, r, ang) in [(-1.3, -1.1, 0.24, 30), (1.0, -1.25, 0.2, -20), (1.7, 0.4, 0.22, 10), (-1.6, 0.6, 0.2, -35), (0.2, -1.4, 0.2, 0)]:
            mound((x, y, 0.0), r)
            h = bony_hand((x, y, 0.05), up=1.0, s=1.6); h.rotation_euler = (math.radians(-12), math.radians(ang * 0.5), 0)
        for (x, y, a) in [(-0.9, -1.0, 30), (1.3, -0.9, -50), (0.6, -1.3, 80)]:
            rod((x, y, 0.03), (x + 0.3 * math.cos(math.radians(a)), y + 0.3 * math.sin(math.radians(a)), 0.03), 0.022, BONE, line=0.006)
    render(name)


# ------------------------------------------------------------------ iron bars snapped like breadsticks
def bars(snapped, name):
    reset((0, -4.3, 1.05), (0, 0, 1.05), 40, sun=(55, 0, -30), strength=3.2)
    rod((-1.5, 0.05, 0.12), (1.5, 0.05, 0.12), 0.065, IRON, line=0.012); rod((-1.5, 0.05, 1.98), (1.5, 0.05, 1.98), 0.065, IRON, line=0.012)
    for x in (-0.9, 0.0, 0.9):
        if not snapped:
            rod((x, 0, 0.12), (x, 0, 1.98), 0.065, IRON, line=0.012)
        else:
            top = Vector((x - 0.28, -0.12, 1.06)); bot = Vector((x + 0.3, -0.14, 0.95))
            rod((x, 0, 1.98), top, 0.065, IRON, line=0.012); rod((x, 0, 0.12), bot, 0.065, IRON, line=0.012)
            for p, d in ((top, Vector((x - 0.28, -0.12, 1.06)) - Vector((x, 0, 1.98))), (bot, Vector((x + 0.3, -0.14, 0.95)) - Vector((x, 0, 0.12)))):
                bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.05, radius2=0.012, depth=0.07, location=p + d.normalized() * 0.03)
                ob = bpy.context.object; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
                finish(ob, '#8A8E98', 0.006)
            for p in (top, bot):
                for k in range(5):
                    a = k * 1.25
                    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=0, radius=0.025, location=p + Vector((math.cos(a) * 0.12, -0.08, math.sin(a) * 0.12)))
                    finish(bpy.context.object, '#FFE8A0', 0.0, shade=1.0, glow=1.5)
            # bony hands gripping both halves
            h = bony_hand((x - 0.2, -0.1, 1.2), up=0.8, spread=0.01, s=1.1, arm=0.12); h.rotation_euler = (math.radians(-30), math.radians(-50), 0)
            h = bony_hand((x + 0.22, -0.12, 0.78), up=0.8, spread=0.01, s=1.1, arm=0.12); h.rotation_euler = (math.radians(-30), math.radians(130), 0)
    render(name)


# ------------------------------------------------------------------ Sable's empty boots in the mud
def boot(x, tilt, turn):
    parts = [cyl((0, 0, 0.29), 0.083, 0.40, '#24243A', line=0.005, r2=0.09)]
    parts.append(meta([ell((0, -0.07, 0.05), 0.06, 0.95, 2.1, 0.8), ball((0, 0.03, 0.06), 0.072), cap((0, -0.02, 0.05), (0, 0.0, 0.14), 0.075)], '#24243A', line=0.005))
    parts.append(torus((0, 0, 0.47), 0.092, 0.017, '#D8AC3C', line=0.004))
    parts.append(disc((0, 0, 0.4905), 0.078, '#0B0B14'))
    parts.append(torus((0, 0, 0.17), 0.086, 0.008, '#3A3A54', line=0.003))
    parts.append(cyl((0, 0.02, 0.012), 0.07, 0.03, '#16161F', line=0.004))
    bpy.ops.object.empty_add(location=(x, 0, -0.05)); e = bpy.context.object; e.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
    for p in parts: p.parent = e
    return e


def boots(name):
    reset((0.05, -1.55, 0.55), (0, 0, 0.24), 50, sun=(50, 0, -35), strength=3.2)
    ground(0, '#3A2E22')
    boot(-0.14, -4, 12); boot(0.15, 7, -18)
    for x in (-0.14, 0.15):
        torus((x, 0, 0.0), 0.1, 0.022, '#2A2018', line=0.004, scale=(1.15, 1.0, 0.5))
    for (x, y, r) in [(-0.5, 0.3, 0.16), (0.45, -0.2, 0.11), (0.6, 0.5, 0.2), (-0.35, -0.35, 0.08)]:
        disc((x, y, 0.004), r, '#4A5068', scale=(1.6, 1.0, 1.0))
    render(name)


# ------------------------------------------------------------------ arc 16: the masters' skeleton armies, real ranks with depth
def soldier(loc, yaw, tabard, stride, seed):
    import random
    rnd = random.Random(seed); ph = stride * (1 if seed % 2 else -1)
    el = [ball((0, 0, 1.6), 0.12), ball((0, -0.035, 1.5), 0.075), cap((0, 0, 0.95), (0, 0, 1.45), 0.028),
          ell((0, 0, 1.25), 0.13, 1.0, 0.72, 1.15), ell((0, 0, 0.95), 0.09, 1.25, 0.7, 0.6)]
    for sd in (-1, 1):
        sh = (sd * 0.17, 0, 1.38); el.append(ball(sh, 0.045))
        el.append(cap(sh, (sd * 0.22, -0.05 - 0.12 * ph * sd, 1.1), 0.024))
        el.append(cap((sd * 0.22, -0.05 - 0.12 * ph * sd, 1.1), (sd * 0.2, -0.22, 1.02), 0.022))
        hip = (sd * 0.08, 0, 0.92); kn = (sd * 0.09, -0.18 * ph * sd, 0.5); ft = (sd * 0.09, -0.28 * ph * sd + 0.02, 0.07)
        el += [cap(hip, kn, 0.028), cap(kn, ft, 0.025), ell((ft[0], ft[1] - 0.06, 0.04), 0.045, 0.8, 1.7, 0.6)]
    parts = [meta(el, BONE, line=0.012, res=0.014)]
    for sd in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.028, location=(sd * 0.045, -0.105, 1.61), segments=12, ring_count=8)
        parts.append(finish(bpy.context.object, '#14101C', 0, shade=1.0))
    parts.append(box((0, -0.01, 1.12), (0.34, 0.26, 0.42), tabard, line=0.012))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, location=(0, 0.01, 1.66), segments=24, ring_count=12)
    hm = bpy.context.object; hm.scale = (1.05, 1.05, 0.72); bpy.ops.object.transform_apply(scale=True); parts.append(finish(hm, '#8A8E98', 0.01))
    parts.append(torus((0, 0.01, 1.63), 0.15, 0.018, '#6A6E78', line=0.006))
    parts.append(rod((0.2, -0.22, 0.2), (0.24, -0.3, 2.3), 0.018, '#5A3A24', line=0.008))
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.045, depth=0.18, location=(0.245, -0.305, 2.38)); parts.append(finish(bpy.context.object, '#B8BCC6', 0.008))
    parts.append(cyl((-0.24, -0.2, 1.1), 0.2, 0.04, '#8A6A44', rot=(math.radians(90), 0, 0), line=0.01, verts=32))
    parts.append(cyl((-0.24, -0.225, 1.1), 0.06, 0.03, '#8A8E98', rot=(math.radians(90), 0, 0), line=0.006, verts=16))
    bpy.ops.object.empty_add(location=loc); e = bpy.context.object; e.rotation_euler = (math.radians(rnd.uniform(-4, 6)), 0, math.radians(yaw + rnd.uniform(-8, 8)))
    for q in parts: q.parent = e
    return e


def army(turned, name):
    import random
    reset((2.2, -6.2, 0.95), (0.3, 2.0, 1.35), 30, sun=(50, 0, 40), strength=3.2)
    ground(0, '#3A3034')
    rnd = random.Random(7)
    for r in range(5):
        for f in range(11):
            x = -5.2 + f * 1.0 + rnd.uniform(-0.25, 0.25) + (0.5 if r % 2 else 0); y = r * 1.15 + rnd.uniform(-0.2, 0.2)
            tab = '#A8202C' if (f + r) % 2 == 0 else '#22305A'
            soldier((x, y, 0), (-62 if turned else 62), tab, 0.0 if turned else 0.8, r * 31 + f)
    for (x, y, col) in [(6.4, 3.5, '#A8202C'), (7.6, 5.0, '#22305A')]:
        rod((x, y, 0), (x + (0.9 if turned else 0), y, 3.2 - (0.8 if turned else 0)), 0.05, '#5A3A24', line=0.015)
        bx = box((x + 0.6 + (0.9 if turned else 0), y, 2.7 - (0.8 if turned else 0)), (1.1, 0.05, 1.0), col, line=0.015)
        if turned: bx.rotation_euler = (0, math.radians(35), 0)
    render(name)


# ------------------------------------------------------------------ Akira's palms, POV: cupped hands full of lantern glass ("It bites")
KSKIN, KSHADE, ROBE = '#FFF2E8', '#E2CFCB', '#1E1C26'


def kid_hand(cx, side, fist):
    """side=-1 left hand (screen left), +1 right. palm up (+z), fingers toward +y, thumb on the outer side."""
    s = side; X = lambda x: cx + s * x
    el = [ell((X(0), 0, 0), 0.041, 1.0, 1.12, 0.45), ball((X(0.004), -0.03, 0.004), 0.035), ball((X(0.022), -0.018, 0.006), 0.027),
          ball((X(-0.016), 0.03, 0.004), 0.02), cap((X(0), -0.05, -0.004), (X(0), -0.11, -0.022), 0.028)]
    xs = [0.027, 0.009, -0.009, -0.025]; fl = [0.95, 1.0, 0.96, 0.78]
    for i, x in enumerate(xs):
        k = fl[i]; rr = [0.0105, 0.0098, 0.009, 0.0078]
        if not fist:
            pts = [Vector((X(x), 0.044, 0.006))]; ang = 0.12 + i * 0.02
            for j, L in enumerate((0.026, 0.018, 0.015)):
                ang += 0.32; d = Vector((s * (x * 0.18), math.cos(ang), math.sin(ang))).normalized()
                pts.append(pts[-1] + d * L * k)
        else:
            pts = [Vector((X(x), 0.044, 0.006)), Vector((X(x), 0.062, 0.024)), Vector((X(x * 0.95), 0.05, 0.045)), Vector((X(x * 0.9), 0.03, 0.046))]
        for j in range(3):
            el.append(cap(tuple(pts[j]), tuple(pts[j + 1]), (rr[j] + rr[j + 1]) / 2 * (1.08 if fist else 1.0)))
            el.append(ball(tuple(pts[j + 1]), rr[j + 1] * (1.1 if fist else 1.0)))
    if not fist:
        a, b, c = (X(0.036), -0.012, 0.004), (X(0.058), 0.01, 0.016), (X(0.066), 0.032, 0.026)
    else:
        a, b, c = (X(0.036), -0.012, 0.006), (X(0.03), 0.018, 0.04), (X(0.006), 0.03, 0.05)
    el += [cap(a, b, 0.0125), ball(b, 0.0115), cap(b, c, 0.0108)]
    meta(el, KSKIN, line=0.0026, res=0.0024, dark=KSHADE)
    rod((X(0), -0.098, -0.02), (X(0.004), -0.3, -0.08), 0.042, ROBE, line=0.003)
    torus((X(0), -0.104, -0.021), 0.043, 0.0065, '#A8202C', rot=(math.radians(75), 0, 0), line=0.0022)


def glass(seed, n, area, fist):
    import random
    rnd = random.Random(seed)
    (x0, x1, y0, y1, z) = area
    for i in range(n):
        x = rnd.uniform(x0, x1); y = rnd.uniform(y0, y1); L = rnd.uniform(0.012, 0.026)
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=L * 0.45, radius2=0.0, depth=L, location=(x, y, z + rnd.uniform(0, 0.006)))
        ob = bpy.context.object; ob.scale = (1.0, 0.18, 1.0)
        ob.rotation_euler = (math.radians(rnd.uniform(60, 110)), math.radians(rnd.uniform(-40, 40)), math.radians(rnd.uniform(0, 360)))
        bpy.ops.object.transform_apply(scale=True); finish(ob, '#D6ECFF', line=0.0012, shade=0.75, glow=0.35, dark='#8FB0D8')
        for p in ob.data.polygons: p.use_smooth = False
        if rnd.random() < 0.5:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.0022, location=(x, y - 0.002, z + 0.012))
            finish(bpy.context.object, '#FFFFFF', 0.0, shade=1.0, glow=2.0)


def palms(fist, name):
    reset((0, -0.36, 0.27), (0, 0.015, -0.005), 35, sun=(35, 0, 20), strength=3.4)
    ground(-0.11, '#2A2620')
    for (x, y, r) in [(-0.2, 0.2, 0.02), (0.22, 0.12, 0.015), (0.12, 0.3, 0.025), (-0.15, 0.35, 0.018)]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, -0.108)); o = bpy.context.object; o.scale = (1.3, 1.0, 0.5)
        finish(o, '#4A443A', 0.002)
    kid_hand(-0.047, -1, fist); kid_hand(0.047, 1, fist)
    if not fist:
        glass(3, 12, (-0.07, 0.07, -0.02, 0.05, 0.02), False)
        rod((-0.02, 0.0, 0.03), (0.035, 0.03, 0.034), 0.0028, '#5A5E68', line=0.0012)
        rod((0.035, 0.03, 0.034), (0.05, 0.005, 0.028), 0.0028, '#5A5E68', line=0.0012)
        for (x0, y0, x1, y1) in [(-0.06, -0.01, -0.035, 0.012), (0.03, -0.022, 0.058, -0.004), (-0.03, 0.025, -0.012, 0.04)]:
            rod((x0, y0, 0.0205), (x1, y1, 0.0205), 0.0009, '#E07A84', line=0)
    else:
        for (x, y, a) in [(-0.06, 0.06, 30), (0.03, 0.065, -20), (0.065, 0.02, 60), (-0.015, 0.07, 5)]:
            bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.006, depth=0.02, location=(x, y, 0.045)); ob = bpy.context.object
            ob.scale = (1, 0.2, 1); ob.rotation_euler = (math.radians(-60), math.radians(a), 0); bpy.ops.object.transform_apply(scale=True)
            finish(ob, '#D6ECFF', line=0.0012, shade=0.75, glow=0.35, dark='#8FB0D8')
    render(name)


JOBS = [('palms_open', lambda: palms(False, 'palms_open')), ('palms_fist', lambda: palms(True, 'palms_fist')),
        ('cart_up', lambda: cart(False, 'cart_up')), ('cart_flipped', lambda: cart(True, 'cart_flipped')),
        ('bars_whole', lambda: bars(False, 'bars_whole')), ('bars_snapped', lambda: bars(True, 'bars_snapped')),
        ('boots', lambda: boots('boots')),
        ('army_charge', lambda: army(False, 'army_charge')), ('army_turned', lambda: army(True, 'army_turned'))]
for n, f in JOBS:
    if ONLY and n not in ONLY: continue
    try: f()
    except Exception as ex:
        import traceback; traceback.print_exc(); print('FAILED', n, ex, flush=True)
print('ASSETS_DONE', flush=True)
