// Paseo en primera persona dentro de la habitación: WASD o flechas para andar, arrastrar para mirar, mando táctil en el móvil.
import * as THREE from 'three';
import { dentro, salientes } from './sala.js';
import { CATALOGO } from './muebles.js';

const RADIO = 15, PASO = 45, OJOS = 1.5; // cm que ocupa el cuerpo, altura que se pasa por encima, altura de los ojos (m)
const TECLAS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: 'izq', ArrowRight: 'der' };

export class Paseo {
  constructor(vista) {
    this.v = vista; this.pulsadas = new Map(); this.correr = false; this.palanca = [0, 0]; this.moviendo = false;
    addEventListener('keydown', ev => { this.correr = ev.shiftKey; if (!this.activo() || !TECLAS[ev.code] || ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || document.activeElement?.closest('header')) return; ev.preventDefault(); if (!ev.repeat || !this.pulsadas.has(ev.code)) this.pulsadas.set(ev.code, {}); this.arrancar(); });
    addEventListener('keyup', ev => { this.correr = ev.shiftKey; const q = this.pulsadas.get(ev.code); if (q) setTimeout(() => { if (this.pulsadas.get(ev.code) === q) this.pulsadas.delete(ev.code); }, 40); /* un toque corto da al menos un pasito */ });
    addEventListener('blur', () => this.parar()); document.addEventListener('visibilitychange', () => this.parar());
  }
  activo() { return this.v.modo === 'dentro' && this.v.lienzo.offsetParent !== null; }
  parar() { this.pulsadas.clear(); this.palanca = [0, 0]; }
  // El encuadre empieza en una esquina, a veces encajonado entre muebles: al dar el primer paso se sale a la zona libre más grande
  salir() {
    const { cam, oc, e } = this.v, G = 8, nx = Math.ceil(e.sala.ancho / G), nz = Math.ceil(e.sala.fondo / G), zona = new Int32Array(nx * nz).fill(-1), tam = [];
    for (let i = 0; i < nx * nz; i++) if (this.choque((i % nx + .5) * G, (Math.floor(i / nx) + .5) * G) > 0) zona[i] = -2;
    for (let i = 0; i < nx * nz; i++) if (zona[i] === -1) { const k = tam.length, P = [i]; zona[i] = k; let n = 0; while (P.length) { const c = P.pop(), x = c % nx; n++; for (const v of [x ? c - 1 : -1, x < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (v >= 0 && v < nx * nz && zona[v] === -1) { zona[v] = k; P.push(v); } } tam.push(n); }
    if (!tam.length) return; const buena = tam.indexOf(Math.max(...tam)), X = cam.position.x * 100, Z = cam.position.z * 100; let m = null;
    for (let i = 0; i < nx * nz; i++) if (zona[i] === buena) { const x = (i % nx + .5) * G, z = (Math.floor(i / nx) + .5) * G, d = Math.hypot(x - X, z - Z); if (!m || d < m.d) m = { x, z, d }; }
    if (m.d <= G) return; const d = oc.target.clone().sub(cam.position).normalize(); cam.position.x = m.x / 100; cam.position.z = m.z / 100; this.apuntar(d);
  }
  arrancar() { if (this.moviendo) return; if (!this.fuera) { this.fuera = true; this.salir(); } this.moviendo = true; this.t = performance.now() - 16; requestAnimationFrame(t => this.paso(t)); }
  // Gira la cabeza sin mover los pies (radianes)
  mirar(giro, alza) {
    const { cam, oc } = this.v, d = oc.target.clone().sub(cam.position).normalize(), a = Math.atan2(d.x, d.z) + giro, b = Math.max(-1.35, Math.min(1.35, Math.asin(Math.max(-1, Math.min(1, d.y))) + alza));
    this.apuntar(new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)));
  }
  apuntar(d) { const { cam, oc } = this.v; oc.target.copy(cam.position).addScaledVector(d, 1.6); cam.lookAt(oc.target); this.v.pedir(); }
  zoom(k) { const c = this.v.cam; c.fov = Math.max(30, Math.min(80, c.fov + k)); c.updateProjectionMatrix(); this.v.pedir(); }
  // Centímetros que se mete el cuerpo en paredes, pilares o muebles; 0 = libre
  choque(x, z) {
    const e = this.v.e; for (let i = 0; i < 8; i++) if (!dentro(e.sala, x + Math.cos(i * Math.PI / 4) * RADIO, z + Math.sin(i * Math.PI / 4) * RADIO)) return Infinity;
    let peor = 0; for (const o of [...salientes(e.sala), ...e.muebles]) {
      if (o.y > 150 || o.y + o.h < PASO || CATALOGO[o.tipo]?.techo) continue;
      const a = o.rot * Math.PI / 180, dx = x - o.x, dz = z - o.z, p = Math.min(o.w / 2 + RADIO - Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), o.d / 2 + RADIO - Math.abs(dx * Math.sin(a) + dz * Math.cos(a))); if (p > peor) peor = p;
    } return peor;
  }
  paso(t) {
    const dt = Math.min(.1, Math.max(0, t - this.t) / 1000); this.t = t; let [x, z] = this.palanca, g = 0;
    for (const k of this.pulsadas.keys()) { const q = TECLAS[k]; if (q === 'izq') g += 1; else if (q === 'der') g -= 1; else { x += q[0]; z += q[1]; } }
    if (!this.activo() || (!x && !z && !g)) { this.moviendo = false; this.v.pedir(); return; }
    if (g) this.mirar(g * 1.7 * dt, 0);
    const { cam, oc } = this.v, d = oc.target.clone().sub(cam.position).normalize(), l = Math.hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l, n = Math.max(1, Math.hypot(x, z)), m = (this.correr ? 2.6 : 1.4) * dt / n;
    const ax = (fx * z - fz * x) * m, az = (fz * z + fx * x) * m, p = cam.position, X = p.x * 100, Z = p.z * 100, aqui = this.choque(X, Z);
    // Si ya estaba dentro de un mueble, se le deja salir; contra un obstáculo resbala por el lado libre
    const libre = (a, b) => { const c = this.choque(a, b); return c === 0 || c < aqui; }; const nx = X + ax * 100, nz = Z + az * 100;
    if (libre(nx, nz)) { p.x += ax; p.z += az; } else if (ax && libre(nx, Z)) p.x += ax; else if (az && libre(X, nz)) p.z += az;
    this.apuntar(d); requestAnimationFrame(q => this.paso(q));
  }
  // Mando táctil: una palanca que solo se ve desde dentro y en pantallas táctiles
  mando(el) {
    const bola = el.firstElementChild, mover = ev => { const b = el.getBoundingClientRect(), r = b.width / 2, x = (ev.clientX - b.left - r) / r, y = (ev.clientY - b.top - r) / r, l = Math.max(1, Math.hypot(x, y)); this.palanca = Math.hypot(x, y) < .15 ? [0, 0] : [x / l, -y / l]; bola.style.transform = `translate(${x / l * r * .6}px,${y / l * r * .6}px)`; if (this.palanca[0] || this.palanca[1]) this.arrancar(); };
    el.addEventListener('pointerdown', ev => { ev.preventDefault(); el.setPointerCapture(ev.pointerId); mover(ev); }); el.addEventListener('pointermove', ev => { if (el.hasPointerCapture(ev.pointerId)) mover(ev); });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { this.palanca = [0, 0]; bola.style.transform = ''; });
  }
}
