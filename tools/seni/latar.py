"""Latar tiap game. Jalankan: blender -b --factory-startup -P tools/seni/latar.py -- [id ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from dasar import *
P = math.pi
def sun(kind='siang'):
    if kind == 'siang': world('#58aee6', '#e6f6ff', .85, '#a9dcf5'); light('SUN', (-9, -12, 15), 4.2, '#fff1d6', 3)
    if kind == 'senja': world('#6d5fae', '#ffd9a0', .7, '#ff9d6b'); light('SUN', (-14, -8, 7), 4, '#ffc27a', 4); light('AREA', (12, -14, 8), 700, '#8fa8ff', 8)
    if kind == 'malam': world('#0b1030', '#2c3a6b', .55, '#1a2350'); light('SUN', (8, -10, 14), 1.1, '#a9c0ff', 4)
    if kind == 'ruang': world('#6a6470', '#4a4250', .7); light('AREA', (-7, -16, 14), 5200, '#ffedd0', 8, (0, 0, -2)); light('AREA', (12, -14, 2), 1900, '#b9ccff', 8, (0, 0, -4))
def tanah(y, col, tex=.7, depth=100, **k): return box(0, depth / 2 - 25.5, Z(y) - 3, 90, depth, 6, mat(col, rough=.85, noise=tex, coat=0), .05)
def pohon(x, y, z, s=1, col='#3f9a55', r=None):
    r = r or R(int(x * 99 + y * 7)); cyl(x, y, z + .7 * s, .2 * s, 1.5 * s, mat('#7a4a2a', noise=3, rough=.8), r2=.13 * s)
    for i in range(6): a = i * 1.05; q = (.75 if i < 5 else 0) * s; ball(x + math.cos(a) * q, y + math.sin(a) * q, z + (1.75 + (.7 if i == 5 else r.random() * .4)) * s, (.8 + r.random() * .25) * s, mat(col, noise=2.2, rough=.75, sss=.05), seg=24)
def cemara(x, y, z, s=1, col='#2f6b52'):
    cyl(x, y, z + .3 * s, .14 * s, .7 * s, '#5b3a24')
    for i in range(4): cyl(x, y, z + (.95 + i * .62) * s, (1.0 - i * .2) * s, 1.0 * s, mat(col, noise=3, rough=.8), r2=.06 * s, bevel=.05)
def bukit(x, y, z, r, col, flat=.45): ball(x, y, z, r, mat(col, noise=.8, rough=.85, coat=0), (1.5, 1, flat))
def awan(x, y, z, s=1, col='#ffffff'):
    r = R(int(x * 31 + z * 17)); m = mat(col, rough=.95, coat=0, sss=.3, emit=.12)
    for i in range(7): ball(x + (i - 3) * .62 * s, y + r.random() * .5, z + (math.sin((i + .5) / 7 * P) * .7 + r.random() * .15) * s, (.55 + math.sin((i + .5) / 7 * P) * .55) * s, m, seg=24)
def rumah(x, y, z, s=1, wall='#f0dcb4', roof='#c0502f', rot=0):
    def f():
        box(0, 0, 1.1, 3, 2.6, 2.2, mat(wall, noise=1.2, rough=.8)); prism([(-2, 2.1), (2, 2.1), (0, 3.6)], -1.7, 1.7, mat(roof, noise=4, rough=.7), .08); box(0, -1.32, .75, .75, .12, 1.5, '#6b4326')
        for q in (-1, 1): box(q * .98, -1.33, 1.25, .62, .1, .7, mat('#ffe7a6', emit=.5)); box(q * .98, -1.38, .82, .8, .16, .1, '#6b4326')
    group(f, (x, y, z), (0, 0, rot), s)
def batu(x, y, z, r, col='#8b8f98', seed=1): return rock(x, y, z, r, mat(col, noise=1.6, rough=.85, coat=0), seed)
def dinding(col, noise=1.0, y=1.0): return box(0, y + 1, Z(620), 60, 2, 60, mat(col, noise=noise, rough=.8, coat=0), 0)
def papan(y0, y1, cols, h=130, yy=.5, bev=.05):
    r = R(3); y = y0; i = 0
    while y < y1:
        x = BX0 - r.random() * 300 - 100
        while x < BX0 + BW + 200: w = 480 + r.random() * 380; box(X(x + w / 2), yy, Z(y + h / 2), (w - 5) * S, .4, (h - 5) * S, mat(cols[r.randrange(len(cols))], noise=1.4, rough=.55), bev); x += w
        y += h; i += 1
def lampion(x, y, z, r=.3, col='#ffd27a', e=9): ball(x, y, z, r, mat(col, emit=e), seg=20)
def untai(x0, x1, y, z, n=12, turun=1.0, cols=('#e5432d', '#ffffff'), flag=True, r=.12):
    pts = [(x0 + (x1 - x0) * i / 12, y, z - turun * math.sin(i / 12 * P)) for i in range(13)]; pipe(pts, .03, '#3a2a20')
    for i in range(n):
        t = (i + .5) / n; x = x0 + (x1 - x0) * t; q = z - turun * math.sin(t * P); c = cols[i % len(cols)]
        if flag: prism([(x - .3, q - .02), (x + .3, q - .02), (x, q - .72)], y - .03, y + .03, mat(c, rough=.6), .01)
        else: ball(x, y, q - r, r, mat(c, emit=10), seg=16)
def kerumun(y, z, n, seed=1, x0=-10, x1=10, s=1):
    r = R(seed); C = ['#e5432d', '#f2a81d', '#2f9e6e', '#2b7fc4', '#8a56c2', '#e0689a', '#12a5a5']
    for i in range(n): x = x0 + (x1 - x0) * (i + r.random() * .6) / n; h = r.random() * .3; cyl(x, y, z + (.3 + h) * s, .34 * s, .9 * s, C[r.randrange(7)], r2=.26 * s, v=20); ball(x, y, z + (1.0 + h) * s, .33 * s, ['#f3c9a0', '#c58656', '#a86b42', '#e0a878'][r.randrange(4)], seg=20); ball(x, y + .06, z + (1.12 + h) * s, .33 * s, ['#2a1c18', '#4b2e1e', '#1b2330'][r.randrange(3)], (1, 1, .85), seg=20)
L = {}
def latar(f): L[f.__name__] = f; return f
@latar
def tarik():
    sun(); tanah(640, '#d6a566', .9); r = R(5)
    for i in range(70): batu(-12 + r.random() * 24, -2 + r.random() * 7, Z(640) + .02, .06 + r.random() * .1, '#b98a52', i)
    box(0, 9, Z(640) + .1, 60, 9, .3, mat('#7cbc6a', noise=1.5, rough=.9), .1)
    for i, x in enumerate((-13, -7.5, -2, 4, 9.5, 15)): rumah(x, 13, Z(640), 1.25, ['#f3e2bd', '#cfe6d4', '#f6cfa8'][i % 3], ['#c0502f', '#8f3b2a', '#c9762f'][i % 3], (i % 3 - 1) * .15)
    for x in (-15, -10.2, -4.7, 1.2, 6.8, 12.5): pohon(x, 16, Z(640), 1.7)
    for x in (-22, -8, 8, 24): bukit(x, 38, Z(640) - 1, 13, '#79b98a')
    for i in range(6): awan(-16 + i * 6.4, 40, 9 + (i % 3) * 2.2, 1.6)
    kerumun(6, Z(640) + .1, 26, 2, -12, 12, 1.05)
    for q in (0, 1): untai(-13, 0, 3 + q, Z(20 - q * 150), 15, 1.1); untai(0, 13, 3 + q, Z(20 - q * 150), 15, 1.1)
@latar
def keong():
    sun(); r = R(8); dinding('#6da34d', 1.4, .8)
    for i in range(8): y = 150 + i * 92; box(0, .6, Z(y), 40, .5, .80, mat(['#cf9a60', '#bf8850'][i % 2], noise=1.3, rough=.85, coat=0), .1); box(0, .35, Z(y + 46), 40, .4, .12, mat('#5f9a44', noise=3, rough=.9), .05)
    for k in range(2):
        for i in range(16): box(X(951 + k * 23), .3, Z(127 + i * 46), .23, .12, .46, '#f6f2e8' if (i + k) % 2 else '#23262e', .01)
    for i in range(260):
        x = -11 + r.random() * 22; y = r.choice([-430 + r.random() * 500, 870 + r.random() * 900]); t = r.random()
        if t < .6: cyl(x, .5, Z(y), .03, .5, mat('#7cc35c'), r2=.005, rot=(.9 + r.random() * .4, r.random() - .5, 0), v=8)
        elif t < .85: q = .1 + r.random() * .06; c = r.choice(['#ffffff', '#ffd24a', '#ff9db8']); [ball(x + math.cos(a * 1.256) * q, .3, Z(y) + math.sin(a * 1.256) * q, q * .62, c, seg=12) for a in range(5)]; ball(x, .24, Z(y), q * .5, '#f2a81d', seg=12)
        else: batu(x, .4, Z(y), .15 + r.random() * .25, '#9aa08f', i)
@latar
def raja():
    world('#3a2350', '#1c1030', .5); light('AREA', (-7, -15, 12), 3000, '#ffd9a0', 7, (0, 4, -2)); light('SPOT', (0, -7, 12), 7000, '#ffe2a8', 42, (0, 1, Z(400))); light('AREA', (9, -8, 2), 350, '#a37bff', 5)
    st = mat('#6a4a68', noise=1.2, rough=.7); box(0, 14, Z(640) - .5, 60, 80, 1, mat('#7a4a6c', noise=.8, rough=.22), 0); box(0, 14, 6, 60, 1, 40, mat('#4a2c4e', noise=.8), 0)
    for i in range(-5, 6):
        x = i * 3.4 + (1.7 if i >= 0 else -1.7) * 0; 
        if abs(x) < 3: continue
        cyl(x, 6, 5, .62, 22, st); cyl(x, 6, Z(640) + .3, .9, .7, '#caa05a'); torus(x, 6, Z(640) + .8, .66, .09, '#e9b44c'); box(x, 5.2, 4.2, 1.1, .08, 4.2, mat(['#a3283f', '#3c3f8f'][i % 2]), .02); prism([(x - .55, 2.1), (x + .55, 2.1), (x, 1.4)], 5.16, 5.24, mat(['#a3283f', '#3c3f8f'][i % 2]), 0)
    for x in (-5.2, 5.2): cyl(x, 2, Z(640) + 1.2, .07, 2.4, '#caa05a'); cyl(x, 2, Z(640) + 2.4, .4, .25, '#caa05a', r2=.55); ball(x, 2, Z(640) + 2.7, .22, mat('#ffb347', emit=22), (1, 1, 1.5), seg=20); light('POINT', (x, 1.6, Z(640) + 3), 160, '#ffae5a', .3)
    ka = mat('#a81f38', noise=6, rough=.9, coat=0); box(0, 0, Z(640) + .02, 3.6, 40, .05, ka, 0)
    for q in (-1, 1): box(q * 1.7, 0, Z(640) + .04, .12, 40, .06, '#e9b44c', 0)
    for i, (w, h) in enumerate(((5.6, .35), (4.8, .35), (4.2, .8))): box(0, 2.6 + i * .3, Z(640) + .17 + i * .35 + (.2 if i == 2 else 0), w, 3.4 - i * .5, h, mat('#8a5a6e', noise=1, rough=.4), .05)
    em = mat('#f0b84a', metal=.85, rough=.25); be = mat('#b52a42', noise=8, rough=.85, coat=0); y = 2.6
    box(0, y + .3, Z(300), 2.9, .4, 3.4, em, .35); box(0, y + .05, Z(300), 2.4, .3, 2.9, be, .3); box(0, y - .3, Z(478), 2.9, 1.4, .5, be, .2)
    for q in (-1, 1): box(q * 1.72, y - .3, Z(440), .42, 1.6, .9, em, .15); ball(q * 1.72, y - 1.05, Z(400), .27, em); ball(q * 1.36, y + .3, Z(122), .3, em); ball(q * 1.36, y + .3, Z(84), .13, mat('#e5432d', rough=.1), seg=24)
    prism([(-1.2, Z(140)), (1.2, Z(140)), (.9, Z(76)), (.45, Z(112)), (0, Z(34)), (-.45, Z(112)), (-.9, Z(76))], y + .15, y + .45, em, .06)
@latar
def sumo():
    world('#9fd0ff', '#2a5f9c', .7); light('SUN', (-9, -14, 12), 3.4, '#fff3dc', 3); r = R(4)
    m = mat('#1f6fae', noise=.55, rough=.08, coat=1); box(0, 1.4, Z(620), 60, 1, 60, m, 0)
    for i in range(34):
        x = -11 + r.random() * 22; y = -430 + r.random() * 2100
        if 60 < y < 830 and abs(x) < 4.9: continue
        q = .35 + r.random() * .8; n = 7; pts = [(x + math.cos(a / n * 2 * P) * q * (1 + r.random() * .5), Z(y) + math.sin(a / n * 2 * P) * q * (.7 + r.random() * .3)) for a in range(n)]; prism(pts, .55, 1.0, mat('#eaf8ff', rough=.35, sss=.3, noise=2), .08)
@latar
def cat():
    sun('ruang'); dinding('#6d5aa6', .7); r = R(9); C = ['#e5432d', '#f2b632', '#3aa76d', '#2b7fc4']
    for i in range(46):
        x = -11 + r.random() * 22; y = -430 + r.random() * 2100; c = mat(C[r.randrange(4)], rough=.15, coat=1); q = .3 + r.random() * .7
        ball(x, 1, Z(y), q, c, (1, .12, 1), seg=24); [ball(x + math.cos(a) * q * (1.1 + r.random()), 1, Z(y) + math.sin(a) * q * (1.1 + r.random()), q * (.1 + r.random() * .25), c, (1, .2, 1), seg=16) for a in [r.random() * 6.3 for _ in range(7)]]
        if r.random() < .5: cyl(x, .97, Z(y) - q * 1.2, q * .13, q * 1.8, c, v=16); ball(x, .95, Z(y) - q * 2.1, q * .2, c, seg=16)
    box(0, -12, Z(1180), 40, 27, .4, mat('#a5703f', noise=2), .05)
    for i in range(9): x = -9 + i * 2.25; cyl(x, -1.6, Z(1180) + .95, .72, 1.4, mat('#d9dee4', metal=.6, rough=.3)); cyl(x, -1.6, Z(1180) + 1.62, .66, .1, mat(C[i % 4], rough=.1, coat=1)); ball(x + .4, -2.3, Z(1180) + 1.1, .13, mat(C[i % 4], rough=.1), (1, .4, 4), seg=16)
@latar
def suit():
    world('#ff9fb8', '#7a2f5e', .5); light('AREA', (-6, -12, 11), 1300, '#fff0dc', 6); light('SPOT', (0, -6, 13), 3800, '#fff', 50, (0, 4, Z(560))); light('AREA', (9, -9, 5), 500, '#ff8fd0', 6)
    box(0, 10, Z(610) - .4, 24, 26, .8, mat('#f0a0b4', rough=.35), .1); box(0, 10, Z(610) - 1.2, 25, 27, 1, mat('#7a2f5e', rough=.5), .1); kerumun(24, Z(610) - 1, 34, 4, -20, 20, 1.6); kerumun(27, Z(610) + .6, 34, 6, -22, 22, 1.7)
    for x in (-10.5, 10.5): box(x, 18, Z(610) + 2, .8, .8, 4.6, '#ffd24a', .15)
    for k, c in enumerate(('#ffffff', '#e5432d', '#ffffff')): cyl(0, 18, Z(610) + 1 + k * 1.35, .13, 21, c, (0, P / 2, 0))
    for i in range(16): a = i / 16 * 2 * P; prism([(0, 0), (math.cos(a) * 40, math.sin(a) * 40), (math.cos(a + .2) * 40, math.sin(a + .2) * 40)], 38, 38.2, mat('#ffc2d2' if i % 2 else '#ff8fae', rough=1, coat=0), 0).location.z = 4
    for i in range(9): x = -12 + i * 3; cyl(x, 12, Z(-250), .35, .5, '#2a2338', (.5, 0, 0)); ball(x, 11.8, Z(-250) - .22, .3, mat('#fff3c8', emit=14), (1, 1, .4), seg=20)
@latar
def kata():
    sun('ruang'); papan(-430, 1740, ['#b9793f', '#a96b35', '#c28547'], 170, .9)
    box(0, .55, Z(520), 11.2, .1, 17.4, mat('#fffaf0', rough=.9, coat=0), .02, (0, .015, 0)); box(.1, .62, Z(530), 11.2, .1, 17.4, mat('#efe3c8', rough=.9, coat=0), .02, (0, -.03, 0))
    for i in range(30): box(0, .49, Z(-280 + i * 58), 10.8, .01, .02, mat('#b9cfe0', rough=1), 0)
    box(X(60), .485, Z(520), .03, .01, 17.2, mat('#e58a8a', rough=1), 0)
    def pensil(x, y, rot, c): group(lambda: (cyl(0, 0, 0, .17, 4.6, c, v=6), cyl(0, 0, 2.5, .17, .45, '#f0cfa0', r2=.05, v=24), cyl(0, 0, 2.72, .05, .15, '#23262e', r2=.01, v=16), cyl(0, 0, -2.42, .175, .25, mat('#cfd6dd', metal=.8)), cyl(0, 0, -2.68, .16, .3, '#ff8fb0')), (X(x), .1, Z(y)), (0, rot, 0))
    pensil(-250, 300, .3, '#f2a81d'); pensil(1330, 700, -.4, '#e5432d'); pensil(260, 1290, 1.2, '#2f9e6e'); pensil(860, 1420, 1.9, '#2b7fc4')
    for x, y, c in ((90, 1420, '#ff9db8'), (1010, 1230, '#ffd24a')): box(X(x), .1, Z(y), 1.5, .5, .8, c, .15, (0, .4, 0))
    torus(X(-300), .4, Z(1000), .8, .12, '#fff'); cyl(X(1350), .3, Z(100), .95, .5, '#e8e2d6', (P / 2, 0, 0)); cyl(X(1350), .02, Z(100), .78, .05, mat('#5a3018', rough=.1, coat=1), (P / 2, 0, 0))
    for i in range(6): torus(X(560 + i * 34), .3, Z(1560 + (i % 2) * 40), .16, .035, mat('#c9d3da', metal=.9, rough=.2), (P / 2, 0, i))
@latar
def siluet():
    world('#2a1c3a', '#120a1c', .4); light('SPOT', (0, -9, 11), 11000, '#ffd9a0', 44, (0, 4, Z(420))); light('AREA', (-9, -14, 6), 2400, '#ffb08a', 6, (0, 2, -2)); light('AREA', (9, -14, 4), 1500, '#a08fff', 6, (0, 2, -3))
    box(0, 6, 4, 40, .4, 34, mat('#e8a24a', noise=.5, rough=.8), 0); r = R(2)
    for i in range(-16, 17): 
        x = i * .72; h = 0 if abs(x) > 5 else 1
        if abs(x) > 4.6: cyl(x, 3.4 + (i % 2) * .3, 0, .46, 40, mat('#9c1f3a', noise=5, rough=.85, coat=0), v=24, bevel=0)
    for i in range(9): x = -8 + i * 2; ball(x, 2.6, Z(-190), 1.25, mat('#b3263f', noise=5, rough=.85, coat=0), (1, .4, 1.1), seg=32); cyl(x + 1, 2.3, Z(-160), .1, 1.6, '#e9b44c'); ball(x + 1, 2.3, Z(-60), .2, '#e9b44c')
    box(0, 2, Z(-330), 40, 1.6, 1.6, mat('#e9b44c', metal=.7, rough=.3), .2)
    for i in range(24): box(-13 + i * 1.12, -8, Z(860) - .3, 1.08, 46, .6, mat(['#7a4526', '#6b3a1f', '#85502d'][i % 3], noise=1.5, rough=.3), .03)
    for i in range(11): x = -9 + i * 1.8; ball(x, -4, Z(860) + .15, .28, mat('#fff0c0', emit=5), seg=20)
@latar
def cerdas():
    world('#15183f', '#0c0d26', .5); light('AREA', (-6, -12, 10), 900, '#b9c4ff', 6); light('AREA', (8, -10, 4), 500, '#ff8fd8', 5)
    box(0, 16, Z(880) - .5, 60, 60, 1, mat('#1b1f58', rough=.08, coat=1), 0); box(0, 22, 6, 60, 1, 40, mat('#20246b', noise=.5), 0)
    for k, (c, q) in enumerate((('#5f7bff', 5.6), ('#ff5fb8', 7.4), ('#ffd24a', 9.2), ('#4fe0d0', 11))): torus(0, 12 + k, Z(420), q, .13, mat(c, emit=7), (P / 2, 0, 0))
    for i in range(12): x = -12 + i * 2.2; box(x, 19, 4, .25, .2, 26, mat(['#5f7bff', '#8a56ff'][i % 2], emit=2.5), .05)
    for x in (-9.5, 9.5): [box(x, 6 + i * 1.5, Z(880) + .5 + i, 5, 1.6, 2 + i * 2, mat('#2b2f86', rough=.3), .1) for i in range(3)]; kerumun(6, Z(880) + 1.5, 5, 3, x - 2, x + 2.2, 1.1); kerumun(7.5, Z(880) + 3.4, 5, 5, x - 2, x + 2.2, 1.1)
    for i in range(7): x = -9 + i * 3; cyl(x, 5, Z(-260), .4, .7, '#1a1a2e', (.4, 0, 0)); ball(x, 4.7, Z(-260) - .4, .33, mat('#fff', emit=14), (1, 1, .4), seg=20)
@latar
def hitung():
    sun('ruang'); dinding('#e7cf9c', .6, 1.6); box(0, 1.1, Z(330), 13.6, .3, 13.2, mat('#1f5a45', noise=.5, rough=.9, coat=0), 0); fr = mat('#a5682f', noise=2, rough=.45)
    for q in (-1, 1): box(q * 6.95, .85, Z(330), .5, .6, 13.8, fr, .08)
    for y in (-352, 1012): box(0, .85, Z(y), 14.4, .6, .5, fr, .08)
    box(0, .4, Z(1050), 13, 1, .16, fr, .04); [cyl(-3 + i * .9, .1, Z(1050) + .15, .07, .6, ['#fff', '#ffd24a', '#ff9db8', '#8fd3e8'][i % 4], (0, P / 2, 0), v=16) for i in range(5)]; box(3.6, .1, Z(1050) + .25, 1.3, .5, .35, '#3a4a7a', .06)
    box(0, -2.4, Z(1500), 40, 5, .5, mat('#b9793f', noise=1.5, rough=.35), .06); C = ['#e5432d', '#2b7fc4', '#2f9e6e', '#f2a81d']
    for i in range(4): box(-3.3 + (i % 2) * .2, -2.6, Z(1500) + .5 + i * .46, 3.2 - i * .2, 2, .42, C[i], .06, (0, 0, i * .12))
    ball(-3.2, -2.6, Z(1500) + 2.75, .55, mat('#e5312d', rough=.15, coat=1), (1, 1, .92)); cyl(-3.2, -2.6, Z(1500) + 3.3, .05, .4, '#5b3a22', (.2, 0, 0)); ball(-2.95, -2.6, Z(1500) + 3.35, .18, '#4fae60', (1.4, .3, .6))
    ball(3.6, -2.4, Z(1500) + 2.2, 1.25, mat('#2b86c9', noise=1.1, rough=.2)); cyl(3.6, -2.4, Z(1500) + .5, .7, .3, '#caa05a'); torus(3.6, -2.4, Z(1500) + 2.2, 1.42, .06, mat('#caa05a', metal=.8), (P / 2, .4, 0))
    cyl(.6, -2.5, Z(1500) + .85, .45, 1.2, '#ffd24a'); [cyl(.6 + math.sin(i * 1.3) * .2, -2.5, Z(1500) + 1.8, .06, 1.6, C[i % 4], (.12 * math.cos(i), .14 * math.sin(i * 2), 0), v=10) for i in range(5)]
@latar
def susun():
    sun('ruang'); papan(-430, 1740, ['#5f361d', '#6f4125', '#533018'], 190, .9); box(0, .62, Z(400), 11.4, .4, 9.6, mat('#2f7a5c', noise=9, rough=1, coat=0), .3)
    for i in range(44):
        a = i / 44 * 2 * P; x = max(-5.5, min(5.5, math.cos(a) * 8)); z = max(-4.6, min(4.6, math.sin(a) * 8)); ball(x, .42, Z(400) + z, .07, mat('#e9b44c', metal=.9, rough=.2), seg=12)
    r = R(6)
    for i in range(30):
        x = r.choice([-300 + r.random() * 180, 1160 + r.random() * 240]) if i < 12 else r.random() * 1080; y = r.random() * 1600 - 300 if i < 12 else 1010 + r.random() * 560; box(X(x), .5, Z(y), .8, .3, .8, mat('#f3dcae', noise=2, rough=.4), .1, (0, r.random() * 6, 0))
    cyl(X(200), .2, Z(1330), 1.05, 1, '#e5e0d4', (P / 2, 0, 0)); cyl(X(200), -.32, Z(1330), .88, .06, mat('#6b3a1c', rough=.06, coat=1), (P / 2, 0, 0)); torus(X(200) + 1.25, .1, Z(1330), .38, .12, '#e5e0d4', (P / 2, 0, 0))
@latar
def angka():
    world('#3b4c66', '#141a26', .5); light('AREA', (-7, -15, 12), 5200, '#e8f0ff', 8, (0, 0, -2)); light('AREA', (10, -13, 0), 3000, '#ffc27a', 6, (0, 0, -5)); r = R(7); m = [mat(c, metal=.75, rough=.32, noise=3) for c in ('#7d93a8', '#6b8096', '#8aa0b4')]
    for i in range(-9, 10):
        for j in range(15): x = i * 1.22; z = Z(-430 + 80 + j * 150); box(x, 1.2, z, 1.14, .5, 1.4, m[r.randrange(3)], .07); cyl(x + .3, .9, z, .1, .12, mat('#e9b44c', metal=.9, rough=.2), (P / 2, 0, 0), v=20); box(x - .22, .92, z, .4, .08, .22, '#1b2330', .02)
    box(0, -12, Z(1260), 40, 26, .3, mat('#39485c', rough=.12, metal=.5), 0)
    for k, (x, n) in enumerate(((-4.2, 5), (0, 3), (4.3, 6))):
        for a in range(n):
            for b in range(4 - a // 2): box(x + (b - 1.5 + (a % 2) * .3) * .98, -3 + (a % 2) * .15, Z(1260) + .32 + a * .36, .9, .5, .33, mat('#f7bd3a', metal=.95, rough=.18), .06)
@latar
def kapal():
    world('#8fd0f0', '#17608c', .7); light('SUN', (-10, -14, 11), 3.4, '#fff0d0', 3); box(0, 1.5, Z(620), 60, 1, 60, mat('#15739f', noise=.8, rough=.07, coat=1), 0); r = R(12)
    for x, y, q in ((-250, 150, 1.6), (1330, 620, 1.7), (160, 1330, 2.2), (980, 1480, 1.7), (-200, 1150, 1.3), (1250, -250, 1.4)):
        ball(X(x), 1.1, Z(y), q, mat('#f3dba0', noise=3, rough=.9), (1.2, .22, 1)); ball(X(x), .95, Z(y), q * .74, mat('#5cae5a', noise=2, rough=.8), (1.15, .3, 1)); [ball(X(x) + (r.random() - .5) * q, .5, Z(y) + (r.random() - .5) * q, q * .2, mat('#3f8f4c', noise=4), seg=16) for _ in range(6)]
        for _ in range(4): batu(X(x) + (r.random() - .5) * q * 2.6, .9, Z(y) + (r.random() - .5) * q * 2.2, .2, '#8b9298', r.randrange(9))
@latar
def lantai():
    world('#3f7fe0', '#ffe0b0', .85, '#9fd0ff'); light('SUN', (-8, -12, 12), 3.8, '#fff0d6', 3); r = R(3)
    for i in range(30): awan(-13 + r.random() * 26, 6 + r.random() * 26, Z(1500) + r.random() * 5.5 - 1, 1.3 + r.random() * 1.4)
    for i in range(7): awan(-18 + i * 6, 44, 6 + (i % 3) * 3, 1.8)
    for x, y, z, q in ((-9, 14, -1, 1), (10, 20, 1.5, 1.4), (-14, 30, 5, 1.5), (4, 34, 6.5, 1.1)): rock(x, y, z - 1.6 * q, 1.7 * q, mat('#8a6a4e', noise=1.5, rough=.9), 2, (1, 1, 1)); ball(x, y, z - .4 * q, 1.75 * q, mat('#74bd5e', noise=2, rough=.85), (1.05, 1.05, .32)); pohon(x, y, z, .75 * q)
    for x in (-6.4, 6.4): [torus(x * (1 + k * .02), 4, Z(640 - k * 170), .62, .16, ['#e5432d', '#ffd24a', '#2b7fc4', '#3aa76d', '#e0689a', '#8a56c2'][k % 6], (P / 2, 0, 0)) for k in range(5)]
@latar
def lampu():
    world('#e88a5a', '#ffe2a6', .8, '#ffc27a'); light('SUN', (-10, -10, 9), 4.2, '#ffd9a0', 3); tanah(860, '#dcb06c', .7); r = R(4)
    for i in range(60): batu(-11 + r.random() * 22, -6 + r.random() * 30, Z(860) + .02, .05 + r.random() * .1, '#b98a4e', i)
    for i, x in enumerate((-19, -13, -7, 7, 13, 19)): rumah(x, 30, Z(860), 2.3, ['#f6cfa8', '#f0b8a0', '#cfe0c8'][i % 3], ['#b5482c', '#7d3a5a', '#3f6f8a'][i % 3])
    pohon(0, 34, Z(860), 3.6, '#e58a3c'); [pohon(x, 27, Z(860), 2, '#c98a3a') for x in (-10, 10, -16, 16)]
    for x in (-12, 12): [box(x, i * 3.2 - 4, Z(860) + .9, .2, .3, 1.8, '#f6efe0', .03) or box(x, i * 3.2 - 2.4, Z(860) + 1.3, .1, 3.2, .22, '#f6efe0', .03) for i in range(9)]
    group(lambda: (box(-1, 0, 1.2, .14, .14, 2.4, '#2b7fc4'), box(1, 0, 1.2, .14, .14, 2.4, '#2b7fc4'), box(0, 0, 2.4, 2.6, .16, .16, '#2b7fc4'), box(0, 0, .7, .8, .3, .1, '#e5432d'), pipe([(-.35, 0, .7), (-.35, 0, 2.4)], .03, '#444'), pipe([(.35, 0, .7), (.35, 0, 2.4)], .03, '#444')), (-8, 14, Z(860)), (0, 0, .3), 1.4)
    group(lambda: (box(0, 0, 1.6, 1, 1, .12, '#e5432d'), [box(a, b, .8, .1, .1, 1.6, '#ffd24a') for a in (-.45, .45) for b in (-.45, .45)], box(1.5, 0, .85, 2.4, .9, .1, '#ffd24a', .03, (0, .62, 0))), (7.6, 14, Z(860)), (0, 0, -.4), 1.5)
@latar
def bom():
    world('#ffcf7a', '#c9622a', .6); light('AREA', (-7, -15, 13), 4600, '#fff0d0', 8, (0, 0, -2)); light('AREA', (10, -13, 0), 1800, '#ffb08a', 8, (0, 0, -5)); papan(-430, 1740, ['#d98a3c', '#c97a30', '#e09a4a'], 150, 1); r = R(5)
    for x, y, q in ((-280, 60, 2), (1350, 180, 2.2), (-250, 700, 1.7), (1340, 800, 1.9), (120, 1180, 2.1), (420, 1330, 1.8), (930, 1230, 2.2), (680, 1500, 1.9)):
        rot = r.random() * .4 - .2; box(X(x), .1, Z(y), q, 1.4, q, mat('#a5642c', noise=2), .06, (0, rot, 0)); [box(X(x), -.62, Z(y), q * 1.02, .12, .22, mat('#7d4a20', noise=2), .03, (0, rot + a, 0)) for a in (P / 4, -P / 4)]
    for x, y, q in ((250, 1030, .55), (1060, 1040, .6), (700, 1180, .45), (-150, 1000, .6), (1230, -200, .6)): ball(X(x), -.5, Z(y), q, mat('#23262e', rough=.18, coat=1)); cyl(X(x) + q * .6, -.5, Z(y) + q * .8, q * .22, q * .3, '#5b6470', (0, .6, 0)); ball(X(x) + q * 1.1, -.5, Z(y) + q * 1.4, .1, mat('#ffd24a', emit=30), seg=12)
@latar
def banjir():
    world('#46566b', '#a9b9c6', .6, '#7d91a3'); light('SUN', (-6, -10, 14), 1.4, '#cfe0f2', 14); r = R(6)
    for k in range(3):
        for i in range(15):
            x = -22 + i * 3.1 + r.random(); h = 6 + r.random() * 9; y = 10 + k * 9; w = 2.2 + r.random(); c = ['#5f7388', '#6d8094', '#536478'][r.randrange(3)]; box(x, y, Z(1700) + h / 2 + k * 3, w, 2.4, h + k * 6, mat(c, noise=.7, rough=.7), .04); z0 = Z(1700) + h + k * 6
            for a in range(3):
                for b in range(7):
                    if r.random() < .5: box(x + (a - 1) * w * .28, y - 1.22, z0 - .9 - b * 1.05, .32, .06, .5, mat('#ffdf9a', emit=2.2 if r.random() < .6 else .2), .01)
    for i in range(16): awan(-20 + i * 2.7, 14 + (i % 4) * 7, 8.5 + (i % 3) * .9, 2.1, '#8494a4')
@latar
def meteor():
    world('#0d0a26', '#7a3a78', .6, '#2f1b5c'); light('SUN', (-9, -9, 9), 2.4, '#ffc9a0', 3); light('AREA', (9, -15, 10), 3600, '#b98aff', 8, (0, 2, -4)); tanah(700, '#7a5480', .7); r = R(3)
    ball(7, 60, 13, 5.2, mat('#f0c890', noise=.25, rough=.8)); torus(7, 60, 13, 8, .5, mat('#e8a8b8', rough=.6), (1.2, .3, 0)); ball(-13, 70, 17, 2.4, mat('#8fb8e0', noise=.4))
    for i in range(120): ball(-34 + r.random() * 68, 90, -4 + r.random() * 44, .06 + r.random() * .1, mat('#fff', emit=12), seg=8)
    for i in range(22): rock(-16 + r.random() * 32, 7 + r.random() * 22, Z(700), .7 + r.random() * 1.9, mat('#5d3f6e', noise=1, rough=.85), i, (.8, .8, 1.7))
    for i in range(12):
        x = -11 + i * 2 + r.random(); y = 4 + r.random() * 6; [cyl(x + (k - 1) * .3, y, Z(700) + .5, .17, 1.2 + k * .4, mat(['#5fe0e0', '#ff7ad0'][i % 2], emit=1.6, rough=.1), (0, (k - 1) * .35, 0), r2=.02, v=6, bevel=0) for k in range(3)]
@latar
def jembatan():
    world('#0a1622', '#04080e', .4); light('SPOT', (0, -8, 13), 14000, '#bfe8ff', 46, (0, 6, Z(500))); light('AREA', (0, -14, 8), 3200, '#4fb8c8', 10, (0, 20, -4)); r = R(3)
    for x in (-8, 8): light('SPOT', (x, 4, 13), 9000, '#ffd28a', 26, (0, 10, Z(700)))
    for k in range(5): torus(0, 14 + k * 5, 1, 9.5, .22, mat('#e9b44c', metal=.8, rough=.3, emit=.15), (P / 2, 0, 0)); [ball(math.cos(a / 26 * 2 * P) * 9.5, 13.7 + k * 5, 1 + math.sin(a / 26 * 2 * P) * 9.5, .17, mat('#ffe2a0', emit=9), seg=10) for a in range(26)]
    box(0, 45, 4, 80, 1, 60, mat('#12303f', noise=.4), 0)
    for i in range(18): awan(-14 + r.random() * 28, 4 + r.random() * 24, Z(1500) - r.random() * 2, 1.7, '#1d4152')
    for x in (-7.5, 7.5): kerumun(16, -1.6, 7, 3, x - 2.6, x + 2.6, 1.1); box(x, 16, -2.1, 7, 2, 1, '#1b3a4a', .1); kerumun(20, .9, 7, 5, x - 2.6, x + 2.6, 1.2); box(x, 20, .4, 7, 2, 1, '#1b3a4a', .1)
@latar
def umpet():
    world('#2c2a55', '#0f0d22', .45); light('AREA', (-6, -15, 10), 3600, '#c4b0ff', 7, (0, 0, -3)); light('AREA', (9, -14, -2), 1500, '#ff9fb0', 7, (0, 0, -6)); r = R(5); dinding('#40356e', .5, .9)
    for i in range(-14, 15): box(i * .82, .85, 0, .34, .12, 40, mat('#4c4082', rough=.8), .02)
    box(0, .7, Z(-90), 40, .5, .35, mat('#6b4326', noise=2, rough=.4), .08); box(0, .7, Z(815), 40, .5, .5, mat('#6b4326', noise=2, rough=.4), .08)
    for i in range(26): box(-13 + i, -12, Z(850) - .2, .97, 26, .4, mat(['#6b472d', '#5a3a24', '#76502f'][i % 3], noise=1.5, rough=.25), .02)
    for x in (-7.2, -2.6, 2.6, 7.2): cyl(x, .2, Z(-160), .12, .5, '#caa05a'); ball(x, -.1, Z(-195), .22, mat('#ffc46b', emit=20), (1, 1, 1.4), seg=20); light('POINT', (x, -1, Z(-200)), 130, '#ffb45a', .3)
    for x in (-7.8, 7.8): box(x, .5, Z(330), 2.1, .3, 2.8, mat('#caa05a', metal=.6, rough=.3), .1); box(x, .32, Z(330), 1.7, .1, 2.4, '#2a2048', .05); ball(x, .25, Z(320), .5, mat('#d8d0e8'), (1, .2, 1.2)); [ball(x + q * .17, .13, Z(310), .08, '#1b1230', (1, .3, 1.3), seg=12) for q in (-1, 1)]
    box(0, -5, Z(1290), 7, 4, .1, mat('#8f2f4a', noise=6, rough=1, coat=0), .04)
    for i in range(5): x = -4 + i * 2; cyl(x, -5 - (i % 2), Z(1290) + .35, .13, .6, '#f3ead6'); ball(x, -5 - (i % 2), Z(1290) + .78, .09, mat('#ffb347', emit=30), (1, 1, 1.7), seg=12)
@latar
def ular():
    sun(); dinding('#7cbf57', 1.6, .8); r = R(2)
    for i in range(420):
        x = BX0 + r.random() * BW; y = -430 + r.random() * 2100
        if 40 < x < 1040 and 100 < y < 840: continue
        t = r.random()
        if t < .62: cyl(X(x), .6, Z(y), .035, .55, mat(r.choice(['#8fd66a', '#6db84e', '#5aa445'])), r2=.004, rot=(.9 + r.random() * .5, r.random() - .5, 0), v=6, bevel=0)
        elif t < .8: q = .13 + r.random() * .08; c = r.choice(['#ffffff', '#ffd24a', '#ff9db8', '#b98fe0']); [ball(X(x) + math.cos(a * 1.256) * q, .35, Z(y) + math.sin(a * 1.256) * q, q * .62, c, seg=12) for a in range(5)]; ball(X(x), .27, Z(y), q * .5, '#f2a81d', seg=12)
        elif t < .9: ball(X(x), .4, Z(y), .35 + r.random() * .4, mat('#4a9a48', noise=3, rough=.8), seg=20)
        else: batu(X(x), .5, Z(y), .2 + r.random() * .3, '#a3a89c', i)
@latar
def bos():
    world('#1a0d22', '#c04a28', .6, '#5a1f3c'); light('AREA', (0, 14, 6), 5200, '#ff6a2a', 14, (0, 0, 1)); light('AREA', (-7, -16, 12), 4200, '#ffc09a', 8, (0, 0, -3)); tanah(640, '#5a3640', .6); r = R(8); la = mat('#ff7a1c', emit=7, noise=.8)
    for i in range(26): x = -18 + r.random() * 36; y = 8 + r.random() * 26; rock(x, y, Z(640) + .3, 1 + r.random() * 2.4, mat('#4a2a3a', noise=1, rough=.9), i, (.7, .7, 1.9))
    for x, q in ((-13, 7), (0, 10), (14, 8)): cyl(x, 48, 1 + q * .3, q, q * 1.7, mat('#3a1c30', noise=.5, rough=.9), r2=q * .22, bevel=0); ball(x, 48, 1 + q * 1.13, q * .24, la, (1, 1, .5))
    for i in range(9): x = -11 + r.random() * 22; y = -2 + r.random() * 16; pts = [(x + math.cos(a) * (.8 + r.random()), y + math.sin(a) * (.6 + r.random() * .7), Z(640) + .03) for a in [k / 8 * 2 * P for k in range(8)]]; mesh(pts, [tuple(range(8))], la)
    for i in range(50): ball(-12 + r.random() * 24, 2 + r.random() * 20, Z(600) + r.random() * 12, .03 + r.random() * .05, mat('#ffae4a', emit=30), seg=8)
@latar
def benteng():
    world('#0f1c3a', '#4f7a80', .6, '#243f5c'); light('SUN', (-10, 14, 12), 2.2, '#b9d4ff', 3); light('AREA', (-7, -16, 14), 5200, '#a9c4e8', 9, (0, 4, -4)); tanah(980, '#4c6b40', .8, 110); r = R(3)
    ball(-9, 85, 15, 3.4, mat('#fff3cf', emit=3.5), seg=32)
    for i in range(80): ball(-40 + r.random() * 80, 95, 5 + r.random() * 34, .08 + r.random() * .08, mat('#fff', emit=8), seg=8)
    for i in range(60): x = r.choice([-1, 1]) * (7.5 + r.random() * 15); cemara(x, 4 + r.random() * 42, Z(980), 1.7 + r.random() * 1.1, r.choice(['#27504a', '#2f5f50', '#1f4440']))
    for i in range(20): cemara(-20 + i * 2.1, 52 + r.random() * 5, Z(980), 2.8, '#1f4440')
    for i in range(16): x = -6 + r.random() * 12; y = 2 + r.random() * 34; box(x, y, Z(980) + .5, .8, .3, 1.1, mat('#8a9298', noise=2, rough=.9), .12, (0, r.random() * .3 - .15, r.random() - .5))
    fog('#8fb0c8', .008, (90, 80, 12), (0, 40, -3))
@latar
def jungkat():
    sun(); tanah(800, '#82c568', 1.1); r = R(3)
    for x in (-20, -4, 14): bukit(x, 42, Z(800) - 1, 12, '#94cf8a')
    for i in range(12): pohon(-15 + i * 2.8, 16 + (i % 3) * 5, Z(800), 1.7 + (i % 3) * .3, ['#3f9a55', '#5fb063', '#2f8a55'][i % 3])
    for i in range(6): awan(-16 + i * 6.4, 44, 8 + (i % 3) * 2.4, 1.7)
    group(lambda: ([box(a, b, 1.1, .13, .13, 2.2, '#2b7fc4') for a in (-.7, .7) for b in (-.7, .7)], box(0, 0, 2.2, 1.6, 1.6, .14, '#ffd24a'), prism([(-1.1, 3.6), (1.1, 3.6), (0, 4.6)], -1, 1, '#e5432d'), [box(a, b, 2.9, .1, .1, 1.5, '#fff') for a in (-.7, .7) for b in (-.7, .7)], box(2.3, 0, 1.15, 3.2, 1, .12, '#e0689a', .04, (0, .7, 0))), (-7.4, 9, Z(800)), (0, 0, .3), 1.35)
    for x, y in ((6.5, 8), (9.5, 6.5)): box(x, y, Z(800) + .7, 2.2, .7, .14, mat('#a5682f', noise=2)); box(x, y + .4, Z(800) + 1.3, 2.2, .1, .7, mat('#a5682f', noise=2)); [box(x + q, y, Z(800) + .35, .12, .6, .7, '#3a4656') for q in (-.8, .8)]
    for i in range(90): x = -11 + r.random() * 22; y = -7 + r.random() * 18; ball(x, y, Z(800) + .13, .09, r.choice(['#fff', '#ffd24a', '#ff9db8']), seg=10)
@latar
def warung():
    sun('ruang'); box(0, 5, 2, 40, .4, 30, mat('#f6d59a', noise=.7, rough=.8), 0); wd = mat('#a5682f', noise=2, rough=.45); r = R(4); C = ['#e5432d', '#2f9e6e', '#f2a81d', '#2b7fc4', '#8a56c2']
    for k, y in enumerate((190, 430)):
        box(0, 4.4, Z(y), 26, 1.2, .16, wd)
        for i in range(26):
            x = -12.4 + i * 1; q = r.random(); z = Z(y) + .08
            if q < .4: cyl(x, 4.4, z + .4, .28, .8, mat(r.choice(C), rough=.15)); cyl(x, 4.4, z + .86, .24, .16, '#f3ead6')
            elif q < .65: cyl(x, 4.4, z + .3, .32, .6, '#f3ead6', r2=.38)
            elif q < .85: cyl(x, 4.4, z + .5, .17, 1, mat(r.choice(['#c0392b', '#e0a81d']), rough=.1)); cyl(x, 4.4, z + 1.1, .07, .3, '#fff')
            else: ball(x, 4.4, z + .3, .3, mat(r.choice(['#e5432d', '#6fbf4f', '#f2a81d']), rough=.3))
    for i in range(-9, 10): cyl(i * 1.2, 1.2, Z(-120), .6, 3, mat('#e5432d' if i % 2 else '#fff6e6', rough=.7), (-.9, 0, 0), v=24)
    untai(-12, 12, .2, Z(-20), 24, .5, ('#ffe2a0', '#ffd07a'), False)
    box(0, -1, Z(1080), 40, 3.4, 8.4, mat('#c07a3c', noise=1.2, rough=.5), .1); [box(-12 + i * 1.5, -2.75, Z(1080), .1, .1, 8.4, '#8a5226', .02) for i in range(17)]; box(0, -1.2, Z(672), 40, 4.2, .4, mat('#e0a566', noise=1.6, rough=.22), .1)
    box(0, -3, Z(1100), 5.4, .2, 2.4, '#2f5a48', .15); box(0, -3.05, Z(1100), 5.0, .2, 2.0, mat('#234a3a', rough=.95), .1)
@latar
def tambang():
    sun(); box(0, 1, Z(150) - 9.5, 60, 1.6, 18, mat('#6b4428', noise=.7, rough=.95, coat=0), 0); box(0, .9, Z(150), 60, 2, .36, mat('#6fbf52', noise=2.5, rough=.9), .12); r = R(4)
    for i in range(110): x = -11 + r.random() * 22; y = 230 + r.random() * 1450; rock(x, .35, Z(y), .12 + r.random() * .42, mat(r.choice(['#7d5636', '#8b8f98', '#5a3820', '#9a7a58']), noise=2, rough=.9), i, (1, .7, .8))
    for i in range(34): x = -11 + r.random() * 22; y = 700 + r.random() * 980; [cyl(X(540) + x + (k - 1) * .13, .1, Z(y), .09, .5 + k * .12, mat(r.choice(['#ffd24a', '#3b8fe0', '#e5432d', '#6fe0c0', '#c07aff']), emit=.7, rough=.08), (.9, (k - 1) * .5, 0), r2=.01, v=6, bevel=0) for k in range(3)]
    for x in (-20, -7, 9, 22): bukit(x, 38, Z(150) - 2, 11, '#8ccf86')
    for i in range(10): pohon(-14 + i * 3.1, 9 + (i % 2) * 4, Z(150), 1.1)
    for i in range(6): awan(-14 + i * 6, 40, 8.6 + (i % 2) * 2, 1.4)
    group(lambda: (box(-.9, 0, 1.2, .16, .16, 2.4, '#7a4a2a', .03, (0, .25, 0)), box(.9, 0, 1.2, .16, .16, 2.4, '#7a4a2a', .03, (0, -.25, 0)), cyl(0, 0, 2.3, .4, .2, '#c9d3da', (P / 2, 0, 0)), pipe([(0, 0, 2), (0, 0, .4)], .04, '#ddd')), (-8.6, 4, Z(150) + .1), (0, 0, 0), 1.3)
@latar
def plinko():
    world('#2a1550', '#7a2f7a', .5); light('AREA', (-7, -12, 9), 1000, '#ffd0f0', 6); light('AREA', (9, -9, 3), 700, '#7a9bff', 5); dinding('#4a2a86', .5, 1.4); r = R(3); C = ['#ff5fb8', '#ffd24a', '#5fd0ff', '#8aff9a']
    for i in range(20): a = i / 20 * 2 * P; prism([(0, 0), (math.cos(a) * 26, math.sin(a) * 26), (math.cos(a + .157) * 26, math.sin(a + .157) * 26)], 1.3, 1.42, mat('#6b3aa8', rough=.6), 0).location.z = Z(420)
    for k in range(3): [ball(math.cos(a / 44 * 2 * P) * (6.6 + k * 1.5), .9, Z(470) + math.sin(a / 44 * 2 * P) * (6.6 + k * 1.5), .15, mat(C[(a + k) % 4], emit=9), seg=12) for a in range(44)]
    for i in range(24): x = -11 + r.random() * 22; y = 930 + r.random() * 700; q = .35 + r.random() * .45; ball(x, .1, Z(y), q, mat(C[r.randrange(4)], rough=.08, coat=1))
    box(0, -2, Z(1640), 40, 6, .5, mat('#ffb0d8', rough=.2), .1)
@latar
def pancing():
    world('#7a6bc0', '#ffe0a0', .8, '#ff9f78'); light('SUN', (12, 16, 7), 3.2, '#ffcf8a', 3); light('AREA', (-8, -14, 10), 1500, '#ffd8b0', 8); ball(8, 80, 8, 3.6, mat('#fff0c0', emit=6), seg=32); r = R(3)
    box(0, 45, Z(352) - 1, 140, 84, 2, mat('#3fa0a8', noise=.6, rough=.05, coat=1), 0)
    for x, q, c in ((-24, 13, '#6a7fa0'), (-6, 10, '#7f8fae'), (16, 14, '#5f7898'), (34, 11, '#7488a6')): cyl(x, 78, Z(352) + q * .35, q, q * .95, mat(c, noise=.3, rough=.9), r2=q * .06, bevel=0, v=9)
    for i in range(22): cemara(-22 + i * 2.1, 48 + r.random() * 4, Z(352), 1.9 + r.random(), '#2f5f5c')
    for i in range(5): awan(-18 + i * 9, 74, 13 + (i % 2) * 3, 2, '#ffd8c0')
    m = bpy.data.materials.new('air'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); q = n.new('ShaderNodeMapRange'); q.inputs[1].default_value = Z(1650); q.inputs[2].default_value = Z(360); c = n.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].color = srgb('#06303f'); c.color_ramp.elements[1].color = srgb('#2fa3ae'); l.new(g.outputs['Position'], s.inputs[0]); l.new(s.outputs[2], q.inputs[0]); l.new(q.outputs[0], c.inputs[0]); l.new(c.outputs[0], b.inputs['Base Color']); l.new(c.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .75; b.inputs['Roughness'].default_value = 1
    box(0, 1, Z(352) - 9, 60, .4, 18, m, 0); box(0, -1.4, Z(1600) - 1, 60, 5, 2, mat('#c9a76a', noise=1.5, rough=.95), .1)
    for i in range(26): x = -11 + r.random() * 22; z = Z(1600); c = r.choice(['#ff7a8a', '#ffb347', '#c07aff', '#5fd08a']); [pipe([(x, -1.2, z), (x + math.sin(k) * .3, -1.2, z + .6), (x + math.sin(k * 2) * .6, -1.2, z + 1 + r.random())], .09, mat(c, rough=.5), [1.2, 1, .4]) for k in range(4)]
    for i in range(12): rock(-11 + r.random() * 22, -.6, Z(1600), .4 + r.random() * .6, mat('#5a7078', noise=2, rough=.9), i)
    for i in range(16): x = -10 + r.random() * 20; pts = [(x + math.sin(k * .9 + i) * .22, .5, Z(1600) + k * .7) for k in range(6)]; pipe(pts, .1, mat('#2f8f6a', rough=.5), [1, 1, .9, .7, .5, .1])
@latar
def kebun():
    sun(); tanah(860, '#7cc460', 1.2); r = R(6)
    for i in range(-14, 15): box(i * .85, 17, Z(860) + 1.2, .6, .16, 2.4, '#fdf6e6', .1); 
    for z in (.7, 1.8): box(0, 17.2, Z(860) + z, 26, .1, .2, '#f0e6d0', .03)
    for i in range(11): pohon(-15 + i * 3, 23 + (i % 3) * 3, Z(860), 2.1, ['#3f9a55', '#6fbf63', '#ff9db8', '#2f8a55'][i % 4])
    for x in (-20, 2, 22): bukit(x, 48, Z(860) - 1, 13, '#a4d98c')
    for i in range(6): awan(-16 + i * 6.4, 50, 9 + (i % 3) * 2.6, 1.8)
    rumah(9, 25, Z(860), 2, '#fff0d0', '#c0502f', -.2)
    for i in range(200): x = -11 + r.random() * 22; y = -8 + r.random() * 24; c = r.random(); (cyl(x, y, Z(860) + .15, .03, .4, '#8fd66a', r2=.003, v=6, bevel=0) if c < .8 else ball(x, y, Z(860) + .12, .08, r.choice(['#fff', '#ffd24a', '#ff9db8']), seg=8))
    group(lambda: (cyl(0, 0, .5, .5, 1, mat('#5fa8d8', metal=.4)), pipe([(.4, 0, .4), (.9, 0, .9), (1.2, 0, 1.2)], .07, mat('#5fa8d8', metal=.4)), torus(-.5, 0, .7, .4, .06, mat('#5fa8d8', metal=.4), (P / 2, 0, 0))), (-7.6, 3, Z(860)), (0, 0, .2), 1.4)
if __name__ == '__main__':
    ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for k in ids or L:
        reset(); stage()
        try: L[k]()
        except Exception as e: import traceback; print('GAGAL', k, traceback.format_exc()[-500:], flush=True); continue
        save(k)
