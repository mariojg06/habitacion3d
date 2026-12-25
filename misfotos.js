// Versión web: guía para fotografiar la habitación y un hueco por foto. Se guardan en el navegador (IndexedDB) y no se envían a ningún sitio.
import { paredes, puntos, dentro } from './sala.js';

const LADO = 1600; let bd;
const abrirBD = () => bd ??= new Promise((si, no) => { const r = indexedDB.open('h3d-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => si(r.result); r.onerror = () => { bd = null; no(r.error); }; });
const op = async (modo, f) => { const t = (await abrirBD()).transaction('f', modo), r = f(t.objectStore('f')); return new Promise((si, no) => { t.oncomplete = () => si(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
const dar = k => op('readonly', s => s.get(k)), claves = () => op('readonly', s => s.getAllKeys());

// Al volver a dibujarla pierde los datos ocultos (lugar, fecha, móvil) y pesa mucho menos
async function reducir(f) {
  let im; try { im = await createImageBitmap(f); } catch { throw Error(/heic|heif/i.test(f.name + f.type) ? 'este navegador no abre fotos HEIC; pásala a JPG' : 'no es una foto que se pueda abrir'); }
  const k = Math.min(1, LADO / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close();
  return new Promise((si, no) => c.toBlob(b => b ? si(b) : no(Error('no se ha podido leer la foto')), 'image/jpeg', .85));
}
// Borra las fotos que ya no usa ningún diseño
export async function limpiarFotos(enUso) { try { for (const k of await claves()) if (!enUso.has(k.split('/')[0])) await op('readwrite', s => s.delete(k)); } catch { /* sin almacén no hay nada que borrar */ } }

function huecos(s) {
  const P = paredes(s), n = P.length;
  return [...P.map((w, k) => ({ id: 'esquina' + k, grupo: 'esquinas', esquina: k, t: `Esquina ${P[(k + n - 1) % n].letra}-${w.letra}`, d: 'Pega la espalda a esta esquina y enfoca a la contraria.' })),
    ...P.map(w => ({ id: 'pared' + w.i, grupo: 'paredes', pared: w.i, t: `Pared ${w.letra} de frente`, d: 'Aléjate todo lo que puedas y ponte recto, sin girarte.' })),
    { id: 'ventana', grupo: 'extras', t: 'Ventana', d: 'De cerca, con la cortina o la persiana.' }, { id: 'puerta', grupo: 'extras', t: 'Puerta abierta', d: 'Para acordarte de hacia dónde abre y qué hueco necesita.' }, { id: 'muebles', grupo: 'extras', t: 'Muebles que se quedan', d: 'Los que no vas a cambiar.' }, { id: 'noche', grupo: 'extras', t: 'De noche', d: 'Con la luz que usas siempre.' }];
}
// Dónde ponerse para una foto de pared: enfrente, lo más lejos que deje la habitación (cm)
function enfrente(s, i) { const w = paredes(s)[i], x = (w.a[0] + w.b[0]) / 2, z = (w.a[1] + w.b[1]) / 2; let d = 60; while (d < 1200 && dentro(s, x + w.nx * (d + 40), z + w.nz * (d + 40))) d += 10; return { x, z, px: x + w.nx * d, pz: z + w.nz * d }; }
function plano(s, q) { // plano pequeño: punto = tú, triángulo = hacia dónde miras. Solo números, sin texto de nadie
  if (q.grupo === 'extras') return ''; const P = puntos(s), R = Math.max(s.ancho, s.fondo), k = 60 / R, X = v => (v * k + 6 + (60 - s.ancho * k) / 2).toFixed(1), Z = v => (v * k + 6 + (60 - s.fondo * k) / 2).toFixed(1);
  let x, z, tx = s.ancho / 2, tz = s.fondo / 2; if (q.esquina != null) { [x, z] = P[q.esquina]; const l = Math.hypot(tx - x, tz - z); x += (tx - x) / l * R * .07; z += (tz - z) / l * R * .07; } else { const f = enfrente(s, q.pared); x = f.px; z = f.pz; tx = f.x; tz = f.z; }
  const a = Math.atan2(tz - z, tx - x), L = R * .5, p = b => `${X(x + Math.cos(b) * L)},${Z(z + Math.sin(b) * L)}`;
  return `<svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true"><polygon points="${P.map(v => X(v[0]) + ',' + Z(v[1])).join(' ')}" fill="none" stroke="#6a6a72" stroke-width="2"/><polygon points="${X(x)},${Z(z)} ${p(a - .5)} ${p(a + .5)}" fill="#e0a15c" opacity=".35"/><circle cx="${X(x)}" cy="${Z(z)}" r="4" fill="#e0a15c"/></svg>`;
}

export class MisFotos {
  constructor(d) { this.d = d; this.urls = []; this.vez = 0; }
  id(crear) { const s = this.d.estado().sala; if (!s.fotos && crear) { s.fotos = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); this.d.guardar(); } return s.fotos; }
  async todas() { const id = this.id(), m = new Map(); if (id) for (const k of await claves()) if (k.startsWith(id + '/')) m.set(k.slice(id.length + 1), await dar(k)); return m; }
  url(b) { const u = URL.createObjectURL(b); this.urls.push(u); return u; }
  async pagina(el) {
    const { h, pon, decir } = this.d, vez = ++this.vez, s = this.d.estado().sala, Q = huecos(s); let F = new Map(), falla = false; try { F = await this.todas(); } catch { falla = true; }
    if (vez !== this.vez) return; this.urls.forEach(u => URL.revokeObjectURL(u)); this.urls = []; const n = paredes(s).length, basicas = Q.filter(q => q.grupo !== 'extras'), hechas = basicas.filter(q => F.has(q.id)).length;
    const subir = async (q, f) => { if (!f) return; try { decir('Guardando la foto'); const b = await reducir(f), id = this.id(true); await op('readwrite', a => a.put(b, id + '/' + q.id)); decir('Guardada: ' + q.t); } catch (x) { decir('No se ha podido: ' + (x?.name === 'QuotaExceededError' ? 'el navegador no tiene más espacio' : x?.message ?? 'el navegador no deja guardar')); } const y = el.scrollTop; await this.pagina(el); el.scrollTop = y; };
    const quitar = async q => { if (!confirm(`¿Quitar la foto "${q.t}"?`)) return; await op('readwrite', a => a.delete(this.id() + '/' + q.id)); const y = el.scrollTop; await this.pagina(el); el.scrollTop = y; };
    const elegir = (q, t, c) => h('label', { className: 'boton ' + c }, t, h('input', { type: 'file', accept: 'image/*', 'aria-label': `${t}: ${q.t}`, onchange: ev => subir(q, ev.target.files[0]) }));
    const hueco = q => { const b = F.get(q.id), m = h('div', { className: 'mini' }); m.innerHTML = plano(s, q); return h('article', { className: 'tar foto', ondragover: ev => ev.preventDefault(), ondrop: ev => { ev.preventDefault(); subir(q, ev.dataTransfer.files[0]); } }, b ? h('img', { src: this.url(b), alt: q.t }) : '', h('div', { className: 'cab' }, m, h('div', {}, h('h3', {}, q.t), h('p', { className: 'sua peq' }, q.d))), h('div', { className: 'fila' }, elegir(q, b ? 'Cambiar' : 'Subir foto', b ? '' : 'pri'), b && h('button', { onclick: () => this.comparar(q.id) }, 'Comparar con el 3D'), b && h('button', { className: 'pel', onclick: () => quitar(q) }, 'Quitar'))); };
    const grupo = (g, t, d) => [h('h2', {}, t), h('p', { className: 'sua' }, d), h('div', { className: 'rej' }, Q.filter(q => q.grupo === g).map(hueco))];
    pon(el, h('h1', {}, 'Fotos de tu habitación'), h('p', {}, `Con ${n} fotos te apañas y con ${n * 2} lo tienes completo. Se tarda unos 10 minutos.`), h('p', { className: 'sua' }, 'Las fotos no montan la habitación solas: sirven para ponerlas al lado del 3D y colocar cada cosa en su sitio. Las medidas las pones tú con un metro.'),
      falla && h('p', { className: 'pel' }, 'Este navegador no deja guardar fotos. Prueba fuera del modo privado.'),
      h('p', { className: 'sua' }, 'Se quedan en este navegador: no se suben a internet y nadie más las ve. Tampoco van en el archivo de "Descargar". Si diseñas en el ordenador, pasa antes las fotos del móvil.'),
      h('h2', {}, 'Paso a paso'), h('ol', { className: 'pasos' }, [
        ['Prepara el cuarto.', 'De día, con la persiana subida y el armario cerrado. Aparta solo lo que tape esquinas o rodapiés.'],
        ['Quita lo privado.', 'Documentos, cartas, la etiqueta del router y pantallas encendidas.'],
        ['Decide cuál es la pared A.', 'Lo más fácil es la de la puerta. Mirándola, gira hacia la derecha: B, C y D. Usa las mismas letras en "Mi habitación".'],
        ['Coloca el móvil.', 'En horizontal, recto, a la altura del pecho y siempre a la misma altura. Zoom en 1x: el 0,5x deforma las paredes. Sin flash.'],
        [`Haz las ${n} fotos de esquina.`, 'Desde cada esquina hacia la contraria, que se vean suelo y techo.'],
        [`Haz las ${n} fotos de pared.`, 'De frente a cada una. Si no cabe entera, saca la parte con más cosas.'],
        ['Mide.', 'Largo de las paredes, altura del techo, y ancho y posición de puerta y ventana.'],
        ['Súbelas y compara.', 'Cada foto en su hueco. "Comparar con el 3D" pone la cámara en el mismo sitio.']].map(([a, b]) => h('li', {}, h('b', {}, a), ' ' + b))),
      h('div', { className: 'barraP', style: 'max-width:380px' }, h('i', { style: `width:${Math.round(hechas / basicas.length * 100)}%` })), h('p', { className: 'sua' }, `${hechas} de ${basicas.length} fotos hechas`), h('div', { className: 'fila' }, h('button', { onclick: () => { location.hash = 'sala'; } }, 'Poner mis medidas')),
      ...grupo('esquinas', `Imprescindibles: ${n} esquinas`, 'El punto del plano eres tú y el triángulo, hacia dónde enfocas.'), ...grupo('paredes', `Recomendadas: ${n} paredes`, 'Ayudan a colocar ventanas, enchufes y cuadros.'), ...grupo('extras', 'Si quieres más detalle', 'Opcionales.'));
  }
  // La foto se queda flotando sobre el 3D y la cámara se pone donde se hizo
  async comparar(id) {
    const { h, vista, decir } = this.d, F = await this.todas(), Q = huecos(this.d.estado().sala).filter(q => F.has(q.id)), i = Q.findIndex(q => q.id === id), q = Q[i]; if (!q) return this.cerrar();
    if (location.hash !== '#diseno') { location.hash = 'diseno'; await new Promise(r => setTimeout(r, 120)); }
    if (q.esquina != null) vista.encuadrar('dentro', q.esquina); else if (q.pared != null) { vista.encuadrar('dentro'); const f = enfrente(this.d.estado().sala, q.pared), { cam, oc } = vista; cam.position.set(f.px / 100, 1.4, f.pz / 100); oc.target.set(f.x / 100, 1.2, f.z / 100); oc.target.sub(cam.position).normalize().multiplyScalar(1.6).add(cam.position); cam.lookAt(oc.target); vista.pedir(); }
    this.d.barra(); const ir = d => () => this.comparar(Q[(i + d + Q.length) % Q.length].id), grande = this.panel?.classList.contains('grande'); this.cerrar(); this.u = URL.createObjectURL(F.get(q.id));
    this.panel = h('figure', { id: 'refoto', className: grande ? 'grande' : '' }, h('img', { src: this.u, alt: q.t }), h('figcaption', {}, h('span', {}, q.t), Q.length > 1 && h('button', { onclick: ir(-1), 'aria-label': 'Foto anterior' }, '‹'), Q.length > 1 && h('button', { onclick: ir(1), 'aria-label': 'Foto siguiente' }, '›'), h('button', { onclick: () => this.panel.classList.toggle('grande') }, 'Tamaño'), h('button', { onclick: () => this.cerrar() }, 'Cerrar')));
    vista.lienzo.parentElement.append(this.panel); if (q.grupo !== 'extras') decir('La cámara está donde hiciste la foto');
  }
  cerrar() { this.panel?.remove(); this.panel = null; if (this.u) URL.revokeObjectURL(this.u); this.u = null; }
}
