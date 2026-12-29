// Versión web: la persona pasa sus fotos y este texto a su propia IA (ChatGPT, Claude, Gemini) y pega aquí la respuesta.
// La IA describe el cuarto como se ve (pared + distancia a su esquina izquierda); las coordenadas las calcula la app.
import { paredes, puntos, dentro } from './sala.js';
import { CATALOGO as C, nuevo } from './muebles.js';
import { NOMBRES } from './modelos.js';
import { apoyar, aPared } from './escena.js';
import { FORMAS, FORMATO_PIEZAS, VA, HACE, adivina, desdeIA, limpiarPropio } from './propios.js';

const FUERA = new Set(['maletin', 'letrero', 'vinilos', 'tira_led']), MODELOS = { cama: ['canape'], escritorio: ['cajoneras'], silla: ['brazos'], armario: ['empotrado'], lampara_techo: ['ventilador'], cortina: ['estor'], mesita: ['lisa'], lampara_mesa: ['metal'], flexo: ['led'], cesto: ['rejilla'], puff: ['pera'] };
const lista = () => Object.entries(C).filter(([k, c]) => !FUERA.has(k) && !c.oculto).map(([k, c]) => `${k} (${c.n}, ${c.w}x${c.d}x${c.h}${MODELOS[k] ? '; modelo opcional: ' + MODELOS[k].map(m => `"${m}" = ${NOMBRES[k][m]}`).join(', ') : ''})`).join('\n');

