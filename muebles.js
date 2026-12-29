// Catálogo paramétrico. Medidas en cm en los datos y en metros dentro de los constructores.
// Origen local: centro de la huella, en el suelo; el frente mira a +z y la espalda a -z.
import * as THREE from 'three';
import { mat, matLamina } from './materiales.js';
import { caja, cilindro, malla, tubo, barra, torno, cojin, escalarUV, uvMetros } from './geometria.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { crear, EXTRA } from './modelos.js';
import { azar, ruido, fbm } from './texturas.js';
import { piezasDe, altoUtil, esPropio } from './propios.js';

const n1 = ruido(101);
const LUZ = (g, x, y, z, W, radio, extra = {}) => (g.userData.luces ??= []).push({ x, y, z, W, radio, ...extra });
const patas = (g, w, d, h, m, r = .018, mx = .06) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => g.add(cilindro(r, r * .7, h, m, a * (w / 2 - mx), 0, b * (d / 2 - mx))));

function edredon(w, l, h, m, semilla) {
  // Manta con caída en los lados y los pies, y arrugas de verdad en la malla
  const nx = 120, nz = 120, cae = .27, W = w + 2 * cae, Lz = l + cae, g = new THREE.PlaneGeometry(W, Lz, nx, nz), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = Lz / 2 - p.getY(i), r = .055, q = Math.abs(a) - (w / 2 - r); let x = a, y = h, z = b;
    const caida = (e, R) => e <= 0 ? [e, 0] : e < R * 1.57 ? [R * Math.sin(e / R), -R * (1 - Math.cos(e / R))] : [R, -R - (e - R * 1.57)];
    const [ox, oy] = caida(q, r), [oz, ozy] = caida(b - (l - r), r);
    x = Math.sign(a) * (w / 2 - r + ox); y = h + Math.min(oy, ozy); z = l - r + oz;
    const u = i % (nx + 1) / nx, v = Math.floor(i / (nx + 1)) / nz;
    let f = 1 - Math.abs(2 * fbm(n1, u + semilla * .13, v + u * .35, 3, 4, 3) - 1); f = f ** 3;
    const g2 = fbm(n1, u, v, 7, 6, 3), bulto = f * .035 + g2 * .022;
    const pliegueX = q > 0 ? Math.sin(b * 17 + semilla) * .012 * Math.min(1, q / .15) : 0, pliegueZ = b > l ? Math.sin(a * 16) * .012 : 0;
    p.setXYZ(i, x + (q > 0 ? Math.sign(a) * (bulto * .5 + pliegueX + .012) : 0), Math.max(.05, y + (q > 0 || b > l ? 0 : bulto)), z + (b > l ? bulto * .5 + pliegueZ + .012 : 0));
    uv.setXY(i, a, b);
  }
  g.computeVertexNormals(); const o = malla(g, m); o.material.side = THREE.DoubleSide; return o;
}
function libros(g, ancho, y, z, prof, altoMax, semilla, lleno = .75) {
  const r = azar(semilla), col = ['#2d3440', '#8c4a33', '#d8cdb8', '#3f5548', '#b08a4e', '#20201f', '#6f7c8a', '#e9e4da', '#54332c']; let x = -ancho / 2 + .01;
  while (x < -ancho / 2 + ancho * lleno) { const w = .015 + r() * .028, h = Math.min(altoMax - .03, .17 + r() * .1), d = Math.min(prof - .03, .13 + r() * .06); if (x + w > ancho / 2) break;
    const c = col[Math.floor(r() * col.length)]; g.add(caja(w - .001, h, d, mat('papel', c), x + w / 2, y, z - prof / 2 + d / 2 + .02, { r: .0025 })); x += w; }
  return x;
}
function maceta(g, r, h, m, x = 0, y = 0, z = 0) {
  g.add(torno([[0, 0], [r * .72, 0], [r * .78, .01], [r, h - .01], [r, h], [r * .92, h], [r * .88, h - .03], [0, h - .03]], m, x, y, z));
  const t = malla(new THREE.CircleGeometry(r * .89, 24), mat('tierra', '#3a2b20'), x, y + h - .028, z); t.rotation.x = -Math.PI / 2; g.add(t);
}
function hoja(l, a, m, curva = .5) {
  const g = new THREE.PlaneGeometry(a, l, 6, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, Math.min(1, p.getY(i) / l + .5)), x = p.getX(i) / a * 2, w = Math.max(0, Math.sin(Math.PI * Math.min(1, t ** .75 * .97 + .03))) ** .8; p.setXYZ(i, x * w * a / 2, t * l * (1 - curva * t * .3), curva * l * t * t * .6 + Math.abs(x) * w * a * .14); }
  g.computeVertexNormals(); return malla(g, m);
}
const pantallaTela = (r1, r2, h, y) => { const o = malla(new THREE.CylinderGeometry(r1, r2, h, 40, 1, true), mat('pantallaLampara', '#f3e6cf'), 0, y + h / 2, 0); o.material.side = THREE.DoubleSide; o.castShadow = false; return o; };
const bombilla = (r, x, y, z, on) => { const o = malla(new THREE.SphereGeometry(r, 18, 12), on ? mat('emisivo', '#ffd9a8') : mat('ceramica', '#f5f2ea'), x, y, z); o.castShadow = false; return o; };

