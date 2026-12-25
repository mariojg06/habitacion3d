import * as THREE from 'three';
import { textura, lamina, pantallaCodigo } from './texturas.js';

// El nombre del material (tipo|color) lo lee blender/render.py para afinarlo en Cycles.
const cache = new Map();
const P = {
  madera: { roughness: .52, tex: 'madera', n: .35 }, parquet: { roughness: .42, tex: 'parquet', n: .6 },
  lacado: { roughness: .38 }, plastico: { roughness: .45 }, tela: { roughness: .95, tex: 'tela', n: .7, sheen: .35 },
  sabana: { roughness: .9, tex: 'tela', n: .22, sheen: .25 }, lana: { roughness: 1, tex: 'lana', n: 1.3, sheen: .5 },
  metal: { roughness: .34, metalness: 1 }, pintado: { roughness: .42, metalness: .15 }, yeso: { roughness: .93, tex: 'yeso', n: .3 },
  baldosa: { roughness: .3, tex: 'baldosa', n: .7 }, hormigon: { roughness: .7, tex: 'hormigon', n: .4 },
  ceramica: { roughness: .28 }, hoja: { roughness: .5, side: THREE.DoubleSide }, tierra: { roughness: 1 }, papel: { roughness: .85 },
  polipiel: { roughness: .46 }, cuero: { roughness: .48, tex: 'lana', n: .12 },
};
export function mat(tipo, color = '#ffffff') {
  const id = tipo + '|' + color; if (cache.has(id)) return cache.get(id);
  let m;
  if (tipo === 'pantallaLampara') m = new THREE.MeshStandardMaterial({ color, emissive: '#ffcf94', emissiveIntensity: .35, roughness: .95, side: THREE.DoubleSide });
  else if (tipo === 'vidrio') m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, transparent: true, opacity: .1, depthWrite: false });
  else if (tipo === 'espejo') m = new THREE.MeshStandardMaterial({ color: '#f2f4f4', roughness: .02, metalness: 1, envMapIntensity: 1.6 });
  else if (tipo === 'visillo') m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: .62, side: THREE.DoubleSide });
  else if (tipo === 'emisivo') m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, roughness: .8 });
  else if (tipo === 'pantalla') { const t = pantallaCodigo(); m = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .9, roughness: .3 }); }
  else {
    const p = P[tipo] ?? P.lacado, o = { color, roughness: p.roughness, metalness: p.metalness ?? 0, side: p.side ?? THREE.FrontSide };
    if (p.tex) { const t = textura(p.tex); o.map = t.map; o.normalMap = t.normalMap; o.normalScale = new THREE.Vector2(p.n, p.n); }
    m = p.sheen ? new THREE.MeshPhysicalMaterial({ ...o, sheen: p.sheen, sheenRoughness: .8, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .4) }) : new THREE.MeshStandardMaterial(o);
  }
  m.name = id; cache.set(id, m); return m;
}
export function matLamina(semilla, colores) {
  const id = 'lamina|' + semilla + colores.join(); if (cache.has(id)) return cache.get(id);
  const m = new THREE.MeshStandardMaterial({ map: lamina(semilla, colores), roughness: .8 }); m.name = id; cache.set(id, m); return m;
}
