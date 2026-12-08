# Receiver reaction hold — HQ-20261207-002.GP.3 (Serve Controller)
Base: origin/main 5700ba54b68853468d6c23f6d5d8fe8f1f663591. Written Dec 8, 2026, ~12:05 AM ET. Doc only for Part 1; no gameplay constant set.
The final hold value belongs to the GP manager / Ball Physicist (GP.4 owns sources). Everything below is a labelled input to that ruling.

## (a) Delay after serve contact before the returner starts moving — SOURCED

Answer: NOT null. Two on-court studies of expert/world-class returners measure exactly "time from the server's racket-ball contact to the
returner's first directional movement". They give 177 ms (trunk/arm/racket onset) and 187 ms (racket) / 266 ms (feet, seniors).
Which onset the game's "may start moving" maps to is a ruling, not a measurement (see "Which number" below).

| # | Source (fetched) | Exact quote | What was measured · population · conditions | Label |
|---|---|---|---|---|
| S1 | Navia, Avilés, Dicks et al. (2021) "The spatiotemporal control of expert tennis players when returning first serves: a perception-action perspective", J Sports Sci, doi 10.1080/02640414.2021.1976484. Accepted MS PDF: https://pure.port.ac.uk/ws/portalfiles/portal/42805036/Navia_et_al._2021.pdf (sha256 f73a0918…6193, text in evidence/sources/navia2021.txt) | "On average, tennis players moved towards the ball 177 ms after the server's stroke (i.e., trunk onset: Mdn = 176, SD = 42)." and "split-step (M = 5 ms, Mdn = 0, SD = 53). The average fly-time was 126 ms (Mdn = 123, SD = 50) before landing, first contacting with one foot (first foot landing, M = 131 ms, Mdn = 133, SD = 27) and then with the second foot (M = 156 ms, Mdn = 150, SD = 33)." | Trunk onset = "first observable movement of the trunk, arms or racquet, towards the actual ball trajectory", relative to server racket-ball contact. 12 male expert players (ITN 1-2; six ATP players), first-serve returns on hard court, video at 300 Hz, "mean service speed was 176 km/h (Mdn = 176, SD = 10)". Return stroke at 692 ms. | SOURCED |
| S2 | Mecheri, Laffaye, Triolet, Leroy, Dicks, Choukou, Benguigui (2019) "Relationship between split-step timing and leg stiffness in world-class tennis players when returning fast serves", J Sports Sci (accepted 4 Apr 2019). Accepted MS PDF: https://pure.port.ac.uk/ws/files/13666713/Mecheri_et_al._Accepted.pdf (sha256 43f9605e…8731, text in evidence/sources/mecheri.txt) | "Participants averaged a take-off time of 9 ms (± 36) and a landing time of 152 ms (±25) after server-racket ball contact." · "Participants averaged an initial racket movement of 187 ms (±22)." · "initial foot movement, showing significantly shorter time in seniors (266 ms ±43) than in juniors (311 ms ±33), but the significance fell outside of the conservative Holm-Bonferroni limits." | Experiment 1: world-class players (male and female ATP/WTA seniors and ITF juniors) returning serves of same-level players on court, two 100 Hz cameras. "Initial foot movement (or lateral step) was defined as the first frame when a directional movement of any of the player's feet toward the ball was observable." | SOURCED |
| S3 | Triolet, Benguigui, Le Runigo, Williams (2013) "Quantifying the nature of anticipation in professional tennis", J Sports Sci 31(8):820-830. https://pubmed.ncbi.nlm.nih.gov/23362917/ (abstract) | "We identified the transition between reaction (with 100% accuracy in the selection of where the ball is played on the court) and anticipation (with less than 100% accuracy) as being 140-160 ms after ball contact. Anticipation behaviours occurred on between 6.14% and 13.42% of the coded situations." | Video coding of professional matches, all strokes (not serve-only). Responses earlier than ~140-160 ms after contact are guesses (less than 100% accurate). | SOURCED (context) |
| S4 | Uzu, Shinya, Oda (2009) "A split-step shortens the time to perform a choice reaction step-and-reach movement in a simulated tennis task", J Sports Sci 27(12):1233-1240. https://pubmed.ncbi.nlm.nih.gov/19735035/ (abstract) | "The participants could reach the target earlier by taking a split-step (split: 764 +/- 106 ms, no-split: 868 +/- 63, P < 0.001)." · landing earlier than mean − SD of response time: "could not reach the target in 7.8% of the trials"; within mean ± SD: "quick and reliable (percentage of error: 0.8%) step." | Lab task, 10 male collegiate players, LED direction signal (not a served ball), time from signal to reaching a step board. The abstract does not give the reaction-onset component separately (it is only in a figure I could not read). | SOURCED (lab) |

