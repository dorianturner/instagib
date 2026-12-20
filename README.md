# Vesper

A first-person, one-hit crossbow duel for desktop browsers. Play offline against Maw or choose **Find match** to warm up against a bot while waiting for a human. A human match starts with a fresh score and two minutes on the clock. First to 20 wins.

## Run locally

Install Node.js 22 or 24 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8766 in a WebGL2 browser. If the existing PC host is using that port, use `PORT=8872 npm run dev` and visit http://127.0.0.1:8872. The server serves only built files and the duel socket. The default listener is loopback.

- `npm run build` generates the static client in `dist/`. Music is delivered separately. Small effects are embedded so they can be decoded before play.
- `npm start` serves the existing build.
- `npm test` after building checks the sound manifest, match pairing, disconnect handling and movement playback under simulated delays.
- `npm run standalone` also creates `Vesper.html` with all audio embedded for offline bots. In a browser opened via file, matchmaking targets the original local relay at port 8766.

## GitHub and Vercel

The root is the project. Use Git to push the tracked files to a private repository. Do not upload the entire workstation folder by dragging it into GitHub. Local archives, dependencies and generated files are excluded. See [credits](CREDITS.md) before sharing recordings.

1. Import the repository into Vercel with the root directory set to `.` and the framework preset set to Other.
2. Use the checked-in `vercel.json` settings. The build runs `npm run build` with output directory `dist`. Keep Fluid compute enabled. The Node function in `api/duel.js` serves the WebSocket at `/api/duel`. No API key or tunnel address is embedded.
3. Deploy and open the same deployment URL in two browsers. Choose **Find match** on both. Verify the timer resets, both see **Duel**, and an elimination updates both scoreboards.

### Matchmaking limits

The default queue, player histories and rooms live in a single function instance. Players routed to different instances cannot meet. A function timeout or disconnect can end a match and put players back in warm-up. The waiting socket reconnects after 148 seconds on Vercel to leave time for a two-minute round. This is a casual, client-assisted game, with server-side timing and plausibility checks. It has no account service, persistent rankings or competitive anti-cheat.

For reliable shared matchmaking across instances, run one persistent Node process from this repository with `npm ci && npm run build && npm start`. Route secure WebSocket traffic to `/api/duel` on that process. Set `GAME_ORIGIN` on the relay to the exact HTTPS game origin without a trailing slash. Set the Vercel build variable `VESPER_RELAY` to the public `wss://` address including `/api/duel` and redeploy. Preserve the Host and Origin headers and allow upgrades. The relay URL is public client configuration. Do not put credentials there. A relay hosted on a PC only works while the PC and its external route are running.

[Vercel WebSocket documentation](https://vercel.com/docs/functions/websockets) · [Project configuration](https://vercel.com/docs/project-configuration/vercel-json)

## Controls

WASD moves. Space jumps or respawns. Left click fires or respawns. Right click launches you away from the aimed surface. Hold left Shift to zoom. M mutes music and N changes tracks. R restarts bot games. Esc opens the menu. Live matches keep running while the menu is open.

## Audio

Every runtime recording is MP3. Replace a recording in `audio/` under the same filename and rebuild. The death cue uses `audio/death.mp3` alone at normal speed. Death, hit and headshot effects trim quiet lead-ins from decoded audio in memory. A local hit cue can precede server confirmation. The server decides the score.

## Combat feedback and duel chat

F tosses the crossbow through a full backflip. Shooting cancels the flourish immediately. A confirmed elimination while the shooter was airborne at the moment of firing adds gold wings, a shockwave and the same toss. It has no scoring, camera or reload advantage.

Enter opens text chat during a human duel. Press Enter again to send or submit an empty line to cancel. Movement and firing inputs are disabled while typing. Chat stays within the current pair. The server limits messages to 140 characters and one per 450 ms. Messages disappear from the display after 6.7 seconds.

Open extras/bolts.html for the shot, reload and near miss players. Open extras/sounds.html locally to review external sound references and save your preferences. No preview audio is bundled. Clear rights before using any game recordings.

## Crosshair

Settings → Crosshair previews a ring, dot, cross or ring with dot. Change colour, size, line width and outline. These settings persist in this browser where local storage is available. Reset restores the small green ring.

## Network changes

- Host the duel function in London to shorten the observed UK route. Keep a single region because each instance owns its queue.
- Timestamp movement with the animation frame that drove physics. Keep a 60 Hz send schedule across refresh rates, skip missed slots, and cap pending movement bytes at both ends. Chat, shots and spawns still use the reliable ordered connection.
- Reuse a fixed 40-entry relay history. Read pose fields directly from binary buffers, check squared displacement and velocity, and preserve shot validation.
- Track both packet transit and arrival gaps. Expand the playback buffer quickly under jitter and release the extra delay gradually. Limit playback clock adjustments instead of rewinding.
- Interpolate between poses using endpoint velocities, with slope limits to avoid overshooting stops and reversals. Let stable motion continue briefly across missing packets. Brake earlier during abrupt manoeuvres.
- Recover from late packets using the previous visible velocity and a bounded correction rate. Clear old motion at respawn. Keep local movement independent of opponent packet timing.
- Append #inspect to the game URL to read inspectGame.state() in the browser console. The buffer and coast fields are milliseconds, gaps counts receive intervals over 55 ms, and received counts accepted poses since the last reset.

Run npm run build and npm test to exercise the relay, pose history, shield, shot, cadence, backpressure, reversal, wall, stale sample and spawn cases. To compare the previous client, run git show 80600dc:src/network.js > /tmp/before.js and node tests/playback.mjs /tmp/before.js src/network.js. The severe case injects 145 and 110 ms stalls into a constant-speed replay. Buffering trades extra opponent display delay for continuity. A long TCP stall can still freeze movement.

## Practice opponents

Choose **Play bots**, select Apprentice, Duelist, Knight or Revenant, then use the arrows to pick a rival. Start duel saves these preferences on this browser. Rematch keeps the pairing. Return to the main menu to choose again. Find match always starts with Maw on Duelist while the socket queues.

| Opponent | Favoured tactic |
| --- | --- |
| Maw | Rush a missed shot |
| Vesper | Chain aerial boosts |
| Wraith | Break sight and ambush |
| Rook | Seek elevated angles |
| Thorn | Feint and re-peek |
| Havoc | Rush airborne flicks |
| The Saint | Hold a measured shot |

The bot samples visibility at 30 Hz and evaluates tactics about 14 times per second. Difficulty changes reaction delay, aim control, prediction, movement decisions and learning. No target hit rate is enforced. A shot follows the bot's weapon direction and the same cooldown, boost, jump and collision rules as the player. Sound events supply rough positions. A respawn gives a coarse sector cue. Route selection uses arena waypoints, local cover checks and ballistic launch estimates. Landing and line of sight can fail.

Learned tendencies, positional preferences and confidence reset on a new round. Apprentice skips habit learning. Use #inspect and inspectGame.state().bot for local diagnostics. Bot selection has no effect on human duels.
