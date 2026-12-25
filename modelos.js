// Variantes de mueble (campo "modelo"): se comportan igual que su tipo, pero con otra forma.
// Variantes con más detalle de algunos muebles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat } from './materiales.js';
import { caja, cilindro, malla, tubo, barra, torno, cojin, uvMetros } from './geometria.js';

export const NOMBRES = { cama: { '': 'Con patas', canape: 'Canapé y cabecero tapizado' }, escritorio: { '': 'Patas de metal', cajoneras: 'Tablero sobre cajoneras' }, silla: { '': 'Giratoria', brazos: 'Respaldo alto, brazos curvos' }, armario: { '': 'Exento', empotrado: 'Empotrado corredero' }, lampara_techo: { '': 'Campana', ventilador: 'Ventilador con luz' }, cortina: { '': 'Cortinas', estor: 'Estor plegable' }, mesita: { '': 'Con patas', lisa: 'Lisa con cajones' }, lampara_mesa: { '': 'Cerámica', metal: 'Pie metálico' }, flexo: { '': 'Clásico', led: 'Brazo LED' }, cesto: { '': 'Textil', rejilla: 'Papelera' }, espejo: { '': 'Plano', bufanda: 'Con bufanda' }, estanteria: { '': 'Con trasera y cajas', baggebo: 'IKEA BAGGEBO', kallax: 'KALLAX baja con vinilos', kallaxalta: 'KALLAX alta con vinilos' }, puff: { '': 'Cuadrado', pera: 'Pera grande' } };

