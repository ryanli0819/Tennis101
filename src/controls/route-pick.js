/* Shot-route pick: which of the 2–4 routes your next shot takes (Controls Designer, HQ-20261129-003.GP.1).
   GAME-DESIGN:
     · A window opens when the opponent hits a ball to you (rally shot, volley or serve) and locks at your contact.
     · choose(dir) picks the first route with that dir ("left" | "center" | "right"); the same dir again cycles through the
       routes that share it (deep before short); a dir with no route does nothing. Last pick wins. clear() = back to default.
     · Default (nothing picked): the "center" route; if several, the lowest risk, then list order; if no center route,
       the lowest risk, then list order.
     · A recompute (fh/bh flip, slice armed or not) keeps the pick by id, else the same dir's first route, else default.
     · Closed: every call is ignored (a late pick after contact never carries to the next ball).
   Pure logic, no DOM. Works in the browser (window.RoutePick) and in node (module.exports). */
(function (root) {
  const DIRS = ["left", "center", "right"];
  function defaultRoute(routes) {
    if (!routes || !routes.length) return null;
    const pool = routes.some(r => r.dir === "center") ? routes.filter(r => r.dir === "center") : routes;
    return pool.reduce((best, r) => (r.risk < best.risk ? r : best), pool[0]);   // first of the lowest risk = list order
  }
  function create() {
    let open = false, routes = [], selId = null;
    const byId = id => routes.find(r => r.id === id) || null;
    return {
      open(list) { open = true; routes = (list || []).slice(); selId = null; },
      update(list) {                                     // recompute: keep by id, else same dir's first route, else default
        if (!open) return;
        const old = byId(selId); routes = (list || []).slice();
        if (old && !byId(old.id)) { const same = routes.find(r => r.dir === old.dir); selId = same ? same.id : null; }
      },
      choose(dir) {
        if (!open || !DIRS.includes(dir)) return false;
        const same = routes.filter(r => r.dir === dir); if (!same.length) return false;
        const cur = byId(selId), k = cur && cur.dir === dir ? same.indexOf(cur) : -1;
        const next = k >= 0 ? same[(k + 1) % same.length] : same[0];
        selId = next.id; return true;
      },
      clear() { if (open) selId = null; },
      resolve() { return byId(selId) || defaultRoute(routes); },
      close() { open = false; routes = []; selId = null; },
      isOpen: () => open,
      state: () => ({ open, routes: routes.slice(), selId, defId: (defaultRoute(routes) || {}).id || null }),
    };
  }
  const api = { create, defaultRoute, DIRS };
  root.RoutePick = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
