# Serve types per pro: measured in the game (Dec 6, 2026)

Measured in the browser (`tennis101` preview, port 8101) by stepping `stepRally` at 240 Hz with the pro serving from the far deuce court to the middle of the near box (x 2.0, y −5.6), neutral skill points (10), full stamina, hard court unless noted, 10 serves per cell. Mix: 4000 draws of `pickServeKind`.

Each cell is **radar-equivalent km/h · bounce apex (m) · sideways break at the receiver (m)**. Break is measured from the straight line release → bounce, extended to where the receiver would hit: **+ = toward the receiver's right** (a right-handed receiver's forehand), − = toward his left (backhand).

| Pro | 1st mix flat/slice/kick % | 2nd mix flat/slice/kick % | 1st flat | 1st slice | 1st kick | 2nd kick | time to bounce, s (1st flat / 1st slice / 2nd kick) | over the net, m (flat / slice / kick) |
|---|---|---|---|---|---|---|---|---|
| sinner | 51/35/15 | 7/18/75 | 199 · 0.98 · 0.12 | 178 · 1.1 · 0.63 | 164 · 2.03 · -0.73 | 152 · 2.03 · -0.75 | 0.42 / 0.47 / 0.55 | 1.1 / 1.24 / 1.57 |
| alcaraz | 35/44/21 | 13/29/57 | 188 · 0.96 · 0.12 | 168 · 1.08 · 0.62 | 161 · 1.97 · -0.74 | 153 · 1.97 · -0.74 | 0.45 / 0.5 / 0.55 | 1.09 / 1.24 / 1.56 |
| zverev | 60/30/10 | 4/9/87 | 207 · 1 · 0.12 | 185 · 1.13 · 0.65 | 171 · 2.08 · -0.75 | 153 · 2.08 · -0.73 | 0.41 / 0.46 / 0.55 | 1.11 / 1.24 / 1.56 |
| djokovic | 50/35/15 | 8/19/73 | 193 · 0.98 · 0.12 | 172 · 1.09 · 0.63 | 159 · 2 · -0.73 | 149 · 2 · -0.77 | 0.44 / 0.49 / 0.56 | 1.1 / 1.25 / 1.56 |
| fritz | 49/35/15 | 8/18/75 | 201 · 0.99 · 0.12 | 179 · 1.12 · 0.66 | 166 · 2.06 · -0.75 | 155 · 2.06 · -0.74 | 0.42 / 0.47 / 0.55 | 1.11 / 1.25 / 1.55 |
| de-minaur | 50/36/14 | 9/20/71 | 190 · 0.96 · 0.12 | 170 · 1.08 · 0.66 | 157 · 1.97 · -0.75 | 148 · 1.97 · -0.75 | 0.44 / 0.5 / 0.57 | 1.11 / 1.23 / 1.57 |
| medvedev | 50/36/14 | 4/10/86 | 200 · 1 · 0.12 | 179 · 1.13 · 0.63 | 166 · 2.08 · -0.76 | 149 · 2.08 · -0.76 | 0.42 / 0.47 / 0.57 | 1.11 / 1.25 / 1.55 |
| shelton (L) | 36/50/15 | 10/54/35 | 197 · 0.99 · -0.12 | 176 · 1.11 · -0.66 | 178 · 2.04 · 0.75 | 170 · 2.04 · 0.74 | 0.43 / 0.48 / 0.5 | 1.09 / 1.23 / 1.55 |
| tiafoe * | 49/35/16 | 8/17/75 | 215 · 0.98 · 0.12 | 193 · 1.09 · 0.66 | 178 · 2 · -0.7 | 169 · 2 · -0.73 | 0.39 / 0.44 / 0.5 | 1.12 / 1.23 / 1.55 |
| paul * | 50/35/16 | 8/17/75 | 207 · 0.97 · 0.12 | 185 · 1.08 · 0.64 | 171 · 1.98 · -0.78 | 161 · 1.98 · -0.76 | 0.41 / 0.46 / 0.52 | 1.11 / 1.24 / 1.57 |
| auger-aliassime | 61/29/10 | 12/29/60 | 203 · 0.99 · 0.11 | 182 · 1.11 · 0.67 | 173 · 2.04 · -0.72 | 164 · 2.04 · -0.75 | 0.41 / 0.46 / 0.51 | 1.11 / 1.24 / 1.57 |
| mensik (2nd *) | 60/30/10 | 7/18/75 | 215 · 0.99 · 0.12 | 193 · 1.11 · 0.68 | 178 · 2.04 · -0.77 | 166 · 2.04 · -0.72 | 0.39 / 0.44 / 0.51 | 1.09 / 1.24 / 1.55 |
| lehecka * | 51/35/15 | 8/17/75 | 207 · 0.97 · 0.12 | 185 · 1.08 · 0.64 | 171 · 1.98 · -0.78 | 161 · 1.98 · -0.73 | 0.41 / 0.46 / 0.52 | 1.11 / 1.24 / 1.57 |
| fils (1st *) | 50/35/15 | 9/16/75 | 208 · 0.97 · 0.12 | 186 · 1.08 · 0.64 | 172 · 1.98 · -0.77 | 147 · 1.98 · -0.73 | 0.4 / 0.45 / 0.58 | 1.09 / 1.22 / 1.54 |
| cobolli | 35/46/20 | 6/15/79 | 183 · 0.96 · 0.12 | 164 · 1.08 · 0.67 | 151 · 1.97 · -0.75 | 139 · 1.97 · -0.72 | 0.46 / 0.52 / 0.61 | 1.1 / 1.23 / 1.55 |
| davidovich-fokina * | 50/36/14 | 9/16/75 | 203 · 0.96 · 0.12 | 181 · 1.08 · 0.62 | 168 · 1.97 · -0.77 | 157 · 1.97 · -0.74 | 0.42 / 0.46 / 0.54 | 1.09 / 1.22 / 1.55 |
| nakashima * | 51/35/15 | 8/17/75 | 211 · 0.98 · 0.12 | 188 · 1.09 · 0.66 | 174 · 2 · -0.74 | 165 · 2 · -0.79 | 0.4 / 0.45 / 0.51 | 1.1 / 1.22 / 1.54 |
| tien (L) * | 35/50/15 | 4/21/75 | 191 · 0.96 · -0.12 | 171 · 1.07 · -0.66 | 158 · 1.95 · 0.74 | 146 · 1.95 · 0.74 | 0.44 / 0.49 / 0.58 | 1.1 / 1.24 / 1.56 |
| jodar * | 50/36/15 | 8/18/75 | 191 · 0.98 · 0.12 | 171 · 1.1 · 0.67 | 158 · 2.03 · -0.72 | 146 · 2.03 · -0.74 | 0.44 / 0.49 / 0.58 | 1.09 / 1.24 / 1.55 |
| **kyrgios** | 70/25/5 | 46/45/10 | 203 · **0.79** · 0.13 | 182 · 1.11 · 0.64 | 172 · 2.04 · -0.75 | 164 · 2.04 · -0.74 | 0.41 / 0.46 / 0.51 | 1.11 / 1.24 / 1.55 |
| **nadal (L)** | 15/54/31 | 0/40/60 | 190 · 0.97 · -0.12 | 170 · 1.08 · **-1.04** | 163 · 1.98 · **1.24** | 155 · 1.98 · **1.19** | 0.44 / 0.5 / 0.54 | 1.1 / 1.22 / 1.56 |
| federer | 50/35/15 | 11/26/64 | 192 · 0.97 · 0.12 | 171 · 1.08 · 0.63 | 160 · 1.98 · -0.74 | 152 · 1.98 · -0.74 | 0.44 / 0.49 / 0.55 | 1.12 / 1.23 / 1.55 |

