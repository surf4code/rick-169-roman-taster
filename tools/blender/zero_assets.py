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


def bony_hand(base, up=1.0, spread=0.0, s=1.0, arm=0.3, col=None):
    bx, by, bz = 0.0, 0.0, 0.0
    el = [cap((bx, by, bz - arm * s), (bx, by, bz + 0.05 * s), 0.025 * s), ball((bx, by, bz + 0.08 * s), 0.04 * s)]
    for i in range(4):
        x = bx + (i - 1.5) * 0.032 * s
        el.append(cap((x, by, bz + 0.1 * s), (x + (i - 1.5) * (0.02 + spread) * s, by - 0.02 * s, bz + (0.24 - abs(i - 1.5) * 0.02) * s * up), 0.011 * s))
    el.append(cap((bx - 0.05 * s, by, bz + 0.07 * s), (bx - 0.11 * s, by - 0.02 * s, bz + 0.16 * s), 0.011 * s))
    ob = meta(el, col or BONE, line=0.006 * s, res=0.006 * s); ob.location = base; return ob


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
            pts = [Vector((X(x), 0.044, 0.006)), Vector((X(x), 0.06, 0.026)), Vector((X(x * 0.95), 0.045, 0.04)), Vector((X(x * 0.9), 0.03, 0.03))]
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
    rod((X(0), -0.1, -0.0205), (X(0.0008), -0.118, -0.026), 0.0445, '#A8202C', line=0)


def glass(seed, n, area, fist):
    import random
    rnd = random.Random(seed)
    (x0, x1, y0, y1, z) = area
    for i in range(n):
        x = rnd.uniform(x0, x1); y = rnd.uniform(y0, y1); L = rnd.uniform(0.016, 0.032)
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=L * 0.45, radius2=0.0, depth=L, location=(x, y, z + rnd.uniform(0, 0.006)))
        ob = bpy.context.object; ob.scale = (1.0, 0.18, 1.0)
        ob.rotation_euler = (math.radians(rnd.uniform(60, 110)), math.radians(rnd.uniform(-40, 40)), math.radians(rnd.uniform(0, 360)))
        bpy.ops.object.transform_apply(scale=True); finish(ob, '#D6ECFF', line=0.0012, shade=0.75, glow=0.35, dark='#8FB0D8')
        for p in ob.data.polygons: p.use_smooth = False
        if rnd.random() < 0.5:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.0022, location=(x, y - 0.002, z + 0.012))
            finish(bpy.context.object, '#FFFFFF', 0.0, shade=1.0, glow=2.0)


def palms(fist, name):
    reset((0, -0.3, 0.215), (0, 0.035, -0.01), 35, sun=(35, 0, 20), strength=3.4)
    ground(-0.11, '#2A2620')
    for (x, y, r) in [(-0.2, 0.2, 0.02), (0.22, 0.12, 0.015), (0.12, 0.3, 0.025), (-0.15, 0.35, 0.018)]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, -0.108)); o = bpy.context.object; o.scale = (1.3, 1.0, 0.5)
        finish(o, '#4A443A', 0.002)
    kid_hand(-0.047, -1, fist); kid_hand(0.047, 1, fist)
    if not fist:
        glass(3, 16, (-0.075, 0.075, -0.025, 0.035, 0.018), False)
        for (x0, y0, x1, y1) in [(-0.06, -0.01, -0.035, 0.012), (0.03, -0.022, 0.058, -0.004), (-0.03, 0.025, -0.012, 0.04)]:
            rod((x0, y0, 0.0205), (x1, y1, 0.0205), 0.0009, '#E07A84', line=0)
    else:
        for (x, y, a) in [(-0.06, 0.06, 30), (0.03, 0.065, -20), (0.065, 0.02, 60), (-0.015, 0.07, 5)]:
            bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.006, depth=0.02, location=(x, y, 0.045)); ob = bpy.context.object
            ob.scale = (1, 0.2, 1); ob.rotation_euler = (math.radians(-60), math.radians(a), 0); bpy.ops.object.transform_apply(scale=True)
            finish(ob, '#D6ECFF', line=0.0012, shade=0.75, glow=0.35, dark='#8FB0D8')
    render(name)


