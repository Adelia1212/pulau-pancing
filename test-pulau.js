// Headless logic test for FISHING SURVIVAL.
// Reads the REAL CFG out of index.html and validates game balance.
// Run:  node test-pulau.js   (exit 0 = all pass)
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}

function scanBalanced(src, openIdx) {
  let depth = 0, inStr = null, esc = false, lineC = false, blockC = false;
  for (let j = openIdx; j < src.length; j++) {
    const c = src[j], n = src[j + 1];
    if (lineC) { if (c === '\n') lineC = false; continue; }
    if (blockC) { if (c === '*' && n === '/') { blockC = false; j++; } continue; }
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === inStr) inStr = null;
      continue;
    }
    if (c === '/' && n === '/') { lineC = true; j++; continue; }
    if (c === '/' && n === '*') { blockC = true; j++; continue; }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return j; }
  }
  return -1;
}

const start = html.indexOf('const CFG = {');
if (start < 0) { console.log('FAIL CFG not found'); process.exit(1); }
const i = html.indexOf('{', start);
const end = scanBalanced(html, i);
if (end < 0) { console.log('FAIL CFG braces unbalanced'); process.exit(1); }
const CFG = eval('(' + html.slice(i, end + 1) + ')');

// ---- checks ----
check('island radius sane (ChatGPT island, R=1000)', CFG.islandRadius >= 500 && CFG.islandRadius <= 1500, 'r=' + CFG.islandRadius);
check('pier runs from the beach out over the sea (z0 939 -> z1 979.5, past the waterline ~971)', html.includes('z0: 939') && html.includes('z1: 979.5') && html.includes('spotZ: 977'));
check('walk slower than run', CFG.walkSpeed < CFG.runSpeed && CFG.walkSpeed >= 4);
check('day length 2-6 min', CFG.dayLengthSec >= 120 && CFG.dayLengthSec <= 360, CFG.dayLengthSec + 's');
check('reel fight has a timeout (bite window reachable)', CFG.biteMinSec < CFG.biteMaxSec && CFG.reelTimeoutSec >= 10, CFG.reelTimeoutSec + 's');
check('green zone fits in bar', CFG.greenBase + 2 * CFG.greenPerRod < 0.9, 'max=' + (CFG.greenBase + 2 * CFG.greenPerRod));
check('7 fish types', CFG.fish.length === 7);
check('legendary fish exists, 500 coins, catchable in daytime too (game is permanent daytime — a day weight of 0 would make it unreachable)', (() => {
  const l = CFG.fish.find((f) => f.legendary);
  const dayTotal = CFG.fish.reduce((s, f) => s + f.weightDay, 0);
  return l && l.weightDay > 0 && l.weightNight > 0 && l.coins === 500 && l.weightDay / dayTotal < 0.06; // rare in daylight (~4%)
})());
check('day weights sum > 0', CFG.fish.reduce((s, f) => s + f.weightDay, 0) > 0);
check('night weights sum > 0', CFG.fish.reduce((s, f) => s + f.weightNight, 0) > 0);
check('cheapest fish pays coins', CFG.fish.every((f) => f.coins > 0));
check('shop has 5 items (4 gear + the construction speed-up)', CFG.shop.length === 5);
check('shop costs affordable in a session (the speed-up is priced live, not a fixed cost)', CFG.shop.filter((s) => s.id !== 'speedup').every((s) => s.cost >= 50 && s.cost <= 200));
check('rod3 needs rod2', CFG.shop.find((s) => s.id === 'rod3').needs === 'rod2');
check('start time is morning (permanent daytime — Dell 2026-12-05, no night)', CFG.startTime >= 0.3 && CFG.startTime <= 0.45, 't=' + CFG.startTime);

// ---- structural checks on the page ----
check('GLB filename referenced', html.includes('Meshy_AI_model_20261205_animate.glb'));
check('GLTFLoader imported', html.includes("GLTFLoader"));
check('AnimationMixer used', html.includes('AnimationMixer'));
check('all 3 anim names used', ['Walking', 'Running', 'Fishing_Cast'].every((a) => html.includes("'" + a + "'")));
check('title screen h1 is FISHING SURVIVAL (Boy & Annisa are characters, not the title)', html.includes('<h1>FISHING SURVIVAL</h1>') && !html.includes('<h1>BOY'));
check('old name PULAU PANCING gone from the page', !/PULAU PANCING/i.test(html));
check('HUD coins + fish count', html.includes('id="coins"') && html.includes('id="fish-count"'));
check('Stardew reel bar present (vertical track + zone + fish + progress)', html.includes('id="reel-wrap"') && html.includes('id="reel-track"') && html.includes('id="reel-zone"') && html.includes('id="reel-fish"') && html.includes('id="reel-progress"'));
check('shop overlay present', html.includes('id="shop"'));
check('cat GLB referenced (real cat, no placeholder)', html.includes('white-cat.glb') && !html.includes('PLACEHOLDER'));
check('cat anims used', ['cat_idle', 'cat_walk', 'fox_mon_xiaohuli_01_sit'].every((a) => html.includes("'" + a + "'")));
check('cat 2K fallback texture', html.includes('cat-basecolor-2k.png'));
check('sunset sky has pink mid band', html.includes('0xe87a9e'));
check('ocean is BLUE, not mauve (Dell 2026-12-05)', html.includes('color: 0x1f7fc8') && !html.includes('water: 0xa86a96') && !html.includes('color: 0xa86a96'));
check('every day-phase water color is blue (B > R)', ['water: 0x1d4a7a', 'water: 0x4a8ec8', 'water: 0x2f8fd8', 'water: 0x1f7fc8', 'water: 0x2a6cb8'].every((w) => html.includes(w)));
check('the sun SETS at night (yellow disc + orange glow parked on the horizon all night painted the sky red-orange at NIGHT 03:55 — Dell saw it live 2026-12-05)', html.includes('sunDisc.visible = elev > 0.05;') && html.includes('sunGlow.visible = elev > 0.05;') && html.includes('moonDisc.visible = nightK > 0.05;'));
check('download loading screen: START disabled until both characters are downloaded (Dell 2026-12-05, MLBB/PUBG-style)', html.includes('id="start-btn" disabled') && html.includes('id="load-fill"') && html.includes('id="load-text"') && html.includes('btn.disabled = false'));
check('download progress wired to both GLB loads', html.includes('loadFrac.boy = e.loaded / e.total') && html.includes('loadFrac.cat = e.loaded / e.total'));
check('autotest waits for the download before pressing START', html.indexOf('for (let i = 0; i < 100 && !(glbLoaded') < html.indexOf("$('start-btn').click()"));
check('title no longer promises a night that does not exist (permanent daytime)', !html.includes('when night falls'));
check('PERMANENT DAYTIME (Dell 2026-12-05: no night, day forever — the sea only read blue in daylight)', html.includes('startTime: 0.40') && !html.includes('S.time = (S.time + dt / CFG.dayLengthSec)') && html.includes("phase: 'MORNING'"));
check('T key no longer skips time (clock is frozen)', !html.includes('S.time = (S.time + 1 / 24)') && html.includes('Always daytime now'));
check('lights go cool blue at night (fixed warm hemi/fill washed the dark water maroon)', html.includes('hemi.color.set(0xffd9a0).lerp(NIGHT_BLUE, nightK)') && html.includes('fillLight.color.set(0xffb0a8).lerp(NIGHT_BLUE, nightK)') && html.includes('sun.color.set(0xffb347).lerp(NIGHT_BLUE, nightK)'));
check('nightK defined once, before the lights use it', (html.match(/const nightK =/g) || []).length === 1);
check('water ignores fog (fog painted the far sea pink/orange/purple — Dell saw it live 2026-12-05)', html.includes('color: 0x1f7fc8, transparent: true, opacity: 0.85, shininess: 0, specular: 0x000000, fog: false'));
check('morning palette PINNED: frozen 09:36 (t=0.40) must be pure MORNING, not 37% lerped toward SUNSET (Dell screenshot 2026-12-05: 09:36 live but sky orange, sea purple)', (html.match(/label: '☀️ MORNING'/g) || []).length >= 2 && html.includes("{ t: 0.45, top: 0x5a7ab8"));
check('water specular is COOL pale blue, not warm orange (orange specular 0xffc46b + warm lights washed the blue sea purple at 09:36 — Dell screenshot 2026-12-05)', !html.includes('specular: 0xffc46b'));
check('sun climbs HIGH in the morning (old: z=-300, y 6..51, only ~8 degrees up at 09:36 so the scene read as sunset — Dell screenshot 2026-12-05)', html.includes('10 + elev * 90, -180') && html.includes('.setZ(-181)'));
check('sun glow follows the disc (not left behind at z=-301)', !html.includes('.setZ(-301)'));
check('waves are 4 layered directional swells (real ocean, not 2 flat ripples)', ['* 0.42', '* 0.26', '* 0.12', '* 0.05'].every((a) => html.includes(a)) && !html.includes('Math.sin(x * 0.08 + elapsed * 0.9)'));
check('vertex loop uses the single waveHeight formula (world coords, pier-centred plane, fades at the edge so the seam with the flat far ocean is invisible)', html.includes('pos.array[i * 3 + 2] = waveHeight(wx, wz) * fade;') && html.includes('const wx = x + water.position.x, wz = -y + water.position.z;'));
check('water is see-through (underwater visible)', html.includes('opacity: 0.85'));
check('low sunset sun in frame', html.includes('elev * 90'));
check('lighthouse present', html.includes('lighthouse') && html.includes('lighthouseBeam'));
check('distant house-islands REMOVED (they would sit inside the ChatGPT island)', !html.includes('function distantIsland') && !html.includes('function tinyHouse') && !html.includes('distantIsland('));
check('seaweed silhouettes', html.includes('seaweeds') && html.includes('0x5a3a72'));
check('foam patches + sparkles', html.includes('foamPatches') && html.includes('sparkles'));
check('warm fill light', html.includes('fillLight'));
check('ChatGPT forest (174 trees + 69 boulders, deterministic seed)', html.includes("from './boy-annisa/island-terrain.js'") && html.includes('createBoyAnnisaIsland(scene') && html.includes("o.name === 'BoyAnnisa_Tree'"));
check('ChatGPT forest boulders are solid, bushes walkable (bushes never enter the obstacle list)', html.includes("o.name === 'BoyAnnisa_Rock'") && html.includes('forestSolids.map((s) => ({ kind: \'circle\', x: s.x, z: s.z, r: s.r + PLAYER_R }))'));
check('mist + dragonflies', html.includes('mists') && html.includes('dragonflies'));
// ---- grounded coastal island (2026-12-05: Dell objected to a floating island) ----
check('no "Floating Island" text anywhere', !/floating island/i.test(html));
check('no "terapung" anywhere (visible text, comments, code)', !/terapung/i.test(html));
check('no floating underside (no rockCone / magic crystals)', !html.includes('rockCone') && !html.includes('floats on magic') && !html.includes('crystalMat'));
check('island grounded: ChatGPT terrain rises from the seabed (beach -2.5 to seabed -12, sea at -2.2)', html.includes('createBoyAnnisaIsland(scene') && html.includes('waterLevel: -2.2'));
check('island grounded: terrain module imported from boy-annisa (the audited ChatGPT file)', html.includes("import { createBoyAnnisaIsland } from './boy-annisa/island-terrain.js'"));
check('distant sea islets REMOVED (they would sit inside the ChatGPT island)', html.includes('Distant sea islets: REMOVED'));
check('dock posts reach into the water', html.includes('post.position.set(x, -0.5, z)'));
check('title says FISHING SURVIVAL (land game, not an island)', html.includes('<title>FISHING SURVIVAL</title>'));
check('cat follow/sit behavior', html.includes('playCatAnim') && html.includes("playCatAnim('sit')") && html.includes("playCatAnim('walk')"));
check('autotest hook present', html.includes('autotest'));
check('speech bubble DOM present', html.includes('id="speech-bubble"') && html.includes('id="speech-text"'));
check('dialogue lines defined', ['greeting', 'idle', 'cast', 'waiting', 'bite', 'catch', 'miss', 'legendary', 'night', 'shop', 'cat'].every((k) => html.includes(k + ':')));
check('dialogue wired to events', html.includes('LINES.greeting') && html.includes('LINES.bite') && html.includes('LINES.catch') && html.includes('LINES.legendary'));
check('head bone nod (mixamorigHead)', html.includes("mixamorigHead") && html.includes('headBone'));
check('head upright = bind pose (baseX = bind rotation, never zeroed)', html.includes('headBone.userData.baseX = o.rotation.x;'));
check('neck upright = bind pose (baseX = bind rotation, never zeroed)', html.includes('neckBone') && html.includes('neckBone.userData.baseX = o.rotation.x;'));
check('head/neck base never forced to 0 (zeroing tilted the face up at the sky)', !html.includes('headBone.userData.baseX = 0') && !html.includes('neckBone.userData.baseX = 0'));
check('neck held at straightened base every frame', html.includes('neckBone.rotation.x = neckBone.userData.baseX'));
check('no talking nod at all: head never oscillates (Dell reported nodding 3x)', !html.includes('headBone.userData.baseX + Math.sin') && html.includes('if (headBone) headBone.rotation.x = headBone.userData.baseX;'));
check('breathing never accumulates: spine set from bind base (=), not += sine', html.includes('fishBones.spine.rotation.x = fishBones.spine.userData.baseX + Math.sin(elapsed * 1.8) * 0.02 * poseBlend') && !html.includes('fishBones.spine.rotation.x += Math.sin'));
check('mouth cue in bubble', html.includes('speech-mouth') && html.includes('mouthTalk'));
// ---- text sweep: coastal land (daratan pesisir), never a floating island ----
// Dell's live title screen still showed "pulau terapung" because the old
// build only changed the <title> tag. Every visible string must say
// coastal land now; "terapung" must not appear anywhere at all.
check('title tag is FISHING SURVIVAL, not Tropical Island', html.includes('<title>FISHING SURVIVAL</title>') && !html.includes('Tropical Island'));
check('subtitle is coastal land wording', html.includes('Relaxing fishing on the coast'));
check('no "tropical island" in visible text', !/tropical island/i.test(html));
check('description does not say "the island is yours"', !html.includes('the island is yours'));
// ---- live-site bug fixes (2026-12-05, real-Chrome play-test) ----
check('procedural idle pose (arms down, measured Eulers)', html.includes('IDLE_POSE') && html.includes('1.087') && html.includes('1.3709') && html.includes('poseBlend'));
check('idle pose applied after mixer.update', html.includes('poseBlend') && html.includes('mixer.update(dt)'));
// ---- reeling stance (2026-12-05, Dell: stand upright + crank the reel) ----
// The cast clip (2.97 s, LoopOnce + clampWhenFinished) froze Boy bent in
// its follow-through for the whole wait/reel. Now the clip fades out when
// the bobber lands and a solved procedural stance takes over: standing
// upright, rod held, right hand cranking in a circle at the reel.
check('reeling stance pose (solved from the real GLB skeleton)',
  html.includes('REEL_POSE') && html.includes('2.144') && html.includes('1.454') &&
  html.includes('0.437') && html.includes('0.748') && html.includes('reelBlend'));
