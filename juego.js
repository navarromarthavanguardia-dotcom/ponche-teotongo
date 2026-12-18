import * as THREE from './three.module.min.js';
import {FICHAS, RECETA} from './datos.js?v=20261218h';
/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PAL = ['#d61a78', '#ffd21f', '#11998e', '#ff7a1a', '#7b2cbf', '#1f8fd6', '#2bb34a', '#f05aa6'];
const cfg = {dur: 480, voces: 1, need: 3, me: 1};
document.querySelectorAll('.seg').forEach(seg => {
  const k = seg.dataset.k;
  const paint = () => seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === cfg[k]));
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cfg[k] = +b.dataset.v; paint(); });
  paint();
});
const logoImg = new Image(); logoImg.src = 'logo.png';

/* ================= render y escena ================= */
const stage = $('#stage'), cv = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true}); }
catch (e) { $('#err').style.display = 'grid'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x24083d);
scene.fog = new THREE.Fog(0x24083d, 9, 26);
const rig = new THREE.Group(); scene.add(rig);
const cam = new THREE.PerspectiveCamera(60, 1, .03, 400); rig.add(cam);
const hemi = new THREE.HemisphereLight(0xffd6f0, 0x40183a, 2.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.3); sun.position.set(2, 6, 4); scene.add(sun);
const UP = new THREE.Vector3(0, 1, 0);
const lam = o => new THREE.MeshLambertMaterial(o);
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function stretch(m, a, b) {
  const d = new THREE.Vector3().subVectors(b, a);
  m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, d.length(), 1);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
}
function cable(a, b, r, col) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 5), lam({color: col})); stretch(m, a, b); scene.add(m); return m; }

// piso de barro
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam({map: canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#7a3a22'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = `hsl(${12 + Math.random() * 8},${45 + Math.random() * 10}%,${32 + Math.random() * 8}%)`; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); }
}, [26, 26])}));
floor.rotation.x = -Math.PI / 2; scene.add(floor);

// casas de colores alrededor
{
  const winMat = new THREE.MeshBasicMaterial({color: 0xffe39a}), doorMat = lam({color: 0x4a1d12}), roofMat = lam({color: 0xffffff});
  const winG = new THREE.PlaneGeometry(.7, .8), doorG = new THREE.PlaneGeometry(.9, 1.7);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r = 10, w = rnd(3.4, 4.2), h = rnd(3, 5.2), d = 2.5;
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam({color: PAL[i % PAL.length]})); box.position.y = h / 2; g.add(box);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .2, .22, d + .3), roofMat); roof.position.y = h + .11; g.add(roof);
    const door = new THREE.Mesh(doorG, doorMat); door.position.set(0, .85, d / 2 + .02); g.add(door);
    for (const s of [-1, 1]) { const wi = new THREE.Mesh(winG, winMat); wi.position.set(s * w * .3, h > 4 ? h - 1.2 : 2.1, d / 2 + .02); g.add(wi); }
    g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.lookAt(0, 0, 0); scene.add(g);
  }
  const sg = new THREE.BufferGeometry(), p = [];
  for (let i = 0; i < 600; i++) { const a = Math.random() * Math.PI * 2, r = rnd(18, 30); p.push(Math.sin(a) * r, rnd(8, 30), Math.cos(a) * r); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xfff3c4, size: .15, fog: false})));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), new THREE.MeshBasicMaterial({color: 0xfff2c2, fog: false})); moon.position.set(-9, 14, -22); scene.add(moon);
}

// papel picado (una sola malla con muchas banderitas)
const flagM = new THREE.Matrix4(), flagQ = new THREE.Quaternion(), flagE = new THREE.Euler(), flagS = new THREE.Vector3(1, 1, 1), flagP = new THREE.Vector3();
const flagData = [];
const flags = (() => {
  const tex = canvasTex(128, 160, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(8 + i * 16, 150, 5, 0, 7); x.fill(); }
    x.beginPath(); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 - Math.PI / 2, r = i % 2 ? 13 : 30; x.lineTo(64 + Math.cos(a) * r, 74 + Math.sin(a) * r); } x.fill();
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const cx = 16 + k * 32, cy = r ? 128 : 22; x.beginPath(); x.moveTo(cx, cy - 7); x.lineTo(cx + 6, cy); x.lineTo(cx, cy + 7); x.lineTo(cx - 6, cy); x.fill(); }
    for (const [cx, cy] of [[18, 74], [110, 74], [64, 30], [64, 118]]) { x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill(); }
  });
  const geo = new THREE.PlaneGeometry(.32, .4); geo.translate(0, -.2, 0);
  for (const [ang, y] of [[0, 3.5], [Math.PI / 4, 3.7], [Math.PI / 2, 3.4], [Math.PI * .75, 3.8], [Math.PI / 8, 3.95]]) {
    const dx = Math.cos(ang), dz = Math.sin(ang), L = 7;
    cable(new THREE.Vector3(-dx * L, y, -dz * L), new THREE.Vector3(dx * L, y, dz * L), .008, 0xeeeeee);
    for (let s = -L + .3; s < L; s += .38) flagData.push({x: dx * s, y, z: dz * s, ry: -ang, ph: Math.random() * 6});
  }
  const m = new THREE.InstancedMesh(geo, lam({map: tex, transparent: true, alphaTest: .5, side: THREE.DoubleSide}), flagData.length);
  const col = new THREE.Color();
  flagData.forEach((f, i) => m.setColorAt(i, col.set(PAL[i % PAL.length])));
  scene.add(m); return m;
})();
function swayFlags(t) {
  flagData.forEach((f, i) => {
    flagE.set(Math.sin(t * 2 + f.ph) * .3, f.ry, 0); flagQ.setFromEuler(flagE); flagP.set(f.x, f.y, f.z);
    flagM.compose(flagP, flagQ, flagS); flags.setMatrixAt(i, flagM);
  });
  flags.instanceMatrix.needsUpdate = true;
}
// foquitos de colores
{
  const n = 70, m = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial(), n), col = new THREE.Color(), mt = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; mt.makeTranslation(Math.sin(a) * 4.5, 4.1 + Math.sin(i * 1.1) * .12, Math.cos(a) * 4.5); m.setMatrixAt(i, mt); m.setColorAt(i, col.set(PAL[i % PAL.length])); }
  scene.add(m);
}

/* ================= paneles dentro del mundo 3D ================= */
class Panel {
  constructor(w, h, ppm, hud) {
    this.c = document.createElement('canvas'); this.c.width = Math.round(w * ppm); this.c.height = Math.round(h * ppm);
    this.x = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({map: this.tex, transparent: true, depthTest: !hud, depthWrite: !hud, fog: false});
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
    if (hud) this.mesh.renderOrder = 1000;
    this.btns = [];
  }
  draw(fn) { const x = this.x; x.clearRect(0, 0, this.c.width, this.c.height); this.btns = []; fn(x, this.c.width, this.c.height, this); this.tex.needsUpdate = true; }
  hit(uv) { const px = uv.x * this.c.width, py = (1 - uv.y) * this.c.height; return this.btns.find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h); }
}
const F = s => `${s}px "Lilita One", Montserrat, sans-serif`;
const M = s => `800 ${s}px Montserrat, system-ui, sans-serif`;
function box(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.lineWidth = lw || 8; x.strokeStyle = stroke; x.stroke(); } }
function text(x, s, X, Y, font, col, align) { x.font = font; x.fillStyle = col; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y); }
function cardBg(x, W, H) {
  box(x, 6, 6, W - 12, H - 12, 40, '#d61a78', '#ffd21f', 10);
  box(x, 30, 26, W - 60, 110, 22, '#ffffff');
  if (logoImg.complete && logoImg.naturalWidth) { const h = 80, w = h * logoImg.naturalWidth / logoImg.naturalHeight; const s = Math.min(1, (W - 100) / w); x.drawImage(logoImg, W / 2 - w * s / 2, 81 - h * s / 2, w * s, h * s); }
}
/* ================= audio ================= */
const listener = new THREE.AudioListener(); cam.add(listener);
const ac = listener.context;
let VOL = (() => { const k = localStorage.getItem('ponche-vol2'), v = +k; return k !== null && v >= 0 && v <= 1 ? v : .35; })();
const outVol = ac.createGain(); outVol.gain.value = VOL; outVol.connect(ac.destination);
function setVol(v) { VOL = clamp(v, 0, 1); outVol.gain.setTargetAtTime(VOL, ac.currentTime, .05); try { localStorage.setItem('ponche-vol2', VOL); } catch (e) {} if (typeof drawVol === 'function') drawVol(); if (typeof volTxt === 'function') volTxt(); document.querySelectorAll('.vol').forEach(i => { if (+i.value !== Math.round(VOL * 100)) i.value = Math.round(VOL * 100); }); }
document.querySelectorAll('.vol').forEach(i => { i.value = Math.round(VOL * 100); i.addEventListener('input', () => { wake(); setVol(i.value / 100); }); });
document.querySelectorAll('.vstep').forEach(b => b.addEventListener('click', () => { wake(); setVol(Math.round((VOL + +b.dataset.d * .1) * 10) / 10); ding(+b.dataset.d > 0 ? 76 : 67); }));
const volTxt = () => document.querySelectorAll('.vpct').forEach(e => e.textContent = Math.round(VOL * 100) + ' %'); volTxt();
const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(outVol);
listener.gain.disconnect(); listener.gain.connect(comp);
const master = ac.createGain(); master.gain.value = 1; master.connect(comp);
const meter = ac.createAnalyser(); meter.fftSize = 1024; comp.connect(meter);
const bellBus = ac.createDynamicsCompressor(); bellBus.threshold.value = -3; bellBus.ratio.value = 12; bellBus.attack.value = .001; bellBus.connect(outVol); bellBus.connect(meter);
function wake() { if (ac.state !== 'running') ac.resume().catch(() => {}); }
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, wake, {capture: true, passive: true});
function noise(dur, freq, vol, type, sweep) {
  const t = ac.currentTime, len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
function thump() {
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(50, t + .2);
  g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(master); o.start(t); o.stop(t + .3);
  noise(.3, 2500, .5, 'bandpass');
}
function cheer(len) {
  const t = ac.currentTime, dur = len || 1.6, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v += (Math.random() - .5) * .02; v *= .999; d[i] = (Math.random() * 2 - 1) * (.6 + Math.sin(i / 900 + c) * .25 + v) * Math.min(1, i / 3000) * (1 - i / n); } }
  const s = ac.createBufferSource(); s.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .6;
  const g = ac.createGain(); g.gain.value = .9; s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
// música navideña del nivel 1: «Jingle Bells» (villancico de 1857, de dominio público), con cascabeles de trineo y campanas
const musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
// [nota, duración en octavos]; 0 = silencio
const SONG = [[76,2],[76,2],[76,4], [76,2],[76,2],[76,4], [76,2],[79,2],[72,3],[74,1], [76,8],
              [77,2],[77,2],[77,3],[77,1], [77,2],[76,2],[76,2],[76,1],[76,1], [76,2],[74,2],[74,2],[76,2], [74,4],[79,4],
              [76,2],[76,2],[76,4], [76,2],[76,2],[76,4], [76,2],[79,2],[72,3],[74,1], [76,8],
              [77,2],[77,2],[77,3],[77,1], [77,2],[76,2],[76,2],[76,1],[76,1], [79,2],[79,2],[77,2],[74,2], [72,8]];
const MEL = []; for (const [n, d] of SONG) { MEL.push(n); for (let q = 1; q < d; q++) MEL.push(-1); }   // 128 octavos = 16 compases
// acorde de cada compás: [bajo, notas]
const C_ = [48, [60, 64, 67]], F_ = [53, [60, 65, 69]], D7 = [50, [62, 66, 72]], G7 = [43, [59, 62, 65]];
const CH = [C_, C_, C_, C_, F_, C_, D7, G7, C_, C_, C_, C_, F_, C_, G7, C_];
// campana: tono metálico con resonancia larga
function chime(f, t, vol) { for (const [m, g, dec] of [[1, 1, 2.2], [2, .5, 1.4], [2.76, .35, 1], [5.4, .15, .5]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m; e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(vol * g, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + dec); o.connect(e); e.connect(musicGain); o.start(t); o.stop(t + dec + .05); } }
// cascabeles de trineo
function sleigh(t, v) {
  const n = Math.floor(ac.sampleRate * .09), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5) * (1 + Math.sin(i * .9) * .5);
  const s0 = ac.createBufferSource(); s0.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 7500; f.Q.value = 1.2;
  const g = ac.createGain(); g.gain.value = v; s0.connect(f); f.connect(g); g.connect(musicGain); s0.start(t);
  for (const fr of [2900, 3650, 4400]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = fr + Math.random() * 120; e.gain.setValueAtTime(v * .06, t); e.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(e); e.connect(musicGain); o.start(t); o.stop(t + .15); }
}
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
let musicOn = false, nextT = 0, step = 0;
const E8 = 60 / 120 / 2;
function tone(f, t, dur, type, vol, cut) {
  const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut || 3000;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + .05);
}
function maraca(t, v) {
  const n = Math.floor(ac.sampleRate * .05), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(); s.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
  const g = ac.createGain(); g.gain.value = v; s.connect(f); f.connect(g); g.connect(musicGain); s.start(t);
}
function musicTick() {
  if (!musicOn || ac.state !== 'running') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
  while (nextT < ac.currentTime + .2) {
    // 8 octavos por compás
    const s = step, [root, tri] = CH[s >> 3], beat = s % 2 === 0, bar = s % 8 === 0;
    if (MEL[s] > 0) { let d = 1; while (MEL[s + d] === -1) d++; tone(mf(MEL[s]), nextT, E8 * d * .95, 'triangle', .16); tone(mf(MEL[s] + 12), nextT, E8 * Math.min(d, 2), 'sine', .05); chime(mf(MEL[s] + 12), nextT, .018); }
    if (bar || s % 8 === 4) tone(mf(root - 12 + (s % 8 === 4 ? 7 : 0)), nextT, E8 * 3.5, 'triangle', .32);
    if (s % 8 === 2 || s % 8 === 6) tri.forEach(m => tone(mf(m), nextT, E8 * 1.5, 'triangle', .045, 2200));
    sleigh(nextT, beat ? .55 : .25);
    if (s === 0 || s === 64) chime(mf(84), nextT, .08);
    step = (s + 1) % MEL.length; nextT += E8;
  }
}
function music(level) { musicOn = level > 0; musicGain.gain.setTargetAtTime(level, ac.currentTime, .3); }
function say(txt, devil) {
  if (!cfg.voces || !('speechSynthesis' in window)) return;
  try { const go = () => { const u = new SpeechSynthesisUtterance(txt.replace(/[¡!]/g, '')); u.lang = 'es-MX'; u.volume = VOL; if (esVoice) u.voice = esVoice; u.rate = 1.2; u.pitch = devil ? .4 : 1.3; speechSynthesis.speak(u); }; if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(go, 150); } else go(); } catch (e) {}
}


/* ================= letrero con el logo ================= */
const signs = new THREE.Group(); scene.add(signs);
{
  const basic = o => new THREE.MeshBasicMaterial({fog: false, ...o});
  const sign = new THREE.Group(); sign.position.set(0, 2.72, -2.6); signs.add(sign);
  sign.add(new THREE.Mesh(new THREE.PlaneGeometry(3.5, .56), basic({color: 0xffffff})));
  const st = new THREE.Mesh(new THREE.PlaneGeometry(3.5, .05), basic({color: 0xd61a78})); st.position.set(0, -.3, .01); sign.add(st);
  const tx = new THREE.TextureLoader().load('logo.png'); tx.colorSpace = THREE.SRGBColorSpace;
  const lo = new THREE.Mesh(new THREE.PlaneGeometry(3.0, .4115), basic({map: tx, transparent: true})); lo.position.z = .012; sign.add(lo);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 3.1, 10), lam({color: 0x6b3b1f})); p.position.set(s * 1.8, 1.55, -2.62); signs.add(p); }
}

/* ================= modelos de los ingredientes ================= */
const mesh = (g, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, lam({color: c})); m.position.set(x, y, z); return m; };
const G = {
  ball: new THREE.SphereGeometry(1, 16, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 14), frust: new THREE.CylinderGeometry(.62, 1, 1, 16),
};
const ball = (c, r, x, y, z, sy = 1) => { const m = mesh(G.ball, c, x, y, z); m.scale.set(r, r * sy, r); return m; };
const cyl = (c, r, h, x, y, z) => { const m = mesh(G.cyl, c, x, y, z); m.scale.set(r, h, r); return m; };
function model(id) {
  const g = new THREE.Group(), add = (...a) => g.add(...a);
  if (id === 'piloncillo') { const m = mesh(G.frust, 0x7a3f17); m.scale.set(.05, .08, .05); add(m); }
  if (id === 'tejocote') add(ball(0xf2a81d, .042, 0, 0, 0, .92), cyl(0x5a3a1a, .006, .025, 0, .045, 0), ball(0x7a4a1a, .012, 0, -.036, 0));
  if (id === 'guayaba') add(ball(0xc6d84a, .048, 0, 0, 0, 1.2), ball(0x6b5a2a, .013, 0, .056, 0, .6));
  if (id === 'cana') { for (const y of [-.06, 0, .06]) add(cyl(0x9dbb4b, .022, .056, 0, y, 0)); for (const y of [-.03, .03]) add(cyl(0x6f7f2c, .026, .008, 0, y, 0)); add(cyl(0xf3ecc0, .019, .004, 0, .09, 0), cyl(0xf3ecc0, .019, .004, 0, -.09, 0)); g.rotation.z = .9; }
  if (id === 'canela') { for (const [x, z] of [[-.016, 0], [.016, 0], [0, .022]]) add(cyl(0x9a4f22, .014, .17, x, 0, z)); add(cyl(0xe8d6a8, .035, .012, 0, 0, .008)); g.rotation.z = 1.1; }
  if (id === 'jamaica') for (let i = 0; i < 6; i++) { const p = mesh(G.cone, 0x8e0f35); p.scale.set(.018, .075, .01); const a = i / 6 * Math.PI * 2; p.position.set(Math.cos(a) * .026, .02, Math.sin(a) * .026); p.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); add(p); if (!i) add(ball(0x5d0a24, .025, 0, -.015, 0)); }
  if (id === 'tamarindo') for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .42; add(ball(0x8a5a2e, .026, Math.sin(a) * .1, Math.cos(a) * .1 - .085, 0)); }
  if (id === 'chile') { for (let i = 0; i < 5; i++) add(ball(0xd4202a, .024 - i * .0035, i * .024 - .05, -i * i * .003, 0)); add(cyl(0x2f8f3a, .006, .035, -.072, .012, 0)); }
  if (id === 'jitomate') { add(ball(0xe0341f, .05, 0, 0, 0, .85)); for (let i = 0; i < 5; i++) { const l = mesh(G.cone, 0x2f8f3a); l.scale.set(.008, .035, .005); l.position.set(Math.cos(i * 1.257) * .018, .042, Math.sin(i * 1.257) * .018); l.rotation.set(Math.sin(i * 1.257) * 1.4, 0, -Math.cos(i * 1.257) * 1.4); add(l); } }
  if (id === 'aguacate') add(ball(0x2f4a24, .042, 0, -.012, 0, 1.15), ball(0x2f4a24, .028, 0, .035, 0, 1.1), cyl(0x5a3a1a, .005, .02, 0, .07, 0));
  if (id === 'pila' || id === 'circuito') add(cyl(0x222222, .02, .085, 0, -.01, 0), cyl(0xd88a1a, .0205, .03, 0, .03, 0), cyl(0xcfcfcf, .008, .012, 0, .051, 0));
  if (id === 'carbon') add(ball(0x222222, .04, 0, 0, 0), ball(0x2b2b2b, .032, .04, .01, 0), ball(0x1a1a1a, .03, -.035, -.005, .02));
  if (id === 'jarrito') { const p = [[0, 0], [.035, 0], [.052, .035], [.045, .075], [.048, .095], [.042, .095], [.04, .07], [.045, .035], [0, .01]].map(v => new THREE.Vector2(...v)); add(new THREE.Mesh(new THREE.LatheGeometry(p, 18), lam({color: 0xa8482a, side: THREE.DoubleSide})), cyl(0xffd21f, .05, .008, 0, .05, 0)); }
  if (id === 'estrella') { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .025 : .06; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: .015, bevelEnabled: false}), new THREE.MeshBasicMaterial({color: 0xffd21f})); m.position.z = -.008; add(m); }
  if (id === 'tezontle') add(ball(0x9b3420, .05, 0, 0, 0, .85));
  if (id === 'limon') add(ball(0x7fc242, .04, 0, 0, 0, .9), ball(0x7fc242, .012, 0, .038, 0));
  if (id === 'bicarbonato') { add(mesh(new THREE.BoxGeometry(.075, .1, .04), 0xf4a3c4), mesh(new THREE.BoxGeometry(.077, .03, .042), 0xffffff)); }
  if (id === 'agua') add(ball(0x4fb4e8, .05, 0, -.015, 0), (() => { const c = mesh(G.cone, 0x4fb4e8, 0, .045, 0); c.scale.set(.043, .075, .043); return c; })());
  if (id === 'vapor') add(ball(0xf1ecf7, .04, -.035, 0, 0), ball(0xf1ecf7, .05, .01, .015, 0), ball(0xf1ecf7, .035, .055, -.003, 0));
  if (id === 'ladle') { const h = cyl(0xb9793e, .009, .3, 0, 0, -.13); h.rotation.x = Math.PI / 2; const cup = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam({color: 0x9c5f2c, side: THREE.DoubleSide})); cup.position.z = -.31; const l = new THREE.Mesh(new THREE.CircleGeometry(.046, 16), new THREE.MeshBasicMaterial({color: 0xa83228})); l.rotation.x = -Math.PI / 2; l.position.set(0, -.008, -.31); l.visible = false; add(h, cup, l); g.userData.liq = l; }
  return g;
}

