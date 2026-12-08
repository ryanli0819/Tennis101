/* GENERATED FILE, DO NOT EDIT. Generator: src/body/tools/gallery-skeletons/generate.mjs (reproducible, no timestamp).
   GALLERY-ONLY data for GalleryPose.registerSkeletons; not loaded by the match; skeleton.js SKELETONS is untouched.
   Inputs (pinned): stage A d251c0ff3022c3ab66503b6b6744a4993bfc14b1629e22516d84788ac8588381
                    stage B 1976fdd51623372b77b4c27a388fcceaa2fd94a85f7bf822f3b4a903467845fc
                    overrides 310f531a98f958eadf186569854f49256dc2e9d61d9a22d312cfd9f9ffe37d10 (8 swaps, each ESTIMATED).
   Use: GalleryPose.registerSkeletons(GallerySkeletons.source, GallerySkeletons.entries)   (browser: <script src="src/body/gallery-skeletons.js"> after gallery-pose.js; node: require). */
(function (root) {
  const DATA = {
   "schema": "gallery-skeletons/1",
   "label": "GALLERY-ONLY bone tables for the 20 pros that have none in skeleton.js SKELETONS (alcaraz and sinner stay on main). Registered only by a gallery page or a test through GalleryPose.registerSkeletons; never loaded by the match. Every table is ESTIMATED / low n: not the real body.",
   "source": "RD stage A (sha256 d251c0ff) + RD stage B (sha256 1976fdd5) + overrides (sha256 310f531a), gallery-only, ESTIMATED, low n",
   "inputs": {
    "stageA": {
     "path": "tests/fixtures-002c/stageA_skeletons.json",
     "sha256": "d251c0ff3022c3ab66503b6b6744a4993bfc14b1629e22516d84788ac8588381",
     "rdDelivery": "HQ-20261201-002.RD.2 anatomy-lab/bone_tables/stageA_skeletons.json"
    },
    "stageB": {
     "path": "tests/fixtures-002c/stageB_skeletons.json",
     "sha256": "1976fdd51623372b77b4c27a388fcceaa2fd94a85f7bf822f3b4a903467845fc",
     "rdDelivery": "HQ-20261201-002.RD.2 anatomy-lab/bone_tables/stageB_skeletons.json"
    },
    "overrides": {
     "path": "src/body/tools/gallery-skeletons/overrides.jsonl",
     "sha256": "310f531a98f958eadf186569854f49256dc2e9d61d9a22d312cfd9f9ffe37d10",
     "lines": 8
    }
   },
   "handedness": "Right-handed for stage B per the roster flag recorded by RD (rosterHand); left only for Shelton, Tien, Nadal. At run time the racket side is HANDEDNESS.lefty(id) only (src/players/handedness.js); rosterHand here is a record, a test asserts they agree. bublik and cerundolo are not in the 22-pro roster and have no handedness row and no table: they are not here, pose() throws NO_BONE_TABLE for them (and HANDEDNESS.lefty throws for an unknown id: never a guessed hand).",
   "order": [
    "shelton",
    "tien",
    "nadal",
    "zverev",
    "medvedev",
    "cobolli",
    "fils",
    "tiafoe",
    "de-minaur",
    "jodar",
    "djokovic",
    "fritz",
    "auger-aliassime",
    "paul",
    "lehecka",
    "mensik",
    "davidovich-fokina",
    "nakashima",
    "federer",
    "kyrgios"
   ],
   "entries": {
    "shelton": {
     "heightM": 1.93,
     "heightLabel": "SOURCED: ATP Tour player profile, 193 cm (6'4\" (193 cm)); canonical https://www.atptour.com/en/players/ben-shelton/s0s1/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3388,
      "neck": 0.1612,
      "shoulder": 0.226,
      "upperArm": 0.1792,
      "forearm": 0.1642,
      "hand": 0.0542,
      "thigh": 0.2658,
      "shank": 0.2578,
      "foot": 0.1143
     },
     "pelvisM": 0.183,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 31.7,
     "ankleNeutralDeg": 59.9,
     "radiiM": {
      "thigh": 0.0975,
      "shank": 0.0618,
      "upperArm": 0.056,
      "forearm": 0.0463,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0637,
      "torsoDepth": 0.263
     }
    },
    "tien": {
     "heightM": 1.8,
     "heightLabel": "SOURCED: ATP Tour player profile, 180 cm (5'11\" (180 cm)); canonical https://www.atptour.com/en/players/learner-tien/t0ha/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3202,
      "neck": 0.139,
      "shoulder": 0.2079,
      "upperArm": 0.1583,
      "forearm": 0.1416,
      "hand": 0.041,
      "thigh": 0.2516,
      "shank": 0.2336,
      "foot": 0.099
     },
     "pelvisM": 0.171,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 40.5,
     "ankleNeutralDeg": 63.9,
     "radiiM": {
      "thigh": 0.0882,
      "shank": 0.0558,
      "upperArm": 0.0459,
      "forearm": 0.0378,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0576,
      "torsoDepth": 0.239
     }
    },
    "nadal": {
     "heightM": 1.85,
     "heightLabel": "SOURCED: ATP Tour player profile, 185 cm (6'1\" (185 cm)); canonical https://www.atptour.com/en/players/rafael-nadal/n409/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3226,
      "neck": 0.1472,
      "shoulder": 0.1899,
      "upperArm": 0.1523,
      "forearm": 0.1428,
      "hand": 0.0409,
      "thigh": 0.2471,
      "shank": 0.2345,
      "foot": 0.0963
     },
     "pelvisM": 0.176,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 38.5,
     "ankleNeutralDeg": 61.6,
     "radiiM": {
      "thigh": 0.0953,
      "shank": 0.0601,
      "upperArm": 0.0564,
      "forearm": 0.0463,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.062,
      "torsoDepth": 0.258
     }
    },
    "zverev": {
     "heightM": 1.98,
     "heightLabel": "SOURCED: ATP Tour player profile, 198 cm (6'6\" (198 cm)); canonical https://www.atptour.com/en/players/alexander-zverev/z355/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3175,
      "neck": 0.1581,
      "shoulder": 0.2136,
      "upperArm": 0.1391,
      "forearm": 0.1359,
      "hand": 0.0479,
      "thigh": 0.2528,
      "shank": 0.2336,
      "foot": 0.1022
     },
     "pelvisM": 0.188,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 27.4,
     "ankleNeutralDeg": 54.3,
     "radiiM": {
      "thigh": 0.098,
      "shank": 0.0624,
      "upperArm": 0.0545,
      "forearm": 0.0446,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0644,
      "torsoDepth": 0.266
     }
    },
    "medvedev": {
     "heightM": 1.98,
     "heightLabel": "SOURCED: ATP Tour player profile, 198 cm (6'6\" (198 cm)); canonical https://www.atptour.com/en/players/daniil-medvedev/mm58/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3239,
      "neck": 0.1289,
      "shoulder": 0.2411,
      "upperArm": 0.1593,
      "forearm": 0.1592,
      "hand": 0.0529,
      "thigh": 0.2563,
      "shank": 0.2382,
      "foot": 0.0964
     },
     "pelvisM": 0.188,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 35.5,
     "ankleNeutralDeg": 66,
     "radiiM": {
      "thigh": 0.0891,
      "shank": 0.0564,
      "upperArm": 0.0475,
      "forearm": 0.0396,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0614,
      "torsoDepth": 0.255
     }
    },
    "cobolli": {
     "heightM": 1.83,
     "heightLabel": "SOURCED: ATP Tour player profile, 183 cm (6'0\" (183 cm)); canonical https://www.atptour.com/en/players/flavio-cobolli/c0e9/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3289,
      "neck": 0.1453,
      "shoulder": 0.2136,
      "upperArm": 0.1613,
      "forearm": 0.1579,
      "hand": 0.0436,
      "thigh": 0.2547,
      "shank": 0.2452,
      "foot": 0.0934
     },
     "pelvisM": 0.174,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 31.7,
     "ankleNeutralDeg": 62.5,
     "radiiM": {
      "thigh": 0.0888,
      "shank": 0.0558,
      "upperArm": 0.0494,
      "forearm": 0.0403,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0576,
      "torsoDepth": 0.241
     }
    },
    "fils": {
     "heightM": 1.85,
     "heightLabel": "SOURCED: ATP Tour player profile, 185 cm (6'1\" (185 cm)); canonical https://www.atptour.com/en/players/arthur-fils/f0f1/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3061,
      "neck": 0.1483,
      "shoulder": 0.2136,
      "upperArm": 0.1308,
      "forearm": 0.1171,
      "hand": 0.0479,
      "thigh": 0.2564,
      "shank": 0.2427,
      "foot": 0.0995
     },
     "pelvisM": 0.176,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 44.2,
     "ankleNeutralDeg": 62.1,
     "radiiM": {
      "thigh": 0.0944,
      "shank": 0.0592,
      "upperArm": 0.0564,
      "forearm": 0.0463,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0611,
      "torsoDepth": 0.255
     }
    },
    "tiafoe": {
     "heightM": 1.88,
     "heightLabel": "SOURCED: ATP Tour player profile, 188 cm (6'2\" (188 cm)); canonical https://www.atptour.com/en/players/frances-tiafoe/td51/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3154,
      "neck": 0.1274,
      "shoulder": 0.2136,
      "upperArm": 0.1502,
      "forearm": 0.1386,
      "hand": 0.0387,
      "thigh": 0.2445,
      "shank": 0.239,
      "foot": 0.0775
     },
     "pelvisM": 0.179,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 19.7,
     "ankleNeutralDeg": 62.3,
     "radiiM": {
      "thigh": 0.0959,
      "shank": 0.0602,
      "upperArm": 0.0555,
      "forearm": 0.0451,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.062,
      "torsoDepth": 0.26
     }
    },
    "de-minaur": {
     "heightM": 1.83,
     "heightLabel": "SOURCED: ATP Tour player profile, 183 cm (6'0\" (183 cm)); canonical https://www.atptour.com/en/players/alex-de-minaur/dh58/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3256,
      "neck": 0.1342,
      "shoulder": 0.213,
      "upperArm": 0.1605,
      "forearm": 0.1635,
      "hand": 0.0446,
      "thigh": 0.2583,
      "shank": 0.239,
      "foot": 0.0979
     },
     "pelvisM": 0.174,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 37.1,
     "ankleNeutralDeg": 60,
     "radiiM": {
      "thigh": 0.086,
      "shank": 0.054,
      "upperArm": 0.0458,
      "forearm": 0.0375,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0558,
      "torsoDepth": 0.233
     }
    },
    "jodar": {
     "heightM": 1.91,
     "heightLabel": "SOURCED: ATP Tour player profile, 191 cm (6'3\" (191 cm)); canonical https://www.atptour.com/en/players/rafael-jodar/j0dz/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.313,
      "neck": 0.1696,
      "shoulder": 0.2179,
      "upperArm": 0.1396,
      "forearm": 0.1391,
      "hand": 0.0479,
      "thigh": 0.2569,
      "shank": 0.2361,
      "foot": 0.082
     },
     "pelvisM": 0.181,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 28.6,
     "ankleNeutralDeg": 63.5,
     "radiiM": {
      "thigh": 0.0869,
      "shank": 0.0544,
      "upperArm": 0.0478,
      "forearm": 0.0392,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0563,
      "torsoDepth": 0.234
     }
    },
    "djokovic": {
     "heightM": 1.88,
     "heightLabel": "SOURCED: ATP Tour player profile, 188 cm (6'2\" (188 cm)); canonical https://www.atptour.com/en/players/novak-djokovic/d643/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3226,
      "neck": 0.1449,
      "shoulder": 0.2395,
      "upperArm": 0.1445,
      "forearm": 0.1617,
      "hand": 0.0491,
      "thigh": 0.2571,
      "shank": 0.2447,
      "foot": 0.0997
     },
     "pelvisM": 0.179,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 42.4,
     "ankleNeutralDeg": 69.2,
     "radiiM": {
      "thigh": 0.094,
      "shank": 0.0592,
      "upperArm": 0.0517,
      "forearm": 0.0423,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0611,
      "torsoDepth": 0.254
     }
    },
    "fritz": {
     "heightM": 1.96,
     "heightLabel": "SOURCED: ATP Tour player profile, 196 cm (6'5\" (196 cm)); canonical https://www.atptour.com/en/players/taylor-fritz/fb98/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3199,
      "neck": 0.1494,
      "shoulder": 0.2136,
      "upperArm": 0.1605,
      "forearm": 0.1513,
      "hand": 0.0514,
      "thigh": 0.2522,
      "shank": 0.248,
      "foot": 0.0837
     },
     "pelvisM": 0.186,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 37.4,
     "ankleNeutralDeg": 61.6,
     "radiiM": {
      "thigh": 0.096,
      "shank": 0.0608,
      "upperArm": 0.0529,
      "forearm": 0.0431,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0627,
      "torsoDepth": 0.26
     }
    },
    "auger-aliassime": {
     "heightM": 1.93,
     "heightLabel": "SOURCED: ATP Tour player profile, 193 cm (6'4\" (193 cm)); canonical https://www.atptour.com/en/players/felix-auger-aliassime/ag37/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3373,
      "neck": 0.1704,
      "shoulder": 0.2227,
      "upperArm": 0.163,
      "forearm": 0.1546,
      "hand": 0.0475,
      "thigh": 0.265,
      "shank": 0.263,
      "foot": 0.0894
     },
     "pelvisM": 0.183,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 39.5,
     "ankleNeutralDeg": 54.9,
     "radiiM": {
      "thigh": 0.0975,
      "shank": 0.0618,
      "upperArm": 0.0531,
      "forearm": 0.0434,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0637,
      "torsoDepth": 0.263
     }
    },
    "paul": {
     "heightM": 1.85,
     "heightLabel": "SOURCED: ATP Tour player profile, 185 cm (6'1\" (185 cm)); canonical https://www.atptour.com/en/players/tommy-paul/pl56/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3283,
      "neck": 0.1188,
      "shoulder": 0.189,
      "upperArm": 0.1579,
      "forearm": 0.1493,
      "hand": 0.0369,
      "thigh": 0.2517,
      "shank": 0.2451,
      "foot": 0.0864
     },
     "pelvisM": 0.176,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 28.4,
     "ankleNeutralDeg": 60.9,
     "radiiM": {
      "thigh": 0.1018,
      "shank": 0.062,
      "upperArm": 0.0518,
      "forearm": 0.0426,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0611,
      "torsoDepth": 0.254
     }
    },
    "lehecka": {
     "heightM": 1.85,
     "heightLabel": "SOURCED: ATP Tour player profile, 185 cm (6'1\" (185 cm)); canonical https://www.atptour.com/en/players/jiri-lehecka/l0bv/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3169,
      "neck": 0.1496,
      "shoulder": 0.2032,
      "upperArm": 0.1585,
      "forearm": 0.1592,
      "hand": 0.055,
      "thigh": 0.2556,
      "shank": 0.2358,
      "foot": 0.1048
     },
     "pelvisM": 0.176,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 35.9,
     "ankleNeutralDeg": 63.8,
     "radiiM": {
      "thigh": 0.0934,
      "shank": 0.0592,
      "upperArm": 0.0509,
      "forearm": 0.0416,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0611,
      "torsoDepth": 0.252
     }
    },
    "mensik": {
     "heightM": 1.96,
     "heightLabel": "SOURCED: ATP Tour player profile, 196 cm (6'5\" (196 cm)); canonical https://www.atptour.com/en/players/jakub-mensik/m0ni/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3308,
      "neck": 0.136,
      "shoulder": 0.2136,
      "upperArm": 0.1527,
      "forearm": 0.1528,
      "hand": 0.0414,
      "thigh": 0.253,
      "shank": 0.2333,
      "foot": 0.0932
     },
     "pelvisM": 0.186,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 35.5,
     "ankleNeutralDeg": 63.9,
     "radiiM": {
      "thigh": 0.097,
      "shank": 0.0608,
      "upperArm": 0.051,
      "forearm": 0.0421,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0627,
      "torsoDepth": 0.261
     }
    },
    "davidovich-fokina": {
     "heightM": 1.8,
     "heightLabel": "SOURCED: ATP Tour player profile, 180 cm (5'11\" (180 cm)); canonical https://www.atptour.com/en/players/alejandro-davidovich-fokina/dh50/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3394,
      "neck": 0.1266,
      "shoulder": 0.211,
      "upperArm": 0.1553,
      "forearm": 0.1524,
      "hand": 0.0422,
      "thigh": 0.2535,
      "shank": 0.247,
      "foot": 0.0854
     },
     "pelvisM": 0.171,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 21.3,
     "ankleNeutralDeg": 59.3,
     "radiiM": {
      "thigh": 0.0936,
      "shank": 0.0594,
      "upperArm": 0.0513,
      "forearm": 0.0423,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0612,
      "torsoDepth": 0.254
     }
    },
    "nakashima": {
     "heightM": 1.88,
     "heightLabel": "SOURCED: ATP Tour player profile, 188 cm (6'2\" (188 cm)); canonical https://www.atptour.com/en/players/brandon-nakashima/n0ae/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.329,
      "neck": 0.1586,
      "shoulder": 0.2006,
      "upperArm": 0.1736,
      "forearm": 0.1455,
      "hand": 0.0479,
      "thigh": 0.2647,
      "shank": 0.2463,
      "foot": 0.0772
     },
     "pelvisM": 0.179,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 55.8,
     "ankleNeutralDeg": 64.1,
     "radiiM": {
      "thigh": 0.0949,
      "shank": 0.0592,
      "upperArm": 0.0517,
      "forearm": 0.0423,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0611,
      "torsoDepth": 0.255
     }
    },
    "federer": {
     "heightM": 1.85,
     "heightLabel": "SOURCED: ATP Tour player profile, 185 cm (6'1\" (185 cm)); canonical https://www.atptour.com/en/players/roger-federer/f324/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3194,
      "neck": 0.1347,
      "shoulder": 0.2073,
      "upperArm": 0.1712,
      "forearm": 0.1401,
      "hand": 0.0419,
      "thigh": 0.2495,
      "shank": 0.2472,
      "foot": 0.0979
     },
     "pelvisM": 0.176,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 42.2,
     "ankleNeutralDeg": 60.1,
     "radiiM": {
      "thigh": 0.0953,
      "shank": 0.0601,
      "upperArm": 0.0527,
      "forearm": 0.0435,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.062,
      "torsoDepth": 0.258
     }
    },
    "kyrgios": {
     "heightM": 1.93,
     "heightLabel": "SOURCED: ATP Tour player profile, 193 cm (6'4\" (193 cm)); canonical https://www.atptour.com/en/players/nick-kyrgios/ke17/overview; read via mirror: www.atptour.com returns a Cloudflare 403 from the box; bucharest-www serves the same printed profile, fetched Nov 29, 2026, 6:54-6:57 PM ET; equals index.html/PR #42 BODIES heightM",
     "ratio": {
      "trunk": 0.3568,
      "neck": 0.1509,
      "shoulder": 0.2136,
      "upperArm": 0.1446,
      "forearm": 0.1569,
      "hand": 0.0444,
      "thigh": 0.2736,
      "shank": 0.2554,
      "foot": 0.1094
     },
     "pelvisM": 0.183,
     "pelvisLabel": "ESTIMATED: PR #42 BODIES (git show 291918c:src/players/bodies.js) segments.hipJointSpacingM, per datasets/players/BODY_SOURCES.md. Not measured (same reason as Alcaraz/Sinner: pose trackers put 'hip' near the outside of the hips).",
     "neckNeutralDeg": 38.8,
     "ankleNeutralDeg": 58.8,
     "radiiM": {
      "thigh": 0.0955,
      "shank": 0.0598,
      "upperArm": 0.0521,
      "forearm": 0.0434,
      "hand": 0.03,
      "foot": 0.03,
      "neck": 0.0618,
      "torsoDepth": 0.258
     }
    }
   },
   "meta": {
    "shelton": {
     "stage": "A",
     "rosterHand": "left",
     "handednessSource": "HQ-20261129-001.RD.3 bones.json handedness + README (raw frames in stills/)",
     "handednessVerdict": "LEFT-HANDER confirmed on film: racket in the left hand, right hand free. Agrees with ATP hero JSON PlayHand=L, Wikipedia infobox \"Left-handed\", and the game roster (hand \"L\", lefty true).",
     "weightKg": 88,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 64 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 128 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9004,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 54,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 28,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 10,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 97,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 95,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 72,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 100,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 110,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 53,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=10"
     ],
     "notes": "RD stage A: shoulder n=10 (low n); hands weak; pelvis width not measured (pelvisM ESTIMATED) [manager UPDATE 2, Dec 2 12:18 AM ET]",
     "overrides": [],
     "scaleK": 0.8703910224364348,
     "scaleKRounded4": 0.8704
    },
    "tien": {
     "stage": "A",
     "rosterHand": "left",
     "handednessSource": "HQ-20261129-001.RD.3 bones.json handedness + README (raw frames in stills/)",
     "handednessVerdict": "LEFT-HANDER confirmed on film: racket in the left hand, right hand free. Agrees with ATP hero JSON PlayHand=L, Wikipedia infobox \"Left-handed\", and the game roster (hand \"L\", lefty true).",
     "weightKg": 73,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 73 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 146 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9878,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 62,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 21,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 47,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 101,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 61,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 141,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 113,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 73,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [],
     "notes": "RD stage A: his still disagrees with his serve table by 4-11 %; pelvis width not measured [manager UPDATE 2]",
     "overrides": [],
     "scaleK": 0.9548934361935111,
     "scaleKRounded4": 0.9549
    },
    "nadal": {
     "stage": "A",
     "rosterHand": "left",
     "handednessSource": "HQ-20261129-001.RD.3 bones.json handedness + README (raw frames in stills/)",
     "handednessVerdict": "LEFT-HANDER confirmed on film: racket in the left hand, right hand free. Agrees with ATP hero JSON PlayHand=L, Wikipedia infobox \"Left-handed\", and the game roster (hand \"L\", lefty true).",
     "weightKg": 85,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 64 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 128 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9789,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 52,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 43,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 17,
       "confidence": "low-n (n 8-19)",
       "flag": "OUTLIER >10% vs five-pro mean (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 88,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 64,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 47,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 119,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 111,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 65,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=17"
     ],
     "notes": "RD stage A: shoulder n=17 (low n); hands weak; pelvis width not measured; no front-on or side still, two serve clips from two videos [manager UPDATE 2; RD README_A]",
     "overrides": [],
     "scaleK": 0.946269387698367,
     "scaleKRounded4": 0.9463
    },
    "zverev": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 90,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 74 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 148 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9531,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 59,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 49,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 3,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 99,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 74,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.hand": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.0343)"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 128,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 103,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.0726)"
      }
     },
     "lowN": [
      "ratio.shoulder n=3"
     ],
     "notes": null,
     "overrides": [
      {
       "path": "ratio.hand",
       "from": 0.0343,
       "to": 0.0479,
       "label": "ESTIMATED",
       "basis": "five-pro mean hand ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      },
      {
       "path": "ratio.foot",
       "from": 0.0726,
       "to": 0.1022,
       "label": "ESTIMATED",
       "basis": "five-pro mean foot ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      }
     ],
     "scaleK": 0.92135288131871,
     "scaleKRounded4": 0.9214
    },
    "medvedev": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 83,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 64 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 128 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9747,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 45,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 25,
       "confidence": "fair (n 20-39)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 16,
       "confidence": "low-n (n 8-19)",
       "flag": "OUTLIER >10% vs five-pro mean (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 80,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 88,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 71,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 108,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 114,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 101,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=16"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9422319841450002,
     "scaleKRounded4": 0.9422
    },
    "cobolli": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 74,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 67 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 134 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.945,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 48,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 45,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.1312)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 96,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 98,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 85,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 122,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 116,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 117,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [],
     "notes": "height 183 cm kept (live ATP profile; at 173 cm he would shrink 5.5 %: open question, NOT a change)",
     "overrides": [
      {
       "path": "ratio.shoulder",
       "from": 0.1312,
       "to": 0.2136,
       "label": "ESTIMATED",
       "basis": "five-pro mean shoulder ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      }
     ],
     "scaleK": 0.9134598105915822,
     "scaleKRounded4": 0.9135
    },
    "fils": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 83,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 45 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 90 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 1.0379,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 32,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.neck": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.0864)"
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 3,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 50,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 53,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.hand": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.0216)"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 82,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 71,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 67,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=3"
     ],
     "notes": "Low overall, one clip (RD README_B gaps: 'one clip, weak depth'; manager ruling Dec 2 12:56 AM ET)",
     "overrides": [
      {
       "path": "ratio.neck",
       "from": 0.0864,
       "to": 0.1483,
       "label": "ESTIMATED",
       "basis": "five-pro mean neck ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD flag SUSPECT -41.7% vs mean at n=14. k recomputed by skeleton.js scaleK: at the delivered 0.90 H anchor 1.0379 -> 0.9874 (every Fils bone shrinks about 4.9%); at the 0.87 H anchor now in skeleton.js (ESTIMATED, range 0.86-0.87) the swapped table gives k 0.9545 (see meta.fils.scaleK)"
      },
      {
       "path": "ratio.hand",
       "from": 0.0216,
       "to": 0.0479,
       "label": "ESTIMATED",
       "basis": "five-pro mean hand ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      }
     ],
     "scaleK": 0.9544519688471439,
     "scaleKRounded4": 0.9545
    },
    "tiafoe": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 86,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 68 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 136 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9795,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 65,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 42,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 3,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 99,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 106,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 85,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 136,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 114,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 47,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=3"
     ],
     "notes": "RD README_B: no second witness (no still); neck 19.7 deg kept (MEASURED, Low confidence)",
     "overrides": [],
     "scaleK": 0.9468425738219887,
     "scaleKRounded4": 0.9468
    },
    "de-minaur": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 69,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 66 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 132 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9678,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 54,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 43,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 11,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 79,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 80,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 94,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 127,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 130,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 66,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=11"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9355484909635211,
     "scaleKRounded4": 0.9355
    },
    "jodar": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 70,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 73 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 146 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9425,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 60,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 49,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 12,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 122,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 76,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.0318)"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 132,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 121,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 29,
       "confidence": "fair (n 20-39)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=12"
     ],
     "notes": "height 191 cm kept (live ATP profile; RD height question open)",
     "overrides": [
      {
       "path": "ratio.hand",
       "from": 0.0318,
       "to": 0.0479,
       "label": "ESTIMATED",
       "basis": "five-pro mean hand ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      }
     ],
     "scaleK": 0.9110845251774512,
     "scaleKRounded4": 0.9111
    },
    "djokovic": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 82,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 66 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 132 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9663,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 55,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 41,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 8,
       "confidence": "low-n (n 8-19)",
       "flag": "OUTLIER >10% vs five-pro mean (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 75,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 86,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 85,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 123,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 114,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 83,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=8"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9340755473300882,
     "scaleKRounded4": 0.9341
    },
    "fritz": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 86,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 60 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 120 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9587,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 56,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 29,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 7,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 111,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 78,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 34,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 115,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 95,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 29,
       "confidence": "fair (n 20-39)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=7"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9267292250876151,
     "scaleKRounded4": 0.9267
    },
    "auger-aliassime": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 88,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 88 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 176 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9029,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 74,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 64,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 15,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 141,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 91,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 120,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 154,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 126,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=15"
     ],
     "notes": "RD README_B: no second witness (no still)",
     "overrides": [],
     "scaleK": 0.8728062212430716,
     "scaleKRounded4": 0.8728
    },
    "paul": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 82,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 63 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 126 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9682,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 54,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 30,
       "confidence": "fair (n 20-39)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 15,
       "confidence": "low-n (n 8-19)",
       "flag": "OUTLIER >10% vs five-pro mean (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 85,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 80,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 112,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 108,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 42,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=15"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9358841370841329,
     "scaleKRounded4": 0.9359
    },
    "lehecka": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 81,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 57 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 114 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9683,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 44,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 20,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 17,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 87,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 64,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 58,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 103,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 101,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 48,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=17"
     ],
     "notes": "RD README_B: no second witness (no still)",
     "overrides": [],
     "scaleK": 0.9360049847877092,
     "scaleKRounded4": 0.936
    },
    "mensik": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 87,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 68 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 136 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.97,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 58,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 45,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 6,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 84,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 81,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 69,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 125,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 124,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 65,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=6"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9376821705312542,
     "scaleKRounded4": 0.9377
    },
    "davidovich-fokina": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 82,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 65 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 130 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9396,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 53,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 40,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 17,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 100,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 85,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 122,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 106,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 49,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=17"
     ],
     "notes": "neck 21.3 deg kept (MEASURED, Low confidence); height 180 cm kept (live ATP profile, RD height question open)",
     "overrides": [],
     "scaleK": 0.9082821778549612,
     "scaleKRounded4": 0.9083
    },
    "nakashima": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 83,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 64 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "ESTIMATED (override of the delivered 37.4 deg): five-pro mean, not a measurement",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9686,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 49,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 26,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 17,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 79,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 65,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "ESTIMATED (override)",
       "n": null,
       "confidence": "estimate: five-pro mean, not a measurement",
       "flag": "OVERRIDE (delivered 0.035)"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 115,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 116,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 69,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      }
     },
     "lowN": [
      "ratio.shoulder n=17"
     ],
     "notes": "RD README_B: ankle angle suspect (replaced by the five-pro mean through the overrides layer); neck 55.8 deg kept (MEASURED, Low confidence)",
     "overrides": [
      {
       "path": "ratio.hand",
       "from": 0.035,
       "to": 0.0479,
       "label": "ESTIMATED",
       "basis": "five-pro mean hand ratio (RD priorFiveMeasuredPros), a plausible size, not a measurement; RD weak-key list"
      },
      {
       "path": "ankleNeutralDeg",
       "from": 37.4,
       "to": 64.1,
       "label": "ESTIMATED",
       "basis": "five-pro mean ankle neutral angle in degrees (RD priorFiveMeasuredPros), a plausible angle, not a measurement; RD flag: Nakashima ankle angle suspect"
      }
     ],
     "scaleK": 0.9363432692448224,
     "scaleKRounded4": 0.9363
    },
    "federer": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 85,
     "ratioLabel": "MEASURED-3D x ESTIMATED k x SOURCED heightM (all 9 ratios measured from this player's own serve clips; see keys for n)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 61 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 122 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.9827,
     "stageEstimatedKeys": [],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 57,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 28,
       "confidence": "fair (n 20-39)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "MEASURED-3D",
       "n": 16,
       "confidence": "low-n (n 8-19)",
       "flag": "LOW-N (n<20)"
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 79,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 73,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 122,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 106,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 70,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=16"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.9498994851698499,
     "scaleKRounded4": 0.9499
    },
    "kyrgios": {
     "stage": "B",
     "rosterHand": "right",
     "handednessSource": "roster-serves.js + PR #42 bodies.js (flag only)",
     "handednessVerdict": "RIGHT-handed by the roster flag (roster-serves.js hand \"R\") and PR #42 hand \"right\"; no film check, by rule: right-handers use the roster flag",
     "weightKg": 85,
     "ratioLabel": "MIXED: 8 ratios MEASURED-3D, 1 ESTIMATED (shoulder)",
     "heightLabel": "see entries[id].heightLabel (SOURCED)",
     "neckNeutralLabel": "MEASURED-3D median over 63 serve frames (measureNeckNeutral)",
     "ankleNeutralLabel": "MEASURED-3D median over 126 knee-ankle-toe samples (measureAnkleNeutral)",
     "radiiLabel": "ESTIMATED: half of PR #42 proportions (thighW, calfW, upperArmW, forearmW, neckW) x SOURCED heightM, torsoDepth = PR #42 segments.chestDepthM; hand/foot 0.03 m = GAME-DESIGN",
     "pelvisLabel": "see entries[id].pelvisLabel (ESTIMATED)",
     "scaleKLabel": "ESTIMATED (0.87 H nose-to-ankle anchor, range 0.86-0.87; src/body/skeleton.js NOSE_TO_ANKLE_H, computed by scaleK below)",
     "deliveredScaleKLabel": "ESTIMATED (0.90 H nose-to-ankle anchor, export_motion.py:76)",
     "deliveredScaleK": 0.8969,
     "stageEstimatedKeys": [
      "ratio.shoulder"
     ],
     "keyLabels": {
      "ratio.trunk": {
       "label": "MEASURED-3D",
       "n": 56,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.neck": {
       "label": "MEASURED-3D",
       "n": 43,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shoulder": {
       "label": "ESTIMATED",
       "n": 7,
       "confidence": "estimate",
       "flag": null
      },
      "ratio.upperArm": {
       "label": "MEASURED-3D",
       "n": 74,
       "confidence": "good (n>=40)",
       "flag": "OUTLIER >10% vs five-pro mean"
      },
      "ratio.forearm": {
       "label": "MEASURED-3D",
       "n": 67,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.hand": {
       "label": "MEASURED-3D",
       "n": 57,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.thigh": {
       "label": "MEASURED-3D",
       "n": 114,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.shank": {
       "label": "MEASURED-3D",
       "n": 113,
       "confidence": "good (n>=40)",
       "flag": null
      },
      "ratio.foot": {
       "label": "MEASURED-3D",
       "n": 74,
       "confidence": "good (n>=40)",
       "flag": null
      }
     },
     "lowN": [
      "ratio.shoulder n=7"
     ],
     "notes": null,
     "overrides": [],
     "scaleK": 0.8670502094291814,
     "scaleKRounded4": 0.8671
    }
   }
  };
  if (typeof module === "object" && module.exports) module.exports = DATA;
  root.GallerySkeletons = DATA;
})(typeof window !== "undefined" ? window : globalThis);
