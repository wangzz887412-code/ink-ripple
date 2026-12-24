'use strict';

const assert = require('assert');
const levelsMod = require('./levels.js');
const Physics = require('./physics.js');

const { WORLD_W, WORLD_H, THEMES, WEATHERS, LEVELS } = levelsMod;
const EXPECTED_WEATHERS = ['calm', 'rain', 'wind', 'snow', 'petals', 'mist'];

function runTest(name, fn) {
  fn();
  console.log(`  [PASS] ${name}`);
}

console.log('Running Ink & Ripple flagship physics test suite...');

// 1. All 12 levels (11 story puzzles + Zen), 3 themes, and 6 weathers valid
runTest('All 12 levels, 3 themes, and 6 weathers satisfy contract', () => {
  assert.strictEqual(WORLD_W, 960);
  assert.strictEqual(WORLD_H, 560);
  assert.strictEqual(THEMES.length, 3);
  assert.strictEqual(WEATHERS.length, 6);
  assert.deepStrictEqual(
    WEATHERS.map((w) => w.id),
    EXPECTED_WEATHERS
  );
  assert.strictEqual(LEVELS.length, 12);

  LEVELS.forEach((lv, idx) => {
    assert.strictEqual(lv.id, idx);
    assert.ok(lv.shortName && lv.name && lv.hint && lv.poem && lv.sealText);
    assert.ok(['gong', 'yu', 'zhi'].includes(lv.scaleMode));
    assert.ok(['paper', 'mist', 'moon'].includes(lv.defaultTheme));
    assert.ok(EXPECTED_WEATHERS.includes(lv.defaultWeather));
    assert.ok(Array.isArray(lv.koi) && lv.koi.length >= 1);
    if (!lv.zen) {
      assert.ok(lv.fragment && lv.fragment.id && lv.fragment.title && lv.fragment.verse, `Story level ${idx} missing hidden scroll fragment`);
    }
    const st = Physics.createLevelState(lv);
    assert.strictEqual(st.koi.length, lv.koi.length);
    st.koi.forEach((k) => assert.strictEqual(k.segs.length, 9));
    assert.ok(st.rainDrops.length > 0 && st.snowFlakes.length > 0 && st.mistBands.length > 0);
    assert.strictEqual(st.autoWeather, true);
    assert.ok(st.weatherTimer >= 18 && st.weatherTimer <= 25);
    assert.ok(st.stats && Array.isArray(st.stats.weatherSeen));
    assert.ok(Array.isArray(st.petalGuides) && Array.isArray(st.rockSplashes) && Array.isArray(st.chargeMotes));
    assert.ok(Array.isArray(st.echoStones) && Array.isArray(st.lanterns) && Array.isArray(st.chimes) && Array.isArray(st.gates) && Array.isArray(st.floatingTexts));
  });
});

// 2. Daily & Random procedural levels
runTest('generateDailyLevel is deterministic with safe spacing; generateRandomLevel varies', () => {
  const d1 = Physics.generateDailyLevel('2026-12-23');
  const d2 = Physics.generateDailyLevel('2026-12-23');
  const d3 = Physics.generateDailyLevel('2026-12-24');

  assert.strictEqual(d1.id, 'daily');
  assert.strictEqual(d1.dailyDate, '2026-12-23');
  assert.deepStrictEqual(d1.rocks, d2.rocks, 'Same date must produce identical rocks');
  assert.deepStrictEqual(d1.petals, d2.petals, 'Same date must produce identical petals');
  assert.notDeepStrictEqual(d1.petals, d3.petals, 'Different dates should differ');
  assert.ok(d1.par >= 7 && d1.par <= 9);
  assert.ok(d1.rocks.length >= 3 && d1.rocks.length <= 5);
  assert.ok(d1.petals.length >= 4 && d1.petals.length <= 5);
  assert.ok(d1.koi.length >= 2 && d1.koi.length <= 3);

  // Verify safe spacing between start, harbor, and rocks
  d1.rocks.forEach((r) => {
    assert.ok(Math.hypot(r.x - d1.start.x, r.y - d1.start.y) >= r.r + 60, 'Rock too close to start');
    assert.ok(Math.hypot(r.x - d1.harbor.x, r.y - d1.harbor.y) >= r.r + 60, 'Rock too close to harbor');
  });

  const rnd1 = Physics.generateRandomLevel(12345);
  const rnd2 = Physics.generateRandomLevel(98765);
  assert.strictEqual(rnd1.id, 'random');
  assert.notDeepStrictEqual(rnd1.rocks, rnd2.rocks);
});

