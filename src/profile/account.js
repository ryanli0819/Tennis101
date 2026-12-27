// =====================================================================
// ACCOUNT — sign in, and your profile follows you to every device. Owner: Skills & Progression Coach (Dec 26).
// Off until CONFIG is filled in (docs/play/ACCOUNTS.md): then nothing is sent anywhere and the page only says "saved on this device".
// Uses Firebase (Google) by plain fetch: Authentication for e-mail + password, Firestore for one small document per player
// (nickname, best pro, XP, steps, matches). The password goes straight to Google over https and is never kept. This browser keeps
// a refresh token (localStorage "tennis101.account") so you stay signed in; "Sign out" removes it and the profile copy.
// Rules on the server (docs/play/firestore.rules): you can read, change and delete your own document, nobody else's.
// Test: jsc tests/account.jsc.js (against a stand-in server).
// =====================================================================
(function (root) {
  const CONFIG = { key: "AIzaSyA5o3Er225Ljzy1yrEsEcEIOiHtVT_mVKw", project: "tennis101" };                 // Firebase web API key (public by design, locked to our address) and project id
  const KEY = "tennis101.account", on = () => !!(CONFIG.key && CONFIG.project);
  const AUTH = "https://identitytoolkit.googleapis.com/v1/accounts:", TOKEN = "https://securetoken.googleapis.com/v1/token";
  const doc = () => `https://firestore.googleapis.com/v1/projects/${CONFIG.project}/databases/(default)/documents/profiles/${encodeURIComponent(A.uid)}`;

  let A = null, id = "", idUntil = 0, running = null, again = false, state = "";      // A = { uid, email, refresh, was: the profile both copies agreed on, first }
  const stored = () => { try { const s = JSON.parse(root.localStorage.getItem(KEY)); return on() && s && typeof s.uid === "string" && typeof s.email === "string" ? s : null; } catch (_) { return A; } };
  A = stored();
  const keep = () => { try { A ? root.localStorage.setItem(KEY, JSON.stringify(A)) : root.localStorage.removeItem(KEY); } catch (_) {} };

  const SAY = {
    EMAIL_EXISTS: "This e-mail already has an account. Sign in instead.", INVALID_EMAIL: "That e-mail does not look right.", MISSING_PASSWORD: "Type your password.",
    INVALID_LOGIN_CREDENTIALS: "Wrong e-mail or password.", INVALID_PASSWORD: "Wrong e-mail or password.", EMAIL_NOT_FOUND: "Wrong e-mail or password.",
    WEAK_PASSWORD: "Use at least 8 characters.", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Use a longer password.", TOO_MANY_ATTEMPTS_TRY_LATER: "Too many tries. Wait a few minutes.",
    USER_DISABLED: "This account is closed.", OFFLINE: "No connection. Your points are safe on this device.", AGAIN: "Please sign in again.",
  };
  const fail = code => Object.assign(new Error(SAY[code] || "That did not work. Try again."), { code });
  async function call(url, opt) {
    let r, body = null; try { r = await root.fetch(url, { cache: "no-store", credentials: "omit", referrerPolicy: "strict-origin-when-cross-origin", ...opt }); } catch (_) { throw fail("OFFLINE"); }
    try { body = await r.json(); } catch (_) {}
    if (r.ok) return body || {};
    const e = (body && body.error) || {}, code = String(e.status && url.startsWith("https://firestore") ? e.status : e.message || "").split(" ")[0]; throw Object.assign(fail(code), { http: r.status });
  }
  const auth = (what, body) => call(AUTH + what + "?key=" + CONFIG.key, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  async function token() {
    if (id && Date.now() < idUntil) return id;
    if (!A.refresh) throw fail("AGAIN");
    let r; try { r = await call(TOKEN + "?key=" + CONFIG.key, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(A.refresh) }); }
    catch (e) { if (e.http >= 400 && e.http < 500 && e.http !== 429) { A.refresh = ""; keep(); throw fail("AGAIN"); } throw e; }      // the sign-in ended: your points stay here until you sign in again
    id = r.id_token; idUntil = Date.now() + (r.expires_in - 60) * 1000; A.refresh = r.refresh_token; keep(); return id;
  }

  /* THE DOCUMENT: { v, name, best, xp, pros: JSON text } */
  const toDoc = p => ({ fields: { v: { integerValue: String(p.v) }, name: { stringValue: p.name }, best: { stringValue: p.best }, xp: { integerValue: String(p.xp) }, pros: { stringValue: JSON.stringify(p.pros) } } });
  function fromDoc(d) { const f = d.fields || {}; let pros = {}; try { pros = JSON.parse(f.pros.stringValue); } catch (_) {} return root.Profile.clean({ v: +(f.v || {}).integerValue, name: (f.name || {}).stringValue, best: (f.best || {}).stringValue, xp: +(f.xp || {}).integerValue, pros }); }
  async function read(h) { try { const d = await call(doc(), { headers: h }); return { p: fromDoc(d), time: d.updateTime }; } catch (e) { if (e.http === 404) return null; throw e; } }

  async function once() {
    A = stored(); if (!A) return;                            // another tab may have saved or signed out since
    const uid = A.uid, Pr = root.Profile;
    for (let n = 0; n < 4; n++) {
      const h = { Authorization: "Bearer " + await token() }, got = await read(h); if (!A || A.uid !== uid) return;
      const mine = Pr.get(), out = Pr.merge(A.was, mine, got && got.p, A.first);
      if (!got || JSON.stringify(out) !== JSON.stringify(got.p)) {
        const only = got ? "currentDocument.updateTime=" + encodeURIComponent(got.time) : "currentDocument.exists=false";      // another device may write at the same moment: then read again
        try { await call(doc() + "?" + only, { method: "PATCH", headers: { ...h, "Content-Type": "application/json" }, body: JSON.stringify(toDoc(out)) }); }
        catch (e) { if (["FAILED_PRECONDITION", "ALREADY_EXISTS", "ABORTED", "NOT_FOUND"].includes(e.code)) continue; throw e; }
      }
      if (!A || A.uid !== uid) return;
      const next = Pr.merge(mine, Pr.get(), out);          // points earned while we were writing
      A.was = out; A.first = false; keep(); Pr.set(next); return;
    }
    throw fail("BUSY");
  }
  const alone = fn => (root.navigator && root.navigator.locks ? root.navigator.locks.request(KEY, fn) : fn());      // two tabs never save at once: the same points would count twice
  function sync() {
    if (!A) return Promise.resolve(false);
    if (running) { again = true; return running; }
    state = "saving";
    running = (async () => { try { do { again = false; await alone(once); } while (again && A); state = "saved"; return true; } catch (e) { state = e.code === "AGAIN" ? "again" : "waiting"; throw e; } finally { running = null; } })();
    return running;
  }

  async function enter(r) {
    if (A && A.uid !== r.localId) root.Profile.set(null);   // another account's copy never moves over
    A = A && A.uid === r.localId ? { ...A, refresh: r.refreshToken } : { uid: r.localId, email: r.email, refresh: r.refreshToken, was: root.Profile.fresh(), first: true };
    id = r.idToken; idUntil = Date.now() + (r.expiresIn - 60) * 1000; keep();
    await sync().catch(() => {});                            // signed in; the points follow when they can
  }
  const signIn = async (email, password) => enter(await auth("signInWithPassword", { email, password, returnSecureToken: true }));
  async function signUp(email, password) { if (String(password).length < 8) throw fail("WEAK_PASSWORD"); return enter(await auth("signUp", { email, password, returnSecureToken: true })); }
  async function reset(email) { try { await auth("sendOobCode", { requestType: "PASSWORD_RESET", email }); } catch (e) { if (e.code !== "EMAIL_NOT_FOUND") throw e; } }      // never says whether an e-mail has an account
  const forget = () => { A = null; id = ""; idUntil = 0; state = ""; keep(); root.Profile.set(null); };
  async function signOut() { if (A && A.refresh) await sync(); forget(); }      // the last points go up first; without a connection you stay signed in
  async function remove(password) {                          // the document and the account, for good
    const r = await auth("signInWithPassword", { email: A.email, password, returnSecureToken: true });
    if (running) await running.catch(() => {});
    await call(doc(), { method: "DELETE", headers: { Authorization: "Bearer " + r.idToken } });
    await auth("delete", { idToken: r.idToken }); forget();
  }

  root.Account = { on, signIn, signUp, reset, signOut, remove, sync, email: () => (A ? A.email : ""), state: () => state || (A && !A.refresh ? "again" : "") };
})(typeof window !== "undefined" ? window : globalThis);
