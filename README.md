<p align="center">
  <a href="https://bolt-instagib.vercel.app/"><img src="docs/banner.jpg" width="100%" alt="BOLT — two demons trade crossbow fire under the rose window"></a>
</p>

<h3 align="center">One bolt kills. A miss gives your opponent half a second.</h3>

<p align="center">
  <a href="https://bolt-instagib.vercel.app/"><strong>Play BOLT ↗</strong></a>
  &nbsp; · &nbsp; <a href="#controls">Controls</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
  &nbsp; · &nbsp; <a href="CREDITS.md">Credits</a>
</p>

**BOLT** is a first-person instagib duel across four gothic arenas. Bait a shot from behind a pillar, kick off the wall, and catch your rival reloading. Duel is first to 10 kills in two minutes. Deathmatch is first to 20 kills in ten minutes. If time runs out, the higher score wins.

<table>
<tr>
<td width="50%"><img src="docs/flight.gif" width="100%" alt="A right-click launch carries the player above the nave and into a crossbow backflip"></td>
<td width="50%"><img src="docs/duel.gif" width="100%" alt="A player tracks a jumping demon and lands a midair kill"></td>
</tr>
<tr>
<td valign="top"><strong>Launch off the stone</strong><br>Aim down and right-click to climb. Aim at a wall to push away from it. Steer in the air to change your landing.</td>
<td valign="top"><strong>Catch the turn</strong><br>Watch where your rival changes direction. Flick through 32° within 150 ms for a Flickshot medal. Press F to spin the crossbow.</td>
</tr>
</table>

<sub>Staged in-engine cover · First-person clips captured with scripted inputs</sub>

## Choose a duel

### Movement and style

A full-speed run covers 16.275 units per second. A straight upward rocket jump reaches about 20 units. Boost recharges in 0.72 seconds. Air steering responds immediately. Full reversals take about 0.47 seconds in the air and 0.29 seconds on the ground. Steer across your momentum to bend a jump, or release movement to brake. A rocket jump gives you partial steering for the first 115 ms.

Every confirmed kill triggers a crossbow toss during reload. Press **F** to cycle through four full 360° spins. A shot cancels the animation. Medals arrive one at a time below the clock and scroll left. Each has its own sound cue. An airborne headshot against a flying opponent earns Headshot, Dogfight and Midair. The results screen shows your collection and counts for that match. **Kingslayer** breaks a streak of five or more.

The main and Escape menus share a player with playback controls, shuffle history, seeking, volume and mute. Music continues through menus and rematches. If autoplay is blocked, click or press a key to start it.

Streak effects, medals and flourishes are cosmetic. They change neither fire rate nor damage. The client reduces particles and secondary debris under sustained frame pressure.

**Momentum hop:** tap Space within 70 ms before or 60 ms after landing to gain up to 2.4 units per second. Chained hops top out at 20% above running speed. Holding or mashing Space still jumps but earns nothing.

**Final kill:** each match ends with its last kill replayed in slow motion from behind the bolt. Click, or press Space or Enter, to skip to the vote.

**Armoury:** choose a bolt trail, crossbow finish and kill effect. Everything is available from the start and your choice is saved in your browser. Hover or focus an option to see it in a looping preview. Your rival sees your trail, and sees your kill effect in the final replay. Cosmetics never change aim, movement or visibility.

### Arenas

| Cathedral | The Bellfoundry | Mourning Court | Twin Saints |
| --- | --- | --- | --- |
| ![The nave](docs/cathedral.jpg) | ![Bronze bell and galleries](docs/bellfoundry.jpg) | ![Moonlit court](docs/mourning.jpg) | ![The twin chapels](docs/saints.jpg) |
| Launch above the nave for long shots. | Circle the bell or cut under a crescent gallery. | Take the centre arch or flank through either side passage. | Run up the sword, dive through the crown or cross the broken font. |

Vote between the three other arenas on the results screen. The most votes win. A split picks randomly between the tied maps. Online voting lasts up to 16 seconds. Once both players vote, the remaining time drops to three seconds or less. You can change your vote until the countdown ends. With no votes, all three alternatives are eligible. The next match then starts automatically for both players. If the browser refuses to recapture the mouse, click **Resume**. In practice your choice starts the next match immediately.

**Find match** offers Duel, Deathmatch or Any mode. Searching starts a warm-up against adaptive Maw on a uniformly random arena. The first duel uses one of the two warm-up maps, chosen at random if they differ. Bot practice keeps its own map selection. When a human joins, the score resets and a fresh match begins. The queue pairs the oldest compatible players. Two Any mode players get a random mode. Rematches keep the same rules.

**Host** creates a private 1v1 Duel or Deathmatch on a random map. Click the six-character code to copy it. Your rival selects **Join** and enters the code. Both players click **Enter match** to begin. A code is consumed when the rival joins. Leaving the lobby closes it.

**Play with bots** lets you choose a mode and an arena by screenshot. Duel pits you against Maw. Deathmatch is a free-for-all against four bots. After each elimination involving you, the game adjusts reaction time, tracking, aim error and movement, targeting roughly four bot kills per five player kills. The estimate carries across rematches and resets on reload. Human duels never affect it.

