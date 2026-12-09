/* ONLINE PLAY: the link between two devices (Ryan, Dec 3: "PvP ... full control"; Dec 5: "the phone could not join ... no lag").
   Plan and sources: docs/play/ONLINE-PLAN.md.
   - Room codes are 4 digits (no letters that look alike in the pixel font: U/V, 2/Z, 5/S, 8/B).
   - RELAY FIRST: both devices connect to three free public MQTT brokers over secure WebSocket at once. The guest says "join" on
     all of them, and the host answers on the first one the join came in on. This works on every network, mobile data included.
     There is no account, no server of ours and no library to load (a ~100-line MQTT client is below).
   - THEN DIRECT: through that relay the two devices swap WebRTC offers. If a direct data channel opens (same Wi-Fi, most home
     networks), messages move to it for less delay; if not, the match stays on the relay.
   - Every message is numbered and delivered in order, so nothing is lost or doubled when the link switches. A ping every
     second measures the round trip (conn.rtt, seconds). 10 s of silence ends the link.
   - ?net=local: two tabs on one computer through a BroadcastChannel (no internet). ?net=relay: never go direct (to test the relay).
   API: Net.host({ onCode(code), onConnect(conn), onError(msg) }) and Net.join(code, { onConnect(conn), onError(msg) }).
   conn = { send(obj), close(), onmessage: fn(obj), onclose: fn(), rtt, via: "relay" | "direct" | "local" }. */