const k0 = scene.children.length;
/* ================= la cocina ================= */
const TOP = .8, POT = new THREE.Vector3(0, TOP + .24, -.58);
{
  const wood = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b5652f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(70,25,5,${Math.random() * .22})`; x.fillRect(0, Math.random() * h, w, rnd(1, 4)); } }, [3, 3]);
  const sh = new THREE.Shape(); sh.absarc(0, 0, 1.08, -.46, Math.PI + .46, false); sh.absarc(0, 0, .25, Math.PI + .46, -.46, true);
  const tg = new THREE.ExtrudeGeometry(sh, {depth: .05, bevelEnabled: false, curveSegments: 40});
  const top = new THREE.Mesh(tg, lam({map: wood})); top.rotation.x = -Math.PI / 2; top.position.y = TOP - .05; scene.add(top);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, .22, 48, 1, true, Math.PI / 2 - .46, Math.PI + .92), lam({color: 0xd61a78, side: THREE.DoubleSide})); cloth.position.y = TOP - .16; scene.add(cloth);
  for (const a of [-.2, .7, 1.57, 2.44, 3.34]) { const l = cyl(0x6b3b1f, .035, TOP - .05, Math.cos(a) * .95, (TOP - .05) / 2, -Math.sin(a) * .95); scene.add(l); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.2, .17, .1, 20, 1, true), lam({color: 0x3b2a2a, side: THREE.DoubleSide})); st.position.set(POT.x, TOP + .05, POT.z); scene.add(st);
}
const flames = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = new THREE.Mesh(G.cone, new THREE.MeshBasicMaterial({color: i % 2 ? 0xffb01f : 0xff5a1f})); f.position.set(POT.x + Math.cos(a) * .17, TOP + .09, POT.z + Math.sin(a) * .17); scene.add(f); flames.push(f); }
const pot = new THREE.Group(); pot.position.copy(POT); scene.add(pot);
{
  const pts = [[0, -.13], [.12, -.13], [.2, -.06], [.225, .03], [.21, .1], [.225, .12], [.205, .12], [.19, .09], [.205, .03], [.18, -.05], [0, -.11]].map(p => new THREE.Vector2(...p));
  pot.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 36), lam({color: 0xa8482a, side: THREE.DoubleSide})));
  const band = new THREE.Mesh(new THREE.TorusGeometry(.222, .007, 6, 36), lam({color: 0xffd21f})); band.rotation.x = Math.PI / 2; band.position.y = .05; pot.add(band);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 16), lam({color: 0x8a3820})); h.position.set(s * .25, .05, 0); pot.add(h); }
}
const liqMat = lam({color: 0x9fd6ea}), liquid = new THREE.Mesh(new THREE.CircleGeometry(.197, 32), liqMat); liquid.rotation.x = -Math.PI / 2; liquid.position.y = .065; pot.add(liquid);
const liqTo = new THREE.Color(0x9fd6ea), WATER = new THREE.Color(0x9fd6ea), PONCHE = new THREE.Color(0x9c2a1c);
const floaters = new THREE.Group(); pot.add(floaters);
const bubbles = Array.from({length: 12}, () => { const b = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .55})); b.userData = {p: Math.random(), a: Math.random() * 6.28, r: rnd(.02, .16)}; pot.add(b); return b; });
const steamTex = canvasTex(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
const steam = Array.from({length: 8}, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: steamTex, transparent: true, depthWrite: false, opacity: 0})); s.userData.p = i / 8; pot.add(s); return s; });

// objetos que se pueden apuntar o tocar
const targets = [];
function target(id, kind, obj, r, on) { const t = {id, kind, obj, r, on, base: obj.scale.x, w: new THREE.Vector3()}; targets.push(t); return t; }
let mode = 'intro', phase = 'heat';
const playing = (...p) => mode === 'play' && (!p.length || p.includes(phase));

// canastas
const ORDER = ['canela', 'tejocote', 'guayaba', 'jamaica', 'cana', 'piloncillo', 'tamarindo'];
const baskets = {};
function labelTex(txt, bg, ink) { return canvasTex(256, 72, (x, w, h) => { box(x, 3, 3, w - 6, h - 6, 22, bg, '#ffffff', 5); text(x, txt, w / 2, h / 2 + 2, F(txt.length > 11 ? 30 : 40), ink); }); }
{
  const weave = canvasTex(64, 64, (x) => { x.fillStyle = '#c98f4a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#8f5a24'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }, [5, 1]);
  ORDER.forEach((id, i) => {
    const a = i < 4 ? -.44 - (3 - i) * .35 : .44 + (i - 4) * .35, g = new THREE.Group(); g.position.set(Math.sin(a) * .9, TOP, -Math.cos(a) * .9); g.rotation.y = -a;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.14, .105, .1, 20, 1, true), lam({map: weave, side: THREE.DoubleSide})); b.position.y = .05;
    const base = new THREE.Mesh(new THREE.CircleGeometry(.13, 20), lam({color: 0x7a4a1e})); base.rotation.x = -Math.PI / 2; base.position.y = .065;
    g.add(b, base); const items = [];
    for (let k = 0; k < 5; k++) { const m = model(id), q = k / 4 * 6.283; m.position.set(k === 4 ? 0 : Math.cos(q + .8) * .07, k === 4 ? .145 : .105, k === 4 ? 0 : Math.sin(q + .8) * .065); m.rotation.y = q; g.add(m); items.push(m); }
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.25, .07), new THREE.MeshBasicMaterial({transparent: true})); tag.position.set(0, .03, .155); tag.rotation.x = -.35; g.add(tag);
    scene.add(g); baskets[id] = {g, tag, items}; target(id, 'basket', g, .16, () => playing('add') && S.have[id] > 0).lift = .09;
  });
}
const tagHidden = labelTex('?', '#3a0d63', '#ffd21f');
function tagBasket(id, known) { const m = baskets[id].tag.material; m.map = known ? labelTex(FICHAS[id].nombre, '#ffd21f', '#3a0d63') : tagHidden; m.needsUpdate = true; }
ORDER.forEach(id => tagBasket(id, false));
function fillBasket(id) { tagBasket(id, true); baskets[id].items.forEach((m, k) => { m.visible = k < Math.min(5, S.have[id]); }); }

// botones del fuego
function knob(sign, x) {
  const g = new THREE.Group(); g.position.set(x, TOP, -.31);
  const b = cyl(sign > 0 ? 0xff5a1f : 0x1f8fd6, .05, .035, 0, .018, 0);
  const f = new THREE.Mesh(new THREE.CircleGeometry(.047, 24), new THREE.MeshBasicMaterial({map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = sign > 0 ? '#ff5a1f' : '#1f8fd6'; c.fillRect(0, 0, w, h); text(c, sign > 0 ? '+' : '−', w / 2, h / 2 + 4, F(110), '#ffffff'); })})); f.rotation.x = -Math.PI / 2; f.position.y = .037;
  g.add(b, f); scene.add(g); target(sign > 0 ? 'mas' : 'menos', 'fire', g, .07, () => playing('heat', 'add', 'stir')); return g;
}
const knobs = [knob(-1, -.13), knob(1, .13)];
target('pot', 'pot', pot, .25, () => playing('add', 'stir', 'serve'));

// cucharón, experimento y jarritos
const ladle = model('ladle'); const LADLE = new THREE.Vector3(.4, TOP + .07, -.34); ladle.position.copy(LADLE); scene.add(ladle);
target('ladle', 'ladle', ladle, .13, () => playing('stir', 'serve') && !hands.some(h => h.held?.id === 'ladle'));
const glasses = [0, 1].map(i => {
  const g = new THREE.Group(); g.position.set(i ? .13 : -.13, TOP, -.31);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.045, .038, .13, 20, 1, true), new THREE.MeshLambertMaterial({color: 0xffffff, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false})); s.position.y = .065;
  const l = cyl(0x9c1636, .037, .085, 0, .046, 0); g.add(l, s); scene.add(g);
  target('glass' + i, 'glass', g, .09, () => playing('lab')).lift = .06; return {g, l, used: null, to: new THREE.Color(0x9c1636)};
});
const labItems = {};
for (const [id, x] of [['limon', -.33], ['bicarbonato', .33]]) { const g = new THREE.Group(), m = model(id); m.position.y = .05; g.add(m); g.position.set(x, TOP, -.26); scene.add(g); labItems[id] = g; target(id, 'labitem', g, .09, () => playing('lab') && !glasses.some(q => q.used === id) && !hands.some(h => h.held?.id === id)).lift = .05; }
const jars = [0, 1, 2].map(i => {
  const g = new THREE.Group(); g.position.set((i - 1) * .16, TOP, -.31);
  const p = [[0, 0], [.035, 0], [.052, .035], [.045, .075], [.048, .095], [.042, .095], [.04, .07], [.045, .035], [0, .01]].map(v => new THREE.Vector2(...v));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(p, 20), lam({color: [0xd61a78, 0x1f8fd6, 0x2bb34a][i], side: THREE.DoubleSide})));
  const l = new THREE.Mesh(new THREE.CircleGeometry(.04, 18), lam({color: 0x9c2a1c})); l.rotation.x = -Math.PI / 2; l.position.y = .08; g.add(l); scene.add(g);
  target('jar' + i, 'jar', g, .075, () => playing('serve') && !jars[i].full).lift = .05; return {g, l, full: false};
});

{ const kitchen = new THREE.Group(); scene.children.slice(k0).forEach(o => kitchen.add(o)); kitchen.visible = false; scene.add(kitchen); }
/* ================= paneles ================= */
const menu = new Panel(1.1, .84, 1000); menu.mesh.position.set(0, 1.45, -1.12); scene.add(menu.mesh);
const info = new Panel(1.3, .74, 900); info.mesh.position.set(0, 1.63, -1.35); scene.add(info.mesh);
const recipe = new Panel(.66, .74, 900); recipe.mesh.position.set(-1.1, 1.55, -1.0); recipe.mesh.rotation.y = .7; scene.add(recipe.mesh);
const status = new Panel(.66, .74, 900); status.mesh.position.set(1.1, 1.55, -1.0); status.mesh.rotation.y = -.7; scene.add(status.mesh);
const show3d = new THREE.Group(); show3d.position.set(.47, -.03, .12); info.mesh.add(show3d);
function wrap(x, s, X, Y, maxW, lh, font, col, maxL = 9) {
  x.font = font; let line = '', n = 0;
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { text(x, line, X, Y + n * lh, font, col, 'left'); n++; line = w; } else line = t; if (n >= maxL) break; }
  if (line && n < maxL) { text(x, line, X, Y + n * lh, font, col, 'left'); n++; } return n;
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fit = (x, s, size, w) => { x.font = F(size); while (x.measureText(s).width > w && size > 24) { size -= 3; x.font = F(size); } return F(size); };

const STEPS = {
  heat: ['Calienta el agua', 'Toca el botón + para subir el fuego. Llega a la zona verde: de 75 a 90 °C.'],
  add: ['Busca los ingredientes', 'Abre las canastas, descubre qué es cada cosa y echa a la cazuela lo que pide tu receta.'],
  stir: ['Mezcla el ponche', 'Toma el cucharón y da vueltas dentro de la cazuela hasta disolver el piloncillo.'],
  lab: ['Experimento de color', 'Los vasos tienen agua de jamaica. Echa limón en uno y bicarbonato en el otro.'],
  serve: ['Sirve a tus invitados', 'Llena el cucharón en la cazuela y vacíalo en cada jarrito.'],
};
let card = null, cardT = 0, freeT = 0, flash = null, flashT = 0;
function drawInfo() {
  info.draw((x, W, H, pn) => {
    if (card === 'restart') {
      box(x, 6, 6, W - 12, H - 12, 40, '#2a0a4a', '#ffd21f', 12);
      text(x, '¿Empezar de nuevo?', W / 2, 110, F(84), '#ffd21f');
      text(x, 'Regresas a la página de inicio', W / 2, 205, M(40), '#ffffff');
      text(x, 'para que juegue otra persona.', W / 2, 255, M(40), '#ffffff');
      box(x, 50, 380, 560, 130, 30, '#1f8f3a'); box(x, 50, 370, 560, 130, 30, '#2bd94a'); text(x, 'Sí, empezar de nuevo', 330, 435, fit(x, 'Sí, empezar de nuevo', 50, 520), '#06330f'); pn.btns.push({id: 'restartYes', x: 50, y: 360, w: 560, h: 150});
      box(x, W - 470, 380, 420, 130, 30, '#8a6d00'); box(x, W - 470, 370, 420, 130, 30, '#ffd21f'); text(x, 'No, seguir', W - 260, 435, F(52), '#6a0040'); pn.btns.push({id: 'restartNo', x: W - 470, y: 360, w: 420, h: 150});
      text(x, renderer.xr.isPresenting ? 'Aprieta otra vez B o Y para empezar de nuevo' : 'Con los lentes: botón B o Y dos veces', W / 2, 590, M(renderer.xr.isPresenting ? 34 : 28), renderer.xr.isPresenting ? '#ffd21f' : '#d8c8ff');
      return;
    }
    if (card === 'lost') {
      box(x, 6, 6, W - 12, H - 12, 40, '#2a0a4a', '#ff3048', 12);
      text(x, '¡Perdiste!', W / 2, 100, F(96), '#ff4f6a');
      text(x, 'Se acabó la batería de tu linterna', W / 2, 190, M(40), '#ffffff');
      text(x, `Juntaste ${S.pilas} de ${META_PILAS} pilas`, W / 2, 250, M(36), '#ffd21f');
      text(x, '¿Quieres intentar otra vez el nivel 3?', W / 2, 330, F(44), '#ffffff');
      box(x, 70, 410, 500, 120, 30, '#1f8f3a'); box(x, 70, 400, 500, 120, 30, '#2bd94a'); text(x, '¡Sí, otra vez!', 320, 460, F(54), '#06330f'); pn.btns.push({id: 'retry', x: 70, y: 390, w: 500, h: 140});
      box(x, W - 470, 410, 400, 120, 30, '#8a6d00'); box(x, W - 470, 400, 400, 120, 30, '#ffd21f'); text(x, 'Terminar', W - 270, 460, F(52), '#6a0040'); pn.btns.push({id: 'quit', x: W - 470, y: 390, w: 400, h: 140});
      text(x, 'Empiezas el nivel 3 desde el inicio, con tus puntos', W / 2, 590, M(30), '#d8c8ff');
      return;
    }
    if (card === 'summary' && summary) {
      box(x, 6, 6, W - 12, H - 12, 40, '#d61a78', '#ffd21f', 12);
      text(x, summary.title, W / 2, 92, F(82), '#ffd21f');
      text(x, `Encontraste ${summary.got} de ${summary.total} ${summary.what}`, W / 2, 182, M(40), '#ffffff');
      text(x, 'Aprendiste sobre:', W / 2, 252, F(36), '#ffd21f');
      wrap(x, summary.learned.join(' · ') || '¡Abre más figuras en el próximo nivel!', 90, 300, W - 180, 44, '700 34px Montserrat, system-ui, sans-serif', '#ffffff', 3);
      text(x, 'Sigue: ' + summary.next, W / 2, 470, fit(x, 'Sigue: ' + summary.next, 44, W - 120), '#ffd21f');
      const bl = lvl === 3 ? '¡Ver mis puntos!' : `¡Vamos al nivel ${lvl + 1}!`;
      box(x, W / 2 - 300, 520, 600, 110, 30, '#c99a00'); box(x, W / 2 - 300, 510, 600, 110, 30, '#ffd21f'); text(x, bl, W / 2, 566, fit(x, bl, 56, 560), '#6a0040'); pn.btns.push({id: 'next', x: W / 2 - 300, y: 500, w: 600, h: 130});
      return;
    }
    if (card) {
      const f = FICHAS[card];
      box(x, 6, 6, W - 12, H - 12, 40, '#fff8ea', '#ffd21f', 12);
      box(x, 24, 24, W - 48, 118, 26, '#d61a78');
      text(x, '¿Sabías que…?', 56, 58, M(30), '#ffd21f', 'left');
      text(x, f.nombre, 56, 104, fit(x, f.nombre, 58, 660), '#ffffff', 'left');
      const last = card === 'agua' || card === 'vapor', lb = f.l || (last ? ['Nuestra cultura', 'Tu misión', 'Dato de ciencia'] : ['De dónde viene', 'En el ponche', 'Dato de ciencia']), rows = [[lb[0], f.origen, '#11807a'], [lb[1], f.ponche, '#b3125f'], [lb[2], f.dato, '#5b1a8f']];
      // la letra más grande que quepa en la ficha
      const body = z => `600 ${z}px Montserrat, system-ui, sans-serif`;
      const count = (txt, z) => { x.font = body(z); let l = '', n = 1; for (const w of txt.split(' ')) { const c = l ? l + ' ' + w : w; if (x.measureText(c).width > 800 && l) { n++; l = w; } else l = c; } return n; };
      let z = 42; while (z > 26 && rows.reduce((a, r) => a + count(r[1], z) * z * 1.2 + 58, 0) > H - 186) z--;
      let y = 178;
      for (const [k, txt, c] of rows) { text(x, k, 56, y, F(34), c, 'left'); y += 42; y += wrap(x, txt, 56, y, 800, z * 1.2, body(z), '#2a0b2a') * z * 1.2 + 16; }
      if (phase === 'walk') { box(x, W - 300, H - 116, 250, 84, 24, '#d61a78'); text(x, '¡A seguir!', W - 175, H - 74, F(40), '#ffffff'); pn.btns.push({id: 'close', x: W - 310, y: H - 130, w: 270, h: 110}); }
      if (freeT > 0) { box(x, W - 310, 46, 262, 74, 20, '#ffd21f'); text(x, 'Lee con calma:', W - 179, 70, M(24), '#3a0d63'); text(x, 'el reloj espera', W - 179, 99, M(24), '#3a0d63'); }
      return;
    }
    const [t, d] = STEPS[phase] || ['', ''];
    const bg = flash?.bad ? '#5b1a8f' : flash ? '#11807a' : '#d61a78';
    box(x, 6, 6, W - 12, H - 12, 40, bg, '#ffd21f', 12);
    const keys = Object.keys(STEPS), n = keys.indexOf(phase);
    keys.forEach((k, i) => { x.beginPath(); x.arc(W / 2 + (i - 2) * 74, 84, 24, 0, 7); x.fillStyle = i <= n ? '#ffd21f' : 'rgba(255,255,255,.3)'; x.fill(); text(x, i + 1, W / 2 + (i - 2) * 74, 86, M(26), '#3a0d63'); });
    const title = flash ? flash.t : t, body = flash ? flash.d : d;
    text(x, title, W / 2, 210, fit(x, title, 84, W - 120), '#ffd21f');
    x.font = M(40); const words = body.split(' '), lines = ['']; for (const w of words) { const c = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(c).width > W - 190) lines.push(w); else lines[lines.length - 1] = c; }
    lines.forEach((l, i) => text(x, l, W / 2, 315 + i * 56, M(40), '#ffffff'));
    if (phase === 'stir') { box(x, 180, 560, W - 360, 34, 17, 'rgba(255,255,255,.25)'); box(x, 180, 560, Math.max(34, (W - 360) * S.stir), 34, 17, '#ffd21f'); }
  });
  show3d.visible = !!card && card !== 'summary' && card !== 'lost' && card !== 'restart';
  info.mesh.visible = mode === 'play' && (phase !== 'walk' || !!card || !!flash);
}
function drawRecipe() {
  recipe.draw((x, W, H) => {
    box(x, 6, 6, W - 12, H - 12, 34, '#fff8ea', '#d61a78', 10); text(x, 'Mi receta', W / 2, 62, F(58), '#d61a78');
    Object.entries(RECETA).forEach(([id, n], i) => {
      const y = 134 + i * 72, inPot = n - S.need[id], got = S.found[id], ok = inPot === n, miss = inPot === got && got < n;
      if (ok) box(x, 24, y - 32, W - 48, 64, 18, '#c9f0d2');
      text(x, FICHAS[id].nombre, 44, y, M(33), ok ? '#136b2c' : '#2a0b2a', 'left');
      text(x, ok ? '¡Listo!' : miss ? `Faltó ${n - got}` : `${inPot} de ${got}`, W - 44, y, M(31), ok ? '#136b2c' : miss ? '#5b1a8f' : '#b3125f', 'right');
    });
  });
}
function drawStatus() {
  status.draw((x, W, H) => {
    box(x, 6, 6, W - 12, H - 12, 34, '#3a0d63', '#ffd21f', 10);
    text(x, nameOf(slot), 40, 58, F(44), '#ffffff', 'left'); text(x, mmss(Math.max(0, gameDur - S.el)), W - 40, 58, F(50), freeT > 0 ? '#8fe0d8' : '#ffd21f', 'right');
    text(x, S.score, 40, 144, F(92), '#ffd21f', 'left'); text(x, 'de 100 puntos', W - 40, 150, M(30), '#ffffff', 'right');
    const X = 78, Y = 230, Hh = 330, y = v => Y + Hh * (1 - (v - 20) / 80), ok = S.T >= 75 && S.T <= 90;
    box(x, X, Y - 10, 56, Hh + 20, 28, '#ffffff'); box(x, X + 8, y(90), 40, y(75) - y(90), 6, '#7fd88f');
    box(x, X + 18, y(S.T), 20, Y + Hh - y(S.T), 8, ok ? '#136b2c' : S.T > 90 ? '#d4202a' : '#1f8fd6');
    text(x, '90°', X + 72, y(90), M(26), '#b9f3c4', 'left'); text(x, '75°', X + 72, y(75), M(26), '#b9f3c4', 'left');
    text(x, Math.round(S.T) + ' °C', 390, 300, F(84), ok ? '#7fd88f' : '#ffffff');
    text(x, ok ? '¡Justo así!' : S.T > 90 ? 'Baja el fuego' : S.fire >= 2 ? 'Está calentando' : 'Sube el fuego', 390, 372, M(32), '#ffffff');
    text(x, 'Fuego: ' + ['apagado', 'bajo', 'medio', 'alto'][S.fire], 390, 426, M(28), '#ffd21f');
    const o = livePeers().filter(p => p.gid === gid && p.slot); o.forEach((p, i) => text(x, `Jugador ${p.slot}: ${p.fin ? 'terminó' : p.score + ' puntos'}`, 390, 500 + i * 44, M(28), '#ffffff'));
  });
}

/* ================= voz ================= */
// lectura en voz alta: voz en español de México, por frases cortas (Chrome corta las frases largas)
let esVoice = null, speakT = 0;
function pickVoice() { const vs = speechSynthesis.getVoices(); esVoice = vs.find(v => v.lang === 'es-MX') || vs.find(v => v.lang.startsWith('es')) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
function speak(t) {
  if (!cfg.voces || !('speechSynthesis' in window)) return;
  try {
    const parts = t.replace(/°C/g, 'grados').replace(/·/g, '.').split(/(?<=[.!?])\s+/).filter(x => x.trim());
    const go = () => { if (!esVoice) pickVoice(); for (const p of parts) { const u = new SpeechSynthesisUtterance(p); u.lang = 'es-MX'; u.volume = VOL; if (esVoice) u.voice = esVoice; u.rate = 1; speechSynthesis.speak(u); } };
    clearTimeout(speakT);
    // si ya estaba hablando, primero calla y espera un momento: si no, el navegador se salta lo nuevo
    if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); speakT = setTimeout(go, 150); } else go();
    if (speechSynthesis.paused) speechSynthesis.resume();
  } catch (e) {}
}
const ding = (...n) => { if (ac.state === 'running') n.forEach((m, i) => { const t = ac.currentTime + i * .09, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = mf(m); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.3, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g); g.connect(master); o.start(t); o.stop(t + .4); }); };
const splash = () => { if (ac.state === 'running') noise(.35, 1400, .5, 'bandpass', 350); };

/* ================= partida ================= */
const TOTAL = Object.values(RECETA).reduce((a, b) => a + b, 0);
const S = {}; let gameDur = 300, wind = 25;
function reset() {
  const zero = Object.fromEntries(Object.keys(RECETA).map(k => [k, 0]));
  Object.assign(S, {need: {...RECETA}, added: 0, bad: 0, T: 25, fire: 0, zone: 0, zoneT: 0, stir: 0, lab: 0, served: 0, spills: 0, el: 0, score: 0, seen: [], done: false, found: {...zero}, have: {...zero}, got: 0, lives: 3, hits: 0, wrong: 0, coal: 0, frozen: 0, star: 0, inv: 0, stack: [], lvGot: {}, lvSeen: [], hintT: 0, levels: 0, pairs: 0, tries: 0, full: 0, memo: 0, gate: false, gateT: 0, endT: 0, pilas: 0, bat: 60, torch: false, ask: null, askSwap: false, reAsk: false, won: false, lt: 0, wrongPila: 0, doneT: 0});
  phase = 'walk'; lvl = 0; L = null; homeRig(); card = flash = null; freeT = cardT = flashT = 0; wind = 25;
  ORDER.forEach(id => tagBasket(id, false)); floaters.clear(); liqTo.copy(WATER); liqMat.color.copy(WATER);
  glasses.forEach(g => { g.used = null; g.to.set(0x9c1636); g.l.material.color.set(0x9c1636); }); jars.forEach(j => { j.full = false; });
  hands.forEach(h => letGo(h));
}
function score() {
  // 35 ingredientes (niveles 1 y 2) + 20 memorama + 25 pilas + 20 cuidado = 100
  const ING = 9, fi = Math.min(S.got, ING) / ING, fm = S.pairs / PAIRS, fp = Math.min(S.pilas, 5) / 5;
  S.score = Math.round(35 * fi + 20 * fm + 25 * fp + Math.max(0, 20 - 3 * (S.hits + S.coal + S.wrong)) * (fi + fm + fp) / 3);
}
function say1(t, d, bad) { flash = {t, d, bad}; flashT = 2.6; card = null; placeFront(); drawInfo(); }
function openCard(id) {
  const first = !S.seen.includes(id); if (first) S.seen.push(id); if (phase === 'walk' && !S.lvSeen.includes(id)) S.lvSeen.push(id);
  if (baskets[id]) tagBasket(id, true);
  card = id; cardT = 20; flash = null; freeT = first ? 12 : 0; placeFront();
  show3d.clear(); const m = model(id); m.scale.setScalar(2); show3d.add(m);
  const f = FICHAS[id]; if (first) { ding(72, 76, 79); speak(`${f.nombre}. ${f.origen} ${f.ponche} ${f.dato}`); }
  drawInfo(); drawStatus();
}
function toPhase(p) { phase = p; card = null; flash = null; freeT = 0; setPanels(); drawInfo(); if (p !== 'lab') ding(67, 72, 76, 79); if (p !== 'serve') speak(STEPS[p].join('. ')); beat(); }
function addIngredient(id) {
  splash(); freeT = 0;
  if (!(id in RECETA)) { S.bad++; ding(55, 50); say1('¡Ese no va en el ponche!', 'Revisa tu receta. Perdiste 2 puntos, pero aprendiste algo nuevo.', true); }
  else if (!S.need[id]) { S.bad++; ding(55, 50); say1('¡Ya era suficiente!', `La receta no pide más: ${FICHAS[id].nombre}. Perdiste 2 puntos.`, true); }
  else {
    S.need[id]--; S.added++; S.T = Math.max(25, S.T - 2.5); ding(76, 81);
    const m = model(id), a = Math.random() * 6.28, r = rnd(.03, .14); m.position.set(Math.cos(a) * r, .065, Math.sin(a) * r); m.scale.setScalar(.75); m.userData.a = a; m.userData.id = id; floaters.add(m);
    liqTo.copy(WATER).lerp(PONCHE, Math.min(1, .2 + S.added / TOTAL * .8)); drawRecipe();
  }
  score(); drawStatus(); beat();
}
function react(id, i) {
  const g = glasses[i]; g.used = id; S.lab++; splash(); freeT = 0;
  if (id === 'aguacate') add(ball(0x2f4a24, .042, 0, -.012, 0, 1.15), ball(0x2f4a24, .028, 0, .035, 0, 1.1), cyl(0x5a3a1a, .005, .02, 0, .07, 0));
  if (id === 'limon') { g.to.set(0xff2438); say1('¡Rojo más brillante!', 'El limón es ácido. El pigmento de la jamaica se ve más rojo con los ácidos.'); speak('Rojo más brillante. El limón es ácido.'); }
  else { g.to.set(0x3f6f78); say1('¡Azul verdoso!', 'El bicarbonato es básico. El mismo pigmento cambia a tonos azules y verdes.'); speak('Azul verdoso. El bicarbonato es una sustancia básica.'); }
  flashT = 6; score(); drawStatus();
  if (S.lab === 2) setTimeout(() => { if (playing('lab')) { toPhase('serve'); openCard('vapor'); } }, 6000);
}
function finish() {
  if (S.done) return; S.done = true; card = null; freeT = 0; score(); mode = 'wait'; homeRig(); endMemo(); results[slot] = {score: S.score, el: S.el, fin: true};
  hands.forEach(h => letGo(h)); card = null; show3d.visible = false; setPanels(); beat(); drawMenu(); cheer(2); ding(72, 76, 79, 84);
}

/* ================= manos: lentes y mouse ================= */
let view = 'pc';
const hands = [0, 1].map(i => {
  const c = renderer.xr.getController(i); rig.add(c);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({color: 0xffd21f})); c.add(line);
  const palm = ball(0xffd21f, .028, 0, 0, .02); c.add(palm);
  const h = {i, c, line, gp: null, held: null, pos: new THREE.Vector3(), tip: new THREE.Vector3(), prev: new THREE.Vector3(), ray: new THREE.Ray(), hot: null, full: false, live: false};
  c.addEventListener('connected', e => { h.gp = e.data.gamepad; h.live = true; }); c.addEventListener('disconnected', () => { h.live = false; h.gp = null; letGo(h); });
  c.addEventListener('selectstart', () => press(h)); c.addEventListener('selectend', () => { if (h.held) drop(h); });
  return h;
});
const mouse = {i: 2, c: null, held: null, pos: new THREE.Vector3(), tip: new THREE.Vector3(), prev: new THREE.Vector3(), ray: new THREE.Ray(), hot: null, full: false, live: true};
hands.push(mouse);
const buzz = (h, s, ms) => { try { h.gp?.hapticActuators?.[0]?.pulse(s, ms); } catch (e) {} };
const ndc = new THREE.Vector2(0, 0), rc = new THREE.Raycaster(), tv = new THREE.Vector3(), hq = new THREE.Quaternion(), upv = new THREE.Vector3();
const hoverPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + .3));
function pose(h) {
  if (h.c) { h.c.updateWorldMatrix(true, false); h.pos.setFromMatrixPosition(h.c.matrixWorld); h.ray.origin.copy(h.pos); h.ray.direction.set(0, 0, -1).transformDirection(h.c.matrixWorld); }
  else { rc.setFromCamera(ndc, cam); h.ray.copy(rc.ray); if (!h.ray.intersectPlane(hoverPlane, h.pos) || h.pos.distanceTo(h.ray.origin) > 4) h.ray.at(1.7, h.pos); }
  h.tip.copy(h.pos); if (h.held?.id === 'ladle') h.tip.addScaledVector(h.c ? h.ray.direction : tv.set(0, -1, 0), h.c ? .31 : .1);
}
function aimAt(h, kinds) {
  let best = null, bd = 1e9;
  // primero, lo que el rayo toca de verdad (así se elige la figura que se ve, no la de atrás)
  const touching = h.c && targets.some(t => t.on() && (!kinds || kinds.includes(t.kind)) && h.tip.distanceTo(t.obj.getWorldPosition(t.w).setY(t.w.y + (t.lift || 0))) < t.r + .04);
  if (!touching && kinds && kinds.includes('figure')) {
    const on = targets.filter(t => t.kind === 'figure' && t.on()); rc.ray.copy(h.ray); rc.far = 7.5;
    const hit = rc.intersectObjects(on.map(t => t.obj), true).find(q => q.object.visible && !q.object.isSprite); rc.far = Infinity;
    if (hit) { let o = hit.object; while (o && !on.some(t => t.obj === o)) o = o.parent; const t = on.find(q => q.obj === o); if (t && !(t.maxD && t.obj.getWorldPosition(t.w).distanceTo(camW) > t.maxD)) { t.w.y += t.lift || 0; return t; } }
  }
  for (const t of targets) {
    if (!t.on() || (kinds && !kinds.includes(t.kind))) continue;
    t.obj.getWorldPosition(t.w); t.w.y += t.lift || 0;
    if (t.maxD && t.w.distanceTo(camW) > t.maxD) continue;
    const near = h.c ? h.tip.distanceTo(t.w) : 9; let d = 1e9;
    if (near < t.r + .04) d = near - 10;
    else if (h.ray.distanceSqToPoint(t.w) < t.r * t.r && tv.subVectors(t.w, h.ray.origin).dot(h.ray.direction) > 0) d = h.ray.distanceSqToPoint(t.w) / (t.r * t.r) * .3 + h.ray.origin.distanceTo(t.w);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
const accepts = h => phase === 'walk' ? ['figure', 'sign', 'exit', 'pila'] : !h.held ? ['basket', 'fire', 'ladle', 'labitem'] : h.held.id === 'ladle' ? ['pot', 'jar'] : h.held.lab ? ['glass'] : ['pot'];
function menuHit(h) { rc.ray.copy(h.ray); const p = menu.mesh.visible && rc.intersectObject(menu.mesh)[0]; return p ? menu.hit(p.uv) : null; }
function press(h) {
  wake(); pose(h);
  if (mode !== 'play') { const b = menuHit(h); if (b) { buzz(h, .5, 40); act(b.id); } return; }
  if (volP.mesh.visible) { rc.ray.copy(h.ray); const p = rc.intersectObject(volP.mesh)[0], b = p && volP.hit(p.uv); if (b) { buzz(h, .4, 30); setVol(Math.round((VOL + (b.id === 'volUp' ? .1 : -.1)) * 10) / 10); ding(b.id === 'volUp' ? 76 : 67); return; } }
  if (info.mesh.visible && card) { rc.ray.copy(h.ray); const p = rc.intersectObject(info.mesh)[0], b = p && info.hit(p.uv); if (b) { buzz(h, .5, 40); if (b.id === 'next') nextFromSummary(); else if (b.id === 'retry') retry3(); else if (b.id === 'restartYes') restartGame(); else if (b.id === 'restartNo') closeRestart(); else if (b.id === 'quit') { card = null; freeT = 0; drawInfo(); finish(); } else { card = null; freeT = 0; drawInfo(); if (S.reAsk && S.ask != null) { S.reAsk = false; placeAsk(); drawAsk('Ahora sí: pon el + de la pila junto al + de la linterna.'); askP.mesh.visible = true; } } return; } }
  if (card === 'lost' || card === 'restart') return;
  if (card === 'summary') { if (renderer.xr.isPresenting && performance.now() - sumAt > 1200) nextFromSummary(); return; }
  if (phase === 'walk' && S.ask != null && askP.mesh.visible) { rc.ray.copy(h.ray); const p = rc.intersectObject(askP.mesh)[0], b = p && askP.hit(p.uv); if (b) { buzz(h, .5, 40); pilaAnswer(b.id); } return; }
  if (phase === 'walk') { const t = aimAt(h, accepts(h)); if (!t) return; buzz(h, .6, 50); if (t.kind === 'pila') pickPila(t.p); else if (t.kind === 'figure') (lvl === 1 ? memoOpen : openFig)(t.fig); else if (t.kind === 'sign') openCard(t.id); else if (t.kind === 'exit') useExit(); return; }
  if (h.held) { if (h === mouse) drop(h); return; }
  const t = aimAt(h, accepts(h)); if (!t) return; buzz(h, .6, 50);
  if (t.kind === 'fire') { S.fire = clamp(S.fire + (t.id === 'mas' ? 1 : -1), 0, 3); ding(t.id === 'mas' ? 72 : 64); drawStatus(); return; }
  if (t.kind === 'ladle') { h.held = {id: 'ladle', m: ladle}; h.prev.copy(h.tip); ding(69); return; }
  const m = model(t.id); t.obj.getWorldPosition(m.position); m.position.y += .1; scene.add(m);
  if (t.kind === 'basket') { S.have[t.id]--; fillBasket(t.id); }
  h.held = {id: t.id, m, lab: t.kind === 'labitem', src: t.kind === 'basket'}; openCard(t.id);
}
function letGo(h) { if (!h.held) return; if (h.held.id === 'ladle') { ladle.position.copy(LADLE); ladle.rotation.set(0, 0, 0); } else { falling.push({m: h.held.m, v: 0}); if (h.held.src) { S.have[h.held.id]++; fillBasket(h.held.id); } } h.full = false; ladle.userData.liq.visible = false; h.held = null; }
function drop(h) {
  pose(h); const it = h.held; if (!it) return;
  if (it.id === 'ladle') { if (h !== mouse || !aimAt(h, ['pot', 'jar'])) letGo(h); return; }
  const t = aimAt(h, accepts(h));
  if (!t) { letGo(h); return; }
  if (it.lab) {
    const i = +t.id.slice(-1); if (glasses[i].used) { say1('Usa el otro vaso', 'Así podrás comparar los dos colores.', true); letGo(h); return; }
    scene.remove(it.m); h.held = null; react(it.id, i);
  } else { scene.remove(it.m); h.held = null; addIngredient(it.id); }
  buzz(h, 1, 80);
}
const falling = [];
function updateHand(h, dt) {
  const active = h.c ? view === 'vr' && h.live : view === 'pc'; if (!active) { h.hot = null; return; }
  pose(h);
  const hot = mode === 'play' ? aimAt(h, accepts(h)) : null; if (hot !== h.hot) { h.hot = hot; if (hot) buzz(h, .25, 20); }
  if (h.line) h.line.scale.z = hot ? Math.max(.05, h.ray.origin.distanceTo(hot.w)) : 1.6;
  const it = h.held; if (!it) return;
  if (it.id === 'ladle') {
    if (h.c) { ladle.position.copy(h.pos); h.c.getWorldQuaternion(ladle.quaternion); } else { ladle.position.copy(h.pos).add(tv.set(0, -.02, .28)); ladle.rotation.set(-.2, 0, 0); }
    if (phase === 'stir' && hot?.kind === 'pot') {
      const d = Math.min(h.tip.distanceTo(h.prev), .12); S.stir = Math.min(1, S.stir + d / 5 * (S.T >= 75 ? 1 : .35));
      floaters.rotation.y += d * 4; floaters.children.forEach(m => { if (m.userData.id === 'piloncillo') m.scale.setScalar(Math.max(.001, .75 * (1 - S.stir))); });
      if (d > .005 && Math.random() < .12 && ac.state === 'running') noise(.2, 700, .12, 'bandpass', 400);
      if (S.stir >= 1) { letGo(h); score(); drawStatus(); toPhase('lab'); }
    }
    if (phase === 'serve' && h.held) {
      const liq = ladle.userData.liq;
      if (!h.full && hot?.kind === 'pot') { h.full = true; liq.visible = true; splash(); buzz(h, .5, 60); }
      else if (h.full && hot?.kind === 'jar') { const j = jars[+hot.id.slice(-1)]; j.full = true; h.full = false; liq.visible = false; S.served++; splash(); ding(74 + S.served * 2); buzz(h, .8, 90); score(); drawStatus(); beat(); if (S.served === 3) finish(); }
      else if (h.full && h.c && upv.set(0, 1, 0).applyQuaternion(h.c.getWorldQuaternion(hq)).y < .25) { h.full = false; liq.visible = false; S.spills++; say1('¡Se derramó!', 'Lleva el cucharón derechito. Perdiste 2 puntos.', true); }
    }
    h.prev.copy(h.tip);
  } else { tv.copy(h.pos); if (h.c) tv.addScaledVector(h.ray.direction, .1); it.m.position.lerp(tv, Math.min(1, dt * 14)); }
}

/* ================= red: salas de 3 jugadores ================= */
const myId = Math.random().toString(36).slice(2, 10);
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const clients = []; let online = false, trying = false, topic = '', sala = 'POSADA';
const peers = new Map(), names = {}; let myName = '', slotMsg = '';
const nameOf = s => s === slot && myName ? myName : names[s] || 'Jugador ' + s;
let slot = 0, ready = false, gid = null, gslots = [], results = {}, lobbyT0 = 0;
// Se usan los tres servidores a la vez: así los lentes siempre coinciden aunque uno falle.
function connect() {
  if (typeof mqtt === 'undefined') { drawMenu(); return; }
  trying = true; topic = 'posada-sectei-2026/teotongo/' + sala;
  for (const url of BROKERS) {
    let c; try { c = mqtt.connect(url, {clientId: 'po_' + myId, keepalive: 20, reconnectPeriod: 5000, connectTimeout: 15000}); } catch (e) { continue; }
    clients.push(c); c.on('error', () => {});
    c.on('connect', () => { c.subscribe(topic, () => beat()); if (!online) { online = true; trying = false; lobbyT0 = performance.now(); } drawMenu(); });
    c.on('close', () => { online = clients.some(q => q.connected); });
    c.on('message', (_, m) => { try { onMsg(JSON.parse(m.toString())); } catch (e) {} });
  }
  setTimeout(() => { trying = false; drawMenu(); }, 12000);
}
const send = o => { const m = JSON.stringify(o); for (const c of clients) if (c.connected) c.publish(topic, m); };
function beat() { if (mode !== 'intro') send({t: 'hb', id: myId, slot, ready, st: mode, nm: myName, need: cfg.need, lv: mode === 'play' ? lvl : 0, score: S.score, el: Math.round(S.el), gid, slots: gslots, dur: gameDur, fin: !!S.done && !!gid, s3: mode === 'play' && lvl === 3 && shared() ? st3() : undefined}); }
addEventListener('pagehide', () => send({t: 'bye', id: myId}));
function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id === myId) return;
  if (m.t === 'bye') { peers.delete(m.id); if (mode !== 'play') drawMenu(); return; }
  if (m.t === 'hb') {
    const p = {id: m.id, slot: [1, 2, 3].includes(m.slot) ? m.slot : 0, ready: !!m.ready, st: String(m.st), nm: String(m.nm || '').slice(0, 12), need: [1, 2, 3].includes(m.need) ? m.need : 1, lv: +m.lv || 0, score: +m.score || 0, el: +m.el || 0, gid: m.gid, fin: !!m.fin, seen: performance.now()};
    const before = peers.get(m.id), news = !before || ['slot', 'ready', 'st', 'score', 'fin'].some(k => before[k] !== p[k]); peers.set(m.id, p);
    if (p.slot && p.slot === slot && mode === 'lobby' && (p.st !== 'lobby' || p.id < myId)) { slot = 0; ready = false; lobbyT0 = performance.now() - 2000; }
    if (p.slot && p.nm) names[p.slot] = p.nm;
    if (gid && p.gid === gid && p.slot) { results[p.slot] = {score: p.score, el: p.el, fin: p.fin}; if (m.s3) merge3(m.s3); }
    if (p.st === 'play' && p.el < 15) tryStart(m);
    if (news && mode !== 'play' && mode !== 'intro') drawMenu();
  }
  if (m.t === 'start') tryStart(m);
  if (m.t === 'p') onPose(m);
  if (m.t === 's3' && m.gid === gid) merge3(m.s);
  if (m.t === 'go3' && m.gid === gid && mode === 'play' && lvl === 3) openGate();
}
function tryStart(m) { if (mode === 'lobby' && slot && ready && Array.isArray(m.slots) && m.slots.includes(slot)) startGame(m); }
const needNow = () => Math.max(cfg.need, ...livePeers().filter(p => p.slot && p.st === 'lobby').map(p => p.need));
function livePeers() { const n = performance.now(); for (const [k, p] of peers) if (n - p.seen > 7000) peers.delete(k); return [...peers.values()]; }
const busyPeers = () => livePeers().some(p => p.slot && (p.st === 'play' || p.st === 'wait'));
function lobbyTick() {
  if (trying) return; const ps = livePeers();
  if (!slot && performance.now() - lobbyT0 > 2500) { const taken = ps.map(p => p.slot); slot = !taken.includes(cfg.me) ? cfg.me : [1, 2, 3].find(n => !taken.includes(n)) || 0; if (slot && slot !== cfg.me) slotMsg = `El jugador ${cfg.me} ya estaba ocupado: ahora eres el jugador ${slot}.`; drawMenu(); beat(); }
  if (!slot || !ready || busyPeers()) return;
  const lob = ps.filter(p => p.slot && p.st === 'lobby');
  if (1 + lob.length < needNow()) return;
  if (lob.every(p => p.ready) && lob.every(p => p.slot > slot)) { const m = {t: 'start', id: myId, gid: myId + Date.now().toString(36), dur: cfg.dur, slots: [slot, ...lob.map(p => p.slot)]}; send(m); startGame(m); }
}
function waitTick() {
  const ps = livePeers();
  const pending = gslots.filter(s => s !== slot && !results[s]?.fin && ps.some(p => p.slot === s && p.gid === gid));
  if (!pending.length) { mode = 'results'; beat(); drawMenu(); drawLearned(); music(0); const w = ranking()[0]; cheer(2.5); speak(w.slot === slot ? (gslots.length > 1 || S.won ? '¡Ganaste! Felicidades.' : '¡Muy bien! Terminaste el recorrido.') : `Ganó ${nameOf(w.slot)}. ¡Muy buen trabajo!`); }
}
setInterval(() => { if (mode === 'lobby') lobbyTick(); if (mode === 'wait') waitTick(); }, 400);
setInterval(() => { beat(); if (mode === 'lobby' || mode === 'wait') drawMenu(); }, 1500);
const ranking = () => gslots.map(s => ({slot: s, score: 0, el: gameDur, ...results[s]})).sort((a, b) => b.score - a.score || a.el - b.el);

/* ================= menús ================= */
function drawMenu() {
  if (mode === 'intro' || mode === 'play') return;
  menu.draw((x, W, H, pn) => {
    cardBg(x, W, H);
    const button = (id, t) => { box(x, 150, 660, W - 300, 110, 30, '#c99a00'); box(x, 150, 650, W - 300, 110, 30, '#ffd21f'); text(x, t, W / 2, 706, F(56), '#6a0040'); pn.btns.push({id, x: 150, y: 640, w: W - 300, h: 130}); };
    if (mode === 'results') {
      const r = ranking(), solo = r.length < 2;
      const t = solo ? (S.won ? '¡Ganaste!' : '¡Terminaste el recorrido!') : r[0].slot === slot ? '¡Ganaste!' : `¡Ganó ${nameOf(r[0].slot)}!`; text(x, t, W / 2, 190, fit(x, t, 80, W - 100), '#ffd21f');
      const tied = !solo && r[0].score === r[1].score; text(x, tied ? 'Empate en puntos: ganó quien tardó menos' : 'Historia y ciencia en San Miguel Teotongo', W / 2, 252, M(28), '#ffffff');
      if (solo) { const me = r[0]; text(x, `${me.score}`, W / 2, 420, F(170), '#ffffff'); text(x, 'puntos de 100', W / 2, 500, F(44), '#ffd21f'); text(x, `Tiempo: ${mmss(me.el)} · Fichas: ${S.seen.length}`, W / 2, 560, M(30), '#ffffff'); button('again', 'Jugar otra vez'); return; }
      [r[1], r[0], r[2]].forEach((p, i) => { if (!p) return; const X = 130 + i * 290, h = [130, 190, 90][i], b = 620; const nm = nameOf(p.slot) + (p.slot === slot ? ' (tú)' : ''); text(x, nm, X + 130, b - h - 66, fit(x, nm, 26, 280).replace('Lilita One', 'Lilita One'), '#ffffff'); text(x, `${p.score} puntos · ${mmss(p.el)}`, X + 130, b - h - 30, M(24), '#ffd21f'); box(x, X, b - h, 260, h, 20, ['#e9e3f5', '#ffd21f', '#ffa25c'][i]); text(x, [2, 1, 3][i], X + 130, b - h / 2 + 4, F(72), '#3a0d63'); });
      button('again', 'Jugar otra vez'); return;
    }
    text(x, 'El ponche de San Miguel Teotongo', W / 2, 190, F(58), '#ffd21f');
    if (mode === 'wait') { text(x, '¡Terminaste!', W / 2, 380, F(96), '#ffffff'); text(x, `Tienes ${S.score} puntos`, W / 2, 480, F(60), '#ffd21f'); text(x, 'Esperando a que terminen los demás…', W / 2, 570, M(32), '#ffffff'); return; }
    text(x, trying ? 'Conectando con la sala…' : online ? `Sala ${sala}` : 'Sin conexión: jugarás solo', W / 2, 250, M(28), '#ffffff');
    const ps = livePeers();
    if (!slot) { text(x, ps.filter(p => p.slot).length >= 3 ? 'La sala está llena' : 'Buscando tu lugar…', W / 2, 450, F(68), '#ffffff'); return; }
    for (let n = 1; n <= 3; n++) {
      const X = 70 + (n - 1) * 328, p = n === slot ? {me: 1, ready} : ps.find(q => q.slot === n), ink = p?.me ? '#3a0d63' : '#ffffff';
      box(x, X, 300, 304, 280, 28, p?.me ? '#ffd21f' : p ? '#8a0c49' : 'rgba(58,13,99,.55)'); text(x, n, X + 152, 380, F(104), ink); const nm = p?.me ? (myName || 'Jugador ' + n) : p?.nm || 'Jugador ' + n; text(x, nm, X + 152, 458, fit(x, nm, 32, 280).replace('Lilita One', 'Lilita One'), ink);
      text(x, p?.me ? 'TÚ' : p ? 'Ocupado' : 'Libre', X + 152, 506, F(42), p?.me ? '#b3125f' : '#ffd21f'); if (p) text(x, p.ready ? '¡Listo!' : 'Preparándose', X + 152, 550, M(26), ink);
    }
    if (slotMsg) text(x, slotMsg, W / 2, 616, fit(x, slotMsg, 26, W - 80).replace('Lilita One', 'Lilita One'), '#ffffff');
    if (busyPeers()) text(x, 'Hay una partida en curso. Espera un momento.', W / 2, 705, M(32), '#ffd21f');
    else if (!ready) button('ready', '¡Estoy listo!');
    else { const have = 1 + ps.filter(p => p.slot && p.st === 'lobby').length, need = needNow(); text(x, have < need ? `Faltan ${need - have} jugador${need - have > 1 ? 'es' : ''} para empezar…` : 'Esperando a que los demás estén listos…', W / 2, 705, M(32), '#ffd21f'); }
  });
}
function drawLearned() {
  const ids = S.seen.filter(i => !['agua', 'vapor', 'mercado', 'calle', 'plaza', 'bascula', 'oscuras'].includes(i)).sort(() => Math.random() - .5).slice(0, 3);
  recipe.mesh.visible = true;
  recipe.draw((x, W, H) => {
    box(x, 6, 6, W - 12, H - 12, 34, '#fff8ea', '#ffd21f', 10); text(x, 'Hoy descubriste…', W / 2, 58, F(50), '#d61a78'); let y = 124;
    for (const id of ids) { text(x, FICHAS[id].nombre, 36, y, F(34), '#11807a', 'left'); y += 38; y += wrap(x, FICHAS[id].dato, 36, y, W - 70, 33, '600 26px Montserrat, system-ui, sans-serif', '#2a0b2a', 4) * 33 + 18; }
    text(x, `Conociste ${S.seen.length} de ${Object.keys(FICHAS).length} fichas`, W / 2, H - 40, M(26), '#5b1a8f');
  });
}
function setPanels() { const p = mode === 'play', w = phase === 'walk'; menu.mesh.visible = !p && mode !== 'intro'; recipe.mesh.visible = status.mesh.visible = p && !w; info.mesh.visible = p && (!w || !!card || !!flash); hud.mesh.visible = p && w; if (!p) show3d.visible = false; }
function act(id) {
  if (id === 'ready' && mode === 'lobby' && slot) { ready = true; ding(72, 79); beat(); drawMenu(); lobbyTick(); }
  if (id === 'again' && mode === 'results') { startSolo(); }
}
let before = null, byLatch = false;
// con lentes: el botón B (control derecho) o Y (izquierdo) abre el aviso para empezar de nuevo
function menuBtnPoll() {
  if (!renderer.xr.isPresenting) return; let down = false;
  for (const src of renderer.xr.getSession()?.inputSources || []) if (src.gamepad?.buttons[5]?.pressed) down = true;
  if (down && !byLatch) askRestart(); byLatch = down;
}
function askRestart() {
  if (mode !== 'play' && mode !== 'results') return;
  if (mode === 'results') return restartGame();
  if (card === 'restart') return renderer.xr.isPresenting ? restartGame() : closeRestart();
  before = {card, cardT, freeT}; card = 'restart'; cardT = 1e9; freeT = 1e9; flash = null; show3d.clear(); setPanels(); placeFront(); drawInfo(); ding(67, 72);
}
function closeRestart() { const b = before || {card: null, cardT: 0, freeT: 0}; before = null; card = b.card; cardT = b.cardT; freeT = b.freeT; drawInfo(); setPanels(); }
function restartGame() {
  // regresa a la página de presentación (sale de los lentes si hace falta) para que empiece otra persona
  try { speechSynthesis.cancel(); } catch (e) {} music(0);
  const go = () => location.replace(location.href.split('?')[0].split('#')[0]);
  const ses = renderer.xr.isPresenting && renderer.xr.getSession();
  if (ses) { ses.end().catch(() => {}).finally(() => setTimeout(go, 150)); setTimeout(go, 1500); } else go();
}
$('#resetBtn').addEventListener('click', e => { e.stopPropagation(); wake(); askRestart(); });
function startSolo() { slot = 1; ready = true; startGame({gid: myId + Date.now().toString(36), slots: [1], dur: cfg.dur}); const n = +new URLSearchParams(location.search).get('nivel'); if (n === 2 || n === 3) startLevel(n); }
function startGame(m) {
  reset(); gid = String(m.gid); gslots = m.slots.filter(s => [1, 2, 3].includes(s)); gameDur = clamp(+m.dur || 300, 60, 900); results = {};
  mode = 'play'; setPanels(); drawRecipe(); drawStatus(); startLevel(1); music(.13); cheer(1.2); beat();
}
function enter(v) {
  wake(); view = v; $('#layer').classList.add('off'); document.body.classList.remove('on-pres'); dispatchEvent(new Event('resize')); $('#tools').hidden = v === 'vr';
  if (mode === 'intro') { music(.13); startSolo(); return; }
  setPanels(); drawMenu();
}
$('#pcBtn').addEventListener('click', () => enter('pc'));
$('#vrBtn').addEventListener('click', async () => {
  wake();
  try {
    const s = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'hand-tracking']});
    s.addEventListener('end', () => { hands.forEach(h => letGo(h)); view = 'pc'; $('#layer').classList.remove('off'); $('#playBtn').textContent = 'Volver a los lentes'; resize(); });
    await renderer.xr.setSession(s); enter('vr');
  } catch (e) { $('#net').textContent = 'No se pudo abrir la realidad virtual en este navegador.'; }
});
// un solo botón: si hay lentes de realidad virtual entra a los lentes; si no, juega en la pantalla (tableta o computadora)
let vrOk = false;
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { vrOk = ok; }).catch(() => {});
$('#startBtn').addEventListener('click', () => $('#playBtn').click());
$('#howBtn').addEventListener('click', () => { $('#pres').hidden = true; $('#howto').hidden = false; $('#layer').scrollTop = 0; });
$('#backBtn').addEventListener('click', () => { $('#howto').hidden = true; $('#pres').hidden = false; $('#layer').scrollTop = 0; });
$('#playBtn').addEventListener('click', () => { if (vrOk) $('#vrBtn').click(); else enter('pc'); });

/* ================= pantalla ================= */
function setNdc(e) { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); }
cv.addEventListener('pointermove', e => { setNdc(e); cv.style.cursor = mouse.hot ? 'pointer' : ''; });
let drag = null;
cv.addEventListener('pointerdown', e => { if (view !== 'pc') return; wake(); setNdc(e); drag = {x: e.clientX, y: e.clientY, moved: false}; });
cv.addEventListener('pointermove', e => { if (!drag || !(e.buttons & 1)) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 7) drag.moved = true; if (drag.moved && playing('walk')) { yaw -= dx * .006; pitch = clamp(pitch - dy * .004, -.9, .7); drag.x = e.clientX; drag.y = e.clientY; } });
cv.addEventListener('pointerup', e => { if (view !== 'pc' || !drag) return; const d = drag; drag = null; if (!d.moved) { setNdc(e); press(mouse); } });
function resize() { if (renderer.xr.isPresenting) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = 60; cam.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage);


/* ================= niveles 1 a 3: caminar por San Miguel Teotongo ================= */
const LEVELS = [
  {card: 'mercado', obs: [...[-4, -7.6, -11.2, -14.8, -18.4].flatMap(z => [[-5.2, z, 1.55], [5.2, z, 1.55]])], X: 100, hw: 7, len: 22, slope: 0, fog: 34, items: {tejocote: 2, guayaba: 2}, extra: ['chile', 'chile', 'jitomate', 'jitomate', 'aguacate', 'aguacate', 'limon', 'limon'], n: 12, next: 'Nivel 2 · La calle empinada'},
  {card: 'calle', X: 200, hw: 5.4, len: 36, slope: .1, curb: 3, fog: 70, items: {cana: 2, tamarindo: 2, piloncillo: 1}, extra: ['aguacate', 'carbon', 'jarrito'], n: 15, rocks: true, next: 'Nivel 3 · Las calles oscuras'},
  {card: 'oscuras', X: 300, hw: 22, len: 42.5, slope: 0, fog: 13, items: {}, extra: [], n: 0, dark: true, next: '¡Ver mis puntos!'},
];
let lvl = 0, L = null, yaw = 0, pitch = 0;
const camW = new THREE.Vector3(), wv = new THREE.Vector3(), wv2 = new THREE.Vector3(), wq = new THREE.Quaternion();
const groundAt = (Lv, x, z) => clamp(-z, 0, Lv.len + 3) * Lv.slope + (Lv.curb && Math.abs(x) > Lv.curb ? .15 : 0);
const glowTex = canvasTex(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,230,120,1)'); q.addColorStop(.4, 'rgba(255,210,31,.45)'); q.addColorStop(1, 'rgba(255,210,31,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
const halo = s => { const h = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); h.scale.setScalar(s); h.visible = false; return h; };
function papel(G, a, b) {
  const d = wv.subVectors(b, a).clone(), n = Math.max(2, Math.floor(d.length() / .38)), ry = -Math.atan2(d.z, d.x);
  const m = new THREE.InstancedMesh(flags.geometry, flags.material, n), mt = new THREE.Matrix4(), col = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion();
  const base = []; (G.userData.papel ||= []).push({m, base});
  for (let i = 0; i < n; i++) { const p = a.clone().addScaledVector(d, (i + .5) / n); base.push({p, ry, ph: Math.random() * 6 + i * .35}); e.set(rnd(-.25, .25), ry, 0); q.setFromEuler(e); mt.compose(p, q, flagS); m.setMatrixAt(i, mt); m.setColorAt(i, col.set(PAL[i % PAL.length])); }
  G.add(m); const c = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 4), lam({color: 0xeeeeee})); stretch(c, a, b); G.add(c);
}
const winMat = new THREE.MeshBasicMaterial({color: 0xffe39a}), doorMat = lam({color: 0x4a1d12}), roofMat = lam({color: 0xe9e1d8}), darkMat = lam({color: 0x222222});
function house(G, x, z, w, h, rotY, y0, color, rise = 0, d = 4) {
  const g = new THREE.Group(), H = h + rise;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), lam({color})); b.position.y = H / 2; g.add(b);
  const r = new THREE.Mesh(new THREE.BoxGeometry(w + .15, .18, d + .15), roofMat); r.position.y = H + .09; g.add(r);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.9), doorMat); door.position.set(-w * .2, rise + 1.25, d / 2 + .02); g.add(door);
  const wi = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), winMat); wi.position.set(w * .22, rise + 1.9, d / 2 + .02); g.add(wi);
  if (h > 4.4) { const w2 = wi.clone(); w2.position.set(-w * .2, rise + 3.7, d / 2 + .02); g.add(w2); const w3 = wi.clone(); w3.position.set(w * .22, rise + 3.7, d / 2 + .02); g.add(w3); }
  if (Math.random() < .5) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .9, 12), darkMat); t.position.set(rnd(-w / 4, w / 4), H + .63, rnd(-d / 4, 0)); g.add(t); }
  else for (let i = 0; i < 4; i++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .7, 4), darkMat); v.position.set((i % 2 ? 1 : -1) * w * .42, H + .45, (i < 2 ? 1 : -1) * (d / 2 - .2)); g.add(v); }
  g.position.set(x, y0, z); g.rotation.y = rotY; G.add(g); (G.userData.fac ||= []).push({g, w, H});
}
function street(G, Lv) {
  // fila de casas a los lados, atrás y adelante
  const side = Lv.hw + 2.2;
  for (const s of [-1, 1]) for (let z = 3; z > -Lv.len - 3;) { const w = rnd(3.4, 4.6), zc = z - w / 2, lo = groundAt(Lv, 0, z), hi = groundAt(Lv, 0, z - w); house(G, s * side, zc, w, rnd(3.2, 6), s > 0 ? -Math.PI / 2 : Math.PI / 2, lo - .3, PAL[Math.floor(Math.random() * 8)], hi - lo + .3); z -= w; }
  for (const [z, ry] of Lv.slope ? [[4.6, Math.PI]] : [[-Lv.len - 4.4, 0], [4.6, Math.PI]]) for (let x = -side; x < side;) { const w = rnd(3.4, 4.4); house(G, x + w / 2, z, w, rnd(3.4, 6), ry, groundAt(Lv, 0, z) - .3, PAL[Math.floor(Math.random() * 8)], .3); x += w; }
  // faroles
  for (let z = -2; z > -Lv.len; z -= 7) for (const s of [-1, 1]) { const y = groundAt(Lv, s * (Lv.hw - .3), z); const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 3.4, 6), darkMat); p.position.set(s * (Lv.hw - .3), y + 1.7, z); G.add(p); const bl = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({color: 0xfff0b0})); bl.position.set(s * (Lv.hw - .5), y + 3.4, z); G.add(bl); }
  // papel picado
  for (let z = -3; z > -Lv.len; z -= 4.5) { const y = groundAt(Lv, 0, z) + 4.3; papel(G, new THREE.Vector3(-Lv.hw - .5, y, z), new THREE.Vector3(Lv.hw + .5, y + .2, z - .3)); }
}
function floorSlab(G, w, x0, z0, len, lift, mat, Lv) {
  const g = new THREE.PlaneGeometry(w, len, 1, Math.ceil(len)); g.rotateX(-Math.PI / 2); g.translate(x0, 0, z0 - len / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, clamp(-p.getZ(i), 0, Lv.len + 3) * Lv.slope + lift);
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); G.add(m); return m;
}
function signTex(lines, bg = '#ffffff', ink = '#d61a78', logo = false) {
  return canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#d61a78'; x.fillRect(0, h - 16, w, 16);
    let y = 128; if (logo && logoImg.complete && logoImg.naturalWidth) { const lh = 92, lw = lh * logoImg.naturalWidth / logoImg.naturalHeight; x.drawImage(logoImg, w / 2 - lw / 2, 14, lw, lh); y = 182; }
    lines.forEach((t, i) => text(x, t, w / 2, y + (i - (lines.length - 1) / 2) * 70, F(lines.length > 1 && !logo ? 62 : 70), ink));
  });
}
function arch(G, Lv, z, lines, logo, w = 5) {
  const y = groundAt(Lv, 0, z);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, 4.4, 8), lam({color: 0x6b3b1f})); p.position.set(s * w / 2, y + 2.2, z); G.add(p); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(w + .4, (w + .4) / 4), new THREE.MeshBasicMaterial({map: signTex(lines, '#ffffff', '#d61a78', logo), side: THREE.DoubleSide})); ban.position.set(0, y + 3.9, z); G.add(ban);
  return ban;
}
function kiosk(G, li, id, x, z, ry) {
  const Lv = LEVELS[li], y = groundAt(Lv, x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.4, 6), darkMat); p.position.y = .7; g.add(p);
  const tx = canvasTex(512, 320, (c, w, h) => { box(c, 6, 6, w - 12, h - 12, 30, '#3a0d63', '#ffd21f', 10); text(c, '¿Sabías que…?', w / 2, 70, F(54), '#ffd21f'); const t = FICHAS[id].nombre; text(c, t, w / 2, 160, F(t.length > 16 ? 44 : 56), '#ffffff'); text(c, 'Tócame para leer', w / 2, 248, M(30), '#8fe0d8'); });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(.95, .6), new THREE.MeshBasicMaterial({map: tx})); b.position.y = 1.65; b.rotation.x = -.15; g.add(b);
  const t = target(id, 'sign', g, .55, () => playing('walk') && lvl === li + 1); t.lift = 1.6; t.maxD = 4.5;
}
/* ================= ambiente navideño: series de luces y papel picado al viento ================= */
const LUZ = ['#ff3048', '#2bd94a', '#ffd21f', '#3fa9ff', '#ff5fb0', '#ffe7a0'];
function lucesNavidad(G, Lv) {
  const pts = [], tmp = new THREE.Vector3();
  // en el borde del techo de cada casa, en curvitas
  for (const f of G.userData.fac || []) {
    f.g.updateMatrix(); const n = Math.max(8, Math.round(f.w / .26)), loops = Math.max(2, Math.round(f.w / 1.1));
    for (let k = 0; k <= n; k++) { const u = k / n; tmp.set(-f.w / 2 + .12 + u * (f.w - .24), f.H - .14 - .22 * Math.abs(Math.sin(u * Math.PI * loops)), 2.07).applyMatrix4(f.g.matrix); pts.push(tmp.clone()); }
  }
  // guirnaldas que cruzan el pasillo, entre las tiras de papel picado
  for (let z = -5.2; z > -Lv.len; z -= 4.5) {
    const a = new THREE.Vector3(-Lv.hw - 1.9, 3.9, z), b = new THREE.Vector3(Lv.hw + 1.9, 3.9, z - .4), n = 34;
    const line = []; for (let k = 0; k <= n; k++) { const u = k / n; tmp.lerpVectors(a, b, u); tmp.y -= Math.sin(u * Math.PI) * .7; pts.push(tmp.clone()); line.push(tmp.clone()); }
    G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({color: 0x1b3a1b})));
  }
  const n = pts.length;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6), new THREE.MeshBasicMaterial({fog: false}), n), mt = new THREE.Matrix4(), col = new THREE.Color();
  pts.forEach((p, k) => { mt.makeTranslation(p.x, p.y, p.z); bulbs.setMatrixAt(k, mt); bulbs.setColorAt(k, col.set(LUZ[k % LUZ.length])); });
  G.add(bulbs);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p.x, p.y, p.z]), 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const glow = new THREE.Points(gg, new THREE.PointsMaterial({size: .75, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  G.add(glow);
  G.userData.luces = {bulbs, glow, n, last: -1};
}
const lc = new THREE.Color(), lc2 = new THREE.Color();
function ambienteTick(t) {
  const G = levelG[lvl - 1]; if (!G || !G.visible) return;
  // papel picado meciéndose con el aire
  for (const {m, base} of G.userData.papel || []) {
    base.forEach((b, i) => { flagE.set(Math.sin(t * 1.8 + b.ph) * .32 + Math.sin(t * .6 + b.ph * .5) * .12, b.ry, Math.sin(t * 1.3 + b.ph) * .05); flagQ.setFromEuler(flagE); flagM.compose(b.p, flagQ, flagS); m.setMatrixAt(i, flagM); });
    m.instanceMatrix.needsUpdate = true;
  }
  // series de luces: van cambiando como las de verdad
  const Lz = G.userData.luces; if (!Lz) return;
  const step = Math.floor(t * 3); if (step === Lz.last) return; Lz.last = step;
  const mode = Math.floor(t / 6) % 3, cols = Lz.glow.geometry.attributes.color;
  for (let k = 0; k < Lz.n; k++) {
    const on = mode === 0 ? (k + step) % 3 !== 0 : mode === 1 ? (step + Math.floor(k / 6)) % 2 === 0 : true;
    lc.set(LUZ[(k + (mode === 2 ? step : 0)) % LUZ.length]); lc2.copy(lc).multiplyScalar(on ? 1 : .18);
    Lz.bulbs.setColorAt(k, lc2); cols.setXYZ(k, on ? lc.r * .9 : 0, on ? lc.g * .9 : 0, on ? lc.b * .9 : 0);
  }
  Lz.bulbs.instanceColor.needsUpdate = true; cols.needsUpdate = true;
}

/* ================= nivel 3: el barrio a oscuras (calles, callejones y lugares para orientarse) ================= */
// Cada rectángulo es una parte por donde se puede caminar: [x0, x1, z0, z1].
const CALLES = [
  [-22, 22, -2, 2], [-22, 22, -15.5, -11.5], [-22, 22, -30, -24], [-22, 22, -42.5, -38.5],
  [-22, -18, -42.5, 2], [-8.5, -4.5, -42.5, 2], [4.5, 8.5, -42.5, 2], [18, 22, -42.5, 2],
  [-1.1, 1.1, -25.5, -14], [-19.5, -7, -7.85, -5.65], [7, 19.5, -35.35, -33.15], // callejones (entran bien a las calles)
];
const walkable = (x, z, m = .35) => CALLES.some(r => x >= r[0] + m && x <= r[1] - m && z >= r[2] + m && z <= r[3] - m);
function slide(x, z, dx, dz, m) { if (walkable(x + dx, z + dz, m)) return [x + dx, z + dz]; if (walkable(x + dx, z, m)) return [x + dx, z]; if (walkable(x, z + dz, m)) return [x, z + dz]; return [x, z]; }
const PILAS_AT = [[-6.5, -7.5], [-13, -6.75], [0, -20], [20, -7], [-20, -22], [13, -27], [13, -34.25], [-8, -40.5], [20, -38]];
const SALIDAS = [[0, -15.4], [0, -24.2], [-18.2, -6.75], [-8.3, -6.75], [8.3, -34.25], [18.2, -34.25], [-20, -40.5], [20, -13.5], [20, 0], [-20, -27], [6.5, -40.5], [-20, -13.5], [6.5, -27]];
const nightWin = new THREE.MeshLambertMaterial({color: 0x161428}), candleWin = new THREE.MeshBasicMaterial({color: 0x5a3a12});
function blockHouses(G, xa, xb, za, zb, sides, colorSeed) {
  const dz = Math.min(4, (zb - za) / (sides.includes('N') && sides.includes('S') ? 2 : 1)), dx = Math.min(4, (xb - xa) / (sides.includes('E') && sides.includes('W') ? 2 : 1));
  const row = (a, b, put) => { let s = a; const L = b - a; while (b - s > .5) { let w = rnd(3.4, 5); if (b - s - w < 2.2) w = b - s; put(s + w / 2, w); s += w; } };
  const col = () => PAL[Math.floor(Math.random() * 8)], h = () => rnd(3.2, 6);
  if (sides.includes('S')) row(xa, xb, (c, w) => house(G, c, zb - dz / 2, w, h(), 0, 0, col(), 0, dz));
  if (sides.includes('N')) row(xa, xb, (c, w) => house(G, c, za + dz / 2, w, h(), Math.PI, 0, col(), 0, dz));
  const z0 = za + (sides.includes('N') ? dz : 0), z1 = zb - (sides.includes('S') ? dz : 0);
  if (sides.includes('E')) row(z0, z1, (c, w) => house(G, xb - dx / 2, c, w, h(), Math.PI / 2, 0, col(), 0, dx));
  if (sides.includes('W')) row(z0, z1, (c, w) => house(G, xa + dx / 2, c, w, h(), -Math.PI / 2, 0, col(), 0, dx));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(xb - xa - .2, .2, zb - za - .2), lam({color: 0x2a2530})); roof.position.set((xa + xb) / 2, 3, (za + zb) / 2); G.add(roof);
}
function buildBarrio(G, Lv) {
  const paving = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#4a4650'; x.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) { x.fillStyle = `hsl(${rnd(230, 280)},6%,${rnd(24, 38)}%)`; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, h), rnd(8, 18), rnd(6, 12), rnd(0, 3), 0, 7); x.fill(); } }, [12, 12]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), lam({map: paving})); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -20.25); G.add(fl);
  // manzanas
  blockHouses(G, -18, -8.5, -11.5, -7.85, 'NSEW'); blockHouses(G, -18, -8.5, -5.65, -2, 'NSEW');
  blockHouses(G, -4.5, 4.5, -11.5, -2, 'NEW'); blockHouses(G, 8.5, 18, -11.5, -2, 'NSEW');
  blockHouses(G, -18, -8.5, -24, -15.5, 'SEW'); blockHouses(G, -4.5, -1.1, -24, -15.5, 'NSEW'); blockHouses(G, 1.1, 4.5, -24, -15.5, 'NSEW'); blockHouses(G, 8.5, 18, -24, -15.5, 'NSEW');
  blockHouses(G, -4.5, 4.5, -38.5, -30, 'NSEW'); blockHouses(G, 8.5, 18, -38.5, -35.35, 'NSEW'); blockHouses(G, 8.5, 18, -33.15, -30, 'NSEW');
  // orillas del barrio, mirando hacia adentro
  blockHouses(G, -26, -22, -46.5, 6, 'E'); blockHouses(G, 22, 26, -46.5, 6, 'W'); blockHouses(G, -22, 22, 2, 6, 'N');
  blockHouses(G, -22, -5, -46.5, -42.5, 'S'); blockHouses(G, 5, 22, -46.5, -42.5, 'S');
  // la capilla, frente a la calle donde empiezas
  { const c = new THREE.Group(); c.position.set(0, 0, -4.6); G.add(c); const cream = lam({color: 0xe9dcc2});
    const b = new THREE.Mesh(new THREE.BoxGeometry(8.6, 6, 5), cream); b.position.y = 3; c.add(b);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(2, 3.4, 2), cream); tw.position.set(2.8, 7.7, 1); c.add(tw);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam({color: 0xd9a520})); cup.position.set(2.8, 9.4, 1); c.add(cup);
    for (const [w, hh, y] of [[.16, 1.1, 10.9], [.7, .16, 11.1]]) { const cr = new THREE.Mesh(new THREE.BoxGeometry(w, hh, .12), lam({color: 0xd9a520})); cr.position.set(2.8, y, 1); c.add(cr); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3), doorMat); door.position.set(0, 1.5, 2.52); c.add(door);
    for (const sx of [-1.4, 1.4]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .25, 8), lam({color: 0xf3ead8})); v.position.set(sx, .13, 2.75); c.add(v); const fl2 = halo(.5); fl2.visible = true; fl2.position.set(sx, .36, 2.75); fl2.material.opacity = .8; c.add(fl2); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .9), new THREE.MeshBasicMaterial({map: signTex(['Capilla de San Miguel'], '#f3ead8', '#5b1a8f')})); sg.position.set(0, 4.2, 2.52); c.add(sg); }
  // la cancha, con su reja
  { const c = new THREE.Group(); c.position.set(-13.25, 0, -34.25); G.add(c);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 8.3), lam({color: 0x3f6b56})); f.rotation.x = -Math.PI / 2; f.position.y = .02; c.add(f);
    const ln = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.2, 32), new THREE.MeshBasicMaterial({color: 0x9aa89f})); ln.rotation.x = -Math.PI / 2; ln.position.y = .03; c.add(ln);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 3, 6), darkMat); p.position.set(s * 4, 1.5, 0); c.add(p); const tb = new THREE.Mesh(new THREE.BoxGeometry(.06, .9, 1.2), lam({color: 0xeeeeee})); tb.position.set(s * 3.85, 3, 0); c.add(tb); const ring = new THREE.Mesh(new THREE.TorusGeometry(.23, .02, 6, 16), lam({color: 0xff7a1a})); ring.rotation.x = Math.PI / 2; ring.position.set(s * 3.55, 2.7, 0); c.add(ring); }
    const fence = lam({color: 0x6b6f78, transparent: true, opacity: .55});
    for (const [w, d, x, z] of [[9.4, .05, 0, 4.15], [9.4, .05, 0, -4.15], [.05, 8.3, 4.7, 0], [.05, 8.3, -4.7, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), fence); m.position.set(x, 1.1, z); c.add(m); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .65), new THREE.MeshBasicMaterial({map: signTex(['La cancha'], '#ffffff', '#11807a'), side: THREE.DoubleSide})); sg.position.set(0, 2.5, 4.2); c.add(sg); }
  // el mural sobre la avenida
  { const tx = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#2a7fd6'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(380, 80, 46, 0, 7); x.fill(); x.fillStyle = '#5b3a6b'; x.beginPath(); x.moveTo(40, 220); x.lineTo(190, 60); x.lineTo(340, 220); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(150, 103); x.lineTo(190, 60); x.lineTo(230, 103); x.fill(); x.fillStyle = '#2bb34a'; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(60 + k * 80, 236, 30, 40, 0, 0, 7); x.fill(); } x.fillStyle = '#d61a78'; x.fillRect(0, h - 14, w, 14); text(x, 'San Miguel Teotongo', w / 2, 30, F(30), '#ffffff'); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshLambertMaterial({map: tx})); m.position.set(-13.25, 2.1, -24.05); m.rotation.y = Math.PI; G.add(m); }
  // la tiendita
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(3, .8), new THREE.MeshBasicMaterial({map: signTex(['La Tiendita'], '#ffd21f', '#b3125f')})); sg.position.set(13.25, 3.1, -15.4); G.add(sg);
    const lamp = new THREE.PointLight(0xffc070, 3, 7, 1.6); lamp.position.set(13.25, 2.6, -14.6); G.add(lamp); }
  // la posada al fondo: la única casa con luz
  { const g = new THREE.Group(); g.position.set(0, 0, -44.5); G.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 4), lam({color: 0xd61a78})); b.position.y = 3.25; g.add(b);
    for (const [x, y] of [[-3, 4.4], [3, 4.4], [-3, 1.9], [3, 1.9]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), new THREE.MeshBasicMaterial({color: 0xffe39a})); w.position.set(x, y, 2.02); g.add(w); }
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({color: 0xffc46a})); d.position.set(0, 1.2, 2.02); g.add(d);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshBasicMaterial({map: signTex(['¡Posada!'], '#ffd21f', '#b3125f')})); sg.position.set(0, 3.2, 2.03); g.add(sg);
    const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .45 : 1.1; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const st = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({color: 0xffd21f, fog: false, side: THREE.DoubleSide})); st.position.set(0, 8.6, 0); g.add(st); G.userData.star = st;
    const sh2 = halo(6); sh2.visible = true; sh2.material.opacity = .7; sh2.position.set(0, 8.6, .1); g.add(sh2);
    const pl = new THREE.PointLight(0xffa850, 10, 16, 1.4); pl.position.set(0, 2.5, 4); g.add(pl);
    papel(G, new THREE.Vector3(-5, 5.6, -42.3), new THREE.Vector3(5, 5.8, -42.3)); }
  // ventanas: se fue la luz, solo hay algunas velas
  G.traverse(o => { if (o.material === winMat) o.material = Math.random() < .06 ? candleWin : nightWin; });
  // la luna y las estrellas
  { const moon = new THREE.Sprite(new THREE.SpriteMaterial({map: canvasTex(128, 128, (x, w, h) => { const q = x.createRadialGradient(64, 64, 10, 64, 64, 63); q.addColorStop(0, 'rgba(240,244,255,1)'); q.addColorStop(.32, 'rgba(225,232,255,1)'); q.addColorStop(.36, 'rgba(160,180,255,.35)'); q.addColorStop(1, 'rgba(120,140,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }), fog: false, depthWrite: false})); moon.scale.setScalar(26); moon.position.set(-40, 48, -95); G.add(moon);
    const sp = []; for (let k = 0; k < 500; k++) { const a = rnd(0, Math.PI * 2), e = rnd(.12, 1.45), r = 140; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 20); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); G.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: .7, fog: false}))); }
}

const levelG = LEVELS.map((Lv, i) => {
  const G = new THREE.Group(); G.position.x = Lv.X; G.visible = false; scene.add(G);
  const paving = canvasTex(256, 256, (x, w, h) => { x.fillStyle = i === 1 ? '#5b5560' : '#8a5a44'; x.fillRect(0, 0, w, h); for (let k = 0; k < 140; k++) { x.fillStyle = i === 1 ? `hsl(${rnd(250, 290)},8%,${rnd(30, 46)}%)` : `hsl(${rnd(12, 24)},40%,${rnd(30, 42)}%)`; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, h), rnd(8, 18), rnd(6, 12), rnd(0, 3), 0, 7); x.fill(); } }, [4, 10]);
  if (Lv.dark) buildBarrio(G, Lv); else street(G, Lv);
  if (i === 1) {
    floorSlab(G, 6, 0, 3, Lv.len + 6, 0, lam({map: paving}), Lv);
    const walkM = lam({color: 0xc9b8a6}); for (const s of [-1, 1]) floorSlab(G, Lv.hw - 2.9, s * (Lv.hw + 3) / 2, 3, Lv.len + 6, .15, walkM, Lv);
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(Lv.len + 6, 1, Math.ceil(Lv.len), 1); g.rotateY(Math.PI / 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k) - (Lv.len + 6) / 2 + 3; p.setXYZ(k, s * 3, clamp(-z, 0, Lv.len + 3) * Lv.slope + (p.getY(k) > 0 ? .15 : 0), z); } g.computeVertexNormals(); G.add(new THREE.Mesh(g, lam({color: 0xe8e0d6, side: THREE.DoubleSide}))); }
    // volcanes de la sierra al fondo, con las luces de las casas
    const vm = lam({color: 0x3a3050, fog: false});
    for (const [x, z, r, h] of [[0, -125, 60, 38], [-70, -110, 40, 26], [75, -115, 45, 30]]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 40, 1, true), vm); c.position.set(x, h / 2 - 4, z); G.add(c);
      const pts = []; for (let k = 0; k < 260; k++) { const a = rnd(Math.PI * .55, Math.PI * 1.45), t = Math.pow(Math.random(), .7) * .8, rr = r * (1 - t); pts.push(x + Math.sin(a) * rr * -1, t * h - 4 + .5, z - Math.cos(a) * rr); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); G.add(new THREE.Points(pg, new THREE.PointsMaterial({color: 0xffd98a, size: .5, fog: false})));
    }
    kiosk(G, 1, 'sierra', -4.2, -Lv.len + 2.5, .5);
  } else if (!Lv.dark) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(Lv.hw * 2 + 6, Lv.len + 8), lam({map: paving})); fl.rotation.x = -Math.PI / 2; fl.position.z = -Lv.len / 2 + 1; G.add(fl);
  }
  if (i === 0) {
    // puestos del mercado con toldos de colores y fruta
    const fruit = []; const fc = [0xf2a81d, 0xc6d84a, 0xe0341f, 0x7fc242, 0xff7a1a, 0x8a5a2e];
    for (const s of [-1, 1]) for (let z = -4; z > -Lv.len + 1; z -= 3.6) {
      const g = new THREE.Group(); g.position.set(s * 5.2, 0, z); G.add(g);
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, 2.8), lam({color: 0x9a6a3a})); t.position.y = .45; g.add(t);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, .06, 3.3), lam({color: new THREE.Color(PAL[Math.floor(Math.random() * 8)])})); roof.position.set(-s * .2, 2.4, 0); roof.rotation.z = s * .18; g.add(roof);
      for (const [px, pz] of [[-.9, -1.5], [.9, -1.5], [-.9, 1.5], [.9, 1.5]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.4, 5), darkMat); p.position.set(px, 1.2, pz); g.add(p); }
      for (let k = 0; k < 14; k++) fruit.push([s * 5.2 + rnd(-.5, .5), .98, z + rnd(-1.2, 1.2), fc[k % 6]]);
    }
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 8, 6), lam({color: 0xffffff}), fruit.length), mt = new THREE.Matrix4(), col = new THREE.Color();
    fruit.forEach(([x, y, z, c], k) => { mt.makeTranslation(x, y, z); im.setMatrixAt(k, mt); im.setColorAt(k, col.set(c)); }); G.add(im);
    lucesNavidad(G, Lv);
  }
  if (i === 2 && !Lv.dark) {
    // kiosco de la plaza
    const k = new THREE.Group(); k.position.set(0, 0, -9); G.add(k);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, .35, 8), lam({color: 0xe9e1d8})); base.position.y = .17; k.add(base);
    for (let a = 0; a < 8; a++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.6, 6), lam({color: 0xffffff})); p.position.set(Math.cos(a * Math.PI / 4) * 2.1, 1.6, Math.sin(a * Math.PI / 4) * 2.1); k.add(p); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.4, 8), lam({color: 0x2bb34a})); roof.position.y = 3.6; k.add(roof);
    // museo comunitario
    const mu = new THREE.Group(); mu.position.set(-5.6, 0, -15); mu.rotation.y = .6; G.add(mu);
    const mb = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 3), lam({color: 0xf3ead8})); mb.position.y = 2; mu.add(mb);
    const ms = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({map: signTex(['Museo Comunitario', 'San Miguel Teotongo'], '#ffffff', '#5b1a8f')})); ms.position.set(0, 3.2, 1.52); mu.add(ms);
    const md = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), doorMat); md.position.set(0, 1.05, 1.52); mu.add(md);
    kiosk(G, 2, 'museo', -3.6, -11.5, .5); kiosk(G, 2, 'cablebus', 4.2, -6, -.5);
    // cable y cabinas del Cablebús
    const A = new THREE.Vector3(-60, 13, -4), B = new THREE.Vector3(60, 15, -12);
    for (const dz of [0, 1.4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 4), darkMat); stretch(c, A.clone().setZ(A.z + dz), B.clone().setZ(B.z + dz)); G.add(c); }
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(.35, .6, 14, 8), lam({color: 0xd9d9e6})); tower.position.set(14, 7, -6.4); G.add(tower);
    G.userData.cabins = [0, .33, .66].map(o => { const c = new THREE.Group(), bx = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 1.4), lam({color: 0xf4f4f8})); bx.position.y = -1.4; const st = new THREE.Mesh(new THREE.BoxGeometry(1.62, .25, 1.42), lam({color: 0xd61a78})); st.position.y = -1.2; const w = new THREE.Mesh(new THREE.BoxGeometry(1.64, .5, 1.44), new THREE.MeshBasicMaterial({color: 0xffe39a})); w.position.y = -1.6; const ar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .8, 4), darkMat); ar.position.y = -.4; c.add(bx, st, w, ar); G.add(c); c.userData = {o, A, B}; return c; });
  }
  // arco de entrada con el logo y arco de salida
  if (!Lv.dark) arch(G, Lv, -2.2, [i === 0 ? 'Bienvenidos a San Miguel Teotongo' : FICHAS[Lv.card].nombre], true, 4.6);
  if (!Lv.dark) arch(G, Lv, -Lv.len + .5, [i === 2 ? 'Posada' : '¡Siguiente nivel!', i === 2 ? '¡Fin del recorrido!' : Lv.next.replace(/ · /, ': ')], false, 3.4);
  const ex = new THREE.Group(); ex.position.set(0, groundAt(Lv, 0, -Lv.len + .5) + 1.4, -Lv.len + .5); G.add(ex);
  const hl = halo(4); hl.position.y = .4; ex.add(hl); ex.userData.halo = hl;
  const t = target('exit', 'exit', ex, 1.4, () => playing('walk') && lvl === i + 1 && !Lv.dark); t.maxD = 6;
  Lv.exit = ex; Lv.G = G;
  return G;
});

/* ================= figuras navideñas ================= */
function figModel(type) {
  const g = new THREE.Group(), add = (...a) => a.forEach(m => g.add(m)), c = () => PAL[Math.floor(Math.random() * 8)];
  if (type === 'esfera') { add(ball(c(), .3, 0, .32, 0), cyl(0xffd21f, .07, .08, 0, .64, 0)); const r = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 6, 24), lam({color: 0xffffff})); r.rotation.x = Math.PI / 2; r.position.y = .32; add(r); }
  if (type === 'regalo') { const b = mesh(new THREE.BoxGeometry(.55, .5, .55), c(), 0, .25, 0); add(b, mesh(new THREE.BoxGeometry(.57, .52, .1), 0xffd21f, 0, .25, 0), mesh(new THREE.BoxGeometry(.1, .52, .57), 0xffd21f, 0, .25, 0), ball(0xffd21f, .09, -.06, .55, 0), ball(0xffd21f, .09, .06, .55, 0)); }
  if (type === 'pinata') { add(ball(0xffd21f, .25, 0, .5, 0)); for (let k = 0; k < 7; k++) { const p = mesh(G.cone, PAL[k], 0, 0, 0); p.scale.set(.08, .32, .08); const v = new THREE.Vector3().setFromSphericalCoords(1, k < 5 ? Math.PI / 2 : k === 5 ? .01 : Math.PI - .01, k * Math.PI * 2 / 5); p.position.set(v.x * .38, .5 + v.y * .38, v.z * .38); p.quaternion.setFromUnitVectors(UP, v); add(p); } add(cyl(0x6b3b1f, .03, .25, 0, .12, 0)); }
  if (type === 'nochebuena') { add(cyl(0xa8482a, .16, .3, 0, .15, 0)); for (let k = 0; k < 7; k++) { const p = mesh(G.cone, k % 2 ? 0x2f8f3a : 0xd4202a); p.scale.set(.07, .3, .03); const a = k * Math.PI * 2 / 7; p.position.set(Math.cos(a) * .16, .42, Math.sin(a) * .16); p.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); add(p); } add(ball(0xffd21f, .05, 0, .45, 0)); }
  if (type === 'borrego') { add(ball(0xf4f1ea, .25, 0, .45, 0, .8), ball(0x3a2a2a, .11, 0, .58, .25)); for (const [x, z] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) add(cyl(0x3a2a2a, .03, .3, x, .15, z)); add(ball(0xf4f1ea, .06, -.09, .66, .25), ball(0xf4f1ea, .06, .09, .66, .25)); }
  if (type === 'farol') { add(cyl(0x6b3b1f, .03, .5, 0, .25, 0)); const f = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({color: 0xffc94d})); f.scale.set(.2, .38, .2); f.position.y = .7; add(f, cyl(0xd61a78, .22, .06, 0, .9, 0), cyl(0xd61a78, .22, .06, 0, .5, 0)); }
  if (type === 'estrellaNav') { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .13 : .32; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const s = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: .08, bevelEnabled: false}), lam({color: c()})); s.position.set(0, .7, -.04); add(s, cyl(0x6b3b1f, .03, .42, 0, .21, 0)); }
  if (type === 'colacion') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .14, .5, 12), lam({color: 0xf05aa6})); b.position.y = .25; add(b, ball(0xf05aa6, .08, 0, .54, 0, .8)); for (let k = 0; k < 3; k++) add(cyl(0xffffff, .202 - k * .02, .03, 0, .1 + k * .14, 0)); }
  if (type === 'pastor') { const r = mesh(G.cone, 0x8a5a2e, 0, .35, 0); r.scale.set(.22, .7, .22); add(r, ball(0xe7b48a, .12, 0, .78, 0), cyl(0xd9b26b, .2, .03, 0, .88, 0), cyl(0xd9b26b, .1, .12, 0, .94, 0)); const s = cyl(0x6b3b1f, .02, 1, .25, .5, 0); add(s); }
  return g;
}
const FIG_TYPES = ['esfera', 'regalo', 'pinata', 'nochebuena', 'borrego', 'farol', 'estrellaNav', 'colacion', 'pastor'];
const figs = [];
LEVELS.forEach((Lv, li) => {
  const R = li === 2 ? rng(20261216) : Math.random, rr = (a, b) => a + R() * (b - a);
  const spots = [], far = (x, z) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 1.5);
  if (li === 0) for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) spots.push([(col - 1) * 1.9 + (row % 2 ? .95 : 0) - .45, -5.5 - row * 2.6, 0]);
  let tries = 0;
  while (spots.length < Lv.n && tries++ < 4000) {
    let x = rr(-Lv.hw + .7, Lv.hw - .7), z = rr(-Lv.len + 2.2, -3.2);
    if (li === 0 && (Math.abs(x) > 3.6 || Math.hypot(x, z + 17.5) < 2.4)) continue;
    if (li === 1 && Math.abs(x) < 3.2 && R() < .75) continue;
    if (li === 2 && Math.hypot(x, z + 9) < 2.8) continue;
    if (far(x, z)) spots.push([x, z, 0]);
  }
  spots.forEach(([x, z, up], k) => {
    const type = FIG_TYPES[(k + li * 3) % FIG_TYPES.length], g = figModel(type), y = groundAt(Lv, x, z) + up;
    g.position.set(x, y, z); g.rotation.y = rnd(-.6, .6); Lv.G.add(g);
    const hl = halo(1.3); hl.position.y = .4; g.add(hl);
    const f = {g, li, hl, pos: new THREE.Vector3(Lv.X + x, y, z), content: null, open: false, anim: null, cm: null};
    const t = target('fig', 'figure', g, .45, () => playing('walk') && lvl === li + 1 && !f.open && !S.gate); t.lift = .38; t.maxD = li ? 3.6 : 7; t.fig = f;
    figs.push(f);
  });
});
function fillLevel(li) {
  const Lv = LEVELS[li], list = [...Object.entries(Lv.items).flatMap(([id, n]) => Array(n).fill(id)), ...Lv.extra], fs = figs.filter(f => f.li === li);
  while (list.length < fs.length) list.push(null);
  if (li === 2) { let h = 7; for (const ch of String(gid || 'solo')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); const R = rng(h); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } }
  else list.sort(() => Math.random() - .5);
  fs.forEach((f, k) => { closeFig(f); f.done = false; f.ver = 0; f.by = 0; f.content = list[k]; });
}
function closeFig(f) { f.open = false; f.anim = null; f.g.visible = true; f.g.scale.setScalar(1); f.hl.visible = false; if (f.cm) { scene.remove(f.cm); f.cm = null; } }

/* ================= vidas, piedras de tezontle y diablito ================= */
const hurt = new THREE.Mesh(new THREE.SphereGeometry(.25, 12, 8), new THREE.MeshBasicMaterial({color: 0xff2040, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, fog: false})); hurt.renderOrder = 999; cam.add(hurt);
let hurtT = 0, hurtCol = 0xff2040;
const NOTE = {diablito: '¡Te alcanzó un diablito! Perdiste una taza de ponche.', tezontle: '¡Te alcanzó una piedra de tezontle! Hazte a un lado cuando veas que viene.', pastorela: '¡El diablito te alcanzó y se llevó un ingrediente!', carbon: '¡Carbón! Perdiste una taza de ponche.'};
function loseLife(kind) {
  if (S.inv > 0 || S.frozen > 0) return false;
  S.inv = 2.2; S.lives--; if (kind === 'carbon') S.coal++; else S.hits++;
  hurtT = .7; hurtCol = 0xff2040; hands.forEach(h => buzz(h, 1, 260)); if (ac.state === 'running') thump();
  if (!S.seen.includes(kind)) openCard(kind); else note(NOTE[kind], 3);
  if (S.lives <= 0) { S.lives = 3; S.frozen = 5; hurtCol = 0x6fc8ff; hurtT = 5; note('¡Brrr! Te quedaste sin ponche: espera 5 segundos y recuperas tus 3 tazas.', 5); }
  score(); drawHud(); beat(); return true;
}
const rockTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#9b3420'; x.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(40,8,4,${rnd(.4, .8)})`; x.beginPath(); x.arc(rnd(0, w), rnd(0, h), rnd(1.5, 5), 0, 7); x.fill(); } });
const rocks = Array.from({length: 9}, () => {
  const g = new THREE.IcosahedronGeometry(.34, 1), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { wv.fromBufferAttribute(p, k).multiplyScalar(rnd(.85, 1.12)); p.setXYZ(k, wv.x, wv.y, wv.z); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, lam({map: rockTex, flatShading: true})); m.visible = false; scene.add(m);
  const r = {m, on: false, x: 0, z: 0, v: 0, snd: 0};
  return r;
});
let rockT = 6;
function rockTick(dt, px, pz, live) {
  for (const r of rocks) {
    if (!r.on) continue;
    if (live) { r.z += r.v * dt; r.m.rotation.x -= r.v * dt / .34; }
    r.m.position.set(L.X + r.x, groundAt(L, r.x, r.z) + .32, r.z);
    if (r.z > 3) { r.on = false; r.m.visible = false; continue; }
    const d = Math.hypot(px - r.x, pz - r.z);
    if (live && (r.snd -= dt) <= 0) { r.snd = .3; const v = clamp(1 - d / 16, 0, 1); if (v > 0 && ac.state === 'running') noise(.08, 240, v * .9, 'lowpass'); }
    if (live && Math.abs(px - r.x) < .62 && Math.abs(pz - r.z) < .55 && loseLife('tezontle')) { r.on = false; r.m.visible = false; }
  }
  if (!live || !L.rocks) return;
  if ((rockT -= dt) <= 0) { rockT = rnd(2.4, 4.2); const W = L.hw - .5, r = rocks.find(q => !q.on); if (r) { r.on = true; r.m.visible = true; r.x = Math.random() < .5 ? clamp(px + rnd(-.4, .4), -W, W) : rnd(-W, W); r.z = -L.len - .5; r.v = rnd(2.6, 3.4); r.snd = 0; } }
}
const devil = new THREE.Group(); devil.visible = false; scene.add(devil);
{
  const red = lam({color: 0xd4202a}), add = (m, x, y, z) => { m.position.set(x, y, z); devil.add(m); return m; };
  const body = add(new THREE.Mesh(new THREE.CapsuleGeometry(.22, .32, 4, 10), red), 0, .55, 0);
  add(new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), red), 0, 1.02, 0);
  for (const s of [-1, 1]) { const h = add(new THREE.Mesh(new THREE.ConeGeometry(.05, .18, 10), lam({color: 0xffd21f})), s * .1, 1.2, 0); h.rotation.z = -s * .35; add(new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({color: 0xffffff})), s * .07, 1.06, .16); add(new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({color: 0x111111})), s * .07, 1.06, .2); }
  const smile = add(new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 6, 12, Math.PI), new THREE.MeshBasicMaterial({color: 0x330000})), 0, .97, .18); smile.rotation.z = Math.PI;
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, .4, -.2), new THREE.Vector3(0, .3, -.45), new THREE.Vector3(0, .55, -.6), new THREE.Vector3(0, .62, -.5)]), 12, .02, 5), red); devil.add(tail);
  const tip = add(new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 3), red), 0, .66, -.5); tip.rotation.x = -.5;
  const fork = add(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1, 5), lam({color: 0xffd21f})), .3, .7, .05);
  for (const dx of [-.05, 0, .05]) add(new THREE.Mesh(new THREE.ConeGeometry(.015, .1, 5), lam({color: 0xffd21f})), .3 + dx, 1.24, .05);
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), lam({color: 0xffd21f})), s * .26, .62, .05);
  devil.userData.mats = [red];
}
const dv = {t: 0, wait: 0, bell: 0, shown: false};
// cascabel: varias campanitas metálicas que chocan, con un poco de "sacudida"
// respaldo: el mismo cascabel guardado como archivo WAV, por si el navegador no deja sonar el audio del juego
const bellWav = (() => {
  const sr = 22050, n = Math.floor(sr * 1.0), L = new Float32Array(n);
  [[0, 720], [.06, 830], [.13, 940]].forEach(([d, f0], k) => { const a = k === 1 ? 1 : .8, s0 = Math.floor(d * sr);
    for (const [m, g, dec] of [[1, .55, .7], [2.43, .35, .45], [3.9, .2, .25], [5.4, .1, .15]]) for (let i = 0; s0 + i < n && i < dec * sr; i++) { const t = i / sr; L[s0 + i] += Math.sin(2 * Math.PI * f0 * m * t) * g * a * Math.exp(-t * 6.9 / dec) * Math.min(1, t / .003); }
    for (let i = 0; i < .05 * sr; i++) L[s0 + i] += (Math.random() * 2 - 1) * (1 - i / (.05 * sr)) ** 2 * .25 * a; });
  let pk = 0; for (const x of L) pk = Math.max(pk, Math.abs(x)); const b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, L[i] / pk * 32000, true);
  return URL.createObjectURL(new Blob([b], {type: 'audio/wav'}));
})();
const bellEls = [0, 1, 2, 3].map(() => { const e = new Audio(bellWav); e.preload = 'auto'; return e; }); let bellK = 0;
let bellMode = localStorage.getItem('teotongoBell') || 'web';   // 'web' = audio del juego, 'wav' = archivo de respaldo
function bellFile(v, up = 1) { const e = bellEls[bellK++ % bellEls.length]; e.volume = clamp(v * VOL, 0, 1); e.preservesPitch = false; e.playbackRate = clamp(up, .5, 2); e.currentTime = 0; e.play().catch(() => {}); }
// suspenso: violines en trémolo, disonantes, que suben poco a poco (sonido de película de misterio), a volumen moderado
let bellMute = 0;
function violin(m, t, dur, vol, out, glide = 0) {
  const f = 440 * 2 ** ((m - 69) / 12), g = ac.createGain(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
  bp.type = 'peaking'; bp.frequency.value = 2600; bp.gain.value = 6; bp.Q.value = 1.2; lp.type = 'lowpass'; lp.frequency.value = 4200;
  for (const det of [-6, 5]) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.linearRampToValueAtTime(f * 2 ** (glide / 12), t + dur * .8); o.detune.value = det;
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.6; vg.gain.value = f * .006; vib.connect(vg); vg.connect(o.frequency);
    o.connect(bp); o.start(t); vib.start(t); o.stop(t + dur + .1); vib.stop(t + dur + .1);
  }
  // trémolo de arco
  const trem = ac.createOscillator(), tg = ac.createGain(); trem.frequency.value = 11; tg.gain.value = vol * .35; trem.connect(tg); tg.connect(g.gain); trem.start(t); trem.stop(t + dur + .1);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .35); g.gain.setValueAtTime(vol, t + dur - .5); g.gain.linearRampToValueAtTime(.0001, t + dur);
  bp.connect(lp); lp.connect(g); g.connect(out);
}
function suspense() {
  if (ac.state !== 'running') return; const t = ac.currentTime + .02, out = ac.createGain(); out.gain.value = .32; out.connect(master); bellMute = 2.8;
  violin(76, t, 2.4, .05, out, 3);      // violín que sube
  violin(77, t, 2.4, .045, out);        // choca medio tono arriba: tensión
  violin(64, t + .1, 2.3, .04, out);    // viola
  violin(48, t, 2.5, .06, out);         // chelo grave
  violin(54, t + .15, 2.3, .045, out);  // chelo: tritono, suena a misterio
}
function bell(v, pan = 0, up = 1) {
  if (v <= 0) return;
  if (bellMode === 'wav') return bellFile(.45 + .55 * v, up);
  if (ac.state !== 'running') { ac.resume().then(() => bell(v, pan, up)).catch(() => bellFile(v, up)); return; }
  const out = ac.createGain(); out.gain.value = Math.min(1, v) * .75;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1) * .7; out.connect(p); p.connect(bellBus); } else out.connect(bellBus);
  const t0 = ac.currentTime;
  [0, .055 + Math.random() * .02, .12 + Math.random() * .03].forEach((dt, k) => {
    const t = t0 + dt, f0 = (720 + k * 110 + Math.random() * 50) * up, a = k === 1 ? 1 : .8;
    for (const [m, g, dec] of [[1, .55, .7], [2.43, .35, .45], [3.9, .2, .25], [5.4, .1, .15]]) {
      const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * m;
      e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g * a, t + .003); e.gain.exponentialRampToValueAtTime(.0001, t + dec);
      o.connect(e); e.connect(out); o.start(t); o.stop(t + dec + .02);
    }
    const len = Math.floor(ac.sampleRate * .05), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let n = 0; n < len; n++) d[n] = (Math.random() * 2 - 1) * (1 - n / len) ** 2;
    const sN = ac.createBufferSource(), hp = ac.createBiquadFilter(), eN = ac.createGain(); sN.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 5000; eN.gain.value = .5 * a;
    sN.connect(hp); hp.connect(eN); eN.connect(out); sN.start(t);
  });
}
function laugh() { if (ac.state !== 'running') return; for (let k = 0; k < 4; k++) { const t = ac.currentTime + k * .16, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260 - k * 25, t); o.frequency.exponentialRampToValueAtTime(170 - k * 20, t + .12); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g); g.connect(master); o.start(t); o.stop(t + .16); } }
function devilTick(dt, px, pz, live) {
  if (!L.devil) { devil.visible = false; return; }
  if (live) dv.t += dt;
  if (dv.t < 7) return;
  if (!devil.visible) { devil.visible = true; devil.position.set(L.X, 0, -L.len + 1.5); note('¡Viene el diablito! Busca la estrella de San Miguel.', 5); }
  const lx = devil.position.x - L.X, dx = px - lx, dz = pz - devil.position.z, d = Math.hypot(dx, dz);
  if (live) {
    if (dv.wait > 0) dv.wait -= dt;
    else if (d > .05) { const sp = S.star > 0 ? -1.5 : 1.05; devil.position.x = L.X + clamp(lx + dx / d * sp * dt, -L.hw + .4, L.hw - .4); devil.position.z = clamp(devil.position.z + dz / d * sp * dt, -L.len + .5, 1.2); }
    if (S.star <= 0 && dv.wait <= 0 && d < .8 && loseLife('pastorela')) {
      const id = S.stack.pop(); if (id) { S.found[id]--; S.have[id]--; S.got--; const free = figs.filter(f => f.li === lvl - 1 && !f.open && !f.content); const f = free.length ? pick(free) : pick(figs.filter(q => q.li === lvl - 1 && !q.open)); if (f) { f.ver = (f.ver || 0) + 1; f.by = 0; closeFig(f); f.content = id; push3(); } drawHud(); }
      laugh(); dv.wait = 3; devil.position.set(L.X + rnd(-3, 3), 0, -L.len + 1.5);
    }
    if ((dv.bell -= dt) <= 0) { dv.bell = .45; bell(clamp(1 - d / 14, 0, 1)); }
  }
  devil.position.y = groundAt(L, lx, devil.position.z) + Math.abs(Math.sin(t * 7)) * .08;
  devil.lookAt(S.star > 0 ? 2 * devil.position.x - camW.x : camW.x, devil.position.y, S.star > 0 ? 2 * devil.position.z - camW.z : camW.z);
  devil.userData.mats[0].color.setHex(S.star > 0 ? 0xf6b3c0 : 0xd4202a);
}

