# FISHING SURVIVAL

Z-Axis Awards 2026 Gaming entry (in progress — not submitted yet).

## What it is
A cozy 3D fishing game on coastal land (daratan pesisir) by the sea at sunset. You play the Meshy Pro
fisherman (Ultra 4K, rigged, Mixamo skeleton), walk the shore and dock, cast
your line, and catch fish — including the legendary glowing fish that only
appears at night.

## Setting change — coastal land (2026-12-05)
Dell objected to the old floating setting: the game should be on land and sea.
The game is now on **coastal land (daratan pesisir) by the sea**: grass and
dirt ground, a sand beach ring at the waterline, and a rock base that
continues down below the sea surface (visible faintly through the
semi-transparent water). The distant mini-islands are sea islets rising out
of the water, and the dock posts reach down into the water. Nothing hangs in
the air underneath — no floating underside, no void below.
**Text sweep (2026-12-05):** all visible text says coastal land now — the
title screen subtitle is "Memancing santai di daratan pesisir — bersama
kucing putihmu", the page title is "FISHING SURVIVAL", and the old
floating-island wording is gone from every visible string (a grep for it
returns zero hits; test-pulau.js checks it). The game was renamed 2026-12-05
from "PULAU PANCING" to "BOY & ANNISA — FISHING SURVIVAL", then corrected
the same day to just "FISHING SURVIVAL" (Dell's decision — Boy & Annisa are
the characters in the game, not the title); the GitHub repo stays
`Adelia1212/pulau-pancing` and the Pages URL is unchanged.

## Fixes — movement, camera, everything solid (2026-12-05)
- **Movement (LUMO formula):** camera-relative — W walks away from the camera, S toward it, D screen-right, A screen-left, at any camera yaw; the fisherman turns smoothly toward his actual direction of travel.
- **Camera NEVER auto-zooms:** the old raycast pulled the camera in whenever a pine canopy blocked the view, so it zoomed on its own every time he walked under a tree. That pull-in is gone. The zoom the player chose (default 12 m, wheel / `+` / `-` / pinch 8–18 m) is kept exactly; a blocked view is dodged by swinging the camera around the player (same distance) or, if no swing clears it, by lifting it above the obstacle. Canopies never trigger anything — only solid trunks and hut walls count.
- **Everything solid:** one obstacle list (hut, pine trunks, shore rocks, dock posts, lantern poles, lighthouse rock, boat hull) blocks the fisherman AND the cat. Bushes and flowers stay walkable. When a move is blocked he **slides** along the obstacle's tangent instead of stopping dead — the character goes around rocks and trees like a real person would.
- **Sizes:** fisherman 1.7 m (was 1.9 m), cat +15% (head ~0.44 m above paws).
- **Catch showcase (Dell, 2026-12-05):** a catch no longer banks instantly — the game freezes on a showcase where the fish is shown BIG and CLEAR as a procedural 3D fish (ellipsoid body + tail fin + dorsal fin + eyes, coloured by species, legendary glows gold) spinning slowly on its own canvas, with name, rarity and coins below. It stays frozen until the player taps **"🎣 Simpan ke Keranjang"** — no auto-continue, no timeout. The small emoji stays only inside the reel bar. Green zone +15% longer (0.22 → 0.253, rod upgrades still +8% per level on top) because Dell found the reel too hard.

## Files
- `index.html` — the whole game (Three.js r160, local files only, no CDN)
- `three.module.js` — Three.js r160 (copied from the Skyfall build)
- `GLTFLoader.js` — GLTF loader for r160 (copied from the Skyfall build)
- `Meshy_AI_model_20261205_animate.glb` — fisherman hero, 36.9 MB, Ultra 4K,
  20,000 faces, Humanoid rig, animations: Walking, Running, Fishing_Cast
- `fisherman-basecolor-2k.png` — 2K copy of the fisherman's base-color texture,
  extracted from the GLB. Fallback only: the GLB's two 4K textures fail to load
  through GLTFLoader blob URLs in software-GL/headless environments (the same
  PNGs decode fine standalone). If the base-color map is missing after load,
  the game loads this file instead so the fisherman is never gray. On a real
  GPU the GLB's own 4K textures load and this file is unused.
- `white-cat.glb` — white cat companion, 33.3 MB, Ultra 4K, 17,772 faces,
  Quadruped Dog rig, animations: cat_idle, cat_walk, fox_mon_xiaohuli_01_sit.
  Sits at the dock, follows the fisherman when he walks (cat_walk), sits
  again (resting) while he fishes. Scaled by its skeleton: head 0.39 m above
  its paws, paws planted on the ground.
- `cat-basecolor-2k.png` — 2K copy of the cat's base-color texture, same
  headless fallback as the fisherman's.
- `test-pulau.js` — headless logic test (`node test-pulau.js`)
- `serve.sh` — local server for testing

