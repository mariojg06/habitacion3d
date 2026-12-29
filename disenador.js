// Motor de propuestas: convierte la encuesta en estilo + lista de piezas y las coloca cumpliendo las holguras.
import { paredes, dentro, puntos, salientes } from './sala.js';
import { CATALOGO as C, nuevo, pintar, esquinas } from './muebles.js';
import { esPropio, papel, conPuertas, esAlto, contraPared } from './propios.js';

let PRODUCTOS = []; export const R = {}, barato = {}; // barato: el precio más bajo conocido de cada tipo de mueble
export const cargarReglas = (r, productos = []) => { r.reglas.forEach(x => { R[x.id] = x; }); PRODUCTOS = productos; for (const p of productos) if (p.precio != null) barato[p.tipo] = Math.min(p.precio, barato[p.tipo] ?? 1e9); };
const min = (id, d) => R[id]?.minimo_aceptable ?? R[id]?.valor ?? d;

const rect = (o, x0, x1, z0, z1) => { const a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [o.x + x * c + z * s, o.z - x * s + z * c]); };
export function solapan(A, B, tol = 1) { // ejes separadores; tol en cm
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
    const q = K => { let m = 1e9, M = -1e9; for (const p of K) { const v = p[0] * nx + p[1] * nz; m = Math.min(m, v); M = Math.max(M, v); } return [m, M]; };
    const [a0, a1] = q(A), [b0, b1] = q(B); if (a1 <= b0 + tol || b1 <= a0 + tol) return false;
  } return true;
}
const enSuelo = o => { const c = C[o.tipo]; return !c.encima && !(o.y > 40 && !c.pared) && !c.techo && !c.plano && o.tipo !== 'cortina' && (!c.pared || o.y < 100 && o.d > 5); };
// Lo propio que va colgado solo estorba a lo que llega a su altura: una tele cabe encima de una cómoda
const aOtraAltura = (o, q) => (o.tipo === 'propio_pared' || q.tipo === 'propio_pared') && (o.y >= q.y + q.h - 1 || q.y >= o.y + o.h - 1), alto = o => C[o.tipo].alto || esAlto(o);
export function frente(o, cm) { const m = papel(o) === 'escritorio' ? Math.min(o.w / 2, 60) : o.w / 2; return rect(o, -m, m, o.d / 2, o.d / 2 + cm); }
const holgura = o => Math.max(conPuertas(o) ? min('frente_cajones', 70) : 0, { cama: 0, escritorio: min('silla_retranqueo', 60), armario: min('frente_armario', 60), comoda: min('frente_cajones', 70), estanteria: 45, butaca: 35 }[papel(o)] ?? 0);
export function zonaPuerta(s, h) { const w = paredes(s)[h.pared]; if (!w) return null; const p = (t, n) => [w.a[0] + w.dx * t + w.nx * n, w.a[1] + w.dz * t + w.nz * n]; return [p(h.pos, 0), p(h.pos + h.ancho, 0), p(h.pos + h.ancho, h.ancho), p(h.pos, h.ancho)]; }
const cabe = (s, P) => { const cx = P.reduce((a, p) => a + p[0], 0) / 4, cz = P.reduce((a, p) => a + p[1], 0) / 4, k = .985; return P.every((p, i) => { const q = P[(i + 1) % 4]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]].every(t => dentro(s, cx + (t[0] - cx) * k, cz + (t[1] - cz) * k)); }); };

// Puertas y ventanas que ocupan el mismo trozo de pared
export function pisados(s) { const ps = paredes(s), L = []; s.huecos.forEach((a, i) => s.huecos.slice(i + 1).forEach(b => { if (a.pared !== b.pared || !ps[a.pared] || a.pos >= b.pos + b.ancho || b.pos >= a.pos + a.ancho || (a.alfeizar ?? 0) >= (b.alfeizar ?? 0) + b.alto || (b.alfeizar ?? 0) >= (a.alfeizar ?? 0) + a.alto) return; const l = ps[a.pared].letra; L.push(a.tipo === b.tipo ? `Dos ${a.tipo}s de la pared ${l} se pisan.` : `La puerta y la ventana de la pared ${l} se pisan.`); })); for (const p of s.salientes ?? []) for (const q of s.huecos) { if (p.pared !== q.pared || !ps[p.pared] || p.pos >= q.pos + q.ancho || q.pos >= p.pos + p.ancho || (p.y ?? 0) >= (q.alfeizar ?? 0) + q.alto || (q.alfeizar ?? 0) >= (p.y ?? 0) + p.alto) continue; L.push(`${(p.y ?? 0) > 100 ? 'Una viga' : 'Un pilar'} tapa parte de la ${q.tipo} de la pared ${ps[p.pared].letra}.`); } return [...new Set(L)]; }