/* ================= marcador que acompaña al jugador ================= */
const hud = new Panel(.8, .22, 1000, true); hud.mesh.position.set(0, -.36, -1); hud.mesh.visible = false; cam.add(hud.mesh);
const volP = new Panel(.36, .17, 1000, true); volP.mesh.position.set(-.6, -.36, -1); volP.mesh.rotation.y = .35; volP.mesh.visible = false; cam.add(volP.mesh);
function drawVol() {
  volP.draw((x, W, H, pn) => {
    box(x, 4, 4, W - 8, H - 8, 22, 'rgba(58,13,99,.9)', '#ffd21f', 6);
    text(x, `Volumen ${Math.round(VOL * 100)} %`, W / 2, 30, F(26), '#ffd21f'); text(x, 'Apunta y aprieta el gatillo', W / 2, H - 10, M(15), '#ffffff');
    box(x, 14, 46, 74, 74, 18, '#e4007c'); text(x, '−', 51, 84, F(60), '#ffffff'); pn.btns.push({id: 'volDown', x: 0, y: 0, w: W / 2, h: H});
    box(x, W - 88, 46, 74, 74, 18, '#2bd94a'); text(x, '+', W - 51, 84, F(60), '#06330f'); pn.btns.push({id: 'volUp', x: W / 2, y: 0, w: W / 2, h: H});
    box(x, 100, 74, W - 200, 18, 9, 'rgba(255,255,255,.25)'); if (VOL > 0) box(x, 100, 74, (W - 200) * VOL, 18, 9, '#ffd21f');
  });
}
drawVol();
let hudMsg = '', hudMsgT = 0;
function note(s, sec = 3) { hudMsg = s; hudMsgT = sec; drawHud(); }
function cup(x, X, Y, on) { box(x, X, Y, 40, 46, 8, on ? '#ffd21f' : 'rgba(255,255,255,.18)'); x.lineWidth = 7; x.strokeStyle = on ? '#ffd21f' : 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(X + 42, Y + 22, 11, -1.3, 1.3); x.stroke(); if (on) box(x, X + 6, Y + 6, 28, 12, 4, '#9c2a1c'); }
function drawHud() {
  if (!L) return;
  hud.draw((x, W, H) => {
    box(x, 4, 4, W - 8, H - 8, 26, 'rgba(58,13,99,.9)', '#ffd21f', 6);
    for (let k = 0; k < 3; k++) cup(x, 24 + k * 64, 22, k < S.lives);
    text(x, `Nivel ${lvl} de 3`, W / 2, 34, F(30), '#ffd21f');
    const sub = hudMsg || (S.star > 0 ? `Estrella de San Miguel: ${Math.ceil(S.star)} s` : S.frozen > 0 ? '¡Brrr! Espera…' : FICHAS[L.card].nombre.replace(/Nivel \d · /, ''));
    text(x, sub, W / 2, 72, fit(x, sub, hudMsg ? 24 : 28, 470).replace('Lilita One', 'Lilita One'), hudMsg ? '#ffffff' : '#ffd21f');
    text(x, mmss(Math.max(0, gameDur - S.el)), W - 30, 36, F(36), freeT > 0 ? '#8fe0d8' : '#ffd21f', 'right'); text(x, S.score + ' pts', W - 30, 76, M(22), '#ffffff', 'right');
    if (L.dark) { hudDark(x, W); return; }
    const ids = lvl === 1 ? ['parejas'] : Object.keys(L.items), cw = Math.min(220, (W - 60) / ids.length);
    ids.forEach((id, k) => { const X = W / 2 + (k - (ids.length - 1) / 2) * cw - cw / 2 + 6, n = id === 'parejas' ? PAIRS : L.items[id], got = id === 'parejas' ? S.pairs : Math.min(n, S.lvGot[id] || 0), ok = got >= n; box(x, X, 108, cw - 12, 92, 18, ok ? '#2bb34a' : 'rgba(255,255,255,.14)'); text(x, id === 'parejas' ? 'Parejas' : FICHAS[id].nombre.replace(' de azúcar', '').replace('Flor de ', ''), X + (cw - 12) / 2, 136, M(22), '#ffffff'); text(x, ...(lvl === 3 && shared() ? [`Tú ${got} · quedan ${left3(id)}`, X + (cw - 12) / 2, 174, F(26), '#ffd21f'] : [ok ? '¡Listo!' : `${got} de ${n}`, X + (cw - 12) / 2, 174, F(32), ok ? '#ffffff' : '#ffd21f'])); });
  });
}

