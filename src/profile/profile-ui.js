// =====================================================================
// MY POINTS — the one screen for the points you earned: spend them on a pro, choose your best pro, sign in. Owner: Skills &
// Progression Coach (Dec 26). Opens from the start page, the locker room and the result screen; never during play.
// Logic: src/profile/profile.js. Sign-in: src/profile/account.js (its part shows only when that is switched on).
// ProfileUI.open(proId, onClose) · isOpen() · result(el, gain) · label() · autosave()
// =====================================================================
(function (root) {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const button = (text, cls, fn, name) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; if (name) b.setAttribute("aria-label", name); return b; };
  const pts = n => n + (n === 1 ? " point" : " points"), nameOf = P => P.first + " " + P.last.charAt(0) + P.last.slice(1).toLowerCase();
  const CSS = `
  .pf { position: fixed; inset: 0; z-index: 80; display: grid; justify-items: center; align-items: start; overflow-y: auto; overscroll-behavior: contain; background: rgb(6 10 20 / .82); outline: none;
        padding: max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px)); }
  .pf-box { margin: auto; width: min(560px, 100%); box-sizing: border-box; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: clamp(14px, 3vw, 24px); display: grid; gap: 16px; font: 500 17px/1.35 var(--f-name); color: var(--ink); }
  .pf-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; } .pf h2 { margin: 0; font: 700 28px/1 var(--f-name); } .pf p { margin: 0; }
  .pf-have { display: flex; align-items: baseline; gap: 10px; } .pf-have b { font: 700 52px/1 var(--f-num); color: var(--ball); } .pf-have span { font-size: 20px; }
  .pf-bar { height: 10px; border-radius: 5px; background: var(--panel-2); overflow: hidden; display: flex; } .pf-bar i { display: block; height: 100%; background: var(--ink); } .pf-bar i + i { background: var(--ball); }
  .pf .dim { color: var(--muted); font-size: 16px; }
  .pf-pro { display: flex; flex-wrap: wrap; gap: 10px; } .pf select, .pf input { flex: 1 1 180px; min-width: 0; min-height: 46px; box-sizing: border-box; font: 600 18px var(--f-name); color: var(--ink); background: var(--panel-2); border: 1px solid var(--line); border-radius: 6px; padding: 8px 12px; }
  .pf .btn { min-height: 46px; } .pf .btn[aria-pressed="true"] { border-color: var(--ball); color: var(--ball); }
  .pf-skills { display: grid; gap: 8px; } .pf-row { display: grid; grid-template-columns: minmax(82px, 1fr) minmax(40px, 1.2fr) 30px 46px 46px; gap: 10px; align-items: center; }
  .pf-row b { font: 600 18px/1.1 var(--f-name); } .pf-row b small { display: block; font: 500 14px/1.2 var(--f-name); color: var(--muted); } .pf-row .n { font: 600 18px var(--f-num); text-align: right; }
  .pf-row .btn { min-width: 46px; padding: 0; display: grid; place-content: center; justify-items: center; font: 700 22px/1 var(--f-num); } .pf-row .btn small { font: 600 13px/1 var(--f-name); letter-spacing: 0; text-transform: none; }
  .pf-acc { border-top: 1px solid var(--line); padding-top: 16px; display: grid; gap: 10px; } .pf-acc form { display: grid; gap: 10px; } .pf-acc .line { display: flex; flex-wrap: wrap; gap: 10px; }
  .pf .err { color: #ff8a7a; min-height: 1.3em; } .pf :focus-visible { outline: 2px solid var(--ball); outline-offset: 2px; }
  .pf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (max-width: 480px) { .pf-row { grid-template-columns: minmax(74px, 1fr) minmax(24px, .8fr) 26px 46px 46px; gap: 8px; } .pf-row b small { display: none; } }
  #resultPts { justify-content: center; min-height: 44px; } .result-xp { margin: 0; font: 600 20px/1.3 var(--f-name); color: var(--ball); }`;
  const style = el("style"); style.textContent = CSS; document.head.appendChild(style);

  let cur = null;
  const pro = id => root.ROSTER.find(p => p.id === id);

  function skills(box, say) {
    const Pr = root.Profile, id = cur.id; box.textContent = "";
    for (const s of root.SKILLS) {
      const v = Pr.value(id, s.id), n = Pr.plus(id)[s.id] || 0, why = Pr.why(id, s.id), price = Pr.cost(v + 1), row = el("div", "pf-row"), name = el("b", "", s.name), bar = el("div", "pf-bar"), a = el("i"), b = el("i");
      name.append(el("small", "", s.what)); a.style.width = (v - n) * 5 + "%"; b.style.width = n * 5 + "%"; bar.append(a, b); bar.setAttribute("aria-hidden", "true");
      const change = (fn, key) => { fn(id, s.id); render(); say.textContent = `${s.name} ${Pr.value(id, s.id)}. ${pts(Pr.free())} left.`; const again = cur.box.querySelector(`[data-k="${key}"]`), other = cur.box.querySelector(`[data-k="${s.id}${key.endsWith("+") ? "-" : "+"}"]`); (again && !again.disabled ? again : other).focus(); };
      const minus = button("−", "btn", () => change(Pr.take, s.id + "-"), `${s.name}: take one back`), plus = button("+", "btn primary", () => change(Pr.add, s.id + "+"), `${s.name}: one better for ${pts(price)}`);
      minus.dataset.k = s.id + "-"; plus.dataset.k = s.id + "+"; minus.disabled = !n; plus.disabled = !!why; if (price > 1 && why !== "top" && why !== "full") plus.append(el("small", "", price + " pts"));
      row.append(name, bar, el("span", "n", String(v)), minus, plus); box.append(row);
    }
  }

  function account(box) {
    const A = root.Account, Pr = root.Profile; box.textContent = "";
    const nick = el("input"); nick.type = "text"; nick.maxLength = 14; nick.value = Pr.name(); nick.placeholder = "Your nickname"; nick.setAttribute("aria-label", "Your nickname"); nick.autocomplete = "off"; nick.onchange = () => { nick.value = Pr.setName(nick.value); };
    box.append(nick);
    if (!A.on()) { box.append(el("p", "dim", Pr.keeps() ? "Saved in this browser, on this device." : "This browser keeps nothing: your points last until you close the page.")); return; }
    const err = el("p", "err"); err.setAttribute("role", "alert");
    const run = async fn => { const layer = cur, all = [...box.querySelectorAll("button, input")]; err.textContent = ""; all.forEach(b => (b.disabled = true)); let bad = ""; try { await fn(); } catch (e) { bad = e.message; } if (cur !== layer) return; if (bad) { all.forEach(b => (b.disabled = false)); err.textContent = bad; } else render(); };
    const field = (type, label, auto) => { const i = el("input"); i.type = type; i.placeholder = label; i.setAttribute("aria-label", label); i.autocomplete = auto; i.required = true; return i; };
    const line = (...n) => { const d = el("div", "line"); d.append(...n); return d; };
    if (A.email() && A.state() !== "again") {
      box.append(el("p", "", "Signed in as " + A.email()), el("p", "dim", A.state() === "waiting" ? "No connection. Your points are safe on this device." : "Your points are saved to your account."));
      if (!cur.leaving) box.append(line(button("Sign out", "btn", () => run(A.signOut)), button("Delete my account", "btn", () => { cur.leaving = true; render(); })));
      else {
        const f = el("form"), pw = field("password", "Your password", "current-password"), go = el("button", "btn", "Delete for good"); go.type = "submit"; f.append(el("p", "", "This deletes your account and all your points. It cannot be undone."), pw, line(go, button("Keep it", "btn", () => { cur.leaving = false; render(); })));
        f.onsubmit = e => { e.preventDefault(); run(async () => { await A.remove(pw.value); cur.leaving = false; }); }; box.append(f);
      }
    } else {
      const f = el("form"), mail = field("email", "E-mail", "username"), pw = field("password", cur.create ? "Password, 8 or more characters" : "Password", cur.create ? "new-password" : "current-password"), go = el("button", "btn primary", cur.create ? "Create account" : "Sign in"); go.type = "submit"; mail.value = A.email();
      f.append(el("p", "", cur.create ? "Create an account" : A.email() ? "Please sign in again" : "Sign in to keep your points on every device"), mail, pw, line(go, button(cur.create ? "I have an account" : "New here? Create one", "btn", () => { cur.create = !cur.create; render(); })));
      if (!cur.create) f.lastChild.append(button("Forgot password", "btn", () => (mail.reportValidity() ? run(async () => { await A.reset(mail.value.trim()); throw new Error("If this e-mail has an account, a reset link is on its way."); }) : 0)));
      f.onsubmit = e => { e.preventDefault(); run(() => (cur.create ? A.signUp : A.signIn)(mail.value.trim(), pw.value)); }; box.append(f);
      if (cur.create) box.append(el("p", "dim", "We keep your e-mail, nickname and points. Google stores them for us."));
    }
    box.append(err);
  }

  function render() {
    const c = cur, Pr = root.Profile, free = Pr.free(), st = Pr.stats(c.id), best = Pr.best() === c.id;
    c.have.textContent = free; c.word.textContent = free === 1 ? "point to spend" : "points to spend"; c.fill.style.width = Pr.toNext() / Pr.XP_PER_POINT * 100 + "%"; c.next.textContent = `${Pr.toNext()} of ${Pr.XP_PER_POINT} XP to your next point`;
    c.star.textContent = best ? "★ My best pro" : "☆ Make my best pro"; c.star.setAttribute("aria-pressed", String(best));
    c.stats.textContent = `${st.played} ${st.played === 1 ? "match" : "matches"}, ${st.won} won. ${st.steps} of ${Pr.MAX_PLUS} upgrades used.`;
    skills(c.skills, c.say); account(c.acc);
  }

  function open(id, onClose = null) {
    if (cur) close();
    const Pr = root.Profile, box = el("div", "pf-box"), layer = el("div", "pf"), head = el("div", "pf-head"), have = el("div", "pf-have"), bar = el("div", "pf-bar"), fill = el("i"), b = el("b"), word = el("span"), sel = el("select"), say = el("p", "pf-sr");
    layer.tabIndex = -1; layer.setAttribute("role", "dialog"); layer.setAttribute("aria-modal", "true"); layer.setAttribute("aria-label", "My points"); say.setAttribute("aria-live", "polite"); bar.append(el("i"), fill); bar.setAttribute("aria-hidden", "true");
    for (const P of root.ROSTER) { const o = el("option", "", nameOf(P)); o.value = P.id; sel.append(o); } sel.setAttribute("aria-label", "Pro to upgrade");
    cur = { id: pro(id) ? id : Pr.best() || root.ROSTER[0].id, layer, box, have: b, word, fill, next: el("p", "dim"), star: button("", "btn", () => { Pr.setBest(Pr.best() === cur.id ? "" : cur.id); render(); }), stats: el("p", "dim"), skills: el("div", "pf-skills"), acc: el("div", "pf-acc"), say, onClose, from: document.activeElement, create: false, leaving: false };
    sel.value = cur.id; sel.onchange = () => { cur.id = sel.value; render(); };
    const shut = button("✕ Close", "btn", close), pick = el("div", "pf-pro"); head.append(el("h2", "", "My points"), shut); have.append(b, word); pick.append(sel, cur.star);
    box.append(head, have, bar, cur.next, el("p", "", "Every point you play earns XP, won or lost. Upgrades don't count online."), pick, cur.stats, cur.skills, cur.acc, say); layer.append(box);
    layer.addEventListener("keydown", e => {               // the game and the locker room behind it never see these keys
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Tab") { const all = [...box.querySelectorAll("button, select, input")].filter(n => !n.disabled), a = document.activeElement; if (e.shiftKey ? a === all[0] || a === layer : a === all[all.length - 1]) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } }
      e.stopPropagation();
    });
    layer.onpointerdown = e => { if (e.target === layer) close(); };
    render(); document.body.appendChild(layer); layer.focus({ preventScroll: true });
    if (root.Account.email()) root.Account.sync().then(() => cur && cur.layer === layer && !box.contains(document.activeElement) && render(), () => {});
  }
  function close() {
    const c = cur; if (!c) return; cur = null; c.layer.remove();
    if (c.from && c.from.focus && document.contains(c.from)) c.from.focus({ preventScroll: true }); if (c.onClose) c.onClose(c.id);
  }

  /* The result screen: what this match gave you. */
  function result(line, gain) {
    line.hidden = !(gain && gain.xp); if (line.hidden) return;
    line.textContent = `+${gain.xp} XP` + (gain.points > 0 ? ` · ${pts(gain.points)} earned` : "");
  }
  const label = () => { const n = root.Profile.free(), who = root.Profile.name(); return (who ? who + " · " : "") + (n ? pts(n) + " to spend" : "My points"); };

  /* Signed in: every change goes to the account 3 s later, and once when the page opens or the connection comes back. */
  let timer = 0;
  const send = () => { if (root.Account.email()) root.Account.sync().catch(() => {}); };
  function autosave() { root.Profile.onChange(() => { clearTimeout(timer); timer = setTimeout(send, 3000); }); addEventListener("online", send); send(); }

  root.ProfileUI = { open, close, isOpen: () => !!cur, result, label, autosave };
})(window);
