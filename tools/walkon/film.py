#!/usr/bin/env python3
"""Films the opening walk-in from the command line (developer tool, not loaded by the game).

  python3 tools/walkon/film.py --times 0,0.5,1,2.6 --out /tmp/a.png              one sheet, 4 pictures a row
  python3 tools/walkon/film.py --range 16.4,21.2,0.4 --out /tmp/f.png            every 0.4 s from 16.4 to 21.2
  python3 tools/walkon/film.py --measure                                         numbers only (joint jumps, sliding feet, camera jumps, joints past a limit, body parts inside the racket; --until 10: only the first 10 s)
  python3 tools/walkon/film.py --time 8.4                                        what a frame costs up to 8.4 s, per shot: ms (the drawing calls) and msPainted (until the picture is there)
  python3 tools/walkon/film.py --body umpire --times 13,15 --views 0,45,90,180 --cell 360 --out /tmp/b.png    one person close up, turned round
                                                                                 (you, opp, umpire, kid, kid2, guest, child, security, guard0, guard1)
  python3 tools/walkon/film.py --js /tmp/a.js --out /tmp/c.png                   runs your own lines in the game with Bench, Film and RacketCheck loaded; they return { canvas, info }
  options: --me sinner --opp alcaraz --venue us-open --server 0 --size 1280x720 --cols 4 --cell 480   (phone: --size 844x390 or 390x844)

It serves THIS copy of the repository on a free port, opens it in a hidden Chrome with an empty profile of its own, and stops both
when the picture is there. Every worktree can film at the same time."""
import argparse, functools, http.server, json, os, pathlib, shutil, subprocess, sys, tempfile, threading, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parents[2]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ap = argparse.ArgumentParser()
for k, v in dict(me="sinner", opp="alcaraz", venue="us-open", server="0", size="1280x720", cols="4", cell="480", times="", range="", out="", body="", views="0,90,180,270", time="", wait="150", until="", js="").items(): ap.add_argument("--" + k, default=v)
ap.add_argument("--measure", action="store_true"); a = ap.parse_args()
if a.range:
    t0, t1, dt = map(float, a.range.split(",")); a.times = ",".join(f"{t0 + i * dt:.3f}" for i in range(int((t1 - t0) / dt + 1.001)))
if not a.times and not a.measure and not a.time and not a.js: sys.exit("say --times, --range, --measure, --time or --js")
if a.times and not a.out: sys.exit("say --out FILE.png")
got, done = {}, threading.Event()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(self):
        if self.path != "/__film/js": return super().do_GET()
        t = b"window.filmJob = async () => {\n" + pathlib.Path(a.js).read_bytes() + b"\n};"; self.send_response(200); self.send_header("Content-Type", "text/javascript; charset=utf-8"); self.send_header("Content-Length", str(len(t))); self.end_headers(); self.wfile.write(t)
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0)); name = self.path.rsplit("/", 1)[-1]; got[name] = body
        self.send_response(204); self.end_headers()
        if name == "done": done.set()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
w, h = a.size.split("x"); q = urllib.parse.urlencode(dict(me=a.me, opp=a.opp, venue=a.venue, server=a.server, times=a.times, cols=a.cols, cell=a.cell, body=a.body, views=a.views, w=w, h=h, measure=int(a.measure), time=a.time, until=a.until, js=int(bool(a.js))))
prof = tempfile.mkdtemp(prefix="film-")
p = subprocess.Popen([CHROME, "--headless=new", f"--user-data-dir={prof}", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--mute-audio", f"--window-size={w},{h}",
                      f"http://127.0.0.1:{srv.server_port}/tools/walkon/film.html?{q}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try: ok = done.wait(float(a.wait))
finally:
    p.terminate()
    try: p.wait(10)
    except subprocess.TimeoutExpired: p.kill()
    srv.shutdown(); shutil.rmtree(prof, ignore_errors=True)
if not ok: sys.exit(f"no picture after {a.wait} s")
if "picture" in got:
    out = pathlib.Path(a.out)
    if got["picture"][:2] == b"\xff\xd8": out = out.with_suffix(".jpg")
    out.write_bytes(got["picture"]); print("picture:", out)
info = json.loads(got.get("numbers", b"{}")); print(json.dumps(info, indent=1) if len(json.dumps(info)) < 6000 else json.dumps(info)); sys.exit(1 if isinstance(info, dict) and info.get("failed") else 0)
