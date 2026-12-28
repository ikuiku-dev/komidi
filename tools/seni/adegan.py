"""Adegan perspektif untuk game 3D: stasiun, panggung rubik, gang malam. blender -b --factory-startup -P tools/seni/adegan.py -- [id ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from dasar import *
P = math.pi
def kamera(f, vy, tinggi):
    """f = fokus dalam piksel panggung, vy = garis cakrawala di panggung, tinggi = tinggi mata (m). Dipakai juga oleh game untuk menaruh tokoh."""
    s = bpy.context.scene; k = bpy.data.cameras.new('k'); o = bpy.data.objects.new('k', k); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, tinggi); o.rotation_euler = (P / 2, 0, 0); k.sensor_fit = 'HORIZONTAL'; k.sensor_width = 36; k.lens = f / BW * 36; k.shift_y = -((BY0 + BH / 2) - vy) / BW; k.clip_start = .05; k.clip_end = 300
    r = float(os.environ.get('SKALA', .75)); s.render.resolution_x = int(BW * r); s.render.resolution_y = int(BH * r)
A = {}
def adegan(f): A[f.__name__] = f; return f
@adegan
def kereta():
    kamera(900, 330, 1.6); world('#0a1210', '#050807', .5); ub = mat('#5b6f66', noise=1.1, rough=.45); lt = mat('#33413c', noise=.7, rough=.06, coat=1); r = R(5)
    box(0, 20, -.5, 14, 44, 1, lt, 0); box(0, 20, 3.75, 14, 44, .5, mat('#26302c', noise=1), 0)
    for s in (-1, 1):
        box(s * 3.6, 20, 1.6, .5, 44, 4.2, ub, 0)
        for j in range(6): box(s * 3.33, 20, .35 + j * .55, .03, 44, .02, '#27322e', 0)
        for i in range(44): box(s * 3.33, -1.5 + i, 1.7, .03, .025, 3.4, '#27322e', 0)
        box(s * 3.32, 20, 1.02, .05, 44, .16, mat('#8c3a2c', noise=2, rough=.5), 0)
        for i in range(7): y = 3 + i * 4.6; box(s * 2.75, y, 1.7, .5, .5, 3.5, mat('#6e7f76', noise=2, rough=.6), .06); box(s * 2.75, y, .25, .58, .58, .5, mat('#2b3330', noise=2), .04)
        for i in range(5): y = 5.2 + i * 6; box(s * 3.28, y, 1.9, .06, 1.6, .95, mat(['#c9b98c', '#a7b7a0', '#b99b86'][i % 3], noise=2, rough=.9), .02); box(s * 3.24, y, 1.95, .03, 1.2, .5, mat(['#5a2a22', '#2a4038', '#3a3350'][i % 3], noise=3, rough=.9), .01)
        for i in range(4): y = 7 + i * 9; box(s * 2.95, y, .45, .55, 1.7, .08, mat('#5b4030', noise=2), .02); [box(s * 2.95, y + q, .22, .45, .08, .45, '#2a2a2a', .01) for q in (-.6, .6)]
    for i in range(7):
        y = 2.6 + i * 5; hidup = i != 3; box(0, y, 3.42, .5, 2.0, .09, '#30383a', .02); box(0, y, 3.36, .22, 1.8, .06, mat('#eafff0', emit=9 if hidup else .15), .02)
        if hidup: l = light('AREA', (0, y, 3.3), 150 / (1 + i * .3), '#c9ffe4', 1.2); l.rotation_euler = (0, 0, 0)
    for i in range(16): ball(-2.6 + r.random() * 5.2, 2 + r.random() * 18, .004, .15 + r.random() * .6, mat('#1a2522', rough=.02, coat=1), (1.4, 1, .012))
    for i in range(60): box(-2.8 + r.random() * 5.6, 2 + r.random() * 20, .012, .05 + r.random() * .12, .04 + r.random() * .1, .006, mat(r.choice(['#8f9a90', '#5d6a63', '#a08b70']), rough=1), 0, (0, 0, r.random() * 3))
    box(0, 1.5, .012, 5.6, .32, .01, mat('#c9a01e', noise=4, rough=.8), 0); [box(-2.7 + i * .6, 1.5, .02, .28, .28, .012, mat('#7a6210', noise=4), 0) for i in range(10)]
    for s in (-1, 1): box(s * .75, 9, 2.75, .04, .04, 1.1, '#222'); 
    box(0, 9, 2.35, 2.7, .18, .72, '#101a18', .03); box(0, 8.9, 2.35, 2.55, .02, .58, mat('#d8e6d0', emit=.55), .01)
    box(0, 43, 1.5, 14, .5, 5, mat('#010202', rough=1, coat=0), 0); fog('#7fa898', .035, (8, 44, 4), (0, 21, 1.6))
@adegan
def gerbong():
    stage(); world('#3a2522', '#120c0c', .7); light('AREA', (0, -9, 9), 1500, '#ffe0b0', 5, (0, 0, -1)); light('AREA', (-8, -10, -2), 420, '#ff9a80', 5); light('AREA', (8, -9, 0), 320, '#8fb8c8', 5)
    d = mat('#a3281d', noise=.9, rough=.32, coat=.7); g = mat('#6d1810', noise=1, rough=.4); st = mat('#c4ccc8', metal=.9, rough=.25); kr = mat('#1a1a1c', rough=.6)
    L, R2, T, Bw = X(170), X(910), Z(96), Z(812)
    box((BX0 / 100 - 5.4 + L) / 2 - 2, 0, 0, L - (BX0 / 100 - 5.4) + 4, 1, 40, d, 0); box((R2 + 12) / 2 + 1, 0, 0, 12 - R2 + 2, 1, 40, d, 0); box(0, 0, (T + 14) / 2, R2 - L, 1, 14 - T, d, 0); box(0, 0, (Bw - 16) / 2, 30, 1, Bw + 16, mat('#2f3436', noise=1.5, rough=.35), 0)
    for a, b in ((L, 1), (R2, 1)): box(a, -.52, (T + Bw) / 2, .22, .3, T - Bw + .4, kr, .06); 
    box(0, -.52, T, R2 - L + .4, .3, .24, kr, .06); box(0, -.6, Bw - .1, R2 - L + .5, .5, .3, st, .05); [box(L + .4 + i * .42, -.87, Bw - .1, .2, .03, .16, '#e0b02a', .01) for i in range(17)]
    for s in (-1, 1): 
        x = s * 4.72; cyl(x, -1.5, 0, .1, 40, st); [ball(x, -1.5, z, .16, st) for z in (T + .6, Bw - .5)]
        box(s * 6.9, -.55, Z(260), 3.2, .2, 3.4, kr, .3); box(s * 6.9, -.68, Z(260), 2.8, .1, 3.0, mat('#0c1716', rough=.04, coat=1), .25)
    box(0, -.75, Z(26), 7.6, .5, 1.18, '#0d0d10', .12); box(0, -1.02, Z(26), 7.2, .04, .9, mat('#1a0c06', rough=.3), .04)
    for i in range(30): box(-14 + i, -8, Z(860), .96, 14, .3, mat(['#3a3f41', '#33383a'][i % 2], noise=2, rough=.35), .02)
    for x in (-8.5, -6.4, 6.4, 8.5): cyl(x, -2, Z(-230), .05, 1.6, '#caa05a'); torus(x, -2, Z(-110), .42, .08, '#f3ead0', (P / 2, 0, 0))
    r = R(3); [ball(-10 + r.random() * 20, -.5, -11 + r.random() * 20, .05 + r.random() * .16, mat('#5a120b', rough=1), (1, .1, .7), seg=10) for _ in range(120)]
@adegan
def rubik():
    kamera(1500, 250, 2.6); world('#2a1c5c', '#0f0a24', .6); light('AREA', (-5, 3, 8), 1300, '#ffe0c0', 4, (0, 9, 0)); light('AREA', (6, 4, 6), 900, '#9fb0ff', 4, (0, 9, 0)); r = R(7)
    box(0, 11, -.3, 24, 13, .6, mat('#3a2a80', rough=.18, coat=1, noise=.5), .1); box(0, 9, .02, 9, 7, .06, mat('#15131f', noise=12, rough=.95, coat=0), .1)
    for s in (-1, 1): box(s * 4.42, 9, .06, .1, 6.8, .03, mat('#ffb13c', emit=2.5), .01)
    box(0, 6.6, .2, 3.6, 1.0, .28, mat('#23252e', rough=.4), .12); [cyl(s * 1.35, 6.5, .36, .34, .06, mat('#3aa7ff', emit=1.6)) for s in (-1, 1)]; box(0, 6.45, .36, 1.3, .5, .06, '#0c1a12', .03)
    box(0, 34, 5, 90, .5, 40, mat('#1a1240', noise=.3), 0)
    for i in range(90): ball(-26 + r.random() * 52, 24 + r.random() * 8, -5 + r.random() * 20, .1 + r.random() * .34, mat(r.choice(['#ff6fb0', '#ffd24a', '#5fd0ff', '#ffffff', '#b07aff']), emit=5), seg=14)
    for i in range(9): x = -16 + i * 4; box(x, 30, 6, .2, .2, 20, mat(['#ff5fa0', '#5f8bff'][i % 2], emit=5), 0)
    for k in range(3):
        for i in range(30): x = -17 + i * 1.18 + r.random() * .3; ball(x, 21 + k * 1.6, -1.2 + k * .8, .5, mat('#0d0a1c', rough=1)); cyl(x, 21 + k * 1.6, -2.2 + k * .8, .7, 1.6, mat('#0d0a1c', rough=1), r2=.45)
    c = bpy.context.scene.camera.data; c.dof.use_dof = True; c.dof.focus_distance = 8.6; c.dof.aperture_fstop = .35
@adegan
def apes():
    kamera(1150, 470, 1.5); world('#1a2350', '#3a2a5c', .5, '#101638'); ub = mat('#5c5a66', noise=1.4, rough=.35, coat=.5); r = R(4); light('SUN', (-6, -8, 12), .8, '#a9b8ff', 4)
    box(0, 14, -.5, 30, 40, 1, mat('#4a4a58', noise=1, rough=.18, coat=.9), 0)
    for j in range(16):
        for i in range(-6, 7): box(i * 1.05 + (j % 2) * .5, 3 + j * 1.05, .0, 1.0, 1.0, .06, ub, .03)
    for s in (-1, 1):
        for k in range(4):
            y = 7 + k * 6.6; w = 6.2; h = 6 + (k * 37 % 5); x = s * (7.2 + (k % 2) * .3); c = ['#b5634a', '#d9a866', '#7a8f9c', '#a8785c', '#8f6f9a', '#c9805a'][(k + (s > 0) * 3) % 6]; box(x, y, h / 2, w, 6.4, h, mat(c, noise=.8, rough=.85), .05); fx = x - s * (w / 2 + .05)
            box(fx, y - 1.2, 1.35, .12, 2.6, 2.5, mat('#2a1c18', rough=.6), .04); box(fx - s * .02, y - 1.2, 1.5, .1, 2.2, 1.7, mat('#ffcf7a', emit=2.6), .03)
            [box(fx - s * (.5 + q * .1), y - 1.2, 2.9 - q * .1, 1.3, 3.0, .08, ['#c0392b', '#f3ead0'][q % 2], .02, (0, s * .35, 0)) for q in range(1)]; box(fx, y + 1.9, 1.1, .1, 1.1, 2.2, '#4a2f22', .03)
            for a in range(2):
                for b in range(int((h - 3) / 1.7)): lit = r.random() < .6; box(fx, y - 1.5 + a * 2.8, 4.1 + b * 1.7, .1, 1.1, 1.0, mat('#ffd98a' if lit else '#28304a', emit=1.8 if lit else 0, rough=.1), .02); box(fx - s * .08, y - 1.5 + a * 2.8, 3.55 + b * 1.7, .3, 1.3, .1, '#e8dcc0', .02)
            box(fx - s * .5, y + .8, 3.5, .9, .12, 1.1, '#23202c', .04); box(fx - s * .5, y + .72, 3.5, .8, .03, 1.0, mat(['#ff5f7a', '#5fd0ff', '#ffd24a', '#8aff9a'][k], emit=3), .03)
    for k in range(4):
        y = 6 + k * 5; pts = [(-4 + i, y, 5.2 - math.sin(i / 8 * P) * .9) for i in range(9)]; pipe(pts, .025, '#1a1520'); [ball(p[0], y, p[2] - .3, .2, mat(['#ff8a5a', '#ffd98a'][i % 2], emit=9), (1, 1, 1.15), seg=18) for i, p in enumerate(pts)]; light('POINT', (0, y, 4), 160, '#ffb87a', 1)
    for s in (-1, 1): cyl(s * 3.5, 5.4, 1.6, .07, 3.2, '#23252e'); ball(s * 3.5, 5.4, 3.35, .28, mat('#fff0c8', emit=12), seg=20); light('POINT', (s * 3.3, 5.2, 3.2), 260, '#ffd9a0', .4)
    box(-3.2, 8, .5, .9, .9, 1, mat('#6b8f5a', noise=3), .05); [ball(-3.2 + r.random() * .6 - .3, 8 + r.random() * .5, 1.2 + r.random() * .4, .32, mat('#3f8f4c', noise=4)) for _ in range(6)]; box(3.1, 9, .42, 1.0, .8, .84, mat('#a5702f', noise=2), .04); box(3.2, 9, 1.1, .7, .6, .56, mat('#b9803a', noise=2), .04)
    ball(-3, 80, 26, 3.4, mat('#fff3cf', emit=4), seg=40); [ball(-45 + r.random() * 90, 95, 14 + r.random() * 50, .08 + r.random() * .1, mat('#fff', emit=10), seg=6) for _ in range(90)]
    light('AREA', (0, -1, 7), 420, '#ffe6c8', 3, (0, 5, 0)); fog('#ffc8a0', .006, (16, 40, 10), (0, 22, 4))
if __name__ == '__main__':
    ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for k in ids or A:
        reset()
        try: A[k]()
        except Exception: import traceback; print('GAGAL', k, traceback.format_exc()[-700:], flush=True); continue
        save(k, k == 'gerbong')
