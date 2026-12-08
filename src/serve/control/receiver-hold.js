/* RECEIVER REACTION HOLD (Serve Controller, HQ-20261207-002.GP.3; Ryan t222u: "the player receiving serve needs time to react").
   After serve contact the receiver (human or computer, either seat, online on his own device) may not start a new
   directional TRANSLATION until holdS seconds have passed (rally clock, from serve contact). GP manager ruling, Dec 8,
   12:07 AM ET: RECEIVER_REACT_S, one named constant that lives in index.html (SOURCED, Navia et al. 2021 177 ms,
   Mecheri et al. 2019 187 ms racket). This module keeps holdS as a required parameter: no default, no fallback.
   - arm(state, recvSeat, tContact, holdS): at serve contact (a 1st serve, a 2nd serve, a serve after a let all re-arm).
   - mayMove(state, seat, t): the one check both the key/stick path and the AI path call before moveBody; pure read.
   - earliest(state, seat, tRead): the later of tRead and the end of the hold when seat is the held receiver, else tRead
     (AI: the later of the hold and its existing read).
   - clear(state): at the start of every serve attempt (startRally resets the rally clock to 0, so an old hold must go).
   Seat-agnostic: the receiving seat is an argument, never assumed. No split-step shortening: no source read shows a split
   step moving the on-court movement onset after serve contact (see the hand-in), so none is implemented.
   0 per-frame allocations: create() makes the one state object up front; arm/mayMove/earliest/clear only read and write numbers. */
(function (root) {
  function create() { return { armed: false, recv: -1, until: 0 }; }
  function arm(s, recvSeat, tContact, holdS) {
    if (recvSeat !== 0 && recvSeat !== 1) throw new RangeError("receiver seat must be 0 or 1, got " + recvSeat);
    if (!Number.isFinite(tContact)) throw new RangeError("serve contact time must be a finite number, got " + tContact);
    if (!Number.isFinite(holdS) || holdS < 0) throw new RangeError("hold must be a finite number of seconds >= 0, got " + holdS);
    s.armed = true; s.recv = recvSeat; s.until = tContact + holdS;
  }
  function mayMove(s, seat, t) { return !(s.armed && seat === s.recv && t < s.until); }
  function earliest(s, seat, tRead) { return s.armed && seat === s.recv && s.until > tRead ? s.until : tRead; }
  function clear(s) { s.armed = false; s.recv = -1; s.until = 0; }
  const api = { create, arm, mayMove, earliest, clear };
  root.ReceiverHold = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
