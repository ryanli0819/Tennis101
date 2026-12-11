# Body Scout · log

New agent (created Nov 11, 2026 on Ryan's order). No runs yet.

## 2026-12-10 — player profiles for the locker room (Ryan: "fill in all the stats for each of these players")
- Data: `datasets/players/<id>/profile.json` for all 22 ROSTER pros: full name, born (date + place), plays, turned pro,
  career-high rank + date, current rank (ATP week of 2026-12-07; Federer and Nadal `null` + "retired"), titles,
  Grand Slam singles titles with the list, W–L, Olympic medals, coach (as of 2026-12-10), and a LINK to serve.json for
  serve speeds (not copied). Every value names its source (URL + retrieved 2026-12-10). Primary: the ATP Tour overview
  pages (read in the built-in browser; curl gets a Cloudflare 403). Backup: English Wikipedia (full names, slam lists,
  Olympic medals, retired dates, Jodar's turned-pro year). Contradictions are listed in each file (`contradictions`).
- Cross-check: W–L, titles, career high, current rank and birth date agree between ATP and Wikipedia for 21 of 22;
  Kyrgios's rank is 908 on ATP vs 912 (2 Nov) on Wikipedia (ATP kept).
- Load: `python3 -I datasets/players/tools/build_profiles.py` -> `src/players/profiles.js` (window.PlayerProfiles),
  loaded in index.html before gallery.js (?v=0.1.0). Never edit the output.
- Show: gallery.js `profileRows` + a PROFILE block under the skill bars (AGE, RANK, CAREER HIGH, TITLES, SLAMS, W–L,
  PLAYS, TURNED PRO; the slam list in the live text). It rolls in with the last stat row; S.rows stays 14.
  Portrait phones cap the panel at 48vh (scrolls). Checked at 1024x768, 390x844 and 844x390: no "—" for any of 22.
- SQLite: new tables `player_profiles` (22) and `profile_slams` (81) in data/schema.sql / build_db.py.
- Tests: `jsc tests/gallery/profile-rows.jsc.js` ALL PASS (9). The node suites (gallery-logic, browser.mjs) could not run
  here (no node); statRows and the 14-row reveal are unchanged.
- Next: re-run the profile pull each Monday after the ATP ranking update (ranks, W–L, titles change weekly);
  coach lines differ between ATP and Wikipedia for 11 pros, recheck them at the season start.
