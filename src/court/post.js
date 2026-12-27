/* POST (Ryan, Dec 26: "motion blur and color grading. To emphasize the characteristics of the game").
   The last step of a frame, on the graphics chip: the court picture and the players' picture are put together with the particles, blurred
   where the camera moves, and graded like film for this surface. Without WebGL2, or on a device that can't keep up, index.html puts the
   two pictures together the old way.

     Post.frame(E, o)   -> the finished canvas, or null (then copy the pictures yourself)
        E = courtEnv() of index.html; o = { back: buf, front: abuf, at (ms, when this picture is shown), cut (a new camera shot: no blur), calm (reduced motion), mood (0..1),
        punch: { x, y (0..1 of the screen), k } | null }

   MOTION BLUR. A real shutter: each pixel is smeared along the way its own piece of the court moved on screen while the shutter was open
   (SHUTTER s), so the picture is sharp as soon as the camera stands still, which is nearly the whole rally. The ball and the racket have their
   own blur in index.html (ballStreak, racketStreak). A smash or an ace adds a short pull toward the ball at the edges of the picture (punch).
   GRADE. Per surface: exposure, contrast round mid grey, saturation, a tint for the shadows and one for the lights, darker corners.
   The ball's yellow is left out of the desaturation and gains a little instead: it must stay the brightest thing on court.
   mood: a big point (break, set, match) closes the corners and cools the crowd's colours; the ball keeps its own. All numbers: GAME-DESIGN. */
