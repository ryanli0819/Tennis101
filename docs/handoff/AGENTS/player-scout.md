# Player Scout (`player-scout`)

- **Role:** agent
- **Department:** Research & Data (RD)
- **Reports to:** research-data-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (film and still reading, colour and outfit research, gallery.json). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `datasets/footage/`
- `datasets/players/<id>/appearance.json`
- `datasets/players/<id>/style.json`
- `datasets/players/<id>/outfits.json`
- `datasets/players/<id>/images/` (local only)
- `datasets/players/<id>/video/` (local only)
- `.claude/skills/watch-tennis-video/`

**Niche:** Owns the roster, the clip catalog and every pro's sourced signature look, outfits and on-court personality; produces venue and walk-on records from film.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section D1: D1. Player Scout — the 22 `gallery.json` files: accent colours, outfits per court, idle poses (002.D, 002.C))
The text is written to the agent ("you"). Times are ET.

**In flight (record Event 205, Dec 1, 11:40 PM ET):** US Open `us-open.r5.json` draft built (810 checks pass; diff vs r4.1 = only intended leaves) but not finished: still null `route.photoSpot.x`, `route.previous`, `light.rampTime`; needs three desktop captures (VDb1hkvZDc4 4:36–4:46 and 4:55–5:10 for `photoSpot.x`; VDb1hkvZDc4 2:46–2:50, K6_sgG4epZM 2:15–3:45, XJ1rAalgfRY 0:50–1:25 for `route.previous`; the same K6/XJ1 windows for `rampTime`, stop after about an hour); Wimbledon stills being re-grabbed (first capture's clip times were wrong from ~140 s on, the player clock disagreed with the seek times: use clock readings); open flag: end board "…RAZ" in frame 006 vs "JANNIK SINNER" in frame 045; reword the two `bench.rotDeg` method strings before re-issue; due **Dec 4, 10:00 AM ET**; Wimbledon film-look Dec 3, 12:00 PM ET; batch A1 Dec 3, 8:00 PM ET (RD.2: Shelton, Nadal, Auger-Aliassime at 11:00 PM ET after RD's review).
**Finish / park first:** finish the Wimbledon re-grab (running), then the three US Open captures (bounded: one hour for `rampTime`). **Park** the r5 re-issue after the captures, and Batches B–D, per RD's rescheduling (A3 section). The gallery file comes **before** Batches B–D.

**PRIORITIES**
1. Wimbledon re-grab + film-look (Dec 3, noon) and the US Open captures (tonight/tomorrow AM) — as dated.
2. `gallery.json` for the 22: Shelton, Tien, Nadal, Sinner, Alcaraz first — **Dec 3, 6:00 PM ET**.
3. `gallery.json` for the other 17 — Dec 4–5.
4. r5 re-issue — Dec 4, 10:00 AM (unchanged).

## Updates after ORDERS-002.md was written
- Dec 2, 3:13 AM ET (Event 65, reviewed PASS 3:40): mislabelled clips checked (Kyrgios and Nakashima confirmed mislabelled; Fils cannot tell). Local DRAFT of the first five gallery.json (shelton, tien, nadal, sinner, alcaraz) written and parsed, confidence Medium; contrast checks of accent colours against the card background (only Alcaraz passes 4.5; with Ryan's rule of white text and colour on fills this no longer blocks); a desktop capture list in GAPS.md (hand and bag side for Shelton, Tien, Nadal; clay shirts). Due Dec 3 6 PM for the five, Dec 4-5 for the other 17.
- Open for the Scout: the PM's request (Event 83) for sourced Federer and Fritz hair/headband descriptions (URL per pro, or null with a reason): whether the Scout is on it is unknown in the files. Wimbledon film-look notes due Dec 3 noon; walk-on batch A1 Dec 3 8 PM.

## Branches, commits and shas
No git branch recorded. Local work products: work/HQ-20261201-002.RD.1/player-scout/gallery/<id>/gallery.json (to be written); work/HQ-20261129-001.RD.1/player-scout/venue-values/us-open.r5.json (draft built, 810 checks pass; diff vs r4.1 only the intended leaves); Wimbledon film-look notes work/HQ-20261129-001.RD.1/player-scout/evidence/wimbledon-film-look.md (v2 drafted).

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section D1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/player-scout/LOG.md
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-003.RD.1`, `HQ-20261111-003.RD.3`, `HQ-20261111-003.RD.4`, `HQ-20261111-011.RD.1`, `HQ-20261118-001.RD.1`, `HQ-20261129-001.RD.1`, `HQ-20261129-001.RD.2`, `HQ-20261129-007.RD.6`, `HQ-20261201-002.RD.1`, `HQ-20261201-002.RD.2`
- HQ prompt: `prompts/player-scout.md` in the HQ source folder (on Kyle's box).

## Known gaps
- US Open r5 still has null route.photoSpot.x, route.previous, light.rampTime; needs three desktop captures (listed in ORDERS-002 D1). Open flag: end board reads "...RAZ" in frame 006 but "JANNIK SINNER" in frame 045. The two bench.rotDeg method strings must be reworded before re-issue.
- No favourite colour is sourced for any pro: gallery.json must say favouriteColour null with the searches tried unless a page states one.
- Clay outfit is a copy of hard for 15 of 22 pros (Zverev, Medvedev, Cobolli, Fils, Tiafoe, de Minaur, Jodar, Fritz, Auger-Aliassime, Paul, Mensik, Davidovich Fokina, Nakashima, Tien, Kyrgios); only clay film closes this.
- Shelton clip identity check PS-4 (HQ-20261111-008.RD.2) queued, low priority, before Dec 5. Fils / Davidovich Fokina second pass before D closes.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