const C = {
  cama: { n: 'Cama', c: 'Descanso', w: 135, d: 198, h: 48, col: ['madera', 'textil', 'textil2'], frenteLibre: 60, f(g, o, w, d, h) {
    const m = mat('madera', o.color), t = mat('sabana', o.color2), b = h * .55; patas(g, w, d, .14, m, .026, .08);
    g.add(caja(w, .12, d, m, 0, .13, 0, { r: .008 }), caja(w, h + .48, .04, m, 0, .1, -d / 2 + .02, { r: .01, veta: 'x' }));
    const cw = w - .05, cl = d - .08, y0 = .25, ch = Math.max(.16, h - y0); g.add(caja(cw, ch, cl, mat('sabana', '#f3f0ea'), 0, y0, .02, { r: .05, seg: 5 }));
    const e = edredon(w + .012, cl * .70, y0 + ch + .004, t, 3); e.position.z = .055 + cl / 2 - cl * .70; g.add(e);
    const vuelta = caja(w + .035, .035, .26, mat('sabana', '#f3f0ea'), 0, y0 + ch + .022, .02 + cl / 2 - cl * .70 + .05, { r: .0165, seg: 5 }); g.add(vuelta);
    const N = w > 1.25 ? 2 : 1, pw = Math.min(.68, cw / N - .03); for (let i = 0; i < N; i++) { const a = cojin(pw, .17, .42, mat('sabana', '#f7f5f0'), (i - (N - 1) / 2) * (pw + .02), y0 + ch - .01, -d / 2 + .32); a.rotation.x = .32; a.position.y += .06; g.add(a); }
    const c = cojin(.44, .15, .44, mat('tela', o.color3), w * .1, y0 + ch + .1, -d / 2 + .52); c.rotation.set(1.0, .12, 0); g.add(c);
    const manta = edredon(w + .07, .5, y0 + ch + .04, mat('lana', o.color3), 8); manta.scale.z = .8; manta.position.z = d / 2 - .5; g.add(manta);
  } },
  mesita: { n: 'Mesita de noche', c: 'Descanso', w: 42, d: 36, h: 50, col: ['madera'], sup: o => o.h, f(g, o, w, d, h) {
    const m = mat('madera', o.color), a = h * .55; patas(g, w, d, h - a, m, .014, .04); g.add(caja(w, a, d - .02, m, 0, h - a, -.01, { r: .005, veta: 'x' }), caja(w - .02, a - .024, .018, m, 0, h - a + .012, d / 2 - .011, { veta: 'x' }), caja(.1, .01, .015, mat('metal', '#3a3835'), 0, h - a / 2, d / 2 + .004, { r: .004 }));
  } },
  escritorio: { n: 'Escritorio', c: 'Estudio', w: 140, d: 70, h: 74, col: ['madera', 'metal'], sup: o => o.h, frenteLibre: 80, f(g, o, w, d, h) {
    const m = mat('madera', o.color), k = mat('pintado', o.color2); g.add(caja(w, .028, d, m, 0, h - .028, 0, { r: .005 }));
    for (const s of [-1, 1]) { const x = s * (w / 2 - .1); g.add(caja(.04, h - .028, .04, k, x, 0, -d / 2 + .06), caja(.04, h - .028, .04, k, x, 0, d / 2 - .06), caja(.04, .04, d - .16, k, x, h - .068, 0), caja(.04, .04, d - .16, k, x, .03, 0)); }
    g.add(caja(w - .24, .04, .025, k, 0, h - .068, -d / 2 + .06), caja(w * .5, .07, .1, k, 0, h - .13, -d / 2 + .12));
    g.add(caja(Math.min(.8, w * .6), .003, .32, mat('cuero', '#26262a'), 0, h, d / 2 - .22, { r: .001 }), caja(.36, .018, .125, mat('plastico', '#1b1c1f'), -.06, h + .003, d / 2 - .22, { r: .006 }));
    const te = mat('plastico', '#34363b'); for (let i = 0; i < 4; i++) for (let j = 0; j < 14; j++) g.add(caja(.0215, .007, .0235, te, -.06 + (j - 6.5) * .0245, h + .02, d / 2 - .22 + (i - 1.5) * .027, { r: .002, seg: 1 }));
    g.add(cojin(.062, .036, .108, mat('plastico', '#222327'), .22, h + .003, d / 2 - .22));
  } },
  silla: { n: 'Silla de escritorio', c: 'Estudio', w: 62, d: 62, h: 100, col: ['textil', 'metal'], f(g, o, w, d, h) {
    const t = mat('tela', o.color), k = mat('plastico', '#1d1e20'), a = .47;
    for (let i = 0; i < 5; i++) { const q = i * Math.PI * .4 + .3, x = Math.sin(q) * w * .44, z = Math.cos(q) * w * .44; g.add(barra([0, .1, 0], [x, .07, z], .017, k)); const r = cilindro(.028, .028, .04, k, x, 0, z); r.rotation.z = Math.PI / 2; r.rotation.y = q; r.position.y = .028; g.add(r); }
    g.add(cilindro(.026, .032, .3, mat('metal', '#8b8d90'), 0, .09, 0), caja(.24, .03, .24, k, 0, a - .06, 0), cojin(w * .82, .1, d * .8, t, 0, a - .035, .02));
    const ge = uvMetros(new RoundedBoxGeometry(w * .74, h - .55, .06, 8, .029), 'x'), pe = ge.attributes.position; for (let i = 0; i < pe.count; i++) { const x = pe.getX(i), y = pe.getY(i); pe.setZ(i, pe.getZ(i) + x * x * .9 + .05 * Math.cos(y * 7)); pe.setX(i, x * (1 - .16 * Math.max(0, y / (h - .55) + .2) ** 2)); } ge.computeVertexNormals(); const e = malla(ge, t); e.rotation.x = -.13; e.position.set(0, a + .09 + (h - .55) / 2, -d * .42); g.add(e, barra([0, a - .04, -.1], [0, a + .22, -d * .42], .02, k));
    for (const s of [-1, 1]) g.add(caja(.055, .025, .25, k, s * w * .43, a + .19, .0, { r: .011 }), barra([s * w * .43, a + .19, -.02], [s * w * .3, a - .04, -.02], .012, k));
  } },
  monitor: { n: 'Monitor', c: 'Estudio', w: 61, d: 20, h: 48, col: ['metal'], encima: true, f(g, o, w, d, h) {
    const k = mat('plastico', o.color), a = w * .575; g.add(caja(w, a, .028, k, 0, h - a, 0, { r: .005 })); const p = malla(new THREE.PlaneGeometry(w - .016, a - .02), o.encendida === false ? mat('plastico', '#08090a') : mat('pantalla', '#0c0d10'), 0, h - a / 2 + .003, .0145); g.add(p);
    g.add(caja(.05, h - a * .5, .018, k, 0, .008, -.03), caja(.24, .01, d, k, 0, 0, -.01, { r: .004 })); if (o.encendida !== false) LUZ(g, 0, h - a / 2, .06, 1.4, .1, { color: '#dde6ff', foco: true });
  } },
  portatil: { n: 'Portátil', c: 'Estudio', w: 32, d: 23, h: 22, col: ['metal'], encima: true, f(g, o, w, d, h) {
    const k = mat('plastico', o.color); g.add(caja(w, .016, d, k, 0, 0, 0, { r: .006 }), caja(w * .86, .001, d * .42, mat('plastico', '#101113'), 0, .016, -.03), caja(.1, .001, .06, mat('plastico', '#2b2c30'), 0, .016, d / 2 - .045));
    const t = new THREE.Group(); t.add(caja(w, d * .95, .007, k, 0, 0, 0, { r: .003 })); const p = malla(new THREE.PlaneGeometry(w - .014, d * .95 - .024), o.encendida === false ? mat('plastico', '#08090a') : mat('pantalla', '#0c0d10'), 0, d * .475, .0042); t.add(p); t.position.set(0, .014, -d / 2 + .004); t.rotation.x = -.28; g.add(t);
  } },
  torre: { n: 'Torre de PC', c: 'Estudio', w: 21, d: 45, h: 46, col: ['metal'], f(g, o, w, d, h) { const k = mat('plastico', o.color); g.add(caja(w, h - .015, d, k, 0, .015, 0, { r: .006 }), caja(w - .03, h - .05, .004, mat('plastico', '#0c0c0e'), 0, .035, d / 2)); } },
  flexo: { n: 'Flexo', c: 'Luz', w: 18, d: 40, h: 48, col: ['metal'], encima: true, luz: true, f(g, o, w, d, h) {
    const k = mat('pintado', o.color); g.add(cilindro(.085, .09, .018, k, 0, 0, -d / 2 + .1), barra([0, .018, -.1], [0, h * .72, -.16], .008, k), barra([0, h * .72, -.16], [0, h, .06], .008, k));
    const c = torno([[.018, .1], [.03, .098], [.078, .0], [.073, .0], [.026, .09]], k, 0, h - .09, .08); c.rotation.x = -.35; c.material.side = THREE.DoubleSide; g.add(c, bombilla(.026, 0, h - .05, .095, o.encendida !== false)); if (o.encendida !== false) LUZ(g, 0, h - .1, .1, 9, .03, { abajo: true });
  } },
  armario: { n: 'Armario', c: 'Almacenaje', w: 150, d: 60, h: 210, col: ['madera'], alto: true, frenteLibre: 70, f(g, o, w, d, h) {
    const m = mat(o.acabado ?? 'madera', o.color), n = Math.max(1, Math.round(w / .5)), pw = w / n; g.add(caja(w, h - .06, d - .022, m, 0, .06, -.011, { veta: 'y' }), caja(w - .04, .06, d - .08, mat('lacado', '#1b1b1b'), 0, 0, -.02));
    for (let i = 0; i < n; i++) { const x = -w / 2 + pw * (i + .5), s = i % 2 ? -1 : 1; g.add(caja(pw - .004, h - .066, .02, m, x, .063, d / 2 - .01, { veta: 'y' }), caja(.01, .22, .022, mat('metal', '#3b3936'), x + s * (pw / 2 - .035), h * .46, d / 2 + .01, { r: .004 })); }
  } },
  comoda: { n: 'Cómoda', c: 'Almacenaje', w: 80, d: 45, h: 80, col: ['madera'], sup: o => o.h, frenteLibre: 70, f(g, o, w, d, h) {
    const m = mat('madera', o.color), n = 4, a = (h - .14) / n; patas(g, w, d, .12, m, .018, .05); g.add(caja(w, h - .12, d - .02, m, 0, .12, -.01, { veta: 'x' })); for (let i = 0; i < n; i++) g.add(caja(w - .012, a - .006, .019, m, 0, .13 + i * a, d / 2 - .0095, { veta: 'x' }), caja(.13, .009, .02, mat('metal', '#3b3936'), 0, .13 + i * a + a * .72, d / 2 + .008, { r: .004 }));
  } },
  estanteria: { n: 'Estantería', c: 'Almacenaje', w: 80, d: 28, h: 180, col: ['madera'], alto: true, frenteLibre: 50, f(g, o, w, d, h) {
    const m = mat('madera', o.color), n = Math.max(2, Math.round(h / .36)), a = (h - .02) / n; g.add(caja(.02, h, d, m, -w / 2 + .01, 0, 0), caja(.02, h, d, m, w / 2 - .01, 0, 0), caja(w - .04, h - .02, .006, m, 0, .01, -d / 2 + .004));
    for (let i = 0; i <= n; i++) g.add(caja(w - .04, .02, d - .01, m, 0, i * a, .003)); for (let i = 0; i < n; i++) { const y = i * a + .02; if (i === 0) { for (const s of [-1, 1]) g.add(caja(w / 2 - .05, a * .75, d - .05, mat('tela', '#8b8172'), s * w / 4, y, .01, { r: .012 })); } else { const x = libros(g, w - .05, y, 0, d, a - .02, i * 7 + 1, i % 2 ? .72 : .45); if (i % 2 === 0) maceta(g, .05, .1, mat('ceramica', '#d9d2c5'), w / 2 - .11, y, 0); } }
  } },
  cesto: { n: 'Cesto', c: 'Almacenaje', w: 38, d: 38, h: 42, col: ['textil'], f(g, o, w, d, h) { const m = mat('lana', o.color); m.side = THREE.DoubleSide; g.add(torno([[0, 0], [w * .42, 0], [w * .5, h * .45], [w * .46, h], [w * .43, h], [w * .46, h * .45], [w * .39, .02], [0, .02]], m)); } },
  balda: { n: 'Balda de pared', c: 'Pared', w: 90, d: 22, h: 26, y: 150, col: ['madera'], pared: true, f(g, o, w, d, h) { g.add(caja(w, .028, d, mat('madera', o.color), 0, 0, 0, { r: .004 })); libros(g, w - .06, .028, 0, d, h, 13, .45); maceta(g, .045, .09, mat('ceramica', '#cfc6b6'), w * .32, .028, 0); for (let i = 0; i < 9; i++) { const q = hoja(.1, .035, mat('hoja', '#54744a'), .9); q.position.set(w * .32, .1, 0); q.rotation.y = i * .7; g.add(q); } } },
  tablero_perforado: { n: 'Tablero perforado', c: 'Pared', w: 76, d: 4, h: 56, y: 110, col: ['metal'], pared: true, f(g, o, w, d, h) {
    const m = mat('pintado', o.color); g.add(caja(w, h, .008, m, 0, 0, -d / 2 + .018, { r: .003 })); const nx = Math.floor(w / .04), ny = Math.floor(h / .04), i = new THREE.InstancedMesh(new THREE.CircleGeometry(.0045, 8), mat('plastico', '#0a0a0a'), nx * ny), q = new THREE.Matrix4(); let k = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) i.setMatrixAt(k++, q.makeTranslation((a - (nx - 1) / 2) * .04, (b + .5) * h / ny, -d / 2 + .0223)); g.add(i);
    g.add(caja(.26, .012, .1, m, -w * .2, h * .3, .045), cilindro(.032, .032, .1, mat('ceramica', '#d8d3c8'), -w * .25, h * .3 + .012, .045)); const c = malla(new THREE.TorusGeometry(.075, .012, 12, 32, 4.2), mat('cuero', '#1c1c1e'), w * .24, h * .56, .03); c.rotation.z = -.53; g.add(c, caja(.012, .012, .05, m, w * .24, h * .56 + .06, .01)); for (const s of [-1, 1]) g.add(cojin(.045, .08, .07, mat('cuero', '#1c1c1e'), w * .24 + s * .07, h * .56 - .08, .03));
  } },
  panel_lamas: { n: 'Panel de lamas', c: 'Pared', w: 120, d: 3, h: 250, y: 0, col: ['madera'], pared: true, f(g, o, w, d, h) { g.add(caja(w, h, .009, mat('tela', '#1c1b1a'), 0, 0, -d / 2 + .0046)); const n = Math.floor(w / .04), m = mat('madera', o.color); for (let i = 0; i < n; i++) g.add(caja(.027, h, .013, m, -w / 2 + (i + .5) * w / n, 0, -d / 2 + .0155, { r: .001, seg: 1 })); } },
  cuadro: { n: 'Cuadro', c: 'Pared', w: 50, d: 3, h: 70, y: 115, col: ['madera', 'textil', 'textil2'], pared: true, f(g, o, w, d, h) { const m = mat('madera', o.color), t = .018; g.add(caja(w, t, d, m, 0, 0, 0), caja(w, t, d, m, 0, h - t, 0), caja(t, h, d, m, -w / 2 + t / 2, 0, 0), caja(t, h, d, m, w / 2 - t / 2, 0, 0)); g.add(caja(w - .03, h - .03, .006, mat('papel', '#f4f1ea'), 0, .015, -.004, { r: .001 })); const e = Math.min(.8, 1); g.add(malla(new THREE.PlaneGeometry(w * e, h * e), matLamina(o.lamina ?? 0, [o.color2, o.color3, '#c98a5a', '#39424e']), 0, h / 2, .0002)); } },
  espejo: { n: 'Espejo', c: 'Pared', w: 50, d: 3, h: 150, y: 25, col: ['madera'], pared: true, f(g, o, w, d, h) { g.add(caja(w, h, d - .004, mat('madera', o.color), 0, 0, -.002, { r: .008 }), malla(new THREE.PlaneGeometry(w - .04, h - .04), mat('espejo'), 0, h / 2, d / 2 - .001)); } },
  cortina: { n: 'Cortinas', c: 'Pared', w: 200, d: 12, h: 235, y: 3, col: ['textil'], pared: true, f(g, o, w, d, h) {
    const k = mat('metal', '#3a3835'); const b = barra([-w / 2 - .06, h, 0], [w / 2 + .06, h, 0], .011, k); g.add(b);
    const paño = (x0, x1, m, z, amp, ond) => { const l = x1 - x0, q = new THREE.PlaneGeometry(l, h - .02, Math.ceil(l * 110), 14), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / h + .5, A = amp * (.75 + .35 * (1 - y)); p.setX(i, x + Math.sin(x * 9 + y * 2) * .006 + x0 + l / 2); p.setZ(i, z + Math.sin(x * ond + Math.sin(y * 3 + x * 3) * .25) * A); p.setY(i, p.getY(i) + h / 2); uv.setXY(i, x * 1.7, y * h); } q.computeVertexNormals(); const s = malla(q, m); g.add(s); return s; };
    const m = mat('tela', o.color); m.side = THREE.DoubleSide; const ab = (o.abierta ?? 70) / 100, a = w / 2 * (1 - ab * .68); paño(-w / 2, -w / 2 + a, m, .012, .026, 62); paño(w / 2 - a, w / 2, m, .012, .026, 62); if (o.visillo !== false) paño(-w / 2 + .02, w / 2 - .02, mat('visillo', '#faf8f3'), -.032, .011, 48).castShadow = false;
  } },
  radiador: { n: 'Radiador', c: 'Pared', w: 90, d: 10, h: 58, y: 12, col: ['metal'], pared: true, f(g, o, w, d, h) { const m = mat('pintado', o.color), n = Math.round(w / .08); for (let i = 0; i < n; i++) g.add(caja(w / n - .006, h, d - .02, m, -w / 2 + (i + .5) * w / n, 0, .01, { r: .012, seg: 3 })); g.add(caja(w - .02, .04, .04, m, 0, .03, 0), caja(w - .02, .04, .04, m, 0, h - .07, 0)); } },
  lampara_techo: { n: 'Lámpara de techo', c: 'Luz', w: 45, d: 45, h: 40, col: ['textil'], techo: true, luz: true, f(g, o, w, d, h) { const k = mat('pintado', '#2a2927'); g.add(cilindro(.05, .05, .025, k, 0, h - .025, 0), barra([0, h, 0], [0, w * .3, 0], .003, k)); const s = malla(new THREE.SphereGeometry(w / 2, 40, 20, 0, 7, 0, Math.PI * .5), mat('pantallaLampara', o.color), 0, 0, 0); s.scale.y = .62; s.material.side = THREE.DoubleSide; s.castShadow = false; g.add(s, bombilla(.04, 0, .06, 0, o.encendida !== false)); if (o.encendida !== false) LUZ(g, 0, .05, 0, 38, .06); } },
  lampara_pie: { n: 'Lámpara de pie', c: 'Luz', w: 38, d: 38, h: 155, col: ['metal'], luz: true, f(g, o, w, d, h) { const k = mat('pintado', o.color); g.add(cilindro(.13, .135, .02, k), cilindro(.01, .01, h - .1, k, 0, .02, 0), pantallaTela(w * .36, w * .5, .26, h - .26), bombilla(.032, 0, h - .13, 0, o.encendida !== false)); if (o.encendida !== false) LUZ(g, 0, h - .13, 0, 16, .05); } },
  lampara_mesa: { n: 'Lámpara de mesa', c: 'Luz', w: 24, d: 24, h: 38, col: ['ceramica'], encima: true, luz: true, f(g, o, w, d, h) { g.add(torno([[0, 0], [w * .24, 0], [w * .34, h * .16], [w * .3, h * .34], [w * .08, h * .47], [w * .06, h * .52], [0, h * .52]], mat('ceramica', o.color)), pantallaTela(w * .36, w * .5, h * .45, h * .55), bombilla(.022, 0, h * .74, 0, o.encendida !== false)); if (o.encendida !== false) LUZ(g, 0, h * .74, 0, 8, .04); } },
  tira_led: { n: 'Tira LED', c: 'Luz', w: 130, d: 2, h: 2, y: 100, col: [], pared: true, luz: true, f(g, o, w, d, h) { const on = o.encendida !== false; g.add(caja(w, .008, .012, on ? mat('emisivo', o.color ?? '#ffc58a') : mat('plastico', '#eeeeee'), 0, 0, -d / 2 + .007, { r: .003 })); if (on) LUZ(g, 0, .004, .02, 9 * w, .02, { tira: w, color: o.color ?? '#ffc58a' }); } },
  alfombra: { n: 'Alfombra', c: 'Textil', w: 160, d: 230, h: 1.6, col: ['textil2'], plano: true, f(g, o, w, d, h) { g.add(caja(w, h, d, mat('lana', o.color), 0, 0, 0, { r: .006, seg: 3 })); const f = mat('lana', '#d9cfbd'), n = Math.round(w / .022), i = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0028, .002, .05, 5), f, n * 2), q = new THREE.Matrix4(), r = azar(3), e = new THREE.Matrix4(); for (let k = 0; k < n * 2; k++) { const s = k < n ? 1 : -1; e.makeRotationFromEuler(new THREE.Euler(Math.PI / 2, 0, (r() - .5) * .5)); q.makeTranslation(-w / 2 + .012 + (k % n) * .022, .004, s * (d / 2 + .022)).multiply(e); i.setMatrixAt(k, q); } g.add(i); } },
  puff: { n: 'Puf', c: 'Asientos', w: 55, d: 55, h: 40, col: ['textil2'], f(g, o, w, d, h) { const m = mat('lana', o.color); g.add(cojin(w, h, d, m), malla(new THREE.CircleGeometry(.02, 12), m, 0, h, 0)); } },
  butaca: { n: 'Butaca', c: 'Asientos', w: 72, d: 76, h: 82, col: ['textil', 'madera'], frenteLibre: 45, f(g, o, w, d, h) { const t = mat('tela', o.color), m = mat('madera', o.color2); patas(g, w, d, .2, m, .018, .09); g.add(caja(w - .16, .12, d - .1, t, 0, .2, .02, { r: .04, seg: 4 }), cojin(w - .2, .17, d - .2, t, 0, .29, .06)); const e = cojin(w - .12, .19, h - .3, t); e.rotation.x = Math.PI / 2 - .2; e.position.set(0, h - .27, -d / 2 + .16); g.add(e); for (const s of [-1, 1]) g.add(caja(.1, .36, d - .12, t, s * (w / 2 - .06), .2, .02, { r: .045, seg: 5 })); } },
  banco: { n: 'Banco', c: 'Asientos', w: 110, d: 38, h: 46, col: ['madera', 'textil'], f(g, o, w, d, h) { const m = mat('madera', o.color); patas(g, w, d, h - .1, m, .02, .07); g.add(caja(w, .035, d, m, 0, h - .1, 0), caja(w - .02, .065, d - .02, mat('tela', o.color2), 0, h - .065, 0, { r: .028, seg: 4 })); } },
  planta: { n: 'Planta', c: 'Verde', w: 50, d: 50, h: 110, col: ['ceramica'], f(g, o, w, d, h) {
    const peq = h < .5, r = Math.min(.17, w * .3), H = Math.min(.32, h * .32), rr = azar(21); maceta(g, r, H, mat('ceramica', o.color)); const verdes = ['#3f6a3c', '#4d7a45', '#355a38'].map(c => mat('hoja', c)), n = peq ? 16 : 24;
    for (let i = 0; i < n; i++) { const t = i / n, q = i * 2.4, a = h * (.34 + .52 * t), al = w * (.12 + .1 * rr()), x = Math.sin(q) * al, z = Math.cos(q) * al, L = h * (.2 + .1 * rr()); g.add(tubo([[0, H - .04, 0], [x * .35, H + (a - H) * .6, z * .35], [x, a, z]], peq ? .0022 : .0042, mat('hoja', '#5b7a45'), 10)); const e = hoja(L, L * .55, verdes[i % 3], .8); e.position.set(x, a, z); e.rotation.set(.55 + rr() * .5 - t * .3, q, 0, 'YXZ'); g.add(e); }
  } },
};
Object.assign(C, EXTRA);
const MODELOS = crear({ LUZ, edredon, bombilla, pantallaTela, libros, maceta });
// Muebles propios: se dibujan pieza a pieza. Tres tipos, según dónde van, para que valgan las reglas de suelo, pared y apoyo de los demás
function porPiezas(g, o, w, d) {
  for (const q of piezasDe(o)) {
    const [x, y, z, W, H, D] = [q.x, q.y, q.z, q.w, q.h, q.d].map(v => v / 100), m = mat(q.m, q.c === 1 ? o.color : q.c === 2 ? o.color2 ?? o.color : q.c), X = x + W / 2 - w / 2, Z = z + D / 2 - d / 2;
    if (q.f === 'cojin') { g.add(cojin(W, H, D, m, X, y, Z)); continue; } if (q.f === 'caja') { g.add(caja(W, H, D, m, X, y, Z, { r: q.m === 'tela' ? .02 : .003 })); continue; }
    const c = new THREE.CylinderGeometry(.5, .5, 1, 40); if (q.e === 'x') c.rotateZ(Math.PI / 2); if (q.e === 'z') c.rotateX(Math.PI / 2); c.scale(W, H, D); g.add(malla(c, m, X, y + H / 2, Z));
  }
}
const mio = extra => ({ n: 'Mueble propio', c: 'Propios', oculto: true, w: 60, d: 40, h: 60, col: ['madera', 'metal'], f: porPiezas, ...extra });
C.propio = mio({ sup: altoUtil }); C.propio_pared = mio({ pared: true, y: 100 }); C.propio_encima = mio({ encima: true });
export const CATALOGO = C;
export const CATEGORIAS = [...new Set(Object.values(C).filter(c => !c.oculto).map(c => c.c))];
const BASE = { madera: '#b98d5f', textil: '#7d8790', textil2: '#c9b79c', metal: '#26272a', ceramica: '#d8cfc0' };
export const COLOR_BASE = BASE;

