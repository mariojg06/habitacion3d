// Versión web: hace de servidor. Los diseños se guardan en el navegador de cada persona y no se envían a ningún sitio.
window.WEB = true;
(() => {
  const red = window.fetch.bind(window), P = 'h3d:p:', V = 'h3d:v:', R = 'h3d:encuesta', L = localStorage;
  const js = (x, cod = 200, cab = {}) => new Response(JSON.stringify(x), { status: cod, headers: { 'Content-Type': 'application/json', ...cab } });
  const lista = () => Object.keys(L).filter(k => k.startsWith(P)).map(k => k.slice(P.length)).sort((a, b) => a.localeCompare(b, 'es'));
  window.fetch = async (u, o = {}) => {
    if (typeof u !== 'string' || !u.startsWith('/api/')) return red(u, o);
    const r = decodeURIComponent(u), m = o.method ?? 'GET';
    try {
      if (r === '/api/proyectos') return js(lista());
      if (r.startsWith('/api/version/')) return js({ version: L.getItem(V + r.slice(13)) ?? '' });
      if (r.startsWith('/api/proyecto/')) {
        const n = r.slice(14), v = L.getItem(V + n) ?? '';
        if (m === 'DELETE') { L.removeItem(P + n); L.removeItem(V + n); return js({ ok: true }); }
        if (m === 'POST') {
          if (v && o.headers?.['X-Base'] !== v) return js({ error: 'este diseño ha cambiado en otra pestaña; recarga la página' }, 409);
          const n2 = Date.now() + '-' + Math.random().toString(36).slice(2, 7); L.setItem(P + n, o.body); L.setItem(V + n, n2); return js({ ok: true, version: n2 });
        }
        const x = L.getItem(P + n); return x == null ? js({ error: 'no existe' }, 404) : new Response(x, { headers: { 'X-Version': v } });
      }
      if (r === '/api/encuesta') { if (m === 'POST') { L.setItem(R, o.body); return js({ ok: true }); } return js(JSON.parse(L.getItem(R) ?? '{}')); }
    } catch (x) { return js({ error: x.name === 'QuotaExceededError' ? 'el navegador no tiene más espacio' : 'el navegador no deja guardar (¿modo privado?)' }, 500); }
    return js({ error: 'no disponible en la web' }, 404);
  };
})();
