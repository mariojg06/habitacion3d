// Texturas procedurales (sin descargas). Son casi blancas: el color lo pone el material,
// así se puede recolorear cualquier mueble sin regenerar nada.
import * as THREE from 'three';

function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Ruido de valor que se repite sin costuras cada (px, py) celdas
function ruido(semilla) {
  const r = azar(semilla), tabla = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) tabla[i] = r();
  return (x, y, px, py) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const m = (a, n) => ((a % n) + n) % n;
    const g = (i, j) => tabla[(m(i, px) * 257 + m(j, py) * 7919) & 65535];
    const a = g(x0, y0), b = g(x0 + 1, y0), c = g(x0, y0 + 1), d = g(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
function fbm(n, u, v, fu, fv, oct) {
  let s = 0, a = .5, t = 0;
  for (let i = 0; i < oct; i++) { s += a * n(u * fu, v * fv, fu, fv); t += a; a *= .5; fu *= 2; fv *= 2; }
  return s / t;
}

// f(u,v) -> [tono 0..1, altura 0..1]
function construir(tam, f, fuerza, metros) {
  const tono = new Float32Array(tam * tam), alt = new Float32Array(tam * tam);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const r = f(x / tam, y / tam); tono[y * tam + x] = r[0]; alt[y * tam + x] = r[1];
  }
  // brillo medio fijo: así el color elegido es el que se ve y la textura solo aporta variación
  let me = 0; for (const t of tono) me += t; const k0 = .92 / (me / tono.length); for (let i = 0; i < tono.length; i++) tono[i] *= k0;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = c.height = tam; return c; };
  const c1 = lienzo(), c2 = lienzo(), g1 = c1.getContext('2d'), g2 = c2.getContext('2d');
  const d1 = g1.createImageData(tam, tam), d2 = g2.createImageData(tam, tam);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const i = y * tam + x, k = i * 4, t = Math.max(0, Math.min(255, tono[i] * 255));
    d1.data[k] = d1.data[k + 1] = d1.data[k + 2] = t; d1.data[k + 3] = 255;
    const dx = (alt[y * tam + (x + 1) % tam] - alt[y * tam + (x + tam - 1) % tam]) * fuerza;
    const dy = (alt[((y + 1) % tam) * tam + x] - alt[((y + tam - 1) % tam) * tam + x]) * fuerza;
    const l = 1 / Math.hypot(dx, dy, 1);
    d2.data[k] = (-dx * l * .5 + .5) * 255; d2.data[k + 1] = (dy * l * .5 + .5) * 255; d2.data[k + 2] = (l * .5 + .5) * 255; d2.data[k + 3] = 255;
  }
  g1.putImageData(d1, 0, 0); g2.putImageData(d2, 0, 0);
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / metros, 1 / metros); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return { map: tex(c1, true), normalMap: tex(c2, false) };
}

const recetas = {
  // la veta corre a lo largo de U
  madera: () => { const n = ruido(11); return construir(1024, (u, v) => {
    const curva = fbm(n, u, v, 2, 3, 3) * .09;
    const anillo = fbm(n, u, (v + curva) % 1, 1, 14, 3), poro = fbm(n, u, v, 10, 300, 2), fino = fbm(n, u, (v + curva) % 1, 3, 90, 2);
    const p = poro > .66 ? (poro - .66) * 1.4 : 0;
    return [.70 + anillo * .26 + fino * .12 - p, .5 + fino * .3 - p * 1.6];
  }, 1.1, 1.1); },
  parquet: () => { const n = ruido(23), r = azar(5), F = 14, C = 2, T = 2.24;
    const tinte = [], desf = [], corr = []; for (let f = 0; f < F; f++) { corr.push(r()); for (let c = 0; c < C; c++) { tinte.push(r()); desf.push(r()); } }
    return construir(2048, (u, v) => {
      const f = Math.floor(v * F), uu = (u + corr[f]) % 1, c = Math.floor(uu * C), k = f * C + c;
      const dv = Math.min(v * F - f, 1 - (v * F - f)) / F * T, du = Math.min(uu * C - c, 1 - (uu * C - c)) / C * T;
      const j = Math.min(1, Math.min(dv, du) / .0028), v2 = (v + desf[k]) % 1;
      const curva = fbm(n, u, v2, 3, 5, 2) * .05, a = fbm(n, u, (v2 + curva) % 1, 2, 34, 3), g = fbm(n, u, v2, 16, 400, 2);
      const p = g > .66 ? (g - .66) : 0;
      return [(.60 + tinte[k] * .16 + a * .26 - p) * (.35 + .65 * j), j * .8 + a * .08 - p * .3];
    }, 1.6, T); },
  tela: () => { const n = ruido(31), H = 128; return construir(1024, (u, v) => {
    const a = Math.abs(Math.sin(u * Math.PI * H)), b = Math.abs(Math.sin(v * Math.PI * H));
    const par = (Math.floor(u * H) + Math.floor(v * H)) % 2, h = par ? a * (.6 + .4 * b) : b * (.6 + .4 * a), i = fbm(n, u, v, 60, 60, 2);
    return [.80 + h * .10 + i * .08, h * .7 + i * .3];
  }, 1.2, .32); },
  lana: () => { const n = ruido(41); return construir(1024, (u, v) => {
    const a = fbm(n, u, v, 90, 90, 3), b = fbm(n, u, v, 6, 6, 3); return [.52 + a * .42 + b * .14, a];
  }, 3.2, .7); },
  yeso: () => { const n = ruido(53); return construir(512, (u, v) => {
    const a = fbm(n, u, v, 48, 48, 3), b = fbm(n, u, v, 3, 3, 3); return [.95 + b * .05, a];
  }, .55, .9); },
  baldosa: () => { const n = ruido(61), r = azar(9), t = Array.from({ length: 9 }, () => r()); return construir(1024, (u, v) => {
    const a = Math.floor(u * 3), b = Math.floor(v * 3), du = Math.min(u * 3 - a, 1 - u * 3 + a), dv = Math.min(v * 3 - b, 1 - v * 3 + b);
    const j = Math.min(1, Math.min(du, dv) / .007), m = fbm(n, u, v, 5, 5, 5);
    return [(.8 + m * .16 + t[b * 3 + a] * .05) * (.7 + .3 * j), j];
  }, 1.4, 1.8); },
  hormigon: () => { const n = ruido(71); return construir(1024, (u, v) => {
    const m = fbm(n, u, v, 3, 3, 6), g = fbm(n, u, v, 120, 120, 2); return [.62 + m * .42 + g * .06, m * .5 + g * .3];
  }, .9, 2.4); },
};
const cache = {};
export function textura(tipo) { return cache[tipo] ??= recetas[tipo](); }
export { azar, ruido, fbm };

