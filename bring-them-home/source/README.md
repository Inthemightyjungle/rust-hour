# Bring Them Home

A light-gun rescue game for one big screen (21:9) and up to 6 phones. The phones are the rifles: they aim with the gyroscope, and you tap to fire. To raise your shield and reload, point the phone off the screen.

## The mission (about 5 to 8 minutes)

The game opens with a short briefing card ("DIS intel brief"), then three levels:

1. **Jungle Recon** takes place in dense rainforest.
   - Areas: The Trail, The Creek, The Bunker.
   - Watch for drones. Villagers, buffalo and monkeys are not targets.
   - Mini boss: the Heavy Gunner.
2. **The Kampung** is a stilt-house village at night.
   - Areas: Village Edge, The Target Hut, The Hostage Hut.
   - Shoot out the CCTV cameras, stick to the green safe path and stay out of the red alert zones.
   - Hold fire / stay quiet when told to, and take down the sleeping guard silently.
   - Breach the hut where the 5 hostages are held.
3. **The Dirt Road** runs through jungle at sunset.
   - Areas: The Roadblock, The Bend, Last Stand.
   - Shoot thrown grenades out of the air and protect the yellow ALL BEST TOUR bus.
   - Final boss: the Hostile Leader, behind an armoured truck.
     - At 2/3 and 1/3 health he runs to new cover: "HIT HIM BEFORE HE REACHES COVER". He regains 10% if he gets there unhurt.
     - If the boss timer runs out, a taskforce sniper takes him down, but the team earns fewer points.

**Ending:** the bus drives past the team and away, "5 HOSTAGES RECOVERED" appears, and the debrief follows. The debrief shows mission %, score out of 10,000, grade, box scores with the MVP, high-value targets, accuracy, today's rank and today's best.

**Main-screen HUD (as in the concept deck):**
- Team score out of 10,000 and mission time out of 10:00.
- Mission objective checklist.
- Boss bar and boss timer.
- HOLD FIRE / STAY QUIET countdown.
- On-screen markers: safe path, alert zones, CCTV status, DON'T SHOOT tags, and the taskforce lead's callouts.
- Hit markers in each player's colour.

## Files

- `src/js/*.js`: the game, joined in name order by `build.py`.
  - `30-art.js`: painted textures and skies.
  - `31-gl.js`: a small WebGL engine.
  - `32-world.js`: people, props and scenery builders.
  - `33-sets.js`: the three level sets, with view culling and detail levels.
  - `40-stages.js`: levels, areas, cover spots and waves.
  - `50-game.js`: rules.
  - `55-draw.js`: 3D drawing and the HUD.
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
- `node test/run.js [players] [accuracy]`: plays a whole mission with scripted shooters and prints the timeline and result.
- `node test/t13.js`: six phones on mixed networks, a seventh phone refused, and a direct link lost mid-game.
- `node test/pad.js`: the phone shows HOLD FIRE and the DON'T SHOOT penalty.
- `node test/s1.js [lobby,brief,1.0,...,ending,debrief]`: screenshots into `shots/`.

## Performance

- The world is cut into chunks, and only the chunks in view and nearer than the fog are drawn.
- Scenery is thinned and simplified with distance.
- The 3D picture is capped at 1920 px wide and scales itself down (to half at most) on computers that cannot keep 42+ fps. The HUD always stays sharp.
