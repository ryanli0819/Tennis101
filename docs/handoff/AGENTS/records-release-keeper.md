# Records & Release Keeper (`records-release-keeper`)

- **Role:** agent
- **Department:** Release & Records (RR)
- **Reports to:** release-records-manager
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude. Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `records/`
- `CHANGELOG.md`
- `contemporary/`
- `versions/`
- `agents/agents.json`
- `agents/supervisors.json`
- `agents/dashboard.html`
- `agents/command-center/`
- `docs/agents/`
- `data/` (build_db.py, schema, queries, sqlite)
- `tools/build_demo_artifact.py`
- `tools/command-center/`
- `tools/pipeline/`

**Niche:** Owns the project memory: records trail of every order, change files, versions and tags, and the agent registry that mirrors the HQ.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section F1: F1. Records & Release Keeper — the order record, the branch ledger, doc cleanup, version entry)
The text is written to the agent ("you"). Times are ET.

**In flight:** your last tasks were Nov 11: `records/log` fast-forwarded to `193d6c4` with no force and no PR while `main` was `a6bd5f1`; the transcript shows nothing newer, so assume **idle**. (`main` is now `8c48d4b`.)
**Finish / park first:** nothing to finish. Confirm in one line that `records/log` and any branches you hold are not behind the records the managers have been writing since (Dec 1 records exist up to HQ-20261201-001); if they are, say by how many events.

**PRIORITIES**
1. Create `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md` with this file's section index and the open-decisions list — Dec 2 AM.
2. Branch/base ledger table (every `agent/*` branch for 002, base, tip, status).
3. Doc cleanup list for the gallery (locations in 0.3), applied in the Menus Builder's commit by agreement — Dec 4.
4. Version-history and `CHANGELOG.md` text per workstream, drafted — each hand-in.

## Branches, commits and shas
origin `records/log` fast-forwarded to 193d6c4 on Nov 11 (no force, no PR). PR #43 reconciliation drafts (unpushed) in work/HQ-20261111-002.RR.1/records-release-keeper/pr43-reconciliation/. Idle since Nov 11 per its transcript.

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section F1. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: agents/records-release-keeper/LOG.md
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261111-002.RR.1`, `HQ-20261111-002.RR.3`
- HQ prompt: `prompts/records-release-keeper.md` in the HQ source folder (on Kyle's box).

## Known gaps
- The GitHub records/log branch is behind the local HQ records by every event since Nov 11 (how many: unknown). agents/agents.json and agents/README.md in the repo describe the old nightly team, not this HQ.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