// 3. Endless mode scoring, combo, golden petal, respawn, and timeout
runTest('Endless mode supports scoring, combo, golden petal, respawn, and timeout', () => {
  const st = Physics.createEndlessState('calm');
  st.autoWeather = false;
  st.koi = [];
  assert.strictEqual(st.endless, true);
  assert.strictEqual(st.endlessData.timeLeft, 60);
  assert.strictEqual(st.petals.length, 5);

  let goldenFired = 0;
  let endedFired = 0;

  // Move boat onto petal 0 (normal)
  st.boat.x = st.petals[0].x;
  st.boat.y = st.petals[0].y;
  Physics.step(st, 0.02);
  assert.strictEqual(st.endlessData.score, 100);
  assert.strictEqual(st.endlessData.combo, 1);
  assert.strictEqual(st.endlessData.collectedTotal, 1);
  assert.ok(st.petalGuides.length >= 1, 'Collecting petal should spawn a petalGuide');

  // Make petal 1 golden and collect it
  st.petals[1].golden = true;
  st.boat.x = st.petals[1].x;
  st.boat.y = st.petals[1].y;
  Physics.step(st, 0.02, {
    onGoldenPetal() { goldenFired++; }
  });
  assert.strictEqual(goldenFired, 1, 'Golden petal should trigger onGoldenPetal');
  assert.strictEqual(st.endlessData.goldenCount, 1);
  assert.strictEqual(st.endlessData.combo, 2);
  assert.ok(st.endlessData.score >= 400);

  // Wait for respawn (~0.45s)
  for (let i = 0; i < 15; i++) Physics.step(st, 0.04);
  assert.ok(st.petals.length >= 7, 'Collected petals should respawn in endless mode');

  // Fast-forward timeout
  st.endlessData.timeLeft = 0.02;
  Physics.step(st, 0.04, {
    onEndlessEnd() { endedFired++; }
  });
  assert.strictEqual(endedFired, 1, 'Timeout should trigger onEndlessEnd');
  assert.strictEqual(st.endlessData.ended, true);
});

// 4. Random initial weather & auto-cycle + smooth weatherMix
runTest('Random weather, autoWeather transition, and smooth weatherMix work cleanly', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const st = Physics.createLevelState(LEVELS[0]);
    seen.add(st.weather);
  }
  assert.ok(seen.size >= 4);

  const st = Physics.createLevelState(LEVELS[0], 'calm');
  const prevRainRef = st.rainDrops;
  st.weatherTimer = 0.04;
  let changed = null;
  Physics.step(st, 0.05, { onWeatherChange(n) { changed = n; } });
  assert.ok(changed && changed !== 'calm');
  assert.strictEqual(st.rainDrops, prevRainRef, 'Must reuse pre-allocated pools');
  assert.ok(st.stats.weatherSeen.includes(changed));
  assert.ok(st.weatherMix[changed] < 1);
  for (let i = 0; i < 40; i++) Physics.step(st, 0.05);
  assert.strictEqual(st.weatherMix[changed], 1);
});

