import { DurableObject } from "cloudflare:workers";

/** Una sala por pareja. Reenvía mensajes solo al otro integrante. */
export class CoupleRoom extends DurableObject {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/connect") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("esperaba websocket", { status: 426 });
      const userId = req.headers.get("X-User-Id");
      if (!userId) return new Response("sin usuario", { status: 400 });
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ userId });
      return new Response(null, { status: 101, webSocket: pair[0], headers: { "Sec-WebSocket-Protocol": "pareja" } });
    }

    if (url.pathname === "/broadcast" && req.method === "POST") {
      const { from, message } = (await req.json()) as { from: string; message: unknown };
      const text = JSON.stringify(message);
      for (const ws of this.ctx.getWebSockets()) {
        const att = ws.deserializeAttachment() as { userId?: string } | null;
        if (att?.userId && att.userId !== from) {
          try { ws.send(text); } catch { /* socket cerrado */ }
        }
      }
      return new Response("ok");
    }
    return new Response("no existe", { status: 404 });
  }

  // El cliente no manda nada útil; ignoramos mensajes entrantes (solo ping).
  webSocketMessage(ws: WebSocket, msg: string | ArrayBuffer) {
    if (msg === "ping") ws.send("pong");
  }
  webSocketClose(ws: WebSocket, code: number) { try { ws.close(code); } catch { /* ya cerrado */ } }
}
