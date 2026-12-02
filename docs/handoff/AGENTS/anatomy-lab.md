# Anatomy & Biomechanics Lab (`anatomy-lab`)

- **Role:** agent
- **Department:** Research & Data (RD)
- **Reports to:** research-data-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Gemini (sourced research, measurements from film). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `datasets/anatomy/`
- `datasets/players/<id>/body.json`
- `datasets/players/BODY_SOURCES.md`
- `datasets/players/tools/`
- `src/players/bodies.js` (generated, never hand-edited)
- `tests/anatomy.test.mjs`

**Niche:** Owns each pro's real, sourced body and the joint-by-joint science of how human bodies move in tennis, delivered as labelled animation-ready numbers.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section D2: D2. Anatomy & Biomechanics Lab — bone tables for the pros missing one; joint ranges for pose (002.B, 002.C))
The text is written to the agent ("you"). Times are ET.

**In flight (record Event 95, Dec 1, 11:36 PM ET):** two film checks for 007.PM.checks (headless, raw frames and hand picks only): (1) `alcaraz_fh_1` k549–553 elbow/wrist, forearm length and angle, verdict; (2) `shelton_fh_4` k705/712/720/727 shoulders/hips by the player's own left/right plus the contact check at k727. Hand-in expected **≈ 1:00 AM Dec 2**. Earlier: your 20 blind joint picks were scored (MediaPipe closer in 12 of 16 joints, suggestive not conclusive; b14 was an assignment error: no handedness given for the left-handed Shelton).
**Finish / park first:** finish the two film checks and hand them in. New work starts after that.

**PRIORITIES**
1. Two film checks hand-in (≈ 1:00 AM Dec 2).
2. Joint-range answers for the gallery pose (shrug, arms crossed) — Dec 2 noon.
3. Bone tables for the pros without one (17) — Dec 4.

## Updates after ORDERS-002.md was written
- Dec 1, 11:58 PM ET ACK (record 002 Event 8): criteria restated: joint ranges Dec 2 noon (shrug, crossed-arm shoulder adduction and internal rotation, elbow flexion, forearm pronation, each with the engine joints.json value and a verdict); sprint benchmark Dec 2, 6 PM (one page, URL, number, conditions, SOURCED, any factor GAME-DESIGN, or "not found" with searches); 17 bone tables Dec 4 (SKELETONS schema, ratios MEASURED where a frontal or side view exists else ESTIMATED with the method named, head-to-ankle within 3 %, unit test, head-to-body ratio and neck length for the Player Artist).
- Delivered and passed: the two film checks for HQ-20261129-007.PM.checks (alcaraz_fh_1 elbow/wrist; shelton_fh_4 shoulders/hips by the player's own left/right) - HANDIN Event 104, REVIEW-PASS Event 106. The 20 blind joint picks were scored by RD (MediaPipe closer in 12 of 16; b14 was an assignment error: handedness was not given for the left-handed Shelton).
- Dec 2: anchor check r3 handed in (Events 77-79). Result: nose-to-ankle anchor below 0.90 H, best like-for-like 0.87 H (range 0.86-0.87); Ryan chose 0.87, so the Lab STOOD DOWN the Dec 3 browser pass (Tien has no stills). The Lab withdrew its "other players, not Fils" claim: clip aiXpEnsGYOA follows one player, identified as Fils from the title only. Evidence: work/HQ-20261201-002.RD.2/anatomy-lab/anchor_check/ (measurements_v3.json sha256 88559675...672ce6).
- Stage A and stage B bone tables delivered (see research-data-manager.md); the Lab's tables are the input of the 0.87 overrides step.

## Branches, commits and shas
No git branch recorded. The 17 bone tables go to datasets/players/<id>/body.json via the existing tools in datasets/players/tools/.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section D2. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: work/HQ-20261201-002.RD.2/anatomy-lab/LOG.md (the agents/<slug>/LOG.md path does not exist for this agent)
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-003.RD.2`, `HQ-20261111-008.RD.2`, `HQ-20261117-002.RD.1`, `HQ-20261129-001.RD.3`, `HQ-20261129-002.RD.1`, `HQ-20261129-007.PM.checks`, `HQ-20261129-007.RD.4`, `HQ-20261201-002.RD.2`
- HQ prompt: `prompts/anatomy-lab.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Only 5 pros have measured body data today (Sinner, Alcaraz, Shelton, Tien, Nadal); which of the other 17 will be ESTIMATED-only is unknown until Dec 4.
- No sourced pro sprint-speed benchmark exists in the repo; the Lab is looking.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