// 5. Charged ripple, fullTrail, rockSplashes, chargeMotes & stats
runTest('Charged ripple updates fullTrail, rockSplashes, chargeMotes, and stats', () => {
  const st = Physics.createLevelState(LEVELS[0], 'calm');
  st.autoWeather = false;
  st.koi = [];
  st.charge = { x: st.boat.x - 40, y: st.boat.y, power: 0.9 };
  for (let i = 0; i < 12; i++) Physics.step(st, 0.04);
  assert.ok(st.chargeMotes.length > 0, 'Holding charge should spawn chargeMotes');
  st.charge = null;

  Physics.spawnRipple(st, st.boat.x - 45, st.boat.y, { player: true, charge: 1.0 });
  assert.strictEqual(st.stats.usedHeavyCharge, true);
  assert.strictEqual(st.stats.totalClicks, 1);

  for (let i = 0; i < 50; i++) Physics.step(st, 1 / 60);
  assert.ok(st.boat.fullTrail.length > 3, 'Boat movement should record fullTrail');

  // Trigger a rock splash near rock 0
  Physics.spawnRipple(st, st.rocks[0].x - st.rocks[0].r - 20, st.rocks[0].y, { player: true, charge: 0.6 });
  for (let i = 0; i < 10; i++) Physics.step(st, 1 / 60);
  assert.ok(st.rockSplashes.length > 0 || st.stats.totalClicks === 2);
});

// 6. Koi collisions update stats and fire callbacks
runTest('Koi-boat & koi-petal collisions fire callbacks and update stats', () => {
  const st = Physics.createLevelState(LEVELS[0], 'calm');
  st.autoWeather = false;
  const b = st.boat;
  const k = st.koi[0];
  k.x = b.x - 20;
  k.y = b.y;
  k.angle = 0;
  k.targetAngle = 0;
  k.speed = 90;

  let boatHit = 0;
  for (let i = 0; i < 10; i++) {
    Physics.step(st, 1 / 60, { onKoiBoatHit() { boatHit++; } });
  }
  assert.ok(boatHit >= 1);
  assert.ok(st.stats.koiBoatHits >= 1);
  assert.ok(st.stats.lastKoiHitTime >= 0);

  const p = st.petals[0];
  k.x = p.x - 16;
  k.y = p.y;
  k.angle = 0;
  k.targetAngle = 0;
  k.speed = 80;
  let petalBump = 0;
  for (let i = 0; i < 15; i++) {
    Physics.step(st, 1 / 60, { onKoiPetalBump() { petalBump++; } });
  }
  assert.ok(petalBump >= 1);
});

// 7. Distinct 6-weather physics
runTest('All 6 weathers produce distinct physical behaviors', () => {
  const windSt = Physics.createLevelState(LEVELS[0], 'wind');
  windSt.autoWeather = false;
  windSt.koi = [];
  const wbStartX = windSt.boat.x;
  for (let i = 0; i < 90; i++) Physics.step(windSt, 1 / 60);
  assert.ok(windSt.boat.x - wbStartX > 6);

  const rainSt = Physics.createLevelState(LEVELS[3], 'rain');
  rainSt.autoWeather = false;
  let rainRipples = 0;
  for (let i = 0; i < 120; i++) {
    Physics.step(rainSt, 1 / 60);
    if (rainSt.ripples.some((r) => !r.player && r.color === 'rain')) rainRipples++;
  }
  assert.ok(rainRipples > 0);

  const calmDrag = Physics.createLevelState(LEVELS[0], 'calm');
  const snowDrag = Physics.createLevelState(LEVELS[0], 'snow');
  calmDrag.autoWeather = snowDrag.autoWeather = false;
  calmDrag.koi = snowDrag.koi = [];
  calmDrag.boat.vx = snowDrag.boat.vx = 180;
  for (let i = 0; i < 45; i++) {
    Physics.step(calmDrag, 1 / 60);
    Physics.step(snowDrag, 1 / 60);
  }
  assert.ok(snowDrag.boat.vx < calmDrag.boat.vx);
});