(function (root) {
  const SHUTTER = 1 / 75, TAPS = 9, MAX_PX = 26;             // s, samples, the longest smear in buffer pixels
  const GRADE = {                                            // ex, contrast, saturation, corners, shadow tint, light tint
    hard:  { ex: 1.00, con: 1.12, sat: 1.10, vig: 0.26, lo: [0.90, 0.98, 1.16], hi: [1.03, 1.01, 0.96] },      // a night session: blue shadows, clean white light
    clay:  { ex: 1.00, con: 1.08, sat: 1.08, vig: 0.18, lo: [1.02, 0.95, 1.00], hi: [1.05, 1.00, 0.91] },      // late sun on brick dust
    grass: { ex: 1.00, con: 1.07, sat: 1.08, vig: 0.16, lo: [0.95, 1.01, 1.03], hi: [1.03, 1.01, 0.95] },      // a clear English afternoon
  };
  const VS = `#version 300 es
    layout(location=0) in vec2 a; out vec2 uv; void main(){ uv = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`;
  const COPY = `#version 300 es
    precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; void main(){ o = texture(S, vec2(uv.x, 1.0 - uv.y)); }`;
  const FS = `#version 300 es
    precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec4 C0, C1, B0, B1; uniform vec2 OV; uniform vec3 PU, LO, HI; uniform vec4 GR; uniform float SHUT, MOOD;
    vec2 smear(vec2 p){ if (SHUT <= 0.0) return vec2(0.0);                               // p in buffer pixels, y down: where was this piece of the world one frame ago?
      float dy = p.y - C1.z, d = dy > 0.5 ? C0.z * C0.w / dy : 90.0; vec3 w = vec3(C0.x + (p.x - C1.x * 0.5) * d / C0.w, d - C0.y, 0.0); vec2 e = w.xy / OV;
      if (dot(e, e) > 1.0) { d = min(d, C0.y + OV.y * sqrt(max(0.05, 1.0 - e.x * e.x))); w = vec3(C0.x + (p.x - C1.x * 0.5) * d / C0.w, d - C0.y, C0.z - dy * d / C0.w); }
      float b = max(0.6, w.y + B0.y); vec2 q = vec2(B1.x * 0.5 + (w.x - B0.x) * B0.w / b, B1.z + (B0.z - w.z) * B0.w / b); vec2 v = (p - q) * SHUT; float l = length(v); return l > ${MAX_PX}.0 ? v * ${MAX_PX}.0 / l : v; }
    void main(){ vec2 p = vec2(uv.x, 1.0 - uv.y) * C1.xy, v = smear(p); vec2 c = uv - PU.xy; float far = smoothstep(0.18, 0.75, length(c)); v += vec2(c.x, -c.y) * C1.xy * PU.z * far;
      vec3 k; if (dot(v, v) < 0.2) k = texelFetch(S, ivec2(gl_FragCoord.xy), 0).rgb; else { k = vec3(0.0); for (int i = 0; i < ${TAPS}; i++) { vec2 s = p + v * (float(i) / ${TAPS - 1}.0 - 0.5); k += texture(S, vec2(s.x / C1.x, 1.0 - s.y / C1.y)).rgb; } k /= ${TAPS}.0; }
      vec3 x = pow(k, vec3(2.2)) * GR.x; float y = dot(x, vec3(0.2126, 0.7152, 0.0722));
      float ball = smoothstep(0.10, 0.34, min(k.r, k.g) - k.b) * smoothstep(0.45, 0.7, k.g) * smoothstep(0.16, 0.05, abs(k.r - k.g));      // optic yellow
      float con = GR.y + 0.05 * MOOD; float yc = 0.18 * pow(max(y, 1e-5) / 0.18, con); yc = mix(yc, y, smoothstep(0.45, 1.0, y)); x *= mix(yc / max(y, 1e-5), 1.0, ball * 0.8);   // contrast round mid grey; the lights keep their detail
      float yy = dot(x, vec3(0.2126, 0.7152, 0.0722)); x = max(vec3(0.0), mix(vec3(yy), x, mix(GR.z - 0.20 * MOOD, 1.12, ball)));
      x *= mix(mix(LO, HI, smoothstep(0.02, 0.45, yy)), vec3(1.0), ball);
      vec2 q = (uv - 0.5) * vec2(1.0, 0.92); float vg = smoothstep(0.30, 0.78, length(q)); x *= 1.0 - (GR.w + 0.20 * MOOD) * vg * (1.0 - ball);
      o = vec4(pow(x, vec3(1.0 / 2.2)), 1.0); }`;

  let G = null, dead = false, prev = null;
  function init(chip) {
    const gl = chip.gl, tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    return { gl, copy: chip.program(VS, COPY), grade: chip.program(VS, FS), back: tex(), front: tex(), pic: tex(), f: gl.createFramebuffer(), w: 0, h: 0 };
  }
  function frame(E, o) {
    const chip = !dead && root.Court3D && root.Court3D.chip(); if (!chip) return null;
    try {
      const gl = chip.gl; chip.size(E); const W = chip.cv.width, H = chip.cv.height; if (!G || G.gl !== gl) G = init(chip);
      if (G.w !== W || G.h !== H) { G.w = W; G.h = H; gl.bindTexture(gl.TEXTURE_2D, G.pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.pic, 0); }
      gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const up = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }; up(G.back, o.back); up(G.front, o.front);
      const put = t => { gl.useProgram(G.copy.p); gl.uniform1i(G.copy.u.S, 0); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(chip.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); put(G.back); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const P = root.Particles, show = P && !o.plain; if (show) P.draw(chip, E, 1, o.calm); put(G.front); if (show) P.draw(chip, E, 0, o.calm); gl.disable(gl.BLEND);
      const u = G.grade.u, g = GRADE[E.surface] || GRADE.hard, now = o.at, b = prev; let shut = 0;
      if (b && !o.cut && !o.calm && b.BW === E.BW && b.BH === E.BH && Math.abs(b.F / E.F - 1) < 0.02) {
        const dt = Math.min(0.1, Math.max(0.004, (now - b.at) / 1000)), far = Math.abs(b.back - E.back) + Math.abs(b.x - E.x) + Math.abs(b.h - E.h) + Math.abs(b.HZ - E.HZ) / E.BH;
        if (far > 0.0015 && far < 4) shut = SHUTTER / dt * (1 - (o.sharp || 0));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(G.grade.p); gl.uniform1i(u.S, 0); gl.bindTexture(gl.TEXTURE_2D, G.pic);
      const q = b || E; gl.uniform4f(u.C0, E.x, E.back, E.h, E.F); gl.uniform4f(u.C1, E.BW, E.BH, E.HZ, 0); gl.uniform4f(u.B0, q.x, q.back, q.h, q.F); gl.uniform4f(u.B1, q.BW, q.BH, q.HZ, 0); gl.uniform1f(u.SHUT, shut);
      gl.uniform2f(u.OV, E.stadium.a0, E.stadium.b0); const pu = !o.calm && o.punch; gl.uniform3f(u.PU, pu ? pu.x : 0.5, pu ? 1 - pu.y : 0.5, pu ? pu.k * 0.05 : 0);
      gl.uniform4f(u.GR, g.ex, g.con, g.sat, g.vig); gl.uniform3fv(u.LO, g.lo); gl.uniform3fv(u.HI, g.hi); gl.uniform1f(u.MOOD, o.mood || 0);
      gl.bindVertexArray(chip.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
      prev = { x: E.x, back: E.back, h: E.h, F: E.F, HZ: E.HZ, BW: E.BW, BH: E.BH, at: now }; frame.shut = shut; return chip.cv;
    } catch (e) { dead = true; console.warn("[post] plain picture instead:", e.message); return null; }
  }
  root.Post = { frame, on: () => !dead && !!root.Court3D && Court3D.ready(), GRADE, SHUTTER };
})(typeof window !== "undefined" ? window : globalThis);
