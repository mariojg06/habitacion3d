import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// UV en metros por proyección de caja. veta = eje a lo largo del cual corre U (la fibra de la madera).
export function uvMetros(g, veta = 'x', desfase = 0) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    let e = x >= y && x >= z ? ['z', 'y'] : y >= z ? ['x', 'z'] : ['x', 'y'];
    if (e[1] === veta) e = [e[1], e[0]];
    [a, b, c].forEach((v, k) => { uv[(i + k) * 2] = v[e[0]] + desfase; uv[(i + k) * 2 + 1] = v[e[1]] + desfase * .37; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function malla(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
let cuenta = 0;
// Caja apoyada en y (y = base). Con bisel: ningún canto real es perfecto y ahí se nota el realismo.
export function caja(w, h, d, m, x = 0, y = 0, z = 0, { r = .003, veta, seg = 2 } = {}) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  veta ??= w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
  return malla(uvMetros(new RoundedBoxGeometry(w, h, d, seg, r), veta, (cuenta++ * .173) % 1), m, x, y + h / 2, z);
}
export function cilindro(r1, r2, h, m, x = 0, y = 0, z = 0, seg = 28) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg); escalarUV(g, Math.PI * (r1 + r2), h); return malla(g, m, x, y + h / 2, z);
}
export function escalarUV(g, a, b) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; }
export function tubo(puntos, r, m, seg = 40) {
  return malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), seg, r, 10), m);
}
export function barra(a, b, r, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = malla(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 14), m);
  o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o;
}
export function torno(perfil, m, x = 0, y = 0, z = 0) {
  return malla(new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(...p)), 40), m, x, y, z);
}
// Cojín o almohada: superelipsoide con las esquinas pinchadas
export function cojin(w, h, d, m, x = 0, y = 0, z = 0) {
  const g = new THREE.SphereGeometry(1, 40, 26), p = g.attributes.position, s = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = Math.max(Math.abs(X), Math.abs(Z), 1e-6), k = Math.hypot(X, Z) / q;
    const u = X * k, v = Z * k, a = Math.abs(u * v);
    p.setXYZ(i, u * w / 2 * (1 - .07 * (1 - Math.abs(v)) * u * u), s(Y, .85) * h / 2 * (1 - a * .55) + Math.sin(u * 9 + v * 5) * .004, v * d / 2 * (1 - .07 * (1 - Math.abs(u)) * v * v));
  }
  escalarUV(g, w * 2, d); g.computeVertexNormals(); return malla(g, m, x, y + h / 2, z);
}