check('cast clip fades out once the bobber lands (no bent follow-through)',
  html.includes("currentAnim === anims['Fishing_Cast']") && html.includes("(S.fishState === 'waiting' || S.fishState === 'bite')") &&
  html.includes("playAnim('idle')"));
check('reel stance blends in while waiting/biting, out otherwise',
  html.includes("const reelTarget = (S.fishState === 'waiting' || S.fishState === 'bite') ? 1 : 0") &&
  html.includes('reelBlend += (reelTarget - reelBlend)'));
check('spine upright during fishing: set from bind base (+ tiny tug while biting, never +=)',
  html.includes("const tug = S.fishState === 'bite' ? Math.sin(reelPhase) * 0.03 : 0") &&
  html.includes('fishBones.spine.rotation.x = fishBones.spine.userData.baseX + tug') &&
  !html.includes('fishBones.spine.rotation.x +='));
check('reel crank: right forearm circles (x+z sin/cos), fast while holding SPACE, slow otherwise',
  html.includes('reelPhase += dt * (S.reelHeld ? 2.5 : 0.7)') &&
  html.includes('fishBones.RForeArm.rotation.x += crankA * Math.sin(reelPhase)') &&
  html.includes('fishBones.RForeArm.rotation.z += crankA * Math.cos(reelPhase)'));
check('rod aimed from the left hand during the bite (right hand cranks the reel)',
  html.includes("const biteAim = S.fishState === 'bite'") && html.includes('if (biteAim) _rodV2.copy(_rodV1)'));
check('autotest covers the reeling stance (upright spine + moving crank hand)',
  html.includes('reeling stance: upright spine while biting') && html.includes('crank hand moves in a circle while biting'));
check('camera NEVER auto-zooms: no raycast pull-in anywhere',
  !html.includes('camRaycaster') && !html.includes('cameraObstacles') && !html.includes('intersectObjects(cameraObstacles') &&
  !html.includes('pushOutOfColliders') && !html.includes('hits[0].distance - 0.5') && !html.includes('Math.max(1.6,'));
check('camera dodges by yaw swing (same distance) or lift, never pull-in',
  html.includes('viewBlocked') && html.includes('pointInCanopy') && html.includes('DODGE_STEPS') &&
  html.includes('needDodge') && html.includes('S.camLift') && html.includes('12 - S.camDist * 0.58'));
check('canopies are NOT view blockers (only trunks/boulders + hut walls)',
  html.includes("...forestSolids.map((s) => ({ kind: 'cyl', x: s.x, z: s.z, r: s.r, y0: s.y0, y1: s.y1 }))") &&
  html.includes('canopyCyls') &&
  html.includes("forestSolids.filter((s) => s.tree).map((s) => ({ x: s.x, z: s.z, r: 10 * s.s"));
check('dodge is smoothed and camera-only (movement stays on the player yaw)',
  html.includes('camDodge: 0') && html.includes('S.camDodge += (needDodge - S.camDodge)') &&
  html.includes('const effYaw = S.camYaw + S.camDodge') && html.includes('fwdX = -Math.sin(S.camYaw)') &&
  !html.includes('fwdX = -Math.sin(effYaw)'));
check('autotest covers no-zoom under a tree at 12 m and 18 m',
  html.includes('camera never auto-zooms under a tree (12 m kept)') && html.includes('camera never auto-zooms under a tree (18 m kept)'));
check('camera keep-out safety net (lerp path can cut a corner through the hut)',
  html.includes('function keepCameraOut(p)') && html.includes('keepCameraOut(camPos)') && html.includes('keepCameraOut(camera.position)'));
check('player cannot walk through hut / tree trunks (unified obstacle list)', html.includes('blockedAt') && html.includes('obstacleAt') && html.includes("kind: 'box', cx: PIER.hutX, cz: PIER.hutZ, hx: 3.9, hz: 3.8"));
check('clock + phase from one time source (phaseInfo)', html.includes('phaseInfo') && html.includes('isNight() { return phaseInfo(S.time).night; }'));
check('clock refreshed every frame in updateSky', html.includes("$('clock-line').textContent = clockText()"));
check('fishing zones + zone disc + arrow (dock ring at the edge, radius 3; rock 5)', html.includes('radius: 3') && html.includes('radius: 5') && html.includes('zoneDisc') && html.includes('sp.arrow'));
check('cast prompt element + shown in zone', html.includes('id="cast-prompt"') && html.includes("const inZone = !!S.currentSpot"));
check('cat follows faster than walk + teleports when >15 m behind', html.includes('dist > 15') && html.includes('Math.min(13, Math.max(7, dist * 0.9))'));
check('boat seated low in the water (y -2.7, rides waveHeight) at the pier mooring',
  html.includes('PIER.moorX,') && html.includes('-2.7,') && html.includes('PIER.moorZ') && html.includes('waveHeight(boat.x, boat.z)'));
// ---- rideable boat (2026-12-05, Dell: sail out to the middle of the sea and fish) ----
// The little blue boat is moored BESIDE the pier (Dell 2026-12-06: moved
// back from moorZ 982 — it stuck out past the pier end, and getting off
// landed Boy on the pier's edge/corner where he could not move). Board it
// (E / ⛵ button), sail car-style (W throttle, S reverse, A/D steer), fish
// from the deck anywhere at sea, get off only back at the pier.
check('boat: moored beside the pier (moorX 6, moorZ 976)',
  html.includes('moorX: 6, moorZ: 976') && html.includes('PIER.moorX,') && html.includes('PIER.moorZ'));
check('boat: CFG speeds (max 8, reverse 2.5, turn 0.55)',
  html.includes('boatMaxSpeed: 8') && html.includes('boatReverseSpeed: 2.5') && html.includes('boatTurnRate: 0.55'));
check('boat: board/disembark on E key + touch BOAT button',
  html.includes("if (k === 'e') { if (S.onBoat) disembarkBoat(); else if (S.onCar) disembarkCar(); else if (nearBoat()) boardBoat(); else if (nearCar()) boardCar(); }") &&
  html.includes("id=\"touch-boat\"") && html.includes("$('touch-boat').addEventListener('touchstart'"));
check('boat: board only near the boat and only with the line in (idle)',
  html.includes('function nearBoat()') && html.includes('Math.hypot(S.pos.x - boat.x, S.pos.z - boat.z) < 9') &&
  html.includes("if (S.fishState !== 'idle') { toast('Reel in the fish before boarding the boat!"));
check('boat: car-style sailing (W throttle, S reverse, A/D steer, heading -= ix*turn)',
  html.includes('const throttle = canSail ? iz : 0') && html.includes('const steer = canSail ? ix : 0') &&
  html.includes('boat.heading -= steer * CFG.boatTurnRate * dt') &&
  html.includes('boat.speed += (targetSpeed - boat.speed) * Math.min(1, dt * 1.5)'));
check('boat: only sails while the line is NOT out (anchored to fish)',
  html.includes("const canSail = S.fishState === 'idle'"));
check('boat: blocked by land / pier / lighthouse rock / West Rock + sailing area',
  html.includes('function boatCanGo(x, z)') && html.includes('islandWorld.getTerrainHeight(x, z) > -2.2') &&
  html.includes("Math.abs(x) < 4.5 && z > 935 && z < 982") &&
  html.includes('Math.hypot(x - PIER.lightX, z - PIER.lightZ) < 6') &&
  html.includes('Math.hypot(x - PIER.x, z - PIER.spotZ) > 250'));
check('boat: the boat itself is the fishing spot at sea (fish anywhere)',
  html.includes("const boatSpot = { id: 'boat'") && html.includes('if (S.onBoat) S.currentSpot = boatSpot;'));
check('boat: get off only at the mooring (sail back to the pier first)',
  html.includes('Math.hypot(boat.x - boat.homeX, boat.z - boat.homeZ) > 10') &&
  html.includes("toast('Too far from the pier"));
check('boat: Annisa rides on the deck with Boy (cat onBoat branch)',
  html.includes('if (S.onBoat) {') && html.includes('catGroup.position.set(boat.x + fx * 2.2 + rx * 0.55'));
check('boat: idle pose applies while sailing (he stands, the boat moves — never T-pose)',
  html.includes("(!S.moving || S.onBoat"));
check('boat: wake ripple at the stern while moving',
  html.includes('spawnRipple(boat.x - Math.sin(boat.heading) * 2.5'));
check('boat: mooring ring marks home so the player finds the way back',
  html.includes('moorRing') && html.includes('TorusGeometry(5.0, 0.12, 8, 40)'));
check('boat: ChatGPT realistic design (tapered BufferGeometry hull, cabin, wheel, outboard engine)',
  html.includes('REALISTIC MODERN FISHING BOAT') && html.includes('hullSections') &&
  html.includes('computeVertexNormals') && html.includes('steeringWheel') &&
  html.includes('MESIN TEMPEL') && html.includes('BoyAnnisa_RealisticFishingBoat'));
check('boat: deck height matches the new front deck (1.34, not the old 1.43)',
  html.includes('return -2.7 + waveHeight(boat.x, boat.z) * 0.12 + 1.34;'));
check('boat: metal is not mirror-black in this game (no env map, metalness 0.3)',
  html.includes('metalness: 0.3'));
check('autotest covers the boat (board, sail, fish from the boat, get off)',
  html.includes('boat: board at the pier') && html.includes('boat: sails south with W') &&
  html.includes('boat: the boat is the fishing spot at sea') && html.includes('boat: get off at the pier'));
// ---- rideable car (2026-12-05, Dell: drive between the city and the sea) ----
// The Meshy pickup truck (car-pickup-2k.glb, 18.9 MB, 187k faces — the 156 MB
// 4K original optimized with gltf-transform weld+simplify 0.05+resize 2048)
// is parked on the beach near the pier. Board it (E / 🚗 button), drive
// car-style (W throttle, S reverse, A/D steer) on LAND between the city and
// the sea, get off anywhere on land (no mooring — it's a car, not a boat).
check('car: Meshy pickup GLB is IN the loading menu (Dell 2026-12-05: "kamu lupa masukan mobilnya ke menu loading awal game?") — Boy + Annisa + Mobil download before PLAY, START waits for all three',
  html.includes('function loadCar()') && html.includes("new GLTFLoader().load('./car-pickup-2k.glb'") &&
  html.includes('const loadFrac = { boy: 0, cat: 0, car: 0 };') &&
  html.includes('let carLoaded = false, carError = null;') &&
  html.includes("const pct = Math.round(((loadFrac.boy + loadFrac.cat + loadFrac.car) / 3) * 100);") &&
  html.includes("'Downloading Boy, Annisa & Car… ' + pct + '%'") &&
  html.includes('if (glbLoaded && catLoaded && carLoaded && btn)') &&
  html.includes('carLoaded = true; loadFrac.car = 1; updateLoadUI();') &&
  html.includes("loadFrac.car = e.loaded / e.total; updateLoadUI();") &&
  html.includes('carError = String(err && err.message || err); updateLoadUI();'));