(function (root) {
  const CODE_LEN = 4;
  const newCode = () => Array.from({ length: CODE_LEN }, () => Math.random() * 10 | 0).join("");
  const cleanCode = s => String(s || "").replace(/[^0-9]/g, "").slice(0, CODE_LEN);
  const local = () => /[?&]net=local\b/.test(location.search);
  const relayOnly = () => /[?&]net=relay\b/.test(location.search);
  const BROKERS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
  const TOPIC = code => "tennis101/v2/room/" + code;
  const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  const now = () => performance.now();

  /* ---------- a minimal MQTT 3.1.1 client (QoS 0 only) over WebSocket ---------- */
  const te = new TextEncoder(), td = new TextDecoder();
  const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (head, body) => {
    const len = []; let n = body.length;
    do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0);
    const out = new Uint8Array(1 + len.length + body.length); out[0] = head; out.set(len, 1); out.set(body, 1 + len.length); return out;
  };
  function mqtt(url, topic, onMsg, onUp) {
    let ws, buf = new Uint8Array(0), timer = 0, alive = true;
    const L = { url, up: false, buffered: () => (ws && ws.bufferedAmount) || 0,
      pub(m) { send(pkt(0x30, [...str(topic), ...te.encode(JSON.stringify(m))])); },
      close() { if (!alive) return; alive = false; clearInterval(timer); send(new Uint8Array([0xE0, 0])); try { ws.close(); } catch (e) { /* closing */ } } };
    const send = a => { if (ws && ws.readyState === 1) ws.send(a); };
    try { ws = new WebSocket(url, ["mqtt"]); } catch (e) { alive = false; return L; }
    ws.binaryType = "arraybuffer";
    ws.onopen = () => send(pkt(0x10, [...str("MQTT"), 4, 2, 0, 30, ...str("t101-" + rid())]));   // clean session, keep-alive 30 s
    ws.onmessage = e => {
      const d = new Uint8Array(e.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb;
      for (;;) {
        if (buf.length < 2) return;
        let mul = 1, len = 0, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
        if (buf.length < i + len) return;
        const head = buf[0], body = buf.slice(i, i + len); buf = buf.slice(i + len);
        const type = head >> 4;
        if (type === 2) { if (body[1] !== 0) return L.close(); send(pkt(0x82, [0, 1, ...str(topic), 0])); }          // CONNACK → SUBSCRIBE
        else if (type === 9) { L.up = true; timer = setInterval(() => send(new Uint8Array([0xC0, 0])), 20000); onUp(L); }  // SUBACK
        else if (type === 3) {                                                                                         // PUBLISH
          const tl = (body[0] << 8) | body[1]; let off = 2 + tl; if ((head >> 1) & 3) off += 2;
          try { onMsg(JSON.parse(td.decode(body.subarray(off))), L); } catch (x) { /* not ours */ }
        }
      }
    };
    ws.onclose = ws.onerror = () => { L.up = false; if (alive) { alive = false; clearInterval(timer); if (L.onDown) L.onDown(); } };
    return L;
  }

  /* ---------- the link between two devices once they found each other ----------
     LAG (Ryan, Dec 7: "way too laggy ... like a powerpoint"). Measured on Dec 7, 30 messages/s for 4 s on each relay:
     EMQX delivered only 40 of 120 (it drops anything over ~10/s), HiveMQ and Mosquitto all, median 70–200 ms with spikes to
     ~600 ms. Version 0.2 used ONE relay, sent the body 30×/s in the same in-order stream as the shots, and waited 1.5 s for a
     lost message: every drop froze the game. Now:
     - every message goes out on ALL relays that are up; the first copy to arrive wins (the others are dropped as copies);
     - each relay has a send budget (EMQX 8/s, the others 25/s), so no relay is pushed into dropping;
     - BODY updates are "latest wins" (k "u"), outside the in-order stream: a lost or late one never holds anything up;
     - shots, calls and scores (k "m") stay numbered and in order; a gap waits at most 0.35 s;
     - direct WebRTC link: one ordered channel for events and one unordered, no-resend channel for bodies. */
  const BUDGET = url => (/emqx/.test(url) ? 8 : 25);
  function makeLink(Ls, me, peer, role) {
    let done = false, seq = 0, next = 1, gapT = 0, dc = null, uc = null, pc = null, last = now(), rtt = 0, iceQ = [], uSeq = 0, uIn = 0, qIn = 0, uSent = 0;
    const rs = [];
    const hold = new Map();
    const tok = new Map(Ls.map(L => [L, { n: 3, t: now() }]));
    const take = (L, need) => {                                                    // relay send budget (token bucket)
      const b = tok.get(L), r = BUDGET(L.url), t = now();
      b.n = Math.min(4, b.n + (t - b.t) / 1000 * r); b.t = t;
      if (need && b.n < 1) return false;
      b.n -= 1; return true;
    };
    const conn = { onmessage: null, onclose: null, open: true, via: "relay", get rtt() { return rtt; },
      send(m) { if (conn.open) out({ k: "m", s: ++seq, d: m }); },
      // state that only matters while it is new (a body): sent at most 30×/s direct, 15×/s on the relays, never queued
      sendState(m) {
        if (!conn.open) return;
        const t = now(), direct = uc && uc.readyState === "open";
        if (t - uSent < (direct ? 30 : 64)) return;
        uSent = t;
        const e = { k: "u", s: ++uSeq, d: m, f: me, to: peer };
        if (direct) { if (uc.bufferedAmount < 4096) try { uc.send(JSON.stringify(e)); } catch (x) { /* closed */ } return; }
        Ls.forEach(L => { if (L.up && L.buffered() < 2048 && take(L, true)) L.pub(e); });
      },
      close() { if (done) return; out({ k: "bye" }); done = true; conn.open = false; setTimeout(cleanup, 150); } };
    const out = e => {                                                             // events: direct AND every relay (first copy wins)
      e.f = me; e.to = peer;
      if (dc && dc.readyState === "open") try { dc.send(JSON.stringify(e)); } catch (x) { /* the relays still carry it */ }
      Ls.forEach(L => { if (L.up) { take(L, false); L.pub(e); } });
    };
    const sig = e => { e.f = me; e.to = peer; Ls.forEach(L => L.up && L.pub(e)); };   // WebRTC set-up goes through the relays
    const flush = () => { while (hold.has(next)) { const d = hold.get(next); hold.delete(next); next++; try { conn.onmessage && conn.onmessage(d); } catch (x) { console.error(x); } } };
    const skip = () => { gapT = 0; if (!hold.size) return; next = Math.min(...hold.keys()); flush(); if (hold.size) gapT = setTimeout(skip, 350); };
    const deliver = e => {
      if (e.s < next || hold.has(e.s)) return;                                     // a copy from another relay / the direct link
      hold.set(e.s, e.d); flush();
      if (hold.size && !gapT) gapT = setTimeout(skip, 350);                        // lost on every path: don't wait long
      if (!hold.size && gapT) { clearTimeout(gapT); gapT = 0; }
    };
    const gone = () => { if (done) return; done = true; conn.open = false; cleanup(); conn.onclose && conn.onclose(); };
    conn._in = e => {
      last = now();
      if (e.k === "u") { if (e.s > uIn) { uIn = e.s; try { conn.onmessage && conn.onmessage(e.d); } catch (x) { console.error(x); } } }
      else if (e.k === "m") deliver(e);
      else if (e.k === "p") { if (e.c > qIn) { qIn = e.c; out({ k: "q", c: e.c }); } }   // answer each ping once (first copy)
      else if (e.k === "q") {                                                      // round trip: the 40th percentile of the last 9
        if (!e.c || e.c <= conn._qLast) return; conn._qLast = e.c;                 // (a rare spike must not push the lag hiding too far)
        rs.push((now() - e.c) / 1000); if (rs.length > 9) rs.shift();
        const so = rs.slice().sort((a, b) => a - b); rtt = so[Math.floor((so.length - 1) * 0.4)];
      }
      else if (e.k === "bye") gone();
      else if (e.k === "sdp") onSdp(e.d);
      else if (e.k === "ice") { if (pc && pc.remoteDescription) pc.addIceCandidate(e.d).catch(() => {}); else iceQ.push(e.d); }
    };
    conn._qLast = 0;
    const pinger = setInterval(() => {
      if (!conn.open) return;
      out({ k: "p", c: now() });
      if (now() - last > 10000) gone();
    }, 1000);
    out({ k: "p", c: now() });
    function cleanup() { clearInterval(pinger); clearTimeout(gapT); if (pc) try { pc.close(); } catch (x) { /* closed */ } Ls.forEach(L => L.close()); }
    Ls.forEach(L => { L.onDown = () => { if (!Ls.some(x => x.up) && (!dc || dc.readyState !== "open")) gone(); }; });   // every relay gone, no direct link
    // DIRECT LINK (WebRTC), tried in the background
    const wire = ch => {
      const bodies = ch.label === "t101u";
      ch.onopen = () => { if (bodies) uc = ch; else { dc = ch; conn.via = "direct"; } };
      ch.onmessage = ev => { try { conn._in(JSON.parse(ev.data)); } catch (x) { /* bad packet */ } };
      ch.onclose = () => { if (uc === ch) uc = null; if (dc === ch) { dc = null; conn.via = "relay"; } };
    };
    function onSdp(d) {
      if (!pc) return;
      if (d.type === "offer" && pc.remoteDescription) return;                      // the same offer again from another relay
      if (d.type === "answer" && pc.signalingState !== "have-local-offer") return;
      pc.setRemoteDescription(d).then(() => {
        iceQ.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {}));
        if (d.type === "offer") return pc.createAnswer().then(a => pc.setLocalDescription(a)).then(() => sig({ k: "sdp", d: pc.localDescription.toJSON() }));
      }).catch(() => {});
    }
    if (!relayOnly() && root.RTCPeerConnection) {
      try {
        pc = new RTCPeerConnection({ iceServers: ICE });
        pc.onicecandidate = ev => { if (ev.candidate) sig({ k: "ice", d: ev.candidate.toJSON() }); };
        if (role === "host") {
          wire(pc.createDataChannel("t101", { ordered: true }));
          wire(pc.createDataChannel("t101u", { ordered: false, maxRetransmits: 0 }));
          setTimeout(() => pc && pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => sig({ k: "sdp", d: pc.localDescription.toJSON() })).catch(() => {}), 300);
        } else pc.ondatachannel = ev => wire(ev.channel);
      } catch (x) { pc = null; }
    }
    return conn;
  }

  /* ---------- rooms ---------- */
  function host(h) {
    if (local()) { const code = newCode(), link = localLink(code, "host", h); setTimeout(() => h.onCode(code), 0); return { cancel: () => link.cancel() }; }
    const me = rid();
    let code, links = [], peer = null, conn = null, probing = true, cancelled = false, failT = 0, probeT = 0;
    const closeAll = keep => links.forEach(L => L !== keep && L.close());
    const open = () => {
      code = newCode(); probing = true; peer = null;
      clearTimeout(failT); clearTimeout(probeT);
      links = BROKERS.map(u => mqtt(u, TOPIC(code), onMsg, L => {
        L.pub({ f: me, k: "probe" });                                    // is anyone already hosting this code?
        if (!probeT) probeT = setTimeout(() => { probing = false; clearTimeout(failT); if (!cancelled) h.onCode(code); }, 900);
      }));
      failT = setTimeout(() => { if (!links.some(L => L.up)) { closeAll(); h.onError("Could not reach the online service. Check your connection."); } }, 8000);
    };
    function onMsg(m, L) {
      if (cancelled || !m || m.f === me) return;
      if (m.k === "probe") { if (!probing) L.pub({ f: me, k: "taken" }); return; }
      if (m.k === "taken" && probing) { closeAll(); return open(); }
      if (m.k === "join") {
        if (probing) return;
        if (!peer) {
          peer = m.f;
          links.forEach(x => x.up && x.pub({ f: me, to: peer, k: "welcome" }));   // keep EVERY relay: each message goes on all of them
          conn = makeLink(links, me, peer, "host"); h.onConnect(conn);
        } else if (m.f === peer) L.pub({ f: me, to: peer, k: "welcome" });   // he asked again (or on another relay): say it again
        else L.pub({ f: me, to: m.f, k: "full" });
        return;
      }
      if (conn && m.f === peer && m.to === me) conn._in(m);
    }
    open();
    return { cancel() { cancelled = true; clearTimeout(failT); clearTimeout(probeT); if (!conn) closeAll(); } };
  }

  function join(codeIn, h) {
    const code = cleanCode(codeIn);
    if (code.length !== CODE_LEN) { h.onError(`A room code has ${CODE_LEN} digits.`); return { cancel() {} }; }
    if (local()) { const link = localLink(code, "guest", h); return { cancel: () => link.cancel() }; }
    const me = rid();
    let peer = null, conn = null, cancelled = false, ended = false;
    const links = BROKERS.map(u => mqtt(u, TOPIC(code), onMsg, L => L.pub({ f: me, k: "join" })));
    const again = setInterval(() => links.forEach(L => L.up && L.pub({ f: me, k: "join" })), 1000);   // the host may still be subscribing
    const fail = msg => { if (ended) return; ended = true; clearInterval(again); clearTimeout(t); links.forEach(L => L.close()); h.onError(msg); };
    const t = setTimeout(() => fail(links.some(L => L.up) ? "No room with that code. Check the 4 digits on your friend's screen."
                                                           : "Could not reach the online service. Check your connection."), 7000);
    function onMsg(m, L) {
      if (cancelled || ended && !conn || !m || m.f === me) return;
      if (m.to !== me) return;
      if (m.k === "full" && !peer) return fail("That room already has two players.");
      if (m.k === "welcome" && peer) return;                                // the same welcome on another relay
      if (m.k === "welcome" && !peer) {
        peer = m.f; ended = true; clearInterval(again); clearTimeout(t);
        conn = makeLink(links, me, peer, "guest"); h.onConnect(conn);   // keep every relay (see makeLink)
        return;
      }
      if (conn && m.f === peer) conn._in(m);
    }
    return { cancel() { cancelled = true; clearInterval(again); clearTimeout(t); if (!conn) links.forEach(L => L.close()); } };
  }

  /* LOCAL (two tabs, no internet): host listens on the room's channel; a guest says "join", the host answers "welcome". */
  function localLink(code, role, h) {
    const ch = new BroadcastChannel("tennis101-room-" + code), me = role + Math.random();
    let peer = null;
    const conn = { onmessage: null, onclose: null, open: true, via: "local", rtt: 0,
      send(m) { if (conn.open) ch.postMessage({ from: me, to: peer, m }); },
      sendState(m) { conn.send(m); },
      close() { if (!conn.open) return; conn.open = false; ch.postMessage({ from: me, to: peer, bye: 1 }); ch.close(); } };
    ch.onmessage = e => {
      const d = e.data; if (d.from === me || (d.to && d.to !== me)) return;
      if (d.join && role === "host" && !peer) { peer = d.from; ch.postMessage({ from: me, to: peer, welcome: 1 }); h.onConnect(conn); }
      else if (d.welcome && role === "guest" && !peer) { peer = d.from; clearTimeout(t); h.onConnect(conn); }
      else if (d.from === peer && d.bye) { if (conn.open) { conn.open = false; ch.close(); conn.onclose && conn.onclose(); } }
      else if (d.from === peer && "m" in d) conn.onmessage && conn.onmessage(d.m);
    };
    let t = 0;
    if (role === "guest") { ch.postMessage({ from: me, join: 1 }); t = setTimeout(() => h.onError("No room with that code."), 3000); }
    return { cancel() { if (!peer) ch.close(); } };
  }

  root.Net = { host, join, cleanCode, local, CODE_LEN };
})(window);
