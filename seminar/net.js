/* Carries messages between the big screen and the phones. There are two ways to do it, and the pages use one of them.

   1. The private relay (when BACKEND is set in topics.js). One connection each to Daniel's own relay, which is the
      code in /relay/. A phone's taps go to the screen and nowhere else, and only the screen can change what phones
      see. This is the one to use with an audience.

   2. Free public relays (when BACKEND is empty). The screen connects to every relay it can reach and keeps its state
      on each one. Every phone does the same and sends each tap through every relay it has, and the screen ignores
      the repeats. Nothing is private on these: fine for rehearsal only.

   Both keep the same two functions for the pages: host() for the screen and join() for a phone or the remote. */
(function () {
  "use strict";
  var S = window.SEMINAR;
  var BEAT = 8000;        /* the screen says "still here" this often */
  var LIVE = 25000;       /* a phone treats the screen as live for this long after hearing it */
  var FRESH = 12000;      /* a stored copy of the state buys this long, enough for one beat to arrive */
  var REPLAY = 600000;    /* a phone repeats what it sent in this window whenever the screen's connection comes back */

  /* The private relay's address, or "" to use the public relays. Local test hook: ?devws=ws://localhost:8787 */
  function backend() {
    var q = new URLSearchParams(location.search), d = q.get("devws");
    if (d && /^ws:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(d)) return d;
    if (q.get("dev")) return "";
    var b = typeof S.BACKEND === "string" ? S.BACKEND.replace(/\/+$/, "") : "";
    return /^wss:\/\/[a-z0-9.-]+(:\d{2,5})?$/i.test(b) ? b : "";
  }
  function relays() {
    /* Local test hook: ?dev=ws://localhost:8881,ws://localhost:8882 (this machine only, never another host). */
    var d = new URLSearchParams(location.search).get("dev");
    if (d) {
      var list = d.split(",").filter(function (u) { return /^ws:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(u); });
      if (list.length) return list;
    }
    return S.RELAYS.slice();
  }
  function rid(n) {
    var s = "", a = new Uint32Array(n), set = "abcdefghjkmnpqrstuvwxyz23456789";
    crypto.getRandomValues(a);
    for (var i = 0; i < n; i++) s += set.charAt(a[i] % set.length);
    return s;
  }
  function parse(buf) {
    try { var v = JSON.parse(buf.toString()); return v && typeof v === "object" ? v : null; } catch (e) { return null; }
  }
  function open(url, clientId, h) {
    var c, fails = 0;
    try {
      c = mqtt.connect(url, { clientId: clientId, clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 8000, resubscribe: false });
    } catch (e) { return null; }
    /* A mistake in the page's own code must never take a connection down with it: report it, and keep the link alive. */
    function safe(fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }, 0); } }
    c.on("connect", function () { fails = 0; c.options.reconnectPeriod = 2500; safe(function () { h.up(c); }); });
    c.on("close", function () {
      /* A relay that keeps refusing gets asked less often, so a blocked one does not drain a phone. */
      fails++; if (fails > 2) c.options.reconnectPeriod = Math.min(20000, 2500 * fails);
      safe(function () { h.down(c); });
    });
    c.on("error", function () {});
    c.on("message", function (topic, payload, packet) { safe(function () { h.msg(topic, payload, packet || {}, c); }); });
    return c;
  }
  function openAll(prefix, h) {
    return relays().map(function (url) { return open(url, prefix + rid(8), h); }).filter(Boolean);
  }
  function upCount(clients) { return clients.filter(function (c) { return c.connected; }).length; }

  /* ---------- public relays: the big screen ---------- */
  function hostMqtt(o) {
    var base = S.TOPIC + o.room + "/", state = null, side = null, closed = false, ended = false, clients = [], inst = rid(6);
    function seq() { return state && typeof state.seq === "number" ? state.seq : 0; }
    function pubState(c, json) { if (state !== null && c.connected) c.publish(base + "s", json || JSON.stringify(state), { qos: 1, retain: true }); }
    /* The inbox for the host's remote lives under the remote's private key, apart from what phones can see. */
    function pubSide(c) { if (side !== null && c.connected) c.publish(base + "i/" + o.key, side, { qos: 1, retain: true }); }
    function status() { if (!closed) o.onStatus({ up: upCount(clients), total: clients.length }); }
    /* Each beat names this connection (e). When a phone sees a new name on a relay, it knows the screen was away
       on that relay, however briefly, and sends its recent taps there again. */
    function beat(c) { if (c.connected) c.publish(base + "h", JSON.stringify({ q: seq(), e: inst + "." + c._n, t: Date.now() }), { qos: 0 }); }   /* t: the screen's clock, so phones can count down in step with it */
    function listen(c, tries) {
      c.subscribe([base + "u/+", base + "c/" + o.key], { qos: 1 }, function (err) {
        if (closed || !c.connected) return;
        if (err) { if (tries < 5) setTimeout(function () { listen(c, tries + 1); }, 2000); return; }
        pubState(c); pubSide(c); beat(c);            /* only once this side is really listening */
      });
    }
    clients = openAll("host-", {
      up: function (c) { c._n = (c._n || 0) + 1; listen(c, 0); status(); },
      down: status,
      msg: function (topic, buf) {
        if (closed || topic.indexOf(base) !== 0) return;
        var rest = topic.slice(base.length).split("/"), m = parse(buf);
        if (!m || rest.length !== 2) return;
        if (rest[0] === "u") o.onUp(rest[1], m);
        else if (rest[0] === "c" && rest[1] === o.key) o.onCmd(m);
      }
    });
    var timer = setInterval(function () { clients.forEach(beat); }, BEAT);
    setTimeout(status, 0);
    return {
      /* Call after every change. The newest state is stored on each relay for late joiners. */
      setState: function (s) { if (ended) return; state = s; var json = JSON.stringify(s); clients.forEach(function (c) { pubState(c, json); }); },
      setSide: function (obj) { if (ended) return; side = JSON.stringify(obj); clients.forEach(pubSide); },
      /* Remove the stored inbox from the relays (when the show ends or the remote key changes). */
      wipeSide: function () { side = ""; clients.forEach(pubSide); side = null; },
      close: function () { closed = true; clearInterval(timer); clients.forEach(function (c) { c.end(true); }); },
      /* End the show: phones get a final "that's it", then this side hangs up. */
      end: function () {
        var self = this; this.wipeSide(); state = { end: true, seq: seq() + 1 }; ended = true;
        var json = JSON.stringify(state); clients.forEach(function (c) { pubState(c, json); });
        setTimeout(function () { self.close(); }, 700);
      }
    };
  }

  /* ---------- public relays: a phone (and the host's remote) ---------- */
  function joinMqtt(o) {
    var base = S.TOPIC + o.room + "/", up = base + "u/" + o.cid;
    var best = -1, liveUntil = 0, outbox = [], n = 0, closed = false, clients = [], hiddenAt = 0, lastResub = 0;
    var sideTopic = o.side && o.onSide ? base + "i/" + o.side : "";
    function live() { return Date.now() < liveUntil; }
    function status() { if (!closed) o.onStatus({ link: upCount(clients) > 0, live: live() }); }
    function flush(c) { var now = Date.now(); outbox.forEach(function (it) { if (now - it.at < REPLAY) c.publish(up, it.p, { qos: 1 }); }); }
    function flushAll() { clients.forEach(function (c) { if (c.connected) flush(c); }); }
    function heard(ms) {
      var back = liveUntil > 0 && !live();          /* the screen had gone quiet and is back */
      liveUntil = Math.max(liveUntil, Date.now() + ms);
      if (back) flushAll();                          /* anything sent while it was away goes again */
    }
    var handlers = {
      up: function (c) { c.subscribe([base + "s", base + "h"].concat(sideTopic ? [sideTopic] : []), { qos: 1 }); flush(c); status(); },
      down: status,
      msg: function (topic, buf, packet, c) {
        if (closed) return;
        var m = parse(buf);
        if (sideTopic && topic === sideTopic) { o.onSide(m); return; }   /* null when the screen wiped it */
        if (!m) return;
        if (topic === base + "h") {
          heard(LIVE);
          if (typeof m.t === "number" && isFinite(m.t) && o.onBeat) o.onBeat(m.t);
          if (typeof m.e === "string" && c._e !== m.e) { c._e = m.e; flush(c); }   /* the screen (re)connected here: repeat recent taps */
          /* The screen is ahead of what this phone has: ask each relay for its stored copy again. */
          if (typeof m.q === "number" && m.q > best && Date.now() - lastResub > 4000) {
            lastResub = Date.now();
            clients.forEach(function (c) { if (c.connected) c.subscribe(base + "s", { qos: 1 }); });
          }
        } else if (topic === base + "s") {
          if (typeof m.seq !== "number" || m.seq < best) return;   /* an older copy, from a relay the screen has lost */
          heard(packet.retain ? FRESH : LIVE);
          if (m.seq > best) { best = m.seq; o.onState(m); }
        }
        status();
      }
    };
    function connect() { clients = openAll(o.prefix || "p-", handlers); }
    connect();
    var timer = setInterval(status, 2000);
    /* A phone that was locked or switched apps comes back with dead connections. Start them clean. */
    function onVis() {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (closed || !hiddenAt || Date.now() - hiddenAt < 5000) return;
      var old = clients; connect(); old.forEach(function (c) { c.end(true); });
    }
    document.addEventListener("visibilitychange", onVis);
    return {
      /* Phone to screen. Sent on every relay that is up, kept briefly, and repeated when a connection returns.
         once: true is for taps that are stale a moment later (pace buttons, game progress): sent now, never repeated. */
      send: function (obj, opt) {
        n = Math.max(n + 1, Date.now()); obj.n = n;
        var it = { p: JSON.stringify(obj), at: Date.now() };
        if (!(opt && opt.once)) { outbox.push(it); if (outbox.length > 60) outbox.shift(); }
        var sent = false;
        clients.forEach(function (c) { if (c.connected) { c.publish(up, it.p, { qos: 1 }); sent = true; } });
        return sent;
      },
      /* Remote to screen. Never repeated later: a late "open card 5" would be worse than a lost one. */
      cmd: function (key, obj) {
        obj.i = rid(12); var p = JSON.stringify(obj), sent = false;
        clients.forEach(function (c) { if (c.connected) { c.publish(base + "c/" + key, p, { qos: 0 }); sent = true; } });
        return sent;
      },
      linked: function () { return upCount(clients) > 0; },
      close: function () { closed = true; clearInterval(timer); document.removeEventListener("visibilitychange", onVis); clients.forEach(function (c) { c.end(true); }); }
    };
  }

  /* ---------- the private relay: one connection that keeps itself alive ---------- */
  var PING = 10000;       /* a phone says "ping" this often. The relay answers "pong" without waking the room, and it costs nothing. */
  var HEARD = 18000;      /* on this one orderly line, a phone treats the screen as live for this long after hearing it (two missed heartbeats) */
  function line(url, h) {
    var ws = null, dead = false, fails = 0, retryT = null, pingT = null, lastPong = 0, every = h.ping || PING;
    var self = { connected: false, n: 0 };
    function safe(fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }, 0); } }
    function unhook(s) { s.onopen = s.onmessage = s.onclose = s.onerror = null; }
    function connect() {
      clearTimeout(retryT); if (dead || ws) return;
      var s; try { s = new WebSocket(url); } catch (e) { again(); return; }
      ws = s;
      s.onopen = function () {
        if (s !== ws) return;
        fails = 0; self.connected = true; self.n++; lastPong = Date.now();
        clearInterval(pingT); pingT = setInterval(ping, every);
        safe(function () { h.up(self); });
      };
      s.onmessage = function (e) {
        if (s !== ws || typeof e.data !== "string") return;
        if (e.data === "pong") { lastPong = Date.now(); return; }
        safe(function () { h.msg(e.data, self); });
      };
      s.onclose = function () { if (s === ws) lost(); };
      s.onerror = function () {};
    }
    function lost() {
      clearInterval(pingT); ws = null;
      var was = self.connected; self.connected = false;
      if (was) safe(function () { h.down(self); });
      if (!dead) again();
    }
    /* A line that keeps failing is tried less often, up to every 15 seconds, with some scatter so a room does not redial in step. */
    function again() { fails++; clearTimeout(retryT); retryT = setTimeout(connect, Math.min(15000, 500 * Math.pow(1.7, Math.min(fails - 1, 7))) * (0.75 + Math.random() * 0.5)); }
    function hangUp() { var s = ws; if (!s) return; unhook(s); try { s.close(); } catch (e) {} lost(); }
    function ping() {
      if (!ws) return;
      if (Date.now() - lastPong > every * 2 + 3000) { fails = 0; hangUp(); return; }       /* nothing heard for too long: this line is dead */
      try { ws.send("ping"); } catch (e) {}
    }
    /* Is this line still alive? Ask, and start over if no answer comes in time. Used when there is reason to doubt it. */
    function probe(ms) {
      if (!ws || dead || !self.connected) return;
      var s = ws, at = Date.now(); try { s.send("ping"); } catch (e) {}
      setTimeout(function () { if (s === ws && !dead && lastPong < at) { fails = 0; hangUp(); } }, ms);
    }
    /* A laptop that slept or a phone that was put away can wake with a dead line and no word of it. A jump in the
       clock between two ticks gives the sleep away. */
    var tick = Date.now(), watch = setInterval(function () { var now = Date.now(), gap = now - tick; tick = now; if (gap > 12000) probe(4000); }, 2000);
    self.probe = probe;
    self.send = function (text) { if (ws && self.connected) { try { ws.send(text); return true; } catch (e) {} } return false; };
    self.kick = function () { if (dead) return; fails = 0; if (ws) { var s = ws; unhook(s); try { s.close(); } catch (e) {} clearInterval(pingT); ws = null; var was = self.connected; self.connected = false; if (was) safe(function () { h.down(self); }); } connect(); };   /* start over now */
    self.stop = function () { dead = true; clearTimeout(retryT); clearInterval(pingT); clearInterval(watch); if (ws) { var s = ws; unhook(s); try { s.close(); } catch (e) {} ws = null; } self.connected = false; };
    connect();
    return self;
  }

  /* ---------- the private relay: the big screen ---------- */
  function hostWs(o, url) {
    var state = null, side = null, closed = false, ended = false, inst = rid(6), authed = false, refused = "";
    function seq() { return state && typeof state.seq === "number" ? state.seq : 0; }
    function ok() { return authed && c.connected; }
    function status() { if (!closed) o.onStatus({ up: ok() ? 1 : 0, total: 1, mine: true, refused: refused }); }
    function sendState(json) { if (state !== null && ok()) c.send('{"t":"s","d":' + (json || JSON.stringify(state)) + "}"); }
    function sendSide() { if (side !== null && ok()) c.send('{"t":"i","d":' + (side || "null") + "}"); }
    function beat() { if (ok()) c.send(JSON.stringify({ t: "h", d: { q: seq(), e: inst + "." + c.n, t: Date.now() } })); }
    var c = line(url + "/r/" + o.room + "?role=h", {
      ping: 5000,                                                  /* the screen checks its line often: a dead one is noticed within about 13 seconds */
      up: function () { authed = false; var hi = { t: "hi", key: o.key }; if (o.own) hi.own = o.own; c.send(JSON.stringify(hi)); },
      down: function () { authed = false; status(); },
      msg: function (data) {
        if (closed) return;
        var m = parse(data); if (!m) return;
        if (m.t === "ok") { authed = true; refused = ""; sendState(); sendSide(); beat(); status(); }
        else if (m.t === "no") { refused = typeof m.why === "string" ? m.why : "no"; authed = false; c.stop(); status(); }      /* the relay will not let this screen run this room */
        else if (m.t === "gone") c.kick();
        else if (!authed) return;
        else if (m.t === "u" && typeof m.c === "string" && m.d && typeof m.d === "object") o.onUp(m.c, m.d);
        else if (m.t === "c" && m.d && typeof m.d === "object") o.onCmd(m.d);
      }
    });
    var timer = setInterval(beat, BEAT);
    setTimeout(status, 0);
    return {
      setState: function (s) { if (ended) return; state = s; sendState(JSON.stringify(s)); },
      setSide: function (obj) { if (ended) return; side = JSON.stringify(obj); sendSide(); },
      wipeSide: function () { side = ""; sendSide(); side = null; },
      close: function () { closed = true; clearInterval(timer); c.stop(); },
      end: function () {
        var self = this; this.wipeSide(); state = { end: true, seq: seq() + 1 }; ended = true; sendState();
        setTimeout(function () { self.close(); }, 700);
      }
    };
  }

  /* ---------- the private relay: a phone (and the host's remote) ---------- */
  function joinWs(o, url) {
    var best = -1, liveUntil = 0, outbox = [], n = 0, closed = false, hiddenAt = 0, lastGet = 0, lastE = "", refused = false;
    var remote = !!(o.side && o.onSide), authed = false, hostUp = false;
    function live() { return c.connected && Date.now() < liveUntil; }
    function status() { if (!closed) o.onStatus({ link: c.connected, live: live() }); }
    function wrap(p) { return '{"t":"u","d":' + p + "}"; }
    function flush() { if (!authed || !c.connected) return; var now = Date.now(); outbox.forEach(function (it) { if (now - it.at < REPLAY) c.send(wrap(it.p)); }); }
    var asked = false;
    function heard(ms) {
      var back = liveUntil > 0 && Date.now() >= liveUntil;      /* the screen had gone quiet and is back */
      liveUntil = Math.max(liveUntil, Date.now() + ms); asked = false;
      if (back) flush();
    }
    /* The screen has gone quiet. It may be the screen, or it may be this phone's own line: ask the relay once. */
    function doubt() { if (!asked && hostUp && c.connected && liveUntil > 0 && Date.now() >= liveUntil) { asked = true; c.probe(4000); } }
    var c = line(url + "/r/" + o.room + "?role=" + (remote ? "r" : "p") + "&cid=" + o.cid, {
      up: function () { authed = false; if (remote) c.send(JSON.stringify({ t: "hi", key: o.side })); status(); },
      down: function () { authed = false; hostUp = false; status(); },
      msg: function (data) {
        if (closed) return;
        var m = parse(data); if (!m) return;
        if (m.t === "ok") { authed = true; hostUp = !!m.host; if (!hostUp) liveUntil = 0; else flush(); }   /* back on the line: anything sent while away goes again */
        else if (m.t === "no") { refused = true; c.stop(); }                                    /* a remote whose key no longer fits this room */
        else if (m.t === "gone") c.kick();
        else if (m.t === "host") { hostUp = !!m.up; if (!hostUp) liveUntil = 0; }               /* the screen left, or came back. Its heartbeat follows when it is back. */
        else if (m.t === "h" && m.d && typeof m.d === "object") {
          heard(HEARD);
          if (typeof m.d.t === "number" && isFinite(m.d.t) && o.onBeat) o.onBeat(m.d.t);
          if (typeof m.d.e === "string" && lastE !== m.d.e) { lastE = m.d.e; flush(); }         /* the screen (re)connected: repeat recent taps */
          if (typeof m.d.q === "number" && m.d.q > best && Date.now() - lastGet > 4000) { lastGet = Date.now(); c.send('{"t":"get"}'); }   /* the screen is ahead of what this phone has */
        } else if (m.t === "s" && m.d && typeof m.d === "object") {
          if (typeof m.d.seq !== "number" || m.d.seq < best) return;
          if (!m.r) heard(HEARD); else if (hostUp) heard(FRESH);                                 /* a stored copy only counts as live while the screen is there */
          if (m.d.seq > best) { best = m.d.seq; o.onState(m.d); }
        } else if (m.t === "i" && remote) o.onSide(m.d && typeof m.d === "object" ? m.d : null);
        status();
      }
    });
    var timer = setInterval(function () { doubt(); status(); }, 2000);
    function onVis() {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (closed || refused || !hiddenAt || Date.now() - hiddenAt < 5000) return;
      c.probe(1500);                                               /* a phone that was locked often comes back with a dead line */
    }
    document.addEventListener("visibilitychange", onVis);
    return {
      send: function (obj, opt) {
        n = Math.max(n + 1, Date.now()); obj.n = n;
        var it = { p: JSON.stringify(obj), at: Date.now() };
        if (!(opt && opt.once)) { outbox.push(it); if (outbox.length > 60) outbox.shift(); }
        return authed && c.send(wrap(it.p));
      },
      cmd: function (key, obj) { obj.i = rid(12); return authed && c.send('{"t":"c","d":' + JSON.stringify(obj) + "}"); },
      linked: function () { return c.connected; },
      close: function () { closed = true; clearInterval(timer); document.removeEventListener("visibilitychange", onVis); c.stop(); }
    };
  }

  function host(o) { var url = backend(); return url ? hostWs(o, url) : hostMqtt(o); }
  function join(o) { var url = backend(); return url ? joinWs(o, url) : joinMqtt(o); }
  window.SeminarNet = { host: host, join: join, relays: relays, backend: backend, rid: rid };
})();