Also seen but NOT used as a figure: Navia's "directional split-step" trials (10.2%) start moving at "M = -122 ms" (before contact = anticipation).

### Ruling (GP manager, Dec 8, 2026, 12:07 AM ET)
- Exactly one named constant: `RECEIVER_REACT_S` = 0.18 s from serve contact. SOURCED: Navia et al. 2021 (177 ms, S1 URL above)
  and Mecheri et al. 2019 (187 ms racket, S2 URL above); 0.18 s rounds the two "first directional move" figures.
- Split step does NOT shorten it. AI uses the later of the hold and its existing read. Scope: the receiver's translation only
  (moveBody input from keys, touch stick and AI), both seats, online, counted on the shared rally clock from serve contact.
- The module keeps holdS as a required parameter (no default, no fallback).

### Which number (candidates before the ruling)
- "First directional move of anything" (trunk/arm/racket): 177 ms (S1, 176 km/h first serves) and 187 ms (S2). They agree within ~10 ms.
- "Feet start translating sideways" (what moveBody models): 266 ms seniors / 311 ms juniors (S2, n.s. after Holm-Bonferroni).
- ESTIMATED (not a game number): all of these sit after the 140-160 ms reaction/anticipation boundary (S3), so they are reactions, not guesses.
- The game already has a separate AI read delay after a serve (index.html:3175-3176, GAME-DESIGN, existing): rand(0.05, 0.12) s − Reflexes reactionCut (0.006 × reflexes, src/skills/skills.js:60), floor 0.03 s; HARD Sinner rand(0.03, 0.07). That is shorter than every sourced onset above. The hold sits on top (movement = max of the two); I change neither.

## Does a timely split step shorten it?
- On-court onset after serve contact: no source I read compares split vs no split (every returner in S1/S2 splits). S1 found NO difference in trunk onset between directional and neutral splits; exact sentence (navia2021.txt lines 242-247, accepted MS): "Mixed-model analysis (random intercept and fixed slope, BIC = 3614.07, ICC = 0.11) did not reveal any differences in Trunk onset (i.e., actual movement towards the ball) between trials preceded by directional split-step (estimated marginal mean of Trunk onset = 182 ms) and neutral split-step (estimated marginal mean of Trunk onset = 176 ms), estimate = 5.47, F(1,350.79) = 0.57, p = 0.452." The manager's "p=0.45" is this p = 0.452 (SOURCED, verified in the text). S1 did find landing on the opposite foot first moves sooner: "Trunk onset = 170 ms" vs "190 ms" (same foot), p = 0.022.
- Lab (S4): a split step cuts total time to the target by 104 ms (868 − 764, arithmetic), and landing timing matters; the abstract attributes the gain to the lateral step, the authors' purpose (1) being "whether a split-step increases the velocity of the subsequent lateral step".
- ANSWER (and ruling): a split step does NOT shorten the hold. Reason: no on-court study varies split vs no split; the lab gain (S4) is mostly step speed, which the game already models as the split boost (index.html:2122-2123 boostMul 1.8 / 1.45 after landing; GAME-DESIGN, existing). So receiver-hold.js implements NO split shortening. If the ruling wants a landing-foot effect, S1's 20 ms is the only on-court figure, and the game has no landing-foot state.
- Split timing itself (SOURCED, S1/S2): take-off at contact (+5 / +9 ms), first-foot landing +131 / +152 ms — i.e. a well-timed split lands just before the onset. Shift must stay usable during the hold (moveBody keeps counting p.air down when input is zeroed).

