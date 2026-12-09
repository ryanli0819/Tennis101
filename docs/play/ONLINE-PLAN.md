# Online play: the plan (Dec 5, 2026)

Ryan: two players on two devices, same court, each controlling their own pro, fully working, no lag. On Dec 5 the first
version failed: Ryan's phone could not join the room from his computer, even with the right code, and the code letters
(U/V, 2/Z, …) were too easy to mix up.

## Why joining failed

1. **No relay.** Version 1 linked the two devices directly (WebRTC through PeerJS), with only an address-lookup (STUN) server.
   - Phones on mobile data sit behind carrier NAT, and many home routers block an unknown incoming connection.
   - Then the two devices can never reach each other. PeerJS's own FAQ says the only way through is a relay (TURN) server.
   - A phone on mobile data and a computer on Wi-Fi is the most common case where this happens.
2. **No timeout.** When the direct link never opened, the guest just waited forever. It showed no error, so it looked
   like a wrong code.
3. **Hard-to-read codes.** The codes were 5 letters drawn in the pixel font, where U/V, 2/Z, 5/S and 8/B look alike.

## How other games do it

- **Fighting games and most web/indie games** use one of two links:
  - direct (peer to peer, lowest delay) when the networks allow it;
  - otherwise a relay that forwards packets: Steam Datagram Relay, Photon, Xbox and PSN relays, WebRTC TURN.

  They always try both, so the match starts every time.
- **Room codes** are short and made only of characters that can't be confused:
  - Jackbox: 4 letters;
  - Among Us: 6 letters;
  - Kahoot: a number PIN.

  They are shown in a large, plain font.
- **Hiding lag:**
  - **Your own body moves on your device at once (client-side prediction).** You never wait for the network to move.
  - **The other player is drawn where he is now, not where he was.** His last position plus his speed × the delay is called
    dead reckoning.
  - **Ball games send the hit, not the ball.** The shot (start, spin, target) fully decides the flight, so the receiving
    device plays the same flight. It fast-forwards the ball by the network delay, so the ball reaches you at the same moment
    on both screens. A Unity tennis thread does exactly this: rewind to the hit time, then simulate forward by the latency.
  - **Rollback (GGPO)** re-simulates the whole game on every late input. It is right for fighting games, where both players
    touch each other every frame. In tennis the players only meet through the ball, so "send the hit + fast-forward" gives
    the same result without rollback.

## What Tennis101 does now

1. **Codes:**
   - 4 digits (0–9), shown large in a plain font, not the pixel font;
   - phones open the number keypad;
   - digits are said one by one to screen readers.
2. **Connection, in two layers:**
   - **Relay first (always works).** Both devices connect to free public message relays: MQTT over secure WebSocket, on
     three brokers at once (EMQX, HiveMQ, Mosquitto). The guest says "join" on all three. The host answers on the first
     broker the join came in on, and the room is linked in about 1 s on any network. No account, no server of ours, no
     library to download.
   - **Then direct, if possible.** Through that relay the two devices swap WebRTC offers (their own `RTCPeerConnection`,
     Google STUN). If a direct channel opens (same Wi-Fi, most home networks), messages switch to it: lower delay. If not,
     the match simply stays on the relay.
   - Every message carries a number, and the receiver puts them back in order. So nothing is lost or doubled when the link
     switches.
   - If a join gets no answer in 6 s, it shows "No room with that code." The room ends after 10 s of silence.
3. **Lag:**
   - Your pro still moves at once.
   - The other pro is drawn where he is now: his last position + his speed × the one-way delay (capped), then eased.
   - The delay is measured once a second (ping) and smoothed.
   - A shot from the other device starts its flight already advanced by the one-way delay (capped at 0.2 s), so the ball
     reaches you when the hitter's screen says it does.
   - Calls (in, out, second bounce) are still made by the device the ball is coming to, the one that sees it best.
4. **Privacy:**
   - Only game data goes over the relays: positions, shots, scores. No names, no accounts.
   - Messages carry random per-device ids, and a device ignores anything not from its partner.

## Tests

- Two tabs on one computer through the real relays with the direct link turned off (`?net=relay`), then with it on.
  Check: the room links, the match starts on both sides, and points end with the same score on both sides.
- `?net=local` (BroadcastChannel, no internet) is kept for quick tests.
- Real-world check: Ryan's phone on mobile data vs. his computer on Wi-Fi.

## Dec 7: "way too laggy, like a PowerPoint"

Measured (30 messages/s for 4 s on each relay): EMQX delivered 40 of 120 (it drops anything over ~10/s); HiveMQ and Mosquitto
delivered all, median 70–200 ms, spikes to ~600 ms. Version 0.2 used one relay, put the body (30×/s) in the same in-order stream
as the shots, and waited 1.5 s for any lost message, so every drop froze the game. Version 0.3:
- every message on all relays, first copy wins; a send budget per relay (EMQX 8/s, others 25/s);
- bodies are "latest wins", outside the ordered stream; a gap in the ordered stream waits at most 0.35 s;
- direct link: an ordered channel for events, an unordered no-resend channel for bodies (30×/s);
- the delay estimate is the 40th percentile of the last 9 pings, so one spike can't push the lag hiding too far;
- an incoming ball starts at the hitter's racket and flies ×1.8 until it has made up the delay (up to 0.45 s), with no jump.
After: relay one-way median ~150–170 ms on this Mac's Wi-Fi (which itself jitters up to ~56 ms); direct ~1 ms on one machine.
Left: phones on mobile data can't open a direct link without a TURN relay (needs an account), so they stay at relay speed.

## Later (needs Ryan)

- **Our own relay:** a Cloudflare Worker with a Durable Object, or a paid TURN service. It would be faster and more private
  than public test brokers, which make no uptime promise. It needs Ryan's account.

## Sources

- PeerJS FAQ, symmetric NAT needs a TURN relay: https://peerjs.com/client/faq
- Rollback / GGPO: https://en.wikipedia.org/wiki/GGPO
- Latency in a tennis game (rewind to impact, simulate forward): https://discussions.unity.com/t/thoughts-on-dealing-with-latency-in-a-tennis-multiplayer-game/652456
- Peer-to-peer limits (2XKO): https://2xko.riotgames.com/en-us/news/dev/how-2xko-handles-online-play/
- Free TURN needs an account now (Open Relay): https://metered.ca/tools/openrelay/
