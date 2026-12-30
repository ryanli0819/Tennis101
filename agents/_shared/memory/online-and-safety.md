# Lane: online and safety

- Each device draws its own pro near, so the other world is turned round (x, y become −x, −y). Check a new object from both ends. Proof: "Opponents" in `docs/HOW-IT-WORKS.md`, `docs/play/ONLINE-PLAN.md`.
- The hitter's device decides a shot and sends it. A random choice made again on the other device splits the match in two. Proof: `netHit` in `index.html`.
- A new message type or shot field passes `NetGuard.clean`, or it is dropped. Proof: `src/net/guard.js`, `tests/net-guard.jsc.js`.
- Messages get lost and are sent again; a lost serve once froze the match. A new one must survive arriving late or twice. Proof: `src/net/net.js`, 2c43e1f.
- No slow motion in a match: game time is the same on both devices. Proof: `agents/pov-camera/LOG.md`.
- Bought skill steps count for you only and never online: pass the side to `getSkills(id, side)`. Proof: `src/skills/skills.js`, `tests/profile.jsc.js`.
- No key, link or button gives points; the test keys work only on this computer with `?test`. Proof: `TEST_KEYS` in `index.html`.
- A new server goes into the page's policy, inline `on…=` handlers do not run, and outside code needs a fingerprint. Proof: `tests/security.jsc.js`, `docs/play/SAFETY.md`.
- Everything read from storage or an account is cleaned before use. Proof: `Profile.clean` in `src/profile/profile.js`, `tests/profile.jsc.js`.
- The database rules in the console equal `docs/play/firestore.rules`; a sign-in that does not work is never shown. Proof: `docs/play/ACCOUNTS.md`, `tests/account.jsc.js`.
- Local servers answer only this computer: `--bind 127.0.0.1`. Proof: `docs/play/SAFETY.md`.
- The online referee must accept every shot the game itself can make. It refused honest balls into the net (their planned end and `t2` are never flown, so the speed after the bounce looked impossible) and stopped the match. When a shot gets a new field or a new short cut, run the game's own functions through `NetGuard.check` by the thousand. Proof: `tests/net-guard.jsc.js` (Dec 27: old guard refused 1399 of 4000).
- Check online changes by playing, not by reading: `tools/court/net-duel.js` lets two copies of the game play each other on one page, with a delay you choose, and reports refused shots, scores that drift apart and errors on either side.
