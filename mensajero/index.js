// Mensajero de Ubícame: reenvía entre los de una sala lo que manda cada uno.
// No sabe quién es nadie ni dónde está: todo llega cifrado con el código de la sala, que aquí no se conoce.
// Se ejecuta en Cloudflare Workers. Cada sala es un Durable Object que duerme mientras nadie manda nada.
const MAXIMO = 5, LARGO = 1500;
const DE_CASA = /^(null|https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/;

export default {
  async fetch(pide, env) {
    const u = new URL(pide.url), m = u.pathname.match(/^\/sala\/([0-9a-f]{64})$/);
    if (!m) return new Response('Mensajero de Ubícame en marcha.', { status: u.pathname === '/' ? 200 : 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const de = pide.headers.get('Origin');
    if (de && !DE_CASA.test(de)) return new Response('Solo para Ubícame.', { status: 403 });
    if (pide.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Falta el WebSocket.', { status: 426 });
    if (!/^[0-9a-f]{16}$/.test(u.searchParams.get('j') || '')) return new Response('Falta el jugador.', { status: 400 });
    return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(pide);
  },
};

export class Sala {
  constructor(ctx) {
    this.ctx = ctx;
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  // Los que están, sin contar los que ya han cerrado ni a quien se diga
  otros(ws) {
    return this.ctx.getWebSockets().filter(o => o !== ws && o.readyState === 1).map(o => [o, o.deserializeAttachment()]).filter(o => o[1]);
  }
  async fetch(pide) {
    const j = new URL(pide.url).searchParams.get('j'), [suyo, mio] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(mio);
    const ya = this.otros(mio);
    for (const [o, a] of ya) if (a.j === j) { o.serializeAttachment(null); o.close(4000, 'otra ventana'); }
    const estan = ya.filter(o => o[1].j !== j);
    if (new Set(estan.map(o => o[1].j)).size >= MAXIMO) mio.close(4001, 'sala llena');
    else {
      mio.serializeAttachment({ j });
      const ahora = Date.now();
      mio.send(JSON.stringify({ hola: estan.map(([, a]) => ({ j: a.j, d: a.d, e: a.h ? ahora - a.h : 0 })) }));
      this.reparte(mio, { j });
    }
    return new Response(null, { status: 101, webSocket: suyo });
  }
  reparte(ws, cosa) {
    const t = JSON.stringify(cosa);
    for (const [o] of this.otros(ws)) try { o.send(t); } catch {}
  }
  webSocketMessage(ws, t) {
    const a = ws.deserializeAttachment();
    if (!a || typeof t !== 'string' || t.length > LARGO) return;
    let d; try { ({ d } = JSON.parse(t)); } catch { return; }
    if (typeof d !== 'string') return;
    ws.serializeAttachment({ j: a.j, d, h: Date.now() }); // lo último de cada uno, para quien entre después
    this.reparte(ws, { j: a.j, d, e: 0 });
  }
  webSocketClose(ws) { this.adios(ws); }
  webSocketError(ws) { this.adios(ws); }
  adios(ws) {
    const a = ws.deserializeAttachment();
    if (a) { ws.serializeAttachment(null); this.reparte(ws, { j: a.j, f: 1 }); }
    try { ws.close(); } catch {}
  }
}