/* ================= abrir figuras, salir del nivel ================= */
const itemsDone = () => Object.entries(L.items).every(([id, n]) => (S.lvGot[id] || 0) >= n);
const lvDone = () => lvl === 3 && L.dark ? S.pilas >= META_PILAS : lvl === 1 ? S.pairs >= PAIRS : lvl === 3 && shared() ? !left3() : itemsDone();
function openFig(f) {
  f.open = true; f.by = slot; f.anim = 0; f.hl.visible = false; const c = f.content;
  if (ac.state === 'running') noise(.3, 2600, .5, 'bandpass', 900);
  if (c) { f.cm = model(c); f.cm.scale.setScalar(3); f.cm.position.copy(f.pos); f.cm.position.y += .35; scene.add(f.cm); }
  if (c && c in RECETA) {
    S.found[c]++; S.have[c]++; S.got++; S.lvGot[c] = (S.lvGot[c] || 0) + 1; S.stack.push(c); S.hintT = 0; ding(76, 81, 84);
    if (!S.seen.includes(c)) openCard(c); else note(`¡${FICHAS[c].nombre}! Lo guardaste en tu canasta.`, 2.5);
    if (lvl === 3 && shared()) setTimeout(left3check, card ? 300 : 2600);
    else if (itemsDone()) setTimeout(() => { if (playing('walk')) note('¡Encontraste todo!', 3); }, card ? 300 : 2600);
  } else if (c === 'carbon') loseLife('carbon');
  else if (c === 'jarrito') { S.lives = Math.min(3, S.lives + 1); ding(72, 79, 84); hurtCol = 0x7fd88f; hurtT = .5; if (!S.seen.includes(c)) openCard(c); else note('¡Un jarrito! Recuperaste una taza de ponche.'); }
  else if (c === 'estrella') { S.star = 15; ding(79, 84, 88, 91); if (!S.seen.includes(c)) openCard(c); else note('¡Estrella de San Miguel! El diablito huye de ti.'); }
  else if (c) { S.wrong++; ding(55, 50); if (!S.seen.includes(c)) openCard(c); else note(`¡${FICHAS[c].nombre}! No va en el ponche. Perdiste 2 puntos.`); }
  else note('Esta figura estaba vacía. ¡Sigue buscando!', 2.2);
  push3(); score(); drawHud(); beat();
}
let exitArm = 0, summary = null, sumAt = 0;
function useExit() {
  const miss = Object.entries(L.items).reduce((a, [id, n]) => a + Math.max(0, n - (S.lvGot[id] || 0)), 0), noBal = lvl === 1 && S.pairs < PAIRS;
  if (lvl === 3 && shared()) { const l = left3(); if (l && exitArm <= 0) { exitArm = 6; note(`Aún quedan ${l} ingredientes. Toca el arco otra vez para salir.`, 6); return; } return endLevel(); }
  if ((miss || noBal) && exitArm <= 0) { exitArm = 6; note(miss ? `Te faltan ${miss} ingredientes. Toca el arco otra vez para seguir.` : `Te faltan ${PAIRS - S.pairs} parejas. Toca el arco otra vez para seguir.`, 6); return; }
  endLevel();
}
function endLevel() {
  if (card === 'summary') return; S.endT = 0; if (lvl === 3) hideAvatars();
  const total = lvl === 1 ? PAIRS : Object.values(L.items).reduce((a, b) => a + b, 0), got = lvl === 1 ? S.pairs : Object.entries(L.items).reduce((a, [id, n]) => a + Math.min(n, S.lvGot[id] || 0), 0);
  summary = {title: `¡Nivel ${lvl} completo!`, got, total, what: lvl === 1 ? `parejas en ${S.tries} intentos` : 'ingredientes', learned: S.seen.filter(id => S.lvSeen.includes(id)).map(id => FICHAS[id].nombre.replace(/Nivel \d · /, '')), next: L.next};
  S.levels++; if (lvDone()) S.full++; rocks.forEach(r => { r.on = false; r.m.visible = false; }); devil.visible = false;
  card = 'summary'; sumAt = performance.now(); cardT = 1e9; freeT = 1e9; flash = null; show3d.clear(); placeFront(); drawInfo(); cheer(1.4); ding(72, 76, 79, 84); speak(lvl < 3 ? `Nivel ${lvl} completo. Presiona el botón: vamos al nivel ${lvl + 1}.` : `Nivel ${lvl} completo. Presiona el botón para ver tus puntos.`);
}
function nextFromSummary() {
  card = null; freeT = 0; summary = null; drawInfo();
  if (lvl < 3) startLevel(lvl + 1); else finish();
}
function startLevel(n) {
  lvl = n; L = LEVELS[n - 1]; levelG.forEach((G, i) => { G.visible = i === n - 1; });
  rig.position.set(L.X, 0, .3); rig.rotation.set(0, 0, 0); yaw = 0; pitch = 0; scene.fog.far = L.fog;
  endMemo(); S.memo = n === 1 ? 'wait' : 0;
  fillLevel(n - 1); S.lvGot = {}; S.lvSeen = []; S.hintT = 0; exitArm = 0; rockT = 7; dv.t = 0; dv.wait = 0; devil.visible = false;
  rocks.forEach(r => { r.on = false; r.m.visible = false; }); L.exit.userData.halo.visible = false;
  S.doneT = 0; setDark(!!L.dark); darkOff(); if (mode === 'play') music(n === 1 ? .13 : 0); if (L.dark) { rig.position.set(L.X - 6.5, 0, .6); S.lt = 0; S.torch = false; seenCells.clear(); pilas.forEach(p => { p.taken = false; p.g.visible = true; }); }
  hideAvatars(); S.gate = n === 3 && shared(); S.gateT = 0; S.endT = 0;
  if (S.gate) { rig.position.x = L.X + (slot - 2) * 1.4; note('Esperando a los demás jugadores…', 4); }
  setPanels(); drawHud(); openCard(n === 3 && shared() ? 'plaza3' : L.card); beat();
}
function homeRig() {
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); scene.fog.far = 26; levelG.forEach(G => { G.visible = false; });
  rocks.forEach(r => { r.on = false; r.m.visible = false; }); devil.visible = false; figs.forEach(f => { if (f.cm) { scene.remove(f.cm); f.cm = null; } }); if (typeof hideAvatars === 'function') hideAvatars(); if (typeof setDark === 'function') { setDark(false); darkOff(); }
  info.mesh.position.set(0, 1.63, -1.35); info.mesh.rotation.set(0, 0, 0); hurtT = 0;
}
function goKitchen() {
  lvl = 4; homeRig(); Object.keys(RECETA).forEach(fillBasket); drawRecipe();
  toPhase('heat'); openCard('agua');
}
function placeFront() {
  if (phase !== 'walk') return;
  cam.getWorldPosition(camW); wv.set(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(wq)); wv.y = 0; if (wv.lengthSq() < 1e-4) wv.set(0, 0, -1); wv.normalize();
  info.mesh.position.copy(camW).addScaledVector(wv, 1.6); info.mesh.position.y = camW.y + .1; info.mesh.lookAt(camW.x, info.mesh.position.y, camW.z);
}