## How to play
Serve it (module scripts + GLB fetch need http, not `file://`):
```
./serve.sh        # then open http://localhost:8901/
```
or deploy the folder as-is to GitHub Pages.

- **WASD / Arrow keys** — walk (hold a key, he keeps walking), **Shift** — run
- **Space** — cast at the glowing ring on the dock / reel in
- **Mouse drag** — look around (orbits the camera)
- **Mouse wheel / + / -** — zoom the camera (8–18 m, default 12 m; height scales with distance)
- **On HP (Android/iOS):** on-screen D-pad (▲▼◀▶) + 🎣 CAST button, drag on
  the screen to look around, two-finger pinch to zoom. Touch and keyboard drive the SAME movement and
  camera code (the D-pad writes the same `S.keys` the keyboard writes), so a
  fix on one platform can never break the other — PC + HP is a standing rule
  for all our games.
- Wait for a bite, then press **Space** when the white marker is in the green zone
- **U** — shop (rod upgrades, golden bait, second fishing spot), **T** — skip 1 hour,
  **M** — mute, **Esc / P** — pause

## Game loop
Cast → wait → bite → Stardew reel (hold to keep the fish in the green zone) → catch showcase (big 3D fish, tap "Simpan ke Keranjang" to bank it) → coins → upgrades → rarer fish.
Night brings the **Ikan Cahaya** (legendary glowing fish, 500 coins). Catching it
shows the golden Legendary banner and is saved as your best catch.

## Talking — speech bubbles
The fisherman and the cat talk (Bahasa Indonesia). Neither GLB has a rigged
jaw, so the GLBs were NOT remodeled and no jaw bone is animated. Talking is
shown three ways:
1. A speech bubble anchored above the speaker's head (projected to screen
   every frame, follows the character as he walks).
2. The Head bone nods gently while a line is showing. (In the GLB file it is
   `mixamorig:Head`; GLTFLoader strips the colon, so the game finds it as
   `mixamorigHead`.)
3. A little mouth inside the bubble opens/closes (CSS animation) while speaking.
Lines: greeting on start, cast/waiting/bite/catch/miss, legendary + night,
shop purchase, idle chatter every ~25s, and the cat's "Meong!" lines — the
cat's bubble anchors above its head bone, same system as the fisherman's.
**Mouths (verified visually, not invented):** the fisherman's painted face
has a clear small smile under his bucket hat. The cat has a wide open
smiling mouth — pink with tongue, sculpted in the geometry + textured — but
Meshy does not rig the jaw, so it never opens/closes in 3D; it talks through
the bubble.

## Visual upgrade — sunset ocean + pine trees (2026-12-05)
From two reference images Dell shared (a sunset fishing scene and a misty
pine-lake morning). All procedural Three.js, same warm style:
- **Sky:** sunset gradient with a real pink mid-band (purple top → pink →
  orange horizon), clouds tinted pink at sunset, and a low sun disc that
  actually sits in frame (camera tilted up slightly: default 12 m back,
  ~7 m up, look-at 3.2 m; wheel / + / - zooms 8–18 m, height scales 0.58x).
- **Sea:** calm mauve/pink-purple water matching the sky (more opaque than
  the first try — at grazing angles the old 0.78 opacity showed the dark
  under-sky through it), gentle waves, 140 twinkling sun sparkles, 11 white
  foam patches riding the waves around the dock and shore.
- **Underwater:** 28 swaying seaweed silhouettes (purple/green, kept just
  below the surface) and 10 colourful fish swimming just under the surface.
- **Horizon:** a red-and-white lighthouse on a rock (rotating beam), two tiny
  islands with little houses and palm trees, grey rock cliffs, and a small
  blue fishing boat — all placed so they read from the spawn view.
- **Trees:** the old 3-cone trees are now 7 tall pine/firs (5 layered cones,
  straight trunks), plus 10 lush bushes, 5 big grey shore rocks, 5 drifting
  warm-mist puffs low over the water, and 3 dragonflies fluttering by the dock.
- **Light:** warmer sun (2.0) + hemisphere (0.95, mauve sea-bounce) + a warm
  fill light from the east, exposure 1.12 — bright and clear, never dull.
- Screenshots (headless Chrome, sunset): `screenshot-sunset.png` (island
  view: sun, lighthouse, pines) and `screenshot-dock.png` (mauve sea, foam,
  cat on the dock).

## Live-site bug fixes (2026-12-05, from a real-Chrome play-test)
1. **T-pose idle + walking:** the GLB has no idle clip and its bind pose is a
   T-pose, so he stood with his arms straight out whenever no clip played.
   Fixed WITHOUT remodeling the GLB: a procedural idle pose (arm rotations
   measured from the bind pose in headless Chrome) lowers his arms to his
   sides with a slight elbow bend + breathing, blended in/out smoothly. The
   Walking clip itself was verified to move the bones (headless probe), so
   walking now shows a real stride; the idle T-pose was the main thing the
   play-test saw between key taps.