// Láminas para cuadros: composiciones abstractas propias
export function lamina(semilla, colores) {
  const r = azar(semilla * 977 + 3), c = document.createElement('canvas'); c.width = 600; c.height = 800;
  const g = c.getContext('2d'); g.fillStyle = '#efe9dd'; g.fillRect(0, 0, 600, 800);
  const m = semilla % 4;
  if (m === 0) { for (let i = 0; i < 5; i++) { g.fillStyle = colores[i % colores.length]; g.beginPath(); const y = 330 + i * 95; g.moveTo(40, 760); g.lineTo(40, y);
      for (let x = 40; x <= 560; x += 8) g.lineTo(x, y + Math.sin(x / (60 + i * 17) + r() * .05 + i * 2) * (38 - i * 4)); g.lineTo(560, 760); g.fill(); }
    g.fillStyle = colores[0]; g.beginPath(); g.arc(390, 190, 78, 0, 7); g.fill(); }
  else if (m === 1) { g.lineWidth = 2.2; g.strokeStyle = '#2b2a28'; for (let i = 0; i < 46; i++) { g.beginPath(); for (let x = 70; x <= 530; x += 5) { const d = Math.exp(-(((x - 300) / 90) ** 2)), y = 130 + i * 12 - d * (18 + 60 * Math.abs(Math.sin(x * .045 + i * 1.7) * Math.sin(x * .021 + i))); x === 70 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }
  else if (m === 2) { [[300, 280, 170], [230, 480, 130], [390, 540, 95]].forEach(([x, y, q], i) => { g.globalAlpha = .88; g.fillStyle = colores[i % colores.length]; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }); g.globalAlpha = 1; g.strokeStyle = '#2b2a28'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 690); g.lineTo(510, 690); g.stroke(); }
  else { for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { g.fillStyle = colores[Math.floor(r() * colores.length)]; g.save(); g.translate(120 + x * 120, 130 + y * 108); g.rotate(Math.floor(r() * 4) * Math.PI / 2); g.beginPath(); g.moveTo(-46, -46); g.arc(-46, -46, 92, 0, Math.PI / 2); g.fill(); g.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function pantallaCodigo() {
  const r = azar(77), c = document.createElement('canvas'); c.width = 1024; c.height = 576; const g = c.getContext('2d');
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 1024, 576); g.fillStyle = '#14161b'; g.fillRect(0, 0, 190, 576);
  const col = ['#e8954a', '#5aa7f0', '#c9ccd3', '#7fb77e', '#8a8f9a'];
  for (let i = 0; i < 22; i++) { g.fillStyle = '#4b505b'; if (i < 14) g.fillRect(22 + (i % 3) * 12, 26 + i * 24, 60 + r() * 60, 7);
    let x = 225 + Math.floor(r() * 4) * 26; const y = 26 + i * 24; for (let k = 0; k < 2 + r() * 5; k++) { const w = 22 + r() * 85; g.fillStyle = col[Math.floor(r() * 5)]; g.fillRect(x, y, w, 8); x += w + 11; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