# ------------------------------------------------------------------ arcs 16-18: the Hollow King, the Hollows, the graves
from mathutils import Matrix
KROBE, KROBE_D, KBONE, KBONE_D, KCLAW = '#3A2E44', '#17121C', '#5A4E5C', '#231C26', '#B8B0A4'
CHAIN, EYE, STONE, STONE_D, EARTH = '#D02434', '#FF8A2A', '#9AA2AE', '#626A78', '#3A3028'


def new_objs(before):
    bpy.context.view_layer.update(); return [o for o in bpy.context.scene.objects if o not in before]


def hit(ob, origin, d):
    mw = ob.matrix_world; inv = mw.inverted()
    ok, loc, nrm, _ = ob.ray_cast(inv @ Vector(origin), (inv.to_3x3() @ Vector(d)).normalized())
    return (mw @ loc, (mw.to_3x3() @ nrm).normalized()) if ok else (None, None)


def chain_link(p, tangent, normal, odd, R=0.085, r=0.026, glow=0.6):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=14, minor_segments=6)
    ob = bpy.context.object; ob.scale = (1.55, 1, 1); bpy.ops.object.transform_apply(scale=True)
    x = Vector(tangent).normalized(); z = Vector(normal) - x * Vector(normal).dot(x)
    if z.length < 1e-6: z = x.orthogonal()
    z.normalize()
    if odd: z = x.cross(z)
    y = z.cross(x); M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = Vector(p); ob.matrix_world = M
    return finish(ob, CHAIN, line=0.01, shade=0.55, glow=glow)


def chain_path(pts, normals, step=0.19, glow=0.6):
    """links along a polyline (pts with matching outward normals), resampled every `step`"""
    out, acc = [], 0.0
    for i in range(len(pts) - 1):
        a, b = Vector(pts[i]), Vector(pts[i + 1]); L = (b - a).length
        while acc <= L:
            f = acc / L if L else 0; out.append((a.lerp(b, f), b - a, Vector(normals[i]).lerp(Vector(normals[i + 1]), f))); acc += step
        acc -= L
    return [chain_link(p, t, n, k % 2 == 1, glow=glow) for k, (p, t, n) in enumerate(out)]


def chain_loop(body, z0, amp, ph=0.0, n=72, off=0.075):
    pts, nrm = [], []
    for k in range(n + 1):
        a = 2 * math.pi * k / n; d = Vector((math.cos(a), math.sin(a), 0)); z = z0 + amp * math.sin(a + ph)
        p, _ = hit(body, Vector((0, 0, z)) + d * 6, -d)
        if p is None: continue
        pts.append(p + d * off); nrm.append(d)
    return chain_path(pts, nrm)


