/* TWO-FINGER TAP = PAUSE (Front-end Menus Builder, HQ-20261118-002.WF). GAME-DESIGN.
   There is no pause button during play, so on touch: two fingers land on the court within WITHIN_MS of each other,
   neither moves more than SLOP_PX, and both are off again within MAX_MS of the first one landing → pause (setPaused(true),
   the same as Esc). The pause overlay then has Resume / New match buttons.
   It never moves your player:
     - the second finger ends the first finger's drag-to-move (endStick) the moment it lands;
     - while a stick finger is less than WITHIN_MS old and still within SLOP_PX of where it landed, its moves are held
       back from the stick (a dead zone that only exists in the first quarter-second of a touch);
     - if the first finger was aiming your serve, the aim it made is put back.
   Everything else is left to the other handlers: a one-finger drag, single/double taps, flicks, a finger added to a drag
   that is already going, three fingers. This file adds its own capture-phase listeners on the court canvas (they run
   before the game's own pointer listeners) and only stops an event when it belongs to a two-finger tap.
   Contract with the Controls Designer's gestures (src/controls/gestures.js): a two-finger tap is theirs to ignore; when
   one starts, their recognizer forgets the first finger (gestures.cancel) so it is never half a double-tap.
   Pure logic in create() (no DOM, node-testable); attach() wires it to the page (globals: canvas, aim, stickOrigin,
   endStick, setPaused, paused, StartFlow, and gestures if present). */
(function (root) {
  const P = { WITHIN_MS: 250, MAX_MS: 450, SLOP_PX: 10 };
  function create() {
    const pts = new Map();             // pointerId → { x0, y0, t0, moved }
    let tap = null;                    // { ids: [a, b], t0 } while a two-finger tap is live
    return {
      /* → { first } (the first finger's id) when this finger makes a two-finger tap begin, else null */
      down(id, x, y, t) {
        pts.set(id, { x0: x, y0: y, t0: t, moved: false });
        if (pts.size === 2 && !tap) {
          const [a] = pts.values(), aId = [...pts.keys()][0];
          if (t - a.t0 <= P.WITHIN_MS && !a.moved) { tap = { ids: [aId, id], t0: a.t0 }; return { first: aId }; }
        }
        if (pts.size >= 3) tap = null;   // three fingers: not ours
        return null;
      },
      /* → true if this finger has gone past the slop (it can no longer be part of a tap) */
      move(id, x, y) {
        const g = pts.get(id); if (!g) return false;
        if (Math.hypot(x - g.x0, y - g.y0) > P.SLOP_PX) { g.moved = true; if (tap && tap.ids.includes(id)) tap = null; }
        return g.moved;
      },
      young(id, t) { const g = pts.get(id); return !!g && !g.moved && t - g.t0 <= P.WITHIN_MS; },
      /* → "pause" when the last finger of a valid tap lifts */
      up(id, t) {
        const had = pts.delete(id); if (!had || !tap) return null;
        if (pts.size) return null;
        const ok = t - tap.t0 <= P.MAX_MS; tap = null; return ok ? "pause" : null;
      },
      cancel(id) { if (tap && tap.ids.includes(id)) tap = null; pts.delete(id); if (!pts.size) tap = null; },
      inTap(id) { return !!tap && tap.ids.includes(id); },
      live() { return !!tap; },
      reset() { pts.clear(); tap = null; },
    };
  }
  function attach() {
    const el = root.document && root.document.getElementById("court"); if (!el) return null;
    const pt = create(); let aimBefore = null;
    const now = e => e.timeStamp;
    const theirs = id => { try { if (typeof gestures !== "undefined" && gestures && gestures.cancel) gestures.cancel(id); } catch (_) {} };
    el.addEventListener("pointerdown", e => {
      if (e.pointerType !== "touch") return;
      const start = pt.down(e.pointerId, e.clientX, e.clientY, now(e));
      if (start) {
        theirs(start.first);                              // the Controls Designer's recognizer forgets the first finger
        e.stopImmediatePropagation();                     // the second finger is the tap's, not a new stick / gesture finger
        endStick();                                       // the first finger stops steering at once
        return;
      }
      if (!pt.live()) aimBefore = { ...aim };             // before the game's own handler can move the aim
    }, { capture: true });
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "touch") return;
      pt.move(e.pointerId, e.clientX, e.clientY);
      if (pt.inTap(e.pointerId)) { e.stopImmediatePropagation(); return; }   // tap fingers move nothing
      if (stickOrigin && stickOrigin.id === e.pointerId && pt.young(e.pointerId, now(e))) e.stopImmediatePropagation();   // early dead zone
    }, { capture: true });
    const end = e => {
      if (e.pointerType !== "touch") return;
      const was = pt.inTap(e.pointerId);
      if (e.type === "pointercancel") { pt.cancel(e.pointerId); return; }
      const r = pt.up(e.pointerId, now(e));
      if (was || r) e.stopImmediatePropagation();
      if (r === "pause" && !paused && !(root.StartFlow && StartFlow.isOpen())) { if (aimBefore) Object.assign(aim, aimBefore); setPaused(true); }
    };
    el.addEventListener("pointerup", end, { capture: true });
    el.addEventListener("pointercancel", end, { capture: true });
    return pt;
  }
  const api = { P, create, attach };
  root.PauseTap = api;
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.pauseTap = attach();
})(typeof window !== "undefined" ? window : globalThis);