/* ================= nivel 1: memorama del mercado ================= */
// Al empezar se ve qué fruta esconde cada figura; luego se abren de dos en dos para encontrar las parejas.
const PAIRS = 6;
let pickA = null, memoLock = 0, memoPair = [];
function memoShow(f, on) {
  if (on && !f.cm) { f.cm = model(f.content); f.cm.scale.setScalar(3.2); f.cm.position.copy(f.pos); f.cm.position.y += 1; scene.add(f.cm); }
  if (!on && f.cm) { scene.remove(f.cm); f.cm = null; }
}
function memoOpen(f) {
  if (memoLock > 0 || f.open || S.memo) return;
  f.open = true; memoShow(f, true); if (ac.state === 'running') noise(.25, 2600, .4, 'bandpass', 900); ding(72);
  if (!pickA) { pickA = f; return; }
  const a = pickA; pickA = null; S.tries++;
  if (a.content === f.content) {
    a.done = f.done = true; a.hl.visible = f.hl.visible = true; S.pairs++; const c = f.content;
    if (c in RECETA) { S.found[c] += 2; S.have[c] += 2; S.got += 2; S.lvGot[c] = (S.lvGot[c] || 0) + 2; }
    ding(76, 81, 84); hands.forEach(h => buzz(h, .8, 120));
    if (!S.seen.includes(c)) openCard(c); else note(`¡Pareja de ${FICHAS[c].nombre.toLowerCase()}!`, 2.5);
    if (S.pairs >= PAIRS) setTimeout(() => { if (playing('walk')) note(`¡${PAIRS} parejas en ${S.tries} intentos!`, 6); }, card ? 300 : 2600);
  } else { memoLock = 1.3; memoPair = [a, f]; ding(60, 55); note('No son pareja. ¡Recuerda dónde están!', 2); }
  score(); drawHud(); beat();
}
function memoTick(dt) {
  if (lvl !== 1) return;
  if (memoLock > 0 && (memoLock -= dt) <= 0) { memoLock = 0; memoPair.forEach(f => { f.open = false; memoShow(f, false); }); memoPair = []; }
  if (S.memo === 'wait' && !card) {
    S.memo = 8; note('¡Memoriza la fruta de cada figura!', 8); ding(72, 79, 84); speak('Memoriza qué fruta esconde cada figura.');
    for (const f of figs) if (f.li === 0) memoShow(f, true);
  } else if (typeof S.memo === 'number' && S.memo > 0) {
    S.memo -= dt; for (const f of figs) if (f.li === 0 && f.cm) { f.cm.rotation.y += dt * 2; f.cm.position.y = f.pos.y + 1 + Math.sin(t * 3) * .05; }
    if (S.memo <= 0) { S.memo = 0; for (const f of figs) if (f.li === 0) memoShow(f, false); note('¡A jugar! Abre dos figuras iguales.', 4); speak('¡A jugar!'); }
  }
  for (const f of figs) if (f.li === 0 && f.cm && !S.memo) { f.cm.rotation.y += dt * 1.5; }
  for (const f of figs) if (f.li === 0 && f.done) f.hl.material.opacity = .45 + Math.sin(t * 3) * .15;
}
function endMemo() { pickA = null; memoLock = 0; memoPair = []; for (const f of figs) if (f.li === 0) { memoShow(f, false); f.done = false; } }

