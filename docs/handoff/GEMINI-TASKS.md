# Gemini: proposed task list

**This split is a proposal.** Ryan or Kyle may change it. Gemini's proposed strengths: film, image and video research (reading stills and clips), data records, portraits and outfit/colour research, and long-context review of the large HQ records. Claude's proposed strengths are in [CLAUDE-TASKS.md](CLAUDE-TASKS.md).

Read first: [STANDING-RULES.md](STANDING-RULES.md) (especially the labels MEASURED / SOURCED / ESTIMATED / GAME-DESIGN, left-handers, and visible desktop work), [WORKFLOW.md](WORKFLOW.md), [TASKS-OPEN.md](TASKS-OPEN.md). Times are ET. Status is as of Dec 1, 2026, about 11:59 PM ET.

**The 22 playable pros** (`ROSTER` ids): sinner, alcaraz, zverev, shelton, medvedev, cobolli, fils, tiafoe, de-minaur, jodar, djokovic, fritz, auger-aliassime, paul, lehecka, mensik, davidovich-fokina, nakashima, tien, federer, nadal, kyrgios. **Left-handers: Shelton, Tien, Nadal only.** Only five pros have measured body data (Sinner, Alcaraz, Shelton, Tien, Nadal). Measured speeds for all 22 are in [reference/BASELINE-speeds.json](reference/BASELINE-speeds.json).

**Rules that matter most for research work**
- Never invent a value. Unknown is `null` plus the reason and the searches tried.
- Every colour hex comes from a still you viewed (median of a 5x5 patch in the lit area; frame number and timestamp stated), never from a colour name.
- No source names any pro's favourite colour today: `favouriteColour.value = null` unless a page states it (then SOURCED with the URL).
- Stills stay local; keep only links and timestamps in files. Do not copy videos into the repository.
- Work on a visible desktop, one film at a time, time-boxed. Close what you open.
- Deliver data as files plus one combined report with a self-review (at least 3 red-team points) and confidence. Claude imports your files through generators that fail on a missing file, so a gap must be written as a gap, not filled.

## A. Gallery data (KYL-19, 002.D) - the critical path for the gallery

**[ ] G-01 `gallery.json` for the 22 pros.** Agent files: [player-scout](AGENTS/player-scout.md), [research-data-manager](AGENTS/research-data-manager.md). Contract: ORDERS-002.md section 2.2 (copy below in short).
- Where: `datasets/players/<id>/gallery.json` (local work: `work/HQ-20261201-002.RD.1/player-scout/gallery/<id>/gallery.json`). No git branch yet.
- Fields: `accent {hex, label SOURCED|GAP, from, kind, contrastOnPanel vs #0e1729}`, `favouriteColour {value, reason}`, `outfits {hard, clay, grass}`, `pose {id, variantOf, source, label}`, `stills[]`.
- Order: left-handers first (Shelton, Tien, Nadal: which hand holds racket, ball, wave, from a still), then Sinner and Alcaraz, then the rest. First five (Shelton, Tien, Nadal, Sinner, Alcaraz) **Dec 3, 6:00 PM**; the other 17 **Dec 4-5**. The Scout orders the Dec 3 desktop work: Wimbledon film-look (noon), gallery, then walk-on batch A1 (8 PM).
- Acceptance: hex only from a viewed still with frame number; garment order shirt first then the colour he repeats (headband, shoes, wristbands); Zverev and Tiafoe, Djokovic, Federer, Nadal, Kyrgios need a clip or `accent.label = GAP`; grass outfit = the Wimbledon dress-code rule page quoted once (SOURCED), coloured trim as a note; no clay clip means `clay.label = GAP` with the searches tried; one combined hand-in: 22 files plus one table (pro | accent hex | source | clay status | pose source) and a stills list.

