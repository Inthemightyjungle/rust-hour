# BRING THEM HOME — Cinematic Build v0.2

> **On GitHub Pages** this build is served as `index.html` at https://inthemightyjungle.github.io/rust-hour/bring-them-home/cinematic-v02/ (the file was delivered as `bring-them-home.html`). The main game at `bring-them-home/` is still v2.
>
> Checked after delivery: a full scripted mission (3 players, air route) runs from the vote to the debrief without errors, and the game renders in WebGL in all four levels with the new bus textures.

A modified version of the complete browser game supplied in the design package. The original mission and scoring logic remain in the source. This is a playable-build candidate, not a final photorealistic production build.

## Launch (single player)
1. Extract the ZIP. Open `bring-them-home.html` in a current desktop Chrome or Edge browser with hardware acceleration/WebGL enabled. No server or internet is required for local solo play.
2. Select Add mouse player, then Start mission. The Start button also adds a mouse player automatically if none has joined.
3. Shoot a route-vote panel. Follow the on-screen instructions.

## Controls
- Aim: mouse movement. Fire: left click (hold for appropriate weapon / torch mode).
- Shield and reload: hold Space, right mouse button, or move the cursor off the game screen. Release to resume firing.
- P or Esc: pause/resume. Enter: advance eligible mission transitions. Full screen: top-right button.
- During the chase, player 1 controls steering by aiming left/right. Follow the game's on-screen prompts.

## Phone multiplayer (1–6 players)
Serve the HTML file over HTTPS using your own static host. Open the host on a desktop and scan the QR code on the phone, or open the same URL with `#join` and enter the room code. Grant motion access if prompted; thumb aim is also available. A phone can force host view with `#host`. The original networking architecture uses PeerJS, public STUN and public MQTT fallback brokers. These services require internet access and were not validated in this environment. The room code is not secure authentication. Do not use real names or sensitive content; use a private/signalling and relay deployment before an operational/public event. Local file mode disables networking. Live multi-device play, network resilience and gyro calibration still require on-site testing.

## Changes
- All five reference-derived ALL BEST TOUR body textures integrated; source images are also in `reference-assets/`. Correct cream/olive paint, green/orange stripe, slogans, and ABT 154 plate. The mesh preserves the original collision envelope; this is a simplified textured vehicle, not a photogrammetric replica. The interior remains the original game model.
- More rounded character limbs, higher tessellation on character head/gear shapes, additional taskforce gear details, fabric and textured uniform materials. The original red hostile and yellow taskforce armband rules are preserved; hostages/civilians retain civilian identification.
- Material micrograin, stage-specific lighting revisions, cinematic vignette, updated gold/dark arcade interface, embedded high-resolution texture atlas with GPU-size fallback.
- Existing full mission retained: lobby, air/sea vote and insertion, jungle recon, kampung stealth/cutting/breach, escape, bus chase and final boss, extraction, scoreboard. Original hit detection, controls, score logic, difficulty and adaptive resolution retained.

## Validation and limitations
- Node syntax check: passed.
- Chromium DOM/game logic smoke test: passed (six embedded images decoded, mouse added, lobby-to-vote transition, stages 1–4 initialized, no JS page errors).
- Canvas2D atlas + simulated GPU mesh uploads: passed (seven scene worlds, 49 atlas tiles, 45 model entries, 49 rig entries, all five bus tiles).
- Real WebGL rendering: blocked by test environment. Shader compilation, frame rate, actual visual quality, full end-to-end playthrough and live phone multiplayer are NOT verified. No real device or projection testing has been performed.
- The approved Round 1 artwork is a target, not a screenshot of this build. The full Round 2/3 art manifest has not been completed, and this version is not photorealistic. Original game mechanics have not been independently validated end-to-end.

All runtime assets are embedded in the HTML, including the fonts already supplied in the original. The individual reference-derived textures are included for development use; they are not required to launch.