/* ================= nivel 3 compartido: la plaza con los 3 jugadores ================= */
// Las figuras de la plaza están en el mismo lugar y esconden lo mismo para todos.
// Cada figura lleva [versión, quién la abrió, contenido]; al recibir el estado de otro se toma el más nuevo.
const figs3 = figs.filter(f => f.li === 2);
const shared = () => gslots.length > 1;
const left3 = id => figs3.filter(f => !f.open && f.content in RECETA && (!id || f.content === id)).length;
function st3() { return figs3.map(f => [f.ver || 0, f.open ? (f.by || slot) : 0, f.content || 0]); }
function push3() { if (shared() && lvl === 3) send({t: 's3', id: myId, gid, s: st3()}); }
function remoteOpen(f, by) {
  f.open = true; f.by = by; f.anim = 0; f.hl.visible = false;
  const c = f.content; if (c && c in RECETA && by !== slot && !S.gate) note(`¡${nameOf(by)} encontró ${FICHAS[c].nombre.toLowerCase()}!`, 2.5);
}
function merge3(s) {
  if (!Array.isArray(s) || s.length !== figs3.length || lvl !== 3) return;
  s.forEach((e, k) => {
    if (!Array.isArray(e)) return; const f = figs3[k], v = +e[0] || 0, by = [1, 2, 3].includes(+e[1]) ? +e[1] : 0, c = typeof e[2] === 'string' && e[2] in FICHAS ? e[2] : null, lv = f.ver || 0;
    if (v > lv) { f.ver = v; closeFig(f); f.content = c; f.by = 0; if (by) remoteOpen(f, by); }
    else if (v === lv && by && !f.open) remoteOpen(f, by);
  });
  left3check(); drawHud();
}
function left3check() {
  if (!shared() || lvl !== 3 || S.gate || S.endT || card === 'summary' || left3()) return;
  S.endT = 3.5; note('¡Ya no quedan ingredientes en la plaza!', 3.5); ding(72, 79, 84);
}
function gateCheck(dt) {
  if (!S.gate) return;
  S.gateT += dt;
  const ps = livePeers().filter(p => p.gid === gid);
  const missing = gslots.filter(s => s !== slot && ps.some(p => p.slot === s && !p.fin && (p.lv || 0) < 3));
  if (!missing.length || S.gateT > 120) { send({t: 'go3', id: myId, gid}); openGate(); return; }
  const msg = 'Esperando a ' + missing.map(nameOf).join(' y ') + '…'; if (hudMsg !== msg || hudMsgT < 2) note(msg, 3);
}
function openGate() {
  if (!S.gate) return; S.gate = false; dv.t = 0; S.hintT = 0;
  note('¡Ya están todos! ¡A buscar los ingredientes!', 3.5); speak('¡Ya están todos! ¡A buscar!'); ding(72, 79, 84, 91); cheer(.8);
}
setInterval(() => { if (mode === 'play' && lvl === 3) gateCheck(.4); }, 400);