**[ ] G-02 Clay/hard outfit film (002.D).** 15 pros' clay outfit is a copy of hard (Zverev, Medvedev, Cobolli, Fils, Tiafoe, de Minaur, Jodar, Fritz, Auger-Aliassime, Paul, Mensik, Davidovich Fokina, Nakashima, Tien, Kyrgios). Due **Dec 5**; five most-played pros first (Ryan's Decision 6). Sources only from clay clips on Roland-Garros (cleared) or Monte-Carlo, Madrid, Barcelona official channels (clearing per film). No substitute clip.

**[ ] G-03 Idle-pose stills (002.C).** Agent files: [match-film-analyst](AGENTS/match-film-analyst.md), player-scout, [stroke-motion-analyst](AGENTS/stroke-motion-analyst.md). Log `pro | clip id | timestamp | description | handedness check` whenever a between-points idle (towel, bounce, hands on hips, headband adjust, arms crossed, shrug) is visible; one per pro for Tien, Shelton, Nadal in batch 1 (say left/right explicitly), others opportunistically; cap 10 minutes per film. File: `work/HQ-20261129-007.RD.3/match-film-analyst/idle-pose-stills.csv`, delivered inside hand-in 2 (Dec 2, 6 PM). SMA adds a reference list of ready/idle stance frames from its stroke clips (Dec 3, no new measurement).

## B. Biomechanics and bodies

**[ ] G-04 Anatomy Lab deliverables (002.B/C/A).** Agent file: [anatomy-lab](AGENTS/anatomy-lab.md). (1) Joint ranges for shrug, crossed-arm shoulder adduction and internal rotation, elbow flexion, forearm pronation, each with the engine's `joints.json` value and a verdict (ready / too tight / too loose), a forward-kinematics check that crossed arms fit: **Dec 2, noon**. (2) Sourced pro sprint-speed benchmark, one page (URL, number, conditions, SOURCED; any factor GAME-DESIGN; or "not found" with searches): **Dec 2, 6 PM**. (3) Bone tables for the 17 pros without one (SKELETONS schema; height and weight SOURCED from ATP; ratios MEASURED where a frontal or side view exists, else ESTIMATED with the method named and the ESTIMATED-only pros listed; head-to-ankle within 3 %; unit test) plus head-to-body ratio and neck length per pro for the portrait: **Dec 4**. Claude (C-04, C-07) consumes these.

**[ ] G-05 Turn-around film reference (002.B).** Agent file: [motion-capture-analyst](AGENTS/motion-capture-analyst.md). Find 2-3 clips of a player turning on the spot (changeovers, walk-ons), extract hip/shoulder-line yaw per frame, state the yaw error (poor for yaw about the vertical axis from one camera: say so in numbers), report the median duration of a natural 180-degree turn (n stated). If the film cannot give it, write "cannot measure"; the turn duration stays GAME-DESIGN (0.8-1.0 s). Due **Dec 3**.

**[ ] G-06 Racket Spectator reviews.** Agent file: [racket-spectator](AGENTS/racket-spectator.md). The Alcaraz racket verdict was sent about Dec 1, 11:55 PM. Next: look at the Racket Coach's gallery renders (Sinner right-hander, Shelton left-hander): right hand? racket face plausible? tip not through the body? left-hander's racket in his left hand? Mark each pose pass or return with the frame you looked at. Due **Dec 3**, to the PM manager (one line to the RD manager).

## C. Walk-on data (KYL-17)

**[ ] G-07 US Open r5 and Wimbledon film-look.** Agent file: player-scout. Wimbledon film-look notes **Dec 3, noon** (stills and notes only; use the player clock readings, not seek times, for clip times). US Open `us-open.r5.json` re-issue **Dec 4, 10:00 AM**: still null `route.photoSpot.x`, `route.previous`, `light.rampTime`; three desktop captures needed (VDb1hkvZDc4 4:36-4:46 and 4:55-5:10 for `photoSpot.x`; VDb1hkvZDc4 2:46-2:50, K6_sgG4epZM 2:15-3:45 and XJ1rAalgfRY 0:50-1:25 for `route.previous` and the K6/XJ1 windows for `rampTime`, stop after about an hour). Open flag: end board reads "...RAZ" in frame 006 versus "JANNIK SINNER" in frame 045. Reword the two `bench.rotDeg` method strings before re-issue. Acceptance: 810 checks pass; `route.previous` fallback only as a last resort and labelled ESTIMATED low; `rampTime` stays held for Ryan.