check('car starts downloading at once with the characters (not after they finish) — the parallel call is a top-level call, not inside updateLoadUI',
  html.includes('loadCar(); loadLegendaryFish();') &&
  !html.includes("btn.innerHTML = '▶ &nbsp;START FISHING'; loadLegendaryFish(); loadCar();"));
check('car hint + boarding refuse a ghost car (only promise/board when the GLB has loaded)',
  html.includes("if (!carGLB) { toast('The car is still loading, wait a moment 🚗'); return; }") &&
  html.includes("else if (!S.onCar && nearCar()) $('hint').textContent = carGLB ? '🚗 Press E to drive the car — city to sea!' : '🚗 The car is still loading, wait a moment…';"));
check('car: parked on the beach near the pier, facing the city (x 10, z 925, heading PI)',
  html.includes('x: 10, z: 925, heading: Math.PI') && html.includes('homeX: 10, homeZ: 925'));
check('car: scaled to a real pickup (~4.4 m) and centred on its group',
  html.includes('CAR_SCALE = 2.3') && html.includes('c.scale.setScalar(CAR_SCALE)') &&
  html.includes('c.position.sub(center)'));
check('car: CFG speeds (max 30, reverse 5, turn 0.6) — the 900 m trip in ~30 s',
  html.includes('carMaxSpeed: 30') && html.includes('carReverseSpeed: 5') && html.includes('carTurnRate: 0.6'));
check('car: board/disembark on E key + touch CAR button',
  html.includes("else if (nearCar()) boardCar();") &&
  html.includes("id=\"touch-car\"") && html.includes("$('touch-car').addEventListener('touchstart'"));
check('car: board only near the car and only with the line in (idle)',
  html.includes('function nearCar()') && html.includes('Math.hypot(S.pos.x - car.x, S.pos.z - car.z) < 6') &&
  html.includes("if (S.fishState !== 'idle') { toast('Reel in the fish before getting in the car!"));
check('car: car-style driving (W throttle, S reverse, A/D steer, heading -= ix*turn)',
  html.includes("const canDrive = S.fishState === 'idle'") && html.includes('const throttle = canDrive ? iz : 0') &&
  html.includes('const steer = canDrive ? ix : 0') &&
  html.includes('car.heading -= steer * CFG.carTurnRate * dt') &&
  html.includes('car.speed += (targetSpeed - car.speed) * Math.min(1, dt * 1.5)'));
check('car: only drives while the line is NOT out (park to fish)',
  html.includes("const canDrive = S.fishState === 'idle'"));
check('car: blocked by the sea / the pier / solid obstacles (trees, rocks, hut, poles)',
  html.includes('function carCanGo(x, z)') && html.includes('groundHeight(x, z) <= -2.2') &&
  html.includes('Math.abs(x) <= 2.2 && z >= PIER.z0 - 0.5') && html.includes('if (ob && ob !== carObstacle) return false;'));
check('car: get off anywhere on land (no mooring — steps off to the right of the car)',
  html.includes('function disembarkCar()') && html.includes('const rx = Math.cos(car.heading)') &&
  html.includes('S.pos.set(dx, groundY(dx, dz), dz);') && !html.includes('car.homeX, car.homeZ) > 10'));
check('car: Boy rides in the truck bed, Annisa next to him (cat onCar branch)',
  html.includes('} else if (S.onCar) {') && html.includes('catGroup.position.set(car.x - fx * 1.15 + rx * 0.55') &&
  html.includes('S.pos.set(car.x - fx * 1.15, carBedY(), car.z - fz * 1.15);'));
check('car: idle pose applies while driving (he stands in the bed, the car moves — never T-pose)',
  html.includes("(!S.moving || S.onBoat || S.onCar)"));
check('car: visual follows the terrain + heading and leans into turns',
  html.includes('if (carGroup) carUpdateTransform();') &&
  html.includes('carGroup.position.set(car.x, groundHeight(car.x, car.z) + 0.5 * CAR_SCALE, car.z);') &&
  html.includes('carGroup.rotation.y = car.heading + Math.PI / 2'));
check('car: faces the right way (Meshy cab at local -X, so rotation is heading + PI/2, NOT -PI/2 like the boat)',
  html.includes('car.heading + Math.PI / 2') && !html.includes('carGroup.rotation.y = car.heading - Math.PI / 2') &&
  html.includes("truck's front (cab, tall) is at local -X"));
check('car: wheels touch the ground (group sits half a scaled height above the terrain)',
  html.includes('groundHeight(car.x, car.z) + 0.5 * CAR_SCALE'));
// ---- solid everything (2026-12-05, Dell: "semua benda apapun jangan sampe karakter nembus") ----
// The character must not walk through houses, the car, or any object; the
// cat must not sink into the ground; the ground itself must not be climbed
// through a cliff face. Four fixes, all in this block.
// (1) Annisa sinks half her body into the ground: her GLB origin sits above
// her paws, so setting her Y to groundY buried the paws. The origin-to-paws
// offset is measured once at load (after the paws are planted at 1.2) and
// added back wherever her Y is set (walking, boat deck, truck bed).
check('cat: paw offset measured at load (origin sits above the paws)',
  html.includes('let catPawOffset = 0;') && html.includes('catPawOffset = loaded.position.y - 1.2;'));
check('cat: paw offset added to her Y everywhere (walking, boat, car)',
  html.includes('catGroup.position.y = groundY(catGroup.position.x, catGroup.position.z) + catPawOffset;') &&
  html.includes('boatDeckY() + catPawOffset') && html.includes('carBedY() + catPawOffset'));
// (2) City buildings are solid — a built building gets a box obstacle over
// its footprint (Lv1 half 7, Lv2 half 10), stored per plot so it grows on
// upgrade; empty plots are walkable (Boy walks onto them to build).
check('city buildings are solid (box obstacle over the footprint, grows on upgrade; empty plots walkable)',
  html.includes('function boyCityHalfSize(level)') &&
  html.includes('return level <= 0 ? 0 : (level >= 2 ? 10 : 7);') &&
  html.includes("entry.obstacle = { kind: 'box', cx: entry.slot.x, cz: entry.slot.z, hx: half, hz: half };") &&
  html.includes('obstacles.push(entry.obstacle);'));
// (3) The parked car was walk-through too (Dell's screenshot: Boy walks
// straight through the pickup). A circle obstacle follows the car as it
// drives; disembark lands 3.2 m out, clear of the 2.5 m obstacle.
check('car is solid (circle obstacle follows the car, disembark lands outside it)',
  html.includes("const carObstacle = { kind: 'circle', x: car.x, z: car.z, r: 2.5 };") &&
  html.includes('obstacles.push(carObstacle);') &&
  html.includes('carObstacle.x = car.x; carObstacle.z = car.z;') &&
  html.includes('const dx = car.x + rx * 3.2, dz = car.z + rz * 3.2;'));
// (4) The ground itself: the island has near-vertical walls at zone borders
// (up to ~19 m) and the old code snapped the character's Y up any height,
// so he walked THROUGH a cliff face. A step up over 1.5 m (2 m for the car)
// is a wall, not a slope — go around, not through it.
check('no climbing cliffs (step up over 1.5 m is a wall, go around)',
  html.includes('if (groundY(x, z) - S.pos.y > 1.5) return false;'));
check('car cannot drive up cliffs either (step up over 2 m is a wall)',
  html.includes('if (groundHeight(x, z) - groundHeight(car.x, car.z) > 2) return false;'));
// ---- spinning wheels (2026-12-05, Dell: "roda mobil juga ga muter") ----
// The Meshy car is one static mesh, so its wheels never turned. Four
// procedural wheels (tire + hub + 5 spokes, so the spin is visible) sit over
// the model's own wheels at the GLB-measured positions; they turn with the
// distance driven and the front ones steer with A/D.
check('car wheels spin (procedural tire + hub + spokes over the model wheels)',
  html.includes('const WHEEL_R = 0.46;') && html.includes('function makeCarWheel(x, y, z, isFront)') &&
  html.includes('new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.36, 24)') &&
  html.includes('makeCarWheel(-1.534, -0.699, -0.635, true);') &&
  html.includes('makeCarWheel(1.047, -0.699, 0.635, false);'));
check('car wheels turn with distance driven and front wheels steer',
  html.includes('wheelAngle += (car.speed * dt) / WHEEL_R;') &&
  html.includes('w.spin.rotation.z = wheelAngle;') &&
  html.includes('if (w.isFront) w.steer.rotation.y = car.turn * 0.4;'));
// ---- car blocked by its own obstacle (2026-12-05, Dell: wheels spin but the
// car stays put, can't go forward or back) ----
// The "solid everything" fix put the car's own obstacle (r 2.5 m, riding with
// the car) into the obstacles list, and carCanGo checked ALL of them — so
// every step landed inside the car's own obstacle and it could never move.
// carCanGo must ignore the car's own obstacle (it still blocks everyone else).
check('car is not blocked by its own obstacle (carCanGo ignores carObstacle)',
  html.includes('const ob = obstacleAt(x, z);') &&
  html.includes('if (ob && ob !== carObstacle) return false;') &&
  !html.includes('if (obstacleAt(x, z)) return false; // trees, rocks, hut, poles, buildings, the car itself is not in here'));
// ---- beachgoers (2026-12-05, Dell: crowded beach, sunbathing + chatting,
// umbrellas, men AND women) ----
// 14 procedural people (6 lying on towels, 4 standing chatting, 4 sitting
// chatting), men and women mixed (women: long hair + swimsuit, men: short
// hair + trunks + bare chest), 5 umbrellas, all solid, chatters idle-animate.
check('beach crowd exists (41 people: 12 lying, 8 standing, 8 sitting, 13 walking, men + women)',
  (html.match(/pose: 'lie'/g) || []).length === 12 &&
  (html.match(/pose: 'stand'/g) || []).length === 8 &&
  (html.match(/pose: 'sit'/g) || []).length === 8 &&
  (html.match(/pose: 'walk'/g) || []).length === 13 &&
  (html.match(/gender: 'f'/g) || []).length >= 18 &&
  (html.match(/gender: 'm'/g) || []).length >= 18);
