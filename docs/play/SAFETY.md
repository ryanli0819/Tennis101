# Safety and fair play

Checked 19 December 2026.

## What the game collects
Nothing. There is no account, no server of ours and no tracking. The browser keeps which hints you have seen and your skill points, on your device only.
Two outside services see an ordinary connection: Google Fonts when the page loads, and the relays when you play online.

## Closed
| Risk | What stops it |
| --- | --- |
| Keys 1, 2 and Z gave anyone points | They work only on `localhost` with `?test`, and never online |
| An opponent with changed code sends false calls, impossible shots or teleports | Your device checks each message against its own copy of the point (`src/net/guard.js`); one impossible message stops the online match |
| Strangers read or alter a match on the public relays | Each match has its own key (ECDH P-256, then AES-GCM); forged messages are dropped |
| Text from outside becomes code | Messages carry only numbers and short plain text; the page's security policy blocks inline handlers, plug-ins, frames and unknown servers |
| Floods and oversized messages | Limits on size, number per second and waiting messages |
| Edited skill points online | Online matches use the official skills |
| Planted code in the side pages (project story, SQL explorer, Control Room, serve viewer, versions) | Each has the same kind of security policy as the game |
| Outside code changed by someone else (SQL explorer's `sql.js`) | The browser checks a fingerprint of both files and refuses a changed one |
| A stranger's fork posing as one of the agents in the Control Room | Only pull requests from this repository count |
| An installer sent over plain http, or redirected to it | Both installers refuse anything but https |
| Others on the same Wi-Fi reading the project folder while the local test server runs | The server answers only this computer (`--bind 127.0.0.1`) |

Test: `jsc tests/security.jsc.js` must read ALL PASS.

## Cannot be closed in a browser game without a server
- On your own computer you can change the game you run. Against the computer, that only cheats yourself.
- Online, small lies that still look like tennis can pass: a close line call, perfect timing from a bot, slightly better accuracy.
- A 4-digit room code can be guessed. Someone who types it before your friend does gets the seat.
- A relay that swaps both keys at the first hello could listen in.

Ranked play, leaderboards or prizes would need a server that runs the match itself.
- The old playable copies in `versions/` keep their original code and have no security policy. They take no input from outside.
- GitHub Pages cannot send security headers, so another site could show the game in a frame. There is no account or payment in it to misuse.
