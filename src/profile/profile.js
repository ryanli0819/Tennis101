// =====================================================================
// PROFILE — points you earn by playing and spend on your pros. Owner: Skills & Progression Coach.
//   (Ryan, Dec 26: "the more they play, the more points they can have to add up to their players")
// Every rally point you play gives XP; every 500 XP is one point; a point makes one skill of one pro one step better (the same
// constant step as src/skills/skills.js). At most MAX_PLUS steps a pro, dearer near the top, and you can take a step back: a pro
// is always a choice, never just a bigger number. Your steps count for YOU only: never for the opponent, never online.
// Kept in this browser (localStorage "tennis101.profile"); src/profile/account.js keeps a copy online for signed-in players.
// Pure logic, no drawing. Numbers are GAME-DESIGN. Test: jsc tests/profile.jsc.js
// =====================================================================
(function (root) {
  const KEY = "tennis101.profile", V = 2;
  const XP = { played: 10, won: 10, game: 20, set: 100, match: 200 }, XP_PER_POINT = 500;      // a best-of-3 is about 5 points
  const TIMES = { bot: 1, pro: 1.5, net: 1.25 };           // the real Sinner and a real person are harder
  const MAX_PLUS = 10, TOP = 20, MAX_XP = 5e6;
  const cost = to => (to > 18 ? 3 : to > 15 ? 2 : 1);      // points for the step that brings a skill to `to`

  const ids = () => Object.keys(root.PLAYER_SKILLS || {}), skillIds = () => (root.SKILLS || []).map(s => s.id);
  const whole = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0);
  const own = (o, k) => o != null && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, k);
  const base = (id, k) => { const v = (root.PLAYER_SKILLS[id] || {})[k]; return Number.isFinite(v) ? v : root.SKILL_BASE || 10; };
  const cleanName = s => String(typeof s === "string" ? s : "").replace(/[^\p{L}\p{N} _.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
  const fresh = () => ({ v: V, name: "", best: "", xp: 0, pros: {} });
  const steps = plus => Object.values(plus).reduce((a, n) => a + n, 0);
  const priceOf = (id, plus) => Object.entries(plus).reduce((a, [k, n]) => { for (let i = 1; i <= n; i++) a += cost(base(id, k) + i); return a; }, 0);
  const spentIn = p => Object.entries(p.pros).reduce((a, [id, r]) => a + priceOf(id, r.plus), 0);
  const earnedIn = p => Math.floor(p.xp / XP_PER_POINT);

  /* Anything from storage or from the internet goes through here: only known pros and skills, whole numbers in range, and never
     more spent than earned. */
  function clean(raw) {
    const p = fresh(); if (!raw || typeof raw !== "object" || raw.v !== V) return p;
    p.name = cleanName(raw.name); p.xp = whole(raw.xp, MAX_XP); if (ids().includes(raw.best)) p.best = raw.best;
    let left = earnedIn(p);
    for (const id of ids()) {
      if (!own(raw.pros, id)) continue;
      const r = raw.pros[id] || {}, played = whole(r.played, 1e6), plus = {};
      for (const k of skillIds()) {
        let n = own(r.plus, k) ? Math.min(whole(r.plus[k], MAX_PLUS), TOP - base(id, k), MAX_PLUS - steps(plus)) : 0;
        while (n > 0 && priceOf(id, { [k]: n }) > left) n--;
        if (n > 0) { plus[k] = n; left -= priceOf(id, { [k]: n }); }
      }
      if (played || steps(plus)) p.pros[id] = { played, won: Math.min(played, whole(r.won, 1e6)), plus };
    }
    return p;
  }

  let P = null, changed = () => {};
  const load = () => { if (!P) { let raw = null; try { raw = JSON.parse(root.localStorage.getItem(KEY)); } catch (_) {} P = clean(raw); } return P; };
  const store = () => { try { root.localStorage.setItem(KEY, JSON.stringify(P)); } catch (_) {} }, save = () => { store(); changed(); };
  const keeps = () => { try { root.localStorage.setItem(KEY + ".try", "1"); root.localStorage.removeItem(KEY + ".try"); return true; } catch (_) { return false; } };      // false: a browser or a frame that keeps nothing
  if (root.addEventListener) root.addEventListener("storage", e => { if (e.key === KEY || e.key === null) P = null; });      // another tab saved: read it again
  const row = id => load().pros[id] || (P.pros[id] = { played: 0, won: 0, plus: {} });
  const look = id => load().pros[id] || { played: 0, won: 0, plus: {} };
  const free = () => earnedIn(load()) - spentIn(P);

  /* SPEND: one step of one skill. why() = "" when it can be done, or the reason in words. */
  const value = (id, k) => base(id, k) + (look(id).plus[k] || 0);
  const why = (id, k) => (!ids().includes(id) || !skillIds().includes(k) ? "unknown" : value(id, k) >= TOP ? "top" : steps(look(id).plus) >= MAX_PLUS ? "full" : cost(value(id, k) + 1) > free() ? "points" : "");
  function add(id, k) { if (why(id, k)) return false; const r = row(id); r.plus[k] = (r.plus[k] || 0) + 1; save(); return true; }
  function take(id, k) { const r = look(id); if (!(r.plus[k] > 0)) return false; if (!--r.plus[k]) delete r.plus[k]; save(); return true; }

  /* EARN: point() after every rally point; it counts when the next one starts, so a challenge can still take it back (undo).
     A point you sat out (no key, no touch) gives nothing. */
  let M = null;
  const start = (id, mode) => { settle(); M = { id, times: TIMES[mode] || 1, xp: 0, had: free(), wait: 0, counted: false, over: false }; };
  function point({ won, game, set, active }) {
    if (!M || M.over) return; settle();
    if (active) M.wait = Math.round((XP.played + (won ? XP.won + (game ? XP.game : 0) + (set ? XP.set : 0) : 0)) * M.times);
  }
  const undo = () => { if (M) M.wait = 0; };
  function settle() {
    if (!M || !M.wait) return; load();
    P.xp = Math.min(MAX_XP, P.xp + M.wait); M.xp += M.wait; M.wait = 0;
    if (!M.counted) { M.counted = true; row(M.id).played++; }
    save();
  }
  function finish(won) {                                   // once per match; later calls give the same answer
    if (!M) return null; settle();
    if (!M.over) { M.over = true; if (M.counted && won) { M.wait = Math.round(XP.match * M.times); row(M.id).won++; settle(); } }
    return { xp: M.xp, points: free() - M.had, free: free() };
  }

  /* TWO COPIES (this device and the account): what you earned here since they last met is added to the account; your choices
     (name, best pro, steps) win where you changed them here, unless takeTheirs (the first time you sign in on a device). */
  function merge(was, mine, theirs, takeTheirs) {
    const out = clean(theirs), a = clean(was), b = clean(mine), same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    out.xp = Math.min(MAX_XP, out.xp + Math.max(0, b.xp - a.xp));
    for (const k of ["name", "best"]) if (b[k] !== a[k] && (!takeTheirs || !out[k])) out[k] = b[k];
    const none = { played: 0, won: 0, plus: {} };
    for (const id of new Set([...Object.keys(b.pros), ...Object.keys(a.pros)])) {
      const x = a.pros[id] || none, y = b.pros[id] || none, z = out.pros[id] || (out.pros[id] = { played: 0, won: 0, plus: {} });
      z.played += Math.max(0, y.played - x.played); z.won += Math.max(0, y.won - x.won);
      if (!same(Object.entries(x.plus).sort(), Object.entries(y.plus).sort()) && (!takeTheirs || !steps(z.plus))) z.plus = { ...y.plus };
    }
    return clean(out);
  }

  root.Profile = {
    XP, XP_PER_POINT, MAX_PLUS, TOP, cost, clean, cleanName, merge, fresh,
    get: () => JSON.parse(JSON.stringify(load())), set: p => { P = clean(p); store(); }, onChange: fn => { changed = fn; },
    plus: id => ({ ...look(id).plus }), stats: id => { const r = look(id); return { played: r.played, won: r.won, steps: steps(r.plus) }; },
    value, why, add, take, free, xp: () => load().xp, toNext: () => load().xp % XP_PER_POINT,
    name: () => load().name, setName: s => { load().name = cleanName(s); save(); return P.name; },
    best: () => load().best, setBest: id => { load().best = ids().includes(id) ? id : ""; save(); },
    start, point, undo, settle, finish, keeps,
  };
})(typeof window !== "undefined" ? window : globalThis);
