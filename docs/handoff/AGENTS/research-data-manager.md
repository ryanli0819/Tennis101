# Research & Data Manager (`research-data-manager`)

- **Role:** manager
- **Department:** Research & Data (RD)
- **Reports to:** kyle-executive
- **Leads:** `player-scout`, `anatomy-lab`, `motion-capture-analyst`, `stroke-motion-analyst`, `match-film-analyst`, `racket-spectator`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (data and research coordination: film, stills, gallery.json, bone tables). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `agents/_departments/rd/BRIEF.md` (department brief)

**Niche:** Runs the department that produces every real-world fact and measurement the game uses, and rejects anything that is not traceable.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section A3: A3. Research & Data Manager — leads the data for 002.B/C/D)
The text is written to the agent ("you"). Times are ET.

**In flight (records Dec 1, ET):** walk-on RD.2 (film pre-scan delivered; Batch A split: Shelton, Nadal, Auger-Aliassime Dec 3 11:00 PM; Tien, Cobolli, Lehecka, Nakashima Dec 4 6:00 PM; B Dec 5, C Dec 6, D Dec 7); US Open r5 (Scout draft built; captures needed; due Dec 4 10:00 AM); RD.4 second blind reader (Match Film Analyst, due Dec 3 noon); 007.PM.checks two film checks (Anatomy Lab, hand-in ≈ 1:00 AM Dec 2); volley batch 1 (Match Film Analyst, noon Dec 2 for the SMA 8 PM milestone); SMA commit on top of `57a4429` (3 takes restored, `fils_sl_1` 118→115, `kyrgios_sl_3` rejected); viewer clarity HQ-20261201-001.
**Finish / park first:** keep every dated item above. **Park** walk-on Batches B, C, D (Dec 5–7) one slot each behind the new data (priorities 1–3 below); one line in your log, tell Kyle which dates move (Kyle may overrule). Nothing else moves.

