// Motor de propuestas: convierte la encuesta en estilo + lista de piezas y las coloca cumpliendo las holguras.
import { paredes, dentro, puntos, salientes } from './sala.js';
import { CATALOGO as C, nuevo, pintar, esquinas } from './muebles.js';

export const R = {}; export const cargarReglas = r => r.reglas.forEach(x => { R[x.id] = x; });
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
export function frente(o, cm) { const m = o.tipo === 'escritorio' ? Math.min(o.w / 2, 60) : o.w / 2; return rect(o, -m, m, o.d / 2, o.d / 2 + cm); }
const holgura = o => ({ cama: 0, escritorio: min('silla_retranqueo', 60), armario: min('frente_armario', 60), comoda: min('frente_cajones', 70), estanteria: 45, butaca: 35 })[o.tipo] ?? 0;
export function zonaPuerta(s, h) { const w = paredes(s)[h.pared]; if (!w) return null; const p = (t, n) => [w.a[0] + w.dx * t + w.nx * n, w.a[1] + w.dz * t + w.nz * n]; return [p(h.pos, 0), p(h.pos + h.ancho, 0), p(h.pos + h.ancho, h.ancho), p(h.pos, h.ancho)]; }
const cabe = (s, P) => { const cx = P.reduce((a, p) => a + p[0], 0) / 4, cz = P.reduce((a, p) => a + p[1], 0) / 4, k = .985; return P.every((p, i) => { const q = P[(i + 1) % 4]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]].every(t => dentro(s, cx + (t[0] - cx) * k, cz + (t[1] - cz) * k)); }); };

// Puertas y ventanas que ocupan el mismo trozo de pared
export function pisados(s) { const ps = paredes(s), L = []; s.huecos.forEach((a, i) => s.huecos.slice(i + 1).forEach(b => { if (a.pared !== b.pared || !ps[a.pared] || a.pos >= b.pos + b.ancho || b.pos >= a.pos + a.ancho || (a.alfeizar ?? 0) >= (b.alfeizar ?? 0) + b.alto || (b.alfeizar ?? 0) >= (a.alfeizar ?? 0) + a.alto) return; const l = ps[a.pared].letra; L.push(a.tipo === b.tipo ? `Dos ${a.tipo}s de la pared ${l} se pisan.` : `La puerta y la ventana de la pared ${l} se pisan.`); })); return [...new Set(L)]; }
// Pone el mueble nuevo en un hueco libre: los que van con la espalda a la pared, pegados a una; el resto, cerca del centro; si no hay, lo deja donde estaba y devuelve false
export function sitioLibre(e, o) {
  if (!enSuelo(o) || C[o.tipo].pared) return true; const s = e.sala, M = [...e.muebles.filter(enSuelo), ...salientes(s).filter(p => p.y < o.h)].map(m => esquinas(m)), Z = s.huecos.filter(h => h.tipo === 'puerta').map(h => zonaPuerta(s, h)).filter(Boolean), P = [], x0 = o.x, z0 = o.z, r0 = o.rot;
  if (/^(cama|escritorio|armario|comoda|estanteria|mesita)$/.test(o.tipo)) for (const w of paredes(s)) for (let i = 0; i * 5 < w.L / 2; i++) for (const t of i ? [w.L / 2 - i * 5, w.L / 2 + i * 5] : [w.L / 2]) {
    if (C[o.tipo].alto && s.huecos.some(h => h.tipo === 'ventana' && h.pared === w.i && t + o.w / 2 > h.pos && t - o.w / 2 < h.pos + h.ancho)) continue; // no tapar la ventana
    P.push([w.a[0] + w.dx * t + w.nx * (o.d / 2 + 2.5), w.a[1] + w.dz * t + w.nz * (o.d / 2 + 2.5), w.rot * 180 / Math.PI]);
  }
  const G = []; for (let x = 10; x < s.ancho; x += 5) for (let z = 10; z < s.fondo; z += 5) G.push([x, z, r0, Math.hypot(x - x0, z - z0)]); G.sort((a, b) => a[3] - b[3]);
  for (const [x, z, r] of [...P, ...G, ...G.map(q => [q[0], q[1], r0 + 90])]) { o.x = x; o.z = z; o.rot = r; const Q = esquinas(o, 2); if (cabe(s, Q) && ![...M, ...Z].some(m => solapan(Q, m, 0))) return true; }
  o.x = x0; o.z = z0; o.rot = r0; return false;
}