**[ ] G-08 Walk-on player records.** Agent file: player-scout. Batch A1 (Shelton, Nadal, Auger-Aliassime) **Dec 3, 8:00 PM** (the RD manager reviews; RD.2 due 11:00 PM); A2 (Tien, Cobolli, Lehecka, Nakashima) **Dec 4, 3:00 PM**; B Dec 6, C Dec 7, D Dec 8 (each moved one day on Dec 1). The gallery file comes before B-D. A venue also needs the -y bench (a second bench) measured from film; `benchSide` per pair labelled from film (RD reported Alcaraz -y, Sinner +y).

## D. Match film and stroke data (KYL-10, KYL-13)

**[ ] G-09 Match Film Analyst.** Agent file: match-film-analyst. Volley batch 1 rows (Tien, Shelton, Nadal; 5 real volleys each, then the other 19) to the SMA by about **noon Dec 2**; lefties package and hand-in 2 **Dec 2, 6 PM** (`lefty-cell-status.md`, `slice-search-evidence.csv`, `clip-list-007.csv`; slice cells may end "not enough film" with a search-evidence file the RD manager spot-checks). Route cells with n < 20 say "not enough film". The second blind reader job is done (Events 101-102).

**[ ] G-10 Stroke Motion Analyst data.** Agent file: stroke-motion-analyst. Jodar +-3 label fixup (Dec 2 AM); lefty batch hand-in Dec 2, 6 PM; volley rows milestone Dec 2, 8 PM; idle-stance list Dec 3. The local commit `e57b2b8` on `57a4429` is Claude's to test and integrate (C-13). Open: Shelton identity for `shelton_fh_1` (clip HI0bvG0pw4w shows the same kit as `de-minaur_fh_2`; the Scout names the player; PS-4 before Dec 5).

**[ ] G-11 YOLO / MediaPipe questions (KYL-13).** Agent files: [research-data-manager](AGENTS/research-data-manager.md), anatomy-lab. The blind check favoured MediaPipe slightly (12 of 16 joints; suggestive only). Open questions: whether YOLO's elbow definition or the Lab's pick convention explains the 5.6 px bias; whether the second reader (Event 102) changes the plan; Phase 1 runs have not been re-scored. Produce a short evidence note only; do not change the pipeline.

## E. Long-context review and audit

**[ ] G-12 Records digest.** The HQ records are about 2.6 MB for Nov 18 - Dec 1 (walk-on 600 KB, serve rebuild 757 KB, YOLO 268 KB, shot routes 297 KB, ...). They are on Kyle's box and not on GitHub (WORKFLOW.md section 6). Read them and produce, per order, a digest of decisions, open questions and numbers with event ids, flagging anything that contradicts [TASKS-OPEN.md](TASKS-OPEN.md) or the AGENTS files. Known stamps issue: walk-on Event 36 about 15 minutes ahead of the clock.

**[ ] G-13 Stale-line audit.** Compare `agents/README.md`, `CLAUDE.md` ("Agent team", "Next task for Claude Code") and `agents/agents.json` against the HQ structure in AGENTS/ and list the lines that are stale (do not edit; Kyle's files need Ryan's OK).

**[ ] G-14 Usage and priorities sweep (proposed role "Usage & Efficiency Officer").** Check each agent's log top for a PRIORITIES list (at most 5 lines with times), list stale ones; read-only box hygiene (orphaned Chrome/Puppeteer, servers left on test ports; report who owns each by cwd, kill nothing). Information only.

## Hand-off format
Deliver files as a patch (WORKFLOW.md section 4) or as a folder with a README listing sha256 of each file. One combined report per round: result, evidence, gaps, confidence. Claude integrates; the executive pushes after Ryan approves.