def king(chains=True, tilt=6.0, step=0.0):
    """the Hollow King, ~8.6 tall, feet at the origin, facing -y. returns (body objects, chain objects)"""
    before = set(bpy.context.scene.objects)
    robe = meta([cap((0, 0, 0.5), (0, 0, 4.0), 0.85), ell((0, 0, 0.35), 0.9, 1.5, 1.25, 0.45), ell((0, 0, 4.15), 0.8, 1.55, 0.95, 0.72)],
                KROBE, line=0.035, res=0.05, dark=KROBE_D)
    arms = []
    for sd in (-1, 1):
        sh, el_, wr = (sd * 1.05, 0.05, 4.15), (sd * 1.42, -0.2, 2.95), (sd * 1.25, -0.62, 2.05)
        arms += [cap(sh, el_, 0.3), cap(el_, wr, 0.27), ell(wr, 0.3, 1.1, 1.1, 0.7)]
    meta(arms, KROBE, line=0.03, res=0.045, dark=KROBE_D)
    claws = []
    for sd in (-1, 1):
        h = bony_hand((sd * 1.25, -0.7, 1.9), up=1.0, spread=0.012, s=3.2, arm=0.1, col=KCLAW); h.rotation_euler = (math.radians(160), 0, math.radians(-sd * 8))
        claws.append(h)
    # bony feet under the hem (one steps forward)
    for sd in (-1, 1):
        fy = -0.95 - (step if sd < 0 else 0.0); fx = sd * 0.45
        el = [ell((fx, fy + 0.1, 0.1), 0.16, 1.2, 1.0, 0.6)]
        for i in range(4):
            x = fx + (i - 1.5) * 0.11
            el += [cap((x, fy, 0.1), (x + (i - 1.5) * 0.04, fy - 0.55 + abs(i - 1.5) * 0.06, 0.04), 0.055), ball((x + (i - 1.5) * 0.04, fy - 0.57 + abs(i - 1.5) * 0.06, 0.04), 0.06)]
        meta(el, KCLAW, line=0.02, res=0.02)
    # head: hood, a dark face, orange eyes, a crown of black bone. tilts on a neck pivot
    head = set(bpy.context.scene.objects)
    meta([ell((0, 0.05, 5.15), 0.62, 1.0, 1.08, 1.25)], KROBE, line=0.03, res=0.035, dark=KROBE_D)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=(0, -0.5, 5.08), segments=32, ring_count=16)
    f = bpy.context.object; f.scale = (1, 0.5, 1.15); bpy.ops.object.transform_apply(scale=True); finish(f, '#08060C', 0, shade=1.0)
    for sd in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(sd * 0.15, -0.70, 5.17), segments=16, ring_count=8)
        e = bpy.context.object; e.scale = (1.35, 0.5, 0.7); e.rotation_euler = (0, math.radians(sd * 14), 0); bpy.ops.object.transform_apply(scale=True)
        finish(e, EYE, 0, shade=1.0, glow=2.5)
    torus((0, 0.05, 5.68), 0.52, 0.075, KBONE, line=0.02)
    for k, hgt in enumerate([0.55, 0.95, 0.6, 1.15, 0.6, 0.95, 0.55, 0.7, 0.7]):
        a = math.radians(-90 + (k - 4) * 34); ax = Vector((math.cos(a) * math.sin(math.radians(14)), math.sin(a) * math.sin(math.radians(14)), math.cos(math.radians(14))))
        base = Vector((math.cos(a) * 0.5, 0.05 + math.sin(a) * 0.5, 5.68))
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.1, radius2=0.0, depth=hgt, location=base + ax * hgt / 2)
        c = bpy.context.object; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(ax)
        finish(c, KBONE, 0.02, dark=KBONE_D)
    hobs = new_objs(head)
    bpy.ops.object.empty_add(location=(0, 0, 4.6)); piv = bpy.context.object
    for o in hobs:
        mw = o.matrix_world.copy(); o.parent = piv; o.matrix_parent_inverse = piv.matrix_world.inverted(); o.matrix_world = mw
    piv.rotation_euler = (math.radians(tilt), 0, 0)
    # the carving on his chest: a broken crown, glowing red (follows the robe surface)
    bpy.context.view_layer.update()
    S = 0.0062; Z = 3.32
    lines = [[(-90, 60), (-90, -40), (-50, 10), (-20, -70), (0, -10)], [(20, -30), (40, -70), (60, 10), (90, -40), (90, 60)],
             [(-90, 60), (-12, 60)], [(12, 60), (90, 60)], [(-10, -60), (6, -20), (-4, 10), (12, 60)]]
    for ln in lines:
        prev = None
        for i in range(len(ln) - 1):
            (x0, y0), (x1, y1) = ln[i], ln[i + 1]
            for k in range(7):
                u = k / 6; x = (x0 + (x1 - x0) * u) * S; z = Z - (y0 + (y1 - y0) * u) * S
                p, _ = hit(robe, (x, -6, z), (0, 1, 0)); p = p + Vector((0, -0.025, 0))
                if prev is not None and (p - prev).length > 1e-4: rod(prev, p, 0.032, '#FF3040', line=0)
                bpy.ops.mesh.primitive_uv_sphere_add(radius=0.032, location=p, segments=10, ring_count=6); finish(bpy.context.object, '#FF3040', 0, shade=1.0, glow=1.5)
                prev = p
    body = new_objs(before)
    chs = []
    if chains:
        cb = set(bpy.context.scene.objects)
        chain_loop(robe, 2.25, -0.3); chain_loop(robe, 4.25, 0.32, ph=0.4); chain_loop(robe, 1.55, 0.35, ph=2.0)
        for sd in (-1, 1):
            hp = Vector((sd * 1.25, -0.7, 1.9)); ax = Vector((0, -0.34, -0.94))
            bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.06, major_segments=24, minor_segments=8, location=hp + ax * -0.05)
            sh = bpy.context.object; sh.rotation_mode = 'QUATERNION'; sh.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(ax)
            finish(sh, CHAIN, 0.012, shade=0.55, glow=0.6)
            a = hp + Vector((sd * 0.2, 0, 0)); pts = [a + Vector((sd * 0.05 * k, -0.02 * k, -0.2 * k - 0.01 * k * k)) for k in range(9)]
            chain_path(pts, [Vector((0, -1, 0))] * len(pts))
        chs = new_objs(cb)
    return body, chs


