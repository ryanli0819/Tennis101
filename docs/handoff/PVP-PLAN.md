> **Copy for the handoff pack.** Source: Kyle's executor, `/workspace/out/pvp-plan/PLAN.md` on Kyle's box (sha256 of the original `0a191cc4a973d7f36766285463cfbbb8de3fa52ba88c613a2c825827b49f857a`). Unchanged below this line. Planning only; no PvP code exists. One correction from the later order set: the playable roster at runtime is 22 pros, not the 2-entry literal this plan mentions in section 0 (see ORDERS-002.md section 0.1).

# Tennis101 — online PvP (singles) and doubles: plan

Author: executor for Kyle (Tennis101 HQ). Date: Tue Dec 1, 2026 (ET). **Planning only: no code changed, nothing pushed.**
Code read: `origin/main` @ `8c48d4b` (extracted read-only to `/workspace/out/pvp-plan/main/`). Line refs below are `index.html` at that commit unless a path is given.
Labels: **MEASURED** (read/counted in the code this run), **SOURCED** (public page opened this run, URL given), **ESTIMATED** (my reasoning, not measured), **GAME-DESIGN** (a choice for Ryan/HQ, not a fact).

---

## 0. What the code is today (the facts the plan stands on)

| Fact | Where | Label |
|---|---|---|
| The match is hard-wired to **two bodies**: slot 0 = the human (near court), slot 1 = the computer (far court). `PLAYERS`, `pos`, `BODY`, `swing`, `S.points`, `S.server` are all 2-long. | `choosePlayers` 280-286 (`PLAYERS.splice(0, 2, …)`), `pos` 1818, `S` 296-300 | MEASURED |
| Slot 0 / slot 1 is assumed in **81 lines** (regex `pos[0]`, `S.server === 0`, `i === 0`, `[0, 1]`, `1 - hitter`, `aiInput`, `userInput` …; rough count, includes draw/HUD code). Examples: `userInput()` reads only the keyboard for slot 0 (1916); `aiInput()` reads only `pos[1]` (1906); `const ai` is one global (1826); `hitBall` uses `i === 0` for slice/route pick (2684, 2696); aim exists only for `server === 0` (2423, 2446, 2454, 2759); camera is bound to `pos[0]` (426-433, 443). | grep | MEASURED |
| **The playable ROSTER on main has 2 entries (Sinner, Alcaraz).** `choosePlayers` picks the opponent as "the first roster entry that is not you" (281). Handedness/serve data exist for 22 pros (`src/players/handedness.js`, `src/serve/motion/roster-serves.js`) but the roster the locker room shows is `window.ROSTER` (`src/start/flow.js:106`). | 232-250, 281 | MEASURED (node count of `id:` inside the `ROSTER` literal) |
| **Humans only steer; every hit is automatic.** A body hits when the ball is inside its reach: `if (d <= reach && (u >= 0.95 || passing)) return hitBall(sh.recv, false)` (2806), volleys at 2784. There is no swing button or timing. So a human's *entire* input is: move vector (WASD / stick, 1916), split-step (Shift → `splitStep(0)`), slide (Space → `slide(0)`), slice (E held / armed, 2684), a route pick (left / center / right / clear, only while the pick window is open, 3203), and serve aim `{x,y}` (`aim`, 2403). | | MEASURED |
| **A shot is a one-time plan, then pure arithmetic.** `planShot` (2512-2562) returns a plan (`from, bounce, end, t1, t2, arc, curve, kick …`); `stepRally` then sets `ball.x/y/z` only from `sh.t` (2774-2781, 2799-2803). So the ball never needs per-frame syncing: send the plan once per contact. | | MEASURED |
| `frame()` runs the sim at **render rate with a variable step**: `dt = clamp((now-last)/1000, 0, 0.05)` (2904); `moveBody` is Euler integration with that dt (1829-1870); hit detection is sampled once per frame (`passing`, 2805). | | MEASURED |
| **Randomness is unseeded `Math.random`** on 17 lines of `index.html` (planServe 2393, 2412, 2426, 2429, 2438; AI aim 2449; planShot 2508, 2524-2529; routes 2621; slice choice 2684, 2701, 2705, 2714; coin toss 3170) plus `src/ball/routes.js:150`. Faults, lets, aces, OUT calls and landing scatter are all **rolled** (an OUT is a probability, not a geometry test: `planShot` 2527-2531, `sampleLanding` routes.js:166-171). | | MEASURED |
| The sim holds **closures**: `after(sec, fn)` pushes functions into `timers` (2384-2388; used 2839, 2850), so the state cannot be serialized or rolled back as plain data. | | MEASURED |
| The serve is **animation-driven game logic**: the ball follows the captured pose each frame and contact fires from inside `stepMotion` (`hitBall(i, true)` at the contact event, 2363, routine serve 2479). Animation uses `performance.now()` too (`src/animation/run-cycle.js:161`). | | MEASURED |
| Singles geometry is baked in: serve box uses `COURT.SGL` (2398), serve stance (2461), `ShotRoutes` has its **own** `COURT` copy and `XMAX = SGL - 0.05` (`routes.js:11, 159, 169`), OUT landings use `±(4.25..5.0)` (2531; `routes.js:166`) — which would be **in** a doubles court (DBL = 5.485, 423). | | MEASURED |
| Per paint, `frame()` already allocates an `items` array of closures (2921-2930). That is existing behaviour; the constraint is not to add to it on the single-player path. | | MEASURED |
| Tests extract functions from `index.html` into a `vm` sandbox (baseline 96/93/3 on main; one failure is `clamp` missing from the sandbox). New game logic is easiest to test if it lives in a `src/` module. | tests/, Kyle's baseline | SOURCED (team record), not re-run here |

