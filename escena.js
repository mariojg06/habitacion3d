// Vista 3D en tiempo real. Dibuja solo cuando algo cambia, para no castigar la gráfica integrada.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { construirSala, paredes, puntos, dentro } from './sala.js';
import { Paseo } from './paseo.js';
import { construirMueble, colocar, CATALOGO, esquinas } from './muebles.js';
import { contraPared, papel } from './propios.js';

export function solDe(sala, momento) { // orientacion = rumbo (grados) hacia el que mira la pared A por fuera
  const [az, elev] = momento === 'atardecer' ? [262, 9] : [sala.horaSol === 'manana' ? 115 : 205, 38], r = (az - (sala.orientacion ?? 0)) * Math.PI / 180, e = elev * Math.PI / 180;
  return { x: Math.sin(r) * Math.cos(e), y: Math.sin(e), z: -Math.cos(r) * Math.cos(e), elev };
}
export const CON_FRENTE = new Set(['cama', 'escritorio', 'silla', 'armario', 'comoda', 'estanteria', 'mesita', 'butaca', 'propio']);
// Imagen de un mueble suelto, para verlo antes de ponerlo. Tiene su propio dibujante: el de la habitación no se toca
let foto; export function retrato(o) {
  if (!foto) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(520, 340, false); r.toneMapping = THREE.AgXToneMapping; const s = new THREE.Scene(), luz = new THREE.DirectionalLight('#fff', 2.2); s.environmentIntensity = .6; luz.position.set(2, 4, 3); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.add(luz); foto = { r, s, cam: new THREE.PerspectiveCamera(28, 520 / 340, .01, 200) }; }
  const { r, s, cam } = foto, g = construirMueble({ ...o, x: 0, y: 0, z: 0, rot: 0 }), R = Math.hypot(o.w, o.h, o.d) / 200, k = R / Math.sin(14 * Math.PI / 180) * 1.02; s.add(g); cam.position.set(.52 * k, o.h / 200 + .34 * k, .78 * k); cam.lookAt(0, o.h / 200, 0); r.render(s, cam); const u = r.domElement.toDataURL(); s.remove(g); g.traverse(m => m.geometry?.dispose()); return u;
}
export class Vista {
  constructor(lienzo, alCambiar) {
    this.lienzo = lienzo; this.alCambiar = alCambiar;
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.AgXToneMapping; r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.esc = new THREE.Scene(); this.esc.background = new THREE.Color('#c5ddc4'); this.mundo = new THREE.Group(); this.esc.add(this.mundo);
    const pm = new THREE.PMREMGenerator(r); this.esc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; RectAreaLightUniformsLib.init();
    this.cam = new THREE.PerspectiveCamera(45, 1, .03, 80); this.oc = new OrbitControls(this.cam, lienzo); this.oc.enableDamping = false; this.oc.addEventListener('change', () => this.pedir());
    this.hemi = new THREE.HemisphereLight('#dfe9f5', '#a58f76', .6); this.sol = new THREE.DirectionalLight('#fff', 3); this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -.0004; this.sol.shadow.normalBias = .02; this.sol.shadow.radius = 3;
    this.esc.add(this.hemi, this.sol, this.sol.target); this.luces = new THREE.Group(); this.esc.add(this.luces);
    this.caja = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#1a5cff', depthTest: false })); this.caja.renderOrder = 9; this.caja.visible = false; this.esc.add(this.caja);
    this.flecha = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#1a5cff', depthTest: false, side: THREE.DoubleSide, toneMapped: false })); this.flecha.renderOrder = 9; this.caja.add(this.flecha); // marca el frente del mueble elegido
    this.comp = new EffectComposer(r); this.comp.addPass(new RenderPass(this.esc, this.cam)); this.ao = new GTAOPass(this.esc, this.cam, 8, 8); this.ao.updateGtaoMaterial({ radius: .28, distanceExponent: 1.4, thickness: .6, scale: 1.1, samples: 12 }); this.comp.addPass(this.ao); this.comp.addPass(new OutputPass()); this.comp.addPass(new SMAAPass());
    this.muebles = new Map(); this.sel = null; this.modo = '3d'; this.tiny = new THREE.WebGLRenderTarget(2, 2);
    new ResizeObserver(() => this.tam()).observe(lienzo.parentElement); this.paseo = new Paseo(this); this.raton();
  }
  tam() { const p = this.lienzo.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.comp.setPixelRatio(this.r.getPixelRatio()); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pedir(); }
  pedir(sombras) { if (sombras) this.sombras = true; if (!this.pend) { this.pend = true; requestAnimationFrame(() => { this.pend = false; this.pintar(); }); } }
  ocultas() { const e = this.e; if (!e) return []; const x = this.cam.position.x * 100, z = this.cam.position.z * 100, o = [], alto = this.cam.position.y * 100 > e.sala.alto;
    if (!dentro(e.sala, x, z)) for (const w of paredes(e.sala)) if ((x - w.a[0]) * w.nx + (z - w.a[1]) * w.nz < 0) o.push(w.letra);
    const r = o.flatMap(l => ['pared' + l, 'saliente_' + l]); if (alto) r.push('techo'); for (const m of e.muebles) if ((m.pared && o.includes(m.pared)) || (alto && CATALOGO[m.tipo].techo) || this.contiene(m, x, z)) r.push('mueble_' + m.id); return r; }
  contiene(m, x, z) { const y = this.cam.position.y * 100, a = m.rot * Math.PI / 180, dx = x - m.x, dz = z - m.z; return y < m.y + m.h + 8 && y > m.y - 8 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < m.w / 2 + 8 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < m.d / 2 + 8; }
  ver(nombres) { const q = new Set(nombres); for (const o of [...(this.sala?.children ?? []), ...this.muebles.values()]) o.visible = !q.has(o.name); }
  pintar() {
    if (!this.e) return;
    if (this.sombras) { this.ver([]); this.r.shadowMap.needsUpdate = true; this.r.setRenderTarget(this.tiny); this.r.render(this.esc, this.cam); this.r.setRenderTarget(null); this.sombras = false; }
    this.ver(this.ocultas()); if (this.modo === 'dentro' && this.frio) { this.frio = false; this.r.render(this.esc, this.cam); } /* prepara los sombreadores: el primer paso no se atasca */
    if (this.arrastre || this.paseo.moviendo) this.r.render(this.esc, this.cam); else this.comp.render(); this.alDibujar?.();
  }
  soltar(g) { g.traverse(o => o.geometry?.dispose()); g.removeFromParent(); }
  montar(e) { // reconstruye solo lo que ha cambiado
    this.e = e; const f = JSON.stringify(e.sala); if (f !== this.fs) { if (this.sala) this.soltar(this.sala); this.sala = construirSala(e.sala); this.mundo.add(this.sala); this.fs = f; }
    const vivos = new Set(); for (const o of e.muebles) { vivos.add(o.id); const { x, z, rot, y, ...r } = o, k = JSON.stringify(r); let g = this.muebles.get(o.id); if (!g || g.userData.k !== k) { if (g) this.soltar(g); g = construirMueble(o); g.userData.k = k; this.mundo.add(g); this.muebles.set(o.id, g); } colocar(g, o); }
    for (const [id, g] of this.muebles) if (!vivos.has(id)) { this.soltar(g); this.muebles.delete(id); }
    this.iluminar(); this.marcar(this.sel); this.pedir(true);
  }
  hayLuces() { const l = this.e.luces ?? 'auto'; return l === 'auto' ? this.e.momento === 'noche' : l === 'si'; } // en automático, las lámparas solo se encienden de noche
  lamparas() { if (!this.hayLuces()) return []; const L = [], p = new THREE.Vector3(); this.mundo.updateMatrixWorld(true); for (const o of this.e.muebles) { const g = this.muebles.get(o.id); for (const l of g?.userData.luces ?? []) { p.set(l.x, l.y, l.z).applyMatrix4(g.matrixWorld); L.push({ ...l, W: l.W * (o.intensidad ?? 100) / 100, x: p.x, y: p.y, z: p.z, ry: g.rotation.y }); } } return L; }
  iluminar() {
    this.frio = true;
    const e = this.e, m = e.momento, s = solDe(e.sala, m), dia = m === 'dia', noche = m === 'noche'; this.luces.children.slice().forEach(l => { l.dispose?.(); l.removeFromParent(); });
    const P = puntos(e.sala), cx = P.reduce((a, p) => a + p[0], 0) / P.length / 100, cz = P.reduce((a, p) => a + p[1], 0) / P.length / 100, R = Math.max(e.sala.ancho, e.sala.fondo) / 100;
    this.sol.visible = !noche; this.sol.intensity = dia ? 5 : 3.4; this.sol.color.set(dia ? '#fff1dc' : '#ff9a55'); this.sol.target.position.set(cx, .8, cz); this.sol.position.set(cx + s.x * 12, .8 + s.y * 12, cz + s.z * 12); const c = this.sol.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 26; c.updateProjectionMatrix();
    const on = this.hayLuces(); for (const g of this.muebles.values()) g.traverse(o => { const t = o.material?.emissive && o.material.name?.split(/[ |:_]/)[0]; if (t === 'emisivo' || t === 'pantallaLampara') o.material.emissiveIntensity = !on ? 0 : t === 'emisivo' ? 1.6 : .35; });
    this.hemi.intensity = dia ? .55 : noche ? .10 : .24; this.hemi.groundColor.set(dia ? '#c9c0b4' : '#a58f76'); this.hemi.color.set(dia ? '#e9f0f8' : noche ? '#8d9ac0' : '#f0c6a4'); this.esc.environmentIntensity = dia ? .24 : noche ? .07 : .12;
    if (!noche) for (const q of this.sala.userData.portales) { const l = new THREE.RectAreaLight(dia ? '#e4eefb' : '#ffb482', dia ? 9 : 6, q.w, q.h); l.position.set(q.x + q.nx * .12, q.y, q.z + q.nz * .12); l.lookAt(q.x + q.nx * 2, q.y, q.z + q.nz * 2); this.luces.add(l); }
    const T = e.luzK <= 2700 ? '#ffc58f' : e.luzK <= 3200 ? '#ffd3a8' : '#fff0e0'; let n = 0; for (const q of this.lamparas()) { const l = new THREE.PointLight(q.color ?? T, q.W * (noche ? .30 : .22), 0, 2); l.position.set(q.x, q.y, q.z); if (n++ < 2 && !q.tira && !q.foco) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .03; l.shadow.camera.near = .09; l.shadow.radius = 4; } this.luces.add(l); }
    this.r.toneMappingExposure = dia ? 1.45 : noche ? 1.7 : 1.25; this.esc.background.set(this.modo === 'dentro' ? (dia ? '#cfdff0' : noche ? '#0a0e18' : '#f0b98e') : dia ? '#c5ddc4' : noche ? '#bbcfba' : '#d2ecd1'); // tras el mapeo de tonos queda #c3ccc2, el verde de la página
  }
  marcar(id) { this.sel = id; const o = this.e?.muebles.find(o => o.id === id); this.caja.visible = !!o; if (o) { const p = esquinas(o, 1.5), v = [], y0 = o.y / 100 + .005, y1 = (o.y + o.h) / 100; for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], f = (q, y) => v.push(q[0] / 100, y, q[1] / 100); f(a, y0); f(b, y0); f(a, y1); f(b, y1); f(a, y0); f(a, y1); } this.caja.geometry.dispose(); this.caja.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.flecha.visible = CON_FRENTE.has(o.tipo); if (this.flecha.visible) { const a = o.rot * Math.PI / 180, q = (x, z) => [(o.x + x * Math.cos(a) + z * Math.sin(a)) / 100, y1, (o.z - x * Math.sin(a) + z * Math.cos(a)) / 100], d = o.d / 2 + 4; this.flecha.geometry.dispose(); this.flecha.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...q(-11, d), ...q(11, d), ...q(0, d + 16)], 3)); } } this.pedir(); }
  encuadrar(modo, k = 0) {
    this.modo = modo; this.paseo.parar(); this.paseo.fuera = false; this.oc.enabled = modo !== 'dentro'; const s = this.e.sala, P = puntos(s), W = s.ancho / 100, D = s.fondo / 100, R = Math.max(W, D), o = this.oc; o.enableRotate = modo !== 'planta'; o.minDistance = .05; o.maxDistance = 40;
    if (modo === 'planta') { this.cam.fov = 18; this.cam.position.set(W / 2, Math.max(D, W / this.cam.aspect) * 3.9 + s.alto / 100, D / 2 + .001); o.target.set(W / 2, 0, D / 2); }
    else if (modo === 'dentro') { const p = P[k % P.length], n = P.length, a = P[(k + n - 1) % n], b = P[(k + 1) % n], u = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, A = u(a), B = u(b); let x = p[0] + (A[0] + B[0]) * 32, z = p[1] + (A[1] + B[1]) * 32; if (!dentro(s, x, z)) { x = p[0] - (A[0] + B[0]) * 32; z = p[1] - (A[1] + B[1]) * 32; }
      this.cam.fov = 58; this.cam.position.set(x / 100, 1.5, z / 100); const c = new THREE.Vector3(W / 2, .85, D / 2).sub(this.cam.position).normalize(); o.target.copy(this.cam.position).addScaledVector(c, 1.6); }
    else { this.cam.fov = 38; { const q = R * Math.max(1, 1.15 / this.cam.aspect); this.cam.position.set(W / 2 + q * 1.15, .7 + q * 1.35, D / 2 + q * 1.5); }; o.target.set(W / 2, .7, D / 2); }
    this.cam.updateProjectionMatrix(); o.update(); this.iluminar(); this.pedir();
  }
  aPantalla(x, y, z) { const v = new THREE.Vector3(x / 100, y / 100, z / 100).project(this.cam), p = this.lienzo.parentElement; return [(v.x + 1) / 2 * p.clientWidth, (1 - v.y) / 2 * p.clientHeight, v.z < 1]; }
  raton() {
    const rc = new THREE.Raycaster(), pt = new THREE.Vector2(), c = this.lienzo, rayo = ev => { const b = c.getBoundingClientRect(); pt.set((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2); rc.setFromCamera(pt, this.cam); };
    const toca = () => { const h = rc.intersectObjects([...this.muebles.values()].filter(g => g.visible), true)[0]; let o = h?.object; while (o && !o.userData.id) o = o.parent; return o ? { id: o.userData.id, p: h.point } : null; };
    const corte = y => rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
    c.addEventListener('pointerdown', ev => { if (ev.button) return; rayo(ev); const t = toca(); this.abajo = [ev.clientX, ev.clientY]; if (t) { const o = this.e.muebles.find(o => o.id === t.id), q = corte(t.p.y); if (this.modo === 'dentro' && t.id !== this.sel) { this.mira = { x: ev.clientX, y: ev.clientY, id: t.id }; c.setPointerCapture(ev.pointerId); return; } this.alCambiar('sel', t.id); this.arrastre = { o, y: t.p.y, dx: o.x - q.x * 100, dz: o.z - q.z * 100, movido: false }; this.oc.enabled = false; c.setPointerCapture(ev.pointerId); } else if (this.modo === 'dentro') { this.mira = { x: ev.clientX, y: ev.clientY, id: null }; c.setPointerCapture(ev.pointerId); } }, true);
    c.addEventListener('wheel', ev => { if (this.modo === 'dentro') { ev.preventDefault(); this.paseo.zoom(Math.sign(ev.deltaY) * 3); } }, { passive: false });
    c.addEventListener('pointermove', ev => { const q = this.mira; if (q) { const k = this.cam.fov * Math.PI / 180 / c.clientHeight; this.paseo.mirar((ev.clientX - q.x) * k, (ev.clientY - q.y) * k); q.x = ev.clientX; q.y = ev.clientY; return; } const a = this.arrastre; if (!a || (!a.movido && Math.hypot(ev.clientX - this.abajo[0], ev.clientY - this.abajo[1]) < 4)) return; a.movido = true; rayo(ev); const [, L] = conLoDeEncima(this.e, a.o, () => mover(this, a, rc, corte)); for (const m of [a.o, ...L]) colocar(this.muebles.get(m.id), m); this.marcar(a.o.id); });
    const fin = ev => { const a = this.arrastre; this.arrastre = null; this.oc.enabled = this.modo !== 'dentro'; const q = this.mira; this.mira = null; if (q?.id) { if (Math.hypot(ev.clientX - this.abajo[0], ev.clientY - this.abajo[1]) < 4) this.alCambiar('sel', q.id); this.abajo = null; return; } if (a) { if (a.movido) { deEspaldas(this.e, a.o); this.alCambiar('movido', a.o.id); } } else if (this.abajo && Math.hypot(ev.clientX - this.abajo[0], ev.clientY - this.abajo[1]) < 4) this.alCambiar('sel', null); this.abajo = null; this.pedir(); };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  }
  // Se dibuja y se copia en el mismo turno: después el navegador puede vaciar el lienzo
  imagen() { const sel = this.caja.visible; this.caja.visible = false; this.ver(this.ocultas()); this.comp.render(); const p = new Promise((si, no) => this.lienzo.toBlob(b => b ? si(b) : no(Error('sin imagen')), 'image/png')); this.caja.visible = sel; this.pedir(); return p; }
  async exportar() { const sel = this.caja.visible; this.ver([]); this.mundo.updateMatrixWorld(true); const b = await new GLTFExporter().parseAsync(this.mundo, { binary: true, onlyVisible: false, maxTextureSize: 2048 }); this.caja.visible = sel; this.pedir(); return b; }
  camara() { const p = this.cam.position, t = this.oc.target; return { pos: [p.x, p.y, p.z], mira: [t.x, t.y, t.z], fov: this.cam.fov }; }
}
// Reglas de colocación al arrastrar: pared, encima de otro mueble, techo o suelo con imán a la pared
export function apoyar(e, o) { const c = CATALOGO[o.tipo]; if (!c.encima) return; let y = 0; for (const m of e.muebles) { const s = CATALOGO[m.tipo].sup; if (m.tipo === 'radiador' && o.tipo === 'peluche') { const a = m.rot * Math.PI / 180; if (Math.hypot(o.x - m.x, o.z - m.z) < m.w / 2) y = Math.max(y, m.y + m.h); continue; } if (!s || m === o) continue; const a = m.rot * Math.PI / 180, dx = o.x - m.x, dz = o.z - m.z, x = dx * Math.cos(a) - dz * Math.sin(a), z = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(x) <= m.w / 2 && Math.abs(z) <= m.d / 2) y = Math.max(y, m.y + s(m)); } o.y = y; }
export function aPared(e, o, x, z) { let m = null; for (const w of paredes(e.sala)) { const t = Math.max(Math.min(o.w / 2, w.L / 2), Math.min(w.L - Math.min(o.w / 2, w.L / 2), (x - w.a[0]) * w.dx + (z - w.a[1]) * w.dz)), px = w.a[0] + w.dx * t, pz = w.a[1] + w.dz * t, d = Math.hypot(x - px, z - pz); if (!m || d < m.d) m = { d, w, px, pz }; } const s = o.d / 2 + (o.tipo === 'cortina' ? 2 : 0); o.x = m.px + m.w.nx * s; o.z = m.pz + m.w.nz * s; o.rot = m.w.rot * 180 / Math.PI; o.pared = m.w.letra; }
// Lo que está apoyado encima (monitor, flexo, lámpara de la mesilla) acompaña al mueble cuando se mueve o gira
export function conLoDeEncima(e, o, mueve) {
  const L = CATALOGO[o.tipo].sup ? e.muebles.filter(m => { if (m === o || !CATALOGO[m.tipo].encima || m.y < o.y + 1) return false; const a = o.rot * Math.PI / 180, dx = m.x - o.x, dz = m.z - o.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <= o.w / 2 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <= o.d / 2 && Math.abs(m.y - o.y - CATALOGO[o.tipo].sup(o)) < 3; }) : [], x = o.x, z = o.z, r = o.rot, v = mueve(), g = (o.rot - r) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g);
  for (const m of L) { const dx = m.x - x, dz = m.z - z; m.x = Math.round((o.x + dx * c + dz * s) * 10) / 10; m.z = Math.round((o.z - dx * s + dz * c) * 10) / 10; if (o.rot !== r) m.rot += o.rot - r; } return [v, L];
}
// Tras girar, lo mete otra vez en la habitación si se sale por una pared
export function meter(e, o) { const E = esquinas(o), X = E.map(p => p[0]), Z = E.map(p => p[1]), k = (a, b, L) => b - a > L ? 0 : a < 0 ? 2 - a : b > L ? L - 2 - b : 0; if (E.every(p => dentro(e.sala, ...p))) return; o.x += k(Math.min(...X), Math.max(...X), e.sala.ancho); o.z += k(Math.min(...Z), Math.max(...Z), e.sala.fondo); }
// Paredes a las que está arrimado un mueble, de la más cercana a la más lejana
const arrimado = (e, o) => paredes(e.sala).map(w => { const n = (o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz, t = (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz, r = o.rot * Math.PI / 180, ext = Math.abs(w.nx * Math.cos(r) - w.nz * Math.sin(r)) * o.w / 2 + Math.abs(w.nx * Math.sin(r) + w.nz * Math.cos(r)) * o.d / 2; return { w, t, hueco: n - ext, cara: Math.sin(r) * w.nx + Math.cos(r) * w.nz }; }).filter(q => q.t >= 0 && q.t <= q.w.L && Math.abs(q.hueco) <= 4).sort((a, b) => a.hueco - b.hueco);
const contra = (o, w, t, largo, fondo) => { const u = Math.max(Math.min(largo / 2, w.L / 2), Math.min(w.L - Math.min(largo / 2, w.L / 2), t)), n = fondo / 2 + 2; o.x = Math.round((w.a[0] + w.dx * u + w.nx * n) * 10) / 10; o.z = Math.round((w.a[1] + w.dz * u + w.nz * n) * 10) / 10; };
// Al soltar un mueble junto a una pared se pone de espaldas a ella. La cama y la mesa pueden ir de lado: solo se giran si la miran
export function deEspaldas(e, o) {
  if (!/^(armario|comoda|estanteria|cama|escritorio|mesita)$/.test(o.tipo) && !contraPared(o)) return; const P = arrimado(e, o); if (!P.length || P.some(q => q.cara > .9)) return; const q = P.find(q => q.cara < -.7) ?? (/^(armario|comoda|estanteria)$/.test(o.tipo) || contraPared(o) && !/^(cama|escritorio)$/.test(papel(o)) ? P[0] : null); if (!q) return;
  conLoDeEncima(e, o, () => { o.rot = q.w.rot * 180 / Math.PI; contra(o, q.w, q.t, o.w, o.d); });
}
// Girar sin despegarse de la pared
export function girarEn(e, o, r) { conLoDeEncima(e, o, () => { const q = arrimado(e, o)[0]; o.rot = r; if (q && Math.abs(Math.sin(r * Math.PI / 90 - q.w.rot * 2)) < .02) { const c = Math.abs(Math.cos(r * Math.PI / 180 - q.w.rot)) > .7; contra(o, q.w, q.t, c ? o.w : o.d, c ? o.d : o.w); } meter(e, o); }); }
// Colocar con números o flechas: sin imán y sin salirse. Devuelve si se ha podido mover
export const colocarEn = (e, o, x, z) => conLoDeEncima(e, o, () => llevar(e, o, x, z))[0];
function llevar(e, o, x, z) {
  const antes = [o.x, o.z], fuera = (x, z) => esquinas({ ...o, x, z }, -.5).some(p => !dentro(e.sala, ...p)); if (CATALOGO[o.tipo].pared) aPared(e, o, x, z); else { if (!dentro(e.sala, x, z) || (fuera(x, z) && !fuera(o.x, o.z))) return false; o.x = Math.round(x * 10) / 10; o.z = Math.round(z * 10) / 10; apoyar(e, o); }
  return Math.hypot(o.x - antes[0], o.z - antes[1]) > .01;
}
function mover(v, a, rc, corte) {
  const o = a.o, e = v.e, c = CATALOGO[o.tipo], q = corte(a.y); if (!q) return; const x = q.x * 100 + a.dx, z = q.z * 100 + a.dz;
  if (c.pared) return aPared(e, o, x, z); if (!dentro(e.sala, x, z)) return; o.x = Math.round(x); o.z = Math.round(z); if (c.encima) return apoyar(e, o); if (c.techo || c.plano) return;
  for (const w of paredes(e.sala)) { const n = (o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz, t = (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz; if (t < 0 || t > w.L) continue; const r = o.rot * Math.PI / 180, ext = Math.abs(w.nx * Math.cos(r) - w.nz * Math.sin(r)) * o.w / 2 + Math.abs(w.nx * Math.sin(r) + w.nz * Math.cos(r)) * o.d / 2; if (n < ext + 12) { o.x += w.nx * (ext + 2 - n); o.z += w.nz * (ext + 2 - n); } }
}
