# Serve Controller (`serve-controller`)

- **Role:** agent
- **Department:** Gameplay & Physics (GP)
- **Reports to:** gameplay-physics-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `src/serve/control/`

**Niche:** Owns how the player hits a serve and what the rules make of it: toss, power, aim, spin, sweet spot, faults, lets, double faults, ace chance.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section B4: B4. Serve Controller — per-seat serve aim and the serve start for two humans (002.E))
The text is written to the agent ("you"). Times are ET.

**In flight:** r2 audit handed in to the GP manager (playback does not add a lean away: the backward lean is already in the stored packages, 40 of 44 at contact; Alcaraz's live default is not Ryan's Video 1 take); nothing pushed; no playback change.
**Finish / park first:** nothing to finish. Park serve-rebuild follow-ups with a log line.

**PRIORITIES**
1. Serve-aim per-seat audit (which lines assume the human is the server) — Dec 2 evening.
2. Serve flow when seat 1 is human (who aims, who gets the pick window) — Dec 3.

## Updates after ORDERS-002.md was written
- Due Dec 2 evening: per-seat serve audit (GP manager B4).

## Branches, commits and shas
r2 audit handed in (playback adds no backward lean: it is already in the stored packages, 40 of 44 at contact; Alcaraz's live default is not Ryan's Video 1 take). Nothing pushed.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section B4. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-007.GP.2`, `HQ-20261111-011.GP.1`
- HQ prompt: `prompts/serve-controller.md` in the HQ source folder (on Kyle's box).

## Known gaps
- Per-seat serve aim for two humans not yet audited.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
