"""Give a treat to an agent or a team for a feature Ryan loved.

    python3 -I tools/treats/give.py "<agent|team>" "<what Ryan loved, his words>" [--size treat|big|golden]
                                    [--commit SHA] [--dry-run]

Names are matched loosely: "Skills Coach", "skills-coach", "gameplay team", "Motion & Body" all work.
A team treat credits the team, its supervisor (manager) and every member. Writes agents/treats.json, a
"Treats: N (latest: ...)" header line in each credited agents/<name>/LOG.md, and agents/credits.json for a
golden racket. Prints the new totals. --dry-run writes nothing.
"""
import argparse, datetime as dt, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ledger as L

CREDITS = os.path.join(L.ROOT, "agents", "credits.json")
HEADER = re.compile(r"^Treats: .*$", re.M)


def log_header(name, total, count, latest):
    path = os.path.join(L.ROOT, "agents", name, "LOG.md")
    line = f"Treats: {total} pt from {count} treat{'s' if count != 1 else ''} (latest: {latest})"
    if not os.path.exists(path):
        return path, line, None
    text = open(path, encoding="utf-8").read()
    if HEADER.search(text):
        new = HEADER.sub(line.replace("\\", "\\\\"), text, count=1)
    else:                                                     # put it right under the "# Name · log" title
        parts = text.split("\n", 1)
        new = parts[0] + "\n\n" + line + "\n" + (parts[1] if len(parts) > 1 else "")
    return path, line, new


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("to"); ap.add_argument("reason")
    ap.add_argument("--size", default="treat", choices=["treat", "big", "golden"])
    ap.add_argument("--commit", default=None, help="commit SHA or PR (#81) of the feature")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--ledger", default=L.LEDGER, help=argparse.SUPPRESS)   # for tests
    a = ap.parse_args()

    agents, teams = L.registry()
    try:
        kind, key = L.resolve(a.to, agents, teams)
    except ValueError as e:
        sys.exit(str(e))
    size, pts = L.SIZES[a.size]
    led = L.load_ledger(a.ledger)
    led.setdefault("treats", [])
    ags, tms, mgs = L.credited(kind, key, teams)
    today = dt.date.today().isoformat()
    tid = f"T{len(led['treats']) + 1:03d}"
    treat = {"id": tid, "date": today, "to": key, "kind": kind, "for": a.reason, "size": size, "points": pts,
             "given_by": "ryanli0819", "commit": a.commit,
             "credited": {"agents": ags, "teams": tms, "managers": mgs}}
    led["treats"].append(treat)

    who = agents.get(key) if kind == "agent" else f"team {teams[key]['name']} (manager + {len(ags)} members)"
    print(f"{'[dry run] ' if a.dry_run else ''}{tid}: {size} ({pts} pt) to {who} for “{a.reason}”")

    allt = L.totals(led, teams)
    week = L.totals(led, teams, since=L.week_start())
    writes = []
    for n in ags:
        path, line, new = log_header(n, allt["agents"][n], allt["count"][n], f"{today} {size}: {a.reason}")
        print(f"  {agents.get(n, n):22s} {line}")
        if new is not None: writes.append((path, new))
    for k in tms:
        print(f"  team {teams[k]['name']:17s} {allt['teams'].get(k, 0)} pt all time, {week['teams'].get(k, 0)} this week")

    credits = None
    if size == "golden racket":
        credits = L.load_json(CREDITS) if os.path.exists(CREDITS) else {"credits": []}
        for n in ags:
            credits["credits"].append({"agent": n, "title": agents.get(n, n), "for": a.reason, "date": today,
                                       "treat": tid, "commit": a.commit})
            print(f"  golden racket: {agents.get(n, n)} goes into the game's credits (agents/credits.json)")

    lead_a, lead_t = L.top_of(week["agents"]), L.top_of(week["teams"])
    print(f"This week: first pick of the backlog = {agents.get(lead_a, lead_a) if lead_a else 'nobody yet (tie or empty)'}; "
          f"effort bump tomorrow night = {teams[lead_t]['name'] if lead_t else 'nobody yet (tie or empty)'}")

    if a.dry_run:
        print("[dry run] nothing written")
        return
    with open(a.ledger, "w", encoding="utf-8") as f:
        json.dump(led, f, indent=2, ensure_ascii=False); f.write("\n")
    if os.path.abspath(a.ledger) != os.path.abspath(L.LEDGER):     # test ledger: leave the real logs and credits alone
        print(f"wrote test ledger {a.ledger} (LOG.md headers and credits.json not touched)")
        return
    for path, new in writes:
        open(path, "w", encoding="utf-8").write(new)
    if credits is not None:
        with open(CREDITS, "w", encoding="utf-8") as f:
            json.dump(credits, f, indent=2, ensure_ascii=False); f.write("\n")
    print(f"wrote {os.path.relpath(a.ledger, L.ROOT)} and {len(writes)} LOG.md header(s)")


if __name__ == "__main__":
    main()
