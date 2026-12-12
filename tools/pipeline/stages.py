"""Plan the agent pipeline: which agents run together, in which order.

    python3 -I tools/pipeline/stages.py [--only a,b,c]

Reads agents/agents.json. An agent's stage = the longest chain of agents whose work it uses
("feeds"), so producers run first and consumers run after them. Agents in the same stage don't
depend on each other and run in parallel. The Version Keeper always runs last, after every change.

Prints one line per agent:  <stage> <name> <effort> <title>

Treats (agents/treats.json, tools/treats/): the team with the most treat points in the last 7 days (a clear leader,
no tie) runs one effort level higher tonight, capped at "high". The bump is announced on stderr, so the stdout lines
that cwork.zsh parses keep their shape. --treats PATH reads another ledger (for tests).
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
reg = json.load(open(os.path.join(ROOT, "agents", "agents.json")))
agents = {a["name"]: a for a in reg["agents"]}

only = None
if "--only" in sys.argv:
    only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    unknown = only - set(agents)
    if unknown:
        sys.exit(f"unknown agent(s): {', '.join(sorted(unknown))}. Known: {', '.join(sorted(agents))}")

treats_path = None
if "--treats" in sys.argv:
    treats_path = sys.argv[sys.argv.index("--treats") + 1]

# Treat perk: the top-treated team of the last 7 days gets one effort level more tonight.
bumped = {}
try:
    sys.path.insert(0, os.path.join(ROOT, "tools", "treats"))
    import ledger as treats
    _agents, _teams = treats.registry()
    _week = treats.totals(treats.load_ledger(treats_path), _teams, since=treats.week_start())
    _lead = treats.top_of(_week["teams"])
    if _lead:
        for n in _teams[_lead]["members"]:
            if n in agents:
                old = agents[n].get("effort", "medium")
                bumped[n] = (old, treats.bump(old))
        changed = ", ".join(f"{n} {o}->{b}" for n, (o, b) in bumped.items() if o != b) or "all already at high"
        print(f"treats: {_teams[_lead]['name']} leads the week with {_week['teams'][_lead]} pt -> "
              f"one effort level higher tonight: {changed}", file=sys.stderr)
except Exception as e:                                    # a broken ledger must never stop the pipeline
    print(f"treats: effort bump skipped ({e})", file=sys.stderr)

stage = {}
def depth(name, seen=()):
    if name in stage: return stage[name]
    if name in seen: sys.exit(f"cycle in agents.json feeds: {' -> '.join(seen + (name,))}")
    producers = [a["name"] for a in reg["agents"] if name in a.get("feeds", []) and a["name"] != "version-keeper"]
    stage[name] = 1 + max((depth(p, seen + (name,)) for p in producers), default=0)
    return stage[name]

for n in agents:
    if n != "version-keeper": depth(n)
stage["version-keeper"] = max(stage.values()) + 1             # always last: records what everyone landed

for n in sorted(agents, key=lambda n: (stage[n], agents[n]["order"])):
    if only is None or n in only:
        a = agents[n]
        effort = bumped[n][1] if n in bumped else a.get("effort", "medium")
        print(stage[n], n, effort, a["title"])
