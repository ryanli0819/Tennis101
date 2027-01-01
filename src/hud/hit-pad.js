/* HIT PAD (Ryan, Jan 1, 2027: "have two buttons to hit with a slice button on top of the two, slice button first row, left and right second row").
   Bottom right, for a thumb or the mouse. Your pro still swings by himself when he gets to the ball; the pad says HOW:
     Left / Right   your next ball goes to that side of the screen. Press it any time, also before your rival hits; it stays lit until you hit.
     Slice          your next ball is a slice. It goes with Left or Right.
   The lit button again = off. This file only draws and listens; the pick lives in route-pick.js (wishFor, lit, spend) and in
   setSliceArmed (index.html), so the arrow keys, E and the flicks light the same buttons. */
(function (root) {
  function create(el, { onDir, onSlice }) {
    const btn = k => el.querySelector(`[data-k="${k}"]`), all = { slice: btn("slice"), left: btn("left"), right: btn("right") };
    const press = k => (k === "slice" ? onSlice() : onDir(k)); let key = "";
    for (const k in all) {
      all[k].addEventListener("pointerdown", e => { e.preventDefault(); if (e.button === 0) press(k); });   // at the touch, not at the lift: a ball is coming. No focus, and it never reaches the court
      all[k].addEventListener("click", e => { if (e.detail === 0) press(k); });                            // a screen reader's press has no pointer
    }
    el.addEventListener("contextmenu", e => e.preventDefault());                                            // a long press opens no menu
    return {
      hidden: () => el.hidden,
      sync({ show, dir, slice, color, thin = false }) {                  // every frame; the page is only touched when something changed
        const now = show ? `${dir}|${slice}|${color}|${thin}` : "off"; if (now === key) return; key = now; el.hidden = !show; if (!show) return;
        el.style.setProperty("--sig", color); el.classList.toggle("thin", thin); const on = { slice, left: dir === "left", right: dir === "right" };
        for (const k in all) { all[k].classList.toggle("on", !!on[k]); all[k].setAttribute("aria-pressed", String(!!on[k])); }
      },
    };
  }
  root.HitPad = { create };
})(typeof window !== "undefined" ? window : globalThis);