`*` = no sourced speed: the game keeps its old body-based serve speed (40 / 32 m/s mean flight + POWER), so the fastest unsourced pros (Tiafoe, Mensik's 2nd) come from body weight, not radar data. (L) = left-handed: the breaks flip sign.

Surface (bounce apex / height at the receiver, m): Nadal 2nd kick hard 1.98 / 1.22, clay 2.23 / 1.23, grass 1.72 / 1.24. Nadal slice hard 1.08, clay 1.20, grass 0.97. Kyrgios flat hard 0.79, clay 0.85, grass 0.73. Sinner flat hard 0.98, clay 1.06, grass 0.91.

Toss and contact spot (stepped through the real serve clips, metres in the server's frame, toward his racket side / into the court): Nadal flat 0.03 / 0.61, slice 0.23 / 0.50, kick −0.17 / 0.25 (no offsets: −0.01 / 0.45). The ball-to-wrist gap at contact is the same as without the offsets for every pro checked (Nadal, Shelton, Sinner, Kyrgios, Zverev, Alcaraz).

Note: the Serve skill still adds 0.9 m/s per point of mean flight (≈ +4.3 km/h radar per point) on top of the sourced speed; a pro with Serve 16 in the locker room serves ~26 km/h above his real average.

## Your pick and serve capability (Dec 6, second pass)

Ryan: you choose your own serve type before every serve, and each pro is stronger at the types he hits most.

- **Pick**: F flat · C slice · R kick (keyboard), or a flick on touch (down = flat, sideways = slice, up = kick), from GET SET until the toss leaves the hand. Nothing picked = the recommendation (★): the type he uses most on that serve (`recommendServe`, from his mix). Desktop shows the type in the GET SET line; on every screen the aim cross and a short mark on the baseline take the type's colour (flat white, slice cyan, kick yellow). Phones show no text.
- **Capability** (`capability` in serve.json, GAME-DESIGN): (0.6 × 1st-serve share + 0.4 × 2nd-serve share) / his most-used type. It follows the mix, so it is only as film-based as the mix: the mix is a rule from his SOURCED speeds plus Ryan's calls, because no public source counts serve types per player. Once film counts exist (e.g. tagged by the watch-tennis-video skill), put them in the mix and the capability follows.
- **Effect** (`SERVE_CAP` in index.html, GAME-DESIGN): at capability 0, speed × 0.92, break and jump × 0.65 (a kick's bounce falls toward 0.5), aim scatter × 1.4, net faults × 1.6; linear in between. It applies to every server: you, the computer and online.
- **Spot** (`SERVE_SPOT`, GAME-DESIGN): slice from 0.45 m wider, kick from 0.35 m closer to the centre mark, flat from the usual spot (0.9 m out). The computer walks there during GET SET (it stops within ~0.1 m); you see the mark and walk there yourself (no automated movement).

Measured (browser, hard, neutral skills, the far pro serving 1st serves to the deuce box, 3000 serves per cell). Each cell: capability · radar-equivalent km/h · fault % · sideways break after the bounce, m · bounce factor (`kick.up`, × 3.6 × surface for the apex). Before capability, every pro's 1st serves faulted ~35–38 % whatever the type.

| pro | ★ 1st / 2nd | flat | slice | kick |
|---|---|---|---|---|
| sinner | flat / kick | 0.83 · 196 · 39 % · 0.11 · 0.51 | 0.71 · 174 · 40 % · 0.58 · 0.69 | 1.00 · 164 · 37 % · 0.75 · 1.48 |
| alcaraz | slice / kick | 0.66 · 183 · 41 % · 0.11 · 0.48 | 1.00 · 168 · 36 % · 0.65 · 0.68 | 0.87 · 159 · 36 % · 0.71 · 1.36 |
| zverev | flat / kick | 0.91 · 205 · 37 % · 0.12 · 0.53 | 0.52 · 178 · 43 % · 0.54 · 0.71 | 1.00 · 171 · 38 % · 0.75 · 1.54 |
| djokovic | flat / kick | 0.87 · 191 · 39 % · 0.11 · 0.50 | 0.75 · 169 · 41 % · 0.59 · 0.68 | 1.00 · 159 · 37 % · 0.75 · 1.45 |
| fritz | flat / kick | 0.86 · 198 · 40 % · 0.11 · 0.52 | 0.73 · 175 · 40 % · 0.59 · 0.71 | 1.00 · 166 · 36 % · 0.75 · 1.52 |
| de-minaur | flat / kick | 0.90 · 188 · 39 % · 0.12 · 0.48 | 0.78 · 167 · 40 % · 0.60 · 0.66 | 1.00 · 157 · 36 % · 0.75 · 1.41 |
| medvedev | flat / kick | 0.73 · 196 · 40 % · 0.11 · 0.53 | 0.58 · 173 · 42 % · 0.55 · 0.71 | 1.00 · 166 · 35 % · 0.75 · 1.54 |
| shelton (L) | slice / slice | 0.48 · 188 · 44 % · 0.10 · 0.52 | 1.00 · 176 · 38 % · 0.65 · 0.72 | 0.45 · 170 · 44 % · 0.61 · 1.31 |
| tiafoe * | flat / kick | 0.85 · 195 · 39 % · 0.11 · 0.50 | 0.71 · 172 · 41 % · 0.58 · 0.68 | 1.00 · 163 · 35 % · 0.75 · 1.45 |
| paul * | flat / kick | 0.85 · 195 · 37 % · 0.11 · 0.49 | 0.71 · 172 · 39 % · 0.58 · 0.67 | 1.00 · 163 · 35 % · 0.75 · 1.42 |
| auger-aliassime | flat / kick | 1.00 · 203 · 34 % · 0.12 · 0.52 | 0.73 · 178 · 42 % · 0.59 · 0.70 | 0.73 · 169 · 42 % · 0.68 · 1.40 |
| mensik | flat / kick | 1.00 · 215 · 36 % · 0.12 · 0.52 | 0.63 · 187 · 43 % · 0.57 · 0.69 | 0.92 · 177 · 38 % · 0.73 · 1.47 |
| lehecka * | flat / kick | 0.85 · 195 · 38 % · 0.11 · 0.49 | 0.71 · 172 · 41 % · 0.58 · 0.67 | 1.00 · 163 · 37 % · 0.75 · 1.42 |
| fils | flat / kick | 0.85 · 195 · 39 % · 0.11 · 0.49 | 0.71 · 172 · 41 % · 0.59 · 0.67 | 1.00 · 163 · 36 % · 0.75 · 1.42 |
| cobolli | slice / kick | 0.54 · 176 · 43 % · 0.10 · 0.48 | 0.76 · 160 · 40 % · 0.59 · 0.66 | 1.00 · 151 · 35 % · 0.75 · 1.41 |
| davidovich-fokina * | flat / kick | 0.85 · 195 · 38 % · 0.11 · 0.48 | 0.71 · 172 · 39 % · 0.58 · 0.66 | 1.00 · 163 · 35 % · 0.75 · 1.41 |
| nakashima * | flat / kick | 0.85 · 195 · 39 % · 0.11 · 0.50 | 0.71 · 172 · 41 % · 0.58 · 0.68 | 1.00 · 163 · 37 % · 0.75 · 1.45 |
| tien (L) * | slice / kick | 0.58 · 190 · 45 % · 0.10 · 0.48 | 0.98 · 176 · 36 % · 0.64 · 0.67 | 1.00 · 163 · 36 % · 0.75 · 1.38 |
| jodar * | flat / kick | 0.85 · 195 · 38 % · 0.11 · 0.51 | 0.71 · 172 · 41 % · 0.58 · 0.69 | 1.00 · 163 · 36 % · 0.75 · 1.48 |
| **kyrgios** | flat / flat | 1.00 · 203 · 35 % · 0.12 · 0.41 | 0.55 · 175 · 41 % · 0.55 · 0.69 | **0.12 · 160 · 50 % · 0.52 · 1.19** |
| **nadal (L)** | slice / kick | **0.18 · 178 · 49 % · 0.09 · 0.49** | 1.00 · 170 · 36 % · 1.04 · 0.69 | 0.86 · 161 · 37 % · 1.14 · 1.38 |
| federer | flat / kick | 0.98 · 191 · 37 % · 0.12 · 0.49 | 0.89 · 170 · 37 % · 0.62 · 0.68 | 1.00 · 160 · 37 % · 0.75 · 1.42 |

The first table above was measured before capability: a pro's main types are unchanged; his weak types are now slower, break less and fault more as shown here. 2nd serves fault 3–6 % for every type.

End to end (stepped at 240 Hz): you as Nadal, R pressed at GET SET → the toss, the arm and the flight are a kick (161 km/h, break 1.25 m); a pick after the toss release (motion t 0.159 s) is refused. Touch flicks up / sideways / down → kick / slice / flat. Kyrgios-vs-Nadal: the computer Nadal stepped to −0.65 m for a kick (spot −0.55), −1.26 m for a slice (spot −1.35), stayed at −0.9 m for a flat.
