# Pulau Pancing — Cozy Fishing on a Tropical Island

Z-Axis Awards 2026 Gaming entry (in progress — not submitted yet).

## What it is
A cozy 3D fishing game on a tropical island in the sea at sunset. You play the Meshy Pro
fisherman (Ultra 4K, rigged, Mixamo skeleton), walk the island and dock, cast
your line, and catch fish — including the legendary glowing fish that only
appears at night.

## Setting change — grounded island, not floating (2026-12-05)
Dell objected to the floating island: the game should be on land and sea.
The island is now a **grounded coastal island in the sea**: grass top and
dirt, a sand beach ring at the waterline, and a rock base that continues down
below the sea surface (visible faintly through the semi-transparent water).
The distant mini-islands are sea islets rising out of the water, and the
dock posts reach down into the water. Nothing hangs in the air underneath —
no floating underside, no void below. Title and all in-game text updated
("Floating Island" → "Tropical Island").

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
- Wait for a bite, then press **Space** when the white marker is in the green zone
- **U** — shop (rod upgrades, golden bait, second fishing spot), **T** — skip 1 hour,
  **M** — mute, **Esc / P** — pause

## Game loop
Cast → wait → bite → timing bar → catch → coins → upgrades → rarer fish.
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
  actually sits in frame (camera tilted up slightly: 8 m back, 5 m up,
  look-at 3.2 m).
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

## Placeholders (to replace, not blockers)
- **Island / hut / lanterns** — procedural Three.js geometry (clean,
  warm sunset palette). The coastal island itself may be replaced by a Meshy model later.
- **Legendary fish** — procedural glowing fish mesh; a Meshy legendary-fish model
  can replace `legendFish` later.

## Credits
Fisherman model: Meshy 7.5 Flagship, Ultra 4K, 4K PBR texture, Humanoid auto-rig
(Meshy Pro). Game code: Three.js. Sound: synthesized WebAudio, no external files.
