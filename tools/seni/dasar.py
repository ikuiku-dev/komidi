"""Perkakas Blender: bahan mainan vinil, bentuk dasar, kamera yang pas dengan koordinat panggung, dan perender."""
import bpy, bmesh, math, random, os, sys
from mathutils import Vector
OUT = os.environ.get('SENI_OUT', '/tmp/seni')
S = 0.01  # satu satuan panggung = 1 cm di Blender
def srgb(h, a=1):
    h = h.lstrip('#'); h = ''.join(c * 2 for c in h) if len(h) == 3 else h; f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; _g.clear(); _m.clear(); s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'; s.cycles.samples = int(os.environ.get('SAMPEL', 48)); s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 6
    s.render.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; return s
_m = {}
def mat(col, rough=0.38, metal=0, emit=0, sss=0.0, coat=0.25, alpha=1, noise=0, key=None, trans=0):
    k = (key, col, rough, metal, emit, sss, coat, alpha, noise, trans)
    if k in _m:
        try: _m[k].name; return _m[k]
        except ReferenceError: pass
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; c = srgb(col)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.15; b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.3, 0.2, 0.15); b.inputs['Alpha'].default_value = alpha; b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if noise:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise; t.inputs['Detail'].default_value = 8; r = n.new('ShaderNodeValToRGB'); d = tuple(v * 0.55 for v in c[:3]) + (1,); r.color_ramp.elements[0].color = d; r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[1].color = c; r.color_ramp.elements[1].position = 0.7
        g = n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'], t.inputs['Vector']); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.35; u.inputs['Distance'].default_value = 0.06; l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    _m[k] = m; return m
def M(v, **k): return v if not isinstance(v, str) else mat(v, **k)
def fin(o, m, bevel=0, smooth=True):
    if m is not None: o.data.materials.clear(); o.data.materials.append(M(m))
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'
    if smooth and hasattr(o.data, 'polygons'):
        for p in o.data.polygons: p.use_smooth = True
        if bevel: w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return o
A = lambda: bpy.context.active_object
_g = {}
def _obj(key, make, loc, rot, m, sc=(1, 1, 1), bevel=0, smooth=True):
    """Bentuk yang sama dibagi antarbenda supaya adegan besar tetap cepat dibuat."""
    k = (key, id(m)); d = _g.get(k)
    if d is None:
        b = bmesh.new(); make(b); d = bpy.data.meshes.new('d'); b.to_mesh(d); b.free(); d.materials.append(m)
        if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
        _g[k] = d
    o = bpy.data.objects.new('o', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = sc
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 3; q.limit_method = 'ANGLE'; w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return o
def box(x, y, z, w, d, h, m, bevel=0.04, rot=(0, 0, 0)):
    def f(b):
        bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co.x *= w; v.co.y *= d; v.co.z *= h
    return _obj(('k', round(w, 4), round(d, 4), round(h, 4)), f, (x, y, z), rot, M(m), bevel=min(bevel, w * .49, d * .49, h * .49), smooth=bool(bevel))
def ball(x, y, z, r, m, sc=(1, 1, 1), rot=(0, 0, 0), seg=48): return _obj(('b', seg), lambda b: bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg // 2, radius=1), (x, y, z), rot, M(m), tuple(r * q for q in sc))
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), bevel=0.03, r2=None, v=32):
    r2 = r if r2 is None else r2; return _obj(('c', round(r, 4), round(h, 4), round(r2, 4), v), lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=v, radius1=r, radius2=r2, depth=h), (x, y, z), rot, M(m), bevel=min(bevel, h * .45, max(r, r2) * .45) if bevel else 0, smooth=v > 8)
def torus(x, y, z, r, q, m, rot=(0, 0, 0)):
    def f(b):
        A, B = 56, 16; vs = [[b.verts.new(((r + q * math.cos(j / B * 6.28318)) * math.cos(i / A * 6.28318), (r + q * math.cos(j / B * 6.28318)) * math.sin(i / A * 6.28318), q * math.sin(j / B * 6.28318))) for j in range(B)] for i in range(A)]
        for i in range(A):
            for j in range(B): b.faces.new((vs[i][j], vs[(i + 1) % A][j], vs[(i + 1) % A][(j + 1) % B], vs[i][(j + 1) % B]))
    return _obj(('t', round(r, 4), round(q, 4)), f, (x, y, z), rot, M(m))
def pipe(pts, r, m, taper=None):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.use_fill_caps = True; sp = cu.splines.new('NURBS' if len(pts) > 2 else 'POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = taper[i] if taper else 1
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts)); o = bpy.data.objects.new('c', cu); bpy.context.collection.objects.link(o); cu.materials.append(M(m)); return o
def mesh(v, f, m, bevel=0):
    d = bpy.data.meshes.new('d'); d.from_pydata(v, [], f); d.update(); o = bpy.data.objects.new('d', d); bpy.context.collection.objects.link(o); d.materials.append(M(m)); return fin(o, None, bevel, smooth=bool(bevel))