// medido: la persona ya ha puesto sus medidas en la app; fotos: nombres de las que tiene hechas
export function textoIA(sala, medido, fotos) {
  const P = paredes(sala), L = P.map(w => `${w.letra} ${Math.round(w.L)} cm`).join(', ');
  return `Te paso fotos de mi habitación. Quiero que la describas en un JSON para montarla en 3D en una app. Mira todas las fotos antes de contestar.

CÓMO SE NOMBRAN LAS PAREDES
Las paredes son ${P.map(w => w.letra).join(', ')}. Desde dentro, mirando de frente a la A y girando hacia la derecha vienen las demás en orden. La esquina izquierda de cada pared, mirándola de frente desde dentro, es la que comparte con la anterior.
${fotos.length ? 'Cada foto lleva escrito qué es. Son estas: ' + fotos.join('; ') + '.' : 'La pared A es la de la puerta, si no te digo otra cosa.'} "Esquina X-Y" significa que la foto está hecha DESDE esa esquina mirando a la contraria.

MEDIDAS
${medido ? `Medidas reales, no las cambies: paredes ${L}; altura del techo ${sala.alto} cm.${sala.huecos.length ? ' Puertas y ventanas que tengo apuntadas (respétalas salvo que las fotos digan claramente otra cosa): ' + JSON.stringify(sala.huecos.map(q => ({ tipo: q.tipo, pared: P[q.pared]?.letra, izq: q.pos, ancho: q.ancho, alto: q.alto, ...(q.tipo === 'ventana' && { desde_suelo: q.alfeizar }) }))) + '.' : ''}` : 'No he medido. Calcula las medidas comparando con cosas de tamaño conocido: una puerta mide unos 203 cm de alto y 73-83 de ancho, un colchón 190-200 de largo, un escritorio 73-75 de alto, un techo normal 250. La habitación es rectangular: A y C miden igual, B y D también.'}

REGLAS
- Todo en centímetros y números enteros.
- "izq" es la distancia desde la esquina izquierda de esa pared hasta el borde izquierdo del objeto. Comprueba que izq + ancho no pasa del largo de la pared.
- "ancho" se mide a lo largo de la pared, "fondo" es lo que sale hacia dentro y "sep" es el hueco entre la pared y la parte de atrás (0 si está pegado).
- La cama va en la pared donde está el cabecero: "ancho" es el ancho del colchón y "fondo" su largo.
- "gira" en grados: 0 es de espaldas a la pared, 180 mirando a ella. Una silla metida en el escritorio suele ser 180.
- Lo que está encima de otro mueble (monitor, lámpara de mesa, flexo...) lleva la pared e izq de donde se ve, y "sep" para que caiga encima.
- Los que van colgados (cuadro, espejo, balda, cortina, radiador...) llevan "altura": del suelo a su borde de abajo. En los demás no hace falta, la app los apoya sola.
- Un armario empotrado lleva "modelo":"empotrado" y "fondo":5, porque el resto queda dentro del muro.
- Una lámpara de techo se sitúa como lo demás: pared, izq y "sep" hasta esa pared.
- "bisagra": el lado en que están las bisagras de la puerta, mirándola desde dentro. "color" es el que más se ve.
- En "salientes" van los pilares (del suelo al techo) y las vigas (pegadas al techo; "alto" es lo que baja). "fondo" es lo que salen de la pared. No restan largo a la pared. Los muebles no pueden atravesarlos.
- Si hay folios blancos pegados en la pared, son A4 (21 x 29,7 cm) para calcular la escala: úsalos y no los incluyas.
- Pon solo lo que se vea en las fotos. No inventes ni añadas decoración. Si un mueble no está en la lista de tipos, no lo cambies por otro ni te lo saltes: ponlo con "tipo":"propio", como se explica más abajo.
- Antes de contestar comprueba en dos fotos distintas en qué pared está cada cosa y que los muebles grandes no se pisan.
- En "dudas" escribe hasta 5 medidas que convendría comprobar con el metro, en frases cortas.

TIPOS DE MUEBLE (ancho x fondo x alto habituales)
${lista()}

MUEBLES QUE NO ESTÁN EN LA LISTA (sofá, litera, tele, zapatero, nevera, piano...)
Llevan "tipo":"propio", las medidas y la pared como los demás, y además:
- "nombre": cómo se llama, en dos o tres palabras.
- "forma": la que más se parece de estas: ${Object.entries(FORMAS).map(([k, f]) => `${k} (${f.n.toLowerCase()})`).join(', ')}.
- "va": "suelo", "pared" si cuelga (con "altura") o "encima" si se apoya en otro mueble.
- "hace", solo si cumple esa función: ${Object.keys(HACE).join(', ')}. Una litera hace de cama.
- "piezas", solo si ninguna forma lo representa bien. ${FORMATO_PIEZAS}

FORMATO: contesta solo con el JSON, completo, sin explicaciones. Este ejemplo es de otra habitación, no copies sus valores:
{"sala":{"ancho_A":320,"ancho_B":400,"alto":250,"suelo":"parquet | baldosa | hormigon","color_suelo":"#c09a6b","color_paredes":"#ece8e0"},
"huecos":[{"tipo":"puerta","pared":"A","izq":20,"ancho":80,"alto":203,"bisagra":"izq | der"},{"tipo":"ventana","pared":"C","izq":95,"ancho":130,"alto":125,"desde_suelo":95}],
"salientes":[{"tipo":"pilar","pared":"B","izq":0,"ancho":30,"fondo":20},{"tipo":"viga","pared":"C","izq":0,"ancho":320,"fondo":20,"alto":20}],
"muebles":[{"tipo":"cama","pared":"C","izq":0,"sep":0,"ancho":90,"fondo":198,"alto":50,"gira":0,"color":"#ffffff"},{"tipo":"cuadro","pared":"D","izq":120,"ancho":50,"fondo":3,"alto":70,"altura":115,"color":"#222222"},{"tipo":"propio","nombre":"Zapatero","forma":"puertas","va":"suelo","pared":"B","izq":200,"sep":0,"ancho":70,"fondo":30,"alto":100,"color":"#e8e4da"}],
"dudas":["Ancho de la pared B"]}`;
}

// Saca el JSON aunque venga con texto alrededor, comillas tipográficas o comas de más
export function sacarJSON(t) {
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0) throw Error('ahí no hay ningún JSON; copia la respuesta entera de la IA'); if (b <= a) throw Error('la respuesta está cortada; pídele a la IA que la repita entera');
  const s = t.slice(a, b + 1); for (const f of [x => x, x => x.replace(/[“”]/g, '"').replace(/\u00a0/g, ' ').replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([}\]])/g, '$1')]) try { return JSON.parse(f(s)); } catch { /* se prueba la siguiente limpieza */ }
  throw Error('la respuesta está cortada o mal escrita; pídele a la IA que la repita entera');
}