// ¿Se llega andando desde la puerta? Se marca en una cuadrícula dónde cabe una persona (un paso de 45 cm) y se avanza desde la puerta.
// Devuelve la cama, los escritorios y los armarios que se quedan aislados. Silla, puff y cesto no cuentan: se apartan con la mano.
const Q = 5, CUERPO = 22.5, SE_APARTA = new Set(['silla', 'puff', 'cesto']), ESENCIAL = new Set(['cama', 'escritorio', 'armario']); let suelo = { k: '' };
function sueloLibre(s) {
  const k = JSON.stringify([s.ancho, s.fondo, s.recorte]); if (suelo.k === k) return suelo; const W = paredes(s), nx = Math.ceil(s.ancho / Q) + 1, nz = Math.ceil(s.fondo / Q) + 1, L = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = i * Q, z = j * Q; if (dentro(s, x, z) && W.every(w => { const t = Math.max(0, Math.min(w.L, (x - w.a[0]) * w.dx + (z - w.a[1]) * w.dz)); return Math.hypot(x - w.a[0] - w.dx * t, z - w.a[1] - w.dz * t) >= CUERPO; })) L[i * nz + j] = 1; }
  return suelo = { k, L, nx, nz };
}
export function aislados(s, muebles) {
  const h = s.huecos.find(h => h.tipo === 'puerta' && paredes(s)[h.pared]), E = muebles.filter(o => ESENCIAL.has(o.tipo) || o.tipo === 'propio' && enSuelo(o)); if (!h || !E.length) return []; const { L, nx, nz } = sueloLibre(s), V = L.slice();
  for (const o of [...muebles.filter(o => enSuelo(o) && !SE_APARTA.has(o.tipo)), ...salientes(s)]) {
    if (o.y >= 200) continue; const r = Math.hypot(o.w, o.d) / 2 + CUERPO, a = o.rot * Math.PI / 180, c = Math.cos(a), q = Math.sin(a);
    for (let i = Math.max(0, Math.ceil((o.x - r) / Q)); i < nx && i * Q <= o.x + r; i++) for (let j = Math.max(0, Math.ceil((o.z - r) / Q)); j < nz && j * Q <= o.z + r; j++) { const x = i * Q - o.x, z = j * Q - o.z, u = Math.max(Math.abs(x * c - z * q) - o.w / 2, 0), v = Math.max(Math.abs(x * q + z * c) - o.d / 2, 0); if (u * u + v * v < CUERPO * CUERPO) V[i * nz + j] = 0; }
  }
  const w = paredes(s)[h.pared], m = h.pos + h.ancho / 2, cx = Math.round((w.a[0] + w.dx * m + w.nx * 35) / Q), cz = Math.round((w.a[1] + w.dz * m + w.nz * 35) / Q), cola = [], ver = (i, j) => { if (i >= 0 && j >= 0 && i < nx && j < nz && V[i * nz + j] === 1) { V[i * nz + j] = 2; cola.push([i, j]); } };
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) ver(cx + i, cz + j);
  for (let k = 0; k < cola.length; k++) { const [i, j] = cola[k]; ver(i + 1, j); ver(i - 1, j); ver(i, j + 1); ver(i, j - 1); }
  return E.filter(o => { const a = o.rot * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return !cola.some(([i, j]) => { const x = i * Q - o.x, z = j * Q - o.z, u = Math.abs(x * c - z * q) - o.w / 2, v = x * q + z * c - o.d / 2; return papel(o) === 'cama' ? v > 30 - o.d && Math.max(u, 0) + Math.max(v, 0) <= 50 : esPropio(o) && !holgura(o) ? v > -o.d - 50 && Math.max(u, 0) + Math.max(v, 0) <= 50 : v > 0 && v <= 50 && u <= 0; }); });
}
// Primer trozo de pared sin puertas, ventanas ni pilares para algo de ese ancho; si no hay, el principio de la pared A
export function paredLibre(s, ancho) { for (const w of paredes(s)) for (let x = 0; x + ancho <= w.L; x += 5) if (![...s.huecos, ...(s.salientes ?? [])].some(q => q.pared === w.i && x < q.pos + q.ancho && q.pos < x + ancho)) return { pared: w.i, pos: x }; return { pared: 0, pos: 0 }; }
// Pone el mueble nuevo en un hueco libre: los que van con la espalda a la pared, pegados a una; el resto, cerca del centro; si no hay, lo deja donde estaba y devuelve false
export function sitioLibre(e, o) {
  if (!enSuelo(o) || C[o.tipo].pared) return true;
  if (o.tipo === 'silla') for (const m of e.muebles.filter(m => papel(m) === 'escritorio' && !e.muebles.some(q => q.tipo === 'silla' && Math.hypot(q.x - m.x, q.z - m.z) < m.d / 2 + 70))) for (const f of [16, 0, -14]) { const [x, z] = rect(m, 0, 0, m.d / 2 + f, m.d / 2 + f)[0], q = { ...o, x, z, rot: m.rot + 180 }; if (cabe(e.sala, esquinas(q)) && !e.muebles.some(n => n !== m && enSuelo(n) && solapan(esquinas(q), esquinas(n), 2))) { Object.assign(o, { x, z, rot: q.rot }); return true; } } // ante su mesa
  const s = e.sala, S = e.muebles.filter(enSuelo), M = [...e.muebles.filter(enSuelo), ...salientes(s).filter(p => p.y < o.h)].map(m => esquinas(m)), Z = s.huecos.filter(h => h.tipo === 'puerta').map(h => zonaPuerta(s, h)).filter(Boolean), P = [], x0 = o.x, z0 = o.z, r0 = o.rot;
  if (/^(cama|escritorio|armario|comoda|estanteria|mesita)$/.test(o.tipo) || contraPared(o)) for (const w of paredes(s)) for (let i = 0; i * 5 < w.L / 2; i++) for (const t of i ? [w.L / 2 - i * 5, w.L / 2 + i * 5] : [w.L / 2]) {
    if (alto(o) && s.huecos.some(h => h.tipo === 'ventana' && h.pared === w.i && t + o.w / 2 > h.pos && t - o.w / 2 < h.pos + h.ancho)) continue; // no tapar la ventana
    P.push([w.a[0] + w.dx * t + w.nx * (o.d / 2 + 2.5), w.a[1] + w.dz * t + w.nz * (o.d / 2 + 2.5), w.rot * 180 / Math.PI]);
  }
  const G = []; for (let x = 10; x < s.ancho; x += 5) for (let z = 10; z < s.fondo; z += 5) G.push([x, z, r0, Math.hypot(x - x0, z - z0)]); G.sort((a, b) => a[3] - b[3]);
  // Primero, un sitio que deje libre lo de delante (suyo y de los demás); si no hay, uno donde al menos no pise nada
  const F = S.filter(holgura).map(q => frente(q, holgura(q))), holgado = Q => { if (F.some(f => solapan(f, Q, 3))) return false; const h = holgura(o); if (!h) return papel(o) !== 'cama' || ladosCama(s, S, o) > 0; const f = frente(o, h); return cabe(s, f) && !S.some(q => q.tipo !== 'silla' && solapan(f, esquinas(q), 3)); };
  for (const exige of [true, false]) for (const [x, z, r] of [...P, ...(exige ? [] : [...G, ...G.map(q => [q[0], q[1], r0 + 90])])]) { o.x = x; o.z = z; o.rot = r; const Q = esquinas(o, 2); if (cabe(s, Q) && ![...M, ...Z].some(m => solapan(Q, m, 0)) && (!exige || holgado(Q))) return true; }
  o.x = x0; o.z = z0; o.rot = r0; return false;
}

