// Muebles que no están en el catálogo: la persona elige una forma o su IA los describe por piezas.
// Aquí solo hay datos y cuentas: dibujar es cosa de muebles.js. Todo lo que llega de fuera pasa por limpiarPropio().
export const VA = { suelo: 'propio', pared: 'propio_pared', encima: 'propio_encima' }, HACE = { cama: 'Cama', escritorio: 'Escritorio', armario: 'Armario', comoda: 'Cómoda', estanteria: 'Estantería' };
export const MAX_PIEZAS = 40, CUERPOS = ['caja', 'cilindro', 'cojin'], MATERIALES = ['madera', 'lacado', 'tela', 'metal', 'plastico', 'vidrio', 'ceramica', 'cuero'];
const acota = (v, a, b) => Math.max(a, Math.min(b, v)), HEX = /^#[0-9a-f]{6}$/i;

// Una pieza: [cuerpo, x, y, z, ancho, alto, fondo, color, material, eje]. x va de izquierda a derecha visto de frente, y desde el suelo y z desde atrás hacia delante.
// El color 1 es el principal del mueble y el 2, el secundario; si no, un color fijo.
const P = (f, x, y, z, w, h, d, c, m, e) => ({ f, x, y, z, w, h, d, c, m, ...(e && { e }) }), B = (...a) => P('caja', ...a), serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
const cuerpo = (w, d, h, frentes) => { const t = Math.min(2, d * .1), z = Math.min(6, h * .1); return [B(0, z, 0, w, h - z, d - 2 * t, 1, 'madera'), B(w * .02, 0, d * .03, w * .96, z, d * .86, '#2a2a28', 'lacado'), ...frentes(z, d - 2 * t, t)]; };
const cuatro = (w, d, h, g, c, m, y = 0) => [[0, 0], [w - g, 0], [0, d - g], [w - g, d - g]].map(([x, z]) => B(x, y, z, g, h, g, c, m));
export const FORMAS = {
  puertas: { n: 'Con puertas', w: 80, d: 40, h: 100, va: 'suelo', col: ['#b98d5f', '#3b3936'], dos: 'Color de los tiradores', p: (w, d, h) => cuerpo(w, d, h, (z, f, t) => { const n = acota(Math.round(w / 45), 1, 12), a = w / n; return serie(n, i => [B(a * i + a * .005, z + (h - z) * .005, f, a * .99, (h - z) * .99, t, 1, 'madera'), B(i % 2 ? a * i + a * .06 : a * (i + 1) - a * .06 - Math.min(1.2, a * .1), z + (h - z) * .4, f + t, Math.min(1.2, a * .1), Math.min(20, (h - z) * .3), t, 2, 'metal')]); }) },
  cajones: { n: 'Con cajones', w: 80, d: 45, h: 80, va: 'suelo', col: ['#b98d5f', '#3b3936'], dos: 'Color de los tiradores', p: (w, d, h) => cuerpo(w, d, h, (z, f, t) => { const n = acota(Math.round((h - z) / 22), 1, 8), c = acota(Math.round(w / 90), 1, 4), a = w / c, b = (h - z) / n; return serie(c, j => serie(n, i => [B(a * j + a * .005, z + b * i + b * .02, f, a * .99, b * .96, t, 1, 'madera'), B(a * j + a * .4, z + b * (i + .72), f + t, a * .2, Math.min(1.2, b * .1), t, 2, 'metal')])); }) },
  baldas: { n: 'Con baldas', w: 80, d: 30, h: 180, va: 'suelo', col: ['#b98d5f', '#b98d5f'], dos: 'Color de la trasera', p: (w, d, h) => { const g = Math.min(2.2, w * .1, h * .1), t = Math.min(1, d * .1), n = acota(Math.round(h / 35), 1, 8), c = acota(Math.round(w / 90), 1, 8), a = (w - g) / c; return [B(g, g, 0, w - 2 * g, h - 2 * g, t, 2, 'madera'), ...serie(c + 1, i => [B(a * i, 0, 0, g, h, d, 1, 'madera')]), ...serie(n + 1, i => [B(g, (h - g) * i / n, t, w - 2 * g, g, d - t, 1, 'madera')])]; } },
  mesa: { n: 'Mesa', w: 120, d: 75, h: 75, va: 'suelo', col: ['#b98d5f', '#b98d5f'], dos: 'Color de las patas', p: (w, d, h) => { const t = Math.min(3.5, h * .12), g = Math.min(5, w * .12, d * .12); return [B(0, h - t, 0, w, t, d, 1, 'madera'), ...cuatro(w, d, h - t, g, 2, 'madera'), B(g, h - t * 2.5, g * .3, w - 2 * g, t * 1.5, g * .4, 2, 'madera'), B(g, h - t * 2.5, d - g * .7, w - 2 * g, t * 1.5, g * .4, 2, 'madera')]; } },
  sofa: { n: 'Sofá', w: 180, d: 90, h: 82, va: 'suelo', col: ['#7d8790', '#8f99a1'], dos: 'Color de los cojines', p: (w, d, h) => { const g = Math.min(18, w * .14), y = Math.min(8, h * .1), s = Math.min(44, h * .54), b = Math.min(20, d * .24), l = w - 2 * g, n = acota(Math.round(l / 70), 1, 6), a = l / n, k = Math.min(15, s * .36); return [...cuatro(w, d, y, Math.min(5, w * .1, d * .1), '#2a2a28', 'madera'), B(0, y, 0, w, s - k - y, d, 1, 'tela'), B(0, s - k, 0, w, h - s + k, b, 1, 'tela'), B(0, s - k, b, g, Math.min(h - s, 18) + k, d - b, 1, 'tela'), B(w - g, s - k, b, g, Math.min(h - s, 18) + k, d - b, 1, 'tela'), ...serie(n, i => [B(g + a * i + a * .01, s - k, b, a * .98, k, d - b, 2, 'tela'), P('cojin', g + a * i + a * .03, s - k * .1, b * .8, a * .94, (h - s) * .98, b * .9, 2, 'tela')])]; } },
  litera: { n: 'Litera', w: 97, d: 207, h: 165, va: 'suelo', hace: 'cama', col: ['#b98d5f', '#e4e0d6'], dos: 'Color de la ropa de cama', p: (w, d, h) => { const g = Math.min(6, w * .1, d * .1), t = Math.min(12, h * .1), piso = y => [B(0, y, g, g * .5, t, d - 2 * g, 1, 'madera'), B(w - g * .5, y, g, g * .5, t, d - 2 * g, 1, 'madera'), B(g, y, 0, w - 2 * g, t * 1.8, g * .5, 1, 'madera'), B(g, y, d - g * .5, w - 2 * g, t, g * .5, 1, 'madera'), B(g * .5, y + t * .3, g * .5, w - g, t * 1.2, d - g, 2, 'sabana'), P('cojin', w * .18, y + t * 1.45, g, w * .64, t * .9, d * .17, '#f4f2ec', 'sabana')], e = h * .66; return [...cuatro(w, d, h, g, 1, 'madera'), ...piso(h * .17), ...piso(e), B(w - g * .5, h - t * .6, g, g * .5, t * .5, d * .62, 1, 'madera'), B(0, h - t * .6, g, g * .5, t * .5, d - 2 * g, 1, 'madera'), B(w - g * .5, 0, d * .7, g * .5, h * .95, g * .5, 1, 'madera'), ...serie(4, i => [B(w - g * .45, e * (i + 1) / 5, d * .7, g * .4, g * .5, d * .3 - g, 1, 'madera')])]; } },
  pantalla: { n: 'Pantalla', w: 110, d: 8, h: 63, va: 'pared', col: ['#1d1e20'], p: (w, d, h, o) => { const pie = o.tipo !== 'propio_pared', y = pie ? Math.min(8, h * .12) : 0, g = Math.min(4, d), z = pie ? (d - g) / 2 : 0, m = Math.min(1, w * .03, h * .03); return [B(0, y, z, w, h - y, g * .9, 1, 'plastico'), B(m, y + m, z + g * .9, w - 2 * m, h - y - 2 * m, g * .1, '#08090b', 'plastico'), ...(pie ? [B(w * .4, 0, z, w * .2, y * 1.2, g * .6, 1, 'plastico'), B(w * .2, 0, 0, w * .6, Math.min(1.5, y * .3), d, 1, 'plastico')] : [B(w * .3, h * .3, 0, w * .4, h * .4, Math.max(.2, d - g), 1, 'plastico')])].map((q, i) => pie || i > 1 ? q : { ...q, z: q.z + d - g }); } },
  redondo: { n: 'Redondo', w: 60, d: 60, h: 45, va: 'suelo', col: ['#7d8790', '#7d8790'], dos: 'Color de la tapa', p: (w, d, h) => { const t = Math.min(4, h * .15); return [P('cilindro', w * .02, 0, d * .02, w * .96, h - t, d * .96, 1, 'lacado'), P('cilindro', 0, h - t, 0, w, t, d, 2, 'lacado')]; } },
  caja: { n: 'Caja', w: 60, d: 40, h: 60, va: 'suelo', col: ['#b8b2a6'], p: (w, d, h) => [B(0, 0, 0, w, h, d, 1, 'lacado')] },
};
export const forma = o => FORMAS[Object.hasOwn(FORMAS, o.forma ?? '') ? o.forma : 'caja'];
// Piezas en cm, listas para dibujar
export const piezasDe = o => o.piezas?.length ? o.piezas.map(q => ({ ...q, x: q.x * o.w, y: q.y * o.h, z: q.z * o.d, w: q.w * o.w, h: q.h * o.h, d: q.d * o.d })) : forma(o).p(o.w, o.d, o.h, o);

