# Tennis101 version history

Newest first. Each version is a git tag (`vX.Y.Z`) with the approximate time it was published (Eastern time, to the hour).

## Unreleased
- Two more automatic checks guard the left-handers' pre-serve ball bounce: the borrowed bounce arms must be mirrored for Shelton, Tien and Nadal, and the hand that bounces the ball must point out on the side of his tossing hand. Nothing you see changes; the checks only catch a future change that would undo it. (Dec 8, 5:27 PM · Player Artist, HQ-20261207-001.PM.17b-r1, pending review)
- Captured serves are now drawn through one shared court flip: every pro's racket hand comes from his real playing hand, so left-handers (Shelton, Tien, Nadal) can serve with a borrowed right-hander's motion without a second mirror or swapped legs, and on today's serves nothing you see changes (checked against the previous version for all 22 pros, both serves, both ends). A frame of motion data with a joint missing is skipped whole instead of drawing a broken figure. (Dec 8, 4:34 PM · Player Artist, HQ-20261207-001.PM.17b, pending review)
- Paint-order check updated: the automatic check that the arms and legs are drawn in the right order, and that a near-tie never flickers, is re-measured on the current 0.87 body proportions and also checks the mirrored (left-handed) side; nothing in the game changes. (Dec 8, 6:53 AM · Player Artist, HQ-20261207-001.PM.8)
- Controls: Ryan's desktop map, checked key by key: WASD moves you (8 ways, same speed), ← → aim and pick the shot direction, Space slides, Shift split-steps and E slices; E is now the only key that picks the slice serve while you choose your serve (F flat, R kick; C no longer does anything, and the serve menu note reads F · E · R). A split step timed to land as your opponent hits gives your first push-off a burst (+5 Agility points, even past the usual 20-point limit); a mistimed one costs the same. After a serve is hit, the receiver (you or the computer, online too) can't start moving for 0.18 s, the reaction time measured in pro returners; after that the computer still needs its read of the serve, which is shorter the better its Reflexes. A split step now counts only for the point you made it in; it no longer gives a free PERFECT SPLIT and burst on later points. (Dec 8 · Controls Designer with Skills Coach and Serve Controller, HQ-20261207-002)
- You walk out onto the court before your first point: in first person, from the tunnel, past the bench and the coin toss, to the first ball, in the stadium of the venue you chose (Wimbledon, Roland-Garros, US Open or Australian Open; the same single choice that picks the surface and the locker room). Every pro carries his bag on his own shoulder and waves with his own hand; the scene is drawn crisp and pixel-sharp with no text. Any key or tap skips it. Online matches skip it. The order of the beats comes from public walk-out footage (sources in datasets/walkon/SOURCES.md); everything not from film is labelled game design. (Dec 7, 11 PM · Grokbot walk-on from film with Kyle, pending review)
- The locker room is now a 3D gallery of the 22 pros, one for each court venue: after the match settings you pick Wimbledon, Roland-Garros, US Open or Australian Open (the venue sets the surface), then walk into that venue's own locker room (its own wall, locker colours, floor, banner and light). Scroll the pros sideways (arrows, A/D, wheel, drag or tap); the one you pick turns around into his signature pose (arms crossed; Fils arms relaxed), and a panel shows his Height, Weight, Reach, hand, top speed, acceleration and skills in his favourite colour with a pixel head portrait. Picking the same pro again keeps him turned. The opponent and first-serve choices sit under the gallery, and online a guest sees the host's venue and picks a pro, then waits. Pro bodies in the gallery for 20 pros are ESTIMATED from few frames; venue art and colours are game design. The match itself is unchanged (slowest-5% frame time 8.73 ms vs main 8.88 ms, 4 paired runs on a 400×800 2× screen). (Dec 7, 11 PM · Kyle for Ryan, locker room build, pending review)
- The grass court is a shade darker, so the yellow ball stands out clearly against it (at least three times as bright as the court in every view we checked) and still reads as grass, with the mowing stripes and the worn tan patches. Clay and hard courts are unchanged. (Nov 29, 10 PM · Court & Venue Designer, HQ-20261129-006, pending review)
- Court lines and the ball now sit on the same fine pixel grid: a ball that lands on a line no longer looks half a pixel off it, slow lobs and tosses keep their smooth motion, far lines stay one crisp pixel with no grey fringe, the slanted sidelines now draw as continuous lines, the stands' shade still falls across the lines on clay and grass, and the serve-cam inset is unchanged. Speed is ESTIMATED, not measured faster: in paired runs of the final version against main on 2× screens the frame-rate tier held at 60 every time; the slowest-10% frame time was +1.2 ms on a wide screen (hard court, 4 runs; clay +2.1 ms, 2 runs) and +0.6 ms on a phone-size screen (hard; clay −1.6 ms), measured while the test machine was heavily loaded by other jobs (load 12–22), so these are rough. (Nov 29, 7 PM · Court & Venue Designer, HQ-20261118-003)
- The scoreboard stays readable during a point: the thin top row no longer fades while a point is played; it now darkens behind its text instead, so the score, names and call can be read at a glance over the crowd on every screen size. Between points its backing is a little darker too. It still takes no taps. (Nov 29, 8 PM · Front-end Menus Builder, HQ-20261118-002)
- A clear screen while you play: every on-screen button is gone during a match (Pause, Slide, Split step, Slice, Point and Undo), and the scoreboard is now one thin row across the very top that taps pass straight through and that darkens behind its text while a point is played. On phones no text can be selected by accident; a two-finger tap pauses. (Nov 29, 7 PM · Front-end Menus Builder, HQ-20261118-002)
- Ball-size check updated: the automatic check that the far ball is drawn at its real size now understands the bigger near-side ball, so it passes again; nothing in the game changes. (Nov 29, 7 PM · Ball Physicist, HQ-20261129-003.GP.3)
- Choose where your shot goes: as the ball comes to you, 2–4 shot routes are drawn on the court (a marker shaped like an arrow for each direction, and three small arrows beside your player showing which one is on). Flick up-left, up or up-right on a phone, or press ←, ↑ or → on the keyboard, to pick one; your swing sends the ball there, with the routes and the chance of a miss worked out from how you meet the ball (the groundwork just below, which this switches on). If you don't pick, the ball goes down the middle; ↓ goes back to the middle. Your serve aiming, the computer's shots and every other control are unchanged. (Nov 29, 7 PM · Controls Designer, HQ-20261129-003.GP.1, pending review)
- Shots you can aim (groundwork): the game can now work out the 2–4 shots you could really hit from where and how you meet the ball (late, early, high, low, off balance, forehand or backhand, your hand and your Control skill), and send the ball near the one you pick, missing more often on the risky ones. How high you meet the ball now comes from the ball's real flight, measured against each player's own shoulder and knee height, so a ball above the shoulder or below the knee takes away the shots you couldn't make from there. The on-screen route picker (just above) now uses this groundwork. (Nov 29, 8 PM · Ball Physicist, HQ-20261129-003.GP.2)
- The ball is its real size at every distance: the ball and its shadow are drawn at a real ball's 6.7 cm instead of about three times bigger, so it shrinks properly toward the far end and a ball on a far line sits on the line instead of spilling past it. (Nov 18, 5 PM · Ball Physicist, HQ-20261118-003, pending review)
- Phone moves without buttons: on a phone you can now split step with a double-tap, slide with a short flick down, and arm a slice for your next shot with a short flick sideways (the ring around your player turns white while it is armed; flick sideways again to cancel). Dragging still moves your player, and the keyboard keys are unchanged. (Nov 18, 5 PM · Controls Designer, HQ-20261118-002, pending review)
- Every pro serves with his own captured motion: all 22 players in the locker room use a serve taken from checked footage. Speed, spin and serve type are unchanged, because the footage did not measure them. A player with only one filmed serve (Fils) uses it for both. (Nov 11, 6 PM · captured serves)

