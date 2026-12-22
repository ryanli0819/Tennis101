"""Build the playable demo as a Claude artifact ("Tennis101 Demo"), so it opens inside the Claude app beside HQ.

    python3 -I tools/build_demo_artifact.py               build, then list what to publish
    python3 -I tools/build_demo_artifact.py --published   after publishing: remember what is live, so next time only changes are listed

Writes build/demo/: the whole game page, its scripts, the players' pictures and the joint data, everything it loads by itself.
Different from the website: no ?v= cache keys, no page policy of its own (the artifact host sets a stricter one), links that
exist only on the website point there, and online play is a link too (the host blocks every connection to other servers).
build/demo/files.json = { served path: sha256 }. Claude publishes the listed files after a release (publish_files; the first
time with mode "replace", later in patch mode with the paths under "remove").
"""
import hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build/demo")
LIVE = os.path.join(ROOT, "build/demo-live.json")
SITE = "https://ryanli0819.github.io/Tennis101/"
ABOUT = ("Tennis101, a pixel-art tennis game you play in the body of a real pro: pick one of 22 players, a stadium and the match length, then move, "
         "serve and hit against the computer with the keyboard or touch. A dark night-match look with a small scoreboard in the corner. Also: tennis video game, browser sports game.")

if "--published" in sys.argv:
    shutil.copy(os.path.join(OUT, "files.json"), LIVE); print("remembered as live"); sys.exit()


def swap(text, old, new):
    if text.count(old) != 1: sys.exit(f"the page changed, look at this again ({text.count(old)}x): {old[:90]}")
    return text.replace(old, new)


def away(path): return f'href="{SITE}{path}" target="_blank" rel="noopener"'


shutil.rmtree(OUT, ignore_errors=True)
files = {}


def put(path, data):
    dst = os.path.join(OUT, path); os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, "wb").write(data); files[path] = hashlib.sha256(data).hexdigest()


html = open(os.path.join(ROOT, "index.html")).read()
scripts = re.findall(r'<script src="(src/[^"?]+)(?:\?v=[^"]*)?"></script>', html)
html = re.sub(r'(<script src="src/[^"?]+)\?v=[^"]*"', r'\1"', html)
html, n = re.subn(r'(<!-- LOCKED DOWN[^\n]*-->\n)?<meta http-equiv="Content-Security-Policy"[^>]*>\n', "", html)
if n != 1: sys.exit("no page policy found: look at the top of index.html")
html = swap(html, "</title>\n", f'</title>\n<meta name="claude:search" content="{ABOUT}">\n')
put("index.html", html.encode())
for s in scripts:
    src = open(os.path.join(ROOT, s)).read()
    if s == "src/start/flow.js":
        for p in ("presentation/", "src/serve/motion/viewer.html", "agents/dashboard.html"): src = swap(src, f'href="{p}"', away(p))
        src, n = re.subn(r',\s*\{ value: "net", html: "[^"]*" \}\]', "]", src)      # no online card ...
        if n != 1: sys.exit("the online card changed: look at src/start/flow.js")
        src = swap(src, '<div class="sf-mini" id="sfNetRole" hidden>', f'<div class="sf-mini">Play a friend online on <a {away("")}>the website</a></div><div class="sf-mini" id="sfNetRole" hidden>')      # ... a link instead
    put(s, src.encode())
sprites = json.load(open(os.path.join(ROOT, "assets/sprites/manifest.json")))
pictures = sorted(set(re.findall(r"assets/sprites/[A-Za-z0-9_./-]+", json.dumps(sprites))))
for f in ["assets/sprites/manifest.json", "datasets/anatomy/joints.json", *pictures]: put(f, open(os.path.join(ROOT, f), "rb").read())
json.dump(files, open(os.path.join(OUT, "files.json"), "w"), indent=1)

live = json.load(open(LIVE)) if os.path.exists(LIVE) else {}
send = [f for f in files if live.get(f) != files[f]]
print(f"{len(files)} files, {sum(os.path.getsize(os.path.join(OUT, f)) for f in files) / 1e6:.1f} MB; to publish: {len(send)}; to remove: {[f for f in live if f not in files]}")
print("\n".join(send))