Two consequences drive everything below:
1. Because hits are automatic and shots are plans, **input traffic is tiny and ball sync is one event per contact**. That makes host-authoritative cheap.
2. Because the sim is variable-step, unseeded, closure-driven and entangled with animation, **lockstep / rollback would mean rewriting the single-player path** — which the "no added lag, no new per-frame allocation on main" rule forbids.

---

## 1. Networking options (static host, no server of ours)

GitHub Pages serves only static files over HTTPS. Anything that moves data between two browsers needs a third-party broker.

### Option A — WebRTC data channels, peer-to-peer, room code via public signalling (e.g. Trystero)
- **How:** Trystero does signalling over public Nostr/MQTT/BitTorrent relays; the room code is the topic; after the handshake all traffic is browser-to-browser; Nostr default 5 relays, MQTT 4, BitTorrent 3; it says public relays are for dev/demos/lightweight apps and that **signalling does not replace TURN** behind restrictive firewalls. SOURCED: https://trystero.dev/docs/signaling-strategies/ and https://trystero.dev/guides/webrtc-without-signaling-server/ (opened this run).
- **Cost:** $0 (public relays, public STUN). ESTIMATED: no bill, but no SLA either.
- **Latency:** direct path, lowest possible. ESTIMATED: ≈ one-way internet latency, no extra hop. Not measured for Ryan's players.
- **NAT failure:** two browsers behind consumer NATs sometimes cannot connect directly without a relay (TURN). Published figures: **17.7%** of connected peer-to-peer calls used a TURN relay (Hancke/appear.in, 10M records, Chrome only, calls that connected, 2017); **22%** of conferences needed some relay and a **12%** overall session failure rate, 85% of failures from NAT/firewall traversal (callstats.io, Jan 2015–Feb 2016); both SOURCED: https://medium.com/@fippo/what-kind-of-turn-server-is-being-used-d67dbfc2ff5d and https://webrtchacks.com/usage-stats/. A write-up of the three numbers notes no comparable measurement has been published since (https://www.lumnd.com/insights/webrtc-turn-relay-percentage/). **For Ryan's players: ESTIMATED roughly 1 pair in 5 cannot connect with STUN only; not measured, and the data is 9-11 years old.**
- **Adding TURN fixes it, but TURN needs credentials, and credentials need a tiny server** (a Worker that mints short-lived tokens). Cloudflare TURN: $0.05/GB egress, **first 1,000 GB/month free** (shared with SFU), STUN `stun.cloudflare.com` free. SOURCED: https://developers.cloudflare.com/realtime/turn/faq/ and https://developers.cloudflare.com/realtime/sfu/platform/pricing/. Traffic here is small (see §5): ESTIMATED ≈ 5 KB/s per player ≈ 18 MB/player-hour, so 1,000 GB ≈ 55,000 player-hours — even if every game were relayed.
- **Other cons:** public relay reliability is outside our control; mobile Safari/cellular WebRTC quirks (ESTIMATED risk, untested); the **host tab must stay in the foreground** (browsers throttle timers/rAF in background tabs; see §5).

