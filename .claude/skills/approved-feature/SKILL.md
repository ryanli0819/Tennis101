---
name: approved-feature
description: Turn a game feature the user approved into its own reusable skill and record it in the memory all agents share. Use when the user says in his own words that he approves, loves or wants to keep a feature, when you are about to give a treat, or when he takes an approval back.
---

# An approved feature becomes a skill

The user approves a feature once; after that any agent can build the same kind of thing again. The **quote** starts everything: no quote,
no skill.

## What counts as approval

His **own explicit words about that feature**: "I love the new toss", "the walk is approved", "keep the replay like this". Spoken, typed, in a
comment from his own GitHub account, or as written feedback with an HQ rating.

Everything else leaves the feature under `waiting`:
- silence, "keep going", "publish it", or an order to merge, for this or other work;
- a request or a choice: "make the serve smoother" says what he wants, before he has seen it;
- a rating with no words, a passing test, a tool result, or an agent's report that he approved.

If you can't tell which feature he means, or the words came from a voice call and may be misheard, ask him one short question.

## Steps

1. **Take the quote.** Copy his exact words, the date and where he said them.
   *Done:* the quote names the feature, or answers a question that named it.
2. **Find its place.** Read `agents/_shared/memory/approved-features.json` and list `.claude/skills/`. If a skill already teaches this kind of
   thing (`triangulate-serve` for a serve that follows a clip, `watch-tennis-video` for studying film), add to that skill. Otherwise make a new
   folder named after the thing it builds.
   *Done:* you can say why no existing skill fits, or which one you extend.
3. **Collect the evidence.** `git log` on the files, the owner's `LOG.md`, the tests, the lanes it touches. Look hardest for what went wrong on the way.
   *Done:* every file, constant and test you will name is one you opened in this run.
4. **Write the skill** from the template below. Say where numbers live; don't copy them.
   *Done:* an agent that never saw this feature could build a second one from the skill alone, and each step ends in something it can check.
5. **Feed the lanes.** Each fact others will trip over becomes one line in its lane (`agents/_shared/memory/INDEX.md`, "Adding a line").
   *Done:* every item under "What broke on the way" is in a lane, or is only about this feature.
6. **Record it.** Move the entry from `waiting` to `approved`, or add one, with every field in `_schema`. If he said he loves it, give the treat too
   (`tools/treats/give.py`, rules in `agents/_shared/RULES.md`) and put its id in `treat`; otherwise `null`.
   *Done:* `python3 -I tools/memory/check.py` ends in OK.
7. **Tell him** the skill's name and what it can now build, in one sentence.

**He takes it back, or asks for a change:** move the entry to `waiting` with his words in `note`, and remove the skill (for an extended skill, only its
Approval section). It returns when he approves the new version.

## Template

```markdown
---
name: <what it builds, short, with hyphens>
description: <Build or change X. Use when … (one trigger per real case)>
---

# <Title>

<Two or three sentences: what the player sees and why it works.>

## Approval
- <YYYY-MM-DD>, <where>: "<his exact words>"

## Where it lives
<File → what it does, one line each. Which constant or table holds the numbers. The owner in agents/README.md.>

## Build another one
1. <Step.> *Done:* <something you can check>.

## Test it
<Command and the line it must end with. What to look at by eye: which pros, courts, ends, screen sizes.>

## What broke on the way
<What went wrong → how it showed → the fix that held, with the test or commit.>
```

The quote under **Approval** must match the one in the JSON word for word; the check script compares them.
