# Grokbot appearance research, picked up by Claude (Dec 2, 2026)

Grokbot never delivered. Claude ran its brief (`agents/grokbot/tasks/`) on Dec 2 as four web-research batches: 22 files in `datasets/players/<id>/appearance.grok.json`, each with 4–9 sources. Every colour hex is `null` except Shelton's navy kit (`#1e2638`, read from named frames in his `style.json`): no public page states a hex, so colours are written in words in `notes` (STANDING-RULES 1). No pre-serve video has a checked timestamp. ATP profile pages did not load for the fetchers: heights come from ATP data on tournament sites (croatiaopen.hr, mallorcachampionships.com) and Wikipedia.

## What reaches the game (`tools/grokbot/import_appearance.py` → `src/players/looks.research.js`)
- A null keeps the hand-made value. Low-confidence files (or a low-confidence hair field) never redraw hair or headwear. A band with no researched colour keeps the hand-made colour (no default).
- Sinner and Alcaraz: look and kits stay Ryan's calls; research is reported only. Shelton's hair stays curly (Ryan, Nov 29).
- Changed in the game (MEASURED in the browser, all 22 load, 0 errors):
  - Zverev: long hair (ponytail, Sportskeeda AO 2025); pre-serve bounces 12–20 (Khachanov, Tennis365, Roddick quotes), so about 16 in game.
  - Djokovic: no headwear, short straight hair. Davidovich Fokina: long wavy hair, black band kept. Fritz: short straight hair. Shelton: navy hard kit (Paris 2026 final), sleeveless on clay.
  - Rackets: Kyrgios → Yonex EZONE 98 (Tennis Warehouse); Djokovic → all-black "Speed Legend" with gold (tennis.com May 2024, head.com).

## Findings for Ryan (not applied: no hex, low confidence, or his call)
| Pro | Finding | Source in the file |
|---|---|---|
| Fils | cornrows since Miami, Mar 2026 ("signature look", ATP news Aug 7 2026). The game has no braid drawing (Ryan asked to remove braids on Nov 29); he is drawn short. | fils |
| Alcaraz | latest look (Paris, Nov 2026): medium wavy hair, no band, short beard, thin chain. The game keeps Ryan's long-band look. | alcaraz |
| Zverev | band is black (US Open 2025) / dark (Roland-Garros), not white; colour not applied (no hex). | zverev |
| Fritz | signature band black in 2025-26 coverage; Ryan's Indian Wells clip shows white. | fritz |
| Tiafoe | headband matches the kit (red US Open 2025, blue Roland-Garros 2025), right arm sleeve, wristbands; lululemon since Jan 2025. | tiafoe |
| Djokovic | 2025 kits: black and gold (US Open), red and white (Roland-Garros); game has navy. | djokovic |
| Sinner | Roland-Garros 2025: green shirt, blue shorts (game clay kit differs). | sinner |
| de Minaur, Tien | caps (de Minaur forward most of his career; Tien orange forward cap in Ryan's Miami clip). Low confidence, not drawn. | de-minaur, tien |
| Mensik | Wikipedia 1.96 m; roster 1.93 m. | mensik |
| Davidovich Fokina | ATP data 1.80 m / 82 kg; roster 1.83 m / 79 kg. Cobolli: 1.83 m (settles 183 vs 173). | davidovich-fokina, cobolli |
| Medvedev | his 2025 T-Fight ID paint is blue with green; game paints black/white/red. | medvedev |
| Federer | chosen era 2006-09: he played the Six.One Tour 90 then; game uses the RF97 (2014+). | federer |
| Nadal | ritual order confirmed (Telegraph 2022): shoe tap, shorts, left then right shoulder, nose, left ear, nose, right ear, bounce; 2nd serve skips the shoulders. No source for licking fingers; no teal bandana in 2005-08 sources. | nadal |
