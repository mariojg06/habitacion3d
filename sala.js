import * as THREE from 'three';
import { mat } from './materiales.js';
import { caja, malla, cilindro, uvMetros } from './geometria.js';
const G = .14; // grosor de muro (m)

export function puntos(s) {
  const W = s.ancho, D = s.fondo, r = s.recorte;
  if (!r || !r.ancho || !r.fondo) return [[0, 0], [W, 0], [W, D], [0, D]];
  const a = Math.min(r.ancho, W - 50), b = Math.min(r.fondo, D - 50);
  return [
    [[a, 0], [W, 0], [W, D], [0, D], [0, b], [a, b]], [[0, 0], [W - a, 0], [W - a, b], [W, b], [W, D], [0, D]],
    [[0, 0], [W, 0], [W, D - b], [W - a, D - b], [W - a, D], [0, D]], [[0, 0], [W, 0], [W, D], [a, D], [a, D - b], [0, D - b]],
  ][r.esquina ?? 1];
}
// Paredes: A, B, C... en sentido horario vistas desde arriba. Normal hacia dentro.
export function paredes(s) {
  const p = puntos(s), n = p.length;
  return p.map((a, i) => {
    const b = p[(i + 1) % n], c = p[(i + 2) % n], z = p[(i + n - 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, giro = (o, q, r) => (q[0] - o[0]) * (r[1] - q[1]) - (q[1] - o[1]) * (r[0] - q[0]);
    return { i, letra: 'ABCDEFGH'[i], a, b, L, dx, dz, nx: -dz, nz: dx, rot: Math.atan2(-dz, dx), convIni: giro(z, a, b) > 0, convFin: giro(a, b, c) > 0 };
  });
}
export function dentro(s, x, z) {
  const p = puntos(s); let ok = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) ok = !ok;
  return ok;
}
// Pilares y vigas: cajas pegadas a una pared, con la misma forma de huella que un mueble
export function salientes(s) { const ps = paredes(s); return (s.salientes ?? []).filter(x => ps[x.pared]).map(x => { const w = ps[x.pared], t = x.pos + x.ancho / 2; return { x: w.a[0] + w.dx * t + w.nx * x.fondo / 2, z: w.a[1] + w.dz * t + w.nz * x.fondo / 2, w: x.ancho, d: x.fondo, h: x.alto, y: x.y ?? 0, rot: w.rot * 180 / Math.PI, letra: w.letra, nombre: (x.y ?? 0) > 100 ? 'Viga' : 'Pilar' }; }); }
export const SUELOS = { parquet: 'Parquet', baldosa: 'Baldosa', hormigon: 'Microcemento' };

export function construirSala(s) {
  const g = new THREE.Group(); g.name = 'sala';
  const H = s.alto / 100, pts = puntos(s), forma = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] / 100, p[1] / 100)));
  const plano = (m, y, arriba) => {
    const f = new THREE.ShapeGeometry(forma).toNonIndexed(); f.rotateX(Math.PI / 2); f.translate(0, y, 0);
    if (arriba) { const p = f.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), y, p.getZ(i + 1)); p.setXYZ(i + 1, a[0], y, a[1]); } }
    f.computeVertexNormals(); const o = malla(uvMetros(f, s.vetaSuelo === 'z' ? 'z' : 'x'), m); return o;
  };
  const suelo = plano(mat(s.sueloTipo ?? 'parquet', s.colorSuelo), 0, true); suelo.name = 'suelo'; g.add(suelo);
  const techo = plano(mat('yeso', s.colorTecho ?? '#f6f5f2'), H, false); techo.name = 'techo'; techo.castShadow = true; techo.material.shadowSide = THREE.DoubleSide; /* si no, el sol atraviesa el techo */ g.add(techo);
  const portales = [];
  for (const x of salientes(s)) { const m = caja(x.w / 100, x.h / 100, x.d / 100, mat('yeso', s.colorPared), x.x / 100, x.y / 100, x.z / 100, { r: .002, seg: 1 }); const c = new THREE.Group(); c.name = 'saliente_' + x.letra; c.add(m); m.position.set(0, x.h / 200, 0); c.position.set(x.x / 100, x.y / 100, x.z / 100); c.rotation.y = x.rot * Math.PI / 180; if (x.y < 1) { const z = caja(x.w / 100 + .026, .08, x.d / 100 + .013, mat('lacado', s.colorRodapie ?? '#f1efea'), 0, 0, .0065); c.add(z); } g.add(c); }
  for (const w of paredes(s)) {
    const L = w.L / 100, gr = new THREE.Group(); gr.name = 'pared' + w.letra; gr.position.set(w.a[0] / 100, 0, w.a[1] / 100); gr.rotation.y = w.rot; gr.userData = { pared: w };
    const x0 = w.convIni ? -G : 0, x1 = w.convFin ? L + G : L, sh = new THREE.Shape(); sh.moveTo(x0, 0); sh.lineTo(x1, 0); sh.lineTo(x1, H); sh.lineTo(x0, H); sh.closePath();
    const hs = s.huecos.filter(h => h.pared === w.i).map(h => ({ ...h, x: h.pos / 100, w: h.ancho / 100, h: Math.min(h.alto / 100, H - .02 - (h.tipo === 'puerta' ? 0 : h.alfeizar / 100)), y: h.tipo === 'puerta' ? .001 : h.alfeizar / 100 }));
    for (const h of hs) { const q = new THREE.Path(); q.moveTo(h.x, h.y); q.lineTo(h.x, h.y + h.h); q.lineTo(h.x + h.w, h.y + h.h); q.lineTo(h.x + h.w, h.y); q.closePath(); sh.holes.push(q); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: G, bevelEnabled: false }); geo.translate(0, 0, -G);
    gr.add(malla(uvMetros(geo), mat('yeso', s.paredAcento === w.i ? s.colorAcento : s.colorPared)));
    // rodapié
    let c = 0; const zoc = mat('lacado', s.colorRodapie ?? '#f1efea');
    for (const h of [...hs.filter(h => h.tipo === 'puerta').sort((a, b) => a.x - b.x), { x: L, w: 0 }]) { const l = h.x - c; if (l > .02) gr.add(caja(l, .08, .013, zoc, c + l / 2, 0, .0066)); c = h.x + h.w; }
    for (const h of hs) h.tipo === 'puerta' ? puerta(gr, h) : (ventana(gr, h), portales.push({ pared: gr.name, x: w.a[0] / 100 + w.dx * (h.x + h.w / 2) - w.nx * .1, y: h.y + h.h / 2, z: w.a[1] / 100 + w.dz * (h.x + h.w / 2) - w.nz * .1, w: h.w, h: h.h, nx: w.nx, nz: w.nz }));
    g.add(gr);
  }
  g.userData = { portales }; return g;
}
function puerta(gr, h) {
  const m = mat('lacado', h.color ?? '#efede7'), me = mat('metal', '#b9b6af'), cx = h.x + h.w / 2;
  gr.add(caja(.07, h.h + .07, .016, m, h.x - .03, 0, .008), caja(.07, h.h + .07, .016, m, h.x + h.w + .03, 0, .008), caja(h.w - .012, .07, .016, m, cx, h.h, .008));
  gr.add(caja(h.w - .01, h.h - .01, .038, m, cx, .004, -.022));
  [[.12, h.h * .42], [h.h * .54, h.h * .37]].forEach(([y, a]) => gr.add(caja(h.w * .68, a, .006, m, cx, y, -.001, { r: .0028 })));
  const lx = h.bisagra === 'der' ? h.x + .07 : h.x + h.w - .07, d = h.bisagra === 'der' ? 1 : -1;
  const roseta = cilindro(.025, .025, .008, me, lx, 1.0, .003); roseta.rotation.x = Math.PI / 2; gr.add(roseta, caja(.12, .018, .016, me, lx + d * .045, 1.0, .042, { r: .007 }), caja(.016, .016, .04, me, lx, 1.0, .02));
}
function ventana(gr, h) {
  const m = mat('lacado', h.color ?? '#f4f3f0'), cx = h.x + h.w / 2, z = -.075, t = .05, n = h.w > .85 ? 2 : 1;
  gr.add(caja(h.w, t, .06, m, cx, h.y, z), caja(h.w, t, .06, m, cx, h.y + h.h - t, z), caja(t, h.h - 2 * t, .06, m, h.x + t / 2, h.y + t, z), caja(t, h.h - 2 * t, .06, m, h.x + h.w - t / 2, h.y + t, z));
  for (let i = 0; i < n; i++) {
    const w = (h.w - 2 * t) / n, x = h.x + t + w * (i + .5), hh = h.h - 2 * t, q = .055, zz = z + .012;
    gr.add(caja(w - .002, q, .05, m, x, h.y + t, zz), caja(w - .002, q, .05, m, x, h.y + t + hh - q, zz), caja(q - .001, hh - 2 * q, .05, m, x - w / 2 + q / 2, h.y + t + q, zz), caja(q - .001, hh - 2 * q, .05, m, x + w / 2 - q / 2, h.y + t + q, zz));
    const v = malla(new THREE.PlaneGeometry(w - 2 * q, hh - 2 * q), mat('vidrio'), x, h.y + h.h / 2, zz); v.castShadow = v.receiveShadow = false; v.name = 'vidrio'; gr.add(v);
  }
  gr.add(caja(h.w + .06, .025, .17, m, cx, h.y - .025, -.06));
  const me = mat('metal', '#c9c7c2'); gr.add(caja(.014, .11, .02, me, n === 2 ? cx + .03 : h.x + h.w - .08, h.y + h.h * .45, -.028, { r: .006 }));
  if (h.persiana > 0) { const a = h.h * h.persiana / 100, k = Math.ceil(a / .045), p = mat('lacado', '#e4e1da'); for (let i = 0; i < k; i++) gr.add(caja(h.w, .042, .012, p, cx, h.y + h.h - (i + 1) * .045, -.125, { r: .005 })); }
}
