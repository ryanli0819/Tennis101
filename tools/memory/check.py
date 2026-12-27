"""Check the shared memory (agents/_shared/memory/) and the skills. Reads only; standard library only.

    python3 -I tools/memory/check.py

Fails (exit 1) when
- an approved feature has no skill folder, a field missing, or a quote that its skill does not repeat word for word;
- a skill has an Approval section but no entry in approved-features.json, or its frontmatter is broken;
- a skill, a lane or an approved entry names a file that does not exist (<id> and * match any name);
- a lane is missing from INDEX.md or from the table in CROSS-CHECK.md, or one of them names a lane that is not there.
"""
import datetime, glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MEM = os.path.join(ROOT, "agents", "_shared", "memory")
SKILLS = os.path.join(ROOT, ".claude", "skills")
LOCAL = ("build/", "datasets/video/", "datasets/inbox/", ".claude/launch.json")   # git-ignored: on one computer only, so never checked
APPROVED = ("id", "feature", "date", "quote", "source", "skill", "files", "lanes", "treat")
WAITING = ("id", "feature", "asked", "asked_in", "note")
bad = []


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def fail(where, what):
    bad.append(f"{os.path.relpath(where, ROOT)}: {what}")


def exists(path):
    pattern = re.sub(r"<[^>]*>", "*", path.split("?")[0].split("#")[0])
    return bool(glob.glob(os.path.join(ROOT, pattern)))


def named_files(text):
    """Repo paths inside `backticks`: a slash, and a file ending or a first folder that exists."""
    text = re.sub(r"```.*?```", "", text, flags=re.S)
    for span in re.findall(r"`([^`\n]+)`", text):
        for word in span.split():
            word = word.strip("\"',;:()")
            if "/" not in word or not re.match(r"^\.?[\w<*]", word) or "//" in word or "…" in word: continue
            if word.startswith(LOCAL): continue
            if re.search(r"\.[a-z][a-z0-9]{1,4}(\?.*)?$", word) or os.path.isdir(os.path.join(ROOT, word.split("/")[0])):
                yield word


def check_paths(path):
    text = read(path)
    for p in sorted(set(named_files(text))):
        if not exists(p): fail(path, f"names {p}, which does not exist")
    for link in re.findall(r"\]\(([^)\s]+)\)", re.sub(r"```.*?```", "", text, flags=re.S)):
        if "://" not in link and not os.path.exists(os.path.join(os.path.dirname(path), link.split("#")[0])):
            fail(path, f"links to {link}, which does not exist")


def frontmatter(path, folder):
    m = re.match(r"---\n(.*?)\n---\n", read(path), re.S)
    if not m: return fail(path, "has no frontmatter")
    f = dict(re.findall(r"^([\w-]+): *(.*)$", m.group(1), re.M))
    if f.get("name") != folder: fail(path, f"name is {f.get('name')!r}, the folder is {folder!r}")
    d = f.get("description", "").strip("\"' ")
    if not d: fail(path, "has no description")
    if len(d) > 1024: fail(path, f"description is {len(d)} characters, the limit is 1024")


def fields(where, entry, keys):
    name = entry.get("id") or "an entry"
    for k in keys:
        if k not in entry or (entry[k] in ("", [], None) and k != "treat"): fail(where, f"{name}: {k} is missing")
    return name


def main():
    index, cross = os.path.join(MEM, "INDEX.md"), os.path.join(MEM, "CROSS-CHECK.md")
    lanes = {f[:-3] for f in os.listdir(MEM) if f.endswith(".md")} - {"INDEX", "CROSS-CHECK"}
    listed = set(re.findall(r"^\| \[([\w-]+)\.md\]", read(index), re.M))
    asked = set(re.findall(r"^\| ([a-z][\w-]*) \|", read(cross), re.M))
    for where, seen in ((index, listed), (cross, asked)):
        for x in sorted(lanes - seen): fail(where, f"the lane {x} is missing")
        for x in sorted(seen - lanes): fail(where, f"names the lane {x}, which has no file")
    for f in sorted(os.listdir(MEM)):
        if f.endswith(".md"): check_paths(os.path.join(MEM, f))

    skills = sorted(d for d in os.listdir(SKILLS) if os.path.isdir(os.path.join(SKILLS, d)))
    text = {}
    for s in skills:
        path = os.path.join(SKILLS, s, "SKILL.md")
        if not os.path.exists(path):
            fail(os.path.join(SKILLS, s), "has no SKILL.md"); continue
        text[s] = read(path); frontmatter(path, s)
        for f in sorted(glob.glob(os.path.join(SKILLS, s, "**", "*.md"), recursive=True)): check_paths(f)

    where = os.path.join(MEM, "approved-features.json")
    try:
        data = json.loads(read(where))
    except ValueError as e:
        fail(where, f"is not valid JSON: {e}"); data = {}
    approved, waiting = data.get("approved", []), data.get("waiting", [])
    treats = {t["id"] for t in json.loads(read(os.path.join(ROOT, "agents", "treats.json"))).get("treats", [])}
    ids = [e.get("id") for e in approved + waiting]
    for x in sorted({str(i) for i in ids if ids.count(i) > 1}): fail(where, f"{x} is listed twice")
    for e in approved:
        name, skill = fields(where, e, APPROVED), e.get("skill")
        try: datetime.date.fromisoformat(str(e.get("date")))
        except ValueError: fail(where, f"{name}: the date is not YYYY-MM-DD")
        if skill not in text: fail(where, f"{name}: there is no skill folder .claude/skills/{skill}")
        else:
            part = re.search(r"^## Approval\n(.*?)(?=^## |\Z)", re.sub(r"```.*?```", "", text[skill], flags=re.S), re.S | re.M)
            if not part or str(e.get("quote")) not in part.group(1): fail(where, f"{name}: the Approval section of {skill} does not hold his quote")
        for f in e.get("files") or []:
            if not exists(f): fail(where, f"{name}: names {f}, which does not exist")
        for x in e.get("lanes") or []:
            if x not in lanes: fail(where, f"{name}: there is no lane {x}")
        if e.get("treat") and e["treat"] not in treats: fail(where, f"{name}: the treat {e['treat']} is not in agents/treats.json")
    for e in waiting:
        name = fields(where, e, WAITING)
        if "skill" in e: fail(where, f"{name}: is waiting for approval but names a skill")
    for s, t in text.items():
        if re.search(r"^## Approval$", re.sub(r"```.*?```", "", t, flags=re.S), re.M) and s not in {e.get("skill") for e in approved}:
            fail(os.path.join(SKILLS, s, "SKILL.md"), "has an Approval section but no approved entry")

    for t in sorted(treats - {e.get("treat") for e in approved}): print(f"note: treat {t} has no approved feature yet; the user loved something that has no skill")
    for b in bad: print("FAIL " + b)
    print(f"{len(lanes)} lanes, {len(skills)} skills, {len(approved)} approved, {len(waiting)} waiting: " + (f"{len(bad)} problem(s)" if bad else "OK"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
