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
  const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(CODE_LEN)), v => v % 10).join("");
  const cleanCode = s => String(s || "").replace(/[^0-9]/g, "").slice(0, CODE_LEN);
  const local = () => /[?&]net=local\b/.test(location.search);
  const relayOnly = () => /[?&]net=relay\b/.test(location.search);
  const BROKERS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
  const TOPIC = code => "tennis101/v3/room/" + code;
  const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), v => v.toString(16).padStart(2, "0")).join("");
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
    const L = { url, up: false,
      pub(m) { send(pkt(0x30, [...str(topic), ...te.encode(JSON.stringify(m))])); },
      close() { if (!alive) return; alive = false; clearInterval(timer); send(new Uint8Array([0xE0, 0])); try { ws.close(); } catch (e) { /* closing */ } } };
    const send = a => { if (ws && ws.readyState === 1) ws.send(a); };
    try { ws = new WebSocket(url, ["mqtt"]); } catch (e) { alive = false; return L; }
    ws.binaryType = "arraybuffer";
    ws.onopen = () => send(pkt(0x10, [...str("MQTT"), 4, 2, 0, 30, ...str("t101-" + rid())]));   // clean session, keep-alive 30 s
    ws.onmessage = e => {
      if (buf.length + e.data.byteLength > 262144) return L.close();               // nobody in a tennis match sends this much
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

  /* ---------- PRIVATE: the relays are public, so nothing readable crosses them (Dec 18) ----------
     Each device makes a fresh key pair (ECDH P-256) per room and sends only the public half with "join" / "welcome". Both work out the same
     secret (HKDF, salted with the room code) and every message after that is AES-GCM: a stranger on the relay can neither read it (it carries
     the devices' addresses for the direct link) nor slip in a message of his own. Not covered: someone who types your 4 digits before your
     friend does, or a relay that swaps the keys at the very first hello. */
  const MAX_MSG = 24000, b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const sub = () => (root.crypto && root.crypto.subtle) || null;
  async function keyPair() { const k = await sub().generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]); return { k, pub: b64(await sub().exportKey("raw", k.publicKey)) }; }
  async function secret(pair, theirs, code) {
    const pk = await sub().importKey("raw", unb(theirs), { name: "ECDH", namedCurve: "P-256" }, false, []), bits = await sub().deriveBits({ name: "ECDH", public: pk }, pair.k.privateKey, 256);
    return sub().deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode("tennis101/" + code), info: te.encode("match v3") }, await sub().importKey("raw", bits, "HKDF", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  function sealed(L, me, peer, key) {                                               // both directions keep their order: encryption is async
    let outQ = key, inQ = key;
    return {
      pub(e) { outQ = outQ.then(async K => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await sub().encrypt({ name: "AES-GCM", iv, additionalData: te.encode(me + ">" + peer) }, K, te.encode(JSON.stringify(e))); L.pub({ f: me, to: peer, k: "x", i: b64(iv), c: b64(c) }); return K; }).catch(() => key); },
      open(m, fn) { if (typeof m.c !== "string" || typeof m.i !== "string" || m.c.length > MAX_MSG) return;
        inQ = inQ.then(async K => { try { const e = JSON.parse(td.decode(await sub().decrypt({ name: "AES-GCM", iv: unb(m.i), additionalData: te.encode(peer + ">" + me) }, K, unb(m.c)))); fn(e); } catch (x) { /* forged or broken: it never happened */ } return K; }).catch(() => key); } };
  }

  /* ---------- the link between two devices once they found each other ---------- */
  function makeLink(L, me, peer, role, key) {
    const box = sealed(L, me, peer, key);
    let done = false, seq = 0, next = 1, gapT = 0, askT = 0, bodyOut = 0, bodyIn = 0, dc = null, pc = null, last = now(), rtt = 0, iceQ = [];
    const hold = new Map(), sent = new Map();
    const missing = () => { askT = 0; if (conn.open) out({ k: "r", a: next }); };          // "I am still waiting for number next"
    const conn = { onmessage: null, onclose: null, open: true, via: "relay", get rtt() { return rtt; },
      /* LOST PACKETS: the relays drop some. A body position ("b", 30 a second) is never waited for: the newest one wins. Everything that
         decides the match is numbered, sent twice 0.12 s apart, kept, and sent again when the other side says a number is missing. */
      send(m) { if (!conn.open) return; if (m && m.t === "b") return out({ k: "b", n: ++bodyOut, d: m });
        const e = { k: "m", s: ++seq, d: m }; sent.set(seq, m); sent.delete(seq - 200); out(e); setTimeout(() => conn.open && out({ ...e }), 120); },
      close() { if (done) return; out({ k: "bye" }); done = true; conn.open = false; setTimeout(cleanup, 150); } };
    const out = e => {
      e.f = me; e.to = peer;
      if (dc && dc.readyState === "open") { try { dc.send(JSON.stringify(e)); return; } catch (x) { /* fall back to the relay */ } }
      box.pub(e);
    };
    const sig = e => box.pub(e);                          // WebRTC set-up always goes through the relay
    const flush = () => { while (hold.has(next)) { const d = hold.get(next); hold.delete(next); next++; try { conn.onmessage && conn.onmessage(d); } catch (x) { console.error(x); } } };
    const skip = () => { gapT = 0; if (!hold.size) return; next = Math.min(...hold.keys()); flush(); if (hold.size) gapT = setTimeout(skip, 6000); };
    const deliver = e => {
      if (!Number.isInteger(e.s) || e.s < next || hold.has(e.s) || hold.size > 256) return;                                     // a copy (sent on both links while switching)
      hold.set(e.s, e.d); flush();
      if (hold.size && !askT) askT = setTimeout(missing, 150);
      if (hold.size && !gapT) gapT = setTimeout(skip, 6000);                       // a message lost for good: don't wait forever
      if (!hold.size && gapT) { clearTimeout(gapT); gapT = 0; }
    };
    const gone = () => { if (done) return; done = true; conn.open = false; cleanup(); conn.onclose && conn.onclose(); };
    conn._sealed = m => box.open(m, conn._in);
    conn._in = e => {
      if (!e || typeof e !== "object") return;
      last = now();
      if (e.k === "m") deliver(e);
      else if (e.k === "b") { if (e.n > bodyIn && e.d && e.d.t === "b") { bodyIn = e.n; conn.onmessage && conn.onmessage(e.d); } }
      else if (e.k === "r") { if (Number.isInteger(e.a)) for (let i = Math.max(1, e.a, seq - 199), n = 0; i <= seq && n < 20; i++, n++) if (sent.has(i)) out({ k: "m", s: i, d: sent.get(i) }); }
      else if (e.k === "p") { out({ k: "q", c: e.c }); if (e.s >= next && !askT) askT = setTimeout(missing, 60); }
      else if (e.k === "q") { const s = (now() - e.c) / 1000; if (!(s >= 0 && s < 10)) return; rtt = rtt ? rtt * 0.8 + s * 0.2 : s; }
      else if (e.k === "bye") gone();
      else if (e.k === "sdp") onSdp(e.d);
      else if (e.k === "ice") { if (pc && pc.remoteDescription) pc.addIceCandidate(e.d).catch(() => {}); else iceQ.push(e.d); }
    };
    const pinger = setInterval(() => {
      if (!conn.open) return;
      out({ k: "p", c: now(), s: seq });
      if (now() - last > 10000) gone();
    }, 1000);
    out({ k: "p", c: now(), s: seq });
    function cleanup() { clearInterval(pinger); clearTimeout(gapT); clearTimeout(askT); if (pc) try { pc.close(); } catch (x) { /* closed */ } L.close(); }
    L.onDown = () => { if (!dc || dc.readyState !== "open") gone(); };   // relay gone and no direct link
    // DIRECT LINK (WebRTC), tried in the background
    const wire = ch => {
      ch.onopen = () => { dc = ch; conn.via = "direct"; };
      ch.onmessage = ev => { if (typeof ev.data !== "string" || ev.data.length > MAX_MSG) return; try { conn._in(JSON.parse(ev.data)); } catch (x) { /* bad packet */ } };
      ch.onclose = () => { if (dc === ch) { dc = null; conn.via = "relay"; } };
    };
    function onSdp(d) {
      if (!pc) return;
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
          setTimeout(() => pc && pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => sig({ k: "sdp", d: pc.localDescription.toJSON() })).catch(() => {}), 300);
        } else pc.ondatachannel = ev => wire(ev.channel);
      } catch (x) { pc = null; }
    }
    return conn;
  }

  /* ---------- rooms ---------- */
  function host(h) {
    if (local()) { const code = newCode(), link = localLink(code, "host", h); setTimeout(() => h.onCode(code), 0); return { cancel: () => link.cancel() }; }
    if (!sub()) { setTimeout(() => h.onError("Online play needs a secure page (https)."), 0); return { cancel() {} }; }
    const me = rid(), mine = keyPair();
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
        if (probing || typeof m.pk !== "string" || m.pk.length > 120) return;
        const welcome = () => mine.then(p => L.pub({ f: me, to: peer, k: "welcome", pk: p.pub }));
        if (!peer) {
          peer = m.f; closeAll(L); welcome();
          conn = makeLink(L, me, peer, "host", mine.then(p => secret(p, m.pk, code))); h.onConnect(conn);
        } else if (m.f === peer) welcome();   // he asked twice: say it again
        else L.pub({ f: me, to: m.f, k: "full" });
        return;
      }
      if (conn && m.f === peer && m.to === me && m.k === "x") conn._sealed(m);
    }
    open();
    return { cancel() { cancelled = true; clearTimeout(failT); clearTimeout(probeT); if (!conn) closeAll(); } };
  }

  function join(codeIn, h) {
    const code = cleanCode(codeIn);
    if (code.length !== CODE_LEN) { h.onError(`A room code has ${CODE_LEN} digits.`); return { cancel() {} }; }
    if (local()) { const link = localLink(code, "guest", h); return { cancel: () => link.cancel() }; }
    if (!sub()) { setTimeout(() => h.onError("Online play needs a secure page (https)."), 0); return { cancel() {} }; }
    const me = rid(), mine = keyPair(), ask = L => mine.then(p => L.pub({ f: me, k: "join", pk: p.pub }));
    let peer = null, conn = null, cancelled = false, ended = false;
    const links = BROKERS.map(u => mqtt(u, TOPIC(code), onMsg, ask));
    const again = setInterval(() => links.forEach(L => L.up && ask(L)), 1000);   // the host may still be subscribing
    const fail = msg => { if (ended) return; ended = true; clearInterval(again); clearTimeout(t); links.forEach(L => L.close()); h.onError(msg); };
    const t = setTimeout(() => fail(links.some(L => L.up) ? "No room with that code. Check the 4 digits on your friend's screen."
                                                           : "Could not reach the online service. Check your connection."), 7000);
    function onMsg(m, L) {
      if (cancelled || ended && !conn || !m || m.f === me) return;
      if (m.to !== me) return;
      if (m.k === "full" && !peer) return fail("That room already has two players.");
      if (m.k === "welcome" && !peer && typeof m.pk === "string" && m.pk.length <= 120) {
        peer = m.f; ended = true; clearInterval(again); clearTimeout(t);
        links.forEach(x => x !== L && x.close());
        conn = makeLink(L, me, peer, "guest", mine.then(p => secret(p, m.pk, code))); h.onConnect(conn);
        return;
      }
      if (conn && m.f === peer && m.k === "x") conn._sealed(m);
    }
    return { cancel() { cancelled = true; clearInterval(again); clearTimeout(t); if (!conn) links.forEach(L => L.close()); } };
  }

  /* LOCAL (two tabs, no internet): host listens on the room's channel; a guest says "join", the host answers "welcome". */
  function localLink(code, role, h) {
    const ch = new BroadcastChannel("tennis101-room-" + code), me = role + Math.random();
    let peer = null;
    const conn = { onmessage: null, onclose: null, open: true, via: "local", rtt: 0,
      send(m) { if (conn.open) ch.postMessage({ from: me, to: peer, m }); },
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
