// Cloudflare Pages (modo avançado): entrega os arquivos do site e atende pedidos de trecho
// (Range) dos vídeos, que o Safari exige para tocar. No GitHub Pages este arquivo é ignorado.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const video = url.pathname.endsWith('.mp4');
    const range = req.headers.get('Range');
    if (!video || !range || req.method !== 'GET') {
      const r = await env.ASSETS.fetch(req);
      if (!video) return r;
      const h = new Headers(r.headers);
      h.set('Accept-Ranges', 'bytes');
      return new Response(r.body, { status: r.status, headers: h });
    }
    const r = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
    if (!r.ok) return r;
    const buf = await r.arrayBuffer();
    const total = buf.byteLength;
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    let ini = 0, fim = total - 1;
    if (m && m[1] === '' && m[2] !== '') ini = Math.max(0, total - Number(m[2]));
    else if (m) { ini = Number(m[1] || 0); if (m[2] !== '') fim = Math.min(Number(m[2]), total - 1); }
    if (!m || ini > fim || ini >= total) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
    }
    const h = new Headers(r.headers);
    h.set('Accept-Ranges', 'bytes');
    h.set('Content-Range', `bytes ${ini}-${fim}/${total}`);
    h.set('Content-Length', String(fim - ini + 1));
    return new Response(new Uint8Array(buf, ini, fim - ini + 1), { status: 206, headers: h });
  },
};