Hover or focus the medals after a match to see their requirements. Headshot, Crotchshot, Longshot (38 units), Flickshot and Killstreak (every three kills in one life) can stack on a single shot, except for the two mutually exclusive hit zones.

Most rivals circle at mid-range. Use cover to break the orbit, or bait a short push by firing first.

<details>
<summary><strong>Four rivals and how to counter them</strong></summary>

| Rival | Watch for | Try this |
| --- | --- | --- |
| Maw | Closes briefly after a miss | Keep your shot until he closes the gap. |
| Vesper | Chains boosts above the floor | Wait for the second change of direction. |
| Wraith | Breaks sight behind cover | Watch the opposite edge of the pillar. |
| Rook | Climbs to elevated firing angles | Cross beneath the balcony. |

</details>

## Controls

Desktop browser with WebGL 2, mouse and keyboard.

| Action | Input | Action | Input |
| --- | --- | --- | --- |
| Move and steer | **W A S D** | Shoot | **Left click** |
| Jump | **Space** | Launch off a surface | **Right click** |
| Zoom | **Hold left Shift** | Respawn | **Space** or **left click** |
| Cycle flourishes | **F** | Duel chat | **Enter** |
| Mute / next track | **M** / **N** | Restart practice | **R** |
| Menu | **Esc** | | |

Spawn protection lasts **one second** and ends when you shoot. A protected opponent has a blue outline. Opening the menu during a human duel leaves the clock running.

**Settings → Crosshair** changes the shape, colour, size, width and outline. The preview and the in-game sight share the same renderer. Your browser remembers your crosshair and practice opponent.

## Run locally

Install Node.js 22 or 24 and npm, then run

```sh
git clone https://github.com/dorianturner/instagib.git
cd instagib
npm ci
npm run dev
```

Open [127.0.0.1:8766](http://127.0.0.1:8766). If the port is busy, set `PORT=8872` before starting the server.

| Command | Result |
| --- | --- |
| `npm run build` | Bundle the game and audio in `dist/`. |
| `npm start` | Serve the built client and local WebSocket relay. |
| `npm test` | After building, test bot behaviour, soundtrack order, matchmaking and network playback. |
| `npm run standalone` | Create `BOLT.html` with the arena and audio embedded for offline bot matches. |

<details>
<summary><strong>Deployment and multiplayer</strong></summary>

Import the repository root into Vercel using the Other preset. [vercel.json](vercel.json) sets the build command, static output and London region. The [duel server](api/duel.js) handles WebSocket upgrades at `/api/duel`. To check a deployment, open two browser sessions, select **Find match → Any mode** in both, and verify that the clocks and scores agree.

The queue and rooms live in memory. Players on different function instances cannot meet. A disconnect or timeout can end a match. For a shared queue, run one persistent Node server, proxy secure WebSocket traffic to `/api/duel`, and set `GAME_ORIGIN` to the exact HTTPS game origin. Build the client with `BOLT_RELAY` set to the public `wss://` URL including the endpoint. Keep credentials out of this URL.

See [network and playback notes](docs/network.md) for timing, diagnostics and replay tests.

</details>

<details>
<summary><strong>Inside the game</strong></summary>

- [Movement and hit detection](src/motion.js) · [Arena geometry](src/court.js) · [Surface queries](src/surface.js)
- [Bot perception and tactics](src/bot.js) · [Multiplayer playback](src/network.js)
- [Weapon and character animation](src/actors.js) · [Decals](src/impacts.js) · [Audio](src/audio.js)

The bot samples visibility at 30 Hz and chooses tactics about 14 times per second. It reacts to delayed sightings, rough sound positions and remembered routes. Add `#inspect` to the URL and read `inspectGame.state().bot` in the browser console to see its current plan.

</details>

---

<p align="center"><strong>Soundtrack</strong><br>Oppidan — You and I &nbsp; · &nbsp; Oppidan — Gravity &nbsp; · &nbsp; Disclosure — Confess to Me<br>Oppidan — Delfino Square &nbsp; · &nbsp; GLM-RST — Still Love You (Slowed) &nbsp; · &nbsp; LNRT — Right Now<br>Gramatik — So Much for Love &nbsp; · &nbsp; GRiZMATiK — As We Proceed<br>Gramatik — A Bright Day (Phat Cut) &nbsp; · &nbsp; Gramatik — Voyager Twins</p>

<p align="center"><sub>See <a href="CREDITS.md">recording credits and usage restrictions</a> before redistributing the game or its audio.</sub></p>

### Checking frame pacing

Resolution sets the maximum 3D render scale. Under sustained frame pressure BOLT reduces background effects and can step down the scale independently of the HUD. It keeps that scale until a resize or resolution change.

For an optional offline benchmark, install Chrome and run the following from the project root. Set CHROME_PATH if Chrome is installed in a custom location.

```sh
npm run standalone
npm install --no-save --package-lock=false playwright-core
node tests/standalone.cjs
```

This reports browser frame intervals in milliseconds during 11 seconds of scripted movement and firing per arena at a 1920×1080 viewport. It excludes loading and map transitions. Refresh rate, GPU and background work affect the results.