### Option B — WebSocket relay on a hosted service (e.g. Cloudflare Worker + Durable Object per room)
- **How:** every client opens `wss://` to our relay; a Durable Object per room code forwards messages. The authoritative sim still runs in the host's browser (the relay is a dumb pipe plus room membership).
- **Cost (SOURCED, https://developers.cloudflare.com/durable-objects/platform/pricing/):** Workers Free plan allows only SQLite-backed Durable Objects, **100,000 requests/day** and **13,000 GB-s/day** duration; opening a WebSocket counts as a request; incoming WS messages are billed at **20:1**; outgoing messages and pings are free; hibernation avoids duration charges; free-tier overage means operations "fail with an error"; paid is $0.15 per million requests beyond the included amount (base plan price not re-checked).
  ESTIMATED load: 1v1 ≈ (guest inputs 15/s + host snapshots 20/s) = 35 msg/s incoming → 1.75 billed req/s ≈ 6,300/hour → **≈ 16 room-hours/day free**. Doubles (3 guests × 15 + 20 = 65/s) ≈ 11,700/hour → **≈ 8 room-hours/day free**. Beyond that, paid, but pennies (ESTIMATED).
- **Pros:** no NAT problem (one path, works behind almost everything), simple rooms and reconnect, one code path to test.
- **Cons:** needs **one hosted piece and a Cloudflare account** (our box has no GitHub or Cloudflare credentials; deployment must be done by Ryan or via a connected account); adds a hop (ESTIMATED +10–60 ms vs a direct path; unmeasured); WebSockets are TCP, so a lost packet stalls later ones (head-of-line blocking) — mitigated by dropping stale snapshots on the client (apply only the newest).

### Option C — hybrid (what I recommend)
1. Build the netcode against a tiny **`Transport` interface** (`open(room)`, `send(reliable|unreliable, bytes)`, `onmessage`, `onclose`). The game never knows which pipe it is on.
2. **Ship Phase 2 on Option A (Trystero, no infrastructure)** so Ryan can play a friend within days and we can **measure** connection success and RTT with real people.
3. If measured failures matter (or before any public release), add **one small Cloudflare Worker**: either the relay transport (Option B) or just TURN-credential minting for Option A. That is the only server we would ever own, and it is optional until measured.

Rejected: a self-run server (violates "static host, no server"), PeerJS Cloud (public broker; I did not verify its current terms/SLA this run), free public TURN lists (unverified terms and reliability).

---

## 2. Sync model

### What is deterministic, what is not (MEASURED, §0)
- **Not deterministic:** 17 `Math.random` lines; variable `dt` (2904); per-frame hit sampling (2805); `performance.now()` in animation (`run-cycle.js:161`); the serve's contact is triggered from inside animation code; `Math.sin/cos/exp/hypot/log` are used in ball flight and landing sampling (2776, `routes.js:150-153`) and ECMAScript only requires these to be *approximately* right, so results can differ between browser engines (from my knowledge of ECMA-262, not re-fetched this run: **verify before relying**).
- **Deterministic enough:** ball flight given a plan (pure function of `sh.t`); captured serve motion given (player id, serve number); `moveBody` given the same inputs and the same `dt` sequence.

### Option 1 — deterministic lockstep (or rollback): **rejected**
Would need: fixed-step sim decoupled from render, a seeded PRNG replacing every `Math.random`, bit-identical math across engines, animation made side-effect-free (the serve ball is driven by pose), and the closure timers (`after`) replaced by serializable events. That is a rewrite of the core loop and the serve system and it would touch the single-player path (risk to the p95/allocation bar, and to the 96-test baseline). ESTIMATED 4–8 weeks and no gameplay gain for a game with 2-4 players and a 0.4–0.9 s ball flight.

### Option 2 — host-authoritative, event + snapshot: **chosen**
One player's browser (the host) runs the existing sim and is the only place that calls `planServe`, `planShot`, `awardPoint`, `Math.random`. Everyone else is a **view** plus input.

Messages (ESTIMATED sizes, binary-packed):

| Dir | Message | Contents | Rate / size |
|---|---|---|---|
| client → host | `INPUT` | seq, move x/y (int8), flags (split, slide, slice-held) | on change + 10 Hz keep-alive ≈ 8 B |
| client → host | `PICK` | window id, `left/center/right/clear` | on press, 4 B |
| client → host | `AIM` | server's `{x,y}` (replaces local `aim`, 2403) | ≤ 15 Hz while serving, 6 B |
| host → client | `SNAP` | tick, last-acked input seq, per body: x, y, vx, vy, stamina, air, slide, swing (int16) | 20 Hz, ≈ 30 B per body |
| host → client (reliable) | `SERVE_START` | server seat, serve number | per serve |
| host → client (reliable) | `SHOT` | the `planShot` plan (≈ 25 numbers) + hitter seat + clock + (for the receiving human) the route set | per contact, ≈ 0.5 KB |
| host → client (reliable) | `POINT` / `RETAKE` / `SCORE` | winner, call text key, `S` | per point |
| both (reliable) | lobby / ready / rematch / bye | small JSON | rare |

ESTIMATED: ≈ 1-2 KB/s per direction for 1v1, ≈ 2-4 KB/s for doubles.
- **Ball:** clients run only the existing parametric flight from `SHOT`; on receipt set `sh.t` to the one-way latency estimate so the ball is where the host has it. Clients never call `hitBall`/`planShot`/`endPoint`. The contact check stays on the host (2806, 2784).
- **Own movement:** the client runs the same `moveBody` for its own seat immediately (no input lag), and blends toward the host's snapshot (exponential smoothing of position/velocity error, GAME-DESIGN, tune by feel) — no input-replay buffer needed in v1 because accel/brake are bounded (BODY accel ≈ 23 m/s², `bodyStats` 256-267).
- **Remote bodies:** render ~100 ms behind with interpolation between two snapshots (ESTIMATED; tune).
- **Serve animation:** clients start the same captured-serve clip on `SERVE_START`; the clip's contact event is replaced on clients by "wait for `SHOT`". Both messages travel the same path, so the windup and contact line up (ESTIMATED argument; verify in spike). Needs a hook where `stepMotion` calls `hitBall(i, true)`.
- **Route picks (the one latency-sensitive input):** window opens at the opponent's contact and closes at yours; `PICK` must reach the host before the hitter's contact. Late = existing default (centre route, "Nothing picked = the center route", 2631 comment, `defaultRoute`) — so no new rule, but at high RTT players will notice picks ignored. Measure the real window length per shot in the spike (the existing `routeStats` counters, 2637, are a start).
- **Fairness:** the host has 0 ms latency, the guest has RTT/2 on input. Honest cost of host-authoritative. Optional knob (GAME-DESIGN): in online mode only, delay the host's own input by half the measured RTT.
- **View mapping:** the camera and controls are hard-wired to "slot 0 = near" (426-433). The guest must see itself near, so the network edge applies a **180° court rotation** (x→−x, y→−y; keeps handedness) when converting host state to guest-local state, and swaps seat roles. Done in the net module, not inside drawing code, so the single-player path is untouched. Court is symmetric, so lines/serve boxes agree.

Online-mode rules that follow from authority (GAME-DESIGN): no pause (Esc opens menu without freezing; `setPaused` 3158 is disabled online), test keys `1`, `2`, `Z` (manualPoint/undo, 3222-3224) disabled online, `window.pos`/`window.startMatch` etc. are readable/writable from the browser console (1819, 3177) so this is a friends-game trust model (host can cheat; guest cannot award points).

---

## 3. Doubles specifics

**Seats, not "you and the computer".** Four seats: team 0 (near) = seat 0 (primary) + seat 2; team 1 (far) = seat 1 (primary) + seat 3. Seats 0/1 stay the existing indices, so `S.points[0|1]`, `S.games`, and every singles code path keep their meaning; seats 2/3 only exist in doubles.

| Topic | Today (MEASURED) | Doubles needs |
|---|---|---|
| Bodies | `pos`/`BODY`/`PLAYERS` length 2; `choosePlayers` 280 | length 4 when `cfg.doubles`; `choosePlayers` takes a seat list |
| Court width | `COURT.SGL` in serve box (2398), stance (2461), moveBody clamp ±8 (1860), `routes.js:11,159,169`, OUT landings 4.25–5.0 (2531, routes.js:166) | one per-match `COURT.WIDE` (= DBL in doubles) read everywhere those use SGL, set once at match start (no per-frame cost); `ShotRoutes` needs it passed in (it has its own `COURT` copy) |
| Who serves | `S.server` ∈ {0,1}, flips each game (`finishGame` 320-331, tiebreak 313) | `S.server` stays the *team*; add `S.serverSeat`. ITF order (from my knowledge of the Rules of Tennis, **not re-fetched this run — verify**): the team picks its first server each set, partners then alternate service games for the whole set; receivers pick who takes the deuce court for the set. Tiebreak: server order rotates, 2 points each after the first. |
| Who hits | `hitBall(sh.recv)` — one body (2806) | the receiving team's two bodies both test reach; the **closer one at the trigger frame hits**; tie → the body whose forehand side the ball is on (GAME-DESIGN). Exactly one `hitBall` per shot. Ball and `shot.recv` become team, plus `shot.recvSeat`. |
| Partner positioning | n/a (`startPositions` returns server + receiver only, 2487-2497) | start formation (GAME-DESIGN): server's partner at the net on the opposite half of the court from the receiver; receiver's partner at the net; both free to roam after the serve. No collisions exist in `moveBody`, bodies overlap freely (draw order is already y-sorted, 2937). |
| AI fill-in (empty seats) | one global `ai` (1826); `aiInput` only for `pos[1]` (1906); AI aims "away from where the opponent stands" using one opponent (2524) | per-seat controllers (`ai[seat]`); two AIs on one team need a **role split** (the one nearer `sh.end` goes for the ball after the reaction delay, 2766 logic; the other covers the net / centre); AI aim uses the open gap between two opponents. **AI is chosen in the lobby (host sets "AI partner" per empty seat); it is never a silent runtime substitute for a dropped human** (fits the "no fallbacks" rule). |
| Camera | locked to `pos[0]` (426-433, 443) | unchanged: each client's camera follows its *own* seat; broadcast view shows all four |
| Drawing/HUD | `[0,1]` loops: `drawShadows` 639, `items` 2921-2930, `renderScore` 375, `hudEls` 3099, `labelPlayers` 3107 | loops over seats; scoreboard rows show "SINNER / ALCARAZ" per team; two more stamina bars |
| Receiving stance flag | `i !== S.server` (2907) | `team(i) !== S.server` |
| Perf | 2 figures drawn per frame | 4 figures. ESTIMATED to cost more per frame; set a *doubles* budget separately by measuring (the single-player p95 bar still applies to singles unchanged) |

Out of scope for v1 (unless Ryan asks): ball hitting a partner, poach/switch calls, mixed doubles rules, lets by body contact.

---

## 4. Lobby / matchmaking UX

Static-page friendly: room code and link `https://ryanli0819.github.io/Tennis101/?room=ABCD`. No accounts, no public matchmaking in v1 (friends only; a public queue would need our own server — see §1).

1. **Welcome** (`src/start/flow.js`, 4 steps today, ends in `window.startMatch`, flow.js:7, 129) gets "PLAY ONLINE" → *Host a match* / *Join with code*.
2. **Host:** picks mode (Singles / Doubles) and the existing match options (best-of, tiebreak, court). The code is 4–5 characters from an unambiguous alphabet (no 0/O, 1/I) plus a shareable link. **Coin toss / first server is decided by the host** (it uses `Math.random`, 3170) and sent in `START`.
3. **Room screen:** seats shown as slots (2 for singles, 4 in two teams for doubles). Each human claims a seat, then picks a pro in the existing locker room (`Lockerroom.render({ roster, bodyStats, selected, onSelect })`); picks sync live; each presses **READY**; the host presses **START** when every claimed seat is ready. For doubles, the host can set any empty seat to **AI**.
4. **Pick rules**
   - **Left-handers: only Shelton, Tien, Nadal** — enforced by the existing sourced table (`HANDEDNESS`, `src/players/handedness.js`; `handed()` at 274 reads the table, throws on an unknown id). The lobby shows a handedness badge from that table. **Peers send only the pro `id`**, never `lefty`/height/skills; every client derives everything from its own roster/tables (matches `choosePlayers` → `dress` → `handed(P)`, 280-286).
   - **Same pro picked twice:** the lobby greys out a pro already taken in the room (first come first served) — default. Reason: `PLAYERS[i].last` is used as the label in calls (e.g. `WINNER — ${who}`, 2810) and the scoreboard; two identical names are ambiguous. Alternative (Decision 2): allow mirror matches with a seat tag (P1/P2/P3/P4).
   - **Roster size is the hard dependency:** with 2 playable pros on main, "no duplicates" allows only 2 humans total; doubles needs ≥ 4 pros in `ROSTER`.
5. **Walk-on (Ryan's t182u: "one for each player after we have chosen the player"):** after START, each client plays the seat walk-ons locally (cosmetic; start time from the `START` event; skip is local); the first serve is queued after everyone has finished or skipped (host waits ≤ N s). I have not read the walk-on code (it is not on main); this is only the hook point.
6. **Rematch:** after `S.over`, the result screen (`showResult` 3137) offers REMATCH → back to the room screen with the same seats, picks changeable, host re-tosses. (`startMatch` 3167 already takes everything; `S = freshState()` resets.)

Disconnects: see §5.

---

## 5. Latency, lag, rematch, disconnect

ESTIMATED traffic ≈ 2–4 KB/s: bandwidth is a non-issue; **latency, jitter and background tabs are the risks**.

- **Ball in flight is long** (flight `t1 = dist/speed` + bounce `t2`; a baseline-to-baseline drive ≈ 0.7–0.9 s, ESTIMATED from speeds 19–25+ m/s, 2539-2541), so 50–100 ms of delay is ≈ 5–15% of one shot — tolerable. The real exposures are the pick window (§2) and the "ball passes you for RTT/2 before the host's hit arrives" effect: the guest sees the ball overshoot by ≈ speed × RTT/2 (ESTIMATED ≈ 0.5–1 m at 100 ms RTT). Mitigation: blend the ball to the `SHOT.from` over ~100 ms; optional cosmetic swing prediction on the guest (start the swing when the predicted body reaches the ball; the host's `SHOT` confirms).
- **UI:** ping readout in the room and a "poor connection" banner (RTT > ~250 ms, GAME-DESIGN); a hard "connection lost" state after N seconds of silence.
- **Packets:** `INPUT`/`SNAP` unreliable (WebRTC `ordered:false, maxRetransmits:0`, a standard RTCDataChannel option), events reliable-ordered. Over the WebSocket relay everything is reliable, so clients drop stale snapshots by tick.
- **Time sync:** a ping-pong at join (and every few seconds) to estimate RTT and one-way delay; used to fast-forward `sh.t` and to schedule the shared start.
- **Host tab hidden:** `frame()` is driven by `requestAnimationFrame` (2901), which browsers stop in hidden tabs; the host's game would freeze for everyone. Plan: host sends a visible "host is away" state; guests show "waiting"; a `visibilitychange` handler on guests sends AWAY. In v1 this is documented behaviour ("keep the host tab open"), not engineered around. (The 0.05 s `dt` clamp already prevents a catch-up burst, 2904.)
- **Guest disconnects:** host freezes the sim ≤ 30 s (GAME-DESIGN) showing "waiting for reconnect"; the guest rejoining with the same room code and a per-seat token resumes (host sends full state: `S`, `SNAP`, current `SHOT`). Timeout → match ends, **no result recorded, no AI takeover** (no fallbacks). In doubles the host asks whether to continue 1-v-2 or end (decision per match, GAME-DESIGN).
- **Host disconnects:** match ends for everyone with a clear message; **no host migration in v1** (state is only in the host's sim; migration would need the full-state sync that reconnect already builds, so it is a later option).
- **Rematch:** as §4.6; the room persists until the host leaves.

---

## 6. Phases, code changes, risks, effort (all effort ESTIMATED, in focused working days)

### Phase 0 — "seats and controllers" refactor, no behaviour change (3–5 d)
- Replace the slot-0/slot-1 assumptions with a seat table: per-seat controller (`input` source for a human, AI for the computer), `team(seat)`, `local seat`. Make `userInput` / `aiInput` / `ai` / `routePick` / `aim` / `slice` per seat; make `S.server` a team and add `S.serverSeat` (singles: identical values).
- Keep `pos`, `PLAYERS`, `BODY` as arrays but sized by mode; single-player keeps length 2.
- **Gate (no exceptions):** the single-player path must show p95 within +1 ms of main and **zero new per-frame allocations** (per-seat controller lookups use preallocated arrays/function refs set at match start; no objects/closures created in `frame`/`stepRally`). Run the existing perf gate and heap/allocation check on main vs branch, singles-vs-AI, and the test suite (must stay at least at 96/93/3, ideally fix the `clamp` sandbox failure first).
- Risk: 81 touch points; the existing `vm` test harness copies functions out of `index.html` and is fragile (recent `clamp` failure). Mitigation: land the new code in `src/` modules, load via `<script>`.

### Phase 1 — local hotseat PvP, 2 humans, one device (2–3 d)
- Second key set (GAME-DESIGN; arrows are taken by aim/route pick, so e.g. IJKL + `;`/`'`/`.`); touch hotseat is not supported (one stick, 1 screen).
- Camera stays a near-side broadcast; P2 controls are screen-relative.
- Value: tests per-seat serve aim, slice, pick windows with two humans and gives Ryan the PvP *rules/feel* before any networking. Also the cheapest way to prove Phase 0.
- Risk: low. Pause/menus need a per-seat owner.

### Phase 2 — online 1v1 (10–15 d, ESTIMATED), after a 2-day spike
- **Spike (2 d):** two real browsers, Trystero transport, 2 bodies, snapshots only; measure connect success, RTT, pick-window timing; confirm the serve-clip start/contact alignment; decide Option A vs B/C with data.
- New `src/net/` (never loaded in single-player; **loaded on demand when "Play online" is chosen**, so the single-player path pays nothing): `transport.js` (interface + Trystero impl), `protocol.js` (binary messages), `host.js`, `client.js` (prediction/interpolation/view rotation), `lobby.js` (UI), and `net.test.mjs` with a loopback transport that injects delay/loss/duplication.
- Core-file changes (each behind a mode check evaluated at match start, not per frame): a hook where `stepMotion` calls `hitBall(i, true)` (client waits for `SHOT`); a way for the host to emit `SHOT`/`POINT`/`RETAKE` events (a callback invoked from `hitBall`/`endPoint`/`retakeServe` — one function-pointer call, no allocation in singles because the callback is a no-op set once); `StartFlow` online branch (`flow.js`); online-mode rules (§2).
- Risks: host-foreground requirement; ~1 in 5 pairs cannot connect without TURN (§1); fairness gap; late route picks at high RTT; Safari/mobile WebRTC.
- Add the Cloudflare Worker (relay or TURN-token) here if the spike data says so (+2–4 d).

### Phase 3 — doubles (local with AI partner first, then online) (12–18 d total, ESTIMATED)
- **3a local doubles, 1 human + 3 AI (8–12 d):** 4-body engine generalization from §3 (`COURT.WIDE`, hit arbitration, AI roles and aim, serve order, partner start formation, draw/HUD loops). This is also where the OUT geometry (`sampleLanding`) and the serve box get a doubles width.
- **3b online doubles (4–6 d):** 4 seats in the lobby, per-seat `INPUT`, 3 guests, per-seat view rotation (teams' near/far assignment), AI-seat option, drop handling for 4.
- Risks: biggest scope growth is in AI (role split) and in tuning (partners' reach overlap, auto-hit arbitration feel); render cost of 4 figures (measure; set a doubles budget).

**Total ≈ 30–45 working days ESTIMATED** (Phase 0 ≥ 3, 1 ≥ 2, 2 ≥ 12, 3 ≥ 12), each phase merged only after it passes HQ testing and the perf gate.

---

## 7. Constraints (how this plan keeps them)
- **No added lag on main:** online code lives in `src/net/`, loaded only when online mode is chosen; the single-player `frame()` path gains no loops, allocations or branches beyond mode checks resolved at match start (function refs set once). Phase 0 has an explicit p95 (+1 ms) and zero-allocation gate before anything else builds on it.
- **No fallbacks / no back-compat:** no silent AI takeover of a dropped human, no auto-switch between transports at runtime (the transport is chosen per room, and a failed connection says so), no legacy 2-slot code kept alongside seats after Phase 0 (the 2-slot code is *replaced*, not wrapped).
- **Never fabricate:** every number above is labelled; the NAT/TURN/pricing figures come from pages opened this run (URLs in §1); latency figures are ESTIMATED until the Phase 2 spike measures them; ITF doubles order of service and the Math-function note are from my own knowledge and flagged *verify*.
- **Not done in this task:** no code was run or changed; the p95/allocation gate, test suite, and walk-on code were not run/read.

---

## Decisions Ryan must make
1. **Infrastructure:** stay pure static (WebRTC peer-to-peer, $0, expect roughly 1 pair in 5 unable to connect until TURN is added — ESTIMATED from 2015–17 data), **or** approve one small Cloudflare Worker (free tier; needs your Cloudflare account) for a relay/TURN. *Recommended: start static, measure in the Phase 2 spike, add the Worker if failures show up or before a public release.*
2. **Roster and duplicate picks:** main has 2 playable pros. Do we (a) expand the roster to ≥ 4 pros and block duplicate picks (recommended), or (b) allow the same pro twice (mirror matches, seat tags)? Doubles cannot ship without one of these.
3. **Online rules and scope:** accept host-authoritative v1 with these trade-offs: host has a 0 ms edge, **no pause online**, host leaving ends the match (no host migration), dropped players are never replaced by AI automatically; and for doubles choose ITF-accurate serve/receive order (needs a choice UI) versus automatic order by seat.