let serie = 0;
export function nuevo(tipo, extra = {}) {
  const c = C[tipo], o = { id: Date.now().toString(36) + (serie++).toString(36), tipo, nombre: c.n, x: 0, z: 0, rot: 0, w: c.w, d: c.d, h: c.h, y: c.y ?? 0 };
  c.col.forEach((k, i) => o['color' + (i ? i + 1 : '')] = BASE[k]); if (tipo === 'tira_led') o.color = '#ffc58a'; if (tipo === 'radiador') o.color = '#f0eee9'; if (tipo === 'lampara_techo') o.color = '#efe6d6';
  return Object.assign(o, extra);
}
export function pintar(o, paleta) { pintarBase(o, paleta); if (o.tipo === 'tablero_perforado' && o.color !== '#b8936a') o.color = '#f1efea'; return o; } // el SKÅDIS solo se vende en madera o blanco
function pintarBase(o, paleta) { // aplica la paleta de un estilo
  if (['radiador', 'tira_led', 'lampara_techo'].includes(o.tipo) || esPropio(o)) return o;
  C[o.tipo].col.forEach((k, i) => { if (paleta[k]) o['color' + (i ? i + 1 : '')] = paleta[k]; }); return o;
}
export function construirMueble(o) {
  const g = new THREE.Group(); (MODELOS[o.tipo + ':' + o.modelo] ?? C[o.tipo].f)(g, o, o.w / 100, o.d / 100, o.h / 100); g.name = 'mueble_' + o.id; g.userData.id = o.id; colocar(g, o); return g;
}
export function colocar(g, o) { g.position.set(o.x / 100, o.y / 100, o.z / 100); g.rotation.y = o.rot * Math.PI / 180; }
export function esquinas(o, m = 0) { // huella orientada en planta (cm)
  const a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = o.w / 2 + m, d = o.d / 2 + m;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [o.x + x * c + z * s, o.z - x * s + z * c]);
}