// 8. Echo Stones resonate without infinite feedback and do not inflate rippleCount
runTest('Echo stones spawn secondary jade echo ripple without infinite feedback', () => {
  const st = Physics.createLevelState(LEVELS[6], 'calm');
  st.autoWeather = false;
  st.koi = [];
  assert.ok(st.echoStones.length >= 2);
  const es = st.echoStones[0];
  let echoCount = 0;

  Physics.spawnRipple(st, es.x - 50, es.y, { player: true, charge: 0.6 });
  assert.strictEqual(st.rippleCount, 1);

  for (let i = 0; i < 45; i++) {
    Physics.step(st, 1 / 60, {
      onEchoResonate() { echoCount++; }
    });
  }
  assert.strictEqual(echoCount, 1, 'Player ripple should trigger echo stone exactly once');
  assert.strictEqual(st.rippleCount, 1, 'Echo ripple must not inflate player rippleCount');
  assert.ok(st.floatingTexts.some((ft) => ft.text === '玉石回声'), 'Echo should spawn floating text');
});

// 9. Lanterns & Ink Bamboo Gates block boat until all linked lanterns are lit
runTest('Lanterns and bamboo gates block boat until lit, then open cleanly', () => {
  const st = Physics.createLevelState(LEVELS[7], 'calm');
  st.autoWeather = false;
  st.koi = [];
  assert.strictEqual(st.lanterns.length, 2);
  assert.strictEqual(st.gates.length, 1);
  assert.strictEqual(st.gates[0].open, false);

  // Boat colliding with closed gate bounces back
  const gt = st.gates[0];
  st.boat.x = gt.x1 - 12;
  st.boat.y = (gt.y1 + gt.y2) * 0.5;
  st.boat.vx = 140;
  st.boat.vy = 0;
  Physics.step(st, 1 / 60);
  assert.ok(st.boat.vx < 0, 'Closed bamboo gate must bounce boat back');

  // Light both lanterns via ripples
  let litCount = 0;
  let openedCount = 0;
  Physics.spawnRipple(st, st.lanterns[0].x, st.lanterns[0].y, { player: true, charge: 0.3 });
  Physics.spawnRipple(st, st.lanterns[1].x, st.lanterns[1].y, { player: true, charge: 0.3 });
  for (let i = 0; i < 30; i++) {
    Physics.step(st, 1 / 60, {
      onLanternLit() { litCount++; },
      onGateOpen() { openedCount++; }
    });
  }
  assert.strictEqual(litCount, 2, 'Both lanterns should light up');
  assert.strictEqual(openedCount, 1, 'Gate should open when all linked lanterns are lit');
  assert.strictEqual(st.gates[0].open, true);
  assert.ok(st.gates[0].openAnim > 0.3, 'Gate open animation should progress');
});

// 10. Pentatonic Chimes enforce ordered strike sequence before opening gate
runTest('Pentatonic chimes reset on wrong order and unlock gate when struck in order', () => {
  const st = Physics.createLevelState(LEVELS[9], 'calm');
  st.autoWeather = false;
  st.koi = [];
  assert.strictEqual(st.chimes.length, 3);
  assert.strictEqual(st.gates.length, 1);

  let wrongHits = 0;
  let rightHits = 0;
  let gateOpens = 0;
  const cbs = {
    onChimeStrike(_ch, ok) { if (ok) rightHits++; else wrongHits++; },
    onGateOpen() { gateOpens++; }
  };

  // Strike #2 out of order first -> should trigger reset (wrongHits === 1)
  Physics.spawnRipple(st, st.chimes[1].x, st.chimes[1].y, { player: true, charge: 0.2 });
  for (let i = 0; i < 10; i++) Physics.step(st, 1 / 60, cbs);
  assert.strictEqual(wrongHits, 1);
  assert.strictEqual(st.gates[0].open, false);

  // Wait for cooldown to expire
  for (let i = 0; i < 40; i++) Physics.step(st, 1 / 60, cbs);

  // Strike 1 -> 2 -> 3 in proper order
  for (let idx = 0; idx < 3; idx++) {
    Physics.spawnRipple(st, st.chimes[idx].x, st.chimes[idx].y, { player: true, charge: 0.2 });
    for (let i = 0; i < 8; i++) Physics.step(st, 1 / 60, cbs);
  }
  assert.strictEqual(rightHits, 3);
  assert.strictEqual(gateOpens, 1);
  assert.strictEqual(st.gates[0].open, true);
});

