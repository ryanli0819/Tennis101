/* The 3D court and its particles (src/court/court3d.js, particles.js, post.js): the parts that don't need a graphics chip.
   Run: jsc tests/court-fx.jsc.js   The picture itself is checked in the browser with tools/court/bench.js. */
var window = this, n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
load("src/court/line-calls.js"); load("src/court/ball-kids.js"); load("src/court/court3d.js"); load("src/court/particles.js"); load("src/court/post.js");
const html = read("index.html");

// 1. the net you see is the net the ball has to clear
for (let x = -6.3; x <= 6.3; x += 0.1) ok(Math.abs(Court3D.topAt(x) - BallKids.netH(x)) < 0.02, `net height at ${x.toFixed(1)}: ${Court3D.topAt(x)} / ${BallKids.netH(x)}`);

// 2. without a graphics chip nothing breaks: no marks, no picture, no error
Court3D.stamp("ball", { x: 0, y: 0, dx: 1, dy: 0, len: 0.1, wid: 0.05, a: 1 }); Court3D.sweep(0); Court3D.sweep(0.3);
ok(Court3D.chip() === null, "no chip here"); ok(Post.frame({}, {}) === null, "no chip: the plain copy is used");

// 3. the effects only look: every object they get is frozen, and a write would throw
const real = window.Court3D, seen = [], su = { court: "#c2603d", worn: "#877443" };
window.Court3D = { on: () => true, stamp: (k, o) => seen.push([k, o]), ripple: (...a) => seen.push(["net", a]) };
function match(surface, kg, calm) {
  "use strict"; Particles.clear(); seen.length = 0; let t = 1, x = 0, at = 0; const dt = 1 / 60;
  for (let k = 0; k < 240; k++) {
    t += dt; const slide = k > 60 && k < 80, vx = k < 60 ? 5 : slide ? 6 : k < 120 ? -5 : 0; x += vx * dt;
    const pos = Object.freeze([Object.freeze({ x, y: -12, vx, vy: 0, slide: slide ? 0.2 : 0, plant: k === 82 ? 0.16 : 0, air: k > 150 && k < 160 ? 0.1 : 0, leap: 0 }), Object.freeze({ x: 0, y: 12, vx: 0, vy: 0, slide: 0, plant: 0, air: 0, leap: 0 })]);
    if (k === 90) at = t;
    const shot = k < 90 ? null : match.shot || (match.shot = { from: Object.freeze({ x: 0, y: -11, z: 1 }), bounce: Object.freeze({ x: 4.12, y: 9 }), speed: 30, t: 0, t1: 0.8, hitter: 0, arc: 1.5 }); if (shot) shot.t = t - at;
    Particles.watch(Object.freeze({ t, dt, surface, su: Object.freeze(su), shot, pos, kg: Object.freeze([kg, 80]), calm }));
  }
  match.shot = null; return { born: Particles.born, marks: seen.slice() };
}
const light = match("clay", 66, false), heavy = match("clay", 98, false), hard = match("hard", 80, false), grass = match("grass", 80, false), calm = match("clay", 80, true);
ok(light.born > 60 && light.born < 2500, `clay throws up a sensible amount: ${light.born}`);
ok(heavy.born > light.born * 1.15, `a heavier body throws up more: ${heavy.born} / ${light.born}`);
ok(hard.born < light.born * 0.7, `a hard court hardly any: ${hard.born}`); ok(grass.born > 40, `grass: ${grass.born}`);
ok(calm.born === 0, `reduced motion: none (${calm.born})`); ok(calm.marks.length > 0, "but the marks stay");

// 4. the print is the print of the line-call rule, once per bounce, where the ball landed
const prints = light.marks.filter(m => m[0] === "ball"); ok(prints.length === 1, `one print a bounce: ${prints.length}`);
if (prints[0]) { const o = prints[0][1], d = Math.hypot(4.12, 20), m = LineCalls.mark(4.12 / d, 20 / d, null, 2.5 / d); ok(o.x === 4.12 && o.y === 9, "print where it landed"); ok(Math.abs(o.len - m.len) < 1e-9 && Math.abs(o.wid - m.wid) < 1e-9, "same oval as LineCalls.mark"); }
ok(light.marks.some(m => m[0] === "skid") && light.marks.some(m => m[0] === "foot"), "a slide and steps leave marks on clay"); ok(!hard.marks.some(m => m[0] === "foot"), "no footprints on a hard court");
for (const r of [light, heavy, hard, grass]) for (const [k, o] of r.marks) for (const v of Object.values(o)) ok(Number.isFinite(v), `${k}: a mark without NaN`);

// 5. chalk only from the paint
ok(Particles.onLine(4.115, 3) && Particles.onLine(0, -3) && Particles.onLine(1, 6.4) && Particles.onLine(-2, -11.885), "on a line"); ok(!Particles.onLine(2, 3) && !Particles.onLine(0, 9) && !Particles.onLine(5, 6.4) && !Particles.onLine(4.115, 13), "not on a line");
window.Court3D = real;

// 6. looks only: none of the three files writes to the match, and all three are on the page before the game's own script
for (const f of ["court3d", "particles", "post"]) { const src = read(`src/court/${f}.js`); ok(!/\b(rally|awardPoint|callPoint)\b\s*[.=(]/.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), `${f}.js does not touch the rally`); ok(html.includes(`src="src/court/${f}.js?v=`), `${f}.js is on the page`); ok(!/https?:\/\//.test(src), `${f}.js loads nothing`); }
ok(html.indexOf("src/court/court3d.js") < html.indexOf("src/court/particles.js") && html.indexOf("src/court/particles.js") < html.indexOf("src/court/post.js"), "in order");
print(bad ? `${bad} of ${n} FAILED` : `ALL PASS (${n})`); if (bad) quit(1);
