# Bring Them Home

A light-gun rescue game for one big screen (21:9) and up to 6 phones. The phones are the rifles: they aim with the gyroscope, and you tap to fire. To raise your shield and reload, point the phone off the screen.

## The mission (about 6 to 9 minutes)

0. **Training** (about half a minute, on the range; START skips it). Four quick drills, each on one card: SHOOT the targets; RED ARMBAND = HOSTILE (shoot the hostile, not the villagers); SHIELD + RELOAD (everyone raises their shield); HIDE FROM THE LIGHT (a guard's light sweeps toward the team: raise the bush before his eye meter fills). Nothing here counts toward the score.
1. **Deployment vote.** Everyone shoots a panel: **BY AIR** (C-130) or **BY SEA** (speedboat). Most votes wins; a tie is a coin toss.
2. **Deployment** (playable, about 20–30 s; mission time does not run).
   - **By air: steer the canopy.** Inside the C-130 under red light, the ramp opens, green light, the team jumps. Once the canopy opens, everyone's aim, averaged, steers the chute left and right (a steering bar shows each player's aim). Fly through 6 gold rings on the way down (+40 each) and land on the orange smoke: PERFECT (+160), GOOD (+80) or OFF TARGET.
   - **By sea: paddle in under the searchlights.** A fast run in before dawn, then engine off. Shields down: the team paddles. Shield up: everyone gets down in the boat. A patrol boat's searchlight and a sentry on the beach sweep the water, with the same eye meters, lights and overhead map as the village. Unseen: +400 and full stealth. Spotted: the patrol boat comes in and its crew must be shot, then the boat runs for the beach. First light comes up as they land.
   - Both go straight into Level 1. The rules were taught in training; the lead's first line is "RED ARMBANDS ONLY. CONTACT FRONT!"
3. **Level 1, Jungle Recon** (dense rainforest): The Trail, The Creek, The Bunker (Heavy Gunner). More players means more hostiles in every wave.
4. **Level 2, The Kampung** (stilt village at night):
   - **Sneak in** (two areas, two watchers each). The team walks only while every player's shield is down. Raised, the shield is a grass bush.
     - Each guard or camera throws a short, filled light on the ground, with a beam and a scan line running out from it. Guards turn between set directions and hold each look; patrols walk and stop at each end to look; cameras sweep.
     - Every watcher has an eye meter over its head. It fills while the team is in its light with any bush down (faster up close) and drains while everyone hides. A full meter raises the alarm, and the people who saw the team show a red eye.
     - An overhead map (top right) shows the lights, their meters, the team and the goal. The status line says what to do now: MOVING, LIGHT COMING: HIDE, SEEN!, IN THE LIGHT: STAY HIDDEN.
     - Unseen: the team slips past everyone and gets the stage's full score.
     - Detected: points are lost at once, the village wakes up, and every hostile has to be cleared before moving on.
   - **The door**: chains and padlocks. The guns become blowtorches: hold the trigger on a glowing ring to cut it. Eight cuts (4 padlocks, 4 links).
   - **The breach**: the door is kicked in and the room plays in bullet time. 8 hostages sit among 10 captors: shoot between them.
5. **Level 3, The Escape and The Getaway:**
   - Fall back down the road toward the bus while pursuers come in waves. Hostages dash across the line of fire; hitting one loses one.
   - Cutscene: the hostages board the bus.
   - **Bus chase** from the driver's seat. Player 1 steers by pointing left and right (with one player the bus drives itself). Everyone else shoots the chase cars and their gunmen coming up the sides and ahead.
   - The road is two lanes wide (CH_ROAD 560 each side, jungle from CH_VERGE 1250). The chase cars drive on it, in lanes beside and ahead of the bus.
   - **Things on the road** every 6.5–9 s while the cars or the leader are coming: a FALLEN TREE across one side, a ROCK SLIDE in the middle, or a hostile ROADBLOCK (oil drums and a barrier) in one lane. The lead calls it, a red tag marks it, and the steering gauge shows the blocked part of the road in red, with STEER LEFT / STEER RIGHT if the bus is heading into it.
     - Hitting one costs **every player one heart**, cracks the windscreen and slows the bus; the driver loses 60. Dodging one gives the driver +40. With one player, the self-driving bus steers round them.
     - The chase cars swerve round them too. A car level with the bus whose way round is blocked by the bus brakes and drops in behind; one that still can't get round crashes.
   - **The leader** rides an armoured technical. His machine-gun sweep hits every player once: shields up. Then RPGs: 4 seconds of bullet time to shoot down 8 rockets (+1 per extra player). Each rocket that reaches the bus hurts everyone and costs a hostage.
   - When he falls, more cars swarm the bus, and the unit you voted for arrives: fast jets (air) or navy helicopters (sea) wipe them out.
