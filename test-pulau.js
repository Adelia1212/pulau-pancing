// Headless logic test for BOY & ANNISA — FISHING SURVIVAL.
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
check('island radius sane', CFG.islandRadius >= 20 && CFG.islandRadius <= 35, 'r=' + CFG.islandRadius);
check('dock beyond island edge', CFG.dockEndZ > CFG.islandRadius, 'dock=' + CFG.dockEndZ);
check('walk slower than run', CFG.walkSpeed < CFG.runSpeed && CFG.walkSpeed >= 4);
check('day length 2-6 min', CFG.dayLengthSec >= 120 && CFG.dayLengthSec <= 360, CFG.dayLengthSec + 's');
check('bite window reachable', CFG.biteMinSec < CFG.biteMaxSec && CFG.biteWindowSec >= 2);
check('green zone fits in bar', CFG.greenBase + 2 * CFG.greenPerRod < 0.9, 'max=' + (CFG.greenBase + 2 * CFG.greenPerRod));
check('7 fish types', CFG.fish.length === 7);
check('legendary fish exists, night-only, 500 coins', (() => {
  const l = CFG.fish.find((f) => f.legendary);
  return l && l.weightDay === 0 && l.weightNight > 0 && l.coins === 500;
})());
check('day weights sum > 0', CFG.fish.reduce((s, f) => s + f.weightDay, 0) > 0);
check('night weights sum > 0', CFG.fish.reduce((s, f) => s + f.weightNight, 0) > 0);
check('cheapest fish pays coins', CFG.fish.every((f) => f.coins > 0));
check('shop has 4 items', CFG.shop.length === 4);
check('shop costs affordable in a session', CFG.shop.every((s) => s.cost >= 50 && s.cost <= 200));
check('rod3 needs rod2', CFG.shop.find((s) => s.id === 'rod3').needs === 'rod2');
check('start time is afternoon/sunset', CFG.startTime >= 0.55 && CFG.startTime <= 0.75, 't=' + CFG.startTime);