def holdout(obs):
    m = bpy.data.materials.new('hold'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(h.outputs[0], o.inputs[0])
    for ob in obs:
        if ob.type == 'MESH':
            for i in range(len(ob.material_slots)): ob.material_slots[i].material = m


def place(obs, loc, yaw=0.0, s=1.0):
    bpy.ops.object.empty_add(location=loc); e = bpy.context.object; e.rotation_euler = (0, 0, math.radians(yaw)); e.scale = (s, s, s)
    for o in obs:
        if o.parent is None: o.parent = e
    return e


def chapel(x, y, s=1.0):
    obs = [box((x, y, 1.3 * s), (2.4 * s, 3.0 * s, 2.6 * s), '#8A8290', line=0.03)]
    cyl((x, y, 2.6 * s + 0.81 * s), 1.62 * s, 3.2 * s, '#4A3A44', rot=(math.pi / 2, -math.pi / 2, 0), line=0.03, verts=3)
    box((x, y - 1.75 * s, 2.0 * s), (0.9 * s, 0.9 * s, 4.0 * s), '#7E7684', line=0.03)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.68 * s, depth=1.6 * s, location=(x, y - 1.75 * s, 4.8 * s), rotation=(0, 0, math.pi / 4))
    finish(bpy.context.object, '#4A3A44', 0.03)
    box((x, y - 1.75 * s, 6.0 * s), (0.08 * s, 0.08 * s, 0.8 * s), '#3A3038', line=0.02); box((x, y - 1.75 * s, 6.15 * s), (0.45 * s, 0.08 * s, 0.08 * s), '#3A3038', line=0.02)
    box((x, y - 2.21 * s, 0.6 * s), (0.5 * s, 0.05 * s, 1.2 * s), '#1A1218', line=0.01)
    for wx in (-0.7, 0.7):
        box((x + wx * s, y - 1.51 * s, 1.6 * s), (0.3 * s, 0.04 * s, 0.7 * s), '#1A1218', line=0.01)