// los otros jugadores y sus diablitos
const SLOT_COL = {1: 0xffd21f, 2: 0xd61a78, 3: 0x11998e};
const avatars = {};
function nameTag(s) {
  const tex = canvasTex(512, 128, (x, w, h) => { const c = '#' + SLOT_COL[s].toString(16).padStart(6, '0'); box(x, 6, 6, w - 12, h - 12, 40, 'rgba(58,13,99,.88)', c, 8); text(x, nameOf(s), w / 2, h / 2 + 4, fit(x, nameOf(s), 64, w - 60), '#ffffff'); });
  return tex;
}
function avatar(s) {
  if (avatars[s]) return avatars[s];
  const g = new THREE.Group(), col = lam({color: SLOT_COL[s]}), skin = lam({color: 0xc68b59}), dark = lam({color: 0x3a1d10});
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.CylinderGeometry(.2, .34, 1.1, 14), col, 0, .7, 0);
  add(new THREE.CylinderGeometry(.21, .21, .08, 14), lam({color: 0xffffff}), 0, 1.0, 0);
  add(new THREE.SphereGeometry(.17, 16, 12), skin, 0, 1.45, 0);
  for (const sx of [-1, 1]) add(new THREE.SphereGeometry(.025, 8, 6), dark, sx * .06, 1.48, .15);
  add(new THREE.CylinderGeometry(.36, .36, .03, 20), lam({color: 0xe8c36a}), 0, 1.6, 0);
  add(new THREE.ConeGeometry(.16, .22, 16), lam({color: 0xe8c36a}), 0, 1.72, 0);
  for (const sx of [-1, 1]) { const a = add(new THREE.CylinderGeometry(.05, .05, .6, 8), col, sx * .3, .95, .05); a.rotation.z = sx * .35; }
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({map: nameTag(s), transparent: true})); tag.scale.set(.9, .225, 1); tag.position.y = 2.1; g.add(tag);
  const d = devil.clone(true); d.traverse(o => { if (o.material) o.material = o.material.clone(); }); d.visible = false; scene.add(d);
  g.visible = false; scene.add(g);
  return avatars[s] = {g, tag, d, nm: nameOf(s), x: 0, z: 0, a: 0, dx: 0, dz: 0, dv: 0, st: 0, seen: 0};
}
function onPose(m) {
  if (!shared() || lvl !== 3 || m.gid !== gid || ![1, 2, 3].includes(m.s) || m.s === slot) return;
  const A = avatar(m.s); Object.assign(A, {x: +m.x || 0, z: +m.z || 0, a: +m.a || 0, dx: +m.dx || 0, dz: +m.dz || 0, dv: m.dv ? 1 : 0, st: m.st ? 1 : 0, seen: performance.now()});
  if (!A.g.visible) A.g.position.set(L.X + A.x, groundAt(L, A.x, A.z), A.z);
}
let poseT = 0;
function avatarTick(dt, lx, lz) {
  if (!shared() || lvl !== 3) return;
  if ((poseT -= dt) <= 0) {
    poseT = .2; cam.getWorldDirection(wv);
    send({t: 'p', id: myId, gid, s: slot, x: +lx.toFixed(2), z: +lz.toFixed(2), a: +Math.atan2(wv.x, wv.z).toFixed(2), dx: +(devil.position.x - L.X).toFixed(2), dz: +devil.position.z.toFixed(2), dv: devil.visible ? 1 : 0, st: S.star > 0 ? 1 : 0});
  }
  const now = performance.now();
  for (const s in avatars) {
    const A = avatars[s], on = now - A.seen < 3000; A.g.visible = on; A.d.visible = on && !!A.dv;
    if (A.nm !== nameOf(+s)) { A.nm = nameOf(+s); A.tag.material.map = nameTag(+s); }
    if (!on) continue;
    const k = Math.min(1, dt * 8);
    A.g.position.x += (L.X + A.x - A.g.position.x) * k; A.g.position.z += (A.z - A.g.position.z) * k; A.g.position.y = groundAt(L, A.g.position.x - L.X, A.g.position.z);
    let da = A.a - A.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); A.g.rotation.y += da * k;
    if (A.dv) {
      const tx = L.X + A.dx; A.d.position.x += (tx - A.d.position.x) * k; A.d.position.z += (A.dz - A.d.position.z) * k;
      A.d.position.y = groundAt(L, A.d.position.x - L.X, A.d.position.z) + Math.abs(Math.sin(t * 7)) * .08;
      A.d.lookAt(A.g.position.x, A.d.position.y, A.g.position.z); if (A.st) A.d.rotation.y += Math.PI;
      A.d.traverse(o => { if (o.material?.color && o.material.color.getHex() !== 0xffd21f && o.material.color.getHex() !== 0xffffff && o.material.color.getHex() !== 0x111111 && o.material.color.getHex() !== 0x330000) o.material.color.setHex(A.st ? 0xf6b3c0 : 0xd4202a); });
    }
  }
}
function hideAvatars() { for (const s in avatars) { avatars[s].g.visible = false; avatars[s].d.visible = false; avatars[s].seen = 0; } }

/* ================= nivel 3: la linterna, las pilas y los diablitos ================= */
// La linterna solo gasta batería cuando está prendida. Las pilas se ponen con el + junto al +.
const BAT_DRAIN = 100 / 60;           // llena dura un minuto prendida
const BAT_PILA = 40, META_PILAS = 5;
const torchM = new THREE.Group(); torchM.visible = false;
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .16, 12), lam({color: 0xffd21f})); body.rotation.x = Math.PI / 2; torchM.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.036, .024, .05, 14), lam({color: 0x333333})); head.rotation.x = Math.PI / 2; head.position.z = -.1; torchM.add(head);
  torchM.userData.lens = new THREE.Mesh(new THREE.CircleGeometry(.032, 16), new THREE.MeshBasicMaterial({color: 0x444444})); torchM.userData.lens.position.z = -.126; torchM.userData.lens.rotation.y = Math.PI; torchM.add(torchM.userData.lens);
  torchM.userData.led = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), new THREE.MeshBasicMaterial({color: 0x2bd94a})); torchM.userData.led.position.set(0, .024, .02); torchM.add(torchM.userData.led);
}
const torch = new THREE.SpotLight(0xfff1c8, 0, 22, .4, .45, 1); torch.position.set(0, 0, -.12); torchM.add(torch);
const torchTgt = new THREE.Object3D(); torchTgt.position.set(0, 0, -2); torchM.add(torchTgt); torch.target = torchTgt;
const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 24, 1, true), new THREE.MeshBasicMaterial({color: 0xfff1c8, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}));
beam.rotation.x = Math.PI / 2; beam.position.z = -3.6; beam.visible = false; torchM.add(beam);
cam.add(torchM); torchM.position.set(.16, -.2, -.32);
function toggleTorch(force) {
  if (!(playing('walk') && lvl === 3) || S.ask != null) return;
  const want = force ?? !S.torch;
  if (want && S.bat <= 0) { note('¡Sin batería! Sigue la flecha amarilla para encontrar una pila.', 4); speak('Sin batería. Sigue la flecha para encontrar una pila.'); ding(55, 50); S.hintT = Math.max(S.hintT, 26); lampEl.classList.remove('flash'); void lampEl.offsetWidth; lampEl.classList.add('flash'); drawHud(); return; }
  S.torch = want; ding(want ? 79 : 67); drawHud();
}
function lose3() {
  if (lvl !== 3 || card === 'lost' || S.done) return;
  S.torch = false; S.lost3 = (S.lost3 || 0) + 1; S.ask = null; askP.mesh.visible = false;
  card = 'lost'; cardT = 1e9; freeT = 1e9; flash = null; show3d.clear(); placeFront(); drawInfo(); suspense();
  speak('Se acabó la batería. Perdiste. ¿Quieres intentar otra vez el nivel 3?');
}
function retry3() { card = null; freeT = 0; S.bat = 60; S.pilas = 0; S.inv = 0; drawInfo(); startLevel(3); }
function batWarn(prev) {
  if (prev > 50 && S.bat <= 50) { note('Tu linterna va a la mitad de batería.', 3); speak('Tu linterna va a la mitad.'); ding(72, 67); }
  if (prev > 20 && S.bat <= 20) { note('¡Batería baja! Busca pilas o apaga la linterna.', 4); speak('¡Batería baja! Busca pilas.'); ding(76, 72, 76, 72); }
  if (prev > 0 && S.bat <= 0) lose3();
}
// pilas por el barrio
const pilas = PILAS_AT.map(([x, z], k) => {
  const g = new THREE.Group(); g.position.set(x, .45, z); LEVELS[2].G.add(g);
  const m = model('pila'); m.scale.setScalar(3.2); m.rotation.z = .5; g.add(m);
  const gl = halo(.9); gl.visible = true; gl.material.opacity = .35; g.add(gl);
  const p = {g, gl, k, x, z, taken: false};
  const t = target('pila' + k, 'pila', g, .35, () => playing('walk') && lvl === 3 && !p.taken && S.ask == null); t.maxD = 3.2; t.p = p;
  return p;
});
// la pregunta del circuito: ¿cómo pones la pila?
const askP = new Panel(1.0, .62, 900); askP.mesh.visible = false; scene.add(askP.mesh);
function drawPila(x, X, Y, w, plusRight, dim) {
  const h = 54; box(x, X, Y, w, h, 12, dim ? '#5a5a66' : '#2a2a2a'); box(x, plusRight ? X + w - 64 : X, Y, 64, h, 12, dim ? '#8a7a5a' : '#d88a1a');
  box(x, plusRight ? X + w : X - 14, Y + 15, 14, 24, 4, '#cfcfcf');
  text(x, '+', plusRight ? X + w - 32 : X + 32, Y + h / 2 + 2, F(44), '#ffffff'); text(x, '−', plusRight ? X + 34 : X + w - 34, Y + h / 2 + 2, F(44), '#ffffff');
}
function drawAsk(msg, bad) {
  askP.draw((x, W, H, pn) => {
    box(x, 6, 6, W - 12, H - 12, 36, '#1d1240', '#ffd21f', 10);
    text(x, '¡Encontraste una pila!', W / 2, 56, F(50), '#ffd21f');
    text(x, msg, W / 2, 108, fit(x, msg, 30, W - 70).replace('Lilita One', 'Lilita One'), bad ? '#ffb0c8' : '#ffffff');
    // la linterna: el + está adelante, junto al foco (a la derecha)
    box(x, 250, 150, 330, 70, 18, '#ffd21f'); box(x, 580, 140, 80, 90, 14, '#444444'); box(x, 660, 156, 18, 58, 6, '#fff1c8');
    text(x, '+', 548, 186, F(52), '#6a0040'); text(x, '−', 282, 186, F(52), '#6a0040'); text(x, 'Linterna', 415, 186, F(30), '#6a0040');
    text(x, '¿Cuál prende la linterna? Toca una:', W / 2, 272, M(28), '#8fe0d8');
    const opts = S.askSwap ? ['r', 'l'] : ['l', 'r'];
    opts.forEach((id, i) => { const X = 60 + i * 420; box(x, X, 300, 360, 200, 28, 'rgba(255,255,255,.14)', '#ffd21f', 4); drawPila(x, X + 60, 360, 240, id === 'r'); text(x, id === 'r' ? '+ a la derecha' : '+ a la izquierda', X + 180, 460, M(26), '#ffffff'); pn.btns.push({id, x: X, y: 300, w: 360, h: 200}); });
  });
}
function placeAsk() { cam.getWorldPosition(camW); wv.set(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(wq)); wv.y = 0; wv.normalize(); askP.mesh.position.copy(camW).addScaledVector(wv, 1.5); askP.mesh.position.y = camW.y - .05; askP.mesh.lookAt(camW.x, askP.mesh.position.y, camW.z); }
function pickPila(p) {
  if (p.taken || S.ask != null) return;
  p.taken = true; p.g.visible = false; S.hintT = 0; hands.forEach(h => buzz(h, .7, 90));
  S.ask = p.k; pilaAnswer('r');
}
function pilaAnswer(id) {
  if (S.ask == null) return;
  if (id !== 'r') {
    S.wrongPila++; ding(55, 50); hands.forEach(h => buzz(h, 1, 160));
    if (!S.seen.includes('circuito')) { askP.mesh.visible = false; openCard('circuito'); S.reAsk = true; }
    else drawAsk('¡No prendió! El + de la pila debe ir junto al + de la linterna. Prueba la otra.', true);
    return;
  }
  S.ask = null; askP.mesh.visible = false; S.pilas++; const prev = S.bat; S.bat = Math.min(100, S.bat + BAT_PILA);
  ding(72, 76, 79, 84); cheer(.6); score(); drawHud();
  if (S.pilas >= META_PILAS) { S.won = true; note('¡Juntaste las 5 pilas! ¡Ganaste!', 4); speak('¡Juntaste las cinco pilas! ¡Ganaste!'); cheer(2); return; }
  if (!S.seen.includes('pila')) openCard('pila'); else note(`¡Una pila! Batería: ${Math.round(S.bat)} %. Llevas ${S.pilas} de ${META_PILAS}.`, 3.5);
}
// diablitos que salen de los callejones
const imps = [0, 1, 2, 3, 4, 5].map(() => {
  const g = devil.clone(true), reds = []; g.traverse(o => { if (o.material) { o.material = o.material.clone(); if (o.material.color?.getHex() === 0xd4202a) reds.push(o.material); } });
  g.visible = false; LEVELS[2].G.add(g); return {g, reds, on: false, x: 0, z: 0, wait: 0, bell: 0};
});
function spawnImp(im, px, pz) {
  const far = SALIDAS.filter(([x, z]) => Math.hypot(x - px, z - pz) > 9 && Math.hypot(x - px, z - pz) < 19 && !imps.some(o => o !== im && o.on && Math.hypot(o.x - x, o.z - z) < 4));
  const [x, z] = pick(far.length ? far : SALIDAS); Object.assign(im, {on: true, x, z, wait: 1.5}); im.g.visible = true; im.g.position.set(x, 0, z);
}
const tdir = new THREE.Vector3(), tpos = new THREE.Vector3();
const GR = {x0: -22, z0: -42.5, n: 44, m: 45, c: 1};
const gOk = new Uint8Array(GR.n * GR.m), gDist = new Int16Array(GR.n * GR.m);
for (let i = 0; i < GR.n; i++) for (let j = 0; j < GR.m; j++) gOk[i * GR.m + j] = walkable(GR.x0 + i + .5, GR.z0 + j + .5, .3) ? 1 : 0;
const gIdx = (x, z) => { const i = Math.floor(x - GR.x0), j = Math.floor(z - GR.z0); return i < 0 || j < 0 || i >= GR.n || j >= GR.m ? -1 : i * GR.m + j; };
let gT = 0;
function flowFrom(px, pz) {
  gDist.fill(-1); let k0 = gIdx(px, pz); if (k0 < 0) return;
  if (!gOk[k0]) { let best = -1, bd = 9; for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const k = k0 + di * GR.m + dj; if (k >= 0 && k < gOk.length && gOk[k] && Math.abs(di) + Math.abs(dj) < bd) { bd = Math.abs(di) + Math.abs(dj); best = k; } } if (best < 0) return; k0 = best; }
  const q = new Int32Array(GR.n * GR.m); let h = 0, t2 = 0; q[t2++] = k0; gDist[k0] = 0;
  while (h < t2) { const k = q[h++], i = Math.floor(k / GR.m), j = k % GR.m; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GR.n || b >= GR.m) continue; const kk = a * GR.m + b; if (gOk[kk] && gDist[kk] < 0) { gDist[kk] = gDist[k] + 1; q[t2++] = kk; } } }
}
// hacia dónde caminar desde (x, z): la celda vecina más cercana al jugador, por las calles
function stepDir(x, z, px, pz) {
  const k = gIdx(x, z); if (k < 0 || gDist[k] <= 1) return [px - x, pz - z];
  const i = Math.floor(k / GR.m), j = k % GR.m; let best = null, bd = gDist[k];
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GR.n || b >= GR.m) continue; const kk = a * GR.m + b; if (gDist[kk] < 0 || gDist[kk] >= bd) continue; if (di && dj && (!gOk[(i + di) * GR.m + j] || !gOk[i * GR.m + j + dj])) continue; bd = gDist[kk]; best = [GR.x0 + a + .5 - x, GR.z0 + b + .5 - z]; }
  return best || [px - x, pz - z];
}
function darkTick(dt, px, pz, live) {
  if (lvl !== 3) return;
  // dónde va la linterna: en la mano derecha con lentes, junto a la cámara en pantalla
  const rh = hands.find(h => h.c && h.live && h.hand === 'right') || hands.find(h => h.c && h.live);
  const par = renderer.xr.isPresenting && rh ? rh.c : cam;
  if (torchM.parent !== par) { par.add(torchM); if (par === cam) torchM.position.set(.16, -.2, -.32); else torchM.position.set(0, -.01, -.05); torchM.rotation.set(0, 0, 0); }
  torchM.visible = true;
  if (S.ask != null && !card && !askP.mesh.visible) { S.reAsk = false; placeAsk(); drawAsk('Ahora sí: pon el + de la pila junto al + de la linterna.'); askP.mesh.visible = true; }
  if (live && S.torch) { const prev = S.bat; S.bat = Math.max(0, S.bat - BAT_DRAIN * dt); batWarn(prev); }
  if (S.bat <= 0) S.hintT = Math.max(S.hintT, 26);
  const on = S.torch && S.bat > 0, low = S.bat <= 20;
  { const lb = S.bat <= 0 ? 'Sin batería' : S.torch ? 'Apagar linterna' : 'Prender linterna', cls = S.bat <= 0 ? 'empty' : S.torch ? 'on' : ''; if (lampEl.textContent !== lb) lampEl.textContent = lb; if (lampEl.dataset.s !== cls) lampEl.dataset.s = cls; }
  torch.intensity = on ? (20 + 18 * S.bat / 100) * (low && Math.random() < .1 ? .15 : 1) : 0; beam.visible = on; beam.material.opacity = on ? .035 + .03 * S.bat / 100 : 0;
  torchM.userData.lens.material.color.setHex(on ? 0xfff6d8 : 0x444444);
  torchM.userData.led.material.color.setHex(S.bat > 50 ? 0x2bd94a : S.bat > 20 ? 0xffd21f : 0xff3048);
  torchM.getWorldPosition(tpos); torchM.getWorldDirection(tdir).negate();
  const lit = (x, z, r = 13) => { if (!on) return false; const vx = L.X + x - tpos.x, vz = z - tpos.z, d = Math.hypot(vx, vz); if (d > r) return false; return (vx * tdir.x + vz * tdir.z) / (d * Math.hypot(tdir.x, tdir.z) + 1e-6) > Math.cos(.45); };
  // pilas: brillan un poquito con la luna y mucho con la linterna; si pasas junto a una, la tomas
  for (const p of pilas) { if (p.taken) continue; p.g.rotation.y += dt * 1.6; p.g.position.y = .45 + Math.sin(t * 2.4 + p.k) * .05; p.gl.material.opacity = lit(p.x, p.z, 16) ? .95 : (S.bat <= 0 ? .6 : .28) + Math.sin(t * 3 + p.k) * .1; if (live && S.ask == null && !card && Math.hypot(px - p.x, pz - p.z) < .95) pickPila(p); }
  // diablitos: uno al principio, más conforme juntas pilas
  if (live) S.lt += dt;
  const want = S.lt < 6 ? 0 : Math.min(imps.length, (S.lt < 25 ? 1 : 2) + S.pilas);
  imps.forEach((im, k) => { if (k < want && !im.on && live) { spawnImp(im, px, pz); if (k === 0 && !S.seen.includes('diablito')) { note('¡Cuidado! Salió un diablito. Cuando se acerque oirás sus cascabeles.', 4); } } });
  if (live && (gT -= dt) <= 0) { gT = .35; flowFrom(px, pz); }
  if (bellMute > 0) bellMute -= dt;
  const ring = imps.filter(o => o.on).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)).slice(0, 2);
  for (const im of imps) {
    if (!im.on) continue;
    const dx = px - im.x, dz = pz - im.z, d = Math.hypot(dx, dz), scared = lit(im.x, im.z, 12);
    if (live) {
      if (im.wait > 0) im.wait -= dt;
      else if (scared) { const sp = 1.9 * dt; [im.x, im.z] = slide(im.x, im.z, -dx / d * sp, -dz / d * sp, .3); }
      else if (d > .05) { const sp = (d < 16 ? 1.05 : 1.35) * (1 - .04 * imps.filter(o => o.on).length) * dt, [sx, sz] = stepDir(im.x, im.z, px, pz), sl = Math.hypot(sx, sz) || 1; [im.x, im.z] = slide(im.x, im.z, sx / sl * sp, sz / sl * sp, .3); }
      if (!scared && im.wait <= 0 && d < .8 && S.inv <= 0) { S.inv = 2; const prev = S.bat; S.bat = Math.max(0, S.bat - 10); S.hits++; hurtT = .7; hurtCol = 0xff2040; hands.forEach(h => buzz(h, 1, 260)); suspense(); setTimeout(laugh, 2300); if (!S.seen.includes('diablito')) openCard('diablito'); else note('¡Un diablito te quitó 10 % de batería!', 3); batWarn(prev); score(); drawHud(); spawnImp(im, px, pz); im.wait = 2.5; }
      // cascabeles: se oyen desde lejos (40 m); al acercarse suenan más fuerte, más agudo y más seguido
      // se oyen hasta 16 m: lejos, tilín lento y bajito; cerca, rápido y más fuerte
      if ((im.bell -= dt) <= 0 && ring.includes(im) && bellMute <= 0 && d < 16) { const near = clamp(1 - d / 16, 0, 1); im.bell = .13 + 1.2 * (1 - near) ** 1.5; cam.getWorldDirection(wv);
        bell(.12 + .5 * near * near, (wv.z * (im.x - px) - wv.x * (im.z - pz)) / (d + .1) * -1, 1 + .35 * near); }
    }
    im.g.position.set(im.x, Math.abs(Math.sin(t * 7 + im.x)) * .08, im.z);
    { const wx = L.X + im.x; im.g.lookAt(scared ? 2 * wx - camW.x : camW.x, im.g.position.y, scared ? 2 * im.z - camW.z : camW.z); }
    for (const m of im.reds) m.color.setHex(scared ? 0xf6b3c0 : 0xd4202a);
  }
  if (G3star()) G3star().rotation.y += dt * .8;
}
const G3star = () => LEVELS[2].G.userData.star;
function darkOff() { if (typeof mapP !== 'undefined') mapP.mesh.visible = false; imps.forEach(im => { im.on = false; im.g.visible = false; }); torch.intensity = 0; beam.visible = false; torchM.visible = false; askP.mesh.visible = false; }
// con lentes: el botón de agarre prende y apaga la linterna; en pantalla, la tecla F o el botón
hands.forEach(h => { if (!h.c) return; h.c.addEventListener('squeezestart', () => toggleTorch()); h.c.addEventListener('connected', e => { h.hand = e.data?.handedness; }); });
addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat) toggleTorch(); });
const lampEl = $('#lampBtn'); lampEl.addEventListener('click', e => { e.preventDefault(); toggleTorch(); });
// cielo y luces del barrio a oscuras
const DAY = {bg: 0x24083d, hemi: 2.2, sun: 1.3, near: 9};
function setDark(on) {
  scene.background.setHex(on ? 0x020208 : DAY.bg); scene.fog.color.setHex(on ? 0x000000 : DAY.bg); scene.fog.near = on ? .5 : DAY.near;
  hemi.intensity = on ? .025 : DAY.hemi; hemi.color.setHex(on ? 0x8fa0ff : 0xffd6f0); sun.intensity = on ? .04 : DAY.sun; sun.color.setHex(on ? 0x9fb4ff : 0xfff0d0);
}