A new version is published only once **5 or more changes** have built up. Until then, each change waits in [`contemporary/`](contemporary/). The Version Keeper manages this (rules: `agents/version-keeper/PROMPT.md`).

## v0.11.0 — Nov 11, 2026, 2 PM
- The serve starts side-on: Like the pros in Ryan's serve compilation, the server starts turned at an angle to the court, front shoulder and front foot toward the net, and only turns square to the net as he swings up to hit. (Nov 4, 7 PM · Claude for Ryan, 8a979e2)
- The server looks at his target: Before the toss the server's head turns toward the service box he is aiming at, looks up at the ball during the toss, and back at the box after contact. (Nov 4, 7 PM · Claude for Ryan, 8a979e2)
- The racket stays in the right hand on both sides: Serving from the ad (left) side no longer flips the server into a left-hander. Sinner and Alcaraz hold the racket in their right hand from both sides, stand side-on the same way, and only turn their head toward the box they serve to. (Nov 11, 2 PM · Claude for Ryan, 0957229)
- One shadow per player and per ball: Under the night floodlights a player now casts one shadow instead of four, and the ball one instead of several; the extra dark patch under each player's feet is gone too. (Nov 11, 2 PM · Claude for Ryan, 0957229)
- Rounder bodies that turn: Arms, legs, torso, shorts and head are shaded like round shapes under the light instead of flat boxes. When a player turns, by running sideways or taking the racket back, the seams, collar and logo slide round the body, so you can see him rotate. (Nov 11, 2 PM · Claude for Ryan, 0957229)

