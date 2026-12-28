"""Tokoh dan benda lepas (latar tembus pandang). blender -b --factory-startup -P tools/seni/benda.py -- [id ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from dasar import *
P = math.pi; B = {}
def benda(w, h, cx=0, cz=0, res=1.0, tilt=0, power=1.0):
    def d(f): B[f.__name__] = (f, w, h, cx, cz, res, tilt, power); return f
    return d
def gold(): return mat('#f5b93c', metal=.9, rough=.2)
def eye(x, y, z, r, m='#15181f', look=0): ball(x, y, z, r, mat(m, rough=.04, coat=1), (.85, .5, 1.15), seg=24); ball(x - r * .3, y - r * .42, z + r * .42, r * .27, mat('#ffffff', emit=2), seg=12)
# ---- badan tokoh: 8 langkah lari, 1 diam, 2 tangan di atas ----
def badan(fr, tint):
    holo = bpy.data.materials.new('h'); holo.use_nodes = True; n = holo.node_tree; n.nodes.clear(); a = n.nodes.new('ShaderNodeHoldout'); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(a.outputs[0], o.inputs[0])
    baju = mat('#f4f4f4', rough=.6, sss=.1, coat=.1) if tint else holo; cel = holo if tint else mat('#2a3350', rough=.7); put = holo if tint else mat('#ffffff', rough=.35); sol = holo if tint else mat('#ff7a3c', rough=.4)
    run = fr < 8; a = fr / 8 * 2 * P; up = fr >= 9; sw = math.sin(a) if run else 0; bob = abs(math.cos(a)) * .05 if run else 0
    def f():
        for s in (-1, 1):
            q = sw * s; k = max(0, -q if s > 0 else -q); hip = (s * .2, 0, .62 + bob); foot = (s * .24 + 0, -q * .42 if run else -.02, .13 + max(0, math.cos(a) * s) * .22 if run else .13); knee = ((hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2 - .1, (hip[2] + foot[2]) / 2 + .02)
            pipe([hip, knee, foot], .135, cel); ball(foot[0], foot[1] - .07, foot[2] - .01, .17, put, (.95, 1.45, .8)); ball(foot[0], foot[1] - .07, foot[2] - .085, .172, sol, (.97, 1.47, .38))
            sh = (s * .38, 0, 1.2 + bob)
            if up: w = math.sin(fr * P) * .08; el = (s * .78, -.05, 1.24); ha = (s * (1.02 + (.05 if fr == 9 else -.05)), -.08, 1.68 + (.08 if fr == 9 else -.02))
            elif run: el = (s * .6, q * .28, .98 + bob); ha = (s * .62, q * .5 - .16, .9 + bob + abs(q) * .12)
            else: el = (s * .6, .02, .92); ha = (s * .64, -.1, .66)
            pipe([sh, el, ha], .125, baju, [1.1, 1, .95]); ball(*ha, .165, put)
        ball(0, 0, .95 + bob, .46, baju, (1, .82, 1.02)); ball(0, 0, .72 + bob, .4, cel, (1, .84, .6)); torus(0, 0, 1.32 + bob, .22, .09, baju); torus(0, 0, .69 + bob, .395, .035, sol).scale = (1, .84, 1); cyl(0, 0, 1.42 + bob, .13, .2, holo if tint else mat('#e9bd94', sss=.2))
    group(f, (0, 0, 0), (0, 0, .42 if not up else .12), 1)
def lembar_badan():
    s = bpy.context.scene
    for tint in (0, 1):
        for fr in range(11): reset(); studio(1.15); ortho(252, 270, 1, 0, 108, tilt=6); badan(fr, tint); save(f'b{tint}_{fr:02d}', True, 'badan', 95)
# ---- kepala ----
def kepala(i, sedih=False, hijau=None):
    skin = mat(hijau or ['#f6cda4', '#d99b68', '#f3d3b4', '#a86b42', '#c98a5c', '#eebf95'][i], rough=.5, sss=.25, coat=.15); hm = mat(['#33201a', '#1c1a22', '#e8638c', '#2a1c18', '#1b1920', '#8a4a22'][i], noise=5 if i != 2 else 0, rough=.55)
    ball(0, 0, 0, 1, skin, (1, .92, .97)); 
    if i != 2: [ball(s * .98, .05, -.05, .2, skin, (.6, .8, 1)) for s in (-1, 1)]
    for s in (-1, 1): eye(s * .36, -.86, .02, .15); ball(s * .6, -.76, -.27, .17, mat('#ff7f7f', rough=.8, alpha=.55), (1, .35, .65)); pipe([(s * .5, -.86, .3 - (.0 if sedih else .0)), (s * .36, -.92, .34 + (.05 if sedih else .03)), (s * .22, -.94, .3 + (.08 if sedih else 0))], .035, hm)
    d = -1 if sedih else 1; pipe([(-.24, -.88, -.36 - (.1 if sedih else 0)), (0, -.93, -.36 - .13 * d - (.02 if sedih else 0)), (.24, -.88, -.36 - (.1 if sedih else 0))], .038, '#6b2a2a'); ball(0, -.94, -.14, .07, skin)
    if i == 0: ball(0, .12, .22, 1.05, hm, (1.02, .95, .92)).location.y = .22; [ball(x, -.52, .72 + abs(x) * -.12, .34, hm, (1, .7, .55), (0, x * .7, 0)) for x in (-.55, -.15, .3, .62)]
    if i == 1: ball(0, .2, .2, 1.02, hm); [cyl(math.sin(a) * .62, -.15 + abs(a) * .1, .78 + math.cos(a) * .22, .26, .6, hm, (.5, a * .8, 0), r2=.03) for a in (-1.2, -.7, -.2, .3, .8, 1.25)]
    if i == 2: torus(0, -.12, 0, .93, .24, hm, (P / 2, 0, 0)).scale = (1, 1.06, 1); ball(0, .3, .06, 1.13, hm); ball(0, .05, -1.05, .8, hm, (1.1, .9, .5))
    if i == 3: [ball(math.sin(a) * r, .1 - math.cos(b) * .3, .45 + math.cos(a) * .55, .36, hm, seg=20) for a in (-1.4, -.9, -.4, .1, .6, 1.1, 1.5) for r, b in ((.85, 0), (.55, 1), (.7, 2.5))]
    if i == 4: ball(0, .12, .3, 1.04, mat('#e5432d', rough=.5), (1.02, 1, .86)); ball(0, -.85, .52, .66, mat('#b52a1c', rough=.5), (1.05, .8, .12), (.2, 0, 0)); ball(0, .1, 1.18, .1, '#ffffff'); ball(0, .25, .05, 1.0, hm)
    if i == 5: ball(0, .22, .2, 1.03, hm); [ball(s * 1.12, .1, .3, .42, hm, (.8, .8, 1.1)) for s in (-1, 1)]; [torus(s * .92, .05, .42, .15, .06, '#ffd24a', (0, P / 2, 0)) for s in (-1, 1)]; ball(-.25, -.5, .76, .46, hm, (1.2, .6, .5), (0, -.35, 0)); ball(.5, -.45, .72, .36, hm, (1.1, .6, .5), (0, .5, 0))
for i in range(6):
    for q in (0, 1): B[f'orang{i}{"s" if q else ""}'] = ((lambda i=i, q=q: kepala(i, bool(q))), 300, 300, 0, 0, .8, 0, 1.05)
def bot(tint):
    holo = mat('#000000', alpha=0); h = bpy.data.materials.new('h'); h.use_nodes = True; n = h.node_tree; n.nodes.clear(); a = n.nodes.new('ShaderNodeHoldout'); o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(a.outputs[0], o.inputs[0]); b = h if tint else mat('#e4eaf0', rough=.25, coat=1); c = mat('#f2f2f2', rough=.3) if tint else h; e = mat('#ffffff', emit=2.5) if tint else h; k = h if tint else mat('#141b2b', rough=.06, coat=1)
    ball(0, 0, 0, 1, b, (1.03, .92, .93)); ball(0, -.34, 0, .8, k, (1.0, .86, .66)); [ball(s * .32, -1.0, .06, .13, e, (.8, .3, 1.25), seg=24) for s in (-1, 1)]; pipe([(-.17, -.99, -.22), (0, -1.02, -.28), (.17, -.99, -.22)], .03, e); [cyl(s * 1.02, 0, 0, .27, .2, c, (0, P / 2, 0)) for s in (-1, 1)]; cyl(0, 0, 1.02, .05, .3, b); ball(0, 0, 1.22, .14, c)
B['botA'] = (lambda: bot(1), 300, 300, 0, 0, .8, 0, 1.05); B['botB'] = (lambda: bot(0), 300, 300, 0, 0, .8, 0, 1.05)
@benda(300, 300, res=.9)
def zombi():
    k = mat('#8fc069', noise=2, rough=.6, sss=.2); ball(0, 0, 0, 1, k, (1, .92, 1)); ball(.38, -.8, .1, .25, mat('#fff6c8', emit=1.2)); ball(.4, -1.02, .08, .08, '#23262e'); ball(-.36, -.84, .06, .18, mat('#fff6c8', emit=1.2)); ball(-.35, -1.0, .05, .06, '#23262e'); ball(0, -.82, -.42, .34, '#2a1420', (1.25, .4, .5)); [box(x, -.96, -.32, .1, .08, .14, '#f3ead0', .02) for x in (-.24, -.05, .17)]; [ball(x, .1, .75, .3, mat('#4a5a3a', noise=5), seg=20) for x in (-.6, -.2, .25, .6)]; ball(.62, -.45, .55, .26, '#d98a9a', (1, .6, .8)); pipe([(-.75, -.6, .3), (-.55, -.78, .42), (-.35, -.85, .5)], .025, '#4a2a2a')
@benda(330, 360, cz=20)
def raksasa():
    k = mat('#9a5cd8', noise=1.4, rough=.45, sss=.2); ball(0, 0, 0, 1.1, k, (1.05, .92, 1)); [cyl(s * .85, .1, 1.05, .28, .95, mat('#ffe3a0', rough=.3), (0, s * .55, 0), r2=.03) for s in (-1, 1)]; [ball(s * 1.12, 0, -.05, .3, k, (.7, .6, 1.2)) for s in (-1, 1)]; [ball(s * .4, -.92, .18, .25, '#ffffff') for s in (-1, 1)]; [ball(s * .38, -1.14, .16, .1, mat('#d8231c', emit=.6)) for s in (-1, 1)]; [box(s * .42, -1.0, .5, .62, .2, .15, '#4a2470', .06, (0, s * .3, 0)) for s in (-1, 1)]; ball(0, -.85, -.45, .5, '#2a1030', (1.1, .4, .5)); [cyl(s * .33, -1.04, -.32, .1, .34, '#fff6dc', r2=.02) for s in (-1, 1)]; [cyl(x, -1.02, -.3, .07, .16, '#fff6dc', (P, 0, 0), r2=.02) for x in (-.12, .12)]; ball(0, -1.06, -.06, .16, mat('#b87af0'))
def bonekaK(depan):
    ball(0, 0, 0, 1, mat('#f7d0a8', rough=.25, coat=1), (1, .92, .96)); hm = mat('#2a1a18', rough=.3, coat=.6); ball(0, .2, .18, 1.04, hm); [ball(s * 1.15, .1, .1, .42, hm, (.75, .75, 1.1)) for s in (-1, 1)]; [ball(s * .95, -.05, .3, .15, '#e5432d') for s in (-1, 1)]; [ball(x, -.6, .68, .3, hm, (1.1, .6, .5)) for x in (-.4, 0, .4)]
    if depan:
        for s in (-1, 1): ball(s * .36, -.82, .02, .22, '#ffffff', (1, .5, 1)); ball(s * .36, -.94, .02, .12, mat('#ff2a1c', emit=6), (1, .5, 1)); ball(s * .6, -.76, -.3, .16, '#ff8f8f', (1, .4, .6))
        pipe([(-.16, -.92, -.36), (0, -.95, -.4), (.16, -.92, -.36)], .045, '#b3263f')
@benda(300, 300)
def bonekaD(): bonekaK(1)
@benda(300, 300)
def bonekaB():
    hm = mat('#2a1a18', rough=.3, coat=.6); ball(0, 0, .04, 1.05, hm); [ball(s * 1.15, .1, .1, .42, hm, (.75, .75, 1.1)) for s in (-1, 1)]; [ball(s * .95, -.05, .3, .15, '#e5432d') for s in (-1, 1)]; pipe([(0, -1.04, 1), (0, -1.09, 0), (0, -.95, -.6)], .02, '#6b4a3a'); [prism([(0, .5), (s * .5, .75), (s * .5, .25)], -1.18, -1.05, '#e5432d', .05) for s in (-1, 1)]; ball(0, -1.13, .5, .12, '#e5432d')
@benda(220, 260, cz=-10)
def hantu():
    k = mat('#f0f4ff', rough=.4, sss=.6, emit=.25, coat=.5); ball(0, 0, .35, .8, k); cyl(0, 0, -.25, .8, 1.2, k, r2=.8, bevel=0); [ball(math.sin(a) * .64, -math.cos(a) * .64, -.85, .24, k, (1, 1, 1.1)) for a in [i / 9 * 2 * P for i in range(9)]]; [ball(s * .27, -.72, .42, .14, '#151226', (.8, .4, 1.3)) for s in (-1, 1)]; ball(0, -.77, .05, .16, '#151226', (.9, .4, 1.2)); [ball(s * .5, -.62, .18, .12, '#ffb3cf', (1, .4, .6)) for s in (-1, 1)]; [ball(s * .82, -.25, .1, .2, k, (1, .8, .7)) for s in (-1, 1)]
# ---- benda permainan ----
@benda(170, 130, cz=0, res=1.5)
def keongB():
    k = mat('#f3d49a', rough=.35, sss=.35, coat=.6); pipe([(-.72, 0, -.45), (-.2, 0, -.42), (.3, 0, -.4), (.52, 0, -.12), (.56, 0, .12)], .2, k, [.3, 1.05, 1.1, .95, .95]); [pipe([(.55, -.06 + s * .08, .2), (.6 + s * .06, -.08 + s * .1, .4), (.62 + s * .1, -.1 + s * .1, .5)], .035, k) for s in (-1, 1)]; [ball(.62 + s * .1, -.1 + s * .1, .54, .085, '#ffffff') for s in (-1, 1)]; [ball(.65 + s * .1, -.17 + s * .1, .55, .04, '#15181f') for s in (-1, 1)]; pipe([(.6, -.2, .02), (.68, -.19, 0), (.74, -.14, .05)], .016, '#7a3a2a')
@benda(190, 140, res=1.2)
def mahkota():
    g = gold(); n = 5; pts = [(-.7, -.5), (.7, -.5)] + [q for i in range(n) for q in ((.78 - i * .39, .42 + (.2 if i == 2 else 0)), (.6 - i * .39, .02))][:-1]; cyl(0, 0, -.42, .74, .26, g); [cyl(math.sin(a) * .7, -math.cos(a) * .7, .08, .2, .85, g, (math.cos(a) * -.12, math.sin(a) * .12, 0), r2=.03) for a in [i / 8 * 2 * P for i in range(8)]]; [ball(math.sin(a) * .76, -math.cos(a) * .76, .54, .09, mat('#ffffff', rough=.1), seg=16) for a in [i / 8 * 2 * P for i in range(8)]]; [ball(math.sin(a) * .74, -math.cos(a) * .74, -.42, .09, mat(c, rough=.05, coat=1), seg=16) for a, c in zip([i / 8 * 2 * P for i in range(8)], ['#e5432d', '#2b7fc4'] * 4)]
@benda(860, 780, res=1, power=1.1)
def pulau():
    r = R(3); n = 26; o = [(math.cos(a) * 4.05 * (1 + (r.random() - .5) * .05), math.sin(a) * 3.5 * (1 + (r.random() - .5) * .05)) for a in [i / n * 2 * P for i in range(n)]]; prism([(x, z - .25) for x, z in o], .2, 1.2, mat('#7cc3e4', rough=.15, sss=.4, coat=1), .12); prism(o, -.3, .4, mat('#f2fbff', rough=.35, sss=.5, noise=1.2), .16); [torus(0, -.31, 0, q, .045, mat('#a9d8ee', rough=.2), (P / 2, 0, 0)) for q in (1.4, 2.7)]; [pipe([(x, -.32, z), (x + .3, -.32, z - .2), (x + .45, -.32, z - .7), (x + .9, -.32, z - .8)], .02, '#a5d3ea') for x, z in ((-2.6, 1.2), (1.2, -1), (.6, 2.2))]
def tangan(k):
    s = mat('#f3bd92', rough=.45, sss=.3); j = lambda a, b, r=.15: pipe([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .03, (a[2] + b[2]) / 2), b], r, s, [1.05, 1, .9]); ball(0, 0, 0, .56, s, (1, .55, .98)); cyl(0, .02, -.95, .36, .9, s); cyl(0, .02, -1.35, .52, .8, mat('#3a5fc8', noise=6, rough=.7)); torus(0, .02, -.98, .47, .09, '#ffffff')
    for i, x in enumerate((-.4, -.14, .13, .39)):
        up = k == 2 or (k == 1 and i < 2)
        if up: t = (x * (1.45 if k == 2 else 1.7), 0, 1.32 - abs(i - 1.4) * .13); j((x, 0, .3), t)
        else: ball(x, -.3, .28, .19, s, (.95, 1, 1.15)); ball(x, -.42, .06, .16, s)
    if k == 2: j((-.45, -.05, -.1), (-1.05, -.1, .42), .17)
    else: j((-.42, -.3, -.1), (.12, -.5, -.02), .16)
for i, q in enumerate(('batu', 'gunting', 'kertas')): B['suit_' + q] = ((lambda i=i: tangan(i)), 280, 340, 0, -15, 1.1, 0, 1.1)
@benda(520, 520, res=1.1)
def pintuB():
    st = mat('#a9bccb', metal=.85, rough=.28, noise=4); box(0, .2, 0, 4.9, .5, 4.9, st, .22); torus(0, -.08, 0, 1.75, .14, gold(), (P / 2, 0, 0)); cyl(0, -.06, 0, 1.68, .12, mat('#5d7386', metal=.8, rough=.35), (P / 2, 0, 0)); [box(math.cos(a) * 1.5, -.16, math.sin(a) * 1.5, .2 if i % 5 == 0 else .1, .06, .035, '#eaf2f8', .01, (0, -a, 0)) for i, a in enumerate([i / 40 * 2 * P for i in range(40)])]; [ball(x, -.05, z, .13, st, (1, .5, 1)) for x in (-2.1, 2.1) for z in (-2.1, 0, 2.1)]; [cyl(-2.42, -.1, z, .13, .8, gold()) for z in (-1.4, 1.4)]
@benda(260, 260, res=1.2)
def rodaB():
    g = mat('#e34a35', rough=.2, coat=1); [pipe([(0, -.3, 0), (math.cos(a) * .95, -.3, math.sin(a) * .95)], .12, g) for a in [i / 3 * 2 * P + .5 for i in range(3)]]; torus(0, -.3, 0, .98, .11, g, (P / 2, 0, 0)); cyl(0, -.34, 0, .36, .3, gold(), (P / 2, 0, 0)); ball(0, -.5, 0, .2, gold())
@benda(120, 60, res=1.2, tilt=20)
def emas(): prism([(-.46, -.16), (.46, -.16), (.36, .17), (-.36, .17)], -.25, .25, gold(), .06)
@benda(280, 430, cz=-10, res=1.1)
def roketB():
    w = mat('#fbf7ee', rough=.18, coat=1); pr = [(0, 1.9), (.18, 1.72), (.42, 1.3), (.62, .8), (.7, .2), (.68, -.4), (.55, -1.0), (.42, -1.25)]
    def putar(p, m):
        v = []; n = 40; f = []
        for r, z in p: v += [(r * math.cos(a), r * math.sin(a), z) for a in [i / n * 2 * P for i in range(n)]]
        for k in range(len(p) - 1): f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
        o = mesh(v, f, m); fin(o, None); o.modifiers.new('s', 'SUBSURF').render_levels = 2; return o
    putar([(max(.01, a), b) for a, b in pr][3:], w); putar([(max(.01, a), b) for a, b in pr][:4], mat('#e5432d', rough=.18, coat=1)); torus(0, 0, .8, .6, .06, gold()); torus(0, 0, -.95, .57, .06, gold()); cyl(0, 0, -1.35, .38, .3, mat('#4a5666', metal=.8, rough=.3), r2=.3)
    for a in (0, P * .5, P, P * 1.5): o = prism([(.5, -.2), (1.12, -.95), (1.12, -1.5), (.5, -1.05)], -.06, .06, mat('#e5432d', rough=.18, coat=1), .05); o.rotation_euler = (0, 0, a + .25)
    torus(0, -.62, .28, .47, .09, gold(), (P / 2, 0, 0)); cyl(0, -.6, .28, .46, .12, mat('#7ac8e8', rough=.05, coat=1), (P / 2, 0, 0))
for i in range(3): B[f'asteroid{i}'] = ((lambda i=i: (rock(0, 0, 0, .95, mat(['#94849c', '#8a7a6a', '#7a8494'][i], noise=2.2, rough=.85), i + 2, (1, .9, .9)), [torus(math.cos(a) * .45, -.72, math.sin(a) * .45, .13, .05, mat('#6d5f78', noise=3, rough=.9), (P / 2, 0, 0)) for a in (.6, 2.6, 4.4)])), 230, 230, 0, 0, 1, 0, 1.1)
@benda(760, 760, res=.9)
def bulan():
    ball(0, 0, 0, 3.6, mat('#efe6c9', noise=.7, rough=.9), seg=96); r = R(4)
    for i in range(16): a, b = r.random() * 5 - 2.5, r.random() * 5 - 2.5; q = .2 + r.random() * .5; y = -math.sqrt(max(.1, 3.6 ** 2 - a * a - b * b)); n = Vector((a, y, b)).to_track_quat('Z', 'Y').to_euler(); torus(a, y, b, q, q * .22, mat('#d8cda9', noise=2, rough=.9), n); ball(a * .995, y * .985, b * .995, q * .9, mat('#c9bd96', rough=.95), (1, 1, .16), n)
@benda(110, 130, res=1.2)
def bbm(): cyl(0, 0, -.05, .4, .9, mat('#35b06f', rough=.25, coat=1)); [torus(0, 0, z, .4, .035, '#d8f0e2') for z in (-.35, .25)]; cyl(.12, 0, .48, .12, .16, gold()); prism([(-.02, -.25), (.17, .02), (.05, .02), (.09, .22), (-.14, -.06), (-.03, -.06)], -.46, -.39, mat('#ffd24a', emit=1), .02)
@benda(240, 230, cz=0, res=1.2)
def apel(): ball(-.22, 0, -.1, .72, mat('#e8352a', rough=.12, coat=1)); ball(.22, 0, -.1, .72, mat('#e8352a', rough=.12, coat=1)); pipe([(0, 0, .45), (.04, 0, .75), (.12, 0, .95)], .05, '#6b4326'); ball(.42, 0, .8, .3, mat('#5cbf5a', rough=.35), (1, .5, .28), (0, -.5, 0))
@benda(150, 150, res=1.3)
def ularK(): # menghadap kanan
    k = mat('#ff9a2e', rough=.25, coat=.8); ball(-.05, 0, 0, .55, k, (1.05, .9, 1)); ball(.32, 0, 0, .42, k, (1, .9, .95)); [ball(.12, -.35, s * .33, .19, '#ffffff') for s in (-1, 1)]; [ball(.2, -.5, s * .33, .1, '#15181f') for s in (-1, 1)]; [ball(.68, -.3, s * .1, .035, '#7a3a10', seg=12) for s in (-1, 1)]
@benda(170, 190, cz=12, res=1.2)
def bomB(): ball(0, 0, -.1, .66, mat('#262b36', rough=.12, coat=1)); cyl(.32, -.05, .42, .2, .22, mat('#8a96a4', metal=.8, rough=.3), (0, .55, 0)); pipe([(.4, -.05, .55), (.5, -.05, .8), (.7, -.05, .8)], .045, '#c9a06a'); ball(-.25, -.52, .15, .13, mat('#ffffff', emit=1.5), (1, .4, 1.4))
@benda(190, 190)
def meteorB(): rock(0, 0, 0, .8, mat('#6a4034', noise=2, rough=.9), 3, (1, 1, 1)); [pipe([(math.cos(a) * .3, -.75, math.sin(a) * .3), (math.cos(a + .4) * .55, -.62, math.sin(a + .4) * .55), (math.cos(a) * .74, -.32, math.sin(a) * .74)], .045, mat('#ff8a2a', emit=9)) for a in (0, 1.3, 2.6, 3.9, 5.2)]
@benda(300, 330, cz=0, res=1.1)
def tumpu(): prism([(-1.25, -1.5), (1.25, -1.5), (.22, 1.15), (-.22, 1.15)], -.5, .5, mat('#e5432d', rough=.25, coat=.8), .1); cyl(0, 0, 1.1, .32, 1.3, gold(), (P / 2, 0, 0)); [ball(x, -.55, z, .12, gold(), (1, .4, 1)) for x, z in ((-.7, -1.2), (.7, -1.2), (0, .2))]
def kapalL(n):
    L = n; k = mat('#9a5a2c', noise=2.5, rough=.55); o = prism([(-L / 2 + .1, .12), (L / 2 - .06, .2), (L / 2 - .32, -.34), (-L / 2 + .3, -.34)], -.3, .3, k, .08); box(0, 0, .16, L - .3, .7, .07, '#caa05a', .02); [ball(-L / 2 + .55 + i * .42, -.32, -.08, .07, '#1b1420', seg=12) for i in range(int((L - .7) / .42))]
    for i in range(max(1, n - 2)): x = (i - (max(1, n - 2) - 1) / 2) * 1.05; cyl(x, 0, .3, .035, .62, '#6b4326'); prism([(x - .3, .06), (x + .36, .06), (x + .3, .34), (x + .22, .6), (x - .2, .6), (x - .24, .3)], -.12, .04, mat('#fff6e2', rough=.8), .05); prism([(x - .27, .24), (x + .33, .24), (x + .3, .38), (x - .24, .38)], -.14, -.1, '#e5432d', .02); prism([(x, .62), (x + .22, .55), (x, .48)], -.02, .02, '#23262e', 0)
for n in range(2, 6): B[f'kapal{n}'] = ((lambda n=n: kapalL(n)), n * 100, 110, 0, 8, 1.2, 0, 1.15)
BHN = dict(roti='#e0a050', daging='#7a4128', keju='#ffcb3a', tomat='#e5432d', selada='#6fc24f', telur='#fff6dc', bawang='#d9a6d8', saus='#c9281a')
def bahan(k):
    c = BHN[k]
    if k == 'roti': ball(0, 0, -.12, .8, mat(c, rough=.35, coat=.6, sss=.2), (1, .8, .42)); r = R(2); [ball((r.random() - .5) * 1.1, -.35 - r.random() * .15, .06 + r.random() * .1, .035, '#fff2d0', (1.5, 1, 1), seg=10) for _ in range(14)]
    elif k in ('selada',): [ball(math.sin(i) * .1 + (i - 5) * .15, -.2 + (i % 3) * .1, (i % 2) * .05 - .05, .17, mat(c, noise=5, rough=.5), (1.2, 1.6, .5), seg=20) for i in range(11)]
    elif k == 'telur': ball(0, 0, -.06, .7, mat(c, rough=.3, sss=.3), (1, .8, .12)); ball(0, -.15, .02, .25, mat('#ffb01c', rough=.1, coat=1), (1, 1, .6))
    elif k == 'keju': box(0, 0, 0, 1.4, 1.1, .11, mat(c, rough=.35, sss=.3), .03, (0, 0, .2)); prism([(-.4, 0), (.05, 0), (-.15, -.24)], -.56, -.46, mat(c), .02)
    elif k == 'saus': ball(0, 0, -.02, .66, mat(c, rough=.06, coat=1), (1, .8, .13)); [ball(x, -.4, -.09, .1, mat(c, rough=.06, coat=1), (1, .7, 1.1), seg=16) for x in (-.4, 0, .35)]
    else: cyl(0, 0, 0, .7, .17, mat(c, noise=6 if k == 'daging' else 0, rough=.5 if k == 'daging' else .15), bevel=.06)
for k in BHN: B['b_' + k] = ((lambda k=k: bahan(k)), 180, 80, 0, 0, 1.2, 12, 1.15)
for i, c in enumerate(['#99a0ab', '#cf8350', '#dbe6ee', '#ffcf3a', '#3b97ff', '#ff3a4a']):
    def gem(i=i, c=c):
        if i < 2: rock(0, 0, 0, .42, mat(c, metal=.3 if i else 0, noise=3, rough=.5), i + 1)
        elif i < 4: rock(0, 0, 0, .42, mat(c, metal=.95, rough=.18), i)
        else: cyl(0, 0, -.12, .06, .5, mat(c, rough=.03, coat=1, emit=.5), r2=.46, v=8, bevel=0); cyl(0, 0, .22, .46, .18, mat(c, rough=.03, coat=1, emit=.5), r2=.28, v=8, bevel=0)
    B[f'gem{i}'] = (gem, 110, 110, 0, 0, 1, 12, 1.2)
@benda(130, 150, res=1.2)
def beliung(): cyl(0, 0, -.1, .06, 1.2, mat('#a5682f', noise=3)); pipe([(-.55, 0, .3), (0, 0, .56), (.55, 0, .3)], .1, mat('#cfd8df', metal=.9, rough=.25), [.15, 1, .15])
IKAN = ['#c2cfd8', '#75614e', '#8fbf7a', '#f09a4a', '#ea4030', '#3b7fd0', '#8a66c0', '#ffc93a']
def ikan(i):
    m = mat(IKAN[i], rough=.18, coat=1, metal=.25 if i in (0, 7) else 0); f = mat(IKAN[i], rough=.5, emit=.05)
    if i == 6: ball(0, 0, 0, .6, m, (1.05, .3, .9)); [prism([(0, .4 * s), (-.35, .75 * s), (-.3, 0)], -.05, .05, f, .03) for s in (-1, 1)]; pipe([(-.5, 0, 0), (-.8, 0, .06), (-1.0, 0, -.05)], .05, m, [1, .6, .2]); [ball(.42, -.16, s * .16, .07, '#ffffff') for s in (-1, 1)]; [ball(.45, -.22, s * .16, .035, '#15181f') for s in (-1, 1)]; return
    h = [.3, .4, .55, .58, .55, .42, 0, .55][i]; ball(0, 0, 0, .66, m, (1, .45, h / .66)); prism([(-.52, 0), (-.95, .36), (-.84, 0), (-.95, -.36)], -.05, .05, f, .03); prism([(-.3, h * .8), (.05, h + .22), (.28, h * .8)], -.04, .04, f, .03); prism([(.05, -.05), (-.22, -.24), (-.2, .02)], -.36, -.3, f, .02); ball(.42, -.22, .08, .11, '#ffffff'); ball(.45, -.31, .08, .06, '#15181f', seg=16); pipe([(.62, -.1, -.08), (.55, -.2, -.12), (.46, -.25, -.1)], .015, '#4a2a2a')
    if i in (3, 4, 7): [ball(-.3 + (k % 4) * .16, -.27, -.1 + (k // 4) * .14, .05, mat('#ffffff', rough=.2, alpha=.35), (1, .3, 1), seg=12) for k in range(8)]
    if i == 7: prism([(-.02, .5), (.42, .42), (.46, .74), (.32, .6), (.22, .8), (.1, .62), (-.04, .74)], -.08, .08, gold(), .02)
for i in range(8): B[f'ikan{i}'] = ((lambda i=i: ikan(i)), 220, 180, 0, 0, 1.1, 0, 1.15)
BUNGA = [('#e8303a', 0), ('#ffffff', 1), ('#ffc926', 2), ('#c274ea', 3), ('#ff86ae', 4)]
def bunga(i):
    c, k = BUNGA[i]; m = mat(c, rough=.45, sss=.35)
    if k == 0: [ball(math.cos(a) * q, -.1 - (1 - q) * .3, math.sin(a) * q, .3 - (1 - q) * .1, m, (1, .5, 1), (0, a, 0), seg=24) for q, n in ((.45, 7), (.28, 5), (.1, 3)) for a in [j / n * 2 * P + q * 5 for j in range(n)]]
    elif k == 2: [ball(math.cos(a) * .48, (j % 2) * .06, math.sin(a) * .48, .24, m, (1.1, .25, .38), (0, -a, 0), seg=24) for j, a in enumerate([j / 16 * 2 * P for j in range(16)])]; ball(0, -.1, 0, .32, mat('#6b3d1c', noise=14, rough=.9), (1, .5, 1))
    elif k == 4: [ball(math.sin(a) * .22, -.1 + abs(a) * .1, .02, .38, m, (.62, .5, 1.25), (0, a * .5, 0)) for a in (-1, 1, 0)]
    else: n = 6 if k == 1 else 5; [ball(math.cos(a) * .36, 0, math.sin(a) * .36, .29, m, (1.05, .3, .66), (0, -a, 0), seg=24) for a in [j / n * 2 * P + P / 2 for j in range(n)]]; ball(0, -.12, 0, .15, mat('#ffc52e' if k == 1 else '#ffe9ff', rough=.4))
for i in range(5): B[f'bunga{i}'] = ((lambda i=i: bunga(i)), 160, 160, 0, 0, 1.1, 0, 1.2)
@benda(2040, 260, res=.75)
def tembok():
    r = R(3)
    for j in range(4):
        for i in range(-11, 12): x = i * .98 + (j % 2) * .49; box(x, 0, -1 + j * .5, .95, .7, .47, mat(['#9c948a', '#8b847c', '#aaa298'][r.randrange(3)], noise=2, rough=.85), .06)
    for i in range(-11, 12): box(i * .98, 0, .98, .62, .75, .56, mat(['#a39b90', '#8f887f'][i % 2], noise=2, rough=.85), .08)
for i in range(3): B[f'awan{i}'] = ((lambda i=i: [ball((j - 3) * .5, (j % 3) * .2, math.sin((j + .5) / 7 * P) * (.35 + i * .1) - .2, .35 + math.sin((j + .5) / 7 * P) * .38, mat('#ffffff', rough=1, sss=.5, coat=0, emit=.15), seg=32) for j in range(7)]), 460, 260, 0, 5, .7, 0, 1.2)
# ---- empat bos ----
@benda(820, 720, cz=20, res=.8)
def bos0():
    k = mat('#5fd070', rough=.1, sss=.5, coat=1, noise=.6); ball(0, 0, -.5, 2.6, k, (1.1, .9, .95)); [ball(math.cos(a) * 2.5, -.4, -2.5, .7, k, (1.3, 1, .7)) for a in (0, .8, 1.6, 2.4, 3.1)]; [ball(s * .95, -2.05, .2, .62, '#ffffff') for s in (-1, 1)]; [ball(s * .9, -2.55, .16, .3, '#15181f') for s in (-1, 1)]; ball(0, -2.05, -1.2, .9, '#143a1c', (1.35, .5, .62)); [cyl(x, -2.42, -.86, .13, .34, '#fff6dc', (P, 0, 0), r2=.02) for x in (-.7, -.3, .3, .7)]; [box(s * .95, -2.4, .95, 1.2, .2, .22, '#2a7a3c', .1, (0, s * .3, 0)) for s in (-1, 1)]
    g = gold(); cyl(0, -.3, 2.05, 1.05, .45, g); [cyl(math.sin(a) * .98, -.3 - math.cos(a) * .98, 2.55, .24, .9, g, r2=.03) for a in [i / 8 * 2 * P for i in range(8)]]; [ball(math.sin(a) * 1.05, -.3 - math.cos(a) * 1.05, 2.05, .13, mat('#e5432d', rough=.05), seg=16) for a in [i / 8 * 2 * P for i in range(8)]]; r = R(5); [ball((r.random() - .5) * 4, -1.9 - r.random() * .3, -2 + r.random() * 2.6, .07 + r.random() * .14, mat('#c8ffd0', rough=.05), seg=16) for _ in range(16)]
@benda(900, 720, cz=0, res=.8)
def bos1():
    k = mat('#d8402c', metal=.55, rough=.25, noise=1.4); d = mat('#4a5262', metal=.85, rough=.3); ball(0, 0, -.6, 2.3, k, (1.25, .8, .72)); torus(0, 0, -.62, 2.75, .16, d).scale = (1.02, .72, 1); [ball(math.cos(a) * 2.6, -math.sin(a) * 1.7, -.6, .12, gold(), seg=16) for a in [i / 14 * P for i in range(15)]]
    for s in (-1, 1):
        [pipe([(s * 2, -.2, -1.2), (s * (3 + i * .2), -.4, -1.2 - i * .3), (s * (3.1 + i * .3), -.5, -2.9)], .2, k, [1, .9, .3]) for i in range(3)]; pipe([(s * 2.2, -.6, -.2), (s * 3.2, -.9, .3), (s * 3.2, -1.1, 1.1)], .36, d); ball(s * 3.2, -1.1, 1.75, .85, k, (.85, .6, 1.05)); [cyl(s * 3.2 + q * .42, -1.15, 2.7, .3, 1.2, k, (0, q * -.22, 0), r2=.04) for q in (-1, 1)]; pipe([(s * .7, -.9, .7), (s * .8, -1.1, 1.3), (s * .85, -1.2, 1.7)], .15, d); ball(s * .85, -1.2, 1.9, .42, '#ffffff'); ball(s * .82, -1.55, 1.88, .2, mat('#ffcf3a', emit=2)); box(s * .85, -1.45, 2.22, .8, .3, .2, d, .08, (0, s * .35, 0))
    ball(0, -1.6, -.9, .8, '#2a0f10', (1.5, .4, .5)); [box(x, -1.92, -.65, .3, .12, .3, '#d5dee4', .04) for x in (-.8, -.4, 0, .4, .8)]
@benda(820, 760, cz=0, res=.8)
def bos2():
    k = mat('#8a4fd0', noise=1, rough=.3, sss=.2, coat=.7); ball(0, 0, 0, 2.3, k); ball(0, -1.3, .1, 1.45, mat('#fff8ea', rough=.08, coat=1)); ball(0, -2.35, .1, .72, mat('#ffb01c', emit=.8, rough=.05), (1, .6, 1)); ball(0, -2.72, .1, .32, '#120a1c', (.6, .5, 1.3)); [ball(x, -2.55, z, .1, mat('#fff', emit=3), seg=12) for x, z in ((-.3, .45),)]; torus(0, -1.05, .1, 1.5, .24, mat('#6a34aa', rough=.4), (P / 2, 0, 0))
    for i in range(9): a = i / 9 * 2 * P + .2; pipe([(math.cos(a) * 2.1, 0, math.sin(a) * 2.1), (math.cos(a + .15) * 2.8, -.2, math.sin(a + .15) * 2.8), (math.cos(a - .05) * 3.3, -.4, math.sin(a - .05) * 3.2)], .2, k, [1, .8, .6]); ball(math.cos(a - .05) * 3.3, -.45, math.sin(a - .05) * 3.2, .3, '#fff8ea', seg=24); ball(math.cos(a - .05) * 3.3, -.7, math.sin(a - .05) * 3.2, .13, mat('#e5432d', emit=1), seg=16)
    ball(0, -1.9, -1.55, .7, '#1a0a26', (1.3, .4, .34)); [cyl(x, -2.12, -1.4, .09, .3, '#fff', (P, 0, 0), r2=.01) for x in (-.6, -.3, 0, .3, .6)]
@benda(860, 760, cz=0, res=.8)
def bos3():
    k = mat('#5a4038', noise=1.2, rough=.9); la = mat('#ff7a1c', emit=10); rock(0, 0, -.3, 2.1, k, 1, (1.05, .8, 1.1)); rock(0, -.3, 1.85, 1.25, k, 2, (1.05, .85, .85)); [rock(s * 2.35, -.1, .75, .95, k, 3 + s, (1, .9, 1)) for s in (-1, 1)]; [rock(s * 3.05, -.5, -.6, .75, k, 5 + s) for s in (-1, 1)]; [rock(s * 3.15, -.8, -1.9, 1.05, k, 2 + s, (1, 1, .95)) for s in (-1, 1)]; [rock(s * 1.1, -.1, -2.7, .95, k, 4 + s, (1.1, 1, .8)) for s in (-1, 1)]
    [ball(s * .45, -1.3, 1.95, .2, la, (1.3, .5, .8)) for s in (-1, 1)]; [box(s * .5, -1.32, 2.28, .85, .35, .28, k, .06, (0, s * .35, 0)) for s in (-1, 1)]; pipe([(-.5, -1.28, 1.35), (-.15, -1.36, 1.5), (.15, -1.36, 1.32), (.5, -1.28, 1.48)], .07, la); ball(0, -1.62, -.2, .42, la, (1, .5, 1)); torus(0, -1.62, -.2, .6, .14, k, (P / 2, 0, 0)); [pipe([(math.cos(a) * .6, -1.72, -.2 + math.sin(a) * .6), (math.cos(a + .3) * 1.05, -1.62, -.2 + math.sin(a + .3) * 1.1), (math.cos(a + .1) * 1.5, -1.4, -.2 + math.sin(a + .1) * 1.5)], .055, la) for a in [i / 7 * 2 * P for i in range(7)]]; [cyl(x, .1, 2.95 + (.2 if x == 0 else 0), .28, .8, k, (0, x * .5, 0), r2=.03) for x in (-.7, 0, .7)]
# ---- bidang yang diwarnai saat dimainkan (putih) ----
@benda(520, 280, res=.8, tilt=16)
def pijakan(): box(0, 0, .2, 4.7, 1.9, .7, mat('#f6f6f6', rough=.3, coat=.7), .2); box(0, 0, -.45, 4.5, 1.7, .7, mat('#8f8f96', rough=.6), .15); [ball(x, -1.0, .2, .13, '#ffffff', seg=20) for x in (-2, -1, 0, 1, 2)]
@benda(190, 220, res=1.0)
def pintu(): w = mat('#f4f4f4', rough=.4, coat=.4); box(0, 0, 0, 1.76, .2, 2.05, w, .05); [box(0, -.1, z, 1.35, .06, h, mat('#cfcfcf', rough=.5), .04) for z, h in ((.57, .7), (-.5, .95))]; [box(0, -.14, z, 1.12, .05, h - .22, w, .04) for z, h in ((.57, .7), (-.5, .95))]
# ---- kereta malam ----
def kain(cx, z0, z1, r0, r1, m, n=22, amp=.08):
    v = []; H = 14; f = []
    for j in range(H + 1):
        t = j / H; z = z0 + (z1 - z0) * t; q = r0 + (r1 - r0) * t ** .8
        for i in range(n * 2): a = i / (n * 2) * 2 * P; w = q * (1 + amp * t * math.sin(a * 9 + t * 3) + amp * .6 * math.sin(a * 4 + 1)); v.append((cx + math.cos(a) * w, math.sin(a) * w * .8, z + (math.sin(a * 5) * .12 * t if j == H else 0)))
    for j in range(H): f += [(j * n * 2 + i, j * n * 2 + (i + 1) % (n * 2), (j + 1) * n * 2 + (i + 1) % (n * 2), (j + 1) * n * 2 + i) for i in range(n * 2)]
    o = mesh(v, f, m); fin(o, None); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .03; o.modifiers.new('u', 'SUBSURF').render_levels = 1; return o
def seram(): world('#38454a', '#101416', .6); light('AREA', (-3, -7, 7), 700, '#d8f0e0', 3); light('AREA', (4, 4, 5), 900, '#a8ffd8', 2); light('AREA', (5, -6, 0), 120, '#ff9a7a', 3)
@benda(320, 640, cz=0, res=1, power=0)
def pocong():
    seram(); k = mat('#c9c0a6', noise=2.5, rough=.95, coat=0); o = kain(0, 1.75, -2.9, .62, .5, k, amp=.05); ball(0, 0, 1.75, .66, k, (1, .85, 1.1)); cyl(0, 0, 2.6, .12, .5, k, r2=.34, bevel=.02); [torus(0, 0, z, q, .06, mat('#8a7a58', noise=6, rough=1), (0, 0, 0)).__setattr__('scale', (1, .84, 1)) for z, q in ((2.38, .2), (1.02, .7), (-.6, .7), (-2.1, .6))]; ball(0, -.3, 1.78, .46, mat('#4a4238', noise=2, rough=.9), (.95, .7, 1.1)); [ball(s * .17, -.62, 1.88, .12, '#050505', (1, .4, 1.1)) for s in (-1, 1)]; [ball(s * .17, -.68, 1.88, .035, mat('#fff3c0', emit=20), seg=12) for s in (-1, 1)]; ball(0, -.6, 1.52, .11, '#050505', (1.1, .4, 1.5))
@benda(400, 640, cz=0, res=1, power=0)
def kunti():
    seram(); k = mat('#d8d6cc', noise=1.6, rough=.95, coat=0); kain(0, 1.0, -2.9, .42, 1.25, k, amp=.16); s = mat('#aeb8a8', noise=2, rough=.8); ball(0, 0, 1.62, .5, s, (.9, .9, 1.15)); h = mat('#0b0a0d', rough=.35, noise=12); ball(0, .12, 1.78, .58, h, (1, .95, 1.1)); r = R(2)
    for i in range(46): a = P * (.02 + .96 * i / 45); x = math.cos(a) * .52; y = .25 - math.sin(a) * (.62 if abs(x) > .2 else .1) ; pipe([(x * .7, y * .6, 2.15), (x * 1.05, y, 1.4), (x * 1.25 + r.random() * .1, y * 1.1, .2), (x * 1.3 + r.random() * .2, y * 1.1, -.9 - r.random() * .5)], .055, h, [1, 1, .8, .1])
    [ball(q * .17, -.42, 1.66, .13, '#050505', (1, .4, 1.2)) for q in (-1, 1)]; [ball(q * .17, -.48, 1.66, .035, mat('#ff4a3a', emit=24), seg=12) for q in (-1, 1)]; ball(0, -.42, 1.34, .16, '#0a0304', (1.25, .35, 1)); 
    for q in (-1, 1): pipe([(q * .4, -.1, .85), (q * .95, -.5, .4), (q * 1.05, -1.1, .55)], .13, k, [1, 1.2, 1.5]); [pipe([(q * 1.05, -1.15, .55), (q * (1.05 + j * .07), -1.4, .5), (q * (1.05 + j * .1), -1.55, .3)], .03, s) for j in (-1, 0, 1)]
@benda(300, 420, cz=0, res=1.1, power=0)
def tuyul():
    seram(); s = mat('#9fb49a', noise=2, rough=.45, sss=.3, coat=.4); ball(0, 0, .95, .72, s, (1.05, .95, 1)); ball(0, 0, -.35, .46, s, (.95, .8, 1.15)); ball(0, 0, -.82, .46, mat('#cfc6a8', noise=4, rough=.95), (1.02, .9, .6)); [pipe([(q * .22, 0, -.9), (q * .3, -.08, -1.35), (q * .32, -.05, -1.75)], .13, s) for q in (-1, 1)]; [ball(q * .33, -.14, -1.82, .16, s, (.9, 1.4, .6)) for q in (-1, 1)]; [pipe([(q * .38, 0, -.05), (q * .75, -.3, -.25), (q * .6, -.72, .05)], .1, s) for q in (-1, 1)]; [ball(q * .72, 0, .95, .2, s, (.5, .8, 1.3)) for q in (-1, 1)]; [ball(q * .27, -.6, .95, .2, '#050505', (1, .4, 1.1)) for q in (-1, 1)]; [ball(q * .27, -.7, .95, .055, mat('#ffe066', emit=24), seg=12) for q in (-1, 1)]; ball(0, -.6, .52, .3, '#140406', (1.3, .35, .45)); [cyl(x, -.72, .58, .035, .14, '#e8e0c8', (P, 0, 0), r2=.005, bevel=0) for x in (-.24, -.12, 0, .12, .24)]
@benda(460, 640, cz=0, res=1, power=0)
def gende():
    seram(); k = mat('#1a1512', noise=6, rough=.9); r = R(4); ball(0, 0, .2, 1.35, k, (1.1, .8, 1.35)); ball(0, -.3, 1.95, .78, k, (1, .9, 1)); [pipe([(q * 1.1, 0, 1.1), (q * 1.75, -.3, -.1), (q * 1.55, -.7, -1.5)], .42, k, [1, .9, .8]) for q in (-1, 1)]; [pipe([(q * .6, 0, -1.2), (q * .75, -.1, -2.1), (q * .7, -.05, -2.9)], .5, k, [1, .85, .8]) for q in (-1, 1)]
    for i in range(420): a, b = r.random() * 2 * P, r.random() * 2 - 1; c = math.sqrt(1 - b * b); big = i % 3; o = (0, 0, .2, 1.45, 1.8) if big else (0, -.3, 1.95, .76, .76); x, y, z = o[0] + math.cos(a) * c * o[3], o[1] + math.sin(a) * c * o[3] * .75, o[2] + b * o[4]; cyl(x, y, z - .1, .06, .42, k, (math.sin(a) * .7 * c, math.cos(a) * -.7 * c + .0, 0), r2=.005, v=6, bevel=0)
    [ball(q * .28, -1.02, 2.08, .12, mat('#ff2a14', emit=26), (1.2, .5, .7), seg=16) for q in (-1, 1)]; ball(0, -.95, 1.62, .34, '#1a0406', (1.2, .4, .55)); [cyl(q * .22, -1.1, 1.68, .055, .3, '#e8dcb8', r2=.005) for q in (-1, 1)]; [cyl(q * (1.55 + j * .13), -1.0, -1.95, .06, .35, '#cfc09a', (P, 0, 0), r2=.005) for q in (-1, 1) for j in (-1, 0, 1)]
@benda(360, 640, cz=0, res=1, power=0)
def masinis():
    seram(); u = mat('#1f2a4a', noise=4, rough=.85); kain(0, 1.3, -1.7, .62, .82, u, amp=.05); [pipe([(q * .3, 0, -1.5), (q * .32, 0, -2.2), (q * .32, 0, -2.8)], .24, mat('#141a2c', rough=.9)) for q in (-1, 1)]; [ball(q * .32, -.15, -2.85, .26, '#0c0c10', (.9, 1.5, .6)) for q in (-1, 1)]; ball(0, 0, 1.25, .66, u, (1.15, .8, .5)); torus(0, 0, 1.55, .26, .09, '#0c0f1a'); ball(0, 0, 1.55, .22, '#2a0508', (1, 1, .4)); [ball(0, -.66 - i * .03, .9 - i * .5, .06, mat('#e9b44c', metal=.9, rough=.2), seg=16) for i in range(5)]; [box(q * .75, 0, 1.38, .42, .4, .08, mat('#e9b44c', metal=.8), .03) for q in (-1, 1)]
    pipe([(-.75, 0, 1.15), (-1.15, -.2, .3), (-1.1, -.6, -.2)], .2, u); pipe([(.75, 0, 1.15), (1.15, -.25, .4), (.9, -.8, .2)], .2, u); s = mat('#9fae98', noise=2, rough=.7); ball(.72, -.95, .32, .42, s, (.9, .9, 1.1)); [ball(.72 + q * .15, -1.3, .36, .06, mat('#fff3c0', emit=16), seg=12) for q in (-1, 1)]; ball(.72, -1.3, .1, .13, '#0a0304', (1.2, .4, .5)); cyl(.72, -.93, .8, .44, .2, u); cyl(.72, -1.1, .68, .5, .05, '#0c0c10'); cyl(-1.1, -.6, -.75, .22, .5, mat('#ffcf6a', emit=8)); [cyl(-1.1, -.6, z, .28, .08, '#3a3a40') for z in (-1.02, -.48)]; torus(-1.1, -.6, -.32, .16, .03, '#3a3a40', (P / 2, 0, 0))
@benda(370, 740, cz=0, res=1, power=0)
def daunP():
    world('#59685a', '#22281e', .8); light('AREA', (-4, -9, 6), 900, '#f0ffd8', 4); k = mat('#9c2318', noise=1.5, rough=.35, coat=.5)
    box(0, 0, -2.2, 3.6, .2, 2.9, k, .06); box(0, 0, 3.4, 3.6, .2, .5, k, .06); [box(q * 1.5, 0, 1.2, .6, .2, 4.2, k, .06) for q in (-1, 1)]; rm = mat('#2a2a28', rough=.6); [box(q * 1.17, -.09, 1.2, .1, .12, 4.0, rm, .04) for q in (-1, 1)]; [box(0, -.09, z, 2.4, .12, .1, rm, .04) for z in (-.77, 3.17)]; box(0, .02, 1.2, 2.3, .03, 3.9, mat('#8fb0a0', rough=.05, alpha=.16), 0); box(1.76, -.06, 0, .1, .26, 7.2, '#17171a', .04); box(1.2, -.14, -1.2, .16, .12, .5, mat('#c9c9c0', metal=.9), .03); box(-.2, -.12, -1.6, 1.7, .03, .5, '#e8dca8', .02); r = R(4); [ball(-1.6 + r.random() * 3.2, -.1, -3.4 + r.random() * 1.8, .05 + r.random() * .12, mat('#4a120c', rough=1), (1, .2, .6), seg=12) for _ in range(40)]
if __name__ == '__main__':
    ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if not ids or 'badan' in ids: lembar_badan()
    for k in ids or B:
        if k == 'badan': continue
        f, w, h, cx, cz, res, tilt, pw = B[k]; reset(); 
        if pw: studio(pw)
        ortho(w, h, res * float(os.environ.get('SKALA', 1)), cx, cz, tilt=tilt)
        try: f()
        except Exception: import traceback; print('GAGAL', k, traceback.format_exc()[-600:], flush=True); continue
        save(k, True, 'benda', 90)