export const crear = ({ LUZ, edredon, bombilla, pantallaTela, libros, maceta }) => ({
  // KALLAX de dos huecos con discos de canto y un tocadiscos encima
  'estanteria:kallax'(g, o, w, d, h) {
    const m = mat('madera', o.color), t = .038, u = (w - 2 * t - .016) / 2, C = ['#1d1d20', '#8c3b2e', '#d9cfba', '#3d5a50', '#c98b3c', '#2f3f57', '#efe9dd', '#5a4a3c'];
    g.add(caja(w, t, d, m, 0, 0, 0, { r: .002 }), caja(w, t, d, m, 0, h - t, 0, { r: .002 }));
    for (const s of [-1, 1]) g.add(caja(t, h - 2 * t, d, m, s * (w / 2 - t / 2), t, 0, { r: .002 }));
    g.add(caja(.016, h - 2 * t, d - .002, m, 0, t, 0, { r: .001 }));
    for (const s of [-1, 1]) for (let i = 0; i < (s < 0 ? 44 : 30); i++) { const gr = .0055, x = s * (.008 + u / 2) - u / 2 + .012 + i * .0068, v = caja(gr, .315, .315, mat('papel', C[(i * 5 + (i >> 2) + (s > 0 ? 3 : 0)) % C.length]), x, t, .02 - ((i * 7) % 5) * .002, { r: .0004, seg: 1 }); g.add(v); }
    const k = mat('pintado', '#1b1b1d'), z0 = h; g.add(caja(.42, .06, .34, mat('madera', '#7a5a3c'), -.12, z0, 0, { r: .006 }), caja(.4, .008, .32, k, -.12, z0 + .06, 0, { r: .003 }), cilindro(.15, .15, .014, mat('metal', '#b9b9bc'), -.16, z0 + .068, 0), cilindro(.146, .146, .004, mat('plastico', '#0d0d0f'), -.16, z0 + .082, 0), cilindro(.048, .048, .0045, mat('papel', '#c8662a'), -.16, z0 + .0822, 0), cilindro(.016, .02, .04, mat('metal', '#b9b9bc'), .045, z0 + .068, -.11), barra([.045, z0 + .104, -.11], [-.03, z0 + .092, .07], .004, mat('metal', '#cfcfd2')));
  },
  // KALLAX 42x147: cuatro huecos, los dos de abajo con discos
  'estanteria:kallaxalta'(g, o, w, d, h) {
    const m = mat('lacado', o.color), t = .038, f = .016, u = (h - 2 * t - 3 * f) / 4, iw = w - 2 * t, C = ['#1d1d20', '#8c3b2e', '#d9cfba', '#3d5a50', '#c98b3c', '#2f3f57', '#efe9dd', '#5a4a3c'];
    g.add(caja(w, t, d, m, 0, 0, 0, { r: .002 }), caja(w, t, d, m, 0, h - t, 0, { r: .002 }));
    for (const q of [-1, 1]) g.add(caja(t, h - 2 * t, d, m, q * (w / 2 - t / 2), t, 0, { r: .002 }));
    for (let i = 1; i < 4; i++) g.add(caja(iw, f, d - .002, m, 0, t + i * u + (i - 1) * f, 0, { r: .001 }));
    for (const [k, n] of [[0, 46], [1, 34]]) for (let i = 0; i < n; i++) g.add(caja(.0055, .315, .315, mat('papel', C[(i * 5 + (i >> 2) + k * 3) % C.length]), -iw / 2 + .01 + i * .0068, t + k * (u + f), .02 - ((i * 7) % 5) * .002, { r: .0004, seg: 1 }));
    libros(g, iw - .02, t + 2 * (u + f), .04, .25, .27, 22, .6);
    maceta(g, .06, .12, mat('ceramica', '#d9d2c5'), .04, t + 3 * (u + f), .04);
  },
  'puff:pera'(g, o, w, d, h) {
    const R = w / 2, P = [[0, 0], [.62, 0], [.88, .05], [1, .16], [.99, .3], [.9, .46], [.74, .62], [.54, .77], [.36, .89], [.2, .97], [.08, 1], [0, 1]].map(([a, b]) => new THREE.Vector2(a * R, b * h)), q = new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(48), 72), a = q.attributes.position;
    for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const f = y / h, an = Math.atan2(z, x), pl = 1 + .018 * Math.sin(an * 6 + f * 3) + .012 * Math.sin(an * 13 - f * 9); x *= pl; z *= pl; const asiento = Math.exp(-(((x) / (R * .55)) ** 2 + ((z - R * .42) / (R * .5)) ** 2)); y -= asiento * h * .3 * Math.min(1, f * 2.2); z -= f * f * R * .28; a.setXYZ(i, x, Math.max(0, y), z * d / w); }
    q.computeVertexNormals(); const e = malla(q, mat('tela', o.color)); e.material.side = THREE.DoubleSide; g.add(e);
  },
  // Cotas de la ficha de IKEA: laterales hasta el suelo que asoman 8 cm arriba, 5 baldas y 14 cm libres abajo
  'estanteria:baggebo'(g, o, w, d, h) {
    const m = mat('lacado', o.color), k = h / 1.6, t = .016, Y = [.14, .461, .782, 1.143, 1.504].map(y => y * k);
    for (const s of [-1, 1]) g.add(caja(.015, h, d, m, s * (w / 2 - .0075), 0, 0, { r: .001 }));
    for (const y of Y) g.add(caja(w - .03, t, d - .004, m, 0, y, .002, { r: .001 }));
    g.add(caja(w - .03, Y[4] - Y[0], .003, m, 0, Y[0], -d / 2 + .002, { r: .0005, seg: 1 }));
    libros(g, w - .05, Y[0] + t, 0, d, .3 * k, 8, .8); libros(g, w - .05, Y[1] + t, 0, d, .3 * k, 22, .6); libros(g, w - .05, Y[2] + t, 0, d, .33 * k, 15, .4);
    maceta(g, .05, .1, mat('ceramica', '#d9d2c5'), w / 2 - .12, Y[3] + t, 0);
  },
  'cama:canape'(g, o, w, d, h) {
    const blanco = mat('sabana', '#f4f3f0'), base = .33, ch = Math.max(.16, h - base), L = d - .07, y1 = base + ch;
    g.add(caja(w, base - .02, L, mat('lacado', o.color), 0, .02, .035, { r: .006 }), caja(w, ch, L, mat('sabana', '#cdbfb6'), 0, base, .035, { r: .05, seg: 5 }));
    const cab = mat('polipiel', '#efeeea'), cw = w + .11, y0 = .56, ct = 1.08; // cabecero: dos paños con botones
    g.add(caja(cw, (ct - y0) * .56, .065, cab, 0, y0 + (ct - y0) * .44, -d / 2 + .034, { r: .02, seg: 5 }), caja(cw, (ct - y0) * .435, .065, cab, 0, y0, -d / 2 + .034, { r: .02, seg: 5 }));
    for (const s of [-1, 1]) g.add(malla(new THREE.SphereGeometry(.012, 14, 10), cab, s * cw * .17, y0 + (ct - y0) * .44, -d / 2 + .067));
    const e = edredon(w + .03, L * .86, y1 + .01, mat('sabana', o.color2), 5); e.position.z = .035 + L / 2 - L * .86 + .02; g.add(e);
    const a = cojin(Math.min(.8, w * .82), .15, .42, blanco, 0, y1 + .02, -d / 2 + .33); a.rotation.x = .22; g.add(a);
    const c = cojin(.5, .13, .5, blanco, .02, y1 + .1, -d / 2 + .5); c.rotation.set(.5, .22, .06); g.add(c);
    const m = edredon(w + .13, .64, y1 + .062, mat('tela', o.color3), 9); m.position.z = d / 2 - .64 + .065; g.add(m);
  },
  'mesita:lisa'(g, o, w, d, h) { const m = mat('lacado', o.color), a = (h - .05) / 2; g.add(caja(w, h, d - .02, m, 0, 0, -.01)); for (let i = 0; i < 2; i++) g.add(caja(w - .006, a - .008, .018, m, 0, .035 + i * a, d / 2 - .009)); },
  'lampara_mesa:metal'(g, o, w, d, h) {
    const k = mat('metal', '#a9a6a0'); g.add(torno([[0, 0], [w * .3, 0], [w * .3, .008], [w * .2, .02], [w * .07, .035], [.006, .05], [.006, h * .62], [0, h * .62]], k));
    const n = 64, r = w * .5, H = h * .36, q = new THREE.CylinderGeometry(r * .62, r, H, n * 2, 1, true), p = q.attributes.position; // pantalla plisada
    for (let i = 0; i < p.count; i++) { const f = i % 2 ? .965 : 1; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } q.computeVertexNormals();
    const s = malla(q, mat('pantallaLampara', '#f7f4ec'), 0, h - H / 2, 0); s.castShadow = false; g.add(s, bombilla(.022, 0, h * .76, 0, o.encendida !== false)); if (o.encendida !== false) LUZ(g, 0, h * .76, 0, 8, .04);
  },
  'escritorio:cajoneras'(g, o, w, d, h) {
    g.add(caja(w, .035, d, mat('lacado', o.color), 0, h - .035, 0, { r: .003 })); const m = mat('pintado', o.color2), cw = .36, H = h - .035, cd = d - .02, osc = mat('plastico', '#101214');
    for (const s of [-1, 1]) { const x = s * (w / 2 - cw / 2 - .015); g.add(caja(cw, H - .03, cd - .02, m, x, .03, -.012), caja(cw - .05, .03, cd - .1, osc, x, 0, 0)); const hs = [.17, .17, .125, .1, .1]; let y = .035; for (const a of hs.map(v => v * (H - .04) / .665)) { g.add(caja(cw - .004, a - .005, .018, m, x, y, cd / 2 - .012)); const t = malla(new THREE.CircleGeometry(.07, 20, Math.PI, Math.PI), osc, x, y + a - .006, cd / 2 - .0025); t.scale.y = .28; g.add(t); y += a; } }
  },
  'silla:brazos'(g, o, w, d, h) {
    const t = mat('tela', o.color), k = mat('pintado', o.color2), a = .45;
    for (let i = 0; i < 5; i++) { const q = i * Math.PI * .4 + .3, x = Math.sin(q) * w * .46, z = Math.cos(q) * w * .46; g.add(barra([0, .12, 0], [x, .075, z], .015, k)); const r = cilindro(.028, .028, .04, mat('plastico', '#4a4b4e'), x, 0, z); r.rotation.set(0, q, Math.PI / 2); r.position.y = .028; g.add(r); }
    g.add(cilindro(.024, .03, .28, k, 0, .1, 0), caja(w * .72, .085, d * .7, t, 0, a - .045, .02, { r: .04, seg: 6 }));
    const H = h - a + .02, bw = w * .68, ge = uvMetros(new RoundedBoxGeometry(bw, H, .045, 10, .022), 'x'), p = ge.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) / H + .5, rec = v > .72 ? Math.sqrt(Math.max(.12, 1 - ((v - .72) / .3) ** 2)) : 1; p.setZ(i, p.getZ(i) + x * x * 1.25 - .1 * v * v + .03 * Math.sin(v * Math.PI)); p.setX(i, x * rec * (1 - .1 * v)); }
    ge.computeVertexNormals(); g.add(malla(ge, t, 0, a - .02 + H / 2, -d * .33));
    for (const s of [-1, 1]) g.add(tubo([[s * w * .3, a - .03, .1], [s * w * .45, a + .03, .13], [s * w * .47, a + .16, .12], [s * w * .47, a + .2, .02], [s * w * .45, a + .2, -.12], [s * w * .33, a + .17, -d * .33]], .014, k, 50));
    if (o.cojin !== false) { const c = cojin(.42, .06, .42, mat('tela', '#c8662a'), 0, a + .035, .04); c.rotation.y = .2; g.add(c); }
  },
  'armario:empotrado'(g, o, w, d, h) {
    const m = mat('lacado', o.color), al = mat('metal', '#a8a9ab'), n = Math.max(2, Math.round(w / .85)), mk = .08, zoc = .14, top = .1, z = 0, iw = w - 2 * mk, ih = h - zoc - top, pw = iw / n;
    g.add(caja(mk, h, d, m, -w / 2 + mk / 2, 0, z), caja(mk, h, d, m, w / 2 - mk / 2, 0, z), caja(w, top, d + .008, m, 0, h - top, z), caja(w, zoc, d + .004, m, 0, 0, z), caja(iw, ih, .004, mat('plastico', '#222222'), 0, zoc, -d / 2 + .003));
    for (let i = 0; i < n; i++) { const x = -iw / 2 + pw * (i + .5), zz = i % 2 ? .012 : -.004; g.add(caja(pw - .012, ih - .01, .014, m, x, zoc + .005, zz)); for (const s of [-1, 1]) g.add(caja(.022, ih - .004, .02, al, x + s * (pw / 2 - .011), zoc + .002, zz + .002)); g.add(caja(pw, .014, .02, al, x, zoc, zz + .002)); }
  },
  'lampara_techo:ventilador'(g, o, w, d, h) {
    const k = mat('lacado', o.color), r = w / 2, on = o.encendida !== false; g.add(torno([[0, h], [.06, h], [.055, h - .05], [.02, h - .08], [0, h - .08]].reverse(), k), cilindro(.013, .013, h - .16, k, 0, .12, 0), cilindro(.09, .1, .05, k, 0, .09, 0));
    const a = torno([[r - .012, 0], [r, .004], [r, .07], [r - .015, .085], [r - .07, .085], [r - .012, .07], [r - .012, 0]], k); a.material.side = THREE.DoubleSide; g.add(a);
    const dif = malla(new THREE.CircleGeometry(r - .012, 48), on ? mat('emisivo', '#fff1dd') : mat('lacado', '#f4f4f2'), 0, .006, 0); dif.rotation.x = Math.PI / 2; dif.castShadow = false; g.add(dif);
    const as = mat('vidrio'); for (let i = 0; i < 3; i++) { const p = malla(new THREE.RingGeometry(r * .62, r * 1.02, 24, 1, i * 2.09, 1.7), as, 0, .1 + i * .004, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; g.add(p); }
    if (on) LUZ(g, 0, -.03, 0, 34, .16);
  },
  'cortina:estor'(g, o, w, d, h) {
    const m = mat('tela', o.color); m.side = THREE.DoubleSide; const sub = (o.abierta ?? 90) / 100, caida = Math.max(.24, h * (1 - sub)); g.add(caja(w, .03, .03, mat('lacado', '#f2f1ee'), 0, h - .03, -d / 2 + .02));
    const N = 6, q = new THREE.PlaneGeometry(w, caida, 90, 60), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = .5 - p.getY(i) / caida, u = x / w + .5, f = Math.max(0, (v - .35) / .65), onda = (Math.abs(Math.sin(u * Math.PI * 2)) - .4) * .06 * f; p.setZ(i, -d / 2 + .035 + f * (.035 + .024 * Math.sin(v * N * Math.PI * 2 + Math.sin(u * 9) * .5))); p.setY(i, h - .01 - v * caida - onda); }
    q.computeVertexNormals(); g.add(uvPlano(malla(q, m), w, caida)); const c = mat('plastico', '#efeeea'); g.add(barra([w / 2 - .02, h - .05, 0], [w / 2 - .02, h - 1.25, 0], .0022, c), cilindro(.006, .009, .05, c, w / 2 - .02, h - 1.3, 0));
  },
  'flexo:led'(g, o, w, d, h) {
    const k = mat('plastico', '#1c1d1f'), b = mat('lacado', '#e9e9e7'); g.add(caja(.05, .06, .06, k, 0, 0, -.12), barra([0, .05, -.12], [0, h * .55, -.12], .011, k), malla(new THREE.SphereGeometry(.02, 16, 12), b, 0, h * .55, -.12), barra([0, h * .55, -.12], [.06, h * .8, -.05], .011, b), malla(new THREE.SphereGeometry(.02, 16, 12), k, .06, h * .8, -.05));
    const c = new THREE.Group(); c.add(caja(.4, .012, .045, k, .2, 0, 0, { r: .005 })); const on = o.encendida !== false, l = caja(.36, .003, .032, on ? mat('emisivo', '#fff0d8') : b, .21, -.003, 0, { r: .001 }); l.castShadow = false; c.add(l); c.position.set(.06, h * .8, -.05); c.rotation.z = .5; g.add(c); if (on) LUZ(g, .24, h * .86, -.05, 7, .06, { abajo: true });
  },
  'cesto:rejilla'(g, o, w, d, h) { const m = mat('pintado', o.color), e = .004; for (const [x, z, a, b] of [[0, d / 2, w, e], [0, -d / 2, w, e], [w / 2, 0, e, d], [-w / 2, 0, e, d]]) { g.add(caja(a + .008, .018, b + .008, m, x, h - .018, z)); const l = Math.max(a, b), n = Math.round(l / .012); for (let i = 0; i <= n; i++) { const t = -l / 2 + i * l / n; g.add(caja(.0025, h - .01, .0025, m, a > b ? t : x, 0, a > b ? z : t, { r: .0005, seg: 1 })); } } g.add(caja(w, .006, d, m)); },
  'espejo:bufanda'(g, o, w, d, h) {
    const t = .022, m = mat('pintado', o.color); g.add(caja(w, t, d, m, 0, 0, 0), caja(w, t, d, m, 0, h - t, 0), caja(t, h, d, m, -w / 2 + t / 2, 0, 0), caja(t, h, d, m, w / 2 - t / 2, 0, 0), malla(new THREE.PlaneGeometry(w - .04, h - .04), mat('espejo'), 0, h / 2, 0));
    const n = mat('tela', '#17171a'), b = mat('tela', '#e6e4df'), r = mat('tela', '#a3262b'), z = d / 2 + .008; g.add(tubo([[-w / 2 - .05, h - .1, z], [-w / 2 + .02, h + .015, z], [0, h + .04, z], [w / 2 - .02, h + .015, z], [w / 2 + .05, h - .1, z]], .032, b, 40));
    for (const s of [-1, 1]) { const x = s * (w / 2 + .02); g.add(caja(.13, .32, .014, n, x, h - .4, z, { r: .006 }), caja(.13, .15, .014, r, x, h - .55, z, { r: .006 }), caja(.13, .04, .012, n, x, h - .59, z, { r: .005 })); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) g.add(caja(.02, .021, .002, n, x + (i - 2) * .025, h - .545 + j * .024, z + .0075, { r: .0008, seg: 1 })); }
  },
});
const uvPlano = (o, a, b) => { const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return o; };

