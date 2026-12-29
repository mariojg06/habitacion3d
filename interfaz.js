// Piezas de la interfaz: crear elementos, redibujar sin perder el foco, campos que explican sus límites y plano de la sala.
import { paredes, puntos, salientes } from './sala.js';

const util = x => x != null && x !== false;
// Lo que hace cada control se guarda en el propio elemento (manos): así renovar puede ponerlo al día
export const h = (t, p = {}, ...hijos) => { const e = document.createElement(t); e.manos = {}; for (const [k, v] of Object.entries(p)) if (v === undefined) continue; else if (k.startsWith('on')) { e.manos[k] = v; e.addEventListener(k.slice(2), ev => e.manos[k]?.(ev)); } else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); e.append(...hijos.flat(9).filter(util)); return e; };
export const cuantos = (n, uno, varios = uno + 's') => `${n} ${n === 1 ? uno : varios}`;

// ---------- avisos flotantes: los errores duran más y "fijo" se queda hasta que se arregle
export function decir(t, mal = /^(No |Error|Ya hay)/.test(t)) { const a = document.querySelector('#aviso'); a.textContent = t; a.classList.toggle('mal', !!mal); a.classList.add('ver'); decir.fijo = mal === 'fijo'; clearTimeout(decir.t); if (!decir.fijo) decir.t = setTimeout(() => a.classList.remove('ver'), mal ? 8000 : 3200); }
export const arreglado = () => { if (decir.fijo) { decir.fijo = false; document.querySelector('#aviso').classList.remove('ver'); } };

// ---------- redibujar
const clave = x => [x.tagName, x.type, x.name, x.getAttribute('aria-label') ?? x.closest('label')?.firstChild?.textContent ?? x.textContent].join('|'), iguales = (el, k) => [...el.querySelectorAll('button,input,select,textarea,a')].filter(x => clave(x) === k);
// Cambia el contenido y devuelve el foco al control equivalente; si ya no existe, al propio panel
export function pon(el, ...hijos) {
  const a = document.activeElement, k = a && a !== el && el.contains(a) ? clave(a) : null, i = k && iguales(el, k).indexOf(a);
  el.replaceChildren(...hijos.flat(9).filter(x => util(x) && x !== ''));
  if (k) { const L = iguales(el, k); let q = L[Math.min(i, L.length - 1)]; if (!q || q.disabled) { q = el; el.tabIndex = -1; } q.focus({ preventScroll: true }); }
}
let tocado = null;
const vivos = el => [...el.querySelectorAll('*')].filter(x => !x.parentElement.closest('.vivo'));
// Igual que pon, pero si la forma no cambia solo actualiza los valores: no se pierde ni el foco, ni un clic, ni lo que se está escribiendo.
// Los controles que se quedan pasan a hacer lo que harían los nuevos.
export function renovar(el, ...hijos) {
  const n = document.createElement('div'); n.append(...hijos.flat(9).filter(x => util(x) && x !== '')); const A = vivos(el), B = vivos(n);
  if (!A.length || A.length !== B.length || A.some((a, i) => a.tagName !== B[i].tagName || a.type !== B[i].type || (!a.matches('.vivo,.nota') && a.childNodes.length !== B[i].childNodes.length))) return pon(el, ...n.childNodes);
  A.forEach((a, i) => {
    const b = B[i]; if (b.manos) a.manos = b.manos; if (a.matches('.nota')) return; if (a.className !== b.className) a.className = b.className; if (a.matches('.vivo')) { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; return; }
    for (const k of ['min', 'max', 'href', 'aria-pressed', 'aria-expanded', 'title']) if (a.getAttribute(k) !== b.getAttribute(k)) b.hasAttribute(k) ? a.setAttribute(k, b.getAttribute(k)) : a.removeAttribute(k);
    [...a.childNodes].forEach((x, j) => { const y = b.childNodes[j]; if (x.nodeType === 3 && y.nodeType === 3 && x.data !== y.data) x.data = y.data; });
    if ('disabled' in a) a.disabled = b.disabled; if ('checked' in a) a.checked = b.checked; if (a.tagName === 'OPTION') a.value = b.value;
  });
  A.forEach((a, i) => { if (/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type !== 'file' && (a !== document.activeElement || a === tocado) && a.value !== B[i].value) a.value = B[i].value; a.previo = B[i].previo; });
}