// ---- structural checks on the page ----
check('GLB filename referenced', html.includes('Meshy_AI_model_20261205_animate.glb'));
check('GLTFLoader imported', html.includes("GLTFLoader"));
check('AnimationMixer used', html.includes('AnimationMixer'));
check('all 3 anim names used', ['Walking', 'Running', 'Fishing_Cast'].every((a) => html.includes("'" + a + "'")));
check('title screen shows BOY & ANNISA — FISHING SURVIVAL', html.includes('BOY &amp; ANNISA — FISHING SURVIVAL'));
check('old name PULAU PANCING gone from the page', !/PULAU PANCING/i.test(html));
check('HUD coins + fish count', html.includes('id="coins"') && html.includes('id="fish-count"'));
check('timing bar present', html.includes('id="timing-bar"'));
check('shop overlay present', html.includes('id="shop"'));
check('cat GLB referenced (real cat, no placeholder)', html.includes('white-cat.glb') && !html.includes('PLACEHOLDER'));
check('cat anims used', ['cat_idle', 'cat_walk', 'fox_mon_xiaohuli_01_sit'].every((a) => html.includes("'" + a + "'")));
check('cat 2K fallback texture', html.includes('cat-basecolor-2k.png'));
check('sunset sky has pink mid band', html.includes('0xe87a9e'));
check('sunset water is mauve', html.includes('0xa86a96'));
check('water is see-through (underwater visible)', html.includes('opacity: 0.85'));
check('low sunset sun in frame', html.includes('elev * 45'));
check('lighthouse present', html.includes('lighthouse') && html.includes('lighthouseBeam'));
check('distant islands with houses', html.includes('distantIsland') && html.includes('tinyHouse'));
check('seaweed silhouettes', html.includes('seaweeds') && html.includes('0x5a3a72'));
check('foam patches + sparkles', html.includes('foamPatches') && html.includes('sparkles'));
check('warm fill light', html.includes('fillLight'));
check('pine trees (layered firs)', html.includes('pineTree') && html.includes('pines'));
check('lush bushes + shore rocks', html.includes('bushes') && html.includes('shoreRocks'));
check('mist + dragonflies', html.includes('mists') && html.includes('dragonflies'));
// ---- grounded coastal island (2026-12-05: Dell objected to a floating island) ----
check('no "Floating Island" text anywhere', !/floating island/i.test(html));
check('no "terapung" anywhere (visible text, comments, code)', !/terapung/i.test(html));
check('no floating underside (no rockCone / magic crystals)', !html.includes('rockCone') && !html.includes('floats on magic') && !html.includes('crystalMat'));
check('island grounded: sand beach ring at waterline', html.includes('sandRing') && html.includes('sandRing.position.y = -2.0'));
check('island grounded: rock base into the sea', html.includes('seaBase') && html.includes('seaBase.position.y = -10.5'));
check('distant islets sit in the sea, not floating', html.includes('Distant sea islets') && !html.includes('Distant mini floating islands'));
check('dock posts reach into the water', html.includes('post.position.set(x, -0.5, z)'));
check('title says BOY & ANNISA — FISHING SURVIVAL (land game, not an island)', html.includes('BOY &amp; ANNISA — FISHING SURVIVAL'));
check('cat follow/sit behavior', html.includes('playCatAnim') && html.includes("playCatAnim('sit')") && html.includes("playCatAnim('walk')"));
check('autotest hook present', html.includes('autotest'));
check('speech bubble DOM present', html.includes('id="speech-bubble"') && html.includes('id="speech-text"'));
check('dialogue lines defined', ['greeting', 'idle', 'cast', 'waiting', 'bite', 'catch', 'miss', 'legendary', 'night', 'shop', 'cat'].every((k) => html.includes(k + ':')));
check('dialogue wired to events', html.includes('LINES.greeting') && html.includes('LINES.bite') && html.includes('LINES.catch') && html.includes('LINES.legendary'));
check('head bone nod (mixamorigHead)', html.includes("mixamorigHead") && html.includes('headBone'));
check('mouth cue in bubble', html.includes('speech-mouth') && html.includes('mouthTalk'));
// ---- text sweep: coastal land (daratan pesisir), never a floating island ----
// Dell's live title screen still showed "pulau terapung" because the old
// build only changed the <title> tag. Every visible string must say
// coastal land now; "terapung" must not appear anywhere at all.
check('title tag is BOY & ANNISA — FISHING SURVIVAL, not Tropical Island', html.includes('<title>BOY &amp; ANNISA — FISHING SURVIVAL</title>') && !html.includes('Tropical Island'));
check('subtitle is coastal land wording (daratan pesisir)', html.includes('Memancing santai di daratan pesisir'));
check('no "tropical island" in visible text', !/tropical island/i.test(html));
check('description does not say "the island is yours"', !html.includes('the island is yours'));
// ---- live-site bug fixes (2026-12-05, real-Chrome play-test) ----
check('procedural idle pose (arms down, measured Eulers)', html.includes('IDLE_POSE') && html.includes('1.087') && html.includes('1.3709') && html.includes('poseBlend'));
check('idle pose applied after mixer.update', html.includes('poseBlend') && html.includes('mixer.update(dt)'));
check('camera collision (raycast + hut/pine colliders + push-out)', html.includes('camRaycaster') && html.includes('cameraObstacles') && html.includes('intersectObjects(cameraObstacles') && html.includes('pushOutOfColliders') && html.includes('DoubleSide'));
check('player cannot walk through hut / pine trunks', html.includes('blockedAt') && html.includes("Math.abs(x + 8) < 3.4"));
check('clock + phase from one time source (phaseInfo)', html.includes('phaseInfo') && html.includes('isNight() { return phaseInfo(S.time).night; }'));
check('clock refreshed every frame in updateSky', html.includes("$('clock-line').textContent = clockText()"));
check('fishing zone forgiving (~5 m) + zone disc + arrow', html.includes('radius: 5') && html.includes('zoneDisc') && html.includes('sp.arrow'));
check('cast prompt element + shown in zone', html.includes('id="cast-prompt"') && html.includes("const inZone = !!S.currentSpot"));
check('cat follows faster than walk + teleports when >15 m behind', html.includes('dist > 15') && html.includes('Math.min(13, Math.max(7, dist * 0.9))'));
check('boat seated low in the water (y -2.7, rides waveHeight)', html.includes('distantBoat.position.set(-30, -2.7, -40)') && html.includes('waveHeight(distantBoat.position.x, distantBoat.position.z)'));
check('fishing gloves on hand bones (mitten-hand fix)', html.includes('gloveMat') && html.includes('mitten') && html.includes('mixamorigLeftHandMiddle4'));
check('3D rod gripped in both hands while fishing', html.includes('rodGroup') && html.includes('rodLine') && html.includes("S.fishState === 'casting'"));
check('autotest covers idle pose / ring zone / rod / cat / clock / camera',
  html.includes("idle pose: arms hang down") && html.includes('ring zone forgiving') && html.includes('3D rod visible while waiting') &&
  html.includes('cat catches up when >15 m behind') && html.includes('clock + phase agree') && html.includes('camera stays out of the hut'));
check('no external CDN scripts', !/src="https?:\/\//.test(html) && !html.includes('cdn.jsdelivr') && !html.includes('unpkg.com'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