// Lados de la cama con sitio para entrar
const LATERAL = () => min('lateral_cama', 46);
export function ladosCama(s, M, o, l = LATERAL()) { return [1, -1].filter(k => { const Z = rect(o, k > 0 ? o.w / 2 : -o.w / 2 - l, k > 0 ? o.w / 2 + l : -o.w / 2, -o.d / 2 + 55, o.d / 2); return cabe(s, Z) && !M.some(q => q !== o && enSuelo(q) && solapan(Z, esquinas(q), 3)); }).length; }

export function revisar(e) { // avisos de la escena actual
  const a = [], s = e.sala, M = e.muebles.filter(enSuelo), ps = paredes(s);
  for (const o of M) if (!cabe(s, esquinas(o))) a.push({ g: 2, id: o.id, t: `${o.nombre} se sale de la habitación o atraviesa una pared.` });
  M.forEach((o, i) => M.slice(i + 1).forEach(q => { if (aOtraAltura(o, q)) return; if ([o, q].some(m => papel(m) === 'escritorio') && [o, q].some(m => m.tipo === 'silla' || (['torre', 'cesto'].includes(m.tipo) && m.h < 66))) return; if (solapan(esquinas(o), esquinas(q), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} y ${q.nombre} se pisan.` }); }));
  for (const h of s.huecos) {
    if (h.tipo === 'puerta') { const z = zonaPuerta(s, h); if (z) for (const o of M) if (solapan(z, esquinas(o), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} estorba a la puerta al abrirse.` }); }
    else for (const o of M) { const w = ps[h.pared]; if (!w || o.h < h.alfeizar + 15 || C[o.tipo].pared) continue; const t = (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz, n = (o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz; if (n < 70 && t + o.w / 2 > h.pos + 5 && t - o.w / 2 < h.pos + h.ancho - 5 && alto(o)) a.push({ g: 1, id: o.id, t: `${o.nombre} tapa la ventana.` }); }
  }
  const deCara = o => (/^(escritorio|armario)$/.test(papel(o)) || conPuertas(o)) && !cabe(s, frente(o, 25));
  for (const o of M) {
    const h = holgura(o); if (h && !deCara(o)) { const F = frente(o, h), q = M.find(q => q !== o && !aOtraAltura(o, q) && q.tipo !== 'silla' && q.tipo !== 'puff' && solapan(F, esquinas(q), 3)); if (q || !cabe(s, F)) a.push({ g: 1, id: o.id, t: `Delante de ${o.nombre.toLowerCase()} hacen falta ${h} cm libres${q ? ` y lo impide ${q.nombre.toLowerCase()}` : ''}.` }); }
    if (papel(o) === 'cama') { const l = LATERAL(); if (!ladosCama(s, M, o, l)) a.push({ g: 1, id: o.id, t: `${o.hace ? o.nombre : 'La cama'} no tiene ningún lateral con ${l} cm para entrar y hacerla.` }); }
    if (o.tipo === 'escritorio') { const f = R.altura_escritorio, fo = R.fondo_escritorio; if (Math.abs(o.h - (f?.valor ?? 72)) > 6) a.push({ g: 0, id: o.id, t: `Escritorio a ${o.h} cm: lo recomendable ronda los ${f?.valor ?? 72} cm.` }); if (fo && o.d < fo.minimo_aceptable) a.push({ g: 0, id: o.id, t: `Escritorio de ${o.d} cm de fondo: el mínimo cómodo con monitor es ${fo.minimo_aceptable} cm.` });
      for (const v of s.huecos.filter(h => h.tipo === 'ventana')) { const w = ps[v.pared]; if (!w) continue; const f2 = Math.sin(o.rot * Math.PI / 180) * w.nx + Math.cos(o.rot * Math.PI / 180) * w.nz; if (f2 < -.8) a.push({ g: 0, id: o.id, t: 'La ventana queda a tu espalda: habrá reflejos en la pantalla. Mejor de lado.' }); } }
  }
  for (const p of salientes(s)) for (const o of e.muebles) if (o.y < p.y + p.h && o.y + o.h > p.y + 1 && !C[o.tipo].encima && !C[o.tipo].plano && solapan(esquinas(p), esquinas(o), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} choca con ${p.nombre === 'Viga' ? 'la viga' : 'el pilar'}.` });
  for (const o of aislados(s, e.muebles)) a.push({ g: 2, id: o.id, t: deCara(o) ? `${o.nombre} está de cara a la pared: gíralo para poder usarlo.` : `No se llega a ${o.nombre} desde la puerta: queda un paso de menos de 45 cm.` });
  for (const o of e.muebles) if (o.y + o.h > s.alto + .5) a.push({ g: 2, id: o.id, t: `${o.nombre} llega a ${Math.round(o.y + o.h)} cm de altura y el techo está a ${s.alto}.` });
  for (const t of pisados(s)) a.push({ g: 1, t });
  if (!e.muebles.some(o => C[o.tipo].luz)) a.push({ g: 0, t: 'No hay ninguna lámpara: de noche estará a oscuras.' });
  const v = new Set(); return a.filter(x => !v.has(x.t) && v.add(x.t)).sort((x, y) => y.g - x.g);
}

export function puntuarEstilos(enc, res, estilos) {
  const p = Object.fromEntries(estilos.map(e => [e.id, 0]));
  // máximo alcanzable por estilo: sin dividir por él, unos saldrían siempre con ventaja
  const tope = Object.fromEntries(estilos.map(e => [e.id, enc.secciones.flatMap(s => s.preguntas).reduce((t, q) => { const v = (q.opciones ?? []).map(o => o.pesos?.[e.id] ?? 0).filter(x => x > 0).sort((a, b) => b - a); return t + (q.tipo === 'varias' ? v.slice(0, q.max ?? 99).reduce((a, b) => a + b, 0) : v[0] ?? 0); }, 0)]));
  for (const s of enc.secciones) for (const q of s.preguntas) { const r = res[q.id]; if (r == null || !q.opciones) continue; for (const o of q.opciones) if ([].concat(r).includes(o.id)) for (const [k, v] of Object.entries(o.pesos ?? {})) if (k in p) p[k] += v; }
  const os = +res.paredes_oscuras; if (os) { p.minimal_oscuro += (os - 3) * 2; p.gamer_sobrio += os - 3; p.biblioteca += os - 3; p.japandi -= os - 3; p.nordico -= (os - 3); }
  const v = +res.a_la_vista; if (v) { p.minimal_oscuro += (v - 3); p.japandi += (v - 3) * .5; p.biblioteca -= (v - 3); }
  return estilos.map(e => ({ ...e, puntos: Math.max(0, Math.round(100 * p[e.id] / (tope[e.id] || 1))) })).sort((a, b) => b.puntos - a.puntos);
}

export const ESTRATEGIAS = [
  { id: 'equilibrio', nombre: 'Equilibrada', que: 'La cama en el sitio más resguardado y el escritorio con la mejor luz que queda.', orden: ['cama', 'escritorio', 'armario', 'comoda', 'estanteria', 'butaca', 'banco'] },
  { id: 'estudio', nombre: 'Estudio primero', que: 'El escritorio elige sitio antes que nadie: ventana de lado, más superficie y la cama arrimada.', orden: ['escritorio', 'cama', 'armario', 'estanteria', 'comoda', 'butaca', 'banco'] },
  { id: 'despejada', nombre: 'Despejada', que: 'Menos piezas y el centro libre: los muebles se pegan a las esquinas.', orden: ['cama', 'armario', 'escritorio', 'comoda'] },
];
const ESTAR = { id: 'estar', nombre: 'Rincón para estar', que: 'Sin escritorio: el sitio que deja es para una butaca con luz.', orden: ['cama', 'armario', 'butaca', 'estanteria', 'comoda', 'banco'] };
const EQUIVALE = { cama: ['cama'], armario: ['armario'], escritorio: ['escritorio'], silla: ['silla'], estanterias: ['estanteria', 'comoda'], cortinas: ['cortina'] }, seQueda = res => new Set([].concat(res.se_queda ?? []).flatMap(k => EQUIVALE[k] ?? []));
const sinMesa = res => res.horario_escritorio === 'sin' && !seQueda(res).has('escritorio');
const UNA = { cama: 'una cama', escritorio: 'un escritorio', armario: 'un armario', cama2: 'la segunda cama' };
export const estrategias = (res = {}) => sinMesa(res) ? [ESTRATEGIAS[0], ESTAR, ESTRATEGIAS[2]].map(x => x.id === 'equilibrio' ? { ...x, que: 'La cama en el sitio más resguardado y paso por los dos lados si cabe.' } : x) : ESTRATEGIAS;

// ---------- dinero: precio orientativo con lo más barato que se conoce; si se pasa del tope, sobra primero lo decorativo
const TOPE = { '0_100': 100, '100_300': 300, '300_700': 700, '700_1500': 1500 }, SOBRA = ['planta', 'cuadro', 'puff', 'banco', 'butaca', 'panel_lamas', 'tablero_perforado', 'alfombra', 'balda', 'cesto', 'lampara_pie', 'tira_led', 'cortina', 'lampara_techo', 'mesita', 'estanteria', 'comoda'];
const enFrase = t => /^\p{Lu}{2}/u.test(t) ? t : t[0].toLowerCase() + t.slice(1);
// El producto más barato con una medida parecida: ni más ancho que el dibujado, ni menos de tres cuartos (la estructura de una cama mide hasta 6 cm más que su colchón). Lámparas, sillas y demás no dependen de la medida
const CON_MEDIDA = new Set(['cama', 'escritorio', 'armario', 'comoda', 'estanteria', 'mesita', 'banco', 'alfombra', 'panel_lamas', 'balda', 'tablero_perforado', 'cuadro', 'cortina', 'espejo', 'cesto']);
export function masBarato(o, muebles = [], techo = 1e9) {
  const nm = o.tipo === 'escritorio' ? muebles.filter(m => m.tipo === 'monitor' && Math.hypot(m.x - o.x, m.z - o.z) < o.w / 2 + 20).length : 0;
  const vale = (p, w, d) => w && w <= o.w + (o.tipo === 'cama' ? 6 : 2) && w >= o.w * .75 && (d == null || C[o.tipo].pared || d <= o.d + (o.tipo === 'cama' ? 10 : 5)) && (p.alto == null || o.tipo === 'cortina' || p.alto >= o.h * .75 && p.alto <= techo) && (nm < 2 || (w - 10) / 63 >= nm);
  return PRODUCTOS.filter(p => p.tipo === o.tipo && p.precio != null && (o.tipo !== 'planta' || p.alto >= o.h * .75) && (!CON_MEDIDA.has(o.tipo) || vale(p, p.ancho, p.fondo) || o.tipo === 'alfombra' && vale(p, p.fondo, p.ancho))).sort((a, b) => a.precio - b.precio)[0] ?? null;
}
export function costeDesde(muebles) { const N = muebles.filter(o => !o.bloqueado); return { total: N.reduce((a, o) => a + (o.precio ?? masBarato(o, muebles)?.precio ?? barato[o.tipo] ?? 0), 0), sin: [...new Set([...N.filter(o => o.precio == null && barato[o.tipo] == null).map(o => enFrase(o.nombre)), ...N.filter(o => o.tipo === 'cama').map(() => 'colchón')])] }; } // las camas del catálogo son solo la estructura
function cuadrarDinero(r, res) {
  const e = r.escena, tope = TOPE[res.presupuesto], fuera = []; if (!Object.keys(barato).length) return r;
  if (tope) for (const t of SOBRA) { if (costeDesde(e.muebles).total <= tope) break; const V = e.muebles.filter(o => o.tipo === t && !o.bloqueado); if (!V.length) continue; fuera.push(enFrase(C[t].n)); e.muebles = e.muebles.filter(o => !V.includes(o) && !(t === 'mesita' && o.tipo === 'lampara_mesa' && V.some(m => Math.hypot(m.x - o.x, m.z - o.z) < 5))); }
  const { total, sin } = costeDesde(e.muebles), eur = n => Math.round(n).toLocaleString('es-ES') + ' €'; r.coste = total; if (!total) return r;
  r.porque = r.porque.filter(t => !(t.startsWith('LED') && !e.muebles.some(o => o.tipo === 'tira_led')) && !(t.startsWith('Panel') && !e.muebles.some(o => o.tipo === 'panel_lamas')));
  r.porque.unshift(`Comprando lo más barato que conozco, desde unos ${eur(total)}${sin.length ? ` sin contar ${sin.join(', ')}` : ''}${!tope ? '.' : total <= tope ? (sin.length ? `: baja de tus ${tope} €, pero falta sumar eso.` : ': entra en tu presupuesto.') : `: se pasa de tus ${tope} €. Marca en Diseño lo que ya tienes o cómpralo por partes.`}${fuera.length ? ` Para gastar menos he quitado: ${fuera.join(', ')}.` : ''}`);
  r.avisos = revisar(e); return r;
}

// Prueba varias tallas de cama y órdenes de colocación y se queda con la primera sin pegas (o la que menos tenga)
export function proponer(base, estilo, est, res = {}) {
  let mejor = null; const dos = res.compania === 'compartida', dosCamas = res.compania === 'dos_camas', ordenes = [est.orden, ['cama', 'escritorio', ...est.orden.filter(t => t !== 'cama' && t !== 'escritorio')], ['escritorio', 'armario', 'cama', ...est.orden.filter(t => !['cama', 'escritorio', 'armario'].includes(t))]];
  // Primero, dejando sitio a la estructura real de la cama; si así falta algo, también sin dejarlo
  for (const reserva of [true, false]) { if (!reserva && !mejor.falta.length) break; fin: for (const tope of [999, 105, 90]) for (const orden of ordenes) for (const lados of dos ? [2, 1] : [1]) {
    const r = intento(base, estilo, { ...est, orden: dosCamas ? orden.flatMap(t => t === 'cama' ? ['cama', 'cama2'] : t) : orden, tope, lados, reserva }, res), cama = r.escena.muebles.find(o => papel(o) === 'cama'); // los avisos sin mueble son de la habitación: no dependen de la propuesta
    const n = r.avisos.reduce((a, x) => a + (x.id ? x.g : 0), 0) + r.falta.reduce((a, t) => a + (t.startsWith('cama') ? 8 : 3), 0) + (dos && cama && !cama.bloqueado ? (cama.w < 135 ? 2 : 0) + (ladosCama(r.escena.sala, r.escena.muebles, cama) < 2 ? 1.5 : 0) : 0);
    if (!mejor || n < mejor.n) mejor = { ...r, n }; if (!n) break fin;
  } }
  return cuadrarDinero(mejor, res);
}
const ESTRUCTURA = [6, 8]; // lo que mide de más la estructura de una cama respecto a la dibujada (IKEA VEVELSTAD y BRIMNES)
function intento(base, estilo, est, res) {
  const e = structuredClone(base), s = e.sala, ps = paredes(s), P = estilo.paleta, area = (() => { const p = puntos(s); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a) / 2e4; })();
  const sin = new Set([].concat(res.no_soporto ?? [])), permite = new Set([].concat(res.permitido ?? ['taladrar', 'pintar'])), porque = [], falta = [], tiene = t => M.some(o => papel(o) === t), suyo = seQueda(res), dos = res.compania === 'compartida', dosCamas = res.compania === 'dos_camas', camas = () => M.filter(o => papel(o) === 'cama'), dosEnUna = () => camas().some(o => o.forma === 'litera');
  const M = e.muebles = e.muebles.filter(o => o.bloqueado || suyo.has(papel(o))).map(o => ({ ...o, bloqueado: true })), puestos = new Set(M.map(o => o.id)), yaCerrados = new Set(aislados(s, M).map(o => o.id)), seLlega = () => aislados(s, M).every(o => yaCerrados.has(o.id));
  const repisa = est.orden.includes('estanteria') ? 'estanteria' : 'comoda'; if (suyo.has('estanteria')) { suyo.delete('estanteria'); suyo.delete('comoda'); if (!tiene('estanteria') && !tiene('comoda')) suyo.add(repisa); }
  const puede = k => !res.permitido || permite.has(k);
  if (puede('pintar')) { s.colorPared = P.pared; s.colorAcento = P.acento; } else porque.push('No toco la pintura porque no está permitido.');
  if (puede('suelo') && res.permitido) s.colorSuelo = P.suelo;
  e.luzK = estilo.luzK;
  const ventanas = s.huecos.filter(h => h.tipo === 'ventana' && ps[h.pared]), puertas = s.huecos.filter(h => h.tipo === 'puerta' && ps[h.pared]), centro = h => { const w = ps[h.pared], t = h.pos + h.ancho / 2; return [w.a[0] + w.dx * t, w.a[1] + w.dz * t]; };
  const zp = puertas.map(h => zonaPuerta(s, h)), zonas = [], sal = salientes(s);
  const libreEn = o => { const B = esquinas(o), h = holgura(o); if (!cabe(s, B) || zp.some(z => solapan(z, B)) || sal.some(p => o.h > p.y && solapan(esquinas(p), B))) return false; const suelo = M.filter(enSuelo);
    if (suelo.some(q => !aOtraAltura(o, q) && solapan(B, esquinas(q)) || (holgura(q) && solapan(frente(q, holgura(q)), B)))) return false;
    if (zonas.some(z => solapan(z, B))) return false; if (h) { const F = frente(o, h); if (!cabe(s, F) || suelo.some(q => q.tipo !== 'silla' && solapan(F, esquinas(q)))) return false; } return true; };
  const enVentana = (w, t, o, y0 = 0) => ventanas.some(h => h.pared === w.i && t + o.w / 2 > h.pos - 3 && t - o.w / 2 < h.pos + h.ancho + 3 && y0 + o.h > h.alfeizar);
  const buscar = (o, nota) => { const L = []; for (const w of ps) { const A = o.w / 2 + 1, Z = w.L - A; if (Z < A) continue; const ts = []; for (let t = A; t < Z; t += 8) ts.push(t); ts.push(Z);
      for (const t of ts) { o.x = w.a[0] + w.dx * t + w.nx * (o.d / 2 + 2); o.z = w.a[1] + w.dz * t + w.nz * (o.d / 2 + 2); o.rot = w.rot * 180 / Math.PI; if (alto(o) && enVentana(w, t, o) || !libreEn(o)) continue; L.push({ n: nota(o, w, t, Math.min(t - A, Z - t)), x: o.x, z: o.z, rot: o.rot, w, t }); } }
    L.sort((a, b) => b.n - a.n); for (let i = 0, k = 0; i < L.length && k < 40; i += k < 4 ? 1 : 3, k++) { Object.assign(o, { x: L[i].x, z: L[i].z, rot: L[i].rot }); M.push(o); if (seLlega()) return L[i]; M.pop(); } return null; }; // el mejor sitio que no deje nada aislado
  const dist = (o, p) => Math.hypot(o.x - p[0], o.z - p[1]), crea = (t, x) => { const o = pintar(nuevo(t, x), P); if (!C[t].techo && !C[t].pared && !C[t].encima) o.h = Math.min(o.h, s.alto - 2); if (suyo.has(t)) o.bloqueado = true; return o; };
  const notas = {
    cama: (o, w, t, esq) => { let n = 0; for (const h of puertas) n += Math.min(dist(o, centro(h)), 350) / 35; if (ventanas.some(h => h.pared === w.i)) n -= 3; const lat = k => { const Z = rect(o, k > 0 ? o.w / 2 : -o.w / 2 - 55, k > 0 ? o.w / 2 + 55 : -o.w / 2, -20, o.d / 2); return cabe(s, Z) && !M.filter(enSuelo).some(q => solapan(Z, esquinas(q))); }, L = lat(1) + lat(-1); if (!L) return -99; if (est.lados > 1) return n + (L > 1 ? 14 : 0); n += est.id === 'equilibrio' ? L * (area > 11 ? 4 : 1.5) : esq < 6 ? 5 : 0; return n; },
    escritorio: (o, w, t, esq) => { let n = 0; for (const h of ventanas) { const v = ps[h.pared], f = w.nx * v.nx + w.nz * v.nz, d = dist(o, centro(h)); n += (Math.abs(f) < .3 ? 7 : f > 0 ? 3 : -5) - d / 60; } return n + (esq < 6 ? 1.5 : 0); },
    armario: (o, w, t, esq) => { let n = esq < 6 ? 5 : 0; for (const h of ventanas) n += Math.min(dist(o, centro(h)), 400) / 90; return n; },
    otro: (o, w, t, esq) => (esq < 6 ? 3 : 0) + (ventanas.length ? dist(o, centro(ventanas[0])) / 200 : 0),
  };
  const quiere = new Set(['cama', 'escritorio', 'armario', ...estilo.piezas]); if ([].concat(res.guardar ?? []).some(k => ['libros', 'coleccion'].includes(k))) quiere.add('estanteria'); if ([].concat(res.guardar ?? []).includes('ropa')) quiere.add('comoda');
  if (est.id === 'despejada') ['butaca', 'puff', 'banco', 'estanteria'].forEach(k => quiere.delete(k));
  if (dos || dosCamas) quiere.add('mesita').add('cama2');
  if (est.id === 'estar') quiere.add('butaca').add('lampara_pie'); if (sinMesa(res)) quiere.delete('escritorio'); if (suyo.has(repisa)) quiere.add(repisa);
  const tallas = { cama2: [{ w: 90 }], cama: dosCamas ? [{ w: 90 }] : [150, 135, 105, 90].filter(w => dos ? w <= (area > 13 ? 150 : 135) : est.id === 'equilibrio' ? w <= (area > 13 ? 150 : area > 9 ? 135 : 105) : w <= (area > 12 ? 135 : 105)).filter(w => w <= est.tope).map(w => ({ w })), escritorio: (est.id === 'estudio' ? [160, 140, 120, 100] : [140, 120, 100]).map(w => ({ w, d: 70 })).concat([{ w: 100, d: 60 }]), armario: [150, 100, 60].map(w => ({ w })), estanteria: [80, 60, 40].map(w => ({ w })), comoda: [{ w: 80 }, { w: 60 }], butaca: [{}], banco: [{ w: 100 }] };
  if (+res.altura_personal > 185) for (const t of ['cama', 'cama2']) tallas[t] = tallas[t].map(x => ({ ...x, d: 208 }));
  for (const t of est.orden) { const otra = t === 'cama2', tipo = otra ? 'cama' : t; if (!quiere.has(t) || (otra ? camas().length !== 1 || dosEnUna() : tiene(t))) continue; let r = null; for (const k of tallas[t]) { const o = crea(tipo, k); if (tipo === 'cama' && !o.bloqueado && est.reserva) { o.w += ESTRUCTURA[0]; o.d += ESTRUCTURA[1]; } r = buscar(o, notas[tipo] ?? notas.otro); if (r) { if (tipo === 'cama') { const lados = [1, -1].map(q => rect(o, q > 0 ? o.w / 2 : -o.w / 2 - 50, q > 0 ? o.w / 2 + 50 : -o.w / 2, -o.d / 2 + 50, o.d / 2)).filter(Z => cabe(s, Z) && !M.filter(q => q !== o && enSuelo(q)).some(q => solapan(Z, esquinas(q)))); zonas.push(...lados.slice(0, est.lados)); } break; } }
    if (!r && ESENCIAL.has(tipo)) { falta.push(t); porque.push(`No me cabe ${UNA[t]} dejando sitio para pasar.`); } }
  const local = (o, x, z) => rect(o, x, x, z, z)[0], pega = (t, o, x, z, extra = {}) => { const [a, b] = local(o, x, z), q = crea(t, { rot: o.rot, ...extra }); q.x = a; q.z = b; M.push(q); return q; };
  const cama = M.find(o => papel(o) === 'cama'), mesa = M.find(o => papel(o) === 'escritorio');
  const murales = M.filter(o => o.tipo === 'propio_pared').flatMap(o => { const w = ps.find(w => w.letra === o.pared); return w ? [{ w, t: (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz, a: o.w, y0: o.y, y1: o.y + o.h }] : []; }), pared = (o, t, extra, x = 0, atras = o.d / 2 + 2) => { const q = crea(t, { rot: o.rot, ...extra }); const w = ps.reduce((m, w) => { const c = Math.sin(o.rot * Math.PI / 180) * w.nx + Math.cos(o.rot * Math.PI / 180) * w.nz, d = Math.abs((o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz); return c > .9 && d < m.d ? { d, w } : m; }, { d: 1e9 }).w; if (!w) return null; const t0 = Math.max(q.w / 2 + 1, Math.min(w.L - q.w / 2 - 1, (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz + x)); if (q.w > w.L) return null;
    const choca = s.huecos.some(h => h.pared === w.i && t0 + q.w / 2 > h.pos - 4 && t0 - q.w / 2 < h.pos + h.ancho + 4 && q.y + q.h > (h.alfeizar ?? 0) - 4 && q.y < (h.alfeizar ?? 0) + h.alto + 4) || murales.some(m => m.w === w && m.y1 > q.y && m.y0 < q.y + q.h && Math.abs(m.t - t0) < (m.a + q.w) / 2 + 3) || M.some(m => alto(m) && Math.hypot(m.x - (w.a[0] + w.dx * t0), m.z - (w.a[1] + w.dz * t0)) < (m.w + q.w) / 2); if (choca) return null;
    q.x = w.a[0] + w.dx * t0 + w.nx * (q.d / 2 + (extra?.sep ?? 0)); q.z = w.a[1] + w.dz * t0 + w.nz * (q.d / 2 + (extra?.sep ?? 0)); q.rot = w.rot * 180 / Math.PI; q.pared = w.letra; delete q.sep; murales.push({ w, t: t0, a: q.w, y0: q.y, y1: q.y + q.h }); M.push(q); return q; };
  if (cama) {
    for (const cama of camas()) for (const k of [1, -1]) { if (!quiere.has('mesita') || M.filter(o => o.tipo === 'mesita' && (!dosCamas || dist(o, [cama.x, cama.z]) < cama.d / 2 + 40)).length >= (!dosCamas && (est.id === 'equilibrio' || dos) ? 2 : 1)) break; const [x, z] = local(cama, k * (cama.w / 2 + 24), -cama.d / 2 + 20), o = crea('mesita', { x, z, rot: cama.rot }), guarda = zonas.splice(0); if (libreEn(o)) { M.push(o); if (seLlega()) M.push(crea('lampara_mesa', { x, z, rot: cama.rot, y: o.h })); else M.pop(); } zonas.push(...guarda); }
    if (cama.hace && cama.h > 100) { /* una litera taparía lo que se cuelgue detrás */ }
    else if (quiere.has('panel_lamas') && puede('taladrar')) pared(cama, 'panel_lamas', { w: cama.w + 40, h: Math.min(s.alto, 250, ...(s.salientes ?? []).filter(v => (v.y ?? 0) > 100).map(v => v.y)) }) && porque.push('Panel de lamas tras el cabecero: textura y algo menos de eco.');
    else pared(cama, 'cuadro', { w: 50, h: 70, y: 115, lamina: ESTRATEGIAS.findIndex(x => x.id === est.id) }, 0);
    if (quiere.has('alfombra')) { const [x, z] = local(cama, 0, 32); const o = crea('alfombra', { x, z, rot: cama.rot, w: Math.min(cama.w + 90, 200), d: 150 }); while (!cabe(s, esquinas(o, 4)) && o.w > 90) { o.w -= 5; const c = local(cama, 0, 32); let mejor = null; for (let q = -50; q <= 50; q += 10) { const [a, b] = local(cama, q, 32); o.x = a; o.z = b; if (cabe(s, esquinas(o, 4))) { if (mejor === null || Math.abs(q) < Math.abs(mejor)) mejor = q; } } [o.x, o.z] = mejor === null ? c : local(cama, mejor, 32); } if (cabe(s, esquinas(o))) M.push(o); }
  }
  if (mesa) {
    if (!tiene('silla')) { const S = [16, 0, -14].map(f => { const [x, z] = local(mesa, 0, mesa.d / 2 + f); return crea('silla', { x, z, rot: mesa.rot + 180 - (f > 0 ? 14 : 0) }); }); M.push(S.find(o => !zp.some(z => solapan(z, esquinas(o), 2))) ?? S[0]); /* si estorba a la puerta, metida bajo la mesa */ }
  }
  if (mesa && mesa.h <= 110) { // en un mueble propio más alto no se sabe a qué altura está el tablero
    const eq = res.equipo_mesa, mon = res.num_monitores != null && res.num_monitores !== '' ? +res.num_monitores : eq === 'portatil' ? 0 : 1; const nm = Math.min(mon, Math.max(0, Math.floor((mesa.w - 10) / 63))); if (nm < mon && !tiene('monitor')) porque.push(`Solo cabe${nm === 1 ? ' un monitor' : `n ${nm} monitores`} de los ${mon} que pides en una mesa de ${mesa.w} cm.`);
    if (!tiene('monitor')) for (let i = 0; i < nm; i++) pega('monitor', mesa, (i - (nm - 1) / 2) * 63 - (nm === 1 ? 6 : 0), -mesa.d / 2 + 18, { y: mesa.h });
    if (['portatil', 'los_dos'].includes(eq) && !tiene('portatil') && (nm < 2 || mesa.w >= 160)) pega('portatil', mesa, nm ? mesa.w / 2 - 22 : 0, nm ? -6 : 0, { y: mesa.h, rot: mesa.rot - (nm ? 18 : 0) });
    const justa = nm * 63 + 36 > mesa.w; if (!tiene('flexo')) pega('flexo', mesa, -mesa.w / 2 + (justa ? 12 : 14), justa ? mesa.d / 2 - 22 : -mesa.d / 2 + 22, { y: mesa.h, rot: mesa.rot + 30 });
    if (!sin.has('luces_color') && (quiere.has('tira_led') || nm)) pared(mesa, 'tira_led', { w: Math.min(100, mesa.w - 20), y: mesa.h + 22 }) && porque.push('LED cálido oculto tras el monitor: menos contraste con la pared al trabajar de noche.');
    const pm = res.pared_mesa ?? (quiere.has('tablero_perforado') ? 'rejilla' : 'balda'); if (puede('taladrar')) { if (pm === 'rejilla') pared(mesa, 'tablero_perforado', { y: mesa.h + 52, h: 50 }); else if (pm === 'cartel') pared(mesa, 'cuadro', { w: 70, h: 50, y: mesa.h + 55, lamina: 1 }); else if (pm !== 'vacia') pared(mesa, 'balda', { w: Math.min(100, mesa.w - 20), y: mesa.h + 66 }); }
    const w = ventanas.map(h => ps[h.pared]).find(v => Math.abs(Math.sin(mesa.rot * Math.PI / 180) * v.nx + Math.cos(mesa.rot * Math.PI / 180) * v.nz) < .3); if (w) porque.push('Escritorio de lado a la ventana: luz natural sin reflejos en la pantalla.');
  }
  if ((suyo.has('cortina') || quiere.has('cortina') && puede('taladrar')) && !tiene('cortina')) for (const h of ventanas) { const w = ps[h.pared], a = Math.min(h.ancho + 50, w.L - 4), t = Math.max(a / 2 + 2, Math.min(w.L - a / 2 - 2, h.pos + h.ancho / 2)), obst = M.some(o => enSuelo(o) && !C[o.tipo].pared && solapan(esquinas(o), rect({ x: w.a[0] + w.dx * t, z: w.a[1] + w.dz * t, rot: w.rot * 180 / Math.PI }, -a / 2, a / 2, 0, 14))), y1 = Math.min(s.alto - 6, h.alfeizar + h.alto + 14), y0 = obst ? Math.max(3, h.alfeizar - 8) : 3; M.push(crea('cortina', { w: a, h: y1 - y0, y: y0, x: w.a[0] + w.dx * t + w.nx * 8, z: w.a[1] + w.dz * t + w.nz * 8, rot: w.rot * 180 / Math.PI, pared: w.letra })); }
  if (!tiene('lampara_techo') && puede('lampara')) { const p = puntos(s), x = (Math.min(...p.map(q => q[0])) + Math.max(...p.map(q => q[0]))) / 2, z = (Math.min(...p.map(q => q[1])) + Math.max(...p.map(q => q[1]))) / 2; if (dentro(s, x, z)) M.push(crea('lampara_techo', { x, z, y: s.alto - 40 })); }
  if (quiere.has('lampara_pie')) buscar(crea('lampara_pie'), (o, w, t, e) => (e < 6 ? 4 : 0) + (cama ? -dist(o, [cama.x, cama.z]) / 90 : 0));
  if (quiere.has('planta')) { const o = crea('planta', { w: 45, d: 45, h: 110 }); buscar(o, (o, w, t, e) => (e < 6 ? 4 : 0) - (ventanas.length ? dist(o, centro(ventanas[0])) / 60 : 0)); }
  if (quiere.has('puff')) buscar(crea('puff', { w: 50, d: 50 }), (o, w, t, e) => ventanas.length ? -dist(o, centro(ventanas[0])) / 100 : 0);
  if (quiere.has('cesto')) buscar(crea('cesto'), (o, w, t, e) => e < 6 ? 3 : 0);
  const ar = M.find(o => o.tipo === 'armario'); if (ar) porque.push(`Armario de ${ar.w} cm lejos de la ventana, con ${holgura(ar)} cm libres delante para abrirlo.`);
  if (est.reserva) for (const o of camas()) if (!o.bloqueado) { const r = o.rot * Math.PI / 180; o.w -= ESTRUCTURA[0]; o.d -= ESTRUCTURA[1]; o.x -= Math.sin(r) * ESTRUCTURA[1] / 2; o.z -= Math.cos(r) * ESTRUCTURA[1] / 2; } // se dibuja con su medida y queda libre lo que crece la estructura real
  const avisos = revisar(e), paso = cama && !avisos.some(a => a.id === cama.id && /lateral|No se llega/.test(a.t)), supuestos = [...new Set(M.filter(o => o.bloqueado && !puestos.has(o.id)).map(o => enFrase(o.nombre)))];
  const L2 = camas(); if (dosCamas && L2.length > 1) porque.push(`Dos camas de ${[...new Set(L2.map(o => o.w))].join(' y ')} cm${L2.every(c => !avisos.some(a => a.id === c.id && /lateral|No se llega/.test(a.t))) ? ', con paso al menos por un lado de cada una' : ''}.`);
  else if (cama?.hace) porque.push(`Cuento con ${enFrase(cama.nombre)} como cama.`);
  else if (cama) { const n = dos && paso ? ladosCama(s, M, cama) : 0; porque.push(`Cama de ${cama.w} cm${!dos || cama.bloqueado ? '' : cama.w >= 135 ? ', para dos' : ' (una para dos no cabe dejando paso)'}${n > 1 ? ', con paso por los dos lados' : n ? ', con paso solo por un lado: uno tendrá que pasar por encima del otro' : paso ? ', con paso al menos por un lado' : ''}.`); }
  if (supuestos.length) porque.unshift(`Cuento con lo que se queda: ${supuestos.join(', ')}. No sé sus medidas: colócalo antes en Diseño con las tuyas y acertaré más.`);
  e.estilo = estilo.id; return { escena: e, porque, falta, avisos };
}
