"""Shared code for the treats ledger (agents/treats.json). Used by give.py, board.py and tools/pipeline/stages.py.

A treat is Ryan's reward for a feature he loved. Sizes and points: treat = 1, big treat = 3, golden racket = 5.
A treat to a team credits the team itself, its supervisor (manager) and every member, each with the full points.
Standard library only.
"""
import datetime as _dt, difflib, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEDGER = os.path.join(ROOT, "agents", "treats.json")
SIZES = {"treat": ("treat", 1), "big": ("big treat", 3), "big treat": ("big treat", 3),
         "golden": ("golden racket", 5), "golden racket": ("golden racket", 5)}
POINTS = {"treat": 1, "big treat": 3, "golden racket": 5}
EFFORTS = ["low", "medium", "high"]          # what tools/pipeline/cwork.zsh knows; a bump never goes past the last
WEEK_DAYS = 7


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_ledger(path=None):
    path = path or LEDGER
    if not os.path.exists(path):
        return {"treats": []}
    return load_json(path)


def registry():
    reg = load_json(os.path.join(ROOT, "agents", "agents.json"))
    sup = load_json(os.path.join(ROOT, "agents", "supervisors.json"))
    agents = {a["name"]: a.get("title", a["name"]) for a in reg["agents"]}
    teams = {k: {"name": v["name"], "members": list(v.get("members", []))} for k, v in sup["supervisors"].items()}
    return agents, teams


def _norm(s):
    s = s.lower().replace("&", " and ")
    s = re.sub(r"\b(the|team|squad|crew|agent|manager|supervisor)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", "", s)


def resolve(name, agents, teams):
    """'Skills Coach', 'skills-coach', 'gameplay team', 'Motion & Body' -> ('agent'|'team', key).
    Raises ValueError with suggestions when nothing (or more than one thing) matches."""
    keys, full = {}, set()                                     # full = whole names, the only ones typos may match
    for k, title in agents.items():
        for alias in (k, title):
            keys.setdefault(_norm(alias), set()).add(("agent", k)); full.add(_norm(alias))
    for k, t in teams.items():
        for alias in (k, t["name"]):
            keys.setdefault(_norm(alias), set()).add(("team", k)); full.add(_norm(alias))
        for w in re.split(r"\s*(?:&|and)\s*", t["name"]):     # "gameplay team", "motion" (exact only)
            if len(w) > 3: keys.setdefault(_norm(w), set()).add(("team", k))
    n = _norm(name)
    hits = keys.get(n, set())
    if not hits and n:
        close = difflib.get_close_matches(n, sorted(full), n=3, cutoff=0.85)
        hits = set().union(*(keys[c] for c in close)) if close else set()
    if len(hits) == 1:
        return next(iter(hits))
    known = sorted(agents) + [f"{t['name']} ({k})" for k, t in teams.items()]
    if hits:
        raise ValueError(f"'{name}' is ambiguous: {', '.join(sorted(f'{a}:{b}' for a, b in hits))}")
    raise ValueError(f"no agent or team called '{name}'. Known: {', '.join(known)}")


def credited(kind, key, teams):
    """Who one treat counts for: (agents, teams, managers)."""
    if kind == "agent":
        return [key], [], []
    return list(teams[key]["members"]), [key], [key]


def _date(t):
    return _dt.date.fromisoformat(t["date"][:10])


def totals(ledger, teams, since=None, until=None):
    """Points per agent / team / manager (supervisor id), and treat counts and golden rackets per agent."""
    agents_pts, team_pts, mgr_pts, golden, count = {}, {}, {}, {}, {}
    for t in ledger.get("treats", []):
        d = _date(t)
        if since and d < since: continue
        if until and d > until: continue
        pts = POINTS.get(t.get("size", "treat"), 1)
        kind, key = t.get("kind", "agent"), t["to"]
        if kind == "team" and key not in teams:
            continue
        ags, tms, mgs = (t.get("credited") and (t["credited"].get("agents", []), t["credited"].get("teams", []),
                                                t["credited"].get("managers", []))) or credited(kind, key, teams)
        for a in ags:
            agents_pts[a] = agents_pts.get(a, 0) + pts
            count[a] = count.get(a, 0) + 1
            if t.get("size") == "golden racket":
                golden[a] = golden.get(a, 0) + 1
        for k in tms: team_pts[k] = team_pts.get(k, 0) + pts
        for k in mgs: mgr_pts[k] = mgr_pts.get(k, 0) + pts
        if kind == "agent":                                   # an agent's treat also counts toward its team's score
            for tk, tv in teams.items():
                if key in tv["members"]:
                    team_pts[tk] = team_pts.get(tk, 0) + pts
    return {"agents": agents_pts, "teams": team_pts, "managers": mgr_pts, "golden": golden, "count": count}


def week_start(today=None):
    return (today or _dt.date.today()) - _dt.timedelta(days=WEEK_DAYS - 1)


def ranked(d):
    return sorted(d.items(), key=lambda kv: (-kv[1], kv[0]))


def top_of(d):
    """The single leader, or None if empty or tied at the top (a tie earns nobody the perk)."""
    r = ranked(d)
    if not r or (len(r) > 1 and r[0][1] == r[1][1]):
        return None
    return r[0][0]


def bump(effort):
    i = EFFORTS.index(effort) if effort in EFFORTS else 1
    return EFFORTS[min(i + 1, len(EFFORTS) - 1)]