const N = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(n) ? n : null; }, lim = (v, a, b) => Math.max(a, Math.min(b, v)), arr = v => (Array.isArray(v) ? v : []).filter(q => q && typeof q === 'object').slice(0, 80);
// Un mueble que no está en el catálogo: la forma que diga la IA o la que sugiera su nombre, y sus piezas si vienen bien
function propioDe(o, t) {
  const suelto = /^propio/.test(t) ? '' : t.replaceAll('_', ' '), nombre = String(typeof o.nombre === 'string' && o.nombre.trim() || suelto || 'Mueble propio').trim().slice(0, 60), forma = Object.hasOwn(FORMAS, String(o.forma)) ? o.forma : adivina(nombre), va = Object.hasOwn(VA, String(o.va)) ? o.va : N(o.altura) > 20 ? 'pared' : 'suelo', f = FORMAS[forma];
  let r = limpiarPropio({ forma, hace: o.hace ?? f.hace }); if (Array.isArray(o.piezas) && o.piezas.length) try { r = { ...desdeIA(o, { w: f.w, d: f.d, h: f.h }), ...r }; } catch { /* sin piezas buenas se queda la forma */ }
  return { tipo: VA[va], color: f.col[0], color2: f.col[1] ?? f.col[0], w: f.w, d: f.d, h: f.h, ...r, nombre: nombre[0].toUpperCase() + nombre.slice(1), bloqueado: true };
}
// Devuelve { diseno, dudas, notas }. El diseño todavía tiene que pasar por sanear()
export function montarIA(x, sala, medido) {
  if (!x || typeof x.sala !== 'object' || !x.sala || !Array.isArray(x.muebles)) throw Error('a la respuesta le faltan la sala o los muebles; pídele a la IA que siga el formato');
  const q = x.sala, notas = [], S = { ...structuredClone(sala) }; delete S.fotos;
  if (!medido) { S.recorte = null; S.ancho = Math.round(lim(N(q.ancho_A) ?? 320, 120, 1200)); S.fondo = Math.round(lim(N(q.ancho_B) ?? 400, 120, 1200)); S.alto = Math.round(lim(N(q.alto) ?? 250, 200, 450)); }
  if (['parquet', 'baldosa', 'hormigon'].includes(q.suelo)) S.sueloTipo = q.suelo; S.colorSuelo = q.color_suelo ?? S.colorSuelo; S.colorPared = q.color_paredes ?? S.colorPared; S.paredAcento = -1;
  const P = paredes(S), cual = v => P.find(w => w.letra === String(v ?? '').trim().toUpperCase().slice(-1));
  const tramo = (o, w, min) => { const an = lim(N(o.ancho) ?? min, 2, w.L); return { ancho: Math.round(an), pos: Math.round(lim(N(o.izq) ?? (w.L - an) / 2, 0, w.L - an)) }; };
  const H = arr(x.huecos).flatMap(o => { const w = cual(o.pared); if (!w) return []; const puerta = o.tipo === 'puerta', al = lim(N(o.alto) ?? (puerta ? 203 : 120), 30, S.alto - 5); return [{ tipo: puerta ? 'puerta' : 'ventana', pared: w.i, ...tramo(o, w, puerta ? 80 : 120), alto: Math.round(al), alfeizar: puerta ? 0 : Math.round(lim(N(o.desde_suelo) ?? 95, 0, S.alto - 5 - al)), persiana: 0, bisagra: o.bisagra === 'der' ? 'der' : 'izq' }]; });
  if (H.length || !medido) S.huecos = H; if (!H.some(o => o.tipo === 'puerta')) notas.push('No ha encontrado la puerta: añádela en "Mi habitación".');
  S.salientes = arr(x.salientes).flatMap(o => { const w = cual(o.pared); if (!w) return []; const viga = o.tipo === 'viga', al = viga ? lim(N(o.alto) ?? 20, 5, 80) : S.alto; return [{ pared: w.i, ...tramo(o, w, 30), fondo: Math.round(lim(N(o.fondo) ?? 15, 2, 100)), alto: al, y: viga ? S.alto - al : 0 }]; });
  const e = { version: 1, sala: S, muebles: [] }, suyos = [], XZ = puntos(S), maxX = Math.max(...XZ.map(p => p[0])), maxZ = Math.max(...XZ.map(p => p[1]));
  for (const o of arr(x.muebles)) {
    const t = String(o.tipo ?? '').trim().toLowerCase(), w = cual(o.pared) ?? P[0]; if (!t && !o.nombre) continue;
    const mio = !Object.hasOwn(C, t) || C[t].oculto, q = mio ? propioDe(o, t) : null, tipo = mio ? q.tipo : t; if (mio) suyos.push(q.nombre);
    const c = C[tipo], m = nuevo(tipo, q ?? {}), k = (v, d, a, b) => Math.round(lim(N(v) ?? d, a, b)); m.w = k(o.ancho, m.w, 3, Math.min(600, w.L)); m.d = k(o.fondo, m.d, 1, 400); m.h = c.plano ? m.h : k(o.alto, m.h, 2, S.alto); if (typeof o.color === 'string' && !m.piezas) m.color = o.color; if (MODELOS[t]?.includes(o.modelo)) m.modelo = o.modelo; if (m.modelo === 'empotrado') m.d = Math.min(m.d, 8); /* el fondo queda dentro del muro */
    const g = c.pared ? 0 : N(o.gira) ?? 0, r = g * Math.PI / 180, medioA = Math.abs(Math.cos(r)) * m.w / 2 + Math.abs(Math.sin(r)) * m.d / 2, medioF = Math.abs(Math.sin(r)) * m.w / 2 + Math.abs(Math.cos(r)) * m.d / 2;
    const a = lim((N(o.izq) ?? w.L / 2 - m.w / 2) + m.w / 2, Math.min(medioA, w.L / 2), Math.max(w.L - medioA, w.L / 2)), f = Math.max(0, N(o.sep) ?? 0) + medioF; let X = w.a[0] + w.dx * a + w.nx * f, Z = w.a[1] + w.dz * a + w.nz * f;
    m.rot = ((w.rot * 180 / Math.PI + g) % 360 + 360) % 360; const rr = m.rot * Math.PI / 180, ex = Math.abs(Math.cos(rr)) * m.w / 2 + Math.abs(Math.sin(rr)) * m.d / 2, ez = Math.abs(Math.sin(rr)) * m.w / 2 + Math.abs(Math.cos(rr)) * m.d / 2;
    X = lim(X, Math.min(ex, maxX / 2), Math.max(maxX - ex, maxX / 2)); Z = lim(Z, Math.min(ez, maxZ / 2), Math.max(maxZ - ez, maxZ / 2)); if (!dentro(S, X, Z)) { X = w.a[0] + w.dx * a + w.nx * medioF; Z = w.a[1] + w.dz * a + w.nz * medioF; }
    m.x = Math.round(X * 10) / 10; m.z = Math.round(Z * 10) / 10; if (c.pared) { m.y = k(o.altura, m.y, 0, Math.max(0, S.alto - m.h)); aPared(e, m, w.a[0] + w.dx * a, w.a[1] + w.dz * a); } else if (c.techo) m.y = S.alto - m.h;
    e.muebles.push(m);
  }
  e.muebles.forEach(m => apoyar(e, m)); if (suyos.length) notas.push(`No están en el catálogo y los he puesto como muebles tuyos: ${[...new Set(suyos)].join(', ')}. Si alguno no se parece, selecciónalo y pulsa "Cambiar forma".`);
  return { diseno: e, notas, dudas: (Array.isArray(x.dudas) ? x.dudas : []).filter(d => typeof d === 'string').slice(0, 5).map(d => d.slice(0, 160)) };
}