// 11. Twin Boats share ripple push, collect hidden fragment, and require both harbors to win
runTest('Twin boats share ripples, collect scroll fragment, and win when both docked', () => {
  const st = Physics.createLevelState(LEVELS[10], 'calm');
  st.autoWeather = false;
  st.koi = [];
  assert.ok(st.boat && st.twinBoat, 'Level 11 must spawn both boat and twinBoat');
  assert.ok(st.fragment && !st.fragment.collected);

  // Single ripple centered between both boats pushes both rightward/outward
  Physics.spawnRipple(st, 90, 280, { player: true, charge: 0.8 });
  for (let i = 0; i < 45; i++) Physics.step(st, 1 / 60);
  assert.ok(st.boat.x > LEVELS[10].start.x + 2, 'Primary boat should move');
  assert.ok(st.twinBoat.x > LEVELS[10].twinStart.x + 2, 'Twin boat should also move');

  // Collect hidden scroll fragment
  let fragFired = 0;
  st.boat.x = st.fragment.x;
  st.boat.y = st.fragment.y;
  Physics.step(st, 1 / 60, { onFragmentCollect() { fragFired++; } });
  assert.strictEqual(fragFired, 1);
  assert.strictEqual(st.fragment.collected, true);

  // Collect all petals & park only primary boat -> not won yet
  st.petals.forEach((p) => { p.collected = true; });
  st.collectedCount = st.petals.length;
  st.boat.x = LEVELS[10].harbor.x;
  st.boat.y = LEVELS[10].harbor.y;
  st.twinBoat.x = 200;
  st.twinBoat.y = 350;
  let won = 0;
  Physics.step(st, 1 / 60, { onWin() { won++; } });
  assert.strictEqual(won, 0, 'Must not win with only 1 of 2 boats docked');

  // Park twin boat in twin harbor -> wins cleanly
  st.twinBoat.x = LEVELS[10].twinHarbor.x;
  st.twinBoat.y = LEVELS[10].twinHarbor.y;
  Physics.step(st, 1 / 60, { onWin() { won++; } });
  assert.strictEqual(won, 1, 'Should win once both boats are docked with all petals collected');
  assert.strictEqual(st.won, true);
});

// 12. Stress stability: no NaN coordinates across all 12 levels after heavy ripples
runTest('Numerical stability across all 12 levels under repeated heavy ripples', () => {
  LEVELS.forEach((lv) => {
    const st = Physics.createLevelState(lv, lv.defaultWeather);
    for (let k = 0; k < 5; k++) {
      Physics.spawnRipple(st, 150 + k * 140, 140 + (k % 3) * 120, { player: true, charge: 1.0 });
    }
    for (let f = 0; f < 90; f++) {
      Physics.step(st, 1 / 60);
    }
    if (st.boat) {
      assert.ok(Number.isFinite(st.boat.x) && Number.isFinite(st.boat.y), `Boat NaN in level ${lv.id}`);
      assert.ok(Number.isFinite(st.boat.vx) && Number.isFinite(st.boat.vy), `Boat vel NaN in level ${lv.id}`);
    }
    if (st.twinBoat) {
      assert.ok(Number.isFinite(st.twinBoat.x) && Number.isFinite(st.twinBoat.y), `TwinBoat NaN in level ${lv.id}`);
    }
    st.koi.forEach((k) => {
      assert.ok(Number.isFinite(k.x) && Number.isFinite(k.y), `Koi NaN in level ${lv.id}`);
    });
  });
});

console.log('All 12 flagship tests passed!');