## v0.10.0 — Nov 2, 2026, 10 AM
- Arms in front of the body: Seen from behind, an arm that reaches in front of the body (to the racket's throat, across for a backhand, in the follow-through) is hidden by the torso, with only the top of the arm showing at the shoulder, instead of being painted across the player's back. (Nov 1, 7 PM · Claude for Ryan, 7c9c31b)
- A real bounce routine: Before serving, the hand pushes the ball down and meets it on the way back up, the knees give a little and the body leans over the ball. (Nov 1, 7 PM · Claude for Ryan, 7c9c31b)
- Sinner's serve, fluent: Sinner's first serve now comes from his slow-motion clip seen from behind: about nine times more frames per second than before and far less jitter, still at real speed. (Nov 1, 7 PM · Claude for Ryan, 7c9c31b)
- A low return stance: While the opponent gets ready to serve, the receiver squats low with feet wide, bends forward over the knees with the racket out in front, and rocks gently from side to side. (Nov 1, 7 PM · Claude for Ryan, 7c9c31b)
- The server faces the crowd on his side: On the deuce side the server's body turns toward the outside of the court, his nearest stands; on the ad side the whole serve motion is mirrored, so it no longer faces the same way from both sides. (Nov 2, 10 AM · Claude for Ryan, 088e113)
- You can see the hand bounce the ball: Before serving, the player's hand snaps down at the wrist to push the ball into the ground and cocks back up to catch it, so it's clearly him bouncing the ball, not the ball bouncing by itself. (Nov 2, 10 AM · Claude for Ryan, 088e113)

## v0.9.0 — Nov 1, 2026, 7 PM
- Alcaraz serves his own way: Alcaraz now has his own full serve, built from analysis of his technique: hands raised to the chest before the toss, a pinpoint stance, the racket head cocked up, a short hitch at the trophy, a deep racket drop and an upright landing. His second serve tosses over his head, arches more and falls a little left. Every pro with a serve file serves his own way, from either end. (Oct 31, 6 PM · Claude for Ryan, 3bb52f6)
- The far server faces you: When the player at the far end serves with his own motion, you see him from the front, with his face, toss and racket on the correct sides. (Oct 31, 6 PM · Claude for Ryan, 3bb52f6)
- Watch your opponent's whole serve: While you receive, a serve-cam window in the top-right corner zooms in on your opponent so you see the whole motion, from the bounces to the landing, while the main view stays on your side for the return. (Oct 31, 6 PM · Claude for Ryan, 3bb52f6)
- Alcaraz's current look: Alcaraz has his long, outgrown hair held back by a white hairband and a full beard. At the US Open he wears the grey-fade sleeveless top, black shorts and shoes, and a black sleeve on his racket arm, as in Ryan's clips. (Nov 1, 7 PM · Claude for Ryan, 3aaee70)
- Alcaraz's real serve: Alcaraz's first serve now comes from Ryan's video of him (Indian Wells, slow motion): the real toss, his feet coming together, the deep knee bend and a jump to contact at about 2.9 m. (Nov 1, 7 PM · Claude for Ryan, 3aaee70)
- Sinner's signature look: Sinner wears an oversized cap with bright ginger curls flaring out at the sides and the back of his neck, so you know him at a glance. (Nov 1, 7 PM · Claude for Ryan, 3aaee70)

## v0.8.0 — Oct 31, 2026, 6 PM
- You can tell a player's front from their back: Seen from the front, a player has a face (eyebrows, eyes, nose, mouth, a shadow under the cap), a V-neck with buttons, kneecaps and laced shoes. Seen from behind there's no face at all: hair or the cap's strap, a plain jersey with a spine seam, the backs of the knees and heel tabs on the shoes. (Oct 28, 10 PM · Claude for Ryan, 1ca9e4d)
- A different body for every direction: Running away shows the heels kicking up with the soles toward you; running toward you shows the knees driving; back-pedalling uses short, upright steps; running sideways turns the body so you see it in profile; short sideways moves are side-step shuffles. (Oct 29, 1 PM · Claude for Ryan, 2ced727)
- Players run in 20 smooth frames: Every run is a 20-frame stride: the planted foot sweeps back, the heel kicks up, the knee drives through, the body bounces twice per stride and the arms pump opposite the legs. Sinner glides on long strides; Alcaraz runs lower, quicker and bouncier. (Oct 29, 1 PM · Claude for Ryan, 2ced727)
- Smoother movement: When a player changes what they're doing (standing, side-stepping, running, planting, back-pedalling), the body blends into the new movement instead of snapping, and no longer flickers between standing and moving at walking pace. (Oct 31, 6 PM · Claude for Ryan, 0f4283b)
- A real, round ball: The ball is round now, a bit bigger than life so you can follow it: optic-yellow felt lit on one side and shaded on the other, a white seam that spins, a fuzzy edge, and a short trail when it flies fast. (Oct 31, 6 PM · Claude for Ryan, 0f4283b)
- Sunshine and shadows: Every player and the ball cast a shadow away from the light: long under the late-afternoon sun on clay, shorter under the summer sun on grass, four faint ones under the floodlights at night. The stands throw shade across part of the court, daytime courts get warm sunlight, and jerseys are lit on the sunny side. (Oct 31, 6 PM · Claude for Ryan, 0f4283b)

## v0.7.0 — Oct 28, 2026, 9 PM
- Smoother serves: Sinner's captured serves are smoothed and drawn on a curve between video frames, and the computer's serve has a real racket drop behind the back: one flowing motion from toss to finish. (Oct 28, 9 PM · Claude for Ryan, 759639e)
- More pixels on the players: Players and rackets are drawn at three times the court's pixel detail, so faces, hair, hands and the racket read clearly. (Oct 28, 9 PM · Claude for Ryan, 759639e)
- A racket that swings on the beat: The takeback starts as the ball comes, the racket loops and swings forward at the last moment, meets the ball at its own height, then follows through. (Oct 28, 9 PM · Claude for Ryan, 759639e)
- A slice you can read: The body tilts and the racket sweeps in one motion from about 2 o'clock (high, behind) to 4 o'clock for Sinner or 5 o'clock for Alcaraz (low, in front), with a faint trail. The computer decides early, so you can read its windup. (Oct 28, 9 PM · Claude for Ryan, 759639e)
- Slices float slower: A slice travels at about half the speed of a drive (about 14 m/s against 29 m/s) and still bounces low. (Oct 28, 9 PM · Claude for Ryan, 759639e)

## v0.6.0 — Oct 28, 2026, 10 AM
- Players run like players: Running frames: a 4-step run with swinging arms, a side-step shuffle, a back-pedal, a planted stance when changing direction, and a ready stance. (Oct 27, 10 PM · Claude for Ryan, direct commit)
- Slice to pull your opponent in: Hold E (or tap Slice) as you hit for a short, low slice; your opponent has to run up toward the net. (Oct 27, 10 PM · Claude for Ryan, direct commit)
- A packed stadium all around: An oval bowl of tiers surrounds the court, packed with people up to the roof, with aisles and floodlights at night. (Oct 27, 10 PM · Claude for Ryan, direct commit)
- Cleaner screen: No names over the players and no height/weight box; just a slim stamina strip, with tips popping up above the buttons. (Oct 28, 10 AM · Claude for Ryan, 9b44cd8)
- Detailed players: Twice the pixel detail on the players: textured hair and caps, faces, shaded jerseys with collars, wristbands, socks and proper shoes. (Oct 28, 10 AM · Claude for Ryan, 9b44cd8)
- A real racket: The racket has a handle, throat, frame and strings, and keeps its true shape from every camera angle and through every stroke. (Oct 28, 10 AM · Claude for Ryan, 9b44cd8)

## v0.5.0 — Oct 27, 2026, 11 PM
- WASD always moves; arrows or a click aim the serve: WASD now always moves your player, including walking to your serving spot before you serve. Aim your serve with the arrow keys or by clicking or tapping the service box. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- The whole serve, from the bounce: Every serve shows GET SET, then the ball bouncing, then the full windup and contact, with a close camera behind the server. V switches to first person. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- Serves curve like real ones: First serves skim low over the net and bend toward the line; second serves kick: a high arc, then a jump after the bounce. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- A real returner on the other side: The computer reads your toss and gets most serves back (about 93% of serves that land in). Aces are rare (about 4%) and need a perfect spot. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- Cleaner background: No stands or crowd behind the court; just the sky and the back wall, matched to each surface. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- Exit only where it belongs: No exit buttons on the welcome page or during a match. The locker room and the help guide have one. (Oct 27, 11 PM · Claude for Ryan, 6afc716)
- Outfits for each court: Sinner wears his real kits from the clips: all black on clay, navy and white on hard, all white on grass. (Oct 27, 11 PM · Claude for Ryan, 6afc716)

## v0.4.0 — Oct 27, 2026, 9 PM
- Points serve by themselves: About 4 seconds after each point the next serve comes by itself, with a READY countdown. No key needed. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- Aim your serve, with an ace chance: While you serve, A/D aims sideways and W/S sets the depth. A perfect spot with the receiver on the wrong side gives a big ace chance (stored in ACE_CHANCE). (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- Faults, double faults and lets: Serves can miss the box or hit the net; a second serve follows, and a second miss is a double fault. Lets are replayed, at each player's own let rate. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- Esc pauses; every screen has an exit: Esc opens Pause (Resume, New match, Exit to home). Setup screens have ✕ Exit, and the welcome page has Back to match. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- Faster movement and a slide: Base running speed is about 25% higher. Space slides in the direction you move: furthest on clay, least on grass. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- First-person view when you serve: From the countdown until just after you hit, you see the court through your own eyes at your pro's real eye height. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- A setting for each court: Grass is a summer afternoon (based on Ryan's references), clay a warm late afternoon, and hard a night session under floodlights. (Oct 27, 9 PM · Claude for Ryan, a8ea102)
- Sinner's real second serve: After a fault, Sinner serves with his real second serve, captured from video (toss over the head), instead of repeating his first. (Oct 27, 9 PM · Claude for Ryan, a8ea102)

## v0.3.0 — Oct 25, 2026, 2 PM
- The game opens on a welcome page: choose best of 3 or 5, then grass, red clay or hard, then enter the locker room and pick your pro. (Oct 25, 2 PM · Claude for Ryan, a2c842d)
- Skill points: 8 skills from 1 to 20, where every point adds the same step (for example, +2% top speed per Speed point). (Oct 25, 2 PM · Claude for Ryan, a2c842d)
- WASD controls: W toward the net, S back, A left, D right. How fast you move comes from the body and the Speed skill. (Oct 25, 2 PM · Claude for Ryan, a2c842d)
- Volleys out of the air, and a net camera that moves in when you pass the service line. (Oct 25, 2 PM · Claude for Ryan, a2c842d)
- Grass, red clay and hard courts change colour, pace and bounce height. (Oct 25, 2 PM · Claude for Ryan, a2c842d)
- Sinner serves with his real, captured motion: toss from his hand, contact at about 2.95 m. (Oct 25, 1 AM · Claude for Ryan, e9cdd3d)

## v0.2.1 — Oct 24, 2026, 11 PM
- HUD no longer shows player speed. It shows height, weight, stamina and split-step feedback only.
- Team of 10 nightly agents planned (`docs/agents/TEAM.md`).

## v0.2.0 — Oct 24, 2026, 9 PM
- You move Sinner yourself: arrow keys, or drag on the court.
- Movement comes from each player's real height and weight: top speed, first step, braking and reach.
- Momentum: changing direction means braking first. You can be wrong-footed.
- Split-step (Shift): time it with the opponent's hit for a faster first step.
- Stamina only partly comes back between points. Tired legs are slower.
- Placeholder hitting: you hit when the ball comes inside your reach ring.
- The page also runs as a plain local file.

## v0.1.0 — Oct 24, 2026, 9 PM
- Night-match pixel court, Sinner vs Alcaraz.
- Full scoring: deuce, advantage, tiebreak to 7 or 10, best of 3 or 5.
- Broadcast scoreboard in the bottom-left corner.
- Simulated rallies and manual test buttons.
- Playable copy: `backup/index-v1-scoreboard.html`.
