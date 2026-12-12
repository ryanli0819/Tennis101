"""Treats leaderboard: agents and teams, this week (last 7 days) and all time.

    python3 -I tools/treats/board.py [--json] [--ledger PATH]

--json prints the same data for the dashboard (agents/dashboard.html can also read agents/treats.json itself).
"""
import argparse, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ledger as L


def build(path):
    agents, teams = L.registry()
    led = L.load_ledger(path)
    week, allt = L.totals(led, teams, since=L.week_start()), L.totals(led, teams)
    lead_a, lead_t = L.top_of(week["agents"]), L.top_of(week["teams"])
    return {
        "weekFrom": L.week_start().isoformat(),
        "agents": [{"name": n, "title": agents.get(n, n), "week": week["agents"].get(n, 0), "all": p,
                    "golden": allt["golden"].get(n, 0)} for n, p in L.ranked(allt["agents"])],
        "teams": [{"id": k, "name": teams[k]["name"], "week": week["teams"].get(k, 0), "all": p}
                  for k, p in L.ranked(allt["teams"]) if k in teams],
        "firstPick": lead_a, "effortBumpTeam": lead_t,
        "latest": list(reversed(led.get("treats", [])))[:5],
    }, agents, teams


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--ledger", default=L.LEDGER)
    a = ap.parse_args()
    b, agents, teams = build(a.ledger)
    if a.json:
        print(json.dumps(b, indent=2, ensure_ascii=False)); return
    print(f"TREATS BOARD  (week = {b['weekFrom']} .. today; treat 1, big treat 3, golden racket 5)")
    print("\nAgents                  week   all  golden")
    for r in b["agents"] or []:
        print(f"  {r['title']:21s} {r['week']:4d} {r['all']:5d}  {'*' * r['golden']}")
    if not b["agents"]: print("  (no treats yet)")
    print("\nTeams                   week   all")
    for r in b["teams"]:
        print(f"  {r['name']:21s} {r['week']:4d} {r['all']:5d}")
    if not b["teams"]: print("  (no treats yet)")
    fp, et = b["firstPick"], b["effortBumpTeam"]
    print(f"\nFirst pick of the backlog this week: {agents.get(fp, fp) if fp else 'nobody (no leader yet)'}")
    print(f"Runs one effort level higher next night: {teams[et]['name'] if et else 'nobody (no leader yet)'}")
    if b["latest"]:
        print("\nLatest treats")
        for t in b["latest"]:
            print(f"  {t['date']}  {t['size']:13s} {t['to']:20s} {t['for']}")


if __name__ == "__main__":
    main()