**PRIORITIES**
1. `gallery.json` (2.2) for the 22 playable pros: accent colour (SOURCED or GAP), pose proposal from sourced mannerism, outfit sources per court — **Dec 3, 6:00 PM ET** (ESTIMATED; Scout does the film reading).
2. Bone tables for the 17 pros missing one (Anatomy Lab) — Dec 4.
3. Clay/hard outfit film for the 15 copy-forward pros — Dec 5.
4. Sourced benchmark for pro movement speeds (for Ryan's k decision) — Dec 2.
5. Existing dated deliveries (above).

## Updates after ORDERS-002.md was written
- Dec 1, 11:50 PM ET (RD ACK to Kyle): order 002 accepted; six assignments sent with the efficiency preamble: Scout (D1), Lab (D2), Mocap (D3), SMA (D4), MFA (D5), Racket Spectator (D6).
- RD proposed and Kyle accepted: walk-on Batches B, C, D slide one day each (Dec 6, Dec 7, Dec 8); Batch A1 (Dec 3) and US Open r5 (Dec 4, 10 AM) stand; the pro sprint-speed benchmark goes to the Anatomy Lab (due Dec 2, 6 PM ET).
- Corrections RD made to stale order lines: the RD.4 second blind reader is delivered (Event 102), the Lab's two film checks are delivered (Events 105-106), the SMA commit is done (e57b2b8).
- Stroke data r5 (HQ-20261111-008.RD.1): Kyle ruled A = yes (published fils_bh_4 contact 1612 moves to 1621) and B = adopt rounding of half poses (odd frames at stride 2) as a rule for future frames, no change now. Local commit e57b2b8 on 57a4429; jodar label fixup pending; nothing pushed.
- RD.4 blind 20-point check (delivered Dec 1, 11:28 PM ET): against the Lab's frozen hand picks MediaPipe was closer in 12 of 16 scorable joints (median 4.6 px vs YOLO 7.9 px; sign test p about 0.08 two-sided: suggestive only). It does not show YOLO is less accurate overall. Record: records/2026-11-29/HQ-20261129-007-ORDER-yolo-body-chain.md.
- Dec 2 (records 002 Events 65-86): Scout mislabel check PASS (Event 65: kyrgios_rKhZQVPkM5w is a six-serve compilation, only the last ~15 s is Kyrgios; nakashima_dpHVCmdQzL4 shows a bald man, 25 MCA strokes wrong; fils_aiXpEnsGYOA CANNOT TELL, the Lab withdrew its "other players, not Fils" line). Mocap Analyst retired the Nakashima and Kyrgios records. No bone table depends on any of the three clips. Mensik top20.json patch NOT applied; the decision is Kyle's.
- Anchor: RD report Event 77 (Dec 2, about 5:10 AM): recommend 0.87 H, range 0.86-0.87 (MEASURED 21 stills of 12 pros, bridged to the ankle bone 0.857 of standing height / 0.868 of ATP height; Winter Fig 4.1 SOURCED 0.87; Medium confidence on direction, Low on per-pro size). Ryan chose 0.87 (9:34 AM). Event 85 (9:45 AM): the change is the constant NOSE_TO_ANKLE_H in src/body/skeleton.js, 0.90 to 0.87, k_new = k_old x 0.96667 for every pro; exact 22-pro table in work/HQ-20261201-002.RD.2/research-data-manager/anchor087/override_table_087.{md,json} (json sha256 e4461c9c...1ca7a1 as logged). RD reviews PM's patch against that table and reports the sha.
- Bone tables for 22 pros delivered and reviewed PASS: stage A (shelton, tien, nadal; sha256 d251c0ff...588381) and stage B (17 pros; sha256 1976fdd5...7845fc); main has only sinner and alcaraz. Open height conflicts: cobolli 183 vs 173, jodar 191 vs 188, davidovich-fokina 180 vs 183; bublik and cerundolo have no tables and are not playable.
- Sprint benchmark (Event 21): real ATP match peak about 5.92 +/- 0.19 m/s (top 10; Armstrong 2025, Hawk-Eye AO 2021-23). Game top speeds 6.38-7.63 m/s; with MOVE_PACE k 0.90 / 0.85 / 0.80 the range is 5.74-6.87 / 5.42-6.48 / 5.10-6.10. No adult straight-line top speed was found. The choice of k is Ryan's.
- Due dates still standing: PM weak-key swaps decided Dec 3 noon (RD will check); Scout gallery.json first five Dec 3 6 PM, other 17 Dec 4-5; walk-on batches A1 Dec 3 8 PM, A2 Dec 4 3 PM, B/C/D Dec 6/7/8; US Open r5 Dec 4 10 AM; clay film Dec 5. The Lab's Dec 3 anchor browser pass was STOOD DOWN (Event 79: Tien has no stills; Ryan has decided).

## Branches, commits and shas
RD holds no code branch. Order record: records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md (HQ copy on Kyle's box). origin branch `records/log` (193d6c4) holds the HQ records only up to Nov 11.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-003`, `HQ-20261111-003.RD.4`, `HQ-20261111-008`, `HQ-20261111-008.RD`, `HQ-20261111-008.RD.1`, `HQ-20261111-010`, `HQ-20261111-010.RD.1`, `HQ-20261111-011`, `HQ-20261111-011.RD.1`, `HQ-20261117-002.RD.1`, `HQ-20261118-001`, `HQ-20261118-001.RD`, `HQ-20261129-001.RD`, `HQ-20261129-002.RD`, `HQ-20261129-003.RD`, `HQ-20261129-005.RD`, `HQ-20261129-007.RD`, `HQ-20261129-007.RD.4`, `HQ-20261201-001.RD`, `HQ-20261201-002.RD`, `HQ-20261201-002.RD.1`, `HQ-20261201-002.RD.2`, `HQ-20261201-002.RD.3`
- HQ prompt: `prompts/research-data-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- RD's dates are ESTIMATED by RD (Medium confidence). The Scout carries the whole gallery plus US Open r5 plus Wimbledon in the same days; RD said it will tell Kyle if the Dec 3 6 PM first drop slips.
- Whether the second-reader result changes the YOLO plan: the delivery exists (Event 102) but its numbers are not in this pack: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
