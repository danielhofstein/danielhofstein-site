/* Carries messages between the big screen and the phones.

   How it stays up: the screen connects to every relay it can reach and keeps its state on each one.
   Every phone does the same and sends each tap through every relay it has, and the screen ignores the repeats.
   So if one relay is down, slow, or blocked on somebody's wifi, nothing is lost.

   To move to a dedicated service later, replace this one file and keep the same two functions: host() and join(). */
(function () {
  "use strict";
  var S = window.SEMINAR;
  var BEAT = 8000;        /* the screen says "still here" this often */
  var LIVE = 25000;       /* a phone treats the screen as live for this long after hearing it */
  var FRESH = 12000;      /* a stored copy of the state buys this long, enough for one beat to arrive */
  var REPLAY = 600000;    /* a phone repeats what it sent in this window whenever the screen's connection comes back */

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

  /* ---------- the big screen ---------- */
  function host(o) {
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

  /* ---------- a phone (and the host's remote) ---------- */
  function join(o) {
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

  window.SeminarNet = { host: host, join: join, relays: relays, rid: rid };
})();