// ---------- cómo se comporta en la habitación
export const esPropio = o => /^propio/.test(o.tipo), papel = o => o.hace ?? o.tipo;
export const conPuertas = o => esPropio(o) && /^(puertas|cajones)$/.test(o.forma), esAlto = o => esPropio(o) && o.tipo !== 'propio_encima' && o.h >= 120;
export const contraPared = o => o.tipo === 'propio' && !(/^(mesa|redondo|caja)$/.test(o.forma ?? 'caja') && !o.hace);
export const altoUtil = o => o.tipo === 'propio' && /^(puertas|cajones|baldas|mesa|redondo|caja)$/.test(o.forma ?? 'caja') ? o.h : 0; // dónde se apoya lo de encima; 0 si no se apoya nada

// ---------- lo que viene de fuera: archivos y respuestas de una IA
export function limpiarPropio(x) {
  const r = { forma: typeof x?.forma === 'string' && Object.hasOwn(FORMAS, x.forma) ? x.forma : 'caja' }; if (typeof x?.hace === 'string' && Object.hasOwn(HACE, x.hace)) r.hace = x.hace;
  const n = (v, a, b, d) => Number.isFinite(v) ? Math.round(acota(v, a, b) * 1e4) / 1e4 : d;
  const L = (Array.isArray(x?.piezas) ? x.piezas : []).slice(0, 500).filter(q => q && typeof q === 'object' && CUERPOS.includes(q.f)).slice(0, MAX_PIEZAS).map(q => { const s = { f: q.f }; for (const [a, l] of [['x', 'w'], ['y', 'h'], ['z', 'd']]) { s[a] = n(q[a], 0, .998, 0); s[l] = n(q[l], .002, 1 - s[a], Math.round((1 - s[a]) * 1e4) / 1e4); } s.c = q.c === 2 ? 2 : typeof q.c === 'string' && HEX.test(q.c) ? q.c.toLowerCase() : 1; s.m = MATERIALES.includes(q.m) ? q.m : 'lacado'; if (q.f === 'cilindro' && (q.e === 'x' || q.e === 'z')) s.e = q.e; return s; });
  if (L.length) r.piezas = L; return r;
}
const N = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(n) ? n : null; };
// Las piezas llegan en cm y se guardan de 0 a 1 respecto a lo que ocupan todas juntas: así el mueble mide siempre lo que ha dicho la persona
export function desdeIA(x, medidas) {
  const tope = { x: 2 * (N(x?.ancho) || medidas.w), y: 2 * (N(x?.alto) || medidas.h), z: 2 * (N(x?.fondo) || medidas.d) }, L = [];
  for (const q of Array.isArray(x?.piezas) ? x.piezas.slice(0, 500) : []) {
    if (!q || typeof q !== 'object') continue; const s = { x: N(q.x) ?? 0, y: N(q.y) ?? 0, z: N(q.z) ?? 0, w: N(q.ancho), h: N(q.alto), d: N(q.fondo) };
    if (!(s.w > 0 && s.h > 0 && s.d > 0) || [['x', 'w'], ['y', 'h'], ['z', 'd']].some(([a, l]) => s[a] < -tope[a] / 2 || s[a] + s[l] > tope[a])) continue; // vacías o disparatadas
    const t = String(q.pieza ?? '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''), m = String(q.material ?? '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
    L.push({ ...s, f: CUERPOS.includes(t) ? t : 'caja', m, c: typeof q.color === 'string' && HEX.test(q.color.trim()) ? q.color.trim().toLowerCase() : '#b8b2a6', e: q.eje }); if (L.length === MAX_PIEZAS) break;
  }
  if (!L.length) throw Error('la respuesta no trae ninguna pieza válida; pídele a la IA que siga el formato');
  for (const [a, l] of [['x', 'w'], ['y', 'h'], ['z', 'd']]) { const m = Math.min(...L.map(q => q[a])), t = Math.max(...L.map(q => q[a] + q[l])) - m; for (const q of L) { q[a] = (q[a] - m) / t; q[l] /= t; } }
  const V = new Map(); for (const q of L) V.set(q.c, (V.get(q.c) ?? 0) + q.w * q.h * q.d); const [uno, otro] = [...V].sort((a, b) => b[1] - a[1]).map(q => q[0]); for (const q of L) q.c = q.c === uno ? 1 : q.c === otro ? 2 : q.c; // los dos que más se ven se pueden cambiar luego
  return { ...limpiarPropio({ ...x, piezas: L }), color: uno, ...(otro && { color2: otro }) };
}
// Forma más parecida cuando la IA da un nombre suelto: "sofá", "tele", "zapatero"...
export const adivina = t => { const s = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return [[/sofa|divan|sillon|couch/, 'sofa'], [/litera/, 'litera'], [/^(tv|tele)|televis|pantalla/, 'pantalla'], [/mesa|tocador|barra/, 'mesa'], [/cajon/, 'cajones'], [/zapater|aparador|vitrina|mueble|taquilla|nevera|frigo|lavadora|cocina/, 'puertas'], [/librer|repisa|perchero|balda/, 'baldas'], [/redond|taburete|cubo|barril/, 'redondo']].find(([r]) => r.test(s))?.[1] ?? 'caja'; };

export const FORMATO_PIEZAS = `"piezas" describe el mueble con entre 5 y ${MAX_PIEZAS} piezas sencillas, en centímetros:
- "pieza": ${CUERPOS.map(c => `"${c}"`).join(', ')}. Una caja sirve para tableros, puertas, patas y barras rectas; un cojín, para lo blando.
- "x", "y", "z": la esquina de la pieza. "x" va desde el lado izquierdo del mueble mirándolo de frente, "y" desde el suelo o su base y "z" desde la parte de atrás hacia delante. Ninguna es negativa.
- "ancho", "alto", "fondo": lo que ocupa en "x", "y" y "z". Ninguna pieza se sale del mueble.
- Un cilindro va de pie; si está tumbado lleva "eje":"x" (a lo ancho) o "eje":"z" (hacia delante).
- "color" en hexadecimal y "material": ${MATERIALES.join(', ')}.
Empieza por las piezas grandes y sigue con lo que lo hace reconocible: puertas, tiradores, patas, cojines o huecos.`;
export const textoMueble = o => `Te paso una foto de un mueble mío. Descríbelo en un JSON para dibujarlo en 3D en una app. Mira bien la foto antes de contestar.

Mueble: ${o.nombre || 'míralo en la foto'}
Medidas reales, no las cambies: ${o.w} cm de ancho, ${o.d} cm de fondo y ${o.h} cm de alto.

${FORMATO_PIEZAS}

"forma" es la que más se parece de estas: ${Object.entries(FORMAS).map(([k, f]) => `${k} (${f.n.toLowerCase()})`).join(', ')}.
Describe solo el mueble: ni la pared, ni lo que tenga encima o al lado.

FORMATO: contesta solo con el JSON, completo, sin explicaciones. Este ejemplo es de otro mueble, no copies sus valores:
{"forma":"puertas","ancho":60,"fondo":35,"alto":90,"piezas":[{"pieza":"caja","x":0,"y":10,"z":0,"ancho":60,"alto":80,"fondo":33,"color":"#d8c3a0","material":"madera"},{"pieza":"caja","x":1,"y":11,"z":33,"ancho":58,"alto":78,"fondo":2,"color":"#d8c3a0","material":"madera"},{"pieza":"cilindro","x":3,"y":0,"z":3,"ancho":3,"alto":10,"fondo":3,"color":"#222222","material":"metal"}]}`;
