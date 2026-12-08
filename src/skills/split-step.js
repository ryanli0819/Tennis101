// =====================================================================
// SPLIT-STEP FIRST-STEP BONUS (HQ-20261207-002.GP.2, Ryan's order t222u: "+5 initial step").
// Owner: Skills & Progression Coach. Needs src/skills/skills.js loaded first (window.applySkills).
//
// WHAT "+5" MEANS: +5 Agility points of first-step acceleration, nothing else. One Agility point is the step
// applySkills already uses (+2.5% of the body's own accel); this file READS that step from applySkills, it never
// has a step of its own. So +5 here is exactly 5 × the point everywhere else in the game.
//   • ONLY the first push-off after a split-step landing that was timed within the GOOD window of the opponent's
//     contact. Brake, top speed, slide distance and every other stat are untouched.
//   • NO CAP: skills cap at 20 for the stored rating, but this bonus is added to the accel directly, so Alcaraz
//     (19) gets the full +5 (an effective 24 for that one push-off) and the stored rating and the 20 cap are
//     not touched (GP manager's decision). The bonus is a fixed amount of the body's base accel (no
//     compounding with skills): delta = 5 × step × accel-before-skills.
//   • MISTIME COST: a hop that lands 0.3 s or less from the opponent's contact but outside the GOOD window
//     (EARLY / LATE SPLIT in the game) makes the next push-off −5 points (the same size, the other way).
//     A hop further than 0.3 s from any contact is unrelated and does nothing (as gradeSplit already does).
//   • WINDOW: the push must start within WINDOW seconds of landing, else the bonus (or cost) is lost.
//   • One graded split per opponent contact (contactId), so spamming Shift cannot earn a second bonus.
//
// Per seat: one state object per player (makeState, once, at body creation). Nothing is allocated per frame,
// every call only reads its arguments and writes that state. No Date.now, no Math.random: the same inputs give
// the same output on every peer. Time t is the rally clock (`clock` in index.html), the same one gradeSplit uses.
// GAME-DESIGN numbers: WINDOW 0.30 s, PUSH 0.30 s, mistime −5. Ryan's: the +5.
// =====================================================================
(function () {
  const WINDOW = 0.30;       // s after landing in which the first push-off must start (GAME-DESIGN)
  const PUSH = 0.30;         // s the bonus (or cost) lasts once that push-off has started (GAME-DESIGN; ≈ the time to reach ~90% speed)
  const POINTS = 5;          // Ryan's +5; a mistimed hop costs the same amount (GAME-DESIGN)
  const RELATED = 0.3;       // s: a hop further than this from the contact is unrelated (same number as gradeSplit)
  const IDLE = 0, ARMED = 1, PUSHING = 2;
  const NONE = 0, ON_TIME = 1, EARLY = 2, LATE = 3;   // what land() returns

  let STEP = 0;              // fractional accel per Agility point, read from applySkills at init

  function need(ok, msg) { if (!ok) throw new Error("SplitStep: " + msg); }
  const num = v => typeof v === "number" && Number.isFinite(v);

  // Read the per-point agility step out of applySkills itself (never a copy of its number).
  function init(applySkills) {
    need(typeof applySkills === "function", "init needs applySkills");
    const body = { top: 1, accel: 1, brake: 1, drain: 1 };
    const a = applySkills(body, { agility: 11 }).accel, b = applySkills(body, { agility: 10 }).accel;
    STEP = a - b;
    need(num(STEP) && STEP > 0, "applySkills gave no positive agility step");
    return STEP;
  }

  // One per player, made once. Plain numbers only.
  function makeState() {
    return { mode: IDLE, landT: 0, pushT: 0, gradedFor: -1, mod: 0, delta: 0 };
  }

  // Bind a player's body: accel = BODY[i].accel (body + Agility skill, from applySkills), agility = their rating.
  // delta = POINTS steps of the body's accel BEFORE skills, so +5 is the same size at any rating and any cap.
  function bind(st, accel, agility) {
    need(STEP > 0, "init(applySkills) first");
    need(num(accel) && accel > 0, "bind: bad accel " + accel);
    need(num(agility) && agility >= 1 && agility <= 20, "bind: bad agility " + agility);
    const accel0 = accel / (1 + STEP * (agility - 10));     // the body's accel with Agility 10
    st.delta = POINTS * STEP * accel0;
    st.mode = IDLE; st.mod = 0; st.gradedFor = -1;
    return st;
  }

  function reset(st) { st.mode = IDLE; st.mod = 0; st.gradedFor = -1; return st; }

  // Call when the hop lands (gradeSplit's spot): t = rally time now, contactT/contactId = the opponent's last
  // contact, good = BODY[i].splitGood. Returns NONE / ON_TIME / EARLY / LATE and arms the window.
  function land(st, t, contactT, contactId, good) {
    need(st.delta > 0, "land: state not bound");
    need(num(t) && num(contactT) && num(good) && good > 0 && good < RELATED, "land: bad time or window");
    need(Number.isInteger(contactId), "land: bad contactId");
    if (st.gradedFor === contactId) return NONE;          // one graded split per opponent contact
    const d = t - contactT;
    if (Math.abs(d) > RELATED) return NONE;               // hop unrelated to this shot
    st.gradedFor = contactId;
    st.landT = t; st.mode = ARMED;
    if (Math.abs(d) <= good) { st.mod = st.delta; return ON_TIME; }
    st.mod = -st.delta;
    return d < 0 ? EARLY : LATE;
  }

  // Call each frame the body pushes off (the accel branch of moveBody, not braking). Returns the accel to use:
  // accel + the bonus (or cost) during the first push-off, accel unchanged otherwise.
  function push(st, t, accel) {
    need(num(t) && num(accel), "push: bad time or accel");
    if (st.mode === ARMED) {
      if (t - st.landT > WINDOW) { st.mode = IDLE; st.mod = 0; return accel; }   // window over, nothing happens
      st.mode = PUSHING; st.pushT = t;
    }
    if (st.mode === PUSHING) {
      if (t - st.pushT < PUSH) return accel + st.mod;
      st.mode = IDLE; st.mod = 0;                         // consumed: only the first push-off
    }
    return accel;
  }

  const SplitStep = { init, makeState, bind, reset, land, push, WINDOW, PUSH, POINTS, RELATED,
                      NONE, ON_TIME, EARLY, LATE, get STEP() { return STEP; } };
  if (typeof window !== "undefined") { window.SplitStep = SplitStep; init(window.applySkills); }   // page: skills.js must load first, else this throws
  if (typeof module !== "undefined" && module.exports) module.exports = SplitStep;
})();