// Portadas de ejemplo (dibujos propios, no discos reales)
const portadas = new Map();
function portada(n) {
  if (portadas.has(n)) return portadas.get(n);
  const P = [['#1d2b33', '#e0a24a', '#b8643c'], ['#e9dfcc', '#b8643c', '#23262b'], ['#4c5a49', '#e6dccb', '#d08a4e'], ['#a23b2e', '#f0e2c8', '#1c1c1f'], ['#d9b77a', '#2f4a57', '#f3ead8'], ['#17181b', '#e9e4d8', '#a3262b'], ['#6f978a', '#f0e6d2', '#243038'], ['#c98a5a', '#3a2a24', '#f3e3c8']][n % 8];
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = P[0]; x.fillRect(0, 0, 512, 512);
  const disco = (a, b, r, k) => { x.fillStyle = k; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  switch (n % 6) {
    case 0: disco(256, 210, 120, P[1]); x.fillStyle = P[2]; for (let i = 0; i < 6; i++) x.fillRect(0, 300 + i * 36, 512, 8 + i * 4); break;
    case 1: for (let i = 6; i > 0; i--) disco(256, 256, i * 36, i % 2 ? P[1] : P[2]); break;
    case 2: x.fillStyle = P[1]; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, 512 - i * 70); x.quadraticCurveTo(256, 280 - i * 60, 512, 512 - i * 70); x.lineTo(512, 490 - i * 70); x.quadraticCurveTo(256, 250 - i * 60, 0, 490 - i * 70); x.fill(); } disco(380, 110, 46, P[2]); break;
    case 3: x.fillStyle = P[1]; x.fillRect(70, 70, 170, 372); x.fillStyle = P[2]; x.fillRect(272, 200, 170, 242); disco(357, 125, 60, P[1]); break;
    case 4: x.fillStyle = P[1]; x.beginPath(); x.moveTo(0, 512); x.lineTo(190, 190); x.lineTo(300, 360); x.lineTo(380, 250); x.lineTo(512, 512); x.fill(); disco(390, 130, 54, P[2]); break;
    default: x.strokeStyle = P[1]; x.lineWidth = 7; for (let i = 0; i < 15; i++) { x.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60, z = Math.exp(-(((u - .5) * 5) ** 2)); x.lineTo(70 + u * 372, 130 + i * 20 - z * 60 * Math.abs(Math.sin(k * .7 + i * 1.7))); } x.stroke(); } x.fillStyle = P[2]; x.fillRect(70, 450, 120, 12);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .55 }); m.name = 'portada|' + n; portadas.set(n, m); return m;
}
// Piezas nuevas: cosas personales y de la instalación
export const EXTRA = {
  peluche: { n: 'Peluche', c: 'Personal', w: 20, d: 16, h: 28, col: [], encima: true, f(g, o, w, d, h) { const b = mat('lana', '#eeece6'), n = mat('tela', '#26262b'); const c = malla(new THREE.SphereGeometry(w * .42, 30, 22), b, 0, h * .55, 0); c.scale.set(1, .88, .85); g.add(c, torno([[0, 0], [w * .36, 0], [w * .3, h * .2], [w * .16, h * .32], [0, h * .32]], n)); for (const s of [-1, 1]) { const e = malla(new THREE.SphereGeometry(w * .11, 18, 14), n, s * w * .17, h * .53, d * .42); e.scale.set(.85, 1.2, .4); g.add(e, tubo([[s * w * .26, h * .7, 0], [s * w * .44, h * .82, 0], [s * w * .42, h * .97, 0], [s * w * .3, h, 0]], w * .055, b, 20)); } } },
  maletin: { n: 'Maletín vintage', c: 'Personal', w: 36, d: 27, h: 13, col: [], encima: true, f(g, o, w, d, h) { const m = mat('tela', o.color ?? '#6f978a'), k = mat('cuero', '#6b4a32'), l = mat('metal', '#a08a5c'); g.add(caja(w, h * .6, d, m, 0, 0, 0, { r: .008 }), caja(w, h * .39, d, m, 0, h * .61, 0, { r: .008 }), tubo([[-.05, h * .35, d / 2], [-.045, h * .35, d / 2 + .025], [.045, h * .35, d / 2 + .025], [.05, h * .35, d / 2]], .006, k, 24)); for (const s of [-1, 1]) g.add(caja(.028, .035, .008, l, s * w * .3, h * .5, d / 2 + .002), caja(.035, h * .98, .035, k, s * (w / 2 - .016), .001, d / 2 - .015, { r: .006 })); } },
  auriculares: { n: 'Auriculares', c: 'Personal', w: 19, d: 18, h: 8, col: [], encima: true, f(g, o, w, d, h) { const k = mat('cuero', '#1b1b1d'); const a = malla(new THREE.TorusGeometry(w * .42, .011, 12, 40, Math.PI), k, 0, .02, 0); a.rotation.x = -Math.PI / 2; g.add(a); for (const s of [-1, 1]) g.add(cojin(.05, h * .9, .085, k, s * w * .42, 0, .02)); } },
  portalapices: { n: 'Portalápices', c: 'Personal', w: 9, d: 9, h: 20, col: [], encima: true, f(g, o, w, d, h) { const m = mat('pintado', '#2a2a2c'); g.add(torno([[0, 0], [w * .42, 0], [w * .5, h * .5], [w * .46, h * .5], [w * .38, .005], [0, .005]], m)); ['#d8a32c', '#2f7d4f', '#c94f3a', '#3566a8', '#7a4fa0', '#e8e4da', '#3f9a8a'].forEach((c, i) => { const q = i * .9; g.add(barra([Math.sin(q) * .012, .01, Math.cos(q) * .012], [Math.sin(q) * .035, h * (.82 + (i % 3) * .08), Math.cos(q) * .035], .0038, mat('plastico', c))); }); } },
  letrero: { n: 'Letrero de calle', c: 'Personal', w: 38, d: 1, h: 13, y: 219, col: [], pared: true, f(g, o, w, d, h) { g.add(caja(w, h, .003, mat('pintado', '#17181a'), 0, 0, 0)); const c = document.createElement('canvas'); c.width = 768; c.height = 264; const x = c.getContext('2d'); x.fillStyle = '#17181a'; x.fillRect(0, 0, 768, 264); x.strokeStyle = '#eee'; x.lineWidth = 6; x.strokeRect(12, 12, 744, 240); x.fillStyle = '#eee'; x.textAlign = 'center'; x.font = '700 46px Georgia'; x.fillText(o.texto2 ?? 'Rue Bourbon', 384, 68); x.font = '700 142px Georgia'; x.fillText(o.texto ?? 'Bourbon St.', 384, 208, 700); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5 }); m.name = 'letrero|' + (o.texto ?? 'Bourbon St.'); g.add(malla(new THREE.PlaneGeometry(w - .004, h - .004), m, 0, h / 2, .0022)); } },
  vinilos: { n: 'Vinilos en baldas', c: 'Pared', w: 110, d: 12, h: 74, y: 118, col: ['madera'], pared: true, f(g, o, w, d, h) {
    const m = mat('madera', o.color), L = .315, filas = o.filas ?? 2, paso = h / filas, porFila = Math.max(1, Math.floor(w / .345)), hueco = w / porFila, negro = mat('plastico', '#101012');
    for (let f = 0; f < filas; f++) {
      const y = f * paso; g.add(caja(w, .015, d, m, 0, y, 0), caja(w, .03, .012, m, 0, y + .012, d / 2 - .006), caja(w, .07, .012, m, 0, y + .012, -d / 2 + .006));
      for (let i = 0; i < porFila; i++) {
        const n = f * porFila + i, q = new THREE.Group(); q.add(caja(L, L, .004, mat('papel', '#efece4'), 0, 0, 0, { r: .0008, seg: 1 }), malla(new THREE.PlaneGeometry(L - .002, L - .002), portada(n), 0, L / 2, .0042));
        if (n % 4 === 1) { const v = cilindro(.151, .151, .002, negro, 0, 0, 0); v.rotation.x = Math.PI / 2; v.position.set(.07, L / 2, -.004); q.add(v); }
        q.position.set(-w / 2 + hueco * (i + .5) - (n % 4 === 1 ? .025 : 0), y + .016, .012); q.rotation.x = -.13; g.add(q);
      }
    }
  } },
  rejilla_aire: { n: 'Rejilla de aire', c: 'Pared', w: 42, d: 2, h: 13, y: 234, col: [], pared: true, f(g, o, w, d, h) { const m = mat('lacado', '#efeeeb'); g.add(caja(w, h, .008, m, 0, 0, -d / 2 + .005), caja(w - .05, h - .05, .003, mat('plastico', '#2b2b2b'), 0, .025, -d / 2 + .009)); for (let i = 0; i < 5; i++) { const l = caja(w - .05, .003, .014, m, 0, .03 + i * (h - .06) / 4, 0, { r: .001, seg: 1 }); l.rotation.x = .5; g.add(l); } } },
};
