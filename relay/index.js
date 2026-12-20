/* The private relay for the live show (danielhofstein.com/show and /play).

   What it does. The big screen, the phones, and Daniel's remote each open one WebSocket to a room, named by the
   four-letter code on the screen. The relay passes messages along and keeps nothing but the newest copy of what is
   on the screen.

   Who can do what.
   - The screen proves itself with the room's key. Only the screen can change what the phones see.
   - A phone can read what is on the screen and send its own taps and answers. Those go to the screen and nowhere
     else: no phone ever receives another phone's messages.
   - The remote proves itself with the same key. It can send commands to the screen and read the private inbox.

   What is stored. Per room: a hash of the key, the newest screen state, and the newest private inbox for the remote.
   A room that the screen has left alone for a day and a half is wiped. Answers and messages are never stored here.
   They pass through to the screen, which keeps them in the laptop's browser.

   The pages speak this protocol in /seminar/net.js. Every frame is JSON text, except "ping" and "pong". */
import { DurableObject } from "cloudflare:workers";

const CODE = /^[BCDFGHJ-NP-TV-Z]{4}$/;                 /* the same letters the show screen draws room codes from */
const CID = /^[a-z0-9]{8,24}$/;
const KEY = /^[a-z0-9]{12,40}$/;
const ORIGINS = [/^https:\/\/(www\.)?danielhofstein\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/];
const MAX_SOCKETS = 5000;                               /* per room */
const LIMIT = { h: 160 * 1024, r: 4 * 1024, p: 8 * 1024 };   /* largest frame each side may send, in characters */
const MAX_STATE = 64 * 1024, MAX_SIDE = 128 * 1024;
const SAVE_EVERY = 3000;                                /* the newest state is written to storage at most this often */
const IDLE_WIPE = 36 * 3600 * 1000;                     /* a room is forgotten this long after its screen was last heard */
const BURST = 40, PER_SECOND = 4;                       /* how fast one phone may send */

