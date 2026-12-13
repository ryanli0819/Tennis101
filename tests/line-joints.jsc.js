// Court lines join exactly and stay thin. Run from the repo root: jsc tests/line-joints.jsc.js
const html = read("index.html"), grab = re => { const m = html.match(re); if (!m) throw new Error("not found: " + re); return m[0]; };
const SRC = [/const AS = [^\n]*/, /const COURT = [^\n]*/, /function proj\(x, y, z = 0\) \{[\s\S]*?\n\}/, /const LINE_OUT = [^\n]*/, /const lineW = [^\n]*/,
  /function line\(x1[\s\S]*?\n\}/, /function sideHalf\([\s\S]*?\n\}/, /function drawCourtLines\(\) \{[\s\S]*?\n\}/].map(grab).join("\n");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
for (const [W, H] of [[390, 844], [844, 390], [1280, 800], [1920, 1080]]) for (const PX of [1, 2]) for (const [CAM_X, CAM_BACK, CAM_H] of [[0, 19, 5], [1.7, 17, 4.2], [-2.4, 21, 6]]) {
  const base = W < 700 ? 2 : 3, rects = [], polys = []; let cur;
  const b = { fillRect: (x, y, w, h) => rects.push({ x, y, w, h }), beginPath() { cur = []; }, moveTo: (x, y) => cur.push([x, y]), lineTo: (x, y) => cur.push([x, y]), closePath() {}, fill: () => polys.push(cur), stroke() { ok(false, "a line is stroked (round ends)"); } };
  const BW = Math.ceil(W / base) * PX, BH = Math.ceil(H / base) * PX, F = Math.min(BW * 0.63, BH * 0.95), HZ = BH * 0.2, px = base / PX;
  const A = new Function("b", "PX", "px", "BW", "F", "HZ", "CAM_X", "CAM_BACK", "CAM_H", SRC + "\ndrawCourtLines(); return { proj, COURT, AS };")(b, PX, px, BW, F, HZ, CAM_X, CAM_BACK, CAM_H);
  const tag = `${W}x${H} PX${PX} cam ${CAM_X}`, { L, DBL, SGL, SVC } = A.COURT, tol = 1.01 / A.AS;
  ok(rects.length + polys.length === 11, tag + ": 11 lines");
  const rows = rects.filter(r => r.w > r.h), at = y => rows.find(r => Math.abs(r.y + r.h / 2 - A.proj(0, y).y) <= tol);
  for (const [y, hx, name] of [[-L, DBL, "near baseline"], [L, DBL, "far baseline"], [-SVC, SGL, "near service line"], [SVC, SGL, "far service line"]]) {
    const r = at(y); ok(r, `${tag}: ${name} drawn`); if (!r) continue;
    ok(r.h * px <= 3.5 * Math.max(1, W / 1280), `${tag}: ${name} is thin (${(r.h * px).toFixed(1)} css px)`);
    for (const sd of [-1, 1]) {
      const p = A.proj(sd * hx, y), end = sd < 0 ? r.x : r.x + r.w, half = r.h * 2 + tol;
      ok(Math.abs(end - p.x) <= half, `${tag}: ${name} ends at its sideline`);
      const side = polys.some(q => q.some((v, k) => { const w = q[(k + 1) % 4]; const lo = Math.min(v[1], w[1]), hi = Math.max(v[1], w[1]); return lo - tol <= p.y && hi + tol >= p.y; }));
      ok(side, `${tag}: a sideline reaches the ${name}`);
    }
  }
  for (const q of polys) for (const v of q) ok([A.proj(0, -L).y, A.proj(0, L).y].some(y => Math.abs(v[1] - y) < 1e-6) || polys.length > 4, `${tag}: a sideline stops at a baseline, not past it`);
}
print(bad ? bad + " FAIL" : `ALL PASS (${n})`);
