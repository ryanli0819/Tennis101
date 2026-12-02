# Release & Records Manager (`release-records-manager`)

- **Role:** manager
- **Department:** Release & Records (RR)
- **Reports to:** kyle-executive
- **Leads:** `records-release-keeper`, `integration-qa-tester`
- **Continuation owner (PROPOSAL, Ryan/Kyle may change):** Claude (QA harness, branch ledger, release checklist). Proposal only.
- **Information as of:** Dec 2, 2026, about 9:50 AM ET (HQ files and the messages relayed to Kyle; refreshed every time a decision or merge lands, see ../WORKFLOW.md section 9). Anything newer is not in this pack.

## What it owns
- `agents/_departments/rr/BRIEF.md` (department brief)

**Niche:** Runs traceability and verification for the whole HQ: every step recorded, every claim of "it works" proven, and every release correct.

## In flight, finish-or-park, and PRIORITIES (copied from ORDERS-002.md section A5: A5. Release & Records Manager — records, QA, release hygiene for all five workstreams)
The text is written to the agent ("you"). Times are ET.

**In flight:** you relayed the Dec 1 12:00–12:50 PM ET hold (passed to QA and the Records Keeper); QA has had no task since r2 was accepted (Nov 11); the Records Keeper's last task was the `records/log` fast-forward to `193d6c4` (Nov 11).
**Finish / park first:** nothing open that needs finishing. Confirm in one line to Kyle that no hold or browser job of yours or your two agents is still running.

**PRIORITIES**
1. Open `records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md` with the event table and the open-decisions list (Dec 2 AM).
2. QA harness for the five workstreams (below), ready before the first hand-in lands — Dec 2 evening.
3. Branch/base ledger: one table of every branch, base sha, tip sha, status, owner (updated each hand-in).
4. Release readiness checklist (what must be true before Kyle pushes) — Dec 3.

## Updates after ORDERS-002.md was written
- Dec 1, 11:51 PM ET: opened records/2026-12-01/HQ-20261201-002-ORDER-pvp-gallery-pace.md (workstream table 002.A-E); origin/main = 8c48d4b and origin/records/log = 193d6c4 MEASURED; sent ACK to Kyle, ASSIGN RR.1 to the Keeper and RR.2 to QA. Box load 3.74, MemAvailable about 7.7 GiB at that time.
- Flagged: HQ-20261129-001 Event 36 is stamped about 15 minutes ahead of the clock; the Nov 17 timestamp audit and the racket-hand QA check are not in this order and were not added without Kyle's word.
- Dec 2: Keeper extends the 002 record with the section index and open decisions; QA baselines before noon Dec 2, harness that evening, release readiness checklist Dec 3 (RR LOG). KYL-21 has a record file started by Kyle (HQ-20261202-001, proposed id): see DECISIONS-LOG.md.

## Branches, commits and shas
None. Own log: agents/release-records-manager/LOG.md (HQ copy).

## Next steps
The dated PRIORITIES above are the next steps. The full numbered script with acceptance criteria and prompt wording is in [ORDERS-002.md](../ORDERS-002.md), section A5. The workstream summary is in [TASKS-OPEN.md](../TASKS-OPEN.md).

## Files and logs
- Own log: unknown
- HQ work folders that contain a subfolder for this agent (on Kyle's box under the HQ source folder `work/`, may not persist): `HQ-20261201-002.RR.0`
- HQ prompt: `prompts/release-records-manager.md` in the HQ source folder (on Kyle's box).

## Known gaps
- QA baselines were due Dec 2 before noon ET; whether they landed: unknown.

## Standing rules
See [STANDING-RULES.md](../STANDING-RULES.md). Nothing here may be pushed by the agent; only the executive pushes after testing and Ryan's approval.
