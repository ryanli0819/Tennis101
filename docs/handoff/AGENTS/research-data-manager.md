# Research & Data Manager (`research-data-manager`)

- **Role:** manager
- **Department:** Research & Data (RD)
- **Reports to:** kyle-executive
- **Leads:** `player-scout`, `anatomy-lab`, `motion-capture-analyst`, `stroke-motion-analyst`, `match-film-analyst`, `racket-spectator`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (data and research coordination: film, stills, gallery.json, bone tables). Proposal only.
- **Information as of:** Dec 1, 2026, about 11:59 PM ET (HQ files and the Dec 1 messages relayed to Kyle). Anything newer is not in this pack.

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

## Branches, commits and shas
RD holds no code branch. Order record: records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md (HQ copy on Kyle's box). origin branch `records/log` (193d6c4) holds the HQ records only up to Nov 11.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A3. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-003`, `HQ-20261111-003.RD.4`, `HQ-20261111-008`, `HQ-20261111-008.RD`, `HQ-20261111-008.RD.1`, `HQ-20261111-010`, `HQ-20261111-010.RD.1`, `HQ-20261111-011`, `HQ-20261111-011.RD.1`, `HQ-20261117-002.RD.1`, `HQ-20261118-001`, `HQ-20261118-001.RD`, `HQ-20261129-001.RD`, `HQ-20261129-002.RD`, `HQ-20261129-003.RD`, `HQ-20261129-005.RD`, `HQ-20261129-007.RD`, `HQ-20261129-007.RD.4`, `HQ-20261201-001.RD`, `HQ-20261201-002.RD`
- HQ prompt: `prompts/research-data-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- RD's dates are ESTIMATED by RD (Medium confidence). The Scout carries the whole gallery plus US Open r5 plus Wimbledon in the same days; RD said it will tell Kyle if the Dec 3 6 PM first drop slips.
- Whether the second-reader result changes the YOLO plan: the delivery exists (Event 102) but its numbers are not in this pack: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
