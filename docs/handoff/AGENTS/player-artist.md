# Player Artist (`player-artist`)

- **Role:** agent
- **Department:** Players & Motion (PM)
- **Reports to:** players-motion-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (painter extraction, portrait panel, gallery data import); Gemini supplies reference stills and colour evidence. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/players/` (except bodies.js, which is the Anatomy Lab's generated file)

**Niche:** Owns the pixels: every pro's sprite, signature look, per-court outfits, portraits, and the racket drawing.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section C1: C1. Player Artist — head portrait, outfits per court, accent colours into the scene (002.B, 002.D))
The text is written to the agent ("you"). Times are ET.

**In flight:** walk-on looks (HQ-20261129-001.PM.1) and player anatomy (HQ-20261129-002.PM.1: skull, jaw, neck, proportions; your HANDIN Event 22, the manager's return Event 23, your question Event 25); you stopped four orphaned Chrome browsers left from walk-on test runs (confirmed to the PM manager around noon ET Dec 1); walk-on paint test pins the data sha `0390b988` but the landed file is `f0d65dc6`, so `walkon-paint.test.mjs` fails and 29 data tests skip.
**Finish / park first:** (1) **Re-pin the walk-on paint test to `f0d65dc6` and re-run it (31/32 expected, 1 todo, as on `/workspace/walkon-int`)**; hand in that one line to the PM manager. (2) Park walk-on look polish and anatomy follow-ups with a resume command each.

**PRIORITIES**
1. Re-pin walk-on paint sha — Dec 2 AM.
2. Extract the head/portrait painter into `src/players/head-paint.js` with **pixel-diff 0** on the match — Dec 3.
3. Portrait panel (head-and-shoulders, pixelised) renderable at any yaw — Dec 3.
4. `tools/grokbot/import_gallery.py` + `src/players/gallery-data.js` (generated) — Dec 4.
5. Outfit dressing per court + accent colour application with the contrast gate — Dec 5.

## Updates after ORDERS-002.md was written
- Branch agent/player-artist-20261201-002b: tip d0b605c on ace544c on 8c48d4b; HQ-patch-p2p3-full.mbox (sha256 a00a85cb...dd4062f2) applies on 8c48d4b and was proven to give a pixel diff of 0 against main over 924 frames (792 captured serve, 132 idle). Tests 105 / 102 / 3. Reviews PASS (priorities 2 and 3: HeadPaint extraction, paintHead adapter, Portrait). The Sinner brim fix is portrait-only (opts.brimBehind). Perf phone serve +1.21 ms once under load, -0.14 clean; Kyle's G1 is authoritative.
- Weak looks, all LEFT FOR RYAN: Nadal's bandana tails over his face in the first third of the near serve in the match (Nadal is the only pro with tails; 12 of 792 frames), Zverev's headband across the eyes in a front view, Kyrgios's cap reads as a fringe. Not started: priority 4 import_gallery.py, 5 outfits, 6 accent colours (accent rule now decided: white text with colour on fills).

## Branches, commits and shas
Walk-on paint (HQ-20261129-001.PM.1) is in kyle/walkon-int (walkon-paint.js). The paint test pins the data sha 0390b988 while the landed walkon.json is f0d65dc6 so walkon-paint.test.mjs fails and 29 data tests skip; the fix is a re-pin (expected 31/32, 1 todo, as on the integration branch). Player anatomy (HQ-20261129-002.PM.1): HANDIN Event 22, manager return Event 23, question Event 25. 002 branch to be named agent/player-artist-20261201-002<letter>.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section C1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown (no agents/player-artist/LOG.md in the HQ copy)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-005.PM.2`, `HQ-20261111-007.PM.1`, `HQ-20261111-011.PM.1`, `HQ-20261116-001.PM.1`, `HQ-20261117-002.PM.1`, `HQ-20261118-001.PM.1`, `HQ-20261129-001.PM.1`, `HQ-20261129-002.PM.1`, `HQ-20261129-006.GP.1`, `HQ-20261201-002.PM.B`
- HQ prompt: `prompts/player-artist.md` in the HQ source folder (on Kyle's box).

## Known gaps
- No portrait photos exist on Kyle's box; the gallery portrait is a pixelised head painted by code from the existing head painter (to be extracted to src/players/head-paint.js with pixel-diff 0). Whether the re-pin has been done: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
