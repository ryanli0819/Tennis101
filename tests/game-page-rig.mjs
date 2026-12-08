// The whole game page (index.html) in a node vm, against a DOM / canvas stub, for the controls overhaul tests
// (HQ-20261207-002.GP.1). Every <script> runs in the page's own order (src files and the inline game script), except the
// last inline `StartFlow.open()`, so no start flow is open and the keys reach the game. Nothing is mocked inside the game:
// the tests call the page's real functions (keydown listener, moveBody, hitBall, netHit, stepRally, startRally ...).
// Top-level let/const of the page script are read and written with rig.run("<expression>") (same realm, shared scope).
import { readFileSync } from "node:fs";
import vm from "node:vm";

export const ROOT = new URL("../", import.meta.url).pathname;
export const html = readFileSync(ROOT + "index.html", "utf8");

function element(id = "") {
  const listeners = {};
  const el = {
    id, hidden: true, textContent: "", innerHTML: "", value: "", style: { setProperty() {} }, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    offsetWidth: 100, offsetHeight: 40, offsetParent: null, width: 400, height: 800, src: "",
    listeners,
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    removeEventListener() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {},
    appendChild(c) { el.children.push(c); return c; }, insertBefore(c) { return c; }, remove() {}, focus() {}, blur() {},
    querySelector: () => element(), querySelectorAll: () => [], closest: () => null, contains: () => false,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40 }),
    setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
    getContext: () => ctx2d(), toDataURL: () => "data:,", toBlob() {},
  };
  return el;
}
function ctx2d() {
  const grad = { addColorStop() {} };
  return new Proxy({ canvas: element(), measureText: () => ({ width: 30 }), createLinearGradient: () => grad, createRadialGradient: () => grad,
                     createPattern: () => ({}), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
                     createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }) },
    { get(t, k) { if (k in t) return t[k]; return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
}

// Seeded Math.random (mulberry32) so a replay of the same frames gives the same rally.
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function loadPage({ seed = 1 } = {}) {
  const M = Object.create(Math); M.random = seeded(seed);
  const winListeners = {};
  const els = {};
  const byId = id => els[id] || (els[id] = element(id));
  const storage = new Map();
  // every one-time sticky note (guide("id", ...) in index.html) counts as already read, so no note freezes the clock
  storage.set("tennis101.notes.seen", JSON.stringify([...new Set([...html.matchAll(/guide\("([a-z-]+)"/g)].map(m => m[1]))]));
  const ctx = {
    console, Math: M, JSON, Date, Object, Array, Set, Map, WeakMap, Number, String, Boolean, Symbol, Error, RangeError, TypeError,
    Promise, Proxy, Reflect, Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Int32Array, ArrayBuffer, isFinite, isNaN, parseFloat, parseInt,
    URLSearchParams, TextEncoder, TextDecoder, structuredClone,
    innerWidth: 400, innerHeight: 800, devicePixelRatio: 2,
    location: { search: "", hash: "", href: "http://local/", pathname: "/" },
    navigator: { userAgent: "node", maxTouchPoints: 0 },
    performance: { now: () => 0 },
    localStorage: { getItem: k => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    addEventListener(type, fn) { (winListeners[type] = winListeners[type] || []).push(fn); },
    removeEventListener(type, fn) { const l = winListeners[type]; if (l) { const k = l.indexOf(fn); if (k >= 0) l.splice(k, 1); } },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    Image: function () { return element(); }, Audio: function () { return { play() { return Promise.resolve(); } }; },
    fetch: () => Promise.reject(new Error("no network in tests")),
    BroadcastChannel: function () { return { postMessage() {}, close() {} }; }, WebSocket: function () { return { send() {}, close() {} }; },
    document: {
      getElementById: byId, createElement: () => element(), createElementNS: () => element(), body: element("body"), head: element("head"), documentElement: element("html"),
      querySelector: () => element(), querySelectorAll: () => [], addEventListener() {}, fonts: { ready: Promise.resolve(), load: () => Promise.resolve() },
      hidden: false, visibilityState: "visible", activeElement: null,
    },
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  // every <script> in document order: <script src> and inline blocks (minus the final StartFlow.open())
  const re = /<script(?: src="([^"?]+)(?:\?[^"]*)?")?>([\s\S]*?)<\/script>/g;
  let m, n = 0;
  while ((m = re.exec(html))) {
    if (m[1]) vm.runInContext(readFileSync(ROOT + m[1], "utf8"), ctx, { filename: m[1] });
    else if (m[2].trim() === "StartFlow.open();") continue;
    else vm.runInContext(m[2], ctx, { filename: "index.html#inline" + n++ });
  }
  const run = code => vm.runInContext(code, ctx);
  const json = code => JSON.parse(vm.runInContext(`JSON.stringify(${code})`, ctx));   // a plain object of this realm (deepEqual-safe)
  const key = (type, k, extra = {}) => {
    const code = extra.code || (k === " " ? "Space" : k.length === 1 ? (/[0-9]/.test(k) ? "Digit" + k : "Key" + k.toUpperCase()) : k);
    let prevented = false;
    const e = { type, key: k, code, repeat: false, target: ctx.document.body, preventDefault() { prevented = true; }, stopPropagation() {}, stopImmediatePropagation() {}, ...extra };
    for (const fn of [...(winListeners[type] || [])]) fn(e);
    return prevented;
  };
  let now = 1000;
  const frames = n => { for (let k = 0; k < n; k++) { now += 1000 / 60; ctx.frame(now); } };   // the page's own frame(), 60 Hz
  // run frames until cond() (a page expression) is true; throws after max frames so a test can never hang
  const until = (cond, max = 60 * 30) => { for (let k = 0; k < max; k++) { if (run(cond)) return k; frames(1); } throw new Error("never: " + cond); };
  return { ctx, run, json, winListeners, els, frames, until, down: (k, x) => key("keydown", k, x), up: (k, x) => key("keyup", k, x) };
}