// ---------- campos
let serie = 0;
// Fuera de rango se corrige y se dice; vacío o sin número, vuelve lo que había (salvo x.vacio)
export function campo(t, v, f, { vacio, pista = '', limite = '', ...x } = {}) {
  const id = 'nota' + ++serie, avisar = (i, m) => { const nota = i.closest('label')?.nextElementSibling; if (!nota?.matches('.nota')) return; nota.setAttribute('role', m ? 'alert' : 'note'); nota.textContent = m || pista; nota.classList.toggle('mal', !!m); };
  const alCambiar = ev => {
    const i = ev.target; tocado = i;
    try {
      if (i.type === 'checkbox') return f(i.checked); if (i.type !== 'number') return f(i.value);
      if (i.value === '') { if (vacio && !i.validity.badInput) { avisar(i); return f(null); } i.value = i.previo; return avisar(i, 'Escribe un número. He dejado el que había.'); }
      const c = +i.value, a = i.min === '' ? -1e9 : +i.min, b = i.max === '' ? 1e9 : +i.max, n = Math.max(a, Math.min(b, c)); i.value = i.previo = n; f(n);
      const fin = i.isConnected ? +i.value : n, m = c < a ? `El mínimo es ${a}. He puesto ${fin}.` : c > b ? (fin === b ? `El máximo${limite && ' ' + limite} es ${b}. He puesto ${b}.` : `No cabe tanto. He puesto ${fin}.`) : Math.abs(fin - n) >= 1 ? `No cabe. He puesto ${fin}.` : ''; if (m && !i.isConnected) decir(m, true); else avisar(i, m);
    } finally { tocado = null; }
  };
  const i = h('input', { type: 'number', value: v, ...x, 'aria-describedby': id, onchange: alCambiar }); i.previo = v; if (x.type === 'checkbox') i.checked = !!v;
  return [h('label', { className: 'campo' }, t, i), h('small', { className: 'nota', id }, pista)];
}
export const eligeC = (t, v, ops, f) => h('label', { className: 'campo' }, t, h('select', { onchange: ev => f(ev.target.value) }, Object.entries(ops).map(([k, n]) => h('option', { value: k, selected: String(v) === k }, n))));

// ---------- llevar un texto a la IA de cada uno
// ChatGPT admite el texto en el enlace y lo deja escrito sin enviarlo (con ?q= lo enviaría sin las fotos). Siempre se copia también, por si se abre su aplicación o el texto no llega
const IAS = { ChatGPT: t => { const q = encodeURIComponent(t); return 'https://chatgpt.com/' + (q.length < 15000 ? '?prompt=' + q : ''); }, Claude: () => 'https://claude.ai/new' };
export const abrirIA = (texto, foto = 'la foto') => [h('div', { className: 'fila' }, Object.entries(IAS).map(([n, f]) => h('a', { className: 'enlaceIA', href: f(texto), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Abrir en ${n}, en otra pestaña`, onclick: () => { navigator.clipboard?.writeText(texto).then(() => decir('Texto copiado'), () => decir('No se ha podido copiar el texto. Usa «Copiar texto»')); } }, 'Abrir en ' + n))), h('p', { className: 'sua peq' }, `En ChatGPT el texto sale ya escrito. En Claude, pégalo: se copia al pulsar. Añade ${foto} antes de enviar.`)];

// ---------- plano de la sala con las letras de las paredes. Solo números de la sala: nada de texto de nadie
export function planoSala(s) {
  const k = 210 / Math.max(s.ancho, s.fondo), m = 46, X = v => (v * k + m).toFixed(1), Z = v => (v * k + m).toFixed(1), W = paredes(s), en = (w, t, n = 0) => [X(w.a[0] + w.dx * t + w.nx * n), Z(w.a[1] + w.dz * t + w.nz * n)], raya = (a, b, c, g, x = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${g}" ${x}/>`;
  const an = (s.ancho * k + 2 * m).toFixed(0), al = (s.fondo * k + 2 * m).toFixed(0);
  return `<svg viewBox="0 0 ${an} ${al}" role="img" aria-label="Plano visto desde arriba: ${W.map(w => `pared ${w.letra}, ${Math.round(w.L)} cm`).join('; ')}"><polygon points="${puntos(s).map(p => X(p[0]) + ',' + Z(p[1])).join(' ')}" fill="#eef1ed" stroke="#51615a" stroke-width="3"/>`
    + salientes(s).map(p => { const a = Math.abs(Math.sin(p.rot * Math.PI / 180)) > .7, w = a ? p.d : p.w, d = a ? p.w : p.d; return `<rect x="${X(p.x - w / 2)}" y="${Z(p.z - d / 2)}" width="${(w * k).toFixed(1)}" height="${(d * k).toFixed(1)}" fill="${p.nombre === 'Viga' ? 'none' : '#b9c3ba'}" stroke="#51615a" stroke-dasharray="${p.nombre === 'Viga' ? 4 : 0}"/>`; }).join('')
    + s.huecos.filter(q => W[q.pared]).map(q => { const w = W[q.pared], a = en(w, q.pos), b = en(w, q.pos + q.ancho); if (q.tipo !== 'puerta') return raya(a, b, '#2f74b5', 6); const [g, o] = q.bisagra === 'der' ? [q.pos + q.ancho, b] : [q.pos, a], p = en(w, g, q.ancho); return raya(a, b, '#a35a08', 6) + raya(o, p, '#a35a08', 2) + raya(p, o === a ? b : a, '#a35a08', 1, 'stroke-dasharray="3 3"'); }).join('')
    + W.map(w => { const [x, y] = en(w, w.L / 2, -(13 + 12 * Math.abs(w.nx)) / k); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="#1c2b24" font-size="13"><tspan font-weight="700">${w.letra}</tspan> ${Math.round(w.L)}</text>`; }).join('') + '</svg>';
}