def tomb(x, y, w=0.62, h=0.8, d=0.16, tilt=(0, 0), yaw=0.0, txt=None):
    before = set(bpy.context.scene.objects)
    box((0, 0, h / 2), (w, d, h), STONE, line=0.012 * w / 0.62)
    cyl((0, 0, h), w / 2, d * 0.96, STONE, rot=(math.pi / 2, 0, 0), line=0.012 * w / 0.62, verts=28)
    for o in bpy.context.scene.objects:
        if o not in before: o.data.materials[0] = toon(STONE, dark=STONE_D)
    if txt:
        bpy.ops.object.text_add(location=(0, -d / 2 - 0.004, h * 0.78), rotation=(math.pi / 2, 0, 0))
        t = bpy.context.object; t.data.body = txt; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.size = w * 0.36; t.data.extrude = 0.008
        bpy.ops.object.convert(target='MESH'); finish(t, '#34343A', 0, shade=1.0)
    obs = new_objs(before)
    bpy.ops.object.empty_add(location=(x, y, 0)); e = bpy.context.object; e.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(yaw))
    for o in obs: o.parent = e
    return e


def grave(x, y, opened, seed, s=1.0, txt=None, hands=1):
    import random
    rnd = random.Random(seed)
    tilt = (rnd.uniform(4, 12) * (1 if opened else 0.25), rnd.uniform(-10, 10) * (1 if opened else 0.3))
    tomb(x, y, 0.62 * s, 0.8 * s, 0.16 * s, tilt=tilt, yaw=rnd.uniform(-5, 5), txt=txt)
    my = y - 0.62 * s
    if not opened:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(x, my, 0), segments=20, ring_count=10)
        m = bpy.context.object; m.scale = (0.42 * s, 0.75 * s, 0.17 * s); bpy.ops.object.transform_apply(scale=True); finish(m, EARTH, 0.01 * s)
        return
    disc((x, my, 0.012), 0.34 * s, '#0C080A', scale=(1.0, 1.75, 1.0))
    for k in range(8):
        a = k * math.pi / 4 + rnd.uniform(-0.3, 0.3)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rnd.uniform(0.07, 0.13) * s, location=(x + math.cos(a) * 0.42 * s, my + math.sin(a) * 0.68 * s, 0.03 * s))
        c = bpy.context.object; c.scale = (1.2, 1.0, 0.6); finish(c, EARTH, 0.006 * s)
        for p in c.data.polygons: p.use_smooth = False
    for k in range(hands):
        hx = x + (k - (hands - 1) / 2) * 0.26 * s
        h = bony_hand((hx, my - 0.05 * s, 0.0), up=1.0, spread=rnd.uniform(0, 0.02), s=1.25 * s, arm=0.3)
        h.rotation_euler = (math.radians(rnd.uniform(-22, -8)), math.radians(rnd.uniform(-18, 18) + (k - (hands - 1) / 2) * 20), 0)


def graves(nopen, name):
    import random
    reset((0, -8.5, 2.8), (0, 6, 0.1), 32, sun=(55, 0, -30), strength=3.2)
    ground(0, '#2A2630', size=200); rnd = random.Random(11)
    for row in range(7):
        y = row * 1.8
        for i in range(13):
            x = -9.6 + i * 1.6 + (0.8 if row % 2 else 0) + rnd.uniform(-0.12, 0.12); yy = y + rnd.uniform(-0.1, 0.1)
            grave(x, yy, row < nopen, row * 100 + i, hands=2 if (i + row) % 3 == 0 else 1)
    render(name)


def two_graves(oa, ob_, name):
    import random
    reset((0, -4.6, 1.35), (0, 0, 0.55), 32, sun=(55, 0, -30), strength=3.2)
    ground(0, '#2A2630', size=60)
    grave(-0.95, 0.4, oa, 998, s=1.5, txt='998', hands=2); grave(0.95, 0.4, ob_, 999, s=1.5, txt='999', hands=2)
    for k, (x, y) in enumerate([(-3.2, 2.5), (3.0, 2.8), (-2.2, 4.5), (2.0, 5.0), (0.0, 6.0)]):
        grave(x, y, False, 50 + k, s=1.0)
    render(name)