6. **Ending:** the bus on the beach, the camera pulls back over the water as navy ships and aircraft come in, MISSION SUCCESS, then the debrief (mission %, grade, box scores, hostages home, route).

**Shield:** blocks 3 aimed hits, then breaks for 10 seconds (you can still reload by aiming off the screen). The pips on each player plate and the phone's shield button show what is left.

## Files

- `src/js/*.js`: the game, joined in name order by `build.py`.
  - `30-art.js`: painted textures and skies.
  - `31-gl.js`: a small WebGL engine.
  - `32-world.js`: people, props and scenery builders.
  - `33-sets.js`: the level sets, with view culling and detail levels.
  - `34-scenes.js`: the C-130, the coast and the looping getaway road, plus vehicles, parachutes, the bush, chains and the bus interior.
  - `40-stages.js`, `41-stages2.js`: levels, areas, cover spots, waves, sentries and cameras.
  - `50-game.js`: core rules (shooting, shields, waves, bosses).
  - `52-modes.js`: the set pieces: vote, insertion, sneaking, blowtorch, breach, escape, bus chase, rescue.
  - `55-draw.js`, `56-modes-draw.js`: 3D drawing, the HUD, and the set pieces' overlays.
  - `60-host.js`: the big screen.
  - `70-pad.js`: the phone.
- `build.py` writes two editions:
  - `dist/index.html` for Claude artifacts.
  - `standalone/index.html` for any web host. It uses a direct phone link with a relay fallback.

## Building and publishing

1. Run `python3 build.py`. It writes two pages from `src/`:
   - `standalone/index.html` for any web host.
   - `dist/index.html` for Claude artifacts.
2. To update the live game, copy `standalone/index.html` over `../index.html`, which is the page GitHub Pages serves at `/rust-hour/bring-them-home/`. Then commit and push.

Neither `standalone/` nor `dist/` is kept in the repo; `build.py` recreates them.

## Tests

The tests drive Chrome with Playwright. Each script names the Playwright and Chrome paths it uses near the top, so change them to match your machine. Build first, serve this folder with `python3 -m http.server 8770`, then run:

- `node test/syntax.js`: parses the built pages.
- `node test/spots.js`: checks every hiding place is on screen and can be shot.
- `node test/run.js [players] [accuracy] [period] [sneakDiscipline]`: plays a whole mission with scripted shooters and prints the timeline and result. `ROUTE=sea` makes them vote for the boat; `START=3` starts at level 3.
- `node test/t13.js`: six phones on mixed networks, a seventh phone refused, and a direct link lost mid-game.
- `node test/pad.js`: the phone switches to sneaking (no fire, HIDE), the blowtorch, driving, the broken-shield countdown, and the DON'T SHOOT penalty.
- `node test/s1.js [lobby,1.0,...,debrief]` and `node test/s2.js [vote,air1,...,beach2]`: screenshots into `shots/`.

## Performance

- The world is cut into chunks, and only the chunks in view and nearer than the fog are drawn.
- Scenery is thinned and simplified with distance.
- The 3D picture is capped at 1920 px wide and scales itself down (to half at most) on computers that cannot keep 42+ fps. The HUD always stays sharp.
