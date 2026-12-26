// Sign-in and the saved profile (src/profile/account.js) against a stand-in for the Google servers. Run from the repo root: jsc tests/account.jsc.js
globalThis.window = globalThis; let box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; } };
load("src/skills/player-skills.js"); load("src/skills/skills.js"); load("src/profile/profile.js");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c && bad++ < 20) print("FAIL " + m); }, S = JSON.stringify;
const src = read("src/profile/account.js"), page = read("index.html"), csp = page.match(/Content-Security-Policy" content="([^"]+)"/)[1];
const config = src.match(/const CONFIG = \{ key: "([^"]*)", project: "([^"]*)" \}/); ok(!!config, "one CONFIG line");
const hosts = ["https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com", "https://firestore.googleapis.com"], live = !!(config[1] && config[2]);
ok(hosts.every(h => csp.includes(h) === live), "the page may reach the three servers only when sign-in is switched on"); ok(!/console\.|innerHTML|eval\(/.test(src), "no logging, no HTML");

// THE STAND-IN: accounts, tokens, one document per player that only its owner can touch
const srv = { users: {}, docs: {}, down: false, calls: [], tick: 0, race: null };
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body }), err = (status, message, st) => reply(status, { error: { code: status, message, status: st } });
globalThis.fetch = async (url, o = {}) => {
  srv.calls.push((o.method || "GET") + " " + url.split("?")[0]); if (srv.down) throw new TypeError("offline");
  if (url.startsWith(hosts[1])) { const u = Object.values(srv.users).find(u => "r-" + u.uid === decodeURIComponent(o.body.split("refresh_token=")[1])); return u ? reply(200, { id_token: "t-" + u.uid, refresh_token: "r-" + u.uid, expires_in: "3600" }) : err(400, "TOKEN_EXPIRED"); }
  if (url.startsWith(hosts[0])) {
    const what = url.match(/accounts:(\w+)/)[1], b = JSON.parse(o.body), u = srv.users[b.email], out = u => reply(200, { localId: u.uid, email: b.email, idToken: "t-" + u.uid, refreshToken: "r-" + u.uid, expiresIn: "3600" });
    if (what === "signUp") { if (u) return err(400, "EMAIL_EXISTS"); return out(srv.users[b.email] = { uid: "u" + Object.keys(srv.users).length, pw: b.password }); }
    if (what === "signInWithPassword") return u && u.pw === b.password ? out(u) : err(400, "INVALID_LOGIN_CREDENTIALS");
    if (what === "sendOobCode") return u ? reply(200, {}) : err(400, "EMAIL_NOT_FOUND");
    if (what === "delete") { for (const e in srv.users) if ("t-" + srv.users[e].uid === b.idToken) delete srv.users[e]; return reply(200, {}); }
  }
  const uid = url.split("/profiles/")[1].split("?")[0]; if (o.headers.Authorization !== "Bearer t-" + uid) return err(403, "no", "PERMISSION_DENIED");
  const d = srv.docs[uid], q = decodeURIComponent(url.split("?")[1] || "");
  if (o.method === "DELETE") { delete srv.docs[uid]; return reply(200, {}); }
  if (o.method !== "PATCH") return d ? reply(200, d) : err(404, "none", "NOT_FOUND");
  if (srv.race) { const f = srv.race; srv.race = null; f(uid); return err(400, "stale", "FAILED_PRECONDITION"); }
  if (q === "currentDocument.exists=false" ? d : !d || q !== "currentDocument.updateTime=" + d.updateTime) return err(d ? 400 : 404, "stale", "FAILED_PRECONDITION");
  srv.docs[uid] = { ...JSON.parse(o.body), updateTime: "time " + ++srv.tick }; return reply(200, srv.docs[uid]);
};
const docXp = uid => +srv.docs[uid].fields.xp.integerValue;
// a device = its own storage and its own copy of the scripts
const on = src.replace(config[0], 'const CONFIG = { key: "k", project: "p" }');
const device = store => { box = store; load("src/profile/profile.js"); (0, eval)(on); return { box: store, P: Profile, A: Account }; };
const use = d => { box = d.box; globalThis.Profile = d.P; globalThis.Account = d.A; }, says = async p => { try { await p; return ""; } catch (e) { return e.message; } };

(async () => {
  (0, eval)(src); if (!live) { ok(!Account.on() && Account.email() === "", "switched off: nothing to sign in to"); await Account.sync(); ok(!srv.calls.length, "switched off: nothing is sent"); }
  const a = device({}); a.P.set({ v: 2, xp: 1700, name: "Ace", best: "nadal", pros: { nadal: { played: 2, won: 1, plus: { netPlay: 1 } } } });
  ok(/8 char/.test(await says(a.A.signUp("a@x.test", "short"))) && !srv.calls.length, "a short password never leaves the page");
  await a.A.signUp("a@x.test", "long enough 1"); ok(a.A.email() === "a@x.test" && docXp("u0") === 1700 && a.A.state() === "saved", "a new account starts with this device's points");
  ok(!S(a.box).includes("long enough") && !S(srv.docs).includes("a@x.test"), "the password is kept nowhere, the e-mail is not in the profile");
  ok(/already has/.test(await says(a.A.signUp("a@x.test", "long enough 1"))), "one account an e-mail");
  let before = srv.tick; await a.A.sync(); ok(srv.tick === before, "nothing new: nothing written");
  // a second device
  const b = device({}); b.P.set({ v: 2, xp: 300, name: "Guest", pros: { sinner: { played: 1, won: 0, plus: {} } } });
  ok(/Wrong/.test(await says(b.A.signIn("a@x.test", "nope nope"))) && b.A.email() === "", "a wrong password"); ok(/Wrong/.test(await says(b.A.signIn("who@x.test", "nope nope"))), "the same words for an unknown e-mail");
  await b.A.signIn("a@x.test", "long enough 1"); ok(b.P.xp() === 2000 && b.P.name() === "Ace" && b.P.best() === "nadal" && b.P.stats("sinner").played === 1 && b.P.plus("nadal").netPlay === 1, "signing in brings the account here and adds this device's points " + S(b.P.get()));
  use(a); a.P.start("nadal", "bot"); a.P.point({ won: true, active: true }); a.P.settle(); await a.A.sync(); ok(a.P.xp() === 2020 && docXp("u0") === 2020, "both devices' points are there " + a.P.xp());
  // two devices write at the same moment: read again, nothing lost, nothing twice
  use(b); b.P.start("nadal", "bot"); b.P.point({ won: false, active: true }); b.P.settle(); srv.race = uid => { srv.docs[uid] = { fields: { ...srv.docs[uid].fields, xp: { integerValue: "2050" } }, updateTime: "time " + ++srv.tick }; };
  await b.A.sync(); ok(docXp("u0") === 2060 && b.P.xp() === 2060, "written at the same moment " + docXp("u0")); await b.A.sync(); ok(docXp("u0") === 2060, "never counted twice");
  // no connection
  srv.down = true; b.P.point({ won: false, active: true }); b.P.settle(); ok(/No connection/.test(await says(b.A.sync())) && b.P.xp() === 2070 && b.A.state() === "waiting", "offline the points stay here");
  ok(/No connection/.test(await says(b.A.signOut())) && b.A.email() !== "", "offline you are not signed out, or the last points would be lost"); srv.down = false; await b.A.sync(); ok(docXp("u0") === 2070, "back online they go up");
  // the page is opened again: still signed in, from the refresh token
  const c = device(b.box); ok(c.A.email() === "a@x.test", "still signed in"); await c.A.sync(); ok(c.P.xp() === 2070, "and in step");
  await c.A.signOut(); ok(c.A.email() === "" && c.P.xp() === 0 && c.P.name() === "" && !S(c.box).includes("r-u0"), "signing out leaves nothing of you on this device " + S(c.box)); ok(docXp("u0") === 2070, "the account keeps it");
  await c.A.signUp("b@x.test", "long enough 2"); ok(docXp("u1") === 0 && docXp("u0") === 2070, "a second person starts from nothing");
  // junk in the account is cleaned; a lost password never tells who has an account; deleting is for good
  srv.docs.u1.fields.xp.integerValue = "1e99"; srv.docs.u1.fields.pros.stringValue = "{not json"; srv.docs.u1.fields.name.stringValue = "<b>x</b>"; await c.A.sync(); ok(c.P.xp() <= 5e6 && !/[<>]/.test(c.P.name()), "what comes back is checked too " + S(c.P.get()));
  ok(await says(c.A.reset("a@x.test")) === "" && await says(c.A.reset("nobody@x.test")) === "", "the same answer for every e-mail");
  ok(/Wrong/.test(await says(c.A.remove("nope"))) && srv.docs.u1, "deleting needs the password"); await c.A.remove("long enough 2"); ok(!srv.docs.u1 && !srv.users["b@x.test"] && c.A.email() === "" && c.P.xp() === 0, "deleted here and there");
  // the sign-in ran out
  use(a); const old = srv.users["a@x.test"]; const d = device(a.box); srv.users = {}; a.box; ok(/sign in again/.test(await says(d.A.sync())) && d.A.state() === "again" && d.P.xp() === 2020, "an ended sign-in keeps the points here"); srv.users["a@x.test"] = old;
  d.P.start("nadal", "bot"); d.P.point({ won: false, active: true }); d.P.settle(); await d.A.signIn("a@x.test", "long enough 1"); ok(d.P.xp() === 2080 && docXp("u0") === 2080, "signing in again adds only what is new " + d.P.xp());
  print(bad ? bad + " FAIL" : "ALL PASS (" + n + ")");
})().catch(e => print("FAIL " + e + "\n" + e.stack));