function hudDark(x, W) {
  const cw = 230, X0 = W / 2 - cw * 1.5;
  // pilas juntadas
  box(x, X0 + 6, 108, cw - 12, 92, 18, S.pilas >= META_PILAS ? '#2bb34a' : 'rgba(255,255,255,.14)'); text(x, 'Pilas', X0 + cw / 2, 136, M(22), '#ffffff'); text(x, `${S.pilas} de ${META_PILAS}`, X0 + cw / 2, 174, F(32), '#ffd21f');
  // batería, con su dibujo
  const X = X0 + cw + 6, c = S.bat > 50 ? '#2bd94a' : S.bat > 20 ? '#ffd21f' : '#ff3048';
  box(x, X, 108, cw - 12, 92, 18, 'rgba(255,255,255,.14)'); box(x, X + 16, 120, 96, 40, 8, '#1d1240', c, 4); box(x, X + 112, 131, 8, 18, 3, c);
  if (S.bat > 0) box(x, X + 22, 126, Math.max(6, 84 * S.bat / 100), 28, 5, c);
  text(x, `${Math.ceil(S.bat)} %`, X + 170, 142, F(30), c); text(x, S.torch ? 'Linterna prendida' : 'Linterna apagada', X + (cw - 12) / 2, 182, M(20), S.torch ? '#fff1c8' : '#aaa3c8');
  // pista: flecha hacia la pila más cercana cuando llevas rato sin encontrar
  const X3 = X0 + cw * 2 + 6; box(x, X3, 108, cw - 12, 92, 18, 'rgba(255,255,255,.14)');
  const left = pilas.filter(p => !p.taken);
  if (S.hintT > 25 && left.length) {
    const lx = camW.x - L.X, lz = camW.z, p = left.sort((a, b) => Math.hypot(a.x - lx, a.z - lz) - Math.hypot(b.x - lx, b.z - lz))[0];
    cam.getWorldDirection(wv); const ang = Math.atan2(p.x - lx, -(p.z - lz)) - Math.atan2(wv.x, -wv.z);
    x.save(); x.translate(X3 + 50, 154); x.rotate(ang); x.fillStyle = '#ffd21f'; x.beginPath(); x.moveTo(0, -30); x.lineTo(22, 10); x.lineTo(7, 4); x.lineTo(7, 28); x.lineTo(-7, 28); x.lineTo(-7, 4); x.lineTo(-22, 10); x.fill(); x.restore();
    text(x, 'Pila por', X3 + 150, 138, M(22), '#ffffff'); text(x, 'aquí', X3 + 150, 172, F(30), '#ffd21f');
  } else { text(x, 'Linterna:', X3 + (cw - 12) / 2, 136, M(22), '#ffffff'); text(x, renderer.xr.isPresenting ? 'botón de agarre' : 'tecla F', X3 + (cw - 12) / 2, 174, F(26), '#ffd21f'); }
}

/* ================= nivel 3: el mapa del barrio, con tu puntito y lo que ya recorriste ================= */
const mapP = new Panel(.3, .3, 1000, true); mapP.mesh.position.set(.56, -.3, -1); mapP.mesh.visible = false; cam.add(mapP.mesh);
const MAP = {x0: -23, x1: 23, z0: -43.5, z1: 3}, CELL = 1.5;
const seenCells = new Set();
let mapT = 0;
function mapXY(x, z, W, H) { const pad = 26, s = Math.min((W - 2 * pad) / (MAP.x1 - MAP.x0), (H - 2 * pad - 30) / (MAP.z1 - MAP.z0)); return [pad + (x - MAP.x0) * s, 30 + pad + (z - MAP.z0) * s, s]; }
function drawMap(px, pz) {
  mapP.draw((x, W, H) => {
    box(x, 4, 4, W - 8, H - 8, 22, 'rgba(20,10,45,.9)', '#ffd21f', 5);
    text(x, 'Mapa del barrio', W / 2, 26, F(22), '#ffd21f');
    const [, , s] = mapXY(0, 0, W, H);
    // calles sin recorrer: gris; recorridas: amarillo
    x.fillStyle = 'rgba(150,150,175,.55)'; for (const r of CALLES) { const [a, b] = mapXY(r[0], r[2], W, H); x.fillRect(a, b, (r[1] - r[0]) * s, (r[3] - r[2]) * s); }
    x.fillStyle = 'rgba(255,210,31,.75)'; for (const k of seenCells) { const [i, j] = k.split(',').map(Number), [a, b] = mapXY(i * CELL, j * CELL, W, H); x.fillRect(a, b, CELL * s + .5, CELL * s + .5); }
    // lugares para orientarse
    const mark = (lx, lz, t, c) => { const [a, b] = mapXY(lx, lz, W, H); text(x, t, a, b, F(16), c); };
    mark(0, -6.8, 'Capilla', '#ffffff'); mark(-13.25, -34.25, 'Cancha', '#8fe0d8'); mark(13.25, -19.5, 'Tiendita', '#ffb0c8'); mark(0, -42.2, '★ Posada', '#ffd21f');
    // tú
    const [a, b] = mapXY(px, pz, W, H); cam.getWorldDirection(wv); const ang = Math.atan2(wv.x, -wv.z);
    x.save(); x.translate(a, b); x.rotate(ang); x.fillStyle = '#ff3048'; x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 9); x.lineTo(0, 4); x.lineTo(-9, 9); x.closePath(); x.fill(); x.stroke(); x.restore();
  });
}
function mapTick(dt, px, pz) {
  const on = lvl === 3 && !!L.dark && playing('walk'); mapP.mesh.visible = on; if (!on) return;
  for (let i = Math.floor((px - 2) / CELL); i <= Math.floor((px + 2) / CELL); i++) for (let j = Math.floor((pz - 2) / CELL); j <= Math.floor((pz + 2) / CELL); j++) { const cx = (i + .5) * CELL, cz = (j + .5) * CELL; if (Math.hypot(cx - px, cz - pz) < 2.4 && walkable(cx, cz, 0)) seenCells.add(i + ',' + j); }
  if ((mapT -= dt) <= 0) { mapT = .2; drawMap(px, pz); }
}

/* ================= caminar: teclado, palanca en pantalla y lentes ================= */
const keys = new Set(), MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => { if (MOVE_KEYS.includes(e.code) && playing('walk')) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const joyEl = $('#joy'), joyKnob = joyEl.querySelector('i'), joy = {x: 0, y: 0, id: null};
joyEl.addEventListener('pointerdown', e => { e.stopPropagation(); joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); wake(); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) { const r = joyEl.getBoundingClientRect(), R = r.width / 2 - 14; let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; joyKnob.style.transform = `translate(${dx}px,${dy}px)`; }
let snapLatch = false, joyShown = false;
function moveRig(dx, dz) {
  if (L.dark) { const lx = camW.x - L.X, lz = camW.z, [nx, nz] = slide(lx, lz, dx, dz, .35); rig.position.x += nx - lx; rig.position.z += nz - lz; camW.x += nx - lx; camW.z += nz - lz; return; }
  // mueve al jugador sin salir de la calle; la altura sigue al piso
  const lx = camW.x - L.X, lz = camW.z; let nx = clamp(lx + dx, -L.hw + .35, L.hw - .35), nz = clamp(lz + dz, -L.len + .2, 1.4);
  for (const [ox, oz, or] of L.obs || []) { const ex = nx - ox, ez = nz - oz, d = Math.hypot(ex, ez); if (d < or && d > 1e-4) { nx = ox + ex / d * or; nz = oz + ez / d * or; } }
  rig.position.x += nx - lx; rig.position.z += nz - lz; camW.x += nx - lx; camW.z += nz - lz;
}
function walkTick(dt) {
  const frozen = S.frozen > 0 || card === 'summary' || card === 'lost' || card === 'restart', sp = 2.1 * dt;
  if (renderer.xr.isPresenting) {
    const ses = renderer.xr.getSession(); let mx = 0, my = 0, turn = 0;
    for (const src of ses?.inputSources || []) { const a = src.gamepad?.axes; if (!a || a.length < 4) continue; if (src.handedness === 'right') turn = a[2]; else { mx = a[2]; my = a[3]; } }
    if (Math.abs(turn) > .7) { if (!snapLatch) { snapLatch = true; cam.getWorldPosition(wv2); rig.rotation.y += turn > 0 ? -Math.PI / 6 : Math.PI / 6; rig.updateMatrixWorld(true); cam.getWorldPosition(wv); rig.position.x += wv2.x - wv.x; rig.position.z += wv2.z - wv.z; } } else if (Math.abs(turn) < .3) snapLatch = false;
    if (!frozen && Math.hypot(mx, my) > .15) { cam.getWorldDirection(wv); wv.y = 0; wv.normalize(); moveRig((wv.x * -my - wv.z * mx) * sp, (wv.z * -my + wv.x * mx) * sp); }
  } else {
    let f = 0, tr = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) tr += 1; if (keys.has('KeyD') || keys.has('ArrowRight')) tr -= 1;
    f -= joy.y; tr -= joy.x; yaw += tr * 1.9 * dt;
    if (!frozen && Math.abs(f) > .1) moveRig(-Math.sin(yaw) * f * sp, -Math.cos(yaw) * f * sp);
  }
  cam.getWorldPosition(camW); const lx = camW.x - L.X, lz = camW.z;
  rig.position.y = groundAt(L, lx, lz);
  const live = freeT <= 0 && !S.gate && S.ask == null;
  if (live) {
    S.inv = Math.max(0, S.inv - dt); S.star = Math.max(0, S.star - dt); exitArm = Math.max(0, exitArm - dt);
    if (S.frozen > 0 && (S.frozen -= dt) <= 0) { S.frozen = 0; note('¡Listo! Sigue buscando.', 2); }
    S.hintT += dt;
    if (lvl === 2 && S.hintT > 25 && !itemsDone()) { const c = figs.filter(f => f.li === lvl - 1 && !f.open && f.content in RECETA).sort((a, b) => a.pos.distanceTo(camW) - b.pos.distanceTo(camW))[0]; if (c && !c.hl.visible) { c.hl.visible = true; note('Mira: una figura brilla. ¡Ábrela!', 4); } }
  }
  if (hudMsgT > 0 && (hudMsgT -= dt) <= 0) { hudMsg = ''; drawHud(); }
  rockTick(dt, lx, lz, !S.gate && S.ask == null && card !== 'summary' && card !== 'lost' && card !== 'restart'); /* las piedras no se detienen al abrir fichas */ devilTick(dt, lx, lz, live); darkTick(dt, lx, lz, live); mapTick(dt, lx, lz); memoTick(dt); avatarTick(dt, lx, lz);
  if (S.endT > 0 && (S.endT -= dt) <= 0) { S.endT = 0; if (!card || card !== 'summary') endLevel(); }
  if (lvDone()) {
    L.exit.userData.halo.visible = true;
    if (Math.hypot(lx, lz - L.exit.position.z) < 1.6 && !card) endLevel();
    // al completar todo, el nivel termina solo: no hace falta llegar al arco
    else if (!card && !S.doneT) { S.doneT = L.dark ? 3.5 : 4; if (!L.dark) { note('¡Nivel completo! En un momento pasas al siguiente…', 4); ding(72, 79, 84); } }
    else if (!card && S.doneT > 0 && (S.doneT -= dt) <= 0) { S.doneT = -1; if (L.dark) finish(); else endLevel(); }
  }
  if (card === 'summary' || card === 'lost' || card === 'restart') placeFront();
  if (L.exit.userData.halo.visible) L.exit.userData.halo.material.opacity = .6 + Math.sin(t * 4) * .3;
  for (const f of figs) {
    if (f.hl.visible) f.hl.material.opacity = .55 + Math.sin(t * 5) * .35;
    if (f.anim === null) continue;
    f.anim += dt; const a = f.anim;
    f.g.scale.setScalar(Math.max(.001, 1 - a / .35)); f.g.rotation.y += dt * 9; if (a > .35) f.g.visible = false;
    if (f.cm) { if (a < 1.6) { f.cm.position.y = f.pos.y + .35 + Math.min(a, .8) * .8; f.cm.rotation.y += dt * 2.5; } else { wv2.copy(camW); wv2.y -= .6; f.cm.position.lerp(wv2, Math.min(1, dt * 5)); f.cm.scale.multiplyScalar(Math.max(0, 1 - dt * 4)); if (f.cm.position.distanceTo(wv2) < .5) f.cm.visible = false; } }
    if (a > 2.4) { f.anim = null; if (f.cm) { scene.remove(f.cm); f.cm = null; } }
  }
  ambienteTick(t);
  for (const c of levelG[2].userData.cabins || []) { if (!levelG[2].visible) break; const u = c.userData, k = (t * .025 + u.o) % 1; c.position.lerpVectors(u.A, u.B, k); }
}

/* ================= ciclo principal ================= */
const clock = new THREE.Clock(), look = new THREE.Vector3(); let t = 0, sec = 0;
document.fonts?.ready.then(() => { ORDER.forEach(id => tagBasket(id, S.seen.includes(id))); drawMenu(); }); logoImg.onload = () => drawMenu();
const FIRE_T = [25, 70, 86, 96];
function frame() {
  const real = clock.getDelta(), dt = Math.min(real, .05); t += dt;
  menuBtnPoll(); volP.mesh.visible = renderer.xr.isPresenting && mode === 'play';
  signs.visible = renderer.xr.isPresenting; // en pantalla el logo ya está en la franja de arriba
  if (!renderer.xr.isPresenting && playing('walk')) { cam.position.set(0, 1.5, 0); cam.rotation.set(pitch, yaw, 0, 'YXZ'); }
  else if (!renderer.xr.isPresenting) {
    const m = mode !== 'play', half = Math.tan(Math.PI / 6);
    cam.position.set(0, m ? 1.6 : 1.95, m ? Math.max(.15, -1.12 + (mode === 'results' ? 1.75 : .66) / (half * Math.min(cam.aspect, 1.3))) : Math.max(1.12, -1 + 1.55 / (half * cam.aspect)));
    cam.lookAt(look.set(0, m ? 1.42 : 1.16, m ? -1.12 : -.85));
  }
  cam.getWorldPosition(camW);
  if (playing('walk') && L) walkTick(dt);
  hurt.material.opacity = hurtT > 0 ? Math.min(.45, hurtT) * (hurtCol === 0x6fc8ff ? .5 : 1) : 0; hurt.material.color.setHex(hurtCol); hurtT = Math.max(0, hurtT - dt);
  { const js = view === 'pc' && playing('walk'); if (js !== joyShown) { joyShown = js; joyEl.style.display = js ? 'block' : 'none'; } const lb = js && lvl === 3 ? 'block' : 'none'; if (lampEl.style.display !== lb) lampEl.style.display = lb; }
  if (mode === 'play') {
    const p = Math.min(real, 1);
    if (freeT > 0) { freeT -= p; if (freeT <= 0) { freeT = 0; drawInfo(); } }
    else if (!S.gate && S.ask == null) {
      S.el += p; S.T += (Math.min(FIRE_T[S.fire], 99) - S.T) * p * .16; S.T = Math.min(S.T, 92);
      if (phase === 'add' || phase === 'stir') {
        S.zoneT += p; if (S.T >= 75 && S.T <= 90) S.zone += p;
        wind -= p; if (wind <= 0) { wind = rnd(22, 34); const up = S.fire < 2 || (S.fire < 3 && Math.random() < .5); S.fire += up ? 1 : -1; if (!card) say1(up ? '¡El viento avivó el fuego!' : '¡El viento bajó el fuego!', 'Mira el termómetro y ajusta el fuego.'); if (ac.state === 'running') noise(.9, 500, .35, 'bandpass', 1200); }
      }
    }
    if (phase === 'heat' && S.T >= 75) toPhase('add');
    if (phase === 'add' && Object.values(S.have).every(v => !v) && !hands.some(h => h.held?.src)) toPhase('stir');
    if (card && (cardT -= p) <= 0) { card = null; drawInfo(); }
    if (flash && (flashT -= p) <= 0) { flash = null; drawInfo(); }
    if (Math.floor(t * 2) !== sec) { sec = Math.floor(t * 2); score(); if (phase === 'walk') drawHud(); else drawStatus(); if (phase === 'stir' && !card && !flash) drawInfo(); }
    if (S.el >= gameDur) { S.el = gameDur; finish(); }
  }
  hands.forEach(h => updateHand(h, dt));
  // objetos visibles según el paso
  const lab = playing('lab'), srv = playing('serve') || ((mode === 'wait' || mode === 'results') && S.served > 0);
  knobs.forEach(k => { k.visible = !lab && !srv; }); glasses.forEach(g => { g.g.visible = lab; g.l.material.color.lerp(g.to, dt * 1.5); });
  for (const id in labItems) labItems[id].visible = lab && !glasses.some(g => g.used === id) && !hands.some(h => h.held?.id === id);
  jars.forEach(j => { j.g.visible = srv; j.l.visible = j.full; }); ladle.visible = playing('stir', 'serve');
  for (const q of targets) { const on = hands.some(h => h.hot === q), s = q.obj.scale.x + (q.base * (on ? 1.1 : 1) - q.obj.scale.x) * Math.min(1, dt * 12); if (q.kind !== 'ladle' && !q.fig?.open) q.obj.scale.setScalar(s); }
  for (let i = falling.length; i--;) { const f = falling[i]; f.v += 9.8 * dt; f.m.position.y -= f.v * dt; if (f.m.position.y < .02) { scene.remove(f.m); falling.splice(i, 1); } }
  // fuego, burbujas y vapor
  flames.forEach((f, i) => { const s = mode === 'play' ? S.fire : 1; f.visible = s > 0; const h = .03 + s * .022 + Math.sin(t * 13 + i * 2) * .008; f.scale.set(.022, h, .022); f.position.y = TOP + .06 + h / 2; });
  const hot = mode === 'play' ? clamp((S.T - 55) / 37, 0, 1) : .6;
  bubbles.forEach(b => { const u = b.userData; u.p += dt * (.5 + hot * 1.5); if (u.p > 1) { u.p = 0; u.a = Math.random() * 6.28; u.r = rnd(.02, .17); } b.visible = hot > .15; b.position.set(Math.cos(u.a) * u.r, .066, Math.sin(u.a) * u.r); b.scale.setScalar(.001 + Math.sin(u.p * Math.PI) * .014 * hot); });
  steam.forEach((s, i) => { const p = (t * .22 + s.userData.p) % 1; s.position.set(Math.sin(t + i * 2) * .04 + Math.sin(i * 9) * .08, .1 + p * .3, Math.cos(i * 7) * .08); s.scale.setScalar(.08 + p * .13); s.material.opacity = Math.sin(p * Math.PI) * .3 * hot; });
  liqMat.color.lerp(liqTo, dt * 1.5); floaters.children.forEach((m, i) => { m.position.y = .068 + Math.sin(t * 2 + i) * .004; }); show3d.rotation.y = t * .9;
  swayFlags(t); musicTick(); renderer.render(scene, cam);
}
reset(); setPanels(); resize(); renderer.setAnimationLoop(frame);
if (location.hostname === 'localhost') window.__t = {S, rocks, hands, targets, press, drop, act, cam, peers, figs, LEVELS, rig, openFig, endLevel, nextFromSummary, startLevel, goKitchen, keys, memoOpen, info, suspense, musicOn: () => musicOn, bellMode: () => bellMode, bellFile, audioPeak: () => { const a = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(a); return Math.max(...a.map(Math.abs)); }, bellTest: v => bell(v), pilas, imps, pickPila, pilaAnswer, toggleTorch, askP, walkable, avatars, figs3, get gslots() { return gslots; }, names, get S2() { return {gate: S.gate, endT: S.endT}; }, get card() { return card; }, get lvl() { return lvl; }, set yaw(v) { yaw = v; }, get o() { return {mode, phase, slot, ready, online, card, freeT, results, gslots, view}; }, skip() { freeT = 0; }, closeCard() { card = null; freeT = 0; drawInfo(); }};