def king_shot(name, kind):
    import random
    if kind == 'feet':
        reset((0.9, -6.6, 0.45), (0, 0, 1.35), 26, sun=(50, 0, -25), strength=3.2)
        ground(0, '#2E2228', size=200); king(True, tilt=4, step=0.55)
        rnd = random.Random(3)
        for sd in (-1, 1):
            for k in range(5):
                box((sd * (2.6 + k * 0.9), 1.6 + rnd.uniform(-0.2, 0.2), (4.2 - k * 0.15 - (0.9 if k == 0 else 0)) / 2), (0.92, 0.9, 4.2 - k * 0.15 - (0.9 if k == 0 else 0)), '#6E6672', line=0.03)
        for k in range(26):
            x = rnd.uniform(-3.5, 3.5); y = rnd.uniform(-2.5, 1.5)
            if abs(x) < 1.6 and y < 0.8: continue
            bx = box((x, y, 0.1), (rnd.uniform(0.25, 0.7), rnd.uniform(0.25, 0.6), rnd.uniform(0.18, 0.45)), '#5E5864', line=0.02)
            bx.rotation_euler = (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0, 3))
    elif kind == 'tall':
        reset((0, -26, 2.0), (0.5, 2, 4.2), 40, sun=(50, 0, -35), strength=3.2)
        ground(0, '#2E2228', size=300)
        b, c = king(True, tilt=5); place(b + c, (2.4, 4, 0))
        chapel(-3.6, 1.5, 1.0)
        rnd = random.Random(9)
        for k in range(14):
            x = rnd.uniform(-9, 9); y = rnd.uniform(-6, 2)
            if -1 < x < 5 and y > 0: continue
            tomb(x, y, tilt=(rnd.uniform(-6, 6), rnd.uniform(-8, 8)), yaw=rnd.uniform(-10, 10))
    elif kind == 'crown':
        reset((0.45, -3.4, 4.65), (0, 0, 5.4), 34, sun=(45, 0, -30), strength=3.2)
        king(False, tilt=16)
    else:
        reset((0, -6.2, 2.6), (0, 0, 2.95), 35, sun=(50, 0, -30), strength=3.2)
        b, c = king(True, tilt=6)
        if kind == 'chest':
            for o in c: bpy.data.objects.remove(o)
        elif kind == 'chains':
            holdout(b)
    render(name)


