/* ONLINE PLAY: the link between two devices (Ryan, Dec 3: "PvP ... both players can see the exact same ... full control").
   One player creates a room and gets a 5-letter code; the other joins with it. The data goes peer to peer (WebRTC) through
   PeerJS; its free public server only introduces the two devices (no account, no game data stored there).
   For testing on one computer, add ?net=local to the page URL: two tabs then talk through a BroadcastChannel.
   API: Net.host({ onCode(code), onConnect(conn), onError(msg) }) and Net.join(code, { onConnect(conn), onError(msg) }).
   conn = { send(obj), close(), onmessage: fn(obj), onclose: fn() }. Messages are plain JSON objects. */
(function (root) {
  const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";            // no 0/O, 1/I/L: easy to read out loud
  const newCode = () => Array.from({ length: 5 }, () => ALPH[Math.random() * ALPH.length | 0]).join("");
  const cleanCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
  const PEER_SRC = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js", PREFIX = "tennis101-";
  const local = () => /[?&]net=local\b/.test(location.search);

  function loadPeer() {
    if (root.Peer) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = PEER_SRC; s.crossOrigin = "anonymous";
      s.onload = ok; s.onerror = () => fail(new Error("Could not load the online library. Check your connection."));
      document.head.appendChild(s);
    });
  }
  function makeConn(sendFn, closeFn) {
    const c = { onmessage: null, onclose: null, open: true,
      send(m) { if (c.open) try { sendFn(m); } catch (e) { /* a closing link drops the message */ } },
      close() { if (!c.open) return; c.open = false; closeFn(); } };
    c._recv = m => c.onmessage && c.onmessage(m);
    c._gone = () => { if (!c.open) return; c.open = false; c.onclose && c.onclose(); };
    return c;
  }

  /* LOCAL (two tabs): host listens on the room's channel; a guest says "join", the host answers "welcome". */
  function localLink(code, role, h) {
    const ch = new BroadcastChannel("tennis101-room-" + code), me = role + Math.random();
    let peer = null;
    const conn = makeConn(m => ch.postMessage({ from: me, to: peer, m }), () => { ch.postMessage({ from: me, to: peer, bye: 1 }); ch.close(); });
    ch.onmessage = e => {
      const d = e.data; if (d.from === me || (d.to && d.to !== me)) return;
      if (d.join && role === "host" && !peer) { peer = d.from; ch.postMessage({ from: me, to: peer, welcome: 1 }); h.onConnect(conn); }
      else if (d.welcome && role === "guest" && !peer) { peer = d.from; clearTimeout(t); h.onConnect(conn); }
      else if (d.from === peer && d.bye) conn._gone();
      else if (d.from === peer && "m" in d) conn._recv(d.m);
    };
    let t = 0;
    if (role === "guest") { ch.postMessage({ from: me, join: 1 }); t = setTimeout(() => h.onError("No room with that code."), 3000); }
    return { cancel() { if (!peer) ch.close(); } };
  }

  function wrapPeer(peer, dc) {
    const conn = makeConn(m => dc.send(m), () => { dc.close(); setTimeout(() => peer.destroy(), 200); });
    dc.on("data", m => conn._recv(m));
    dc.on("close", () => { conn._gone(); peer.destroy(); });
    dc.on("error", () => conn._gone());
    return conn;
  }

  function host(h) {
    let code = newCode(), cancelled = false, peer = null, link = null;
    if (local()) { link = localLink(code, "host", h); setTimeout(() => h.onCode(code), 0); return { cancel: () => link.cancel() }; }
    loadPeer().then(() => {
      if (cancelled) return;
      const start = tries => {
        peer = new root.Peer(PREFIX + code);
        let linked = false;
        peer.on("open", () => h.onCode(code));
        peer.on("connection", dc => {
          if (linked) { dc.on("open", () => dc.close()); return; }    // a room holds two players
          linked = true;
          dc.on("open", () => h.onConnect(wrapPeer(peer, dc)));
        });
        peer.on("error", e => {
          if (e.type === "unavailable-id" && tries < 4) { peer.destroy(); code = newCode(); start(tries + 1); }
          else if (!linked) h.onError(e.type === "network" || e.type === "server-error" ? "Could not reach the online service." : (e.message || "Online error."));
        });
      };
      start(0);
    }, e => h.onError(e.message));
    return { cancel() { cancelled = true; if (peer && !peer.destroyed) peer.destroy(); } };
  }

  function join(codeIn, h) {
    const code = cleanCode(codeIn);
    if (code.length !== 5) { h.onError("A room code has 5 letters."); return { cancel() {} }; }
    if (local()) { const link = localLink(code, "guest", h); return { cancel: () => link.cancel() }; }
    let cancelled = false, peer = null;
    loadPeer().then(() => {
      if (cancelled) return;
      peer = new root.Peer();
      peer.on("open", () => {
        const dc = peer.connect(PREFIX + code, { reliable: true, serialization: "json" });
        dc.on("open", () => h.onConnect(wrapPeer(peer, dc)));
      });
      peer.on("error", e => h.onError(e.type === "peer-unavailable" ? "No room with that code." : e.type === "network" || e.type === "server-error" ? "Could not reach the online service." : (e.message || "Online error.")));
    }, e => h.onError(e.message));
    return { cancel() { cancelled = true; if (peer && !peer.destroyed) peer.destroy(); } };
  }

  root.Net = { host, join, cleanCode, local };
})(window);