## (b) Code points on 5700ba5
| Point | file:line | Quoted text (trimmed) | Hold applies? Why |
|---|---|---|---|
| Captured-serve contact | index.html:2613 | `if (mo.t >= E.contact && !(NETPLAY.on && i === 1)) { rally.serve = null; hitBall(i, true); }` | Not here: it calls hitBall; arm inside hitBall so both serve paths share it. |
| Routine-serve contact | index.html:2835 | `if (tt >= T && !(NETPLAY.on && i === 1)) { rally.serve = null; hitBall(i, true); }` | Same as above. |
| Contact bookkeeping (offline + server's device) | index.html:3166-3167 | `const o = 1 - i, op = pos[o];` / `op.contactT = clock; op.contactId++;` | YES: ARM here when isServe, recv = o, tContact = clock. Seat-agnostic (o is computed). |
| AI serve read | index.html:3175-3176 | `const read = HARD() ? (isServe ? rand(0.03, 0.07) ...` / `ai.at = clock + Math.max(0.03, read - BODY[o].reactionCut);` | YES, for serves: AI read becomes the later of the hold and the existing read (proposal step 6). Non-serve (rally) reads untouched. |
| Rally clock reset | index.html:3189 (startRally) | `clock = 0;` | YES: CLEAR here (each serve attempt, incl. 2nd serve and let retake via retakeServe 3336 → queueServe → startRally). |
| Receiver during routine/windup | index.html:3236 | `else { const u = userInput(); pos[0].precise = 1; moveBody(0, u[0], u[1], dt); }   // receiving: you can still move` | No: before contact. Ryan's order is "after serve contact". |
| Human keys/stick → body (seat 0 on each device) | index.html:3243, 3246 | `const ui = userInput(), ain = aiInput();` / `moveBody(0, ui[0], ui[1], dt);` | YES: zero ui while mayMove(hold, 0, clock) is false. |
| AI → body (seat 1 offline) | index.html:3247 (aiInput 2128-2135) | `if (!NETPLAY.on) moveBody(1, ain[0], ain[1], dt);` | YES: same check for seat 1. |
| Slide (Space / flick) | index.html:2081-2083, key 4043, gesture 4072 | `if (!rally \|\| rally.serve \|\| p.slide > 0 ...) return;` | YES: slide sets velocity directly and bypasses input; gate it. |
| Dash (Q / stick hold) | index.html:2107-2109, key 4041, stick 4131 | `if (!rally \|\| rally.serve \|\| p.air > 0 ...) return false;` | YES: same bypass; gate it. |
| Split step (Shift / double-tap) | index.html:2097-2101, key 4040, gesture 4072; grade 2115-2125 | `p.air = SPLIT_AIR - Math.min(since, SPLIT_AIR * 0.6);` | NO: a split during the hold is the real behaviour (S1/S2). moveBody(i,0,0,dt) still lands it. |
| Online receive (receiver's own device) | index.html:3918-3930 (netHit) | `const lead = Math.min(0.2, ...rtt / 2);` / `const op = pos[0]; op.contactT = clock; op.contactId++;` | YES: ARM here when m.serve, recv = 0 (local seat), tContact = clock - lead (the shot left his racket one-way delay ago). |
| Online remote body | index.html:3933-3950 (netTick) | `p.x += (tx - p.x) * k; ...` | NO: the remote body is driven by its own device, which applies its own hold; no new message needed. |
| src/net/net.js | 1-210 | transport only (`Net.host`, `Net.join`, `conn.send`) | NO: no game state; nothing to change. |

## Proposed integration for Controls Designer (GP.1) — NOT applied
Line numbers are 5700ba5.
1. index.html after line 276: `<script src="src/serve/control/receiver-hold.js?v=0.1.0"></script>`
2. index.html after line 2030 (beside the footwork constants `SPLIT_AIR`, `ai`):
```
const RECEIVER_REACT_S = 0.18;   // SOURCED: s from serve contact before the receiver may translate. Navia et al. 2021 177 ms https://pure.port.ac.uk/ws/portalfiles/portal/42805036/Navia_et_al._2021.pdf ; Mecheri et al. 2019 187 ms racket https://pure.port.ac.uk/ws/files/13666713/Mecheri_et_al._Accepted.pdf (GP manager ruling Dec 8 12:07 AM ET)
const recvHold = ReceiverHold.create();
```
3. hitBall, after 3167 `op.contactT = clock; op.contactId++;`: `if (isServe) ReceiverHold.arm(recvHold, o, clock, RECEIVER_REACT_S);`
4. netHit, after 3929 `const op = pos[0]; op.contactT = clock; op.contactId++;`: `if (m.serve) ReceiverHold.arm(recvHold, 0, clock - lead, RECEIVER_REACT_S);`
5. startRally, after 3189 `clock = 0;`: `ReceiverHold.clear(recvHold);`
6. hitBall 3176, AI read. Current: `ai.target = null; ai.at = clock + Math.max(0.03, read - BODY[o].reactionCut);   // AI reaction time (Reflexes)`
   Proposed: `ai.target = null; ai.at = isServe ? ReceiverHold.earliest(recvHold, o, clock + Math.max(0.03, read - BODY[o].reactionCut)) : clock + Math.max(0.03, read - BODY[o].reactionCut);   // serve: later of hold and read`
   This is the manager's `Math.max(contactClock + RECEIVER_REACT_S, clock + max(0.03, read - reactionCut))`: at 3176 `clock` is the contact clock (same instant 3167 stores as `op.contactT`), and arming in step 3 sets until = clock + RECEIVER_REACT_S before 3176. The `isServe ?` keeps rally reads byte-for-byte as today.
7. stepRally 3246-3247, translation from keys / touch stick / AI: `const k0 = ReceiverHold.mayMove(recvHold, 0, clock) ? 1 : 0, k1 = ReceiverHold.mayMove(recvHold, 1, clock) ? 1 : 0;` then `moveBody(0, ui[0] * k0, ui[1] * k0, dt);` and `if (!NETPLAY.on) moveBody(1, ain[0] * k1, ain[1] * k1, dt);` (scalars only; 0 new allocations). userInput() reads keys, else the touch stick (index.html:2138-2145), so both are covered by k0.
8. DECISION POINT FOR THE MANAGER — slide and dash: slide() 2083 and dash() 2109: `if (!ReceiverHold.mayMove(recvHold, i, clock)) return;` (dash: `return false;`).
   Why proposed: the ruling scopes the hold to translation via moveBody, but slide sets the velocity directly (`p.slideV = { x: dx / m * v0, y: dy / m * v0 };`, 2089; glide at 2044-2045) and dash raises speed caps inside moveBody (DASH.top/accel, 2042), so a receiver who slides or dashes could translate during the hold. Both already refuse during the serve routine (`!rally || rally.serve`), but after contact `rally.serve` is null. If the manager rules "moveBody input only", drop step 8.
Design note: zeroed input in moveBody means the held receiver brakes (B.brake) rather than coasting; if the ruling wants coasting, skip only the push-off branch — that is a moveBody change and Controls Designer's call.

## AI effect on serves — MEASURED from code (5700ba5)
- index.html:3175-3176, quoted: `const read = HARD() ? (isServe ? rand(0.03, 0.07) : rand(0.06, 0.12)) : isServe ? rand(0.05, 0.12) : rand(0.12, 0.26);` and `ai.at = clock + Math.max(0.03, read - BODY[o].reactionCut);`
- reactionCut = `0.006 * n("reflexes")` (src/skills/skills.js:60); skills run 1-20 (src/skills/skills.js:4, clamp 1..20 at :31), so reactionCut is 0.006-0.12 s. `read - reactionCut` can be negative (e.g. 0.03 - 0.12), but the `Math.max(0.03, ...)` floor keeps the delay at 0.03 s minimum. Existing serve delay range: 0.03 s to at most 0.12 s (normal max read 0.12 minus at least 0.006).
- Counted from contact: this runs inside hitBall, called at serve contact (2613, 2835), and `clock` there equals `op.contactT` (3167). It is released at 3242 `if (ai.at && clock >= ai.at)`.
- Step 6 result: max(contact + 0.18, contact + [0.03 … 0.12]) = contact + 0.18 s. So on every serve, HARD and normal, every Reflexes level, the AI's first move becomes exactly 0.18 s after contact (MEASURED, arithmetic from the code ranges). Rally (non-serve) reads unchanged: isServe false keeps today's line.
- Online: the AI branch is `} else if (!NETPLAY.on) {` (3174), so no AI online; the human receiver online is held by step 7 with the arm in step 4.