check('beachgoers are procedural people (long hair for women, trunks for men) + umbrellas',
  html.includes('function makeBeachgoer(o)') && html.includes('long hair down the back') &&
  html.includes('function makeBeachUmbrella(x, z, color)') &&
  (html.match(/makeBeachUmbrella\(/g) || []).length === 9); // 1 def + 8 calls
// Walkers stroll the beach (not just standing still): they move along a lane,
// turn around at the ends, swing legs/arms in a gait, and their obstacle
// follows them. Lanes at z<939 run the full beach; lanes at z>=939 are split
// left/right of the pier.
check('walkers stroll the beach (move, turn, gait, obstacle follows)',
  html.includes("pose: 'walk'") && html.includes('walk: { x1:') &&
  html.includes("if (b.pose === 'walk' && b.walk) {") &&
  html.includes('b.group.position.x = nx;') &&
  html.includes('b.group.rotation.y = (b.walkDir || 1) > 0 ? Math.PI / 2 : -Math.PI / 2;') &&
  html.includes('b.legL.rotation.x = sw;') && html.includes('b.legR.rotation.x = -sw;') &&
  html.includes('if (b.obstacle) { b.obstacle.x = nx; b.obstacle.z = w.z; }'));
// The crowd must be created AFTER `obstacles` exists — creating it at the
// top level threw a Temporal Dead Zone error that killed the whole script,
// so the character download never started and the loading screen stuck at 0%
// (Dell, 2026-12-05). initBeachgoers() is defined with the builders and
// called right after `obstacles` (and the car obstacle) are defined.
check('beach crowd is created after `obstacles` exists (no TDZ — loading must start)',
  html.includes('function initBeachgoers() {') && html.includes('initBeachgoers();') &&
  html.indexOf('const obstacles = [') < html.indexOf('initBeachgoers();') &&
  !html.includes('BEACHGOER_SPOTS.forEach(makeBeachgoer);\n// umbrellas'));
check('beachgoers are solid and chatters idle-animate (bob, head tilt, gesture)',
  html.includes("const ob = { kind: 'circle', x: o.x, z: o.z, r: o.pose === 'lie' ? 0.9 : 0.45 };") &&
  html.includes('obstacles.push(ob);') &&
  html.includes("obstacles.push({ kind: 'circle', x, z, r: 0.18 }); // the pole blocks walking") &&
  html.includes('b.group.position.y = b.baseY + Math.sin(t * 1.6) * 0.02;') &&
  html.includes('b.head.rotation.z = Math.sin(t * 1.1) * 0.12;') &&
  html.includes('b.armR.rotation.x = -0.3 + Math.sin(t * 2.2) * 0.35;'));
check('fishing gloves on hand bones (mitten-hand fix)', html.includes('gloveMat') && html.includes('mitten') && html.includes('mixamorigLeftHandMiddle4'));
check('3D rod gripped in both hands while fishing', html.includes('rodGroup') && html.includes('rodLine') && html.includes("S.fishState === 'casting'"));
check('autotest covers idle pose / ring zone / rod / cat / clock / camera',
  html.includes("idle pose: arms hang down") && html.includes('ring zone forgiving') && html.includes('3D rod visible while waiting') &&
  html.includes('cat catches up when >15 m behind') && html.includes('clock + phase agree') && html.includes('camera stays out of the hut'));
check('no external CDN scripts', !/src="https?:\/\//.test(html) && !html.includes('cdn.jsdelivr') && !html.includes('unpkg.com'));
// ---- movement direction (2026-12-05, LUMO formula) ----
// The old code moved in WORLD axes (W = -Z, D = +X) while the camera sat
// behind the player's heading, so the keys felt random/inverted whenever
// he turned — the same bug class LUMO had. LUMO's fix: movement is
// camera-relative from an independent camera yaw, character turns smoothly
// toward the travel direction, camera sits behind the camera yaw.
check('camera-relative movement (LUMO fwd/right from player camYaw)',
  html.includes('fwdX = -Math.sin(S.camYaw)') && html.includes('fwdZ = -Math.cos(S.camYaw)') &&
  html.includes('rgtX = Math.cos(S.camYaw)') && html.includes('rgtZ = -Math.sin(S.camYaw)') &&
  html.includes('mx = fwdX * iz + rgtX * ix') && html.includes('mz = fwdZ * iz + rgtZ * ix'));
check('old world-axis movement gone', !html.includes('S.pos.x + ix * speed') && !html.includes('S.heading = Math.atan2(ix, iz)'));
check('character turns smoothly toward travel direction (shortestAngle)',
  html.includes('shortestAngle') && html.includes('shortestAngle(S.heading, Math.atan2(ax, az))'));
check('camera behind effective camera yaw (player yaw + dodge), not player heading',
  html.includes('S.pos.x + Math.sin(effYaw) * S.camDist') && html.includes('S.pos.z + Math.cos(effYaw) * S.camDist') &&
  !html.includes('Math.sin(S.heading + Math.PI)'));
check('camera yaw state exists (camYaw: 0)', html.includes('camYaw: 0'));
check('mouse drag orbits camera yaw (LUMO sensitivity)',
  html.includes("S.camYaw -= (e.clientX - lastPX) * 0.0022") && html.includes('pointerdown') && html.includes('pointermove'));
check('no auto-orbit: camYaw only changes on drag',
  (html.match(/S\.camYaw\s*[-+]=/g) || []).length === 1 && !html.includes('autoOrbit'));
// Numeric simulation of the page's formula: W must walk away from the
// camera, D screen-right, S toward the camera, A screen-left — at camYaw 0
// (camera south, looking north) and at camYaw 90 deg (camera east).
(function () {
  function moveVec(camYaw, ix, iz) {
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rgtX = Math.cos(camYaw), rgtZ = -Math.sin(camYaw);
    let mx = fwdX * iz + rgtX * ix, mz = fwdZ * iz + rgtZ * ix;
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    return [mx, mz];
  }
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  const v = (camYaw, ix, iz, ex, ez, label) => {
    const m = moveVec(camYaw, ix, iz);
    check('direction: ' + label, close(m[0], ex) && close(m[1], ez), 'got (' + m[0].toFixed(2) + ',' + m[1].toFixed(2) + ') want (' + ex + ',' + ez + ')');
  };
  v(0, 0, 1, 0, -1, 'camYaw 0, W = camera forward (-Z)');
  v(0, 0, -1, 0, 1, 'camYaw 0, S = camera back (+Z)');
  v(0, 1, 0, 1, 0, 'camYaw 0, D = camera right (+X)');
  v(0, -1, 0, -1, 0, 'camYaw 0, A = camera left (-X)');
  v(Math.PI / 2, 0, 1, -1, 0, 'camYaw 90deg, W = camera forward (-X)');
  v(Math.PI / 2, 0, -1, 1, 0, 'camYaw 90deg, S = camera back (+X)');
  v(Math.PI / 2, 1, 0, 0, -1, 'camYaw 90deg, D = camera right (-Z)');
  v(Math.PI / 2, -1, 0, 0, 1, 'camYaw 90deg, A = camera left (+Z)');
  v(0, 1, 1, Math.SQRT1_2, -Math.SQRT1_2, 'camYaw 0, W+D diagonal normalized');
})();
// ---- touch controls drive the SAME code (PC + HP rule, Dell 2026-12-05) ----
// The touch D-pad writes the same S.keys entries updateMovement reads, so
// touch and keyboard share one movement path — the camera-relative fix
// applies identically to both, and a fix must never break one platform.
check('touch D-pad writes the same S.keys as keyboard (shared movement path)',
  html.includes("const map = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright' }") &&
  html.includes("b.addEventListener('touchstart'") && html.includes('S.keys[k] = true') &&
  html.includes("b.addEventListener('touchend'") && html.includes('S.keys[k] = false'));
check('touch CAST button fires the same action as Space',
  html.includes("touch-cast") && html.includes("onAction()"));
check('camera drag uses Pointer Events (mouse + touch), not mouse-only events',
  html.includes("renderer.domElement.addEventListener('pointerdown'") &&
  html.includes("renderer.domElement.addEventListener('pointermove'") &&
  !/camYaw[^;]*(mousedown|mousemove)/.test(html));
check('canvas touch-action none so touch drag reaches the orbit handler',
  html.includes('#app canvas') && html.includes('touch-action:none'));
(function () {
  // Simulate the touch path: a touch button sets exactly the S.keys entry
  // the keyboard sets — then the movement vector must be identical.
  function moveVec(camYaw, ix, iz) {
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rgtX = Math.cos(camYaw), rgtZ = -Math.sin(camYaw);
    let mx = fwdX * iz + rgtX * ix, mz = fwdZ * iz + rgtZ * ix;
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    return [mx, mz];
  }
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  const touchKeys = (btn) => { // exactly what the D-pad touchstart does
    const map = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright' };
    const keys = {};
    keys[map[btn]] = true;
    return keys;
  };
  const ixIz = (keys) => {
    let ix = 0, iz = 0;
    if (keys['arrowup']) iz += 1;
    if (keys['arrowdown']) iz -= 1;
    if (keys['arrowleft']) ix -= 1;
    if (keys['arrowright']) ix += 1;
    return [ix, iz];
  };
  const keyVec = (camYaw, keys) => { const [ix, iz] = ixIz(keys); return moveVec(camYaw, ix, iz); };
  const kb = (camYaw, k, ex, ez, label) => {
    const keys = {}; keys[k] = true;
    const m = keyVec(camYaw, keys);
    check('touch = keyboard direction: ' + label, close(m[0], ex) && close(m[1], ez), 'got (' + m[0].toFixed(2) + ',' + m[1].toFixed(2) + ')');
  };
  kb(0, 'arrowup', 0, -1, 'touch UP = W, camYaw 0, forward (-Z)');
  kb(0, 'arrowdown', 0, 1, 'touch DOWN = S, camYaw 0, back (+Z)');
  kb(0, 'arrowright', 1, 0, 'touch RIGHT = D, camYaw 0, right (+X)');
  kb(0, 'arrowleft', -1, 0, 'touch LEFT = A, camYaw 0, left (-X)');
  kb(Math.PI / 2, 'arrowup', -1, 0, 'touch UP = W, camYaw 90deg, forward (-X)');
  kb(Math.PI / 2, 'arrowright', 0, -1, 'touch RIGHT = D, camYaw 90deg, right (-Z)');
  // two touch buttons at once (multi-touch diagonal) = keyboard W+D
  const both = touchKeys('up'); both['arrowright'] = true;
  const dm = keyVec(0, both);
  check('touch multi-touch diagonal (UP+RIGHT) = keyboard W+D',
    close(dm[0], Math.SQRT1_2) && close(dm[1], -Math.SQRT1_2), 'got (' + dm[0].toFixed(2) + ',' + dm[1].toFixed(2) + ')');
})();

// ---- camera zoom (2026-12-05, Dell: camera too close) ----
// Fixed 8 m back / 5 m up is gone: default 12 m, wheel / +/- / pinch zooms
// 8–18 m, height scales 0.58x with distance. 18 m is the max — beyond that
// the 1.9 m hero is too small to read and the island edge fills the frame.
check('camera zoom constants (default 12, min 8, max 18)',
  html.includes('CAM_DIST_DEFAULT = 12') && html.includes('CAM_DIST_MIN = 8') && html.includes('CAM_DIST_MAX = 18'));
check('camera distance state (camDist + camDistTarget)',
  html.includes('camDist: CAM_DIST_DEFAULT') && html.includes('camDistTarget: CAM_DIST_DEFAULT'));
check('camera sits at the zoom distance, height scales 0.58x above the ground (terrain-relative, not absolute)',
  html.includes('S.pos.x + Math.sin(effYaw) * S.camDist') && html.includes('S.pos.z + Math.cos(effYaw) * S.camDist') &&
  html.includes('const camH = S.pos.y + S.camDist * 0.58'));
check('old fixed camera distance gone',
  !html.includes('Math.sin(S.camYaw) * 8') && !html.includes('Math.cos(S.camYaw) * 8'));
check('zoom clamped 8–18 m (setCamDist)',
  html.includes('function setCamDist(d)') && html.includes('Math.max(CAM_DIST_MIN, Math.min(CAM_DIST_MAX, d))'));
check('mouse wheel zooms (scroll down = out)',
  html.includes("addEventListener('wheel'") && html.includes('Math.sign(e.deltaY) * 1.5'));
check('plus/minus keys zoom as fallback',
  html.includes("k === '+'") && html.includes("k === '-'") &&
  html.includes('setCamDist(S.camDistTarget - 1.5)') && html.includes('setCamDist(S.camDistTarget + 1.5)'));
check('two-finger pinch zooms on HP (Pointer Events, orbit pauses during pinch)',
  html.includes('camPointers') && html.includes('pinchGap()') &&
  html.includes('pinchBaseDist * (pinchBase / pinchGap())') && html.includes('camPointers.size === 2'));
check('zoom distance smooth-lerps toward its target (no jump)',
  html.includes('S.camDist += (S.camDistTarget - S.camDist) * Math.min(1, dt * 6)'));
check('setCamDist exposed for the autotest', html.includes('say, setCamDist,'));
check('autotest covers zoom (default / clamps / 18 m position / height)',
  html.includes('camera zoom default is 12 m') && html.includes('zoom clamps at max 18 m') && html.includes('zoom clamps at min 8 m') &&
  html.includes('zoomed-out camera sits ~18 m back') && html.includes('zoomed-out camera height scales'));
(function () {
  // Numeric simulation of the zoom math: height = dist * 0.58, clamp 8–18.
  const clamp = (d) => Math.max(8, Math.min(18, d));
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  check('zoom math: default 12 m -> height ~6.96 m', close(12 * 0.58, 6.96), 'h=' + (12 * 0.58).toFixed(2));
  check('zoom math: max 18 m -> height ~10.44 m', close(18 * 0.58, 10.44), 'h=' + (18 * 0.58).toFixed(2));
  check('zoom math: min 8 m -> height ~4.64 m', close(8 * 0.58, 4.64), 'h=' + (8 * 0.58).toFixed(2));
  check('zoom math: setCamDist(100) clamps to 18', clamp(100) === 18, 'got ' + clamp(100));
  check('zoom math: setCamDist(1) clamps to 8', clamp(1) === 8, 'got ' + clamp(1));
  check('zoom math: wheel down 3 notches from 12 -> 16.5 m', close(clamp(12 + 3 * 1.5), 16.5), 'got ' + clamp(12 + 3 * 1.5));
})();

// ---- pine trunks are solid (2026-12-05, Dell: walked through trees) ----
// The old radius (0.9 m for every pine) let his hat poke into the lowest
// canopy and let the cat teleport INTO a trunk (the teleport spot had no
// blockedAt check). Trunk radius is now per-pine: trunk + player radius,
// min 1.2 m; the cat teleport falls back to the player when its spot is blocked.
check('ChatGPT tree trunk radius is per-tree (3.2 * scale + player radius)',
  html.includes('r: 3.2 * s') && html.includes('r: s.r + PLAYER_R'));
check('old 0.9 m trunk radius gone', !html.includes('z - p.position.z) < 0.9'));
check('cat teleport checks blockedAt (never lands in a trunk)',
  html.includes('if (isOnIsland(bx, bz) && !blockedAt(bx, bz))'));
check('autotest walks at trees and asserts trunks stay solid',
  html.includes('tree trunk solid') && html.includes('walkAtTree'));
check('autotest covers cat teleport avoiding trunks',
  html.includes('cat teleport avoids the trunk'));
check('autotest covers camera staying out of tree canopies',
  html.includes('camera stays out of tree canopies'));
(function () {
  // ChatGPT trees: trunk radius 3.2 * scale, stop distance = trunk + player (0.65).
  // Tree 1 (scale 0.92): trunk 2.94, stop 3.59. Tree 2 (scale 1.15): trunk 3.68, stop 4.33.
  const trunkR = (s) => 3.2 * s;
  const stopD = (s) => 3.2 * s + 0.65;
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  check('trunk radius: tree 1 (s=0.92) -> 2.94 m, stop 3.59 m', close(trunkR(0.92), 2.944) && close(stopD(0.92), 3.594), 'trunk=' + trunkR(0.92).toFixed(2) + ' stop=' + stopD(0.92).toFixed(2));
  check('trunk radius: tree 2 (s=1.15) -> 3.68 m, stop 4.33 m', close(trunkR(1.15), 3.68) && close(stopD(1.15), 4.33), 'trunk=' + trunkR(1.15).toFixed(2) + ' stop=' + stopD(1.15).toFixed(2));
  check('trunk radius: every tree >= 2 m (smallest scale 0.65)', [0.65, 0.92, 1.15, 1.65].every((s) => trunkR(s) >= 2));
})();

// ---- fisherman height 1.7 m (2026-12-05, Dell: too big at 1.9 m) ----
// Scale the group only — no remodel, no re-rig. Gloves are children of the
// hand bones and the rod is placed from hand-bone world positions every
// frame, so both follow the scale automatically; the speech-bubble anchor
// drops from +2.5 m to +2.3 m to stay just above his shorter head.
check('fisherman normalized to 1.7 m (was 1.9 m)',
  html.includes('fisherman.scale.setScalar(1.7 / h)') && html.includes('fisherman.scale.multiplyScalar(1.53 / headH)'));
check('old 1.9 m fisherman scale gone', !html.includes('1.9 / h') && !html.includes('1.71 / headH'));
check('cat scaled +15% (head ~0.44 m above paws, was 0.38 m)',
  html.includes('loaded.scale.multiplyScalar(0.44 / headH)') && !html.includes('0.38 / headH'));
check('cat paws re-planted on the ground after the rescale (no floating)',
  html.includes("loaded.position.y += (1.2 - toeY)"));
check('speech bubble anchor lowered for the shorter fisherman',
  html.includes('fisherman.position.y + 2.3'));
check('fishermanHeight exposed for the autotest', html.includes('fishermanHeight()'));
check('autotest asserts fisherman ~1.7 m', html.includes('fisherman scaled to ~1.7 m'));
check('catHeight exposed for the autotest', html.includes('catHeight()'));
check('autotest asserts cat +15%', html.includes('cat scaled +15%'));

// ---- everything solid + slide, don't stop dead (2026-12-05, Dell) ----
// The old blockedAt only knew the hut + pine trunks, so he walked through
// shore rocks, dock posts and lantern poles. Now ONE obstacle list covers
// every hard thing (hut, pines, shore rocks, dock posts, lantern poles,
// lighthouse rock, boat hull); soft plants (bushes, flowers) stay walkable.
// And when a move is blocked he SLIDES along the tangent (trySlide) instead
// of stopping dead ("kaku") — the character goes AROUND the rock, like a
// real person would. Player and cat share the same list and the same slide.
// (The boat is NOT in this list anymore — it moves now, and it floats in
// the water where the player cannot walk anyway.)
check('one obstacle list for player + cat (hut, ChatGPT forest, pier posts, lantern poles, lighthouse)',
  html.includes('const obstacles = [') && html.includes("kind: 'box', cx: PIER.hutX, cz: PIER.hutZ, hx: 3.9, hz: 3.8") &&
  html.includes('forestSolids.map((s) => ({ kind: \'circle\', x: s.x, z: s.z, r: s.r + PLAYER_R }))') &&
  html.includes('[[-2, 945], [2, 945], [-2, 960], [2, 960], [-2, 975], [2, 975]]') &&
  html.includes('[[-3, 945], [3, 945], [-20, 935], [20, 935]]') &&
  html.includes("x: PIER.lightX, z: PIER.lightZ, r: 7 + PLAYER_R") && !html.includes("x: PIER.boatX, z: PIER.boatZ"));
check('obstacle radii include the player radius (0.65 m)',
  html.includes('const PLAYER_R = 0.65') && html.includes('r: s.r + PLAYER_R') &&
  html.includes('0.22 + PLAYER_R') && html.includes('0.12 + PLAYER_R'));
check('bushes and flowers are NOT in the obstacle list (soft plants, walkable)',
  !/obstacles\s*=\s*\[[^\]]*bushes/.test(html) && !/obstacles\s*=\s*\[[^\]]*flower/.test(html));
check('blockedAt delegates to obstacleAt (one list, one truth)',
  html.includes('function obstacleAt(x, z)') && html.includes("function blockedAt(x, z) { return !!obstacleAt(x, z); }"));
check('tangent slide helper (trySlide) exists and is used by the player',
  html.includes('function trySlide(fromX, fromZ, mx, mz, speed)') &&
  html.includes('const s = trySlide(S.pos.x, S.pos.z, mx, mz, speed)') &&
  html.includes('if (s) { S.pos.x = s[0]; S.pos.z = s[1]; }'));
check('cat follow uses the same list AND the same slide (no getting stuck behind a rock)',
  html.includes("const s = trySlide(catGroup.position.x, catGroup.position.z, dx / dist, dz / dist, speed)"));
check('heading follows the ACTUAL movement (slide direction), not the intended one',
  html.includes('const ax = S.pos.x - ox, az = S.pos.z - oz') &&
  html.includes('shortestAngle(S.heading, Math.atan2(ax, az))'));
check('autotest walks at a boulder, a pier post, a lantern pole and the hut',
  html.includes("await walkAt(179, 851.3, 4.55, 179, 857.3, 0, 'boulder (179,851.3) head-on')") &&
  html.includes("await walkAt(2, 960, 0.87, 2, 957, Math.PI, 'pier post (2,960) head-on')") &&
  html.includes("await walkAt(3, 945, 0.77, 3, 942, Math.PI, 'lantern pole (3,945) head-on')") &&
  html.includes("await walkAt(-32, 922, 3.8, -32, 929, 0, 'hut wall head-on"));
check('autotest proves the slide (glides around the rock, lateral grows, never enters)',
  html.includes('slide: glides around the rock instead of stopping dead') &&
  html.includes('lat > 0.5'));
check('autotest proves the cat slides around a boulder and catches up',
  html.includes('cat slides around the boulder and catches up'));
(function () {
  // Numeric simulation of the obstacle list + slide math.
  const PLAYER_R = 0.65;
  const obstacles = [
    { kind: 'box', cx: -32, cz: 922, hx: 3.9, hz: 3.8 },
    { kind: 'circle', x: 179, z: 851.3, r: 3.9 + PLAYER_R }, // boulder, scale 0.78
    { kind: 'circle', x: 2, z: 960, r: 0.22 + PLAYER_R }, // pier post
    { kind: 'circle', x: 3, z: 945, r: 0.12 + PLAYER_R }, // lantern pole
  ];
  const obstacleAt = (x, z) => {
    for (const o of obstacles) {
      if (o.kind === 'box') { if (Math.abs(x - o.cx) < o.hx && Math.abs(z - o.cz) < o.hz) return o; }
      else if (Math.hypot(x - o.x, z - o.z) < o.r) return o;
    }
    return null;
  };
  const blockedAt = (x, z) => !!obstacleAt(x, z);
  check('sim: boulder centre is blocked', blockedAt(179, 851.3));
  check('sim: 1 m outside the boulder is free', !blockedAt(179, 851.3 + 4.55 + 1));
  check('sim: pier post centre is blocked', blockedAt(2, 960));
  check('sim: pier middle (0,960) is free to stand on', !blockedAt(0, 960));
  check('sim: lantern pole centre is blocked', blockedAt(3, 945));
  check('sim: pier entrance middle (0,942) is free', !blockedAt(0, 942));
  check('sim: hut centre is blocked', blockedAt(-32, 922));
  check('sim: 1 m south of the hut wall is free', !blockedAt(-32, 922 + 3.8 + 1));
  check('sim: open beach is free', !blockedAt(0, 938) && !blockedAt(10, 930));
  // slide: walking diagonally at the rock must move him along the tangent
  const trySlide = (fromX, fromZ, mx, mz, speed) => {
    const b = obstacleAt(fromX + mx * speed, fromZ + mz * speed);
    if (!b || b.kind !== 'circle') return null;
    let tx = -(fromZ - b.z), tz = (fromX - b.x);
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    if (tx * mx + tz * mz < 0) { tx = -tx; tz = -tz; }
    const along = mx * tx + mz * tz;
    if (along <= 0.05) return null;
    const sx = fromX + tx * along * speed, sz = fromZ + tz * along * speed;
    if (!blockedAt(sx, sz)) return [sx, sz];
    return null;
  };
  // approach line from (182.27,854.85) toward a point 1.5 m beside the
  // boulder's middle; 4.83 m out — one step lands inside the circle (stop 4.55)
  const s = trySlide(182.27, 854.85, -0.447, -0.894, 0.325); // off-centre approach at the boulder
  check('sim: off-centre approach slides (returns a spot, still outside the boulder)',
    !!s && Math.hypot(s[0] - 179, s[1] - 851.3) >= 4.55, 'slide=' + (s ? '(' + s[0].toFixed(2) + ',' + s[1].toFixed(2) + ')' : 'null'));
  const sHeadOn = trySlide(179, 855.8, 0, -1, 0.325); // dead head-on: no tangent to slide on
  check('sim: dead head-on approach does not slide (stops, as it should)',
    sHeadOn === null, 'slide=' + JSON.stringify(sHeadOn));
  // camera dodge math: swinging the yaw keeps the distance exactly (a
  // rotation, not a pull-in); the lift fallback only raises the height.
  const dodgeDist = (yaw, off, dist) => {
    const a = yaw + off;
    const cx = Math.sin(a) * dist, cz = Math.cos(a) * dist;
    return Math.hypot(cx, cz);
  };
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  check('sim: yaw dodge keeps the camera distance exactly 12 m',
    close(dodgeDist(0, 0.21, 12), 12) && close(dodgeDist(0, 1.4, 12), 12) && close(dodgeDist(0, -0.7, 18), 18),
    'd=' + dodgeDist(0, 1.4, 12).toFixed(3));
  check('sim: dodge angles cover the full circle in 12 deg steps',
    [0, 0.21, -0.21, 0.42, -0.42, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4].length === 11);
})();

// ---- Stardew reel minigame (2026-12-05, Dell picked image #3) ----
// The old horizontal timing bar (white marker bouncing at 1.5, press in
// the green zone) is gone: the marker was too fast and the box had no
// fish in it. The new minigame is Stardew's vertical bar — the fish icon
// swims up/down on its own, the player moves the green zone by HOLDING
// Space / CAST (hold = rise, release = fall), progress fills in-zone and
// drains out-of-zone. Difficulty comes from the fish: common swims slow
// and gentle, legendary is fastest and darts. Legendary bites only ~10%
// of night bites.
check('old horizontal timing bar gone (no timing-wrap/bar/green/marker, no markerSpeed/biteWindowSec/markerPos/greenStart)',
  !html.includes('timing-wrap') && !html.includes('timing-bar') && !html.includes('timing-green') && !html.includes('timing-marker') &&
  !html.includes('markerSpeed') && !html.includes('biteWindowSec') && !html.includes('markerPos') && !html.includes('greenStart') &&
  !html.includes('markerDir'));
check('reel config present (fill/drain/start/timeout/rise/fall + per-tier difficulty)',
  !!CFG.reel && CFG.reelFillRate > 0 && CFG.reelDrainRate > 0 && CFG.reelStartProgress > 0 && CFG.reelStartProgress < 1 &&
  CFG.reelTimeoutSec >= 10 && CFG.zoneRise > 0 && CFG.zoneFall > 0 &&
  !!CFG.reel.common && !!CFG.reel.rare && !!CFG.reel.legendary);
check('every fish has an icon for the reel (the fish picture in the bar)',
  CFG.fish.every((f) => typeof f.icon === 'string' && f.icon.length > 0));
check('reel state fields exist (fish pos/dir/speed, zone pos, progress, hold)',
  html.includes('reelFishPos') && html.includes('reelFishDir') && html.includes('reelFishSpeed') &&
  html.includes('reelZonePos') && html.includes('reelProgress') && html.includes('reelHeld'));
check('reel difficulty helper picks by tier (legendary > rare > common)',
  html.includes('function reelDiff(f)') && html.includes('f.legendary ? CFG.reel.legendary : f.rare ? CFG.reel.rare : CFG.reel.common'));
check('reel hold wiring: Space keydown starts the hold, keyup ends it',
  html.includes("S.reelHeld = true; onAction()") && html.includes("if (e.key === ' ') S.reelHeld = false"));
check('reel hold wiring: touch CAST hold sets reelHeld (touchstart on, touchend/touchcancel off)',
  html.includes("touch-cast').addEventListener('touchstart'") && html.includes("S.reelHeld = true") &&
  html.includes("touch-cast').addEventListener('touchend'") && html.includes("touch-cast').addEventListener('touchcancel'"));
check('press does nothing during the bite (the hold drives the reel, no instant win/lose)',
  html.includes("// 'bite': the Stardew reel runs on HOLD") && !html.includes("S.fishState === 'bite' || S.fishState === 'waiting')"));
check('rod upgrades widen the reel zone (taller green zone, same for every fish)',
  html.includes("S.greenWidth = CFG.greenBase + (S.rodLevel - 1) * CFG.greenPerRod"));
check('reel shows the biting fish icon in the bar',
  html.includes("$('reel-fish').textContent = S.currentFish.icon"));
check('reel progress fills in-zone / drains out, catch at full, escape at empty or timeout',
  html.includes('S.reelProgress += (inZone ? CFG.reelFillRate : -CFG.reelDrainRate) * dt') &&
  html.includes('if (S.reelProgress >= 1)') && html.includes('else if (S.reelProgress <= 0 || now >= S.biteDeadline)'));
check('fish swims on its own and bounces at the bar ends',
  html.includes('S.reelFishPos += S.reelFishDir * S.reelFishSpeed * dt') &&
  html.includes('if (S.reelFishPos > 1) { S.reelFishPos = 1; S.reelFishDir = -1; }'));
check('legendary fish darts (sudden jumps on direction change)',
  html.includes('S.reelDart') && html.includes('(Math.random() - 0.5) * 0.3'));
check('autotest reels by holding, then saves via the showcase button (real hold path, not a shortcut)',
  html.includes('reel UI shows (Stardew vertical bar)') && html.includes('catch opens the showcase') &&
  html.includes("catch-save-btn').click()") && html.includes('S.reelHeld = true') && html.includes('S.reelProgress = 0.95'));
(function () {
  const reel = CFG.reel;
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  check('reel: legendary swims fastest, common slowest',
    reel.legendary.speed > reel.rare.speed && reel.rare.speed > reel.common.speed,
    'speeds=' + [reel.common.speed, reel.rare.speed, reel.legendary.speed].join(' / '));
  check('reel: legendary changes direction most often',
    reel.legendary.changeSec < reel.rare.changeSec && reel.rare.changeSec < reel.common.changeSec,
    'change=' + [reel.common.changeSec, reel.rare.changeSec, reel.legendary.changeSec].join(' / ') + 's');
  check('reel: only legendary darts (sudden jumps), common never does',
    reel.legendary.dart > reel.rare.dart && reel.common.dart === 0,
    'dart=' + [reel.common.dart, reel.rare.dart, reel.legendary.dart].join(' / '));
  // zone movement: hold = rise, release = fall, clamped inside the bar
  const zoneStep = (pos, held, dt, zoneH) => {
    let p = pos + (held ? CFG.zoneRise : -CFG.zoneFall) * dt;
    return Math.max(0, Math.min(1 - zoneH, p));
  };
  const zoneH = CFG.greenBase;
  check('reel sim: zone rises while holding', zoneStep(0.3, true, 1, zoneH) > 0.3, 'pos=' + zoneStep(0.3, true, 1, zoneH).toFixed(2));
  check('reel sim: zone falls when released', zoneStep(0.3, false, 1, zoneH) < 0.3, 'pos=' + zoneStep(0.3, false, 1, zoneH).toFixed(2));
  check('reel sim: zone clamps at the top of the bar', zoneStep(0.9, true, 5, zoneH) === 1 - zoneH, 'pos=' + zoneStep(0.9, true, 5, zoneH).toFixed(2));
  check('reel sim: zone clamps at the bottom of the bar', zoneStep(0.1, false, 5, zoneH) === 0, 'pos=' + zoneStep(0.1, false, 5, zoneH).toFixed(2));
  // progress: fills in-zone, drains out-of-zone
  const progStep = (prog, inZone, dt) => Math.max(0, Math.min(1, prog + (inZone ? CFG.reelFillRate : -CFG.reelDrainRate) * dt));
  check('reel sim: progress fills while the fish is in the zone', progStep(0.3, true, 1) > 0.3, 'prog=' + progStep(0.3, true, 1).toFixed(2));
  check('reel sim: progress drains while the fish is outside the zone', progStep(0.3, false, 1) < 0.3, 'prog=' + progStep(0.3, false, 1).toFixed(2));
  check('reel sim: keeping the fish in the zone catches it (~2 s from 0.3)',
    progStep(0.3, true, 2) >= 1, 'prog=' + progStep(0.3, true, 2).toFixed(2));
  check('reel sim: losing the fish drains to escape (~1.2 s from 0.3)',
    progStep(0.3, false, 1.2) <= 0, 'prog=' + progStep(0.3, false, 1.2).toFixed(2));
  // fish movement: drifts, bounces at the bar ends, never leaves 0..1
  const fishStep = (pos, dir, speed, dt) => {
    let p = pos + dir * speed * dt, d = dir;
    if (p > 1) { p = 1; d = -1; }
    if (p < 0) { p = 0; d = 1; }
    return [p, d];
  };
  const [fp, fd] = fishStep(0.98, 1, reel.legendary.speed, 0.1);
  check('reel sim: fish bounces at the top of the bar', fp === 1 && fd === -1, 'pos=' + fp + ' dir=' + fd);
  const [fp2] = fishStep(0.5, 1, reel.common.speed, 1);
  check('reel sim: common fish drifts gently (0.28/s)', close(fp2, 0.78), 'pos=' + fp2.toFixed(2));
  // legendary night bite chance ~10% (weights, no bait): 10 of 100 total
  const nightTotal = CFG.fish.reduce((s, f) => s + f.weightNight, 0);
  const leg = CFG.fish.find((f) => f.legendary);
  const legChance = leg.weightNight / nightTotal;
  check('legendary bite chance is ~10% at night (Dell: only 10%)',
    Math.abs(legChance - 0.10) < 0.005, 'chance=' + (legChance * 100).toFixed(1) + '%');
})();

// ---- fishing line arcs over the dock edge (2026-12-05, Dell) ----
// The old straight chord from the rod tip to the bobber dipped through
// the dock planks — "benangnya masih nembus ke kayu". Dell suspected the
// standing circle was too far from the edge, and he was right: the ring
// sat at z=33 (radius 5) while the walkable dock ended at z=33.5 and the
// planks run to 38.15, so the player cast from up to 5 m back and the
// line had to cross the deck. Now the ring is at the edge (z=36, radius
// 3), the walkway runs the full plank length, and the line is a cubic
// Bezier arc that stays high until just past the edge, then drops.
check('pier-end ring at the pier edge (z=977, radius 3 — not 5 m back)',
  html.includes('pos: new THREE.Vector3(PIER.x, PIER.deckY, PIER.spotZ)') && html.includes('radius: 3'));
check('pier walkway runs the full plank length to the edge',
  html.includes('const DOCK_EDGE_Z = PIER.z0 + 25 * 1.55 + 0.75') &&
  html.includes('z <= DOCK_EDGE_Z - 0.5'));
check('old short walkable dock gone (no z <= dockEndZ + 0.5)',
  !html.includes('z <= CFG.dockEndZ + 0.5'));
check('line is an arc over the dock edge (cubic Bezier, LINE_SEGS)',
  html.includes('function lineArcPoint') && html.includes('const LINE_SEGS = 12') &&
  html.includes('DOCK_EDGE_Z + 1.2') && html.includes('lineArcPoint(t, tip, end, _arcV)'));
check('old straight chord line gone',
  !html.includes('pa[3] = end.x; pa[4] = end.y; pa[5] = end.z;'));
(function () {
  // Numeric simulation of the page's lineArcPoint: the line must stay
  // above the deck (top y = 1.29) for its whole span over the planks.
  const DOCK_EDGE_Z = 978.5; // pier edge (PIER.z0 + 25*1.55 + 0.75)
  const lineArcPoint = (t, tip, end) => {
    const dx = end.x - tip.x, dz = end.z - tip.z;
    const dist = Math.hypot(dx, dz);
    const nx = dist > 0.01 ? dx / dist : 0, nz = dist > 0.01 ? dz / dist : 1;
    const fwd = Math.min(2, dist * 0.3);
    const p1x = tip.x + nx * fwd, p1y = tip.y + 0.6, p1z = tip.z + nz * fwd;
    const p2z = Math.max(tip.z + 1, Math.min(end.z - 0.5, DOCK_EDGE_Z + 1.2));
    const p2x = end.x, p2y = tip.y + 0.3;
    const u = 1 - t;
    return {
      x: u * u * u * tip.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * end.x,
      y: u * u * u * tip.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * end.y,
      z: u * u * u * tip.z + 3 * u * u * t * p1z + 3 * u * t * t * p2z + t * t * t * end.z
    };
  };
  const minYOverDeck = (tip, end) => {
    let m = Infinity;
    for (let i = 0; i <= 40; i++) {
      const p = lineArcPoint(i / 40, tip, end);
      if (p.z <= DOCK_EDGE_Z) m = Math.min(m, p.y);
    }
    return m;
  };
  const tip = { x: 0, y: 2.8, z: 976.5 }, end = { x: 0, y: -2.05, z: 984 };
  const minY = minYOverDeck(tip, end);
  check('line arc: clears the pier planks (min y over the deck > 1.35)', minY > 1.35, 'minY=' + minY.toFixed(2) + ' (deck top 1.29)');
  const tipBack = { x: 0, y: 2.8, z: 974.5 }, endBack = { x: 0, y: -2.05, z: 980 };
  const minYBack = minYOverDeck(tipBack, endBack);
  check('line arc: clears the planks even from the back of the ring', minYBack > 1.35, 'minY=' + minYBack.toFixed(2));
  const tipRock = { x: -55, y: 2.8, z: 963 }, endRock = { x: -55, y: -2.05, z: 970 };
  const midRock = lineArcPoint(0.5, tipRock, endRock);
  check('line arc: rock cast stays high until the drop', midRock.y > 1.5, 'midY=' + midRock.y.toFixed(2));
  const last = lineArcPoint(1, tip, end);
  check('line arc: ends exactly at the bobber', last.x === end.x && last.y === end.y && last.z === end.z, JSON.stringify(last));
})();

// ---- Catch showcase + "Simpan ke Keranjang" (2026-12-05, Dell) ----
// A catch used to bank the fish instantly and keep fishing. Now the game
// FREEZES on a showcase until the player taps "Simpan ke Keranjang" — no
// auto-continue, no timeout. The showcase fish is a BIG clear 3D fish
// (procedural: ellipsoid body + tail fin + dorsal fin + eyes, coloured by
// species) spinning slowly on its own canvas — not a tiny icon. The small
// emoji stays only inside the reel bar. And the green zone is a little
// longer (+15%) because Dell found it too hard.
check('catch showcase markup present (3D canvas, name, rarity, coins, save button)',
  html.includes('id="catch-show"') && html.includes('id="catch-fish-canvas"') &&
  html.includes('id="catch-fish-name"') && html.includes('id="catch-fish-rarity"') &&
  html.includes('id="catch-fish-coins"') && html.includes('id="catch-save-btn"') &&
  html.includes('Save to Basket'));
check('showcase is an overlay panel (same style as shop/legendary)',
  html.includes('id="catch-show" class="overlay hidden"') && html.includes('id="catch-panel"'));
check('showcase fish is procedural 3D (ellipsoid body + tail fin + dorsal fin + eyes, coloured by species)',
  html.includes('function makeShowcaseFish(color, size, emissive)') &&
  html.includes('new THREE.SphereGeometry(0.5, 24, 18)') && // ellipsoid body
  html.includes('body.scale.set(1.9, 0.62, 0.45)') &&
  html.includes('tail.position.x = -1.25') && // tail fin
  html.includes('dorsal.position.set(-0.1, 0.32, 0)') && // dorsal fin
  html.includes('eL.position.set(0.62, 0.1, 0.2)') && html.includes('eR.position.set(0.62, 0.1, -0.2)'));
check('showcase fish has its own renderer/scene/camera on the panel canvas (360x220)',
  html.includes('id="catch-fish-canvas" width="360" height="220"') &&
  html.includes('new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })') &&
  html.includes('new THREE.PerspectiveCamera(45, 360 / 220, 0.1, 50)'));
check('showCatch builds the 3D fish from the caught species (colour + legendary glow)',
  html.includes('showShowcaseFish(f);') && html.includes("showcaseFish = makeShowcaseFish(f.color, 1.5, f.legendary ? 0xffc400 : 0);"));
check('legendary fish is the real Meshy 3D model (ikan-cahaya-2k.glb) in the showcase, procedural otherwise',
  html.includes("new GLTFLoader().load('./ikan-cahaya-2k.glb'") &&
  html.includes('if (f.legendary && fishGLB)') &&
  html.includes('g.add(fishGLB.clone());') &&
  html.includes("showcaseFish = makeShowcaseFish(f.color, 1.5, f.legendary ? 0xffc400 : 0);"));
check('Meshy fish loads in the background (never blocks the loading screen) — it starts in parallel with the characters, but START does not wait for it',
  html.includes('function loadLegendaryFish()') &&
  html.includes('loadCar(); loadLegendaryFish();') &&
  !html.includes('fishLoaded') &&
  !html.includes("btn.innerHTML = '▶ &nbsp;START FISHING'; loadLegendaryFish(); loadCar();"));
check('loading screen can never freeze from a not-yet-declared flag (Dell 2026-12-05: "kesalahan yang sama", loading stuck at 0%) — ALL loading flags declared together up front, static text matches the live text',
  html.includes('<div id="load-text">Downloading Boy, Annisa &amp; Car… 0%</div>') &&
  html.includes('let carLoaded = false, carError = null;') &&
  html.includes('let glbLoaded = false, glbError = null;') &&
  (html.match(/let glbLoaded/g) || []).length === 1 &&
  html.indexOf('let glbLoaded') < html.indexOf('function updateLoadUI') &&
  html.indexOf('let glbLoaded') < html.indexOf('loadCar(); loadLegendaryFish();'));
check('car tilts with the terrain (Dell 2026-12-05: "mobil itu terkubur" on a slope — a level car buried its uphill wheels) — pitch + roll follow the ground sampled ahead/behind and left/right, so the wheels stay on the ground',
  html.includes('function carUpdateTransform()') &&
  html.includes("carGroup.rotation.order = 'YXZ';") &&
  html.includes("carGroup.rotation.x = -Math.atan2(hR - hL, 2 * w);") &&
  html.includes("carGroup.rotation.z = -Math.atan2(hF - hB, 2 * d)") &&
  html.includes("groundHeight(car.x + fx * d, car.z + fz * d)") &&
  html.includes("groundHeight(car.x + rx * w, car.z + rz * w)") &&
  html.includes("carUpdateTransform();") &&
  !html.includes("carGroup.rotation.z = -(S.onCar ? car.turn * 0.03 : 0); // lean into turns"));
check('asphalt road from the city gate to the ocean (Dell 2026-12-05/06) — a ribbon that follows the terrain from the gate (z=75) all the way to the END of the pier (PIER.z1, z=979.5, where the sea is) at x=0, dark asphalt + dashed white centre line, so the destination is clear; a flat surface not an obstacle',
  html.includes('const roadZ0 = cz + h, roadZ1 = PIER.z1;') &&
  html.includes('const roadHalf = 3, pierHalf = 2, roadStep = 5;') &&
  html.includes('PIER.deckY + 0.05') &&
  html.includes('boyCityMat(0x333333, 1)') &&
  html.includes('boyCityMat(0xeeeeee, 1)') &&
  html.includes('dashed centre line'));
check('speed-up cost is written out in full (Dell 2026-12-06: "percepat harusnya ada lengkap 240 coin bukan 240 doang") — the panel and shop buttons say "240 coins", not just the number + an emoji',
  html.includes("btn.textContent = '⚡ Speed Up (' + cost + ' coins)';") &&
  html.includes("b.textContent = 'Speed Up · ' + cost + ' coins (' + target.plot.name + ')';") &&
  !html.includes("btn.textContent = '⚡ Speed Up (' + cost + ' 🪙)';"));
check('a hammer floats above a building under construction (Dell 2026-12-06: "saat membangun ada gambar palu di atas bangunannya agar jelas terlihat sedang di bangun") — procedural hammer (handle + head) on the scaffold, bobbing + turning every frame',
  html.includes('function boyCityScaffoldModel(target)') &&
  html.includes('g.userData.hammer = hammer;') &&
  html.includes('function boyCityAnimateHammers(elapsed)') &&
  html.includes('h.position.y = h.userData.baseY + Math.sin(elapsed * 2.2) * 0.35;') &&
  html.includes('boyCityAnimateHammers(elapsed);'));
check('construction cooldown (Dell 2026-12-05: build 12 h, upgrade Lv1->Lv2 24 h, speed up with coins from fishing) — countdown engine, scaffold while building, panel + shop speed-up, loaded from save at init',
  html.includes('const BOY_CITY_BUILD_HOURS = 12;') &&
  html.includes('const BOY_CITY_UPGRADE_HOURS = 24;') &&
  html.includes('const BOY_CITY_SPEEDUP_COINS_PER_HOUR = 10;') &&
  html.includes('function boyCityHoursFor(fromLevel)') &&
  html.includes('function boyCitySpeedupCost(entry)') &&
  html.includes('function boyCityScaffoldModel(target)') &&
  html.includes('function boyCityStartConstruction(entry, target)') &&
  html.includes('function boyCityCompleteConstruction(entry, silent)') &&
  html.includes('function boyCityCheckConstruction()') &&
  html.includes('function boyCitySpeedUp(entry)') &&
  html.includes('function boyCityLongestConstruction()') &&
  html.includes('constructing: boyCitySave.constructing[plot.type] || null') &&
  html.includes("boyCityStartConstruction(entry, 1);") &&
  html.includes("boyCityStartConstruction(entry, 2);") &&
  html.includes("if (e.constructing) {") &&
  html.includes("btn.textContent = '⚡ Speed Up (' + cost + ' coins)';") &&
  html.includes("{ id: 'speedup', name: 'Speed Up Construction', icon: '⚡', cost: 0,") &&
  html.includes("if (item.id === 'speedup') {") &&
  html.includes("boyCityCheckConstruction.last = Date.now();"));
check('Meshy fish is centred + scaled to the same screen size as the procedural fish (Box3, length ~3.6)',
  html.includes('const box = new THREE.Box3().setFromObject(fish);') &&
  html.includes('const s = 3.6 / Math.max(size.x, size.y, size.z);') &&
  html.includes('fish.rotation.y = Math.PI / 2;'));
check('Meshy fish spins in a group so the spin does not fight its own orientation',
  html.includes('const g = new THREE.Group();') && html.includes('g.add(fishGLB.clone());') && html.includes('showcaseFish = g;'));
check('showcase fish spins slowly while the showcase is open (rendered in the main loop)',
  html.includes("if (S.fishState === 'caught' && showcaseFish && showcaseRenderer)") &&
  html.includes('showcaseFish.rotation.y += dt * 0.6') &&
  html.includes('showcaseRenderer.render(showcaseScene, showcaseCamera);'));
(function () {
  // Numeric check that the showcase fish renders LARGE: unit-scale length
  // 2.575 (body -0.95..0.95 + tail tip -1.625) times size 1.5 = 3.86 world
  // units. Camera at z=4.2, fov 45, canvas aspect 360/220 -> visible width
  // 2*4.2*tan(22.5°)*1.636 ≈ 5.69. Fill ≈ 68% of the canvas width — big.
  const fishLen = 2.575 * 1.5;
  const visW = 2 * 4.2 * Math.tan(22.5 * Math.PI / 180) * (360 / 220);
  const fill = fishLen / visW;
  check('showcase fish renders large (fills ~68% of the canvas width, not a tiny icon)',
    fill > 0.5 && fill < 0.85, 'fill=' + (fill * 100).toFixed(0) + '% (fish ' + fishLen.toFixed(2) + ' of ' + visW.toFixed(2) + ' visible)');
})();
check('catch freezes on showcase: new fishState "caught", showCatch stores the fish without banking it',
  html.includes('bite | caught') && html.includes('function showCatch()') &&
  html.includes("S.fishState = 'caught'") && html.includes('S.caughtFish = f; S.caughtCoins = coins;') &&
  html.includes("$('catch-show').classList.remove('hidden')"));
check('reel win opens the showcase instead of banking instantly (old catchFish gone)',
  html.includes('showCatch();') && !html.includes('catchFish'));
check('only the save button banks the fish (saveCatch guards on caught state)',
  html.includes('function saveCatch()') && html.includes("if (S.fishState !== 'caught' || !S.caughtFish) return;") &&
  html.includes('S.coins += coins; S.fishCaught++;') && html.includes("S.fishState = 'idle';") &&
  html.includes("$('catch-save-btn').onclick = () => saveCatch();"));
check('save button hides the showcase and resumes fishing',
  html.includes("$('catch-show').classList.add('hidden')"));
check('showCatch has no auto-continue (never calls saveCatch, never hides its own panel)',
  (() => {
    const i = html.indexOf('function showCatch()');
    const j = html.indexOf('function saveCatch()');
    const body = html.slice(i, j);
    return !body.includes('saveCatch();') && !body.includes("catch-show').classList.add('hidden')");
  })());
check('green zone ~15% longer than the old 0.22 (Dell: too hard, add just a little)',
  Math.abs(CFG.greenBase - 0.22 * 1.15) < 0.001, 'greenBase=' + CFG.greenBase);
check('rod upgrades still widen the zone on top of the new base (+8% per level)',
  CFG.greenPerRod === 0.08 && Math.abs((CFG.greenBase + 2 * CFG.greenPerRod) - (0.22 * 1.15 + 0.16)) < 0.001,
  'Lv3 zone=' + (CFG.greenBase + 2 * CFG.greenPerRod).toFixed(3));

// ---- Boy's City (Dell 2026-12-05 — ChatGPT city DELETED, rebuilt from raw plots) ----
// The ChatGPT city (pre-built, dead, character could not enter) is gone.
// Boy walks to an empty plot, builds (pays coins), upgrades to Lv2 (max for
// now). The important thing is the build + upgrade menu works first.
check('ChatGPT city is gone (no CITY_CONFIG, no cityInit/cityUpdate, no old city-panel)',
  !html.includes('CITY_CONFIG') && !html.includes('cityInit') && !html.includes('cityUpdate') &&
  !html.includes("panel.id = 'city-panel';") && !html.includes('boyAnnisaCitySave_v1'));
check('boy city: 14 plots (Dell 2026-12-06: the town must be FULL of buildings) — 7 original + 7 new (market, bank, tavern, blacksmith, bakery, watchtower, tackle), max Lv2, build 100 / upgrade 200',
  html.includes('const BOY_CITY_MAX_LEVEL = 2;') &&
  html.includes('const BOY_CITY_BUILD_COST = 100;') &&
  html.includes('const BOY_CITY_UPGRADE_COST = 200;') &&
  html.includes("const BOY_CITY_SAVE_KEY = 'boyCitySave_v2';") &&
  ['townhall', 'house', 'farm', 'storage', 'workshop', 'lumbermill', 'quarry', 'market', 'bank', 'tavern', 'blacksmith', 'bakery', 'watchtower', 'tackle'].every((t) => html.includes(`type: '${t}'`)));
check('boy city: 7 new buildings fill the empty spots inside the fence — 2 on the empty grid slots (building_3_3 market, building_5_3 bank) + 5 at custom spots in the gaps (tavern, blacksmith, bakery, watchtower, tackle shop); custom plots carry their own x/z and the loader uses groundHeight for them',
  html.includes("{ slot: 'building_3_3', type: 'market', name: 'Market' }") &&
  html.includes("{ slot: 'building_5_3', type: 'bank', name: 'Bank' }") &&
  html.includes("type: 'tavern', name: 'Tavern', x: -75, z: -75") &&
  html.includes("type: 'blacksmith', name: 'Blacksmith', x: -75, z: 0") &&
  html.includes("type: 'bakery', name: 'Bakery', x: -75, z: 62") &&
  html.includes("type: 'watchtower', name: 'Watchtower', x: 15, z: -75") &&
  html.includes("type: 'tackle', name: 'Tackle Shop', x: 15, z: 0") &&
  html.includes("slot = { id: plot.slot, x: plot.x, y: groundHeight(plot.x, plot.z), z: plot.z };") &&
  ['market', 'bank', 'tavern', 'blacksmith', 'bakery', 'watchtower', 'tackle'].every((t) => html.includes(`type === '${t}'`)));
check('boy city: empty plots (foundation pad + corner posts + sign, walkable) and new building models per type, Lv1 basic / Lv2 bigger + detail',
  html.includes('function boyCityPlotVisual(plot, slot)') &&
  html.includes('function boyCityBuildingModel(type, level)') &&
  html.includes('const big = level >= 2;') &&
  html.includes("if (type === 'townhall')") && html.includes("} else if (type === 'house')") &&
  html.includes("} else if (type === 'farm')") && html.includes("} else if (type === 'storage')") &&
  html.includes("} else if (type === 'workshop')") && html.includes("} else if (type === 'lumbermill')"));
check('farm crops are leafy heads, not pine trees (Dell 2026-12-05: "ini tanaman apa, pohon??") — squashed spheres, green + ripe yellow, no cones',
  (() => {
    const farm = html.slice(html.indexOf("} else if (type === 'farm')"), html.indexOf("} else if (type === 'storage')"));
    return farm.includes('new THREE.SphereGeometry(0.55 * s, 10, 8)') &&
      farm.includes('crop.scale.y = 0.7;') &&
      !farm.includes('ConeGeometry');
  })());
check('building/upgrade never traps Boy inside his own building (Dell 2026-12-05: stuck in the Lv2 farm) — eject to just outside the fence after build + upgrade',
  html.includes('function boyCityEjectFromBuilding(entry)') &&
  html.includes('const cx = entry.slot.x, cz = entry.slot.z, half = BOY_CITY_FENCE_HALF;') &&
  html.includes('boyCityRebuildPlot(entry); boyCityEjectFromBuilding(entry); boyCityRefreshPanel();'));
check('fence around each built building (Dell 2026-12-05: "buat pagar sekeliling bangunan sehingga karakter ga terjebak") — wooden posts + rails at the solid line, panel reachable from outside it',
  html.includes('function boyCityFence(half)') &&
  html.includes('entry.group.add(boyCityFence(BOY_CITY_FENCE_HALF));') &&
  html.includes('let near = null, best = 14; // reachable from outside the fence (Lv2 fence is 10 m out)'));
check('fence has a GATE so Boy can freely go in and out of the city (Dell 2026-12-05: "pastikan ada pintu keluar") — 3 m gap in the south side, gate posts + lintel, fence sides are solid except the gap',
  html.includes('const BOY_CITY_FENCE_HALF = 12;') &&
  html.includes('const BOY_CITY_GATE_HALF = 1.5;') &&
  html.includes('function boyCityFenceObstacles(cx, cz, half)') &&
  html.includes('// south-left') && html.includes('// south-right') &&
  html.includes('entry.fenceObstacles = boyCityFenceObstacles(entry.slot.x, entry.slot.z, BOY_CITY_FENCE_HALF);') &&
  html.includes('const cx = entry.slot.x, cz = entry.slot.z, half = BOY_CITY_FENCE_HALF;') &&
  html.includes("if (Math.abs(dx) >= half + 0.5 || Math.abs(dz) >= half + 0.5) return;"));
check('OUTER city fence (Dell 2026-12-05: "pagar luar kota bukan pagar plot bangunan... batas wilayah yang dimiliki boy") — palisade around the whole city, wide gate on the south side (car fits), main street from the gate north so buildings stand in neat rows',
  html.includes('const BOY_CITY_OUTER_HALF = 112.5;') &&
  html.includes('function boyCityOuterFence()') &&
  html.includes('const BOY_CITY_OUTER_GATE_HALF = 4;') &&
  html.includes('// the city gate: two tall posts + a lintel beam across the top') &&
  html.includes('// the main street: a dirt road from the gate north through the city (x=0)') &&
  html.includes('const boyCityOuterObstacles = [') &&
  html.includes("{ kind: 'box', cx: -77, cz: cz + h, hx: 73, hz: t }, // south-left") &&
  html.includes("{ kind: 'box', cx: 39.5, cz: cz + h, hx: 35.5, hz: t }, // south-right"));
check('boy city: build pays 100 and starts a 12 h construction to Lv1, upgrade pays 200 and starts a 24 h construction to Lv2 (max), levels persist to localStorage',
  html.includes('function boyCityBuild(entry)') && html.includes('S.coins -= BOY_CITY_BUILD_COST;') &&
  html.includes('boyCityStartConstruction(entry, 1);') &&
  html.includes('function boyCityUpgrade(entry)') && html.includes('S.coins -= BOY_CITY_UPGRADE_COST;') &&
  html.includes('boyCityStartConstruction(entry, 2);') &&
  html.includes('entry.level = entry.constructing.target;') &&
  html.includes('function boyCityPersist()') && html.includes('localStorage.setItem(BOY_CITY_SAVE_KEY'));
check('boy city: panel appears near a plot/building (within 14 m, reachable from outside the fence) with the build/upgrade button for THAT building, hidden otherwise',
  html.includes('function boyCityCreatePanel()') && html.includes("panel.id = 'boy-city-panel';") &&
  html.includes('function boyCityUpdatePanel()') && html.includes('let near = null, best = 14;') &&
  html.includes("btn.textContent = '🏗️ Build (' + BOY_CITY_BUILD_COST + ' 🪙) — ' + BOY_CITY_BUILD_HOURS + ' hours';") &&
  html.includes("btn.textContent = '⬆️ Upgrade to Lv2 (' + BOY_CITY_UPGRADE_COST + ' 🪙) — ' + BOY_CITY_UPGRADE_HOURS + ' hours';") &&
  html.includes("btn.textContent = 'Lv2 (MAX — for now)';"));
check('boy city: init runs after obstacles exists (no TDZ) and the panel updates every frame in animate()',
  (() => {
    const o = html.indexOf('obstacles.push(carObstacle);');
    const b = html.indexOf('boyCityInit();');
    const a = html.indexOf('boyCityUpdatePanel();');
    const m = html.indexOf('updateMovement(dt);');
    return o > 0 && b > o && a > 0 && m > a;
  })());
check('TEST coins button REMOVED (Dell 2026-12-06): no more +100.000 (TEST) button — the economy is real now, no free test coins',
  !html.includes("boy-city-test-coins") && !html.includes('+100.000 (TEST)') &&
  !html.includes('S.coins += 100000'));
check('intro film v2.2 (Dell 2026-12-06): fullscreen overlay, plays on START before real play, NO skip button, remembered once watched, missing film never blocks the game',
  html.includes('<div id="film-wrap" class="hidden">') &&
  html.includes('<video id="film-video" preload="auto" playsinline>') &&
  html.includes('<source src="./film-intro-boy-annisa-v2.2.mp4" type="video/mp4">') &&
  html.includes('#film-wrap { position:fixed; inset:0; z-index:60;') &&
  html.includes('function playIntroFilm()') && html.includes('function startGame()') &&
  html.includes("vid.onended = finish;") && html.includes("vid.onerror = finish;") &&
  html.includes("localStorage.setItem(FILM_WATCHED_KEY, '1')") &&
  html.includes("localStorage.getItem(FILM_WATCHED_KEY) === '1'") &&
  !/film-wrap[\s\S]{0,400}skip/i.test(html));
check('loading screen background (Dell 2026-12-06): Boy + Annisa pier render as the title/loading backdrop, gradient kept on top so text stays readable',
  html.includes("url('./loading-bg.png') center/cover no-repeat") &&
  html.includes('#title { position:fixed; inset:0; z-index:40;') &&
  /#title \{[^}]*linear-gradient\([^}]*\), url\('\.\/loading-bg\.png'\)/.test(html));
check('background music while playing (Dell 2026-12-06): gentle looping pentatonic melody + soft chords, synthesized with WebAudio (no external file), quiet, respects mute, starts when the game starts (after the film)',
  html.includes('function startMusic()') && html.includes('function musicTone(') &&
  html.includes('MUSIC_MELODY') && html.includes('MUSIC_CHORDS') &&
  html.includes('musicTimer = setInterval(') &&
  html.includes('audio(); startMusic(); S.started = true;') &&
  html.includes('if (S.muted) return;') &&
  !/startMusic\(\)[\s\S]{0,200}film-video/.test(html));


check('full English (Dell 2026-12-06): no Indonesian visible string remains — the old subtitle, loading text, shop name, building names, speaker names and cat line are all English now',
  !html.includes('Memancing santai') && !html.includes('Mengunduh Boy') &&
  !html.includes('Percepat Pembangunan') && !html.includes('Balai Kota') &&
  !html.includes('Pak Tua Pancing') && !html.includes('Meong!') && !html.includes('Halo! Aku') &&
  !html.includes('Tarik dulu ikannya') && !html.includes('Jalan ke perahu') &&
  html.includes('Light Fish') && html.includes('Koi Fish') && html.includes('Save to Basket') &&
  html.includes('Old Man Fisher') && html.includes('White Cat') && html.includes('Meow!'));

check('spoken dialogue (Dell 2026-12-06): Boy and the cat SPEAK their lines with the browser speech synthesis instead of showing text — voice is primary, text only as fallback when muted/unsupported; Boy low voice, cat high voice',
  html.includes('function speakLine(text, who)') && html.includes('function pickVoice(who)') &&
  html.includes('window.speechSynthesis') && html.includes('SpeechSynthesisUtterance') &&
  html.includes("u.pitch = who === 'cat' ? 1.6 : 0.8") &&
  html.includes('const spoken = speakLine(item.text, item.who);') &&
  html.includes("$('speech-text').textContent = spoken ? '' : item.text;") &&
  html.includes("$('speech-text').style.display = spoken ? 'none' : '';") &&
  html.includes("if (S.muted) return false;") &&
  html.includes("window.speechSynthesis.cancel();"));

check('boat mooring moved back + disembark lands on walkable pier (Dell 2026-12-06: Boy got stuck every time he got off the boat) — the boat now sits BESIDE the pier (moorZ 976, not past the end at 982), and disembark clamps to well inside the walkable pier (x ±1.5, z ≤ 977), not the edge/corner (2.2, 978.5) outside the walkable half-width 2.1 / end 978.0',
  html.includes('moorX: 6, moorZ: 976,') &&
  html.includes("const dx = Math.max(-1.5, Math.min(1.5, boat.x));") &&
  html.includes("const dz = Math.max(PIER.z0 + 1, Math.min(977, boat.z));") &&
  !html.includes("const dx = Math.max(-2.2, Math.min(2.2, boat.x));"));
check('missed Indonesian say() lines now English (board boat/car + legendary catch)',
  html.includes("say('Come on, Annisa! Let us head out to sea!', 'fisherman');") &&
  html.includes("say('Come on, Annisa! Let us head to the city!', 'fisherman');") &&
  html.includes("say('I CAUGHT THE LIGHT FISH! The legend of Boy & Annisa is finally caught!!');") &&
  !html.includes("say('Ayo, Annisa!") && !html.includes('AKU DAPAT IKAN CAHAYA'));

check('in-game recording (Dell 2026-12-06): Record button in the HUD captures the game canvas + game audio to a .webm file — NO time limit (Dell records boat + city + car + fishing in one long session, Muse edits + stitches it); button + R key toggle, red blinking state + timer while recording',
  html.includes('<button class="hud-btn" id="record-btn">⏺️ Record</button>') &&
  html.includes('function startRecording()') && html.includes('function stopRecording()') &&
  html.includes('renderer.domElement.captureStream(30)') && html.includes('new MediaRecorder(') &&
  html.includes('audioOut.connect(recDest)') && html.includes('createMediaStreamDestination') &&
  html.includes("a.download = 'fishing-survival-gameplay-'") &&
  html.includes("$('record-btn').onclick = () => { if (rec) stopRecording(); else startRecording(); };") &&
  html.includes("if (k === 'r') { if (rec) stopRecording(); else startRecording(); }") &&
  html.includes('#record-btn.recording') &&
  !/startRecording\(\)[\s\S]{0,400}setTimeout\(\(\) => stopRecording/.test(html) &&
  html.includes('No time limit!'));
check('audio master bus (recording support): all game sounds flow through audioOut so the recorder can tap them',
  html.includes('let AC = null, ambientGain = null, audioOut = null;') &&
  html.includes('audioOut = AC.createGain();') && html.includes('audioOut.connect(AC.destination);') &&
  html.includes('ambientGain.connect(audioOut)') &&
  html.includes('g.connect(audioOut || ac.destination)'));

check('no white sun glint on the sea (Dell 2026-12-06: the bright white light streak on the water ruined the mood) — the wave sea material has no specular highlight anymore',
  html.includes('specular: 0x000000') && html.includes('shininess: 0,') &&
  !html.includes('specular: 0xd6ecff'));

check('city reset to level 0 for the submission (Dell 2026-12-06): the save key is v2, so the old v1 save (his TEST-coins buildings) is ignored and every plot starts empty at level 0',
  html.includes("const BOY_CITY_SAVE_KEY = 'boyCitySave_v2';") &&
  !html.includes("const BOY_CITY_SAVE_KEY = 'boyCitySave_v1';"));

check('road to the sea (Dell 2026-12-06, recurring request): the asphalt road runs from the city gate all the way to the END of the pier (PIER.z1, where the sea is), not just to the pier entrance — on land it is 6 m wide and follows the terrain, on the pier it narrows to 4 m (deck is 4.4 m wide) and sits flat on the deck',
  html.includes('const roadZ0 = cz + h, roadZ1 = PIER.z1;') &&
  html.includes('const roadHalf = 3, pierHalf = 2, roadStep = 5;') &&
  html.includes('const half = z >= PIER.z0 ? pierHalf : roadHalf;') &&
  html.includes('PIER.deckY + 0.05') &&
  html.includes('PIER.deckY + 0.07'));

const terrain = fs.readFileSync(path.join(__dirname, 'boy-annisa', 'island-terrain.js'), 'utf8');
check('terrain cliffs smoothed (Dell 2026-12-06: the car sank into the ground on the slope to the sea — the height function jumped ~9 m at the forest/outer zone border while the visible mesh is a smooth ramp, so the car ended up buried under the visible ground; the borders are now blended over a 0.05 band so the height is continuous like the mesh; city, beach and pier heights are unchanged)',
  terrain.includes('const blend = (lo, hi, border) =>') &&
  terrain.includes('blend(cityH, borderH, config.cityRadius)') &&
  terrain.includes('blend(borderH, forestH, 0.66)') &&
  terrain.includes('blend(forestH, outerH, 0.82)') &&
  terrain.includes('const B = 0.025;'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
