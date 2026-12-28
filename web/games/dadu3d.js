// Dapur 3D untuk Potong Dadu: talenan, balok foto, pisau, dan dua koki. Diolah dari proyek Potong Dadu.
// Semua fungsi menerima `T` (three.js) yang baru dimuat saat game ini dibuka.
import { clamp, lerp, rnd } from './util.js';
export const SIZE = 4.3, HEIGHT = 0.42; const MAX = 240, NC = 8, PX = 1 / 26, TILT = -0.56, U = 132, CY = 2.42, PY = 275, POSE = ['idle', 'blink', 'chop', 'wow', 'cheer'];
const NAMA = ['board', 'counter', 'knife_cleaver', 'knife_gold', 'knife_neon', 'knife_steel', 'lantern', 'miso', 'noren', 'plate', 'prop_bowl', 'prop_chili', 'prop_jars', 'prop_neko', 'prop_pot', 'prop_scallion', 'prop_shaker', 'prop_soy', 'skyline', 'wood_dark', 'wood_mid', 'yuzu', 'dishes'], img = {};
/** Memuat gambar satu kali; yang gagal dicoba lagi beberapa kali. */
export function muatGambar() { for (const n of NAMA) if (!img[n]) { const i = (img[n] = new Image()); let k = 0; i.onerror = () => { if (k++ < 4) setTimeout(() => { i.src = `/art/dadu/${n}.png?${k}`; }, 1500 * k); }; i.src = `/art/dadu/${n}.png`; } }
export const gambar = (n) => (img[n]?.complete && img[n].naturalWidth ? img[n] : null), lengkap = () => NAMA.every(gambar);
const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const keluar = (t) => 1 - (1 - t) ** 3, tengah = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), balik = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

