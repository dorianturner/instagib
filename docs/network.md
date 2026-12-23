# BOLT · Network playback

- Host the duel function in London to shorten the observed UK route. Keep a single region because each instance owns its queue.
- Timestamp movement with the animation frame that drove physics. Keep a 60 Hz send schedule across refresh rates, skip missed slots, and cap pending movement bytes at both ends. Chat, shots and spawns still use the reliable ordered connection.
- Reuse a fixed 40-entry relay history. Read pose fields directly from binary buffers, check squared displacement and velocity, and preserve shot validation.
- Track both packet transit and arrival gaps. Expand the playback buffer quickly under jitter and release the extra delay gradually. Limit playback clock adjustments instead of rewinding.
- Interpolate between poses using endpoint velocities, with slope limits to avoid overshooting stops and reversals. Let stable motion continue briefly across missing packets. Brake earlier during abrupt manoeuvres.
- Recover from late packets using the previous visible velocity and a bounded correction rate. Clear old motion at respawn. Keep local movement independent of opponent packet timing.
- Append #inspect to the game URL to read inspectGame.state() in the browser console. The buffer and coast fields are milliseconds, gaps counts receive intervals over 55 ms, and received counts accepted poses since the last reset.

Run npm run build and npm test to exercise the relay, pose history, shield, shot, cadence, backpressure, reversal, wall, stale sample and spawn cases. To compare the previous client, run git show 80600dc:src/network.js > /tmp/before.js and node tests/playback.mjs /tmp/before.js src/network.js. The severe case injects 145 and 110 ms stalls into a constant-speed replay. Buffering trades extra opponent display delay for continuity. A long TCP stall can still freeze movement.

### Arena scale compatibility

Version 5 clients use expanded arena coordinates. The relay pairs them in a separate queue so clients with older geometry never duel across different collision maps. Update both the relay and the client together. Pose packet size is unchanged.

### Long-running rooms

Vercel closes a connection after 300 seconds. When both players are ready for the next match and either connection is older than 160 seconds, the relay sends both a one-time key and closes the sockets. Each client reconnects with the key and the relay starts the voted arena with the same pair, mode and player order. Private rooms and public rematches use the same path. If the rival does not return within eight seconds, the room closes.