export function revisar(e) { // avisos de la escena actual
  const a = [], s = e.sala, M = e.muebles.filter(enSuelo), ps = paredes(s);
  for (const o of M) if (!cabe(s, esquinas(o))) a.push({ g: 2, id: o.id, t: `${o.nombre} se sale de la habitación o atraviesa una pared.` });
  M.forEach((o, i) => M.slice(i + 1).forEach(q => { if ([o, q].some(m => m.tipo === 'escritorio') && [o, q].some(m => m.tipo === 'silla' || (['torre', 'cesto'].includes(m.tipo) && m.h < 66))) return; if (solapan(esquinas(o), esquinas(q), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} y ${q.nombre} se pisan.` }); }));
  for (const h of s.huecos) {
    if (h.tipo === 'puerta') { const z = zonaPuerta(s, h); if (z) for (const o of M) if (solapan(z, esquinas(o), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} estorba a la puerta al abrirse.` }); }
    else for (const o of M) { const w = ps[h.pared]; if (!w || o.h < h.alfeizar + 15 || C[o.tipo].pared) continue; const t = (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz, n = (o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz; if (n < 70 && t + o.w / 2 > h.pos + 5 && t - o.w / 2 < h.pos + h.ancho - 5 && C[o.tipo].alto) a.push({ g: 1, id: o.id, t: `${o.nombre} tapa la ventana.` }); }
  }
  for (const o of M) {
    const h = holgura(o); if (h) { const F = frente(o, h), q = M.find(q => q !== o && q.tipo !== 'silla' && q.tipo !== 'puff' && solapan(F, esquinas(q), 3)); if (q || !cabe(s, F)) a.push({ g: 1, id: o.id, t: `Delante de ${o.nombre.toLowerCase()} hacen falta ${h} cm libres${q ? ` y lo impide ${q.nombre.toLowerCase()}` : ''}.` }); }
    if (o.tipo === 'cama') { const l = min('lateral_cama', 46), lado = k => { const Z = rect(o, k > 0 ? o.w / 2 : -o.w / 2 - l, k > 0 ? o.w / 2 + l : -o.w / 2, -o.d / 2 + 55, o.d / 2); return cabe(s, Z) && !M.some(q => q !== o && solapan(Z, esquinas(q), 3)); }; if (!lado(1) && !lado(-1)) a.push({ g: 1, id: o.id, t: `La cama no tiene ningún lateral con ${l} cm para entrar y hacerla.` }); }
    if (o.tipo === 'escritorio') { const f = R.altura_escritorio, fo = R.fondo_escritorio; if (Math.abs(o.h - (f?.valor ?? 72)) > 6) a.push({ g: 0, id: o.id, t: `Escritorio a ${o.h} cm: lo recomendable ronda los ${f?.valor ?? 72} cm.` }); if (fo && o.d < fo.minimo_aceptable) a.push({ g: 0, id: o.id, t: `Escritorio de ${o.d} cm de fondo: el mínimo cómodo con monitor es ${fo.minimo_aceptable} cm.` });
      for (const v of s.huecos.filter(h => h.tipo === 'ventana')) { const w = ps[v.pared]; if (!w) continue; const f2 = Math.sin(o.rot * Math.PI / 180) * w.nx + Math.cos(o.rot * Math.PI / 180) * w.nz; if (f2 < -.8) a.push({ g: 0, id: o.id, t: 'La ventana queda a tu espalda: habrá reflejos en la pantalla. Mejor de lado.' }); } }
  }
  for (const p of salientes(s)) for (const o of e.muebles) if (o.y < p.y + p.h && o.y + o.h > p.y + 1 && !C[o.tipo].encima && !C[o.tipo].plano && solapan(esquinas(p), esquinas(o), 2)) a.push({ g: 2, id: o.id, t: `${o.nombre} choca con ${p.nombre === 'Viga' ? 'la viga' : 'el pilar'}.` });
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

// Prueba varias tallas de cama y órdenes de colocación y se queda con la primera sin pegas (o la que menos tenga)
export function proponer(base, estilo, est, res = {}) {
  let mejor = null; const ordenes = [est.orden, ['cama', 'escritorio', ...est.orden.filter(t => t !== 'cama' && t !== 'escritorio')], ['escritorio', 'armario', 'cama', ...est.orden.filter(t => !['cama', 'escritorio', 'armario'].includes(t))]];
  for (const tope of [999, 105, 90]) for (const orden of ordenes) { const r = intento(base, estilo, { ...est, orden, tope }, res), n = r.avisos.reduce((a, x) => a + x.g, 0) + 3 * r.porque.filter(t => t.startsWith('No me cabe')).length; if (!mejor || n < mejor.n) mejor = { ...r, n }; if (!n) return r; }
  return mejor;
}
function intento(base, estilo, est, res) {
  const e = structuredClone(base), s = e.sala, ps = paredes(s), P = estilo.paleta, area = (() => { const p = puntos(s); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a) / 2e4; })();
  const sin = new Set([].concat(res.no_soporto ?? [])), permite = new Set([].concat(res.permitido ?? ['taladrar', 'pintar'])), porque = [], tiene = t => M.some(o => o.tipo === t);
  const M = e.muebles = e.muebles.filter(o => o.bloqueado);
  const puede = k => !res.permitido || permite.has(k);
  if (puede('pintar')) { s.colorPared = P.pared; s.colorAcento = P.acento; } else porque.push('No toco la pintura porque no está permitido.');
  if (puede('suelo') && res.permitido) s.colorSuelo = P.suelo;
  e.luzK = estilo.luzK;
  const ventanas = s.huecos.filter(h => h.tipo === 'ventana' && ps[h.pared]), puertas = s.huecos.filter(h => h.tipo === 'puerta' && ps[h.pared]), centro = h => { const w = ps[h.pared], t = h.pos + h.ancho / 2; return [w.a[0] + w.dx * t, w.a[1] + w.dz * t]; };
  const zp = puertas.map(h => zonaPuerta(s, h)), zonas = [], sal = salientes(s);
  const libreEn = o => { const B = esquinas(o), h = holgura(o); if (!cabe(s, B) || zp.some(z => solapan(z, B)) || sal.some(p => o.h > p.y && solapan(esquinas(p), B))) return false; const suelo = M.filter(enSuelo);
    if (suelo.some(q => solapan(B, esquinas(q)) || (holgura(q) && solapan(frente(q, holgura(q)), B)))) return false;
    if (zonas.some(z => solapan(z, B))) return false; if (h) { const F = frente(o, h); if (!cabe(s, F) || suelo.some(q => q.tipo !== 'silla' && solapan(F, esquinas(q)))) return false; } return true; };
  const enVentana = (w, t, o, y0 = 0) => ventanas.some(h => h.pared === w.i && t + o.w / 2 > h.pos - 3 && t - o.w / 2 < h.pos + h.ancho + 3 && y0 + o.h > h.alfeizar);
  const buscar = (o, nota) => { let mejor = null; for (const w of ps) { const A = o.w / 2 + 1, Z = w.L - A; if (Z < A) continue; const ts = []; for (let t = A; t < Z; t += 8) ts.push(t); ts.push(Z);
      for (const t of ts) { o.x = w.a[0] + w.dx * t + w.nx * (o.d / 2 + 2); o.z = w.a[1] + w.dz * t + w.nz * (o.d / 2 + 2); o.rot = w.rot * 180 / Math.PI; if (C[o.tipo].alto && enVentana(w, t, o) || !libreEn(o)) continue; const n = nota(o, w, t, Math.min(t - A, Z - t)); if (!mejor || n > mejor.n) mejor = { n, x: o.x, z: o.z, rot: o.rot, w, t }; } }
    if (!mejor) return null; Object.assign(o, { x: mejor.x, z: mejor.z, rot: mejor.rot }); M.push(o); return mejor; };
  const dist = (o, p) => Math.hypot(o.x - p[0], o.z - p[1]), crea = (t, x) => pintar(nuevo(t, x), P);
  const notas = {
    cama: (o, w, t, esq) => { let n = 0; for (const h of puertas) n += Math.min(dist(o, centro(h)), 350) / 35; if (ventanas.some(h => h.pared === w.i)) n -= 3; const lat = k => { const Z = rect(o, k > 0 ? o.w / 2 : -o.w / 2 - 55, k > 0 ? o.w / 2 + 55 : -o.w / 2, -20, o.d / 2); return cabe(s, Z) && !M.filter(enSuelo).some(q => solapan(Z, esquinas(q))); }, L = lat(1) + lat(-1); if (!L) return -99; n += est.id === 'equilibrio' ? L * (area > 11 ? 4 : 1.5) : esq < 6 ? 5 : 0; return n; },
    escritorio: (o, w, t, esq) => { let n = 0; for (const h of ventanas) { const v = ps[h.pared], f = w.nx * v.nx + w.nz * v.nz, d = dist(o, centro(h)); n += (Math.abs(f) < .3 ? 7 : f > 0 ? 3 : -5) - d / 60; } return n + (esq < 6 ? 1.5 : 0); },
    armario: (o, w, t, esq) => { let n = esq < 6 ? 5 : 0; for (const h of ventanas) n += Math.min(dist(o, centro(h)), 400) / 90; return n; },
    otro: (o, w, t, esq) => (esq < 6 ? 3 : 0) + (ventanas.length ? dist(o, centro(ventanas[0])) / 200 : 0),
  };
  const quiere = new Set(['cama', 'escritorio', 'armario', ...estilo.piezas]); if ([].concat(res.guardar ?? []).some(k => ['libros', 'coleccion'].includes(k))) quiere.add('estanteria'); if ([].concat(res.guardar ?? []).includes('ropa')) quiere.add('comoda');
  if (est.id === 'despejada') ['butaca', 'puff', 'banco', 'estanteria'].forEach(k => quiere.delete(k));
  const tallas = { cama: [150, 135, 105, 90].filter(w => est.id === 'equilibrio' ? w <= (area > 13 ? 150 : area > 9 ? 135 : 105) : w <= (area > 12 ? 135 : 105)).filter(w => w <= est.tope).map(w => ({ w })), escritorio: (est.id === 'estudio' ? [160, 140, 120, 100] : [140, 120, 100]).map(w => ({ w, d: 70 })).concat([{ w: 100, d: 60 }]), armario: [150, 100, 60].map(w => ({ w })), estanteria: [80, 60, 40].map(w => ({ w })), comoda: [{ w: 80 }, { w: 60 }], butaca: [{}], banco: [{ w: 100 }] };
  if (+res.altura_personal > 185) tallas.cama = tallas.cama.map(x => ({ ...x, d: 208 }));
  for (const t of est.orden) { if (!quiere.has(t) || tiene(t)) continue; let r = null; for (const k of tallas[t]) { const o = crea(t, k); r = buscar(o, notas[t] ?? notas.otro); if (r) { if (t === 'cama') { const lados = [1, -1].map(q => rect(o, q > 0 ? o.w / 2 : -o.w / 2 - 50, q > 0 ? o.w / 2 + 50 : -o.w / 2, -o.d / 2 + 50, o.d / 2)).filter(Z => cabe(s, Z) && !M.filter(q => q !== o && enSuelo(q)).some(q => solapan(Z, esquinas(q)))); if (lados[0]) zonas.push(lados[0]); } break; } }
    if (!r && ['cama', 'escritorio', 'armario'].includes(t)) porque.push(`No me cabe un ${C[t].n.toLowerCase()} respetando los pasos; hay que revisar medidas.`); }
  const local = (o, x, z) => rect(o, x, x, z, z)[0], pega = (t, o, x, z, extra = {}) => { const [a, b] = local(o, x, z), q = crea(t, { rot: o.rot, ...extra }); q.x = a; q.z = b; M.push(q); return q; };
  const cama = M.find(o => o.tipo === 'cama'), mesa = M.find(o => o.tipo === 'escritorio');
  const murales = [], pared = (o, t, extra, x = 0, atras = o.d / 2 + 2) => { const q = crea(t, { rot: o.rot, ...extra }); const w = ps.reduce((m, w) => { const c = Math.sin(o.rot * Math.PI / 180) * w.nx + Math.cos(o.rot * Math.PI / 180) * w.nz, d = Math.abs((o.x - w.a[0]) * w.nx + (o.z - w.a[1]) * w.nz); return c > .9 && d < m.d ? { d, w } : m; }, { d: 1e9 }).w; if (!w) return null; const t0 = Math.max(q.w / 2 + 1, Math.min(w.L - q.w / 2 - 1, (o.x - w.a[0]) * w.dx + (o.z - w.a[1]) * w.dz + x)); if (q.w > w.L) return null;
    const choca = s.huecos.some(h => h.pared === w.i && t0 + q.w / 2 > h.pos - 4 && t0 - q.w / 2 < h.pos + h.ancho + 4 && q.y + q.h > (h.alfeizar ?? 0) - 4 && q.y < (h.alfeizar ?? 0) + h.alto + 4) || murales.some(m => m.w === w && m.y1 > q.y && m.y0 < q.y + q.h && Math.abs(m.t - t0) < (m.a + q.w) / 2 + 3) || M.some(m => C[m.tipo].alto && Math.hypot(m.x - (w.a[0] + w.dx * t0), m.z - (w.a[1] + w.dz * t0)) < (m.w + q.w) / 2); if (choca) return null;
    q.x = w.a[0] + w.dx * t0 + w.nx * (q.d / 2 + (extra?.sep ?? 0)); q.z = w.a[1] + w.dz * t0 + w.nz * (q.d / 2 + (extra?.sep ?? 0)); q.rot = w.rot * 180 / Math.PI; q.pared = w.letra; delete q.sep; murales.push({ w, t: t0, a: q.w, y0: q.y, y1: q.y + q.h }); M.push(q); return q; };
  if (cama) {
    for (const k of [1, -1]) { if (!quiere.has('mesita') || M.filter(o => o.tipo === 'mesita').length >= (est.id === 'equilibrio' ? 2 : 1)) break; const [x, z] = local(cama, k * (cama.w / 2 + 24), -cama.d / 2 + 20), o = crea('mesita', { x, z, rot: cama.rot }), guarda = zonas.splice(0); if (libreEn(o)) { M.push(o); M.push(crea('lampara_mesa', { x, z, rot: cama.rot, y: o.h })); } zonas.push(...guarda); }
    if (quiere.has('panel_lamas') && puede('taladrar')) pared(cama, 'panel_lamas', { w: cama.w + 40, h: Math.min(s.alto, 250, ...(s.salientes ?? []).filter(v => (v.y ?? 0) > 100).map(v => v.y)) }) && porque.push('Panel de lamas tras el cabecero: textura y algo menos de eco.');
    else pared(cama, 'cuadro', { w: 50, h: 70, y: 115, lamina: ESTRATEGIAS.findIndex(x => x.id === est.id) }, 0);
    if (quiere.has('alfombra')) { const [x, z] = local(cama, 0, 32); const o = crea('alfombra', { x, z, rot: cama.rot, w: Math.min(cama.w + 90, 200), d: 150 }); while (!cabe(s, esquinas(o, 4)) && o.w > 90) { o.w -= 5; const c = local(cama, 0, 32); let mejor = null; for (let q = -50; q <= 50; q += 10) { const [a, b] = local(cama, q, 32); o.x = a; o.z = b; if (cabe(s, esquinas(o, 4))) { if (mejor === null || Math.abs(q) < Math.abs(mejor)) mejor = q; } } [o.x, o.z] = mejor === null ? c : local(cama, mejor, 32); } if (cabe(s, esquinas(o))) M.push(o); }
  }
  if (mesa) {
    if (!tiene('silla')) { const [x, z] = local(mesa, 0, mesa.d / 2 + 16); M.push(crea('silla', { x, z, rot: mesa.rot + 180 - 14 })); }
    const eq = res.equipo_mesa, mon = res.num_monitores != null && res.num_monitores !== '' ? +res.num_monitores : eq === 'portatil' ? 0 : 1; const nm = Math.min(mon, Math.floor((mesa.w - 20) / 62));
    if (!tiene('monitor')) for (let i = 0; i < nm; i++) pega('monitor', mesa, (i - (nm - 1) / 2) * 63 - (nm === 1 ? 6 : 0), -mesa.d / 2 + 18, { y: mesa.h });
    if (['portatil', 'los_dos'].includes(eq) && !tiene('portatil') && (nm < 2 || mesa.w >= 160)) pega('portatil', mesa, nm ? mesa.w / 2 - 22 : 0, nm ? -6 : 0, { y: mesa.h, rot: mesa.rot - (nm ? 18 : 0) });
    if (!tiene('flexo')) pega('flexo', mesa, -mesa.w / 2 + 14, -mesa.d / 2 + 22, { y: mesa.h, rot: mesa.rot + 30 });
    if (!sin.has('luces_color') && (quiere.has('tira_led') || nm)) pared(mesa, 'tira_led', { w: Math.min(100, mesa.w - 20), y: mesa.h + 22 }) && porque.push('LED cálido oculto tras el monitor: menos contraste con la pared al trabajar de noche.');
    const pm = res.pared_mesa ?? (quiere.has('tablero_perforado') ? 'rejilla' : 'balda'); if (puede('taladrar')) { if (pm === 'rejilla') pared(mesa, 'tablero_perforado', { y: mesa.h + 52, h: 50 }); else if (pm === 'cartel') pared(mesa, 'cuadro', { w: 70, h: 50, y: mesa.h + 55, lamina: 1 }); else if (pm !== 'vacia') pared(mesa, 'balda', { w: Math.min(100, mesa.w - 20), y: mesa.h + 66 }); }
    const w = ventanas.map(h => ps[h.pared]).find(v => Math.abs(Math.sin(mesa.rot * Math.PI / 180) * v.nx + Math.cos(mesa.rot * Math.PI / 180) * v.nz) < .3); if (w) porque.push('Escritorio de lado a la ventana: luz natural sin reflejos en la pantalla.');
  }
  if (quiere.has('cortina') && !tiene('cortina') && puede('taladrar')) for (const h of ventanas) { const w = ps[h.pared], a = Math.min(h.ancho + 50, w.L - 4), t = Math.max(a / 2 + 2, Math.min(w.L - a / 2 - 2, h.pos + h.ancho / 2)), obst = M.some(o => enSuelo(o) && !C[o.tipo].pared && solapan(esquinas(o), rect({ x: w.a[0] + w.dx * t, z: w.a[1] + w.dz * t, rot: w.rot * 180 / Math.PI }, -a / 2, a / 2, 0, 14))), y1 = Math.min(s.alto - 6, h.alfeizar + h.alto + 14), y0 = obst ? Math.max(3, h.alfeizar - 8) : 3; M.push(crea('cortina', { w: a, h: y1 - y0, y: y0, x: w.a[0] + w.dx * t + w.nx * 8, z: w.a[1] + w.dz * t + w.nz * 8, rot: w.rot * 180 / Math.PI, pared: w.letra })); }
  if (!tiene('lampara_techo') && puede('lampara')) { const p = puntos(s), x = (Math.min(...p.map(q => q[0])) + Math.max(...p.map(q => q[0]))) / 2, z = (Math.min(...p.map(q => q[1])) + Math.max(...p.map(q => q[1]))) / 2; if (dentro(s, x, z)) M.push(crea('lampara_techo', { x, z, y: s.alto - 40 })); }
  if (quiere.has('lampara_pie')) buscar(crea('lampara_pie'), (o, w, t, e) => (e < 6 ? 4 : 0) + (cama ? -dist(o, [cama.x, cama.z]) / 90 : 0));
  if (quiere.has('planta')) { const o = crea('planta', { w: 45, d: 45, h: 110 }); buscar(o, (o, w, t, e) => (e < 6 ? 4 : 0) - (ventanas.length ? dist(o, centro(ventanas[0])) / 60 : 0)); }
  if (quiere.has('puff')) buscar(crea('puff', { w: 50, d: 50 }), (o, w, t, e) => ventanas.length ? -dist(o, centro(ventanas[0])) / 100 : 0);
  if (quiere.has('cesto')) buscar(crea('cesto'), (o, w, t, e) => e < 6 ? 3 : 0);
  const ar = M.find(o => o.tipo === 'armario'); if (ar) porque.push(`Armario de ${ar.w} cm lejos de la ventana, con ${holgura(ar)} cm libres delante para abrirlo.`);
  if (cama) porque.push(`Cama de ${cama.w} cm, apartada de la puerta y con paso al menos por un lado.`);
  e.estilo = estilo.id; return { escena: e, porque, avisos: revisar(e) };
}