// Satu kali gambar berisi puluhan ribu kubus. Posisi dan warna dibaca dari tekstur, jadi CPU hanya mengirim garis potong dan warna rata-rata.
const vert = /* glsl */`
uniform highp sampler2D uB, uC; uniform int uCols; uniform float uSize, uH, uRelief, uWave; uniform vec4 uCut[${NC}];
varying vec3 vCol; varying vec2 vF; varying vec3 vN; varying vec2 vP; varying float vFlash;
void main(){
  int c=gl_InstanceID%uCols, r=gl_InstanceID/uCols;
  float x0=texelFetch(uB,ivec2(c,0),0).r, x1=texelFetch(uB,ivec2(c+1,0),0).r, y0=texelFetch(uB,ivec2(r,1),0).r, y1=texelFetch(uB,ivec2(r+1,1),0).r;
  vCol=texelFetch(uC,ivec2(c,r),0).rgb; vec2 cell=vec2(x1-x0,y1-y0)*uSize;
  vec2 gap=min(vec2(.022),cell*.05), ctr=vec2((x0+x1)*.5-.5,.5-(y0+y1)*.5)*uSize, off=vec2(0.); float hop=0.; vFlash=0.;
  for(int i=0;i<${NC};i++){ vec4 k=uCut[i]; if(k.w<=0.)continue; float p=(k.y-.5)*uSize*(k.x<.5?1.:-1.), d=(k.x<.5?ctr.x:ctr.y)-p, e=exp(-k.z*8.)*k.w, near=exp(-abs(d)*2.6);
    float push=sign(d)*e*near*.17; if(k.x<.5)off.x+=push; else off.y+=push; hop+=e*exp(-abs(d)*5.)*.2*abs(sin(k.z*22.)); vFlash+=exp(-k.z*15.)*exp(-abs(d)*16.)*k.w; }
  float lum=dot(vCol,vec3(.3,.59,.11)), wave=uWave<0.?0.:exp(-pow(length(ctr)-uWave*5.5,2.)*5.)*.42;
  float h=uH*(1.+uRelief*(lum-.35)*1.7);
  vec3 p=vec3(ctr+off+position.xy*(cell-gap),(position.z+.5)*h+hop+wave); vFlash+=wave*.35;
  vN=normal; vF=uv; vP=ctr; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`, frag = /* glsl */`
uniform vec4 uKnife; uniform float uGold, uGray; varying vec3 vCol; varying vec2 vF; varying vec3 vN; varying vec2 vP; varying float vFlash;
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
void main(){
  vec3 c=lin(vCol); c=mix(c,vec3(dot(c,vec3(.25,.65,.1))),uGray); vec2 px=fwidth(vF); float fade=smoothstep(.42,.1,max(px.x,px.y));
  if(vN.z>.5){ vec2 b=vec2(max(.045,1.2*px.x),max(.045,1.2*px.y)); float hi=max(step(vF.x,b.x),step(1.-b.y,vF.y)), lo=max(step(1.-b.x,vF.x),step(vF.y,b.y));
    c=mix(c,c*1.45+.025,hi*fade*.8); c=mix(c,c*.5,lo*fade*.8); c*=1.+.05*(vF.y-vF.x);
    float d=uKnife.x<.5?vP.x-uKnife.y:vP.y-uKnife.y; c*=1.-uKnife.z*.5*exp(-d*d*9.);
  } else c*=vN.y<-.5?.36+.2*vF.y:(vN.x<-.5?.6:.45);
  c+=vec3(1.,.82,.5)*min(vFlash,1.4)*.55; c=mix(c,c*vec3(1.25,1.02,.6)+vec3(.05,.03,0.),uGold);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
function balok(T, P) {
  const g = new T.BoxGeometry(1, 1, 1), ig = new T.InstancedBufferGeometry(); ig.index = g.index; for (const k of ['position', 'normal', 'uv']) ig.setAttribute(k, g.attributes[k]); ig.instanceCount = 1;
  const edge = new Float32Array((MAX + 1) * 2), tB = new T.DataTexture(edge, MAX + 1, 2, T.RedFormat, T.FloatType), col = new Uint8Array(MAX * MAX * 4), tC = new T.DataTexture(col, MAX, MAX); for (const t of [tB, tC]) { t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; P.hapus.push(t); }
  const cuts = Array.from({ length: NC }, () => new T.Vector4(0, 0, 9, 0)); let ci = 0, m = null;
  const u = { uB: { value: tB }, uC: { value: tC }, uCols: { value: 1 }, uSize: { value: SIZE }, uH: { value: HEIGHT }, uRelief: { value: 0 }, uWave: { value: -1 }, uCut: { value: cuts }, uKnife: { value: new T.Vector4() }, uGold: { value: 0 }, uGray: { value: 0 } }, mesh = new T.Mesh(ig, new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag })); mesh.frustumCulled = false;
  const sync = () => { if (!m || (!m.bake() && !m.baru)) return; m.baru = false; const { cols, rows, n } = m, nc = cols.length - 1, nr = rows.length - 1; for (let i = 0; i <= nc; i++) edge[i] = cols[i] / n; for (let i = 0; i <= nr; i++) edge[MAX + 1 + i] = rows[i] / n; for (let r = 0; r < nr; r++) col.set(m.colors.subarray(r * n * 4, (r * n + nc) * 4), r * MAX * 4); tB.needsUpdate = tC.needsUpdate = true; u.uCols.value = nc; ig.instanceCount = nc * nr; };
  return { mesh, u, set(x) { m = x; m.baru = true; this.n = x.n; u.uRelief.value = 0; u.uWave.value = -1; u.uGold.value = 0; cuts.forEach((c) => (c.w = 0)); sync(); }, kick(axis, f, s) { cuts[ci++ % NC].set(axis, f, 0, s); }, update(dt) { for (const c of cuts) c.z += dt; sync(); } };
}

export function dapur(T, P) {
  const V3 = T.Vector3, scene = P.scene, col = new T.Color(); scene.environment = null; scene.background = new T.Color('#120c2c'); P.polos = P.bayang = true;
  const tex = (n, rx = 0, ry = 0) => { const t = new T.Texture(img[n]); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.NearestMipmapLinearFilter; t.anisotropy = 4; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } t.needsUpdate = true; P.hapus.push(t); return t; };
  const std = (n, rx, ry, o = {}) => new T.MeshStandardMaterial({ map: tex(n, rx, ry), roughness: 0.82, ...o }), add = (m, x, y, z, p = scene) => { m.position.set(x, y, z); p.add(m); return m; }, kotak = (w, h, d, mat, x, y, z, p) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return add(m, x, y, z, p); };
  const spr = (n, o = {}) => { const i = img[n], w = (o.w || i.width) * PX * (o.s || 1), h = i.height * PX * (o.s || 1), map = tex(n); map.minFilter = T.LinearMipmapLinearFilter; if (o.frames) map.repeat.x = 1 / o.frames; const m = new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), new T.MeshLambertMaterial({ map, emissive: o.emissive || '#8a7a90', emissiveMap: map, alphaTest: 0.5, side: T.DoubleSide })); m.castShadow = true; return m; };
  // kamera: 1 satuan dunia = 132 satuan panggung di sekitar talenan; area layar penuh diambil lewat setViewOffset
  const fov = 28, tan = Math.tan((fov * Math.PI) / 360), jauh = 1080 / U / 2 / tan, cam = (P.cam = new T.PerspectiveCamera(fov, 1, 1, 80)), mata = new V3(0, CY + jauh * 0.07, jauh), lihat = new V3(0, CY, 0); let kk = '';
  const dasar = () => { cam.position.copy(mata); cam.lookAt(lihat); cam.updateMatrixWorld(); }; dasar();
  const ukur = (v) => { const k = [v.x0, v.y0, v.w, v.h].join(); if (k === kk) return; kk = k; P.kotak = { X: v.x0, Y: v.y0, W: v.w, H: v.h }; cam.aspect = 1; cam.setViewOffset(1080, 1080, v.x0, v.y0 - PY + 540, v.w, v.h); cam.updateProjectionMatrix(); };
  const dunia = (x, y, z) => { dasar(); const d = new V3(((x - 540) / 540) * tan, (-(y - PY) / 540) * tan, -1).applyQuaternion(cam.quaternion); return mata.clone().addScaledVector(d, (z - mata.z) / d.z); };

  // ruangan
  add(new T.Mesh(new T.PlaneGeometry(52, 29.25), new T.MeshBasicMaterial({ map: tex('skyline'), color: '#c9bcdc' })), 0, 8, -15);
  const dark = std('wood_dark', 1, 3); for (const x of [-9.6, -4.75, 4.75, 9.6]) kotak(0.42, 11, 0.42, dark, x, 3, -3.1); kotak(30, 0.4, 0.5, std('wood_mid', 11, 0.5), 0, 6.95, -3);
  const noren = [-9.7, -3.25, 3.25, 9.7].map((x) => { const map = tex('noren'), w = 6.4, m = add(new T.Mesh(new T.PlaneGeometry(w, (w * 44) / 168, 28, 5), new T.MeshLambertMaterial({ map, emissive: '#705868', emissiveMap: map, alphaTest: 0.5, side: T.DoubleSide })), x, 5.95, -2.9); m.userData.p = m.geometry.attributes.position.array.slice(); return m; });
  const lampu = [[-6.6, 4.4, 1], [6.6, 4.4, 1], [-8.6, 3.9, 0.8], [8.6, 3.9, 0.8]].map(([x, y, s]) => { const m = spr('lantern', { emissive: '#ffffff', s }); m.castShadow = false; m.geometry.translate(0, -50 * PX * s, 0); add(m, x, y + 50 * PX * s, -2.55); kotak(0.03, 6.9 - y - 50 * PX * s, 0.03, dark, x, (6.9 + y + 50 * PX * s) / 2, -2.6); return m; });
  const rak = std('wood_mid', 1.6, 0.2); for (const s of [-1, 1]) { kotak(4.4, 0.16, 0.9, rak, s * 7.15, 1.9, -3); ['jars', 'neko', 'bowl', 'soy'].forEach((p, i) => add(spr('prop_' + p, { s: 0.85 }), s * 7.15 + (i - 1.5) * 1.12, 1.97, -2.8)); }
  kotak(30, 24, 6.6, [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? std('counter', 6, 1.32, { roughness: 0.42 }) : std('wood_mid', 8, 6.4))), 0, -12, 0.2);
  for (const s of [-1, 1]) { add(spr('prop_pot', { s: 1.1 }), s * 5.2, 0, 0.6); add(spr('prop_jars', { s: 1.05 }), s * 7.4, 0, 0.9); add(spr(s < 0 ? 'prop_bowl' : 'prop_neko', { s: 1.1 }), s * 6.4, 0, 2.2); }
  // talenan
  const tray = add(new T.Group(), 0, CY, 0.62); tray.rotation.x = TILT; const side = std('board', 1, 0.08, { color: '#c98a55' }), papan = kotak(5.05, 5.05, 0.34, [side, side, side, side, std('board', 0, 0, { roughness: 0.7 }), side], 0, 0, -0.17, tray); papan.castShadow = true;
  const [bc, bx] = kanvas(64), gr = bx.createRadialGradient(32, 32, 22, 32, 32, 32); gr.addColorStop(0, 'rgba(50,16,20,.75)'); gr.addColorStop(1, 'rgba(50,16,20,0)'); bx.fillStyle = gr; bx.fillRect(0, 0, 64, 64); const alas = add(new T.Mesh(new T.PlaneGeometry(SIZE * 1.16, SIZE * 1.16), new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), transparent: true, depthWrite: false })), 0.05, -0.08, 0.01, tray);
  const B = balok(T, P), hold = new T.Group(); hold.add(B.mesh); tray.add(hold); hold.visible = alas.visible = false;
  // koki
  const koki = ['miso', 'yuzu'].map((n, i) => { const m = add(spr(n, { w: 104, frames: POSE.length, emissive: '#a294a4' }), i ? 3.2 : -3.2, 0, -1.55); m.userData = { pose: 'idle', until: 0, hop: 0, blink: 1 + i * 1.7 }; return m; });
  // pisau dibuat dari piksel gambarnya
  const pisau = new T.Group(), miring = new T.Group(), bilah = {}; pisau.add(miring); tray.add(pisau); { const s = 0.056; for (const k of ['steel', 'cleaver', 'gold', 'neon']) { const im = img['knife_' + k], [, x] = (() => { const a = kanvas(im.width, im.height); a[1].drawImage(im, 0, 0); return a; })(), d = x.getImageData(0, 0, im.width, im.height).data, parts = [], w = new T.Color(); for (let y = 0; y < im.height; y++) for (let i = 0; i < im.width;) { const o = (y * im.width + i) * 4; if (!d[o + 3]) { i++; continue; } let j = i + 1; while (j < im.width && d[(y * im.width + j) * 4] === d[o] && d[(y * im.width + j) * 4 + 1] === d[o + 1] && d[(y * im.width + j) * 4 + 3]) j++; const g = new T.BoxGeometry((j - i) * s, s, i < 29 ? 0.24 : 0.07).translate(((i + j) / 2 - 58) * s, (im.height - 2 - y - 0.5) * s, 0); w.setRGB(d[o] / 255, d[o + 1] / 255, d[o + 2] / 255, T.SRGBColorSpace); const c = new Float32Array(72); for (let q = 0; q < 24; q++) w.toArray(c, q * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); parts.push(g); i = j; }
    const m = new T.Mesh(T.mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.05, roughness: 0.4, emissive: k === 'neon' ? '#1a8a9a' : k === 'gold' ? '#5a3000' : '#46506e' })); parts.forEach((g) => g.dispose()); m.castShadow = true; m.visible = k === 'steel'; miring.add(m); bilah[k] = m; } }
  const kn = { axis: 0, pos: 0, z: 3, rot: Math.PI / 2, show: 0, want: 0 };
  // serpihan
  const N = 420, pm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ emissive: '#555555' }), N), ps = Array.from({ length: N }, () => ({ l: 0, p: new V3(), v: new V3(), r: new V3(), w: new V3(), s: 0, g: 9, m: 1 })), D = new T.Object3D(); let pi = 0; pm.frustumCulled = false; pm.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < N; i++) pm.setColorAt(i, col); scene.add(pm);
  const emit = (p, v, c, s = 0.08, l = 1, g = 9) => { const i = pi++ % N, q = ps[i]; q.p.copy(p); q.v.copy(v); q.r.random().multiplyScalar(6); q.w.randomDirection().multiplyScalar(7); q.s = s; q.l = q.m = l; q.g = g; pm.setColorAt(i, col.set(c)); pm.instanceColor.needsUpdate = true; }, lokal = (x, y, z) => tray.localToWorld(new V3(x, y, z));
  // cahaya
  scene.add(new T.HemisphereLight('#a8a0e8', '#5a2c30', 1.15)); const key = new T.DirectionalLight('#ffd9a8', 2.5); key.position.set(-5, 10, 9); key.target.position.set(0, 1.5, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -5, near: 1, far: 30 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; scene.add(key, key.target); P.hapus.push(key);
  const pl = [-1, 1].map((s) => add(new T.PointLight('#ff8a4a', 5, 8, 1.6), s * 3.3, 5.2, 0.2)), rim = new T.DirectionalLight('#5a7cff', 0.9); rim.position.set(3, 6, -8); scene.add(rim);

  let anims = [], t = 0, trauma = 0, zoom = 0, kocok = null; const tween = (secs, fn, done) => anims.push({ t: 0, secs, fn, done }), pose = (i, p, secs = 0.5, hop = 0) => { const u = koki[i].userData; u.pose = p; u.until = t + secs; if (hop) u.hop = 1; }, twist = (flip, gray) => { B.mesh.rotation.z = flip ? Math.PI : 0; B.u.uGray.value = gray ? 1 : 0; }, bump = (x) => { trauma = Math.min(1, trauma + x); }, geser = 9;
  return {
    B, kn, pose, bump, twist, ukur,
    pakai(k) { for (const [n, m] of Object.entries(bilah)) m.visible = n === k; },
    /** Balok baru meluncur masuk. */
    masuk(m, secs) { anims = []; if (kocok) kocok.visible = false; B.set(m); hold.visible = alas.visible = true; hold.scale.setScalar(1); alas.material.opacity = 0; if (!secs) { hold.position.set(0, 0, 0); hold.rotation.set(0, 0, 0); alas.material.opacity = 1; return; } tween(secs, (k) => { const e = keluar(Math.min(1, k * 1.35)), l = clamp((k - 0.7) / 0.3); hold.position.set((1 - e) * geser, 0, (1 - e) * 1.2 + (k < 0.7 ? 0.5 * Math.min(1, k * 2) : 0.5 * (1 - keluar(l)))); hold.rotation.set(0, (1 - e) * 0.5, (1 - e) * -0.7); alas.material.opacity = e; }, () => { hold.position.set(0, 0, 0); hold.rotation.set(0, 0, 0); }); },
    /** Balok terbang ke rak saji di titik panggung (x, y). */
    saji(secs, x, y) { const to = tray.worldToLocal(dunia(x, y, 3.4)); tween(secs, (k) => { const e = tengah(k); hold.position.set(to.x * e, to.y * e, to.z * e + Math.sin(k * Math.PI) * 1.2); hold.scale.setScalar(lerp(1, 0.6 / SIZE, e)); hold.rotation.set(-TILT * e, Math.sin(k * Math.PI) * 0.6, e * Math.PI * 2); alas.material.opacity = 1 - e; }, () => { hold.visible = alas.visible = false; hold.rotation.set(0, 0, 0); hold.position.set(0, 0, 0); }); },
    kosong() { anims = []; hold.visible = alas.visible = false; kn.want = 0; twist(0, 0); if (kocok) kocok.visible = false; },
    serpih(axis, f, warna, n) { const a = (f - 0.5) * SIZE * (axis ? -1 : 1) * (B.mesh.rotation.z ? -1 : 1); for (let i = 0; i < n; i++) { const b = rnd(-0.5, 0.5) * SIZE, p = axis ? lokal(b, a, HEIGHT + 0.05) : lokal(a, b, HEIGHT + 0.05); emit(p, new V3(rnd(-1.5, 1.5), rnd(1.5, 4.5), rnd(1, 3)), warna(axis ? b / SIZE + 0.5 : f, axis ? f : 0.5 - b / SIZE), rnd(0.04, 0.1), rnd(0.5, 0.9)); } },
    /** Gambar jadi: gelombang, relief, dan taburan bumbu. */
    selesai(besar) {
      const u = B.u, z = B.mesh.rotation.z, g = u.uGray.value; if (z || g) tween(0.55, (k) => { B.mesh.rotation.z = z * (1 - tengah(k)); u.uGray.value = g * (1 - k); }, () => twist(0, 0)); bump(besar ? 0.9 : 0.5); zoom = 1;
      const C = ['#ffcd4a', '#ee5a4c', '#4663c4', '#3fbf9f', '#ff9cc0', '#fff6dc']; for (let i = 0; i < (besar ? 220 : 90); i++) { const s = i % 2 ? 1 : -1; emit(new V3(s * 3.4, 1.4, 1.4), new V3(-s * rnd(1, 6.4), rnd(6, 11), rnd(-0.9, 2.1)), C[i % 6], rnd(0.09, 0.16), rnd(1.6, 2.6), 8); }
      tween(1.1, (k) => { u.uWave.value = k * 1.1; }, () => { u.uWave.value = -1; }); tween(0.9, (k) => { u.uRelief.value = balik(k) * 0.34 * clamp((56 / B.n) ** 1.3, 0.04, 1); }); if (besar) tween(1.8, (k) => { u.uGold.value = Math.sin(k * Math.PI) * 0.7; }, () => { u.uGold.value = 0; }); koki.forEach((_, i) => pose(i, 'cheer', 2.6, 1));
      if (!kocok) { kocok = spr('prop_shaker'); kocok.geometry.translate(0, -0.85, 0); tray.add(kocok); } const s = kocok, W = ['#fff6dc', '#ffcd4a', '#ee5a4c', '#5cae3c']; s.visible = true; let l = 0; tween(1.9, (k) => { const x = lerp(-1.9, 1.9, tengah(clamp((k - 0.12) / 0.76))), h = Math.sin(k * 58); s.position.set(x, 1.6 + h * 0.13, 1.5); s.rotation.set(-TILT, 0, 2.45 + h * 0.1); s.scale.setScalar(clamp(Math.min(k * 9, (1 - k) * 9), 0.001, 1)); if (k - l > 0.012 && k > 0.1 && k < 0.9) { l = k; for (let i = 0; i < 2; i++) emit(lokal(x + rnd(-0.25, 0.25), 1.1, 1.3), new V3(rnd(-0.8, 0.8), -0.4, 0.2), W[(Math.random() * 4) | 0], 0.05, 0.75, 7); } }, () => { s.visible = false; });
    },
    update(dt, panas, beat) {
      t += dt; anims = anims.filter((a) => { a.t += dt; const k = Math.min(1, a.t / a.secs); a.fn(k); if (k >= 1) { a.done?.(); return false; } return true; }); const kick = Math.exp(-beat * 5);
      noren.forEach((m, i) => { const p = m.geometry.attributes.position, o = m.userData.p; for (let k = 0; k < o.length; k += 3) p.array[k + 2] = Math.sin(o[k] * 1.7 + t * 1.6 + i) * 0.07 * (0.84 - o[k + 1]); p.needsUpdate = true; }); lampu.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.045; l.material.emissiveIntensity = 0.85 + kick * 0.2; }); pl.forEach((l) => { l.intensity = 4.5 + kick * 1.5 + (panas ? 5 : 0); });
      koki.forEach((m) => { const u = m.userData; if (u.until < t) { u.pose = 'idle'; u.blink -= dt; if (u.blink < 0) { u.pose = 'blink'; u.until = t + 0.12; u.blink = rnd(1.8, 4.8); } } m.material.map.offset.x = POSE.indexOf(u.pose) / POSE.length; u.hop = Math.max(0, u.hop - dt * 2.6); const sq = 1 - kick * 0.035 + Math.sin(u.hop * Math.PI) * 0.12; m.scale.set((2 - sq) * 0.82, sq * 0.82, 1); m.position.y = 0.55 + (u.pose === 'cheer' ? Math.abs(Math.sin(beat * Math.PI)) * 0.3 : 0) + Math.sin(u.hop * Math.PI) * 0.35; });
      const k = kn; k.show += (k.want - k.show) * Math.min(1, dt * 14); const tegak = k.axis === 0, f = Math.min(1, dt * 40), fl = B.mesh.rotation.z ? -1 : 1; k.rot += ((tegak ? Math.PI / 2 : 0) - k.rot) * Math.min(1, dt * 22); pisau.position.x += ((tegak ? k.pos : 0) - pisau.position.x) * f; pisau.position.y += ((tegak ? 0 : k.pos) - pisau.position.y) * f; pisau.position.z = HEIGHT * 0.5 + k.z + (1 - k.show) * 3.5; pisau.rotation.z = k.rot; miring.rotation.x = 0.72; pisau.visible = k.show > 0.03; pisau.scale.setScalar(0.4 + 0.6 * k.show); B.u.uKnife.value.set(k.axis, k.pos * fl, k.show * Math.exp(-k.z * 1.5), 0); B.update(dt);
      for (let i = 0; i < N; i++) { const q = ps[i]; if (q.l > 0) { q.l -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(1 - dt * 0.9); q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); if (q.p.y < 0.05 && q.p.z < 3.4) { q.p.y = 0.05; q.v.multiplyScalar(0.3); q.v.y = Math.abs(q.v.y); } D.position.copy(q.p); D.rotation.set(q.r.x, q.r.y, q.r.z); D.scale.setScalar(q.s * clamp((q.l / q.m) * 3)); } else D.scale.setScalar(0); D.updateMatrix(); pm.setMatrixAt(i, D.matrix); } pm.instanceMatrix.needsUpdate = true;
      trauma = Math.max(0, trauma - dt * 1.7); zoom *= Math.exp(-dt * 2.2); const s = trauma ** 2; dasar(); cam.position.x += Math.sin(t * 0.33) * 0.16 + Math.sin(t * 51) * s * 0.16; cam.position.y += Math.sin(t * 0.47) * 0.07 + Math.sin(t * 67) * s * 0.14; cam.position.z -= zoom * 1.1; cam.lookAt(lihat); cam.updateMatrixWorld();
    },
  };
}