function plain(text, status) { return new Response(text + "\n", { status: status || 200, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" } }); }
async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return plain("Seminar relay.");
    const socket = request.headers.get("Upgrade") === "websocket";
    const origin = request.headers.get("Origin") || "";
    const known = ORIGINS.some((r) => r.test(origin));

    /* The connection check page opens this, says "ping", and hangs up. No room is involved. */
    if (url.pathname === "/ping") {
      if (!socket) return plain("Expected a WebSocket.", 426);
      if (!known) return plain("Forbidden.", 403);
      const [client, server] = Object.values(new WebSocketPair());
      server.accept();
      server.addEventListener("message", (e) => { try { if (e.data === "ping") server.send("pong"); } catch (err) {} });
      server.addEventListener("close", () => { try { server.close(); } catch (err) {} });
      return new Response(null, { status: 101, webSocket: client });
    }

    const m = /^\/r\/([A-Z]{4})$/.exec(url.pathname);
    if (!m || !CODE.test(m[1])) return plain("Not found.", 404);
    if (!socket) return plain("Expected a WebSocket.", 426);
    if (!known) return plain("Forbidden.", 403);
    const role = url.searchParams.get("role"), cid = url.searchParams.get("cid") || "";
    if (role !== "h" && role !== "r" && role !== "p") return plain("Bad role.", 400);
    if (role !== "h" && !CID.test(cid)) return plain("Bad id.", 400);
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(request);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.owner = "";          /* hash of the room's key, set by the first screen to arrive */
    this.state = "";          /* newest screen state, as JSON text */
    this.side = "";           /* newest private inbox for the remote, as JSON text */
    this.seen = 0;            /* when the screen was last heard */
    this.dirty = false; this.savedAt = 0; this.later = null;
    this.buckets = new Map();
    this.wipe = Number(env.IDLE_WIPE_MS) || IDLE_WIPE;       /* IDLE_WIPE_MS exists so tests can use a short time */
    /* "ping" is answered without waking this object, so idle phones cost nothing. */
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      const m = await ctx.storage.get(["owner", "s", "i", "seen"]);
      this.owner = m.get("owner") || ""; this.state = m.get("s") || ""; this.side = m.get("i") || ""; this.seen = m.get("seen") || 0;
    });
  }

  /* ---- helpers ---- */
  at(ws) { return ws.deserializeAttachment() || {}; }
  tx(ws, text) { try { ws.send(text); } catch (e) {} }
  /* Hang up. The runtime only takes some close codes, so fall back to a plain 1000 if it turns one down. */
  bye(ws, code, why) { try { ws.close(code, why || ""); } catch (e) { try { ws.close(1000, why || ""); } catch (e2) {} } }
  authed(tag, except) { return this.ctx.getWebSockets(tag).filter((ws) => ws !== except && this.at(ws).a === 1); }
  hostUp(except) { return this.authed("h", except).length > 0; }
  toHosts(text) { for (const ws of this.authed("h")) this.tx(ws, text); }
  toRemotes(text) { for (const ws of this.authed("r")) this.tx(ws, text); }
  toAudience(text) { for (const ws of this.ctx.getWebSockets("p")) this.tx(ws, text); this.toRemotes(text); }
  refuse(ws, why) { this.tx(ws, JSON.stringify({ t: "no", why })); this.bye(ws, 4003, why); }
  hello(ws) { this.tx(ws, JSON.stringify({ t: "ok", now: Date.now(), host: this.hostUp() })); }
  sendState(ws) { if (this.state) this.tx(ws, '{"t":"s","r":1,"d":' + this.state + "}"); }
  save(force) {
    if (!this.dirty) return;
    const now = Date.now();
    if (!force && now - this.savedAt < SAVE_EVERY) {
      /* Too soon after the last write. Come back once, so the newest state is stored even if the screen goes quiet. */
      if (!this.later) this.later = setTimeout(() => { this.later = null; this.save(true); }, SAVE_EVERY);
      return;
    }
    this.savedAt = now; this.dirty = false;
    this.ctx.storage.put({ s: this.state, i: this.side, seen: this.seen });
  }
  /* One phone may send a burst, then a steady trickle. Anything past that is dropped. */
  allow(ws) {
    const now = Date.now(); let b = this.buckets.get(ws);
    if (!b) { b = { n: BURST, t: now }; this.buckets.set(ws, b); }
    b.n = Math.min(BURST, b.n + (now - b.t) / 1000 * PER_SECOND); b.t = now;
    if (b.n < 1) return false;
    b.n -= 1; return true;
  }

  /* ---- a new connection ---- */
  async fetch(request) {
    const url = new URL(request.url), role = url.searchParams.get("role"), cid = url.searchParams.get("cid") || "";
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) return plain("This room is full.", 503);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    /* a: 1 once this socket may act in its role. A phone needs no key. The screen and the remote must send it first. */
    server.serializeAttachment({ r: role, c: cid, a: role === "p" ? 1 : 0 });
    if (role === "p") { this.hello(server); this.sendState(server); }
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ---- messages ---- */
  async webSocketMessage(ws, raw) {
    const at = this.at(ws);
    if (typeof raw !== "string" || raw.length > (LIMIT[at.r] || 0)) return this.bye(ws, 1009, "too big");
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== "object") return;
    if (at.a !== 1) return this.key(ws, at, m);
    if (at.r === "h") return this.fromScreen(m);
    if (!this.allow(ws)) return;
    if (m.t === "u" && m.d && typeof m.d === "object") this.toHosts('{"t":"u","c":"' + at.c + '","d":' + JSON.stringify(m.d) + "}");
    else if (m.t === "c" && at.r === "r" && m.d && typeof m.d === "object") this.toHosts('{"t":"c","d":' + JSON.stringify(m.d) + "}");
    else if (m.t === "get") this.sendState(ws);
  }

  /* The screen or the remote proving it holds the room's key. */
  async key(ws, at, m) {
    if (m.t !== "hi" || typeof m.key !== "string" || !KEY.test(m.key)) return this.refuse(ws, "hello");
    /* Every hash is worked out first. From there to the decision nothing waits, so two screens arriving at the same
       moment cannot both claim one room. */
    const hash = await sha256(m.key);
    const lock = this.env.OWNER_SECRET ? await sha256(String(this.env.OWNER_SECRET)) : "";
    const shown = lock ? await sha256(typeof m.own === "string" ? m.own : "") : "";
    if (this.owner && hash !== this.owner) return this.refuse(ws, "key");
    if (!this.owner) {
      if (at.r !== "h") return this.refuse(ws, "none");                      /* a remote for a room no screen is running */
      if (lock && shown !== lock) return this.refuse(ws, "owner");           /* optional lock: only a screen that knows OWNER_SECRET may start a room */
      this.owner = hash; this.seen = Date.now();
      this.ctx.storage.put({ owner: hash, seen: this.seen });                /* replies wait until this is written */
    }
    at.a = 1; ws.serializeAttachment(at);
    this.hello(ws);
    if (at.r === "h") {
      this.seen = Date.now(); this.dirty = true;
      this.ctx.storage.setAlarm(Date.now() + this.wipe);
      this.toAudience('{"t":"host","up":true}');
    } else {
      this.sendState(ws);
      this.tx(ws, '{"t":"i","d":' + (this.side || "null") + "}");
    }
  }

  fromScreen(m) {
    this.seen = Date.now();
    if (m.t === "s" && m.d && typeof m.d === "object") {
      const json = JSON.stringify(m.d); if (json.length > MAX_STATE) return;
      this.state = json; this.dirty = true;
      this.toAudience('{"t":"s","d":' + json + "}");
    } else if (m.t === "i") {
      const json = m.d && typeof m.d === "object" ? JSON.stringify(m.d) : ""; if (json.length > MAX_SIDE) return;
      this.side = json; this.dirty = true;
      this.toRemotes('{"t":"i","d":' + (json || "null") + "}");
    } else if (m.t === "h" && m.d && typeof m.d === "object") {
      this.toAudience('{"t":"h","d":' + JSON.stringify(m.d) + "}");          /* the screen's heartbeat */
    }
    this.save(false);
  }

  /* ---- a connection ends ---- */
  gone(ws) {
    const at = this.at(ws); this.buckets.delete(ws);
    if (at.r === "h" && at.a === 1) {
      this.dirty = true; this.save(true);
      if (!this.hostUp(ws)) this.toAudience('{"t":"host","up":false}');
    }
  }
  async webSocketClose(ws, code) {
    this.gone(ws);
    this.bye(ws, code === 1000 || (code >= 3000 && code <= 4999) ? code : 1000);      /* finish the closing handshake */
  }
  async webSocketError(ws) { this.gone(ws); this.bye(ws, 1011); }

  /* ---- forgetting an old room ---- */
  async alarm() {
    const up = this.hostUp(), idle = Date.now() - this.seen;
    if (up || idle < this.wipe) { await this.ctx.storage.setAlarm(Date.now() + Math.max(1000, up ? this.wipe : this.wipe - idle)); return; }
    /* Tell whoever is still connected first: a page acts on the message even if the hang-up is slow to land. */
    for (const ws of this.ctx.getWebSockets()) { this.tx(ws, '{"t":"gone"}'); this.bye(ws, 4001, "room closed"); }
    await this.ctx.storage.deleteAll();
    this.owner = ""; this.state = ""; this.side = ""; this.seen = 0; this.dirty = false;
  }
}