2. **Camera clipping through the hut/pines:** invisible colliders (hut box +
   pine canopy cylinders) + a raycast from the fisherman to the camera pulls
   the camera in front of whatever blocks the view. The player also can't
   walk through the hut walls or pine trunks anymore.
3. **Clock vs phase out of sync:** the HUD clock only updated when
   updateHUD() ran, so it froze (e.g. 15:50) while the phase label kept
   cycling. Now clock, time bar and phase all derive from the one time
   source `S.time` via `phaseInfo()`, refreshed every frame in updateSky.
   Phase boundaries are real hours (NIGHT 20:00–05:00, DAWN 05:00–07:00,
   MORNING 07:00–14:00, SUNSET 14:00–17:30, DUSK 17:30–20:00).
4. **Fishing couldn't be triggered:** the ring zone was small and silent.
   Now the zone is ~5 m with a visible zone disc + a bobbing down-arrow, a
   "🎣 Press SPACE to cast!" prompt appears inside the zone, and the hint
   shows the distance to the ring while approaching.
5. **Cat lagging behind:** her old top speed (4 m/s) was slower than his
   walk (6.5 m/s). Follow speed now scales with distance (7–13 m/s, always
   faster than his walk), she follows even when he stops, and teleports to
   2 m behind him if she falls more than 15 m behind.
6. **Boat floating above the water:** it sat at y=-2.0 while wave troughs
   dip to -2.85. Now it sits at y=-2.7 just off the north-west shore and
   rides the actual wave height, so the hull stays in the water.
7. **Mitten hands (cheap fix, no GLB regen):** procedural leather fishing
   gloves parented to each hand bone cover the fused-finger slab, and a 3D
   fishing rod (with reel + line to the bobber) is gripped in both hands
   while casting/waiting/biting, covering the palms at the most visible moment.
8. **Movement direction wrong (2026-12-05, same bug class as LUMO):** the
   old code moved in WORLD axes (W = -Z, S = +Z, A = -X, D = +X) while the
   camera sat behind the player's heading, so every turn swung the camera
   and the keys felt random/inverted. Fixed with LUMO's proven formula:
   movement is camera-relative from an independent camera yaw (`S.camYaw`,
   0 at spawn = the opening view), the fisherman turns smoothly toward the
   direction of travel (shortest-angle lerp), and the camera sits behind the
   camera yaw — never behind the player's heading, never auto-orbiting.
   Mouse drag on the canvas orbits the camera yaw (LUMO's sensitivity).
   test-pulau.js now simulates every key at camYaw 0° and 90° and asserts
   W = camera forward, D = camera right, etc.
5. **Camera too close (Dell, 2026-12-05):** the fixed 8 m back / 5 m up camera
   is now a zoom: default **12 m**, min **8 m**, max **18 m** (beyond 18 m the
   1.7 m hero is too small to read). Height scales with distance (0.58x, so
   12 m → ~7 m up, 18 m → ~10.5 m up) and the distance smooth-lerps toward
   its target. Mouse wheel, `+`/`-` keys, or two-finger pinch on HP zoom;
   the raycast + push-out collision uses the new distance, and the
   drag-orbit pauses while pinching.
6. **Pine trunks solid + fisherman 1.7 m (Dell, 2026-12-05):** trunk collision
   is now per-pine (trunk + player radius, min 1.2 m — the old flat 0.9 m let
   his hat poke into the lowest canopy and let the cat teleport INTO a trunk;
   the teleport spot now checks blockedAt too). The camera is verified to stay
   out of pine canopies at the new zoom distances. The fisherman is scaled to
   **1.7 m** (was 1.9 m) by scaling the character group only — no remodel /
   re-rig; gloves (children of hand bones) and the 3D rod (placed from
   hand-bone world positions) follow automatically, and the speech-bubble
   anchor drops to +2.3 m. The cat is unchanged.
7. **Cat +15% bigger (Dell, 2026-12-05):** she looked too small next to the
   1.7 m fisherman, so her head-bone target is now **~0.44 m above her paws**
   (was 0.38 m) — the whole cat scales ~15% by the same two-pass loader
   rescale (group scale only, no remodel / re-rig). Her paws are re-planted
   on the ground after the rescale, and follow behavior, Bond logic, and
   animations are untouched.

## Placeholders (to replace, not blockers)
- **Coastal land / hut / lanterns** — procedural Three.js geometry (clean,
  warm sunset palette). The coastal land itself may be replaced by a Meshy model later.
- **Legendary fish** — procedural glowing fish mesh; a Meshy legendary-fish model
  can replace `legendFish` later.

## Credits
Fisherman model: Meshy 7.5 Flagship, Ultra 4K, 4K PBR texture, Humanoid auto-rig
(Meshy Pro). Game code: Three.js. Sound: synthesized WebAudio, no external files.