def hollow_template(free, kneel):
    before = set(bpy.context.scene.objects)
    if kneel: cyl((0, 0, 0.4), 0.42, 0.8, KROBE, line=0.02, verts=12, r2=0.2); hz, fy = 1.0, -0.07
    else: cyl((0, 0, 0.625), 0.34, 1.25, KROBE, line=0.02, verts=12, r2=0.17); hz, fy = 1.38, 0.0
    for o in new_objs(before): o.data.materials[0] = toon(KROBE, dark=KROBE_D)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(0, fy + 0.02, hz), segments=14, ring_count=8)
    h = bpy.context.object; h.scale = (1, 1.05, 1.2); bpy.ops.object.transform_apply(scale=True); finish(h, KROBE, 0.02, dark=KROBE_D)
    ez = hz - (0.05 if kneel else 0.0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(0, fy - 0.17, ez - 0.02), segments=12, ring_count=8)
    f = bpy.context.object; f.scale = (1, 0.5, 1.2); bpy.ops.object.transform_apply(scale=True); finish(f, '#08060C', 0, shade=1.0)
    for sd in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.032, location=(sd * 0.05, fy - 0.235, ez + 0.01), segments=8, ring_count=6)
        finish(bpy.context.object, '#7A6E78' if free else EYE, 0, shade=1.0, glow=0.0 if free else 2.0)
        rod((sd * 0.17, 0, hz - 0.25), (sd * 0.12, -0.24, hz - 0.62), 0.065, KROBE, line=0.015)
    rz = hz - 0.45; rr = (0.42 - 0.22 * (rz / 0.8)) if kneel else (0.34 - 0.17 * (rz / 1.25))
    if not free:
        torus((0, 0, rz), rr + 0.03, 0.03, CHAIN, rot=(0, math.radians(18), 0), line=0.012)
        rod((0.02, -rr - 0.05, rz - 0.02), (0.12, -rr - 0.35, 0.03), 0.026, CHAIN, line=0.01)
    else:
        for (x0, y0, x1, y1) in [(-0.25, -0.5, 0.05, -0.62), (0.15, -0.45, 0.4, -0.3)]:
            rod((x0, y0, 0.03), (x1, y1, 0.03), 0.026, CHAIN, line=0.01)
    obs = new_objs(before)
    for m in bpy.data.materials:
        if m.name.startswith('t' + CHAIN): pass
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def hollows(free, kneel, with_king, name):
    import random
    reset((0, -11, 3.6), (0, 8, 0.6), 30, sun=(50, 0, -30), strength=3.2)
    ground(0, '#241A20', size=400)
    t = hollow_template(free, kneel); rnd = random.Random(5); n = 0; y = -2.0
    while y < 62:
        sp = 1.0 + max(0, y) * 0.014; hw = 0.62 * (y + 11) + 1.5; x = -hw + rnd.uniform(0, sp)
        while x < hw:
            px, py = x + rnd.uniform(-0.2, 0.2), y + rnd.uniform(-0.25, 0.25)
            if not (with_king and math.hypot(px, (py - 22) * 0.8) < 3.4):
                o = t.copy(); link(o); o.location = (px, py, 0); o.rotation_euler = (0, 0, rnd.uniform(-0.3, 0.3)); s = rnd.uniform(0.93, 1.07); o.scale = (s, s, s); n += 1
            x += sp
        y += sp * 1.05
    t.location = (0, -40, -10)
    if with_king:
        b, c = king(False, tilt=10); place(b, (0, 22, 0))
    print('HOLLOWS', n, flush=True)
    render(name)


EXTRA = [('king_feet', lambda: king_shot('king_feet', 'feet')), ('king_tall', lambda: king_shot('king_tall', 'tall')),
         ('king_crown', lambda: king_shot('king_crown', 'crown')), ('king_chest', lambda: king_shot('king_chest', 'chest')),
         ('king_chains', lambda: king_shot('king_chains', 'chains')),
         ('hollows_sea', lambda: hollows(False, False, False, 'hollows_sea')), ('hollows_snapped', lambda: hollows(True, False, False, 'hollows_snapped')),
         ('hollows_kneel', lambda: hollows(True, True, False, 'hollows_kneel')), ('hollows_king', lambda: hollows(True, True, True, 'hollows_king')),
         ('graves_closed', lambda: graves(0, 'graves_closed')), ('graves_r1', lambda: graves(1, 'graves_r1')),
         ('graves_r2', lambda: graves(2, 'graves_r2')), ('graves_open', lambda: graves(7, 'graves_open')),
         ('two_closed', lambda: two_graves(False, False, 'two_closed')), ('two_a', lambda: two_graves(True, False, 'two_a')),
         ('two_ab', lambda: two_graves(True, True, 'two_ab'))]


JOBS = [('palms_open', lambda: palms(False, 'palms_open')), ('palms_fist', lambda: palms(True, 'palms_fist')),
        ('cart_up', lambda: cart(False, 'cart_up')), ('cart_flipped', lambda: cart(True, 'cart_flipped')),
        ('bars_whole', lambda: bars(False, 'bars_whole')), ('bars_snapped', lambda: bars(True, 'bars_snapped')),
        ('boots', lambda: boots('boots')),
        ('army_charge', lambda: army(False, 'army_charge')), ('army_turned', lambda: army(True, 'army_turned'))] + EXTRA
for n, f in JOBS:
    if ONLY and n not in ONLY: continue
    try: f()
    except Exception as ex:
        import traceback; traceback.print_exc(); print('FAILED', n, ex, flush=True)
print('ASSETS_DONE', flush=True)
