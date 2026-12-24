(function (root) {
  'use strict';

  const NS = (root.InkRipple = root.InkRipple || {});

  if (typeof module !== 'undefined' && module.exports && !NS.WORLD_W) {
    try {
      const lv = require('./levels.js');
      NS.WORLD_W = lv.WORLD_W;
      NS.WORLD_H = lv.WORLD_H;
      NS.THEMES = lv.THEMES;
      NS.WEATHERS = lv.WEATHERS;
      NS.LEVELS = lv.LEVELS;
    } catch (_) {}
  }

  const WORLD_W = NS.WORLD_W || 960;
  const WORLD_H = NS.WORLD_H || 560;

  const WEATHER_IDS = ['calm', 'rain', 'wind', 'snow', 'petals', 'mist'];
  const SCALE_MODES = ['gong', 'yu', 'zhi'];
  const THEME_IDS = ['paper', 'mist', 'moon'];

  const KOI_STYLES = [
    { body: '#1f2326', spot: '#3a4045', fin: 'rgba(40,44,48,0.32)' },   // 0: 水墨锦鲤
    { body: '#272c30', spot: '#b93a2b', fin: 'rgba(55,60,64,0.30)' },   // 1: 昭和三色
    { body: '#ece4d5', spot: '#b93a2b', fin: 'rgba(185,58,43,0.26)' },  // 2: 丹顶红白
    { body: '#222629', spot: '#c98a32', fin: 'rgba(45,48,52,0.28)' },   // 3: 黄金/金墨
    { body: '#363b3e', spot: '#17191b', fin: 'rgba(65,70,74,0.28)' }    // 4: 大正三色
  ];

  const DAILY_POEMS = [
    '日新墨韵生春水，一苇轻渡万顷波',
    '朝云初散溪声细，落瓣浮香引画船',
    '风清鱼跃花影动，十里荷塘一盏灯',
    '寒江雪霁墨痕淡，独钓清波半日闲',
    '烟水茫茫无处觅，数点飞红入渡头',
    '暮色苍茫舟未晚，疏星一点照青萍'
  ];

  function mulberry32(a) {
    let seed = a >>> 0;
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function todayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function buildRockShape(rock) {
    const rand = mulberry32(rock.seed || 7);
    const pts = [];
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rad = rock.r * (0.84 + rand() * 0.24);
      pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }
    return pts;
  }

  function buildKoi(def, index) {
    const x = def.x;
    const y = def.y;
    const ang = def.angle || 0;
    const size = def.size || 13.5;
    const variant = typeof def.variant === 'number' ? def.variant : index % KOI_STYLES.length;
    const segs = [];
    const segLen = size * 0.52;
    for (let s = 0; s < 9; s++) {
      segs.push({
        x: x - Math.cos(ang) * s * segLen,
        y: y - Math.sin(ang) * s * segLen
      });
    }
    const baseSpeed = 28 + (index % 3) * 5 + (index % 2) * 2;
    return {
      x,
      y,
      vx: Math.cos(ang) * baseSpeed,
      vy: Math.sin(ang) * baseSpeed,
      angle: ang,
      targetAngle: ang,
      angVel: 0,
      speed: baseSpeed,
      baseSpeed,
      size,
      variant,
      style: KOI_STYLES[variant % KOI_STYLES.length],
      phase: index * 1.37,
      turnTimer: 2.2 + (index % 4) * 0.8,
      avoidHoldTimer: 0,
      startleTimer: 0,
      boatHitCooldown: 0,
      petalHitCooldown: 0,
      segs
    };
  }

  function findOpenSpot(rand, occupied, minWall, minDistFn) {
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = Math.round(minWall + rand() * (WORLD_W - minWall * 2));
      const y = Math.round(minWall + rand() * (WORLD_H - minWall * 2));
      let ok = true;
      for (let i = 0; i < occupied.length; i++) {
        const obj = occupied[i];
        const minD = minDistFn ? minDistFn(obj) : (obj.r || 24) + 46;
        if (Math.hypot(x - obj.x, y - obj.y) < minD) {
          ok = false;
          break;
        }
      }
      if (ok) return { x, y };
    }
    return {
      x: Math.round(WORLD_W * (0.25 + rand() * 0.5)),
      y: Math.round(WORLD_H * (0.25 + rand() * 0.5))
    };
  }

  function generateProceduralLevel(seedValue, meta) {
    const rand = mulberry32(seedValue);
    const leftStart = rand() > 0.25;
    const startY = Math.round(130 + rand() * (WORLD_H - 260));
    const harborY = Math.round(125 + rand() * (WORLD_H - 250));
    const start = {
      x: leftStart ? Math.round(98 + rand() * 44) : Math.round(WORLD_W - 142 + rand() * 44),
      y: startY,
      angle: leftStart ? 0 : Math.PI
    };
    const harbor = {
      x: leftStart ? Math.round(WORLD_W - 125 + rand() * 30) : Math.round(95 + rand() * 30),
      y: harborY,
      r: 38
    };

    const occupied = [
      { x: start.x, y: start.y, r: 78 },
      { x: harbor.x, y: harbor.y, r: 82 }
    ];

    // 3-5 well-spaced rocks
    const rockCount = 3 + Math.floor(rand() * 3);
    const rocks = [];
    for (let i = 0; i < rockCount; i++) {
      const r = Math.round(30 + rand() * 18);
      const pos = findOpenSpot(rand, occupied, 75, (obj) => obj.r + r + 58);
      const rock = { x: pos.x, y: pos.y, r, seed: Math.floor(rand() * 9999) + 1 };
      rocks.push(rock);
      occupied.push({ x: rock.x, y: rock.y, r: rock.r });
    }

    // 4-5 well-spaced petals
    const petalCount = 4 + Math.floor(rand() * 2);
    const petals = [];
    const petalOcc = occupied.slice();
    for (let i = 0; i < petalCount; i++) {
      const pos = findOpenSpot(rand, petalOcc, 82, (obj) => (obj.r || 24) + 52);
      petals.push({ x: pos.x, y: pos.y });
      petalOcc.push({ x: pos.x, y: pos.y, r: 44 });
    }

    // 2-4 lotuses
    const lotusCount = 2 + Math.floor(rand() * 3);
    const lotuses = [];
    for (let i = 0; i < lotusCount; i++) {
      const r = Math.round(22 + rand() * 10);
      const pos = findOpenSpot(rand, petalOcc, 72, (obj) => (obj.r || 24) + r + 32);
      lotuses.push({
        x: pos.x,
        y: pos.y,
        r,
        angle: Number((rand() * Math.PI * 2).toFixed(2)),
        movable: rand() > 0.35
      });
    }

    // 2-3 koi
    const koiCount = 2 + Math.floor(rand() * 2);
    const koi = [];
    for (let i = 0; i < koiCount; i++) {
      const pos = findOpenSpot(rand, occupied, 95, (obj) => obj.r + 45);
      koi.push({
        x: pos.x,
        y: pos.y,
        angle: Number((rand() * Math.PI * 2).toFixed(2)),
        size: Number((13 + rand() * 2.2).toFixed(1)),
        variant: Math.floor(rand() * KOI_STYLES.length)
      });
    }

    // Optional 1 current or vortex
    const currents = [];
    const vortices = [];
    const featureRoll = rand();
    if (featureRoll < 0.4) {
      const dir = leftStart ? 1 : -1;
      currents.push({
        x: Math.round(220 + rand() * 140),
        y: Math.round(130 + rand() * 180),
        w: Math.round(280 + rand() * 110),
        h: Math.round(125 + rand() * 35),
        vx: dir * Math.round(30 + rand() * 12),
        vy: Math.round((rand() - 0.5) * 14)
      });
    } else if (featureRoll < 0.78) {
      vortices.push({
        x: Math.round(WORLD_W * 0.5 + (rand() - 0.5) * 110),
        y: Math.round(WORLD_H * 0.5 + (rand() - 0.5) * 80),
        r: Math.round(160 + rand() * 45),
        swirl: Math.round((rand() > 0.5 ? 1 : -1) * (36 + rand() * 14)),
        pull: 7
      });
    }

    const par = 7 + Math.min(2, Math.floor((rockCount + petalCount - 7) * 0.65));
    const scaleMode = SCALE_MODES[Math.floor(rand() * SCALE_MODES.length)];
    const defaultTheme = THEME_IDS[Math.floor(rand() * THEME_IDS.length)];
    const defaultWeather = WEATHER_IDS[Math.floor(rand() * WEATHER_IDS.length)];
    const poem = DAILY_POEMS[Math.floor(rand() * DAILY_POEMS.length)];

    return {
      id: meta.id,
      shortName: meta.shortName,
      name: meta.name,
      zen: false,
      dailyDate: meta.dailyDate || null,
      par,
      scaleMode,
      defaultTheme,
      defaultWeather,
      hint: '轻点激波、长按蓄力，拾尽落花泊入渡口',
      poem,
      sealText: meta.sealText,
      start,
      harbor,
      petals,
      rocks,
      lotuses,
      currents,
      vortices,
      koi
    };
  }

  function generateDailyLevel(dateStr) {
    const dStr = dateStr || todayDateStr();
    const seed = hashString('ink-ripple-daily:' + dStr);
    return generateProceduralLevel(seed, {
      id: 'daily',
      shortName: '每日一卷',
      name: '每日一卷 · ' + dStr,
      dailyDate: dStr,
      sealText: '日新'
    });
  }

  function generateRandomLevel(seed) {
    const s =
      typeof seed === 'number' && Number.isFinite(seed)
        ? Math.floor(seed)
        : typeof seed === 'string' && seed.length > 0
          ? hashString(seed)
          : Math.floor(Math.random() * 0xffffffff);
    return generateProceduralLevel(s, {
      id: 'random',
      shortName: '随缘一卷',
      name: '随缘一卷',
      sealText: '随缘'
    });
  }

  function createEndlessLevelDef() {
    return {
      id: 'endless',
      shortName: '无尽寻花',
      name: '无尽寻花',
      endless: true,
      zen: false,
      par: 0,
      scaleMode: 'yu',
      defaultTheme: 'paper',
      defaultWeather: 'calm',
      hint: '限时拾花续时，连击增倍！留心金莲现世',
      poem: '落英无限春江阔，一叶轻舟不夜行',
      sealText: '无尽',
      start: { x: 480, y: 280, angle: 0 },
      harbor: null,
      petals: [
        { x: 245, y: 175 },
        { x: 715, y: 185 },
        { x: 270, y: 405 },
        { x: 695, y: 395 },
        { x: 480, y: 120 }
      ],
      rocks: [
        { x: 185, y: 285, r: 36, seed: 307 },
        { x: 775, y: 285, r: 36, seed: 313 },
        { x: 480, y: 455, r: 34, seed: 331 }
      ],
      lotuses: [
        { x: 115, y: 105, r: 28, angle: 0.4, movable: false },
        { x: 845, y: 110, r: 28, angle: 2.1, movable: false },
        { x: 350, y: 250, r: 24, angle: 1.5, movable: true },
        { x: 610, y: 310, r: 24, angle: 3.4, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 320, y: 165, angle: 0.4, size: 14, variant: 1 },
        { x: 635, y: 215, angle: 2.6, size: 14.5, variant: 2 },
        { x: 485, y: 365, angle: -0.7, size: 13.5, variant: 3 }
      ]
    };
  }

  function createAmbientPetals(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: 7 + Math.random() * 11,
        vy: 3 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        size: 3 + Math.random() * 3.2,
        alpha: 0.24 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        tint: i % 3 === 0 ? 'blush' : 'cinnabar'
      });
    }
    return arr;
  }

  function createRainDrops(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * (WORLD_W + 120) - 60,
        y: Math.random() * WORLD_H,
        len: 10 + Math.random() * 14,
        speed: 360 + Math.random() * 180,
        alpha: 0.16 + Math.random() * 0.22
      });
    }
    return arr;
  }

  function createWindStreaks(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        len: 44 + Math.random() * 70,
        speed: 135 + Math.random() * 90,
        life: Math.random(),
        alpha: 0.12 + Math.random() * 0.16,
        wave: Math.random() * Math.PI * 2
      });
    }
    return arr;
  }

  function createSnowFlakes(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1.4 + Math.random() * 2.6,
        speedY: 18 + Math.random() * 28,
        driftX: (Math.random() - 0.5) * 14,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.9 + Math.random() * 1.1,
        alpha: 0.35 + Math.random() * 0.45
      });
    }
    return arr;
  }

  function createMistBands(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * WORLD_W,
        y: 55 + (i / Math.max(1, count - 1)) * (WORLD_H - 110) + (Math.random() - 0.5) * 40,
        rx: 190 + Math.random() * 170,
        ry: 46 + Math.random() * 44,
        speed: 10 + Math.random() * 12,
        alpha: 0.08 + Math.random() * 0.09,
        phase: Math.random() * Math.PI * 2
      });
    }
    return arr;
  }

  function createWeatherMix(active) {
    const mix = { calm: 0, rain: 0, wind: 0, snow: 0, petals: 0, mist: 0 };
    if (WEATHER_IDS.indexOf(active) !== -1) {
      mix[active] = 1;
    } else {
      mix.calm = 1;
    }
    return mix;
  }

  function randomWeatherDuration() {
    return 18 + Math.random() * 7;
  }

  function pickRandomWeather(exclude) {
    const pool = exclude ? WEATHER_IDS.filter((w) => w !== exclude) : WEATHER_IDS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function setWeather(state, weather) {
    const w = WEATHER_IDS.indexOf(weather) !== -1 ? weather : 'calm';
    state.weather = w;
    state.weatherTimer = randomWeatherDuration();
    if (state.stats && Array.isArray(state.stats.weatherSeen)) {
      if (state.stats.weatherSeen.indexOf(w) === -1) {
        state.stats.weatherSeen.push(w);
      }
    }
    if (w === 'rain' && state.rainRippleTimer <= 0) {
      state.rainRippleTimer = 0.22;
    }
    if (w === 'snow' && state.snowRippleTimer <= 0) {
      state.snowRippleTimer = 0.55;
    }
    return state;
  }

  function createLevelState(levelDef, weatherOverride) {
    const def = levelDef;
    const rocks = (def.rocks || []).map((r) => ({
      ...r,
      shape: buildRockShape(r)
    }));

    const echoStones = (def.echoStones || []).map((es, idx) => ({
      x: es.x,
      y: es.y,
      r: es.r || 24,
      cooldown: 0,
      pulse: 0,
      phase: idx * 1.7
    }));

    const lanterns = (def.lanterns || []).map((lt, idx) => ({
      id: lt.id || ('lantern-' + idx),
      x: lt.x,
      y: lt.y,
      r: lt.r || 20,
      gateId: lt.gateId || null,
      lit: !!lt.lit,
      glow: lt.lit ? 1 : 0,
      phase: idx * 1.3
    }));

    const chimes = (def.chimes || []).map((ch, idx) => ({
      id: ch.id || ('chime-' + idx),
      order: ch.order || (idx + 1),
      label: ch.label || String(idx + 1),
      x: ch.x,
      y: ch.y,
      r: ch.r || 22,
      gateId: ch.gateId || null,
      struck: false,
      pulse: 0,
      wrongPulse: 0,
      cooldown: 0,
      phase: idx * 1.1
    }));

    const fragment = def.fragment
      ? {
          id: def.fragment.id,
          x: def.fragment.x,
          y: def.fragment.y,
          title: def.fragment.title || '残页诗笺',
          verse: def.fragment.verse || '',
          collected: false,
          phase: 0
        }
      : null;

    const gates = (def.gates || []).map((gt, idx) => ({
      id: gt.id || ('gate-' + idx),
      x1: gt.x1,
      y1: gt.y1,
      x2: gt.x2,
      y2: gt.y2,
      open: !!gt.open,
      openAnim: gt.open ? 1 : 0
    }));

    const lotuses = (def.lotuses || []).map((l, idx) => ({
      ...l,
      ox: l.x,
      oy: l.y,
      vx: 0,
      vy: 0,
      movable: !!l.movable,
      sway: idx * 1.1
    }));

    const petals = (def.petals || []).map((p, i) => ({
      x: p.x,
      y: p.y,
      ox: p.x,
      oy: p.y,
      vx: 0,
      vy: 0,
      collected: false,
      golden: !!p.golden,
      phase: i * 1.4,
      bumpCooldown: 0
    }));

    const koi = (def.koi || []).map((k, i) => buildKoi(k, i));

    const streamParticles = [];
    (def.currents || []).forEach((cur) => {
      for (let i = 0; i < 16; i++) {
        streamParticles.push({
          cur,
          x: cur.x + Math.random() * cur.w,
          y: cur.y + Math.random() * cur.h,
          life: Math.random(),
          len: 18 + Math.random() * 24
        });
      }
    });

    const initialWeather =
      !weatherOverride || weatherOverride === 'random'
        ? pickRandomWeather(null)
        : WEATHER_IDS.indexOf(weatherOverride) !== -1
          ? weatherOverride
          : 'calm';

    const baseWindAngle = 0.22;
    const isEndless = !!def.endless;
    const state = {
      def,
      zen: !!def.zen,
      endless: isEndless,
      endlessData: isEndless
        ? {
            score: 0,
            combo: 0,
            maxCombo: 0,
            comboTimer: 0,
            timeLeft: 60,
            collectedTotal: 0,
            goldenCount: 0,
            ended: false,
            pendingRespawns: []
          }
        : null,
      weather: initialWeather,
      weatherMix: createWeatherMix(initialWeather),
      autoWeather: true,
      weatherTimer: randomWeatherDuration(),
      wind: {
        vx: 0,
        vy: 0,
        angle: baseWindAngle,
        baseAngle: baseWindAngle,
        strength: 0,
        phase: 0
      },
      boat: def.start
        ? {
            x: def.start.x,
            y: def.start.y,
            vx: 0,
            vy: 0,
            angle: def.start.angle || 0,
            r: 16,
            wake: [],
            wakeTimer: 0,
            fullTrail: [{ x: def.start.x, y: def.start.y }],
            lastRippleId: 0
          }
        : null,
      twinBoat: def.twinStart
        ? {
            x: def.twinStart.x,
            y: def.twinStart.y,
            vx: 0,
            vy: 0,
            angle: def.twinStart.angle || 0,
            r: 16,
            isTwin: true,
            wake: [],
            wakeTimer: 0,
            fullTrail: [{ x: def.twinStart.x, y: def.twinStart.y }],
            lastRippleId: 0
          }
        : null,
      rocks,
      echoStones,
      lanterns,
      chimes,
      fragment,
      gates,
      lotuses,
      petals,
      koi,
      ripples: [],
      particles: [],
      floatingTexts: [],
      petalGuides: [],
      rockSplashes: [],
      chargeMotes: [],
      butterflies: [],
      bonusLotus: null,
      eventTimer: 11 + Math.random() * 6,
      shake: 0,
      streamParticles,
      rainDrops: createRainDrops(56),
      windStreaks: createWindStreaks(20),
      snowFlakes: createSnowFlakes(64),
      mistBands: createMistBands(7),
      ambientPetals: createAmbientPetals(38),
      rippleCount: 0,
      collectedCount: 0,
      won: false,
      charge: null,
      clock: 0,
      harborWarnCooldown: 0,
      rainRippleTimer: 0.22,
      snowRippleTimer: 0.55,
      nextRippleId: 1,
      stats: {
        koiBoatHits: 0,
        lastKoiHitTime: -99,
        singleRipplePetals: 0,
        activeRippleId: 0,
        maxSingleRipplePetals: 0,
        weatherSeen: [initialWeather],
        usedHeavyCharge: false,
        totalClicks: 0
      }
    };

    if (initialWeather === 'wind') {
      state.wind.strength = 22;
      state.wind.vx = Math.cos(baseWindAngle) * 22;
      state.wind.vy = Math.sin(baseWindAngle) * 22;
    } else if (initialWeather === 'petals') {
      state.wind.strength = 12;
      state.wind.vx = Math.cos(baseWindAngle) * 12;
      state.wind.vy = Math.sin(baseWindAngle) * 12;
    }

    return state;
  }

  function createEndlessState(weatherOverride) {
    return createLevelState(createEndlessLevelDef(), weatherOverride);
  }

  function detectSurface(state, x, y) {
    for (let i = 0; i < state.rocks.length; i++) {
      const r = state.rocks[i];
      if (Math.hypot(x - r.x, y - r.y) <= r.r * 1.02) {
        return 'rock';
      }
    }
    for (let i = 0; i < state.lotuses.length; i++) {
      const l = state.lotuses[i];
      if (Math.hypot(x - l.x, y - l.y) <= l.r * 1.02) {
        return 'lotus';
      }
    }
    return 'water';
  }

  function spawnSplashParticles(state, x, y, count, color, speedMin, speedMax) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 1.5 + Math.random() * 2.3,
        alpha: 0.55 + Math.random() * 0.25,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.35,
        color
      });
    }
  }

  function spawnPetalGuide(state, x, y, golden) {
    let tx = x + (Math.random() - 0.5) * 40;
    let ty = Math.max(40, y - 130);
    if (state.def.harbor) {
      tx = state.def.harbor.x;
      ty = state.def.harbor.y;
    }
    const mx = (x + tx) * 0.5;
    const my = (y + ty) * 0.5;
    const dx = tx - x;
    const dy = ty - y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const curve = (Math.random() > 0.5 ? 1 : -1) * Math.min(85, len * 0.28 + 20);
    state.petalGuides.push({
      x,
      y,
      sx: x,
      sy: y,
      tx,
      ty,
      cx: mx + (-dy / len) * curve,
      cy: my + (dx / len) * curve,
      t: 0,
      speed: 1.25 + Math.random() * 0.25,
      golden: !!golden,
      color: golden ? '#e5b342' : '#d24d3b'
    });
  }

  function spawnPetalBurst(state, x, y, golden) {
    spawnRipple(state, x, y, {
      player: false,
      maxR: golden ? 150 : 118,
      speed: golden ? 185 : 160,
      alpha: 0.68,
      color: golden ? 'gold' : 'cinnabar'
    });
    for (let i = 0; i < (golden ? 20 : 14); i++) {
      const a = (i / (golden ? 20 : 14)) * Math.PI * 2 + Math.random() * 0.3;
      const sp = 28 + Math.random() * (golden ? 86 : 68);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 2.2 + Math.random() * 2.8,
        alpha: 0.88,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
        color: golden ? (i % 2 === 0 ? '#f0c451' : '#fff0b3') : i % 3 === 0 ? '#2b2f33' : '#c64030'
      });
    }
  }

  function spawnRipple(state, x, y, opts) {
    const o = opts || {};
    const isPlayer = o.player !== false;
    const isEcho = !!o.isEcho;
    const charge = isPlayer ? Math.max(0, Math.min(1, o.charge || 0)) : 0;
    const surface = isEcho ? 'echo' : detectSurface(state, x, y);

    const maxR =
      typeof o.maxR === 'number'
        ? o.maxR
        : isPlayer
          ? 210 + charge * 130
          : 72;
    const speed =
      typeof o.speed === 'number'
        ? o.speed
        : isPlayer
          ? 220 + charge * 70
          : 125;
    const alpha =
      typeof o.alpha === 'number'
        ? o.alpha
        : isPlayer
          ? 0.66 + charge * 0.24
          : 0.35;
    const impulseScale = typeof o.impulseScale === 'number' ? o.impulseScale : 1.0;
    const impulsePower = isPlayer ? (1.0 + charge * 1.1) * impulseScale : 0;
    const id = state.nextRippleId++;

    const ripple = {
      id,
      x,
      y,
      r: typeof o.startR === 'number' ? o.startR : 6,
      maxR,
      speed,
      alpha,
      color: o.color || (isEcho ? 'echo' : surface === 'lotus' && isPlayer ? 'lotus' : 'ink'),
      seed: Math.random() * 100,
      player: isPlayer,
      isEcho,
      charge,
      surface,
      impulsePower,
      impulseBudget: isPlayer ? 1.0 : 0,
      impulseBudgetTwin: isPlayer ? 1.0 : 0,
      rockHitSet: [],
      echoHitSet: [],
      chimeHitSet: []
    };

    state.ripples.push(ripple);

    if (isPlayer && !isEcho) {
      const moteCount = 6 + Math.round(charge * 10);
      const moteColor = surface === 'lotus' ? '#4f6d58' : '#25292d';
      spawnSplashParticles(state, x, y, moteCount, moteColor, 18, 36 + charge * 46);

      if (state.stats) {
        state.stats.totalClicks++;
        state.stats.activeRippleId = id;
        state.stats.singleRipplePetals = 0;
        if (charge >= 0.65) state.stats.usedHeavyCharge = true;
      }

      if (!state.zen && !state.won && !(state.endlessData && state.endlessData.ended)) {
        state.rippleCount++;
      }
    }

    return { surface, ripple };
  }

  function keepPetalInBounds(state, p) {
    const pad = 42;
    if (p.x < pad) {
      p.x = pad;
      p.vx = Math.abs(p.vx) * 0.5;
    } else if (p.x > WORLD_W - pad) {
      p.x = WORLD_W - pad;
      p.vx = -Math.abs(p.vx) * 0.5;
    }
    if (p.y < pad) {
      p.y = pad;
      p.vy = Math.abs(p.vy) * 0.5;
    } else if (p.y > WORLD_H - pad) {
      p.y = WORLD_H - pad;
      p.vy = -Math.abs(p.vy) * 0.5;
    }

    for (let i = 0; i < state.rocks.length; i++) {
      const rock = state.rocks[i];
      const dx = p.x - rock.x;
      const dy = p.y - rock.y;
      const dist = Math.hypot(dx, dy);
      const minDist = rock.r + 22;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const ny = dist > 0.001 ? dy / dist : 0;
        p.x = rock.x + nx * minDist;
        p.y = rock.y + ny * minDist;
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) {
          p.vx -= 1.4 * vn * nx;
          p.vy -= 1.4 * vn * ny;
        }
      }
    }
  }

  function respawnEndlessPetal(state) {
    const occupied = [];
    for (let i = 0; i < state.rocks.length; i++) {
      occupied.push({ x: state.rocks[i].x, y: state.rocks[i].y, r: state.rocks[i].r + 28 });
    }
    if (state.boat) {
      occupied.push({ x: state.boat.x, y: state.boat.y, r: 95 });
    }
    for (let i = 0; i < state.petals.length; i++) {
      const p = state.petals[i];
      if (!p.collected) occupied.push({ x: p.x, y: p.y, r: 46 });
    }
    const pos = findOpenSpot(Math.random, occupied, 66, (obj) => obj.r + 26);
    const golden = Math.random() < 0.18;
    state.petals.push({
      x: pos.x,
      y: pos.y,
      ox: pos.x,
      oy: pos.y,
      vx: 0,
      vy: 0,
      collected: false,
      golden,
      phase: Math.random() * Math.PI * 2,
      bumpCooldown: 0
    });
    spawnRipple(state, pos.x, pos.y, {
      player: false,
      startR: 4,
      maxR: golden ? 78 : 54,
      speed: 110,
      alpha: 0.45,
      color: golden ? 'gold' : 'cinnabar'
    });
  }

  function step(state, rawDt, callbacks) {
    const dt = Math.min(0.05, Math.max(0, rawDt || 0));
    if (dt === 0) return;

    const cb = callbacks || {};
    state.clock += dt;
    if (state.shake > 0.01) {
      state.shake *= Math.pow(0.8, dt * 60);
      if (state.shake < 0.05) state.shake = 0;
    }

    function pushFloatingText(x, y, text, color) {
      if (!state.floatingTexts) state.floatingTexts = [];
      state.floatingTexts.push({
        x,
        y,
        text,
        color: color || '#c64030',
        life: 0,
        maxLife: 1.15
      });
    }

    function openGateObj(gt) {
      if (!gt || gt.open) return;
      gt.open = true;
      const gx = (gt.x1 + gt.x2) * 0.5;
      const gy = (gt.y1 + gt.y2) * 0.5;
      for (let k = 0; k < 18; k++) {
        const frac = k / 17;
        spawnSplashParticles(
          state,
          gt.x1 + (gt.x2 - gt.x1) * frac,
          gt.y1 + (gt.y2 - gt.y1) * frac,
          2,
          '#3a5a58',
          16,
          56
        );
      }
      pushFloatingText(gx, gy - 14, '墨闸洞开', '#2e7d6b');
      if (cb.onGateOpen) cb.onGateOpen(gt);
    }

    function sendGateGuide(sx, sy, gt) {
      const gx = (gt.x1 + gt.x2) * 0.5;
      const gy = (gt.y1 + gt.y2) * 0.5;
      state.petalGuides.push({
        x: sx,
        y: sy,
        sx,
        sy,
        tx: gx,
        ty: gy,
        cx: (sx + gx) * 0.5,
        cy: (sy + gy) * 0.5 - 40,
        t: 0,
        speed: 1.5,
        golden: true,
        color: '#f0c451'
      });
    }

    function lightLantern(lt) {
      if (!lt || lt.lit) return;
      lt.lit = true;
      lt.glow = 1;
      spawnRipple(state, lt.x, lt.y, {
        player: false,
        maxR: 120,
        speed: 175,
        alpha: 0.72,
        color: 'gold'
      });
      spawnSplashParticles(state, lt.x, lt.y, 14, '#f0c451', 24, 72);
      pushFloatingText(lt.x, lt.y - 18, '石灯已明', '#d68a24');
      if (cb.onLanternLit) cb.onLanternLit(lt);

      if (lt.gateId && state.gates) {
        for (let gIdx = 0; gIdx < state.gates.length; gIdx++) {
          const gt = state.gates[gIdx];
          if (gt.id !== lt.gateId || gt.open) continue;
          sendGateGuide(lt.x, lt.y, gt);
          const allLit = (state.lanterns || []).every((item) => item.gateId !== gt.id || item.lit);
          if (allLit) openGateObj(gt);
        }
      }
    }

    function strikeChime(ch) {
      if (!ch || ch.struck || ch.cooldown > 0) return;
      const group = (state.chimes || []).filter((item) => item.gateId === ch.gateId);
      const struckCount = group.filter((item) => item.struck).length;
      const expectedOrder = struckCount + 1;

      if (ch.order === expectedOrder) {
        ch.struck = true;
        ch.pulse = 1.0;
        ch.cooldown = 0.4;
        spawnRipple(state, ch.x, ch.y, {
          player: false,
          maxR: 128,
          speed: 180,
          alpha: 0.76,
          color: 'gold'
        });
        spawnSplashParticles(state, ch.x, ch.y, 14, '#e5b342', 22, 68);
        pushFloatingText(ch.x, ch.y - ch.r - 10, ch.label + ' · 音准', '#c88c20');
        if (cb.onChimeStrike) cb.onChimeStrike(ch, true);

        const allStruck = group.every((item) => item.struck);
        if (ch.gateId && state.gates) {
          for (let gIdx = 0; gIdx < state.gates.length; gIdx++) {
            const gt = state.gates[gIdx];
            if (gt.id !== ch.gateId || gt.open) continue;
            sendGateGuide(ch.x, ch.y, gt);
            if (allStruck) openGateObj(gt);
          }
        }
      } else {
        // Wrong order resets this gate's chime sequence
        for (let k = 0; k < group.length; k++) {
          group[k].struck = false;
          group[k].wrongPulse = 1.0;
          group[k].cooldown = 0.55;
        }
        spawnRipple(state, ch.x, ch.y, {
          player: false,
          maxR: 88,
          speed: 145,
          alpha: 0.62,
          color: 'cinnabar'
        });
        pushFloatingText(ch.x, ch.y - ch.r - 10, '音序未合 · 重鸣', '#c24132');
        if (cb.onChimeStrike) cb.onChimeStrike(ch, false);
      }
    }

    // Update echo stones, lanterns, chimes, fragment, gates, and floating texts
    if (state.echoStones) {
      for (let i = 0; i < state.echoStones.length; i++) {
        const es = state.echoStones[i];
        if (es.cooldown > 0) es.cooldown = Math.max(0, es.cooldown - dt);
        if (es.pulse > 0) es.pulse = Math.max(0, es.pulse - dt * 1.8);
      }
    }
    if (state.lanterns) {
      for (let i = 0; i < state.lanterns.length; i++) {
        const lt = state.lanterns[i];
        lt.phase += dt * 2.4;
        if (lt.lit && lt.glow < 1) lt.glow = Math.min(1, lt.glow + dt * 2.5);
      }
    }
    if (state.chimes) {
      for (let i = 0; i < state.chimes.length; i++) {
        const ch = state.chimes[i];
        ch.phase += dt * 2.2;
        if (ch.cooldown > 0) ch.cooldown = Math.max(0, ch.cooldown - dt);
        if (ch.pulse > 0) ch.pulse = Math.max(0, ch.pulse - dt * 1.6);
        if (ch.wrongPulse > 0) ch.wrongPulse = Math.max(0, ch.wrongPulse - dt * 2.2);
      }
    }
    if (state.fragment && !state.fragment.collected) {
      state.fragment.phase += dt * 2.0;
    }
    if (state.gates) {
      for (let i = 0; i < state.gates.length; i++) {
        const gt = state.gates[i];
        if (gt.open && gt.openAnim < 1) {
          gt.openAnim = Math.min(1, gt.openAnim + dt * 1.35);
        }
      }
    }
    if (state.floatingTexts) {
      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.life += dt;
        ft.y -= dt * 26;
        if (ft.life >= ft.maxLife) state.floatingTexts.splice(i, 1);
      }
    }

    // --- 0.6 Random Creative Water Events (奇遇事件) ---
    if (!state.won && !(state.endlessData && state.endlessData.ended)) {
      if (state.bonusLotus) {
        const bl = state.bonusLotus;
        bl.phase += dt * 3.0;
        bl.life -= dt;
        if (bl.life <= 0) {
          state.bonusLotus = null;
        }
      }

      if (state.butterflies && state.butterflies.length) {
        for (let bi = state.butterflies.length - 1; bi >= 0; bi--) {
          const bf = state.butterflies[bi];
          bf.t += dt * bf.speed;
          bf.wingPhase += dt * 24;
          if (bf.t >= 1) {
            state.butterflies.splice(bi, 1);
          } else {
            const u = 1 - bf.t;
            bf.x = u * u * bf.sx + 2 * u * bf.t * bf.cx + bf.t * bf.t * bf.tx;
            bf.y = u * u * bf.sy + 2 * u * bf.t * bf.cy + bf.t * bf.t * bf.ty;
            bf.angle = Math.atan2(bf.ty - bf.sy, bf.tx - bf.sx);
          }
        }
      }

      if (typeof state.eventTimer === 'number') {
        state.eventTimer -= dt;
        if (state.eventTimer <= 0) {
          state.eventTimer = 13 + Math.random() * 7;
          const pool = ['rogueWave'];
          if (!state.bonusLotus && state.boat) pool.push('bonusLotus');
          if (state.koi && state.koi.length && state.petals.some((p) => !p.collected)) pool.push('koiGift');
          if (state.boat && (state.petals.some((p) => !p.collected) || state.def.harbor)) pool.push('inkButterfly');
          const evKind = pool[Math.floor(Math.random() * pool.length)];

          if (evKind === 'bonusLotus') {
            const occ = state.rocks.map((r) => ({ x: r.x, y: r.y, r: r.r + 30 }));
            if (state.boat) occ.push({ x: state.boat.x, y: state.boat.y, r: 90 });
            const pos = findOpenSpot(Math.random, occ, 80, (o) => o.r + 28);
            state.bonusLotus = { x: pos.x, y: pos.y, r: 18, life: 11, maxLife: 11, phase: 0 };
            spawnRipple(state, pos.x, pos.y, { player: false, maxR: 92, speed: 140, alpha: 0.55, color: 'gold' });
            pushFloatingText(pos.x, pos.y - 18, '奇遇 · 金莲浮波', '#d68a24');
            if (cb.onRandomEvent) cb.onRandomEvent('bonusLotus', state.bonusLotus);
          } else if (evKind === 'rogueWave') {
            const rx = 110 + Math.random() * (WORLD_W - 220);
            const ry = 95 + Math.random() * (WORLD_H - 190);
            spawnRipple(state, rx, ry, {
              player: true,
              isEcho: true,
              charge: 0.35,
              maxR: 165,
              speed: 185,
              alpha: 0.62,
              impulseScale: 0.62,
              color: 'echo'
            });
            pushFloatingText(rx, ry - 14, '奇遇 · 忽起微澜', '#3a8b87');
            if (cb.onRandomEvent) cb.onRandomEvent('rogueWave', { x: rx, y: ry });
          } else if (evKind === 'koiGift') {
            const targetPetal = state.petals.find((p) => !p.collected);
            const k = state.koi[Math.floor(Math.random() * state.koi.length)];
            if (targetPetal && k) {
              k.targetAngle = Math.atan2(targetPetal.y - k.y, targetPetal.x - k.x);
              k.speed = Math.min(130, k.baseSpeed + 55);
              k.avoidHoldTimer = 0.85;
              pushFloatingText(k.x, k.y - 16, '奇遇 · 锦鲤送花', '#c64030');
              if (cb.onRandomEvent) cb.onRandomEvent('koiGift', k);
            }
          } else if (evKind === 'inkButterfly') {
            const uncollected = state.petals.find((p) => !p.collected);
            const dest = uncollected || state.def.harbor;
            if (dest && state.boat) {
              state.butterflies.push({
                x: state.boat.x,
                y: state.boat.y,
                sx: state.boat.x,
                sy: state.boat.y,
                tx: dest.x,
                ty: dest.y,
                cx: (state.boat.x + dest.x) * 0.5 + (Math.random() - 0.5) * 90,
                cy: (state.boat.y + dest.y) * 0.5 - 55,
                t: 0,
                speed: 0.42,
                wingPhase: 0,
                angle: 0
              });
              if (cb.onRandomEvent) cb.onRandomEvent('inkButterfly', dest);
            }
          }
        }
      }
    }

    // --- 0. Endless Mode Timer & Respawns ---
    if (state.endless && state.endlessData && !state.endlessData.ended) {
      const ed = state.endlessData;
      ed.timeLeft -= dt;
      if (ed.comboTimer > 0) {
        ed.comboTimer -= dt;
        if (ed.comboTimer <= 0) {
          ed.comboTimer = 0;
          ed.combo = 0;
        }
      }
      for (let i = ed.pendingRespawns.length - 1; i >= 0; i--) {
        ed.pendingRespawns[i] -= dt;
        if (ed.pendingRespawns[i] <= 0) {
          ed.pendingRespawns.splice(i, 1);
          respawnEndlessPetal(state);
        }
      }
      if (ed.timeLeft <= 0) {
        ed.timeLeft = 0;
        ed.ended = true;
        if (cb.onEndlessEnd) cb.onEndlessEnd(ed);
      }
    }

    // --- 0.5 Auto-Cycling Weather Timer & Smooth Mix Interpolation ---
    if (state.autoWeather) {
      state.weatherTimer -= dt;
      if (state.weatherTimer <= 0) {
        const prevW = state.weather;
        const nextW = pickRandomWeather(prevW);
        setWeather(state, nextW);
        if (cb.onWeatherChange) cb.onWeatherChange(nextW, prevW);
      }
    }

    const mix = state.weatherMix;
    const rampRate = dt * 0.85;
    for (let i = 0; i < WEATHER_IDS.length; i++) {
      const id = WEATHER_IDS[i];
      const target = id === state.weather ? 1 : 0;
      const cur = mix[id] || 0;
      if (cur < target) mix[id] = Math.min(target, cur + rampRate);
      else if (cur > target) mix[id] = Math.max(target, cur - rampRate);
    }

    const rainMix = mix.rain || 0;
    const windMix = mix.wind || 0;
    const snowMix = mix.snow || 0;
    const petalsMix = mix.petals || 0;
    const mistMix = mix.mist || 0;

    // --- 0.8 Charge Ink-Gathering Motes ---
    if (state.charge) {
      const ch = state.charge;
      if (Math.random() < dt * (12 + (ch.power || 0) * 18)) {
        const a = Math.random() * Math.PI * 2;
        const dist = 28 + (ch.power || 0) * 28 + Math.random() * 14;
        const px = ch.x + Math.cos(a) * dist;
        const py = ch.y + Math.sin(a) * dist;
        state.chargeMotes.push({
          x: px,
          y: py,
          vx: -Math.cos(a) * (42 + (ch.power || 0) * 35),
          vy: -Math.sin(a) * (42 + (ch.power || 0) * 35),
          r: 1.4 + Math.random() * 2.0,
          alpha: 0.45 + (ch.power || 0) * 0.3,
          life: 0,
          maxLife: 0.48
        });
      }
    }
    for (let i = state.chargeMotes.length - 1; i >= 0; i--) {
      const m = state.chargeMotes[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.life >= m.maxLife) state.chargeMotes.splice(i, 1);
    }

    // --- 1. Live Weather Particle Pools ---
    if (rainMix > 0.01) {
      for (let i = 0; i < state.rainDrops.length; i++) {
        const d = state.rainDrops[i];
        d.x -= d.speed * 0.16 * dt;
        d.y += d.speed * dt;
        if (d.y > WORLD_H + 16 || d.x < -30) {
          d.x = Math.random() * (WORLD_W + 120);
          d.y = -14 - Math.random() * 40;
        }
      }
      if (state.weather === 'rain' || rainMix > 0.35) {
        state.rainRippleTimer -= dt;
        if (state.rainRippleTimer <= 0) {
          state.rainRippleTimer = (0.24 + Math.random() * 0.34) / Math.max(0.4, rainMix);
          const rx = 36 + Math.random() * (WORLD_W - 72);
          const ry = 36 + Math.random() * (WORLD_H - 72);
          spawnRipple(state, rx, ry, {
            player: false,
            startR: 3,
            maxR: 48,
            speed: 118,
            alpha: 0.32 * Math.max(0.35, rainMix),
            color: 'rain'
          });
          if (cb.onRainRipple && Math.random() < 0.45) {
            cb.onRainRipple(rx, ry);
          }
        }
      }
    }

    const breezeFactor = Math.max(windMix, petalsMix * 0.55);
    if (breezeFactor > 0.01) {
      state.wind.phase += dt * 0.48;
      const swayAmp = petalsMix > windMix ? 0.55 : 0.26;
      state.wind.angle = state.wind.baseAngle + Math.sin(state.wind.phase * 0.7) * swayAmp;
      const baseStrength = 20 + Math.sin(state.wind.phase) * 10 + Math.cos(state.wind.phase * 1.7) * 4;
      state.wind.strength = baseStrength * breezeFactor;
      state.wind.vx = Math.cos(state.wind.angle) * state.wind.strength;
      state.wind.vy = Math.sin(state.wind.angle) * state.wind.strength;
    } else {
      state.wind.strength = 0;
      state.wind.vx = 0;
      state.wind.vy = 0;
    }

    if (windMix > 0.01) {
      for (let i = 0; i < state.windStreaks.length; i++) {
        const s = state.windStreaks[i];
        s.x += Math.cos(state.wind.angle) * s.speed * dt;
        s.y += Math.sin(state.wind.angle) * s.speed * dt;
        s.life += dt * 0.65;
        if (s.life > 1 || s.x > WORLD_W + 80 || s.x < -80 || s.y > WORLD_H + 80 || s.y < -80) {
          s.x = -40 + Math.random() * (WORLD_W * 0.65);
          s.y = Math.random() * WORLD_H;
          s.life = 0;
        }
      }
    }

    if (snowMix > 0.01) {
      for (let i = 0; i < state.snowFlakes.length; i++) {
        const f = state.snowFlakes[i];
        f.swayPhase += dt * f.swayFreq;
        f.x += (f.driftX + Math.sin(f.swayPhase) * 14) * dt;
        f.y += f.speedY * dt;
        if (f.y > WORLD_H + 12) {
          f.y = -10;
          f.x = Math.random() * WORLD_W;
        }
        if (f.x < -12) f.x = WORLD_W + 10;
        else if (f.x > WORLD_W + 12) f.x = -10;
      }
      if (state.weather === 'snow' || snowMix > 0.4) {
        state.snowRippleTimer -= dt;
        if (state.snowRippleTimer <= 0) {
          state.snowRippleTimer = 0.7 + Math.random() * 0.8;
          const rx = 44 + Math.random() * (WORLD_W - 88);
          const ry = 44 + Math.random() * (WORLD_H - 88);
          spawnRipple(state, rx, ry, {
            player: false,
            startR: 2,
            maxR: 34,
            speed: 78,
            alpha: 0.24 * Math.max(0.35, snowMix),
            color: 'snow'
          });
        }
      }
    }

    if (mistMix > 0.01) {
      for (let i = 0; i < state.mistBands.length; i++) {
        const m = state.mistBands[i];
        m.phase += dt * 0.35;
        m.x += m.speed * dt;
        if (m.x - m.rx > WORLD_W + 60) {
          m.x = -m.rx - 40;
        }
      }
    }

    // --- 2. Ripples Expansion, Radial Forces & Rock-Edge Foam ---
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      const prevR = rp.r;
      rp.r += rp.speed * dt;
      const progress = Math.min(1, rp.r / rp.maxR);

      if (rp.player && !state.won && !(state.endlessData && state.endlessData.ended)) {
        const pushBoats = [
          { b: state.boat, key: 'impulseBudget' },
          { b: state.twinBoat, key: 'impulseBudgetTwin' }
        ];
        for (let bi = 0; bi < pushBoats.length; bi++) {
          const tb = pushBoats[bi].b;
          const bKey = pushBoats[bi].key;
          if (!tb || rp[bKey] <= 0) continue;
          const dx = tb.x - rp.x;
          const dy = tb.y - rp.y;
          const dist = Math.hypot(dx, dy);
          const band = 34 + rp.charge * 14;

          if (Math.abs(dist - rp.r) < band || (prevR <= dist && rp.r >= dist)) {
            const proximity = Math.max(0, 1 - Math.abs(dist - rp.r) / band);
            const distFalloff = Math.max(0.3, 1 - (dist / rp.maxR) * 0.7);
            const share = Math.min(rp[bKey], dt * 9.0 * (0.42 + proximity * 0.58));
            rp[bKey] -= share;

            let nx = Math.cos(tb.angle);
            let ny = Math.sin(tb.angle);
            if (dist > 4) {
              nx = dx / dist;
              ny = dy / dist;
            }
            const pushPower = 185 * rp.impulsePower * distFalloff;
            tb.vx += nx * pushPower * share;
            tb.vy += ny * pushPower * share;
            tb.lastRippleId = rp.id;
          }
        }
      }

      // Rock-edge foam burst when player ripple crest sweeps a rock rim
      if (rp.player && rp.rockHitSet) {
        for (let rIdx = 0; rIdx < state.rocks.length; rIdx++) {
          if (rp.rockHitSet.indexOf(rIdx) !== -1) continue;
          const rock = state.rocks[rIdx];
          const dx = rock.x - rp.x;
          const dy = rock.y - rp.y;
          const dist = Math.hypot(dx, dy);
          if (dist > rock.r && Math.abs(rp.r - (dist - rock.r)) < 16) {
            rp.rockHitSet.push(rIdx);
            const nx = -dx / dist;
            const ny = -dy / dist;
            state.rockSplashes.push({
              x: rock.x + nx * (rock.r * 0.96),
              y: rock.y + ny * (rock.r * 0.96),
              r: 6 + rp.charge * 8,
              alpha: 0.45 * (1 - progress * 0.5),
              life: 0,
              maxLife: 0.55
            });
          }
        }
      }

      // Echo stone resonance: non-echo player ripple triggers secondary jade echo ripple
      if (rp.player && !rp.isEcho && state.echoStones && state.echoStones.length) {
        for (let eIdx = 0; eIdx < state.echoStones.length; eIdx++) {
          if (rp.echoHitSet && rp.echoHitSet.indexOf(eIdx) !== -1) continue;
          const es = state.echoStones[eIdx];
          const dx = es.x - rp.x;
          const dy = es.y - rp.y;
          const dist = Math.hypot(dx, dy);
          if (es.cooldown <= 0 && (Math.abs(rp.r - (dist - es.r)) < 18 || (prevR <= dist && rp.r >= dist))) {
            if (rp.echoHitSet) rp.echoHitSet.push(eIdx);
            es.cooldown = 0.65;
            es.pulse = 1.0;
            spawnRipple(state, es.x, es.y, {
              player: true,
              isEcho: true,
              charge: rp.charge * 0.8,
              maxR: 185 + rp.charge * 80,
              speed: 215,
              alpha: 0.72,
              impulseScale: 0.85,
              color: 'echo'
            });
            spawnSplashParticles(state, es.x, es.y, 10, '#4ca6a2', 20, 62);
            pushFloatingText(es.x, es.y - es.r - 8, '玉石回声', '#3a8b87');
            if (cb.onEchoResonate) cb.onEchoResonate(es.x, es.y, rp.charge);
          }
        }
      }

      // Lantern lighting by player or echo ripple
      if (rp.player && state.lanterns && state.lanterns.length) {
        for (let ltIdx = 0; ltIdx < state.lanterns.length; ltIdx++) {
          const lt = state.lanterns[ltIdx];
          if (lt.lit) continue;
          const dist = Math.hypot(lt.x - rp.x, lt.y - rp.y);
          if (Math.abs(dist - rp.r) < lt.r + 14 || (prevR <= dist && rp.r >= dist)) {
            lightLantern(lt);
          }
        }
      }

      // Bronze Pentatonic Chimes struck by player or echo ripple
      if (rp.player && state.chimes && state.chimes.length) {
        for (let cIdx = 0; cIdx < state.chimes.length; cIdx++) {
          if (rp.chimeHitSet && rp.chimeHitSet.indexOf(cIdx) !== -1) continue;
          const ch = state.chimes[cIdx];
          if (ch.struck || ch.cooldown > 0) continue;
          const dist = Math.hypot(ch.x - rp.x, ch.y - rp.y);
          if (Math.abs(dist - rp.r) < ch.r + 12 || (prevR <= dist && rp.r >= dist)) {
            if (rp.chimeHitSet) rp.chimeHitSet.push(cIdx);
            strikeChime(ch);
          }
        }
      }

      for (let j = 0; j < state.lotuses.length; j++) {
        const l = state.lotuses[j];
        const dx = l.x - rp.x;
        const dy = l.y - rp.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && Math.abs(dist - rp.r) < 20) {
          const mult = l.movable ? 105 : 28;
          const power = rp.player ? rp.impulsePower : 0.25;
          const f = (1 - progress) * mult * power * dt;
          l.vx += (dx / dist) * f;
          l.vy += (dy / dist) * f;
        }
      }

      if (rp.player) {
        for (let j = 0; j < state.petals.length; j++) {
          const p = state.petals[j];
          if (p.collected) continue;
          const dx = p.x - rp.x;
          const dy = p.y - rp.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6 && Math.abs(dist - rp.r) < 22) {
            const f = (1 - progress) * 45 * rp.impulsePower * dt;
            p.vx += (dx / dist) * f;
            p.vy += (dy / dist) * f;
          }
        }
      }

      if (rp.player && state.koi.length) {
        for (let j = 0; j < state.koi.length; j++) {
          const k = state.koi[j];
          const dx = k.x - rp.x;
          const dy = k.y - rp.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 4 && Math.abs(dist - rp.r) < 28) {
            const away = Math.atan2(dy, dx);
            if (rp.charge >= 0.35 || dist < 95) {
              k.targetAngle = away + (Math.random() - 0.5) * 0.3;
              k.speed = Math.min(135, k.baseSpeed + (0.55 + rp.charge * 0.65) * 78);
              k.startleTimer = 1.2 + rp.charge * 0.6;
              k.avoidHoldTimer = 0.65;
            } else if (dist >= 95 && dist <= 230) {
              const toward = Math.atan2(-dy, -dx);
              k.targetAngle = toward + (Math.random() - 0.5) * 0.25;
              k.speed = Math.max(k.speed, k.baseSpeed + 16);
              k.avoidHoldTimer = Math.max(k.avoidHoldTimer || 0, 0.45);
            }
          }
        }
      }

      if (rp.r >= rp.maxR) {
        state.ripples.splice(i, 1);
      }
    }

    for (let i = state.rockSplashes.length - 1; i >= 0; i--) {
      const rs = state.rockSplashes[i];
      rs.life += dt;
      rs.r += dt * 26;
      if (rs.life >= rs.maxLife) state.rockSplashes.splice(i, 1);
    }

    // --- 3. Lotuses Update ---
    for (let i = 0; i < state.lotuses.length; i++) {
      const l = state.lotuses[i];
      l.sway += dt * 1.1;

      if (breezeFactor > 0.01) {
        const wScale = l.movable ? 0.38 : 0.08;
        l.vx += state.wind.vx * wScale * dt;
        l.vy += state.wind.vy * wScale * dt;
      }

      if (rainMix > 0.01) {
        l.vx += Math.sin(state.clock * 5.2 + i * 2.1) * 4.5 * rainMix * dt;
        l.vy += Math.cos(state.clock * 4.7 + i * 1.7) * 4.5 * rainMix * dt;
      }

      if (!l.movable) {
        l.vx += (l.ox - l.x) * 3.8 * dt;
        l.vy += (l.oy - l.y) * 3.8 * dt;
        l.vx *= Math.pow(0.92, dt * 60);
        l.vy *= Math.pow(0.92, dt * 60);
      } else {
        const lDrag = Math.pow(0.96 - snowMix * 0.012, dt * 60);
        l.vx *= lDrag;
        l.vy *= lDrag;
      }

      l.x += l.vx * dt;
      l.y += l.vy * dt;

      if (l.movable) {
        const pad = l.r + 16;
        if (l.x < pad) { l.x = pad; l.vx = Math.abs(l.vx) * 0.5; }
        else if (l.x > WORLD_W - pad) { l.x = WORLD_W - pad; l.vx = -Math.abs(l.vx) * 0.5; }
        if (l.y < pad) { l.y = pad; l.vy = Math.abs(l.vy) * 0.5; }
        else if (l.y > WORLD_H - pad) { l.y = WORLD_H - pad; l.vy = -Math.abs(l.vy) * 0.5; }

        for (let rIdx = 0; rIdx < state.rocks.length; rIdx++) {
          const rock = state.rocks[rIdx];
          const dx = l.x - rock.x;
          const dy = l.y - rock.y;
          const dist = Math.hypot(dx, dy);
          const minDist = l.r + rock.r * 0.92;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            l.x = rock.x + nx * minDist;
            l.y = rock.y + ny * minDist;
            const vn = l.vx * nx + l.vy * ny;
            if (vn < 0) {
              l.vx -= 1.4 * vn * nx;
              l.vy -= 1.4 * vn * ny;
            }
          }
        }
      }
    }

    // --- 4. Petals Update ---
    for (let i = 0; i < state.petals.length; i++) {
      const p = state.petals[i];
      if (p.collected) continue;
      if (p.bumpCooldown > 0) p.bumpCooldown -= dt;
      p.phase += dt * 1.8;

      if (breezeFactor > 0.01) {
        p.vx += state.wind.vx * 0.32 * dt;
        p.vy += state.wind.vy * 0.32 * dt;
      }

      if (mistMix > 0.01) {
        p.vx += Math.cos(state.clock * 0.4 + i) * 5.0 * mistMix * dt;
        p.vy += Math.sin(state.clock * 0.35 + i) * 3.5 * mistMix * dt;
      }

      for (let c = 0; c < (state.def.currents || []).length; c++) {
        const cur = state.def.currents[c];
        if (p.x >= cur.x && p.x <= cur.x + cur.w && p.y >= cur.y && p.y <= cur.y + cur.h) {
          p.vx += cur.vx * 0.14 * dt;
          p.vy += cur.vy * 0.14 * dt;
        }
      }

      p.x += (p.vx + Math.cos(p.phase) * 3.2) * dt;
      p.y += (p.vy + Math.sin(p.phase * 1.2) * 2.8) * dt;

      const pDrag = Math.pow(0.955 - snowMix * 0.01, dt * 60);
      p.vx *= pDrag;
      p.vy *= pDrag;

      keepPetalInBounds(state, p);
    }

    // --- 4.5 Petal-to-Harbor Light Guides ---
    for (let i = state.petalGuides.length - 1; i >= 0; i--) {
      const g = state.petalGuides[i];
      g.t += g.speed * dt;
      if (g.t >= 1) {
        state.petalGuides.splice(i, 1);
      } else {
        const u = 1 - g.t;
        g.x = u * u * g.sx + 2 * u * g.t * g.cx + g.t * g.t * g.tx;
        g.y = u * u * g.sy + 2 * u * g.t * g.cy + g.t * g.t * g.ty;
      }
    }

    // --- 5. Boat Physics (primary + optional twinBoat) ---
    const activeBoats = [];
    if (state.boat) activeBoats.push(state.boat);
    if (state.twinBoat) activeBoats.push(state.twinBoat);

    if (activeBoats.length > 0) {
      if (state.harborWarnCooldown > 0) state.harborWarnCooldown -= dt;
      const freezeBoat = state.won || (state.endlessData && state.endlessData.ended);

      for (let bIdx = 0; bIdx < activeBoats.length; bIdx++) {
        const b = activeBoats[bIdx];
        if (!freezeBoat) {
        for (let c = 0; c < (state.def.currents || []).length; c++) {
          const cur = state.def.currents[c];
          if (b.x >= cur.x && b.x <= cur.x + cur.w && b.y >= cur.y && b.y <= cur.y + cur.h) {
            b.vx += cur.vx * dt;
            b.vy += cur.vy * dt;
          }
        }

        for (let vIdx = 0; vIdx < (state.def.vortices || []).length; vIdx++) {
          const v = state.def.vortices[vIdx];
          const dx = b.x - v.x;
          const dy = b.y - v.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8 && dist < v.r) {
            const t = 1 - dist / v.r;
            const tx = -dy / dist;
            const ty = dx / dist;
            b.vx += tx * v.swirl * t * dt;
            b.vy += ty * v.swirl * t * dt;
            if (dist > 48) {
              b.vx -= (dx / dist) * v.pull * t * dt;
              b.vy -= (dy / dist) * v.pull * t * dt;
            }
          }
        }

        if (breezeFactor > 0.01) {
          b.vx += state.wind.vx * 0.52 * dt;
          b.vy += state.wind.vy * 0.52 * dt;
        }

        if (mistMix > 0.01) {
          b.vx += (7.5 + Math.sin(state.clock * 0.35) * 4.5) * mistMix * dt;
          b.vy += Math.cos(state.clock * 0.28) * 3.8 * mistMix * dt;
        }

        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 310) {
          b.vx = (b.vx / spd) * 310;
          b.vy = (b.vy / spd) * 310;
        }

        const dragBase = 0.985 - snowMix * 0.015;
        const drag = Math.pow(dragBase, dt * 60);
        b.vx *= drag;
        b.vy *= drag;

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Sample fullTrail every ~10px (capped at 1200 points)
        const lastPt = b.fullTrail[b.fullTrail.length - 1];
        if (!lastPt || Math.hypot(b.x - lastPt.x, b.y - lastPt.y) >= 10) {
          b.fullTrail.push({ x: b.x, y: b.y });
          if (b.fullTrail.length > 1200) b.fullTrail.shift();
        }

        if (spd > 5) {
          const targetAng = Math.atan2(b.vy, b.vx);
          const diff = normalizeAngle(targetAng - b.angle);
          b.angle += diff * Math.min(1, dt * 7.5);
        }

        const pad = 22;
        if (b.x < pad) {
          b.x = pad;
          b.vx = Math.abs(b.vx) * 0.62;
          spawnRipple(state, b.x - 6, b.y, { player: false, maxR: 55, alpha: 0.35 });
        } else if (b.x > WORLD_W - pad) {
          b.x = WORLD_W - pad;
          b.vx = -Math.abs(b.vx) * 0.62;
          spawnRipple(state, b.x + 6, b.y, { player: false, maxR: 55, alpha: 0.35 });
        }
        if (b.y < pad) {
          b.y = pad;
          b.vy = Math.abs(b.vy) * 0.62;
          spawnRipple(state, b.x, b.y - 6, { player: false, maxR: 55, alpha: 0.35 });
        } else if (b.y > WORLD_H - pad) {
          b.y = WORLD_H - pad;
          b.vy = -Math.abs(b.vy) * 0.62;
          spawnRipple(state, b.x, b.y + 6, { player: false, maxR: 55, alpha: 0.35 });
        }

        for (let rIdx = 0; rIdx < state.rocks.length; rIdx++) {
          const rock = state.rocks[rIdx];
          const dx = b.x - rock.x;
          const dy = b.y - rock.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b.r + rock.r * 0.92;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = rock.x + nx * minDist;
            b.y = rock.y + ny * minDist;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              const restitution = 0.64;
              b.vx -= (1 + restitution) * vn * nx;
              b.vy -= (1 + restitution) * vn * ny;
              const impact = Math.min(1, Math.abs(vn) / 140);
              if (impact > 0.1) {
                const hitX = rock.x + nx * rock.r;
                const hitY = rock.y + ny * rock.r;
                spawnRipple(state, hitX, hitY, {
                  player: false,
                  maxR: 48 + impact * 35,
                  alpha: 0.45
                });
                state.shake = Math.max(state.shake || 0, Math.min(4.2, impact * 3.8));
                if (cb.onRockHit) cb.onRockHit(impact, hitX, hitY);
              }
            }
          }
        }

        // Boat collision with Echo Stones
        if (state.echoStones && state.echoStones.length) {
          for (let eIdx = 0; eIdx < state.echoStones.length; eIdx++) {
            const es = state.echoStones[eIdx];
            const dx = b.x - es.x;
            const dy = b.y - es.y;
            const dist = Math.hypot(dx, dy);
            const minDist = b.r + es.r * 0.95;
            if (dist < minDist && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              b.x = es.x + nx * minDist;
              b.y = es.y + ny * minDist;
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                b.vx -= 1.72 * vn * nx;
                b.vy -= 1.72 * vn * ny;
                es.pulse = 0.8;
                const impact = Math.min(1, Math.abs(vn) / 130);
                if (impact > 0.08) {
                  state.shake = Math.max(state.shake || 0, Math.min(3.2, impact * 2.8));
                  if (cb.onEchoResonate) cb.onEchoResonate(es.x, es.y, impact * 0.5);
                }
              }
            }
          }
        }

        // Boat collision with closed Ink Bamboo Gates
        if (state.gates && state.gates.length) {
          for (let gIdx = 0; gIdx < state.gates.length; gIdx++) {
            const gt = state.gates[gIdx];
            if (gt.open) continue;
            const sx = gt.x2 - gt.x1;
            const sy = gt.y2 - gt.y1;
            const lenSq = sx * sx + sy * sy || 1;
            const proj = Math.max(0, Math.min(1, ((b.x - gt.x1) * sx + (b.y - gt.y1) * sy) / lenSq));
            const cx = gt.x1 + sx * proj;
            const cy = gt.y1 + sy * proj;
            const dx = b.x - cx;
            const dy = b.y - cy;
            const dist = Math.hypot(dx, dy);
            const minDist = b.r + 7;
            if (dist < minDist) {
              const nx = dist > 0.001 ? dx / dist : (-sy / Math.sqrt(lenSq));
              const ny = dist > 0.001 ? dy / dist : (sx / Math.sqrt(lenSq));
              b.x = cx + nx * minDist;
              b.y = cy + ny * minDist;
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                b.vx -= 1.6 * vn * nx;
                b.vy -= 1.6 * vn * ny;
                const impact = Math.min(1, Math.abs(vn) / 130);
                if (impact > 0.1) {
                  state.shake = Math.max(state.shake || 0, Math.min(3.5, impact * 3.0));
                  spawnRipple(state, cx, cy, { player: false, maxR: 48, alpha: 0.42 });
                  if (cb.onRockHit) cb.onRockHit(impact, cx, cy);
                }
              }
            }
          }
        }

        // Boat passing close to a Lantern also lights it
        if (state.lanterns && state.lanterns.length) {
          for (let ltIdx = 0; ltIdx < state.lanterns.length; ltIdx++) {
            const lt = state.lanterns[ltIdx];
            if (!lt.lit && Math.hypot(b.x - lt.x, b.y - lt.y) < b.r + lt.r + 12) {
              lightLantern(lt);
            }
          }
        }

        // Timed Bonus Golden Lotus (奇遇金莲: -1 ripple in story, +350/+5s in endless)
        if (state.bonusLotus) {
          const bl = state.bonusLotus;
          if (Math.hypot(b.x - bl.x, b.y - bl.y) < b.r + bl.r + 4) {
            state.bonusLotus = null;
            spawnPetalBurst(state, bl.x, bl.y, true);
            if (state.endless && state.endlessData) {
              state.endlessData.score += 350;
              state.endlessData.timeLeft = Math.min(75, state.endlessData.timeLeft + 5);
              pushFloatingText(bl.x, bl.y - 16, '金莲赐福 +350', '#e0a526');
            } else {
              if (state.rippleCount > 0) state.rippleCount--;
              pushFloatingText(bl.x, bl.y - 16, '金莲赐福 · 涟漪 -1', '#e0a526');
            }
            if (cb.onGoldenPetal) cb.onGoldenPetal(bl.x, bl.y, state.endlessData);
          }
        }

        // Hidden Scroll Fragment collection
        if (state.fragment && !state.fragment.collected) {
          const fr = state.fragment;
          if (Math.hypot(b.x - fr.x, b.y - fr.y) < b.r + 20) {
            fr.collected = true;
            spawnRipple(state, fr.x, fr.y, {
              player: false,
              maxR: 135,
              speed: 175,
              alpha: 0.72,
              color: 'gold'
            });
            spawnSplashParticles(state, fr.x, fr.y, 18, '#f0c451', 26, 82);
            pushFloatingText(fr.x, fr.y - 16, '拾得诗笺 · ' + fr.title, '#d68a24');
            if (cb.onFragmentCollect) cb.onFragmentCollect(fr);
          }
        }

        for (let lIdx = 0; lIdx < state.lotuses.length; lIdx++) {
          const l = state.lotuses[lIdx];
          if (!l.movable) continue;
          const dx = l.x - b.x;
          const dy = l.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b.r + l.r * 0.85;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            l.x += nx * overlap * 0.72;
            l.y += ny * overlap * 0.72;
            b.x -= nx * overlap * 0.28;
            b.y -= ny * overlap * 0.28;
            l.vx += b.vx * 0.55 + nx * 24;
            l.vy += b.vy * 0.55 + ny * 24;
            b.vx *= 0.92;
            b.vy *= 0.92;
          }
        }

        for (let pIdx = 0; pIdx < state.petals.length; pIdx++) {
          const p = state.petals[pIdx];
          if (p.collected) continue;
          if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + 17) {
            p.collected = true;
            state.collectedCount++;
            spawnPetalBurst(state, p.x, p.y, p.golden);
            spawnPetalGuide(state, p.x, p.y, p.golden);
            pushFloatingText(
              p.x,
              p.y - 14,
              p.golden ? '金莲 +300' : '+1 落花',
              p.golden ? '#e0a526' : '#c64030'
            );

            if (state.stats) {
              if (state.stats.activeRippleId > 0) {
                state.stats.singleRipplePetals++;
                if (state.stats.singleRipplePetals > state.stats.maxSingleRipplePetals) {
                  state.stats.maxSingleRipplePetals = state.stats.singleRipplePetals;
                }
              }
            }

            if (state.endless && state.endlessData) {
              const ed = state.endlessData;
              ed.combo++;
              if (ed.combo > ed.maxCombo) ed.maxCombo = ed.combo;
              ed.comboTimer = 5.5;
              const mult = Math.min(5, 1 + Math.floor((ed.combo - 1) / 2));
              ed.collectedTotal++;
              if (p.golden) {
                ed.goldenCount++;
                ed.score += 300 * mult;
                ed.timeLeft = Math.min(75, ed.timeLeft + 6);
                if (cb.onGoldenPetal) cb.onGoldenPetal(p.x, p.y, ed);
              } else {
                ed.score += 100 * mult;
                ed.timeLeft = Math.min(75, ed.timeLeft + 3.5);
              }
              ed.pendingRespawns.push(0.4);
            }

            if (cb.onPetal) cb.onPetal(state.collectedCount, p.x, p.y);
          }
        }

        }

        if (state.won) {
          const dockH = (b.isTwin && state.def.twinHarbor) ? state.def.twinHarbor : state.def.harbor;
          if (dockH) {
            b.x += (dockH.x - b.x) * dt * 2.4;
            b.y += (dockH.y - b.y) * dt * 2.4;
            b.vx *= 0.9;
            b.vy *= 0.9;
          }
        }

        const wakeSpd = Math.hypot(b.vx, b.vy);
        b.wakeTimer += dt;
        if (wakeSpd > 10 && b.wakeTimer > 0.045) {
          b.wakeTimer = 0;
          const sternX = b.x - Math.cos(b.angle) * 16;
          const sternY = b.y - Math.sin(b.angle) * 16;
          b.wake.push({
            x: sternX,
            y: sternY,
            px: -Math.sin(b.angle),
            py: Math.cos(b.angle),
            spread: 4,
            alpha: Math.min(0.42, wakeSpd / 220),
            age: 0
          });
        }
        for (let wi = b.wake.length - 1; wi >= 0; wi--) {
          const w = b.wake[wi];
          w.age += dt;
          w.spread += dt * 16;
          w.alpha -= dt * 0.24;
          if (w.alpha <= 0) b.wake.splice(wi, 1);
        }
      }

      // Soft boat-to-boat elastic bump in Twin Boat mode
      if (!freezeBoat && state.boat && state.twinBoat) {
        const b1 = state.boat;
        const b2 = state.twinBoat;
        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = b1.r + b2.r + 2;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          b1.x -= nx * overlap;
          b1.y -= ny * overlap;
          b2.x += nx * overlap;
          b2.y += ny * overlap;
          const rvx = b2.vx - b1.vx;
          const rvy = b2.vy - b1.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = -0.82 * vn;
            b1.vx -= imp * nx;
            b1.vy -= imp * ny;
            b2.vx += imp * nx;
            b2.vy += imp * ny;
          }
        }
      }

      // Harbor docking check (supports both single harbor and twin harbors)
      if (!freezeBoat && state.def.harbor && !state.endless) {
        const h1 = state.def.harbor;
        const h2 = state.def.twinHarbor;
        const allPetals = state.collectedCount === state.petals.length;

        if (state.twinBoat && h2) {
          const b1InH1 = Math.hypot(state.boat.x - h1.x, state.boat.y - h1.y) < h1.r + 12;
          const b1InH2 = Math.hypot(state.boat.x - h2.x, state.boat.y - h2.y) < h2.r + 12;
          const b2InH1 = Math.hypot(state.twinBoat.x - h1.x, state.twinBoat.y - h1.y) < h1.r + 12;
          const b2InH2 = Math.hypot(state.twinBoat.x - h2.x, state.twinBoat.y - h2.y) < h2.r + 12;
          const bothDocked = (b1InH1 && b2InH2) || (b1InH2 && b2InH1);
          const anyDocked = b1InH1 || b1InH2 || b2InH1 || b2InH2;

          // Gentle harbor magnetism when one boat is already parked waiting for its twin
          if (b1InH1) { state.boat.vx *= 0.92; state.boat.vy *= 0.92; }
          else if (b1InH2) { state.boat.vx *= 0.92; state.boat.vy *= 0.92; }
          if (b2InH1) { state.twinBoat.vx *= 0.92; state.twinBoat.vy *= 0.92; }
          else if (b2InH2) { state.twinBoat.vx *= 0.92; state.twinBoat.vy *= 0.92; }

          if (bothDocked) {
            if (allPetals) {
              state.won = true;
              spawnPetalBurst(state, h1.x, h1.y, false);
              spawnPetalBurst(state, h2.x, h2.y, false);
              if (cb.onWin) cb.onWin();
            } else if (state.harborWarnCooldown <= 0) {
              state.harborWarnCooldown = 2.6;
              if (cb.onHarborLocked) cb.onHarborLocked();
            }
          } else if (anyDocked && !allPetals && state.harborWarnCooldown <= 0) {
            state.harborWarnCooldown = 3.2;
            if (cb.onHarborLocked) cb.onHarborLocked();
          }
        } else if (state.boat) {
          if (Math.hypot(state.boat.x - h1.x, state.boat.y - h1.y) < h1.r + 8) {
            if (allPetals) {
              state.won = true;
              spawnPetalBurst(state, h1.x, h1.y, false);
              if (cb.onWin) cb.onWin();
            } else if (state.harborWarnCooldown <= 0) {
              state.harborWarnCooldown = 2.6;
              if (cb.onHarborLocked) cb.onHarborLocked();
            }
          }
        }
      }
    }

    // --- 6. Koi AI, Smooth Steering, Kinematics & Collisions ---
    const petalChaseBoost = petalsMix > 0.25 ? 1 + petalsMix * 0.25 : 1;
    for (let i = 0; i < state.koi.length; i++) {
      const k = state.koi[i];
      if (k.boatHitCooldown > 0) k.boatHitCooldown -= dt;
      if (k.petalHitCooldown > 0) k.petalHitCooldown -= dt;
      if (k.startleTimer > 0) k.startleTimer = Math.max(0, k.startleTimer - dt);
      if (k.avoidHoldTimer > 0) k.avoidHoldTimer = Math.max(0, k.avoidHoldTimer - dt);

      // Gentle wandering curve (infrequent, small turn adjustments)
      k.turnTimer -= dt;
      if (k.turnTimer <= 0 && k.avoidHoldTimer <= 0) {
        k.turnTimer = (petalsMix > 0.35 ? 2.0 : 2.8) + Math.random() * 2.6;
        k.targetAngle = Math.atan2(
          Math.sin(k.targetAngle + (Math.random() - 0.5) * 1.1),
          Math.cos(k.targetAngle + (Math.random() - 0.5) * 1.1)
        );
      }

      // Compute smooth continuous steering vector (wandering desire + gentle look-ahead repulsion)
      let desiredX = Math.cos(k.targetAngle);
      let desiredY = Math.sin(k.targetAngle);

      // Subtle petal attraction during blossom rain (paused while startled/avoiding)
      if (petalsMix > 0.25 && k.startleTimer <= 0 && k.avoidHoldTimer <= 0 && state.petals.length > 0) {
        let bestPetal = null;
        let bestDist = 230;
        for (let pIdx = 0; pIdx < state.petals.length; pIdx++) {
          const p = state.petals[pIdx];
          if (p.collected) continue;
          const d = Math.hypot(p.x - k.x, p.y - k.y);
          if (d < bestDist && d > 28) {
            bestDist = d;
            bestPetal = p;
          }
        }
        if (bestPetal) {
          const d = Math.max(1, bestDist);
          const pull = 0.55 * petalsMix;
          desiredX += ((bestPetal.x - k.x) / d) * pull;
          desiredY += ((bestPetal.y - k.y) / d) * pull;
        }
      }

      // Smooth continuous wall repulsion using look-ahead position (never flips randomly per frame)
      const lookX = k.x + Math.cos(k.angle) * 32;
      const lookY = k.y + Math.sin(k.angle) * 32;
      const wallMargin = 86;
      let steerX = 0;
      let steerY = 0;
      let avoiding = false;

      if (lookX < wallMargin) {
        steerX += ((wallMargin - lookX) / wallMargin) * 2.2;
        avoiding = true;
      } else if (lookX > WORLD_W - wallMargin) {
        steerX -= ((lookX - (WORLD_W - wallMargin)) / wallMargin) * 2.2;
        avoiding = true;
      }
      if (lookY < wallMargin) {
        steerY += ((wallMargin - lookY) / wallMargin) * 2.2;
        avoiding = true;
      } else if (lookY > WORLD_H - wallMargin) {
        steerY -= ((lookY - (WORLD_H - wallMargin)) / wallMargin) * 2.2;
        avoiding = true;
      }

      // Smooth continuous rock look-ahead repulsion
      for (let rIdx = 0; rIdx < state.rocks.length; rIdx++) {
        const rock = state.rocks[rIdx];
        const dx = lookX - rock.x;
        const dy = lookY - rock.y;
        const d = Math.hypot(dx, dy);
        const safeR = rock.r + 58;
        if (d < safeR && d > 0.001) {
          const w = ((safeR - d) / safeR) * 2.6;
          steerX += (dx / d) * w;
          steerY += (dy / d) * w;
          avoiding = true;
        }
      }

      if (avoiding) {
        desiredX += steerX;
        desiredY += steerY;
        const avoidAngle = Math.atan2(desiredY, desiredX);
        k.targetAngle = avoidAngle;
        k.avoidHoldTimer = Math.max(k.avoidHoldTimer, 0.35);
      }

      const goalAngle = Math.atan2(desiredY, desiredX);
      const rawDiff = Math.atan2(Math.sin(goalAngle - k.angle), Math.cos(goalAngle - k.angle));

      // Damped angular velocity with strict speed-aware cap (calm <= 2.2 rad/s, startled <= 4.2 rad/s)
      const maxAngVel = k.startleTimer > 0 ? 4.2 : 2.2;
      const desiredAngVel = Math.max(-maxAngVel, Math.min(maxAngVel, rawDiff * (k.startleTimer > 0 ? 4.5 : 2.6)));
      const prevAngVel = typeof k.angVel === 'number' ? k.angVel : 0;
      const angAccel = Math.min(1, dt * 6.5);
      k.angVel = prevAngVel + (desiredAngVel - prevAngVel) * angAccel;
      k.angVel = Math.max(-maxAngVel, Math.min(maxAngVel, k.angVel));
      k.angle = Math.atan2(Math.sin(k.angle + k.angVel * dt), Math.cos(k.angle + k.angVel * dt));

      // Smooth cruising speed & decay from startle back to calm glide
      const targetCruise = k.baseSpeed * petalChaseBoost;
      k.speed += (targetCruise - k.speed) * Math.min(1, dt * (k.startleTimer > 0 ? 0.9 : 1.5));

      // Slow serene swimming S-wave phase (~2.6-3.4 rad/s when calm)
      const phaseRate = Math.min(6.2, 2.5 + (k.speed - 25) * 0.032);
      k.phase += dt * phaseRate;

      k.vx = Math.cos(k.angle) * k.speed;
      k.vy = Math.sin(k.angle) * k.speed;
      k.x += k.vx * dt;
      k.y += k.vy * dt;

      // Soft safety clamp inside canvas so koi never leave viewport
      const hardPad = 24;
      if (k.x < hardPad) k.x = hardPad;
      else if (k.x > WORLD_W - hardPad) k.x = WORLD_W - hardPad;
      if (k.y < hardPad) k.y = hardPad;
      else if (k.y > WORLD_H - hardPad) k.y = WORLD_H - hardPad;

      if (state.boat && !state.won && !(state.endlessData && state.endlessData.ended) && k.boatHitCooldown <= 0) {
        const b = state.boat;
        const dx = b.x - k.x;
        const dy = b.y - k.y;
        const dist = Math.hypot(dx, dy);
        const minDist = b.r + k.size * 0.9;
        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : Math.cos(k.angle);
          const ny = dist > 0.001 ? dy / dist : Math.sin(k.angle);
          const overlap = minDist - dist;
          b.x += nx * (overlap * 0.65 + 1);
          b.y += ny * (overlap * 0.65 + 1);
          k.x -= nx * (overlap * 0.35 + 1);
          k.y -= ny * (overlap * 0.35 + 1);

          const strength = Math.min(1, Math.max(0.28, k.speed / 120));
          const impulse = 52 + k.speed * 0.72;
          b.vx += nx * impulse + k.vx * 0.35;
          b.vy += ny * impulse + k.vy * 0.35;

          k.targetAngle = Math.atan2(-ny, -nx) + (Math.random() - 0.5) * 0.4;
          k.speed = Math.min(130, k.speed + 28);
          k.startleTimer = 1.0;
          k.avoidHoldTimer = 0.6;
          k.boatHitCooldown = 0.35;

          if (state.stats) {
            state.stats.koiBoatHits++;
            state.stats.lastKoiHitTime = state.clock;
          }

          const hitX = k.x + nx * (k.size * 0.8);
          const hitY = k.y + ny * (k.size * 0.8);
          spawnSplashParticles(state, hitX, hitY, 8, '#38464c', 22, 62);
          spawnRipple(state, hitX, hitY, { player: false, maxR: 65, alpha: 0.48 });

          if (cb.onKoiBoatHit) cb.onKoiBoatHit(strength, hitX, hitY);
        }
      }

      for (let pIdx = 0; pIdx < state.petals.length; pIdx++) {
        const p = state.petals[pIdx];
        if (p.collected || p.bumpCooldown > 0) continue;
        const dx = p.x - k.x;
        const dy = p.y - k.y;
        const dist = Math.hypot(dx, dy);
        const minDist = k.size * 0.95 + 12;
        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : Math.cos(k.angle);
          const ny = dist > 0.001 ? dy / dist : Math.sin(k.angle);
          p.x = k.x + nx * (minDist + 1);
          p.y = k.y + ny * (minDist + 1);
          p.vx += nx * (36 + k.speed * 0.45) + k.vx * 0.32;
          p.vy += ny * (36 + k.speed * 0.45) + k.vy * 0.32;
          p.bumpCooldown = 0.4;
          keepPetalInBounds(state, p);

          spawnSplashParticles(state, p.x, p.y, 5, p.golden ? '#f0c451' : '#c64030', 14, 38);
          if (cb.onKoiPetalBump) cb.onKoiPetalBump(p.x, p.y);
        }
      }

      // Pure kinematic spine following at fixed segment length with gentle, non-accumulating S-wave tail
      k.segs[0].x = k.x;
      k.segs[0].y = k.y;
      const segLen = k.size * 0.52;
      const waveAmp = k.startleTimer > 0 ? 0.095 : 0.045;
      for (let s = 1; s < k.segs.length; s++) {
        const prev = k.segs[s - 1];
        const cur = k.segs[s];
        const sdx = cur.x - prev.x;
        const sdy = cur.y - prev.y;
        const baseSegAngle = Math.atan2(sdy, sdx);
        // Gentle tail-weighted offset (zero jitter on head/shoulders, smooth curve toward tail)
        const flex = Math.pow(s / (k.segs.length - 1), 1.5);
        const targetSegAngle = baseSegAngle + Math.sin(k.phase - s * 0.55) * waveAmp * flex * dt * 14;
        cur.x = prev.x + Math.cos(targetSegAngle) * segLen;
        cur.y = prev.y + Math.sin(targetSegAngle) * segLen;
      }
    }

    // --- 7. Stream Particles, Splash Particles & Ambient Petals ---
    for (let i = 0; i < state.streamParticles.length; i++) {
      const sp = state.streamParticles[i];
      sp.x += sp.cur.vx * 1.4 * dt;
      sp.y += sp.cur.vy * 1.4 * dt;
      sp.life += dt * 0.55;
      if (
        sp.life > 1 ||
        sp.x > sp.cur.x + sp.cur.w ||
        sp.y > sp.cur.y + sp.cur.h ||
        sp.y < sp.cur.y
      ) {
        sp.x = sp.cur.x + Math.random() * sp.cur.w * 0.35;
        sp.y = sp.cur.y + Math.random() * sp.cur.h;
        sp.life = 0;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.94, dt * 60);
      pt.vy *= Math.pow(0.94, dt * 60);
      if (pt.life >= pt.maxLife) state.particles.splice(i, 1);
    }

    const activePetalSpeed = 1 + petalsMix * 1.15;
    for (let i = 0; i < state.ambientPetals.length; i++) {
      const ap = state.ambientPetals[i];
      ap.phase += dt * 1.4;
      const wx = breezeFactor > 0.01 ? state.wind.vx * 1.4 : 0;
      const wy = breezeFactor > 0.01 ? state.wind.vy * 1.4 : 0;
      const swirlX = petalsMix > 0.01 ? Math.sin(ap.phase + i) * 18 * petalsMix : 0;
      const swirlY = petalsMix > 0.01 ? Math.cos(ap.phase * 0.8 + i) * 12 * petalsMix : 0;
      ap.x += (ap.vx * activePetalSpeed + wx + swirlX + Math.sin(state.clock * 0.8 + ap.rot) * 4) * dt;
      ap.y += (ap.vy * activePetalSpeed + wy + swirlY) * dt;
      ap.rot += ap.vrot * (1 + petalsMix * 1.2) * dt;
      if (ap.x > WORLD_W + 18) ap.x = -18;
      if (ap.x < -22) ap.x = WORLD_W + 16;
      if (ap.y > WORLD_H + 18) ap.y = -18;
      if (ap.y < -22) ap.y = WORLD_H + 16;
    }
  }

  const Physics = {
    WEATHER_IDS,
    createLevelState,
    createEndlessLevelDef,
    createEndlessState,
    generateDailyLevel,
    generateRandomLevel,
    setWeather,
    detectSurface,
    spawnRipple,
    step,
    KOI_STYLES
  };

  NS.Physics = Physics;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Physics;
  }
})(typeof window !== 'undefined' ? window : globalThis);