def prism(pts, y0, y1, m, bevel=0.03):
    """Poligon di bidang XZ, ditebalkan sepanjang Y."""
    n = len(pts); b = bmesh.new(); a = [b.verts.new((x, y0, z)) for x, z in pts]; c = [b.verts.new((x, y1, z)) for x, z in pts]; b.faces.new(a); b.faces.new(c[::-1])
    for i in range(n): b.faces.new((a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); d = bpy.data.meshes.new('d'); b.to_mesh(d); b.free(); d.materials.append(M(m)); o = bpy.data.objects.new('p', d); bpy.context.collection.objects.link(o); return fin(o, None, bevel) if bevel else o
def rock(x, y, z, r, m, seed=0, sc=(1, 1, .8), kuat=.5):
    q = int(seed) % 7
    def f(b):
        bmesh.ops.create_icosphere(b, subdivisions=3, radius=1); rr = random.Random(q); ns = [Vector((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized() for _ in range(16)]
        for v in b.verts:
            for n in ns:
                e = v.co.dot(n) - (1 - kuat * .45)
                if e > 0: v.co -= n * e
    o = _obj(('r', q, kuat), f, (x, y, z), (seed, seed * 2, seed * 3), M(m), tuple(r * q2 for q2 in sc)); w = o.modifiers.new('e', 'EDGE_SPLIT'); w.split_angle = .5; return o
def kids(objs, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (sc,) * 3 if not isinstance(sc, tuple) else sc; return e
def group(f, *a, **k):
    b = set(bpy.data.objects); f(); return kids([o for o in bpy.data.objects if o not in b], *a, **k)
def light(kind, loc, power, col='#ffffff', size=3, aim=(0, 0, 0)):
    d = bpy.data.lights.new('l', kind); d.energy = power; d.color = srgb(col)[:3]
    if kind == 'AREA': d.size = size
    elif kind == 'SUN': d.angle = math.radians(size)
    elif kind == 'SPOT': d.spot_size = math.radians(size); d.spot_blend = .6; d.shadow_soft_size = .3
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(top, bot, power=1, mid=None, scale=1.0, off=0.0):
    """Langit bergradasi; power mengatur cahaya sekitar."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; t = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.25 + off; mr.inputs[2].default_value = .6 * scale + off; r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb(bot); r.color_ramp.elements[1].color = srgb(top)
    if mid: e = r.color_ramp.elements.new(.5); e.color = srgb(mid)
    l.new(t.outputs['Generated'], s.inputs[0]); l.new(s.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0]); b = n['Background']; l.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = power
def fog(col, dens, size=(60, 60, 30), loc=(0, 20, 10)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = A(); o.scale = size; m = bpy.data.materials.new('f'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); v = n.new('ShaderNodeVolumeScatter'); v.inputs[0].default_value = srgb(col); v.inputs[1].default_value = dens; q = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0], q.inputs[1]); o.data.materials.append(m); bpy.context.scene.cycles.volume_bounces = 0; return o
# ---- panggung: x -480..1560, y -430..1730 (muat untuk layar tegak dan mendatar) ----
BX0, BY0, BW, BH = -480, -430, 2040, 2160
def X(x): return (x - 540) * S
def Z(y): return (460 - y) * S
def stage(dist=26, res=float(os.environ.get('SKALA', .75)), tilt=0):
    """Kamera perspektif; bidang Y=0 tepat menutup kotak panggung sehingga lantai dan papan sejajar dengan gambar 2D."""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o; o.rotation_euler = (math.pi / 2, 0, 0); eye = 2.6; o.location = (0, -dist, eye); w, h = BW * S, BH * S; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24 * dist / h; cz = Z(BY0 + BH / 2); c.shift_y = (cz - eye) / h; c.shift_x = 0; c.clip_end = 500; s.render.resolution_x = int(BW * res); s.render.resolution_y = int(BH * res); return o
def save(name, alpha=False, folder='latar', q=82):
    s = bpy.context.scene; s.render.film_transparent = alpha; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'; s.render.image_settings.quality = q; s.render.filepath = os.path.join(OUT, folder, name + '.webp'); bpy.ops.render.render(write_still=True); print('JADI', name, flush=True)
def ortho(w, h, res=1.0, cx=0, cz=0, y=-20, tilt=0):
    """Kamera untuk benda lepas; w,h dalam satuan panggung."""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o; c.type = 'ORTHO'; c.sensor_fit = 'VERTICAL'; c.ortho_scale = h * S; a = math.radians(tilt); o.rotation_euler = (math.pi / 2 - a, 0, 0); o.location = (cx * S, y * math.cos(a), cz * S - y * math.sin(a)); s.render.resolution_x = int(w * res); s.render.resolution_y = int(h * res); return o
def studio(power=1.0):
    world('#dfe9ff', '#8d86a8', .55 * power); light('AREA', (-5, -9, 9), 1100 * power, '#fff3df', 5); light('AREA', (7, -6, 3), 260 * power, '#bcd4ff', 5); light('AREA', (3, 7, 7), 900 * power, '#ffe3c0', 3)
R = random.Random
