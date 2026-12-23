(function (root) {
  'use strict';

  var NS = root.InkRipple = root.InkRipple || {};

  var STORAGE_KEY_SEALS = 'ink_ripple_seals_v1';
  var STORAGE_KEY_META = 'ink_ripple_workshop_meta_v1';

  function getWorldSize() {
    var w = Number(NS.WORLD_W);
    var h = Number(NS.WORLD_H);
    return {
      w: Number.isFinite(w) && w > 0 ? w : 960,
      h: Number.isFinite(h) && h > 0 ? h : 560
    };
  }

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function roundInt(val) {
    return Math.round(Number(val) || 0);
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  /* =========================================================
     Storage helpers (safe in private mode & Node tests)
     ========================================================= */

  var memoryStore = {};

  function readJSON(key, fallback) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        var raw = localStorage.getItem(key);
        if (raw) return JSON.parse(raw);
      } else if (memoryStore[key]) {
        return JSON.parse(memoryStore[key]);
      }
    } catch (_) {
      /* ignore storage errors */
    }
    return fallback;
  }

  function writeJSON(key, value) {
    try {
      var str = JSON.stringify(value);
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(key, str);
      } else {
        memoryStore[key] = str;
      }
    } catch (_) {
      /* ignore storage errors */
    }
  }

  /* =========================================================
     1. 「朱砂印章簿」 Achievement System
     ========================================================= */

  var ACHIEVEMENTS = [
    {
      id: 'koi_assist',
      name: '借鱼之力',
      seal: '鱼助',
      desc: '锦鲤撞船后 2.5 秒内借力拾得落花'
    },
    {
      id: 'double_wave',
      name: '一浪双花',
      seal: '双花',
      desc: '单次蓄力涟漪同时引落两朵及以上落花'
    },
    {
      id: 'storm_master',
      name: '风雪渡舟',
      seal: '凌寒',
      desc: '于烟雨、飞雪或清风中以「绝妙」评价通关'
    },
    {
      id: 'endless_combo',
      name: '花间醉客',
      seal: '醉花',
      desc: '无尽寻花模式达成 5 连击以上'
    },
    {
      id: 'endless_master',
      name: '无尽寻芳',
      seal: '寻芳',
      desc: '无尽寻花模式得分达到 1500 分以上'
    },
    {
      id: 'daily_clear',
      name: '日日新卷',
      seal: '日新',
      desc: '顺利通关一卷「每日一卷」'
    },
    {
      id: 'artist_export',
      name: '妙手丹青',
      seal: '丹青',
      desc: '导出水墨画卷长图，或自创并游玩画卷'
    },
    {
      id: 'melody_heart',
      name: '十指琴心',
      seal: '琴心',
      desc: '累计轻点蓄力荡开 30 圈涟漪，以指抚琴'
    }
  ];

  function loadAchievements() {
    var saved = readJSON(STORAGE_KEY_SEALS, null);
    if (!saved || typeof saved !== 'object') return {};
    var clean = {};
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var id = ACHIEVEMENTS[i].id;
      if (saved[id]) clean[id] = saved[id];
    }
    return clean;
  }

  function loadMeta() {
    var m = readJSON(STORAGE_KEY_META, null);
    return (m && typeof m === 'object') ? {
      totalRipples: Number(m.totalRipples) || 0
    } : { totalRipples: 0 };
  }

  /**
   * Checks and persists any newly unlocked achievements.
   * Accepts flexible context:
   *   { event, state, rankText, unlockedBy, exported, customPlayed, totalRipples }
   * Returns array of newly unlocked achievement objects ({ id, name, desc, seal }).
   */
  function checkAchievements(ctx) {
    ctx = ctx || {};
    var state = ctx.state || {};
    var def = state.def || {};
    var stats = state.stats || {};
    var endless = state.endlessData || ctx.endlessData || {};
    var unlocked = loadAchievements();
    var meta = loadMeta();

    var stateClicks = Number(stats.totalClicks) || Number(state.rippleCount) || 0;
    if (isFiniteNum(ctx.totalRipples)) {
      meta.totalRipples = Math.max(meta.totalRipples, Math.floor(ctx.totalRipples));
    } else if (stateClicks > meta.totalRipples) {
      meta.totalRipples = stateClicks;
    }

    var newlyUnlocked = [];
    var now = Date.now();

    function unlock(id) {
      if (unlocked[id]) return;
      var found = null;
      for (var i = 0; i < ACHIEVEMENTS.length; i++) {
        if (ACHIEVEMENTS[i].id === id) {
          found = ACHIEVEMENTS[i];
          break;
        }
      }
      if (!found) return;
      unlocked[id] = { at: now };
      newlyUnlocked.push({
        id: found.id,
        name: found.name,
        desc: found.desc,
        seal: found.seal
      });
    }

    // 1. 借鱼之力: collect petal within 2.5s of koi bumping boat
    if (ctx.koiAssist === true) {
      unlock('koi_assist');
    } else if (
      (ctx.event === 'petal' || ctx.event === 'golden') &&
      isFiniteNum(state.clock) &&
      isFiniteNum(stats.lastKoiHitTime) &&
      (state.clock - stats.lastKoiHitTime) >= 0 &&
      (state.clock - stats.lastKoiHitTime) <= 2.5
    ) {
      unlock('koi_assist');
    }

    // 2. 一浪双花: 2+ petals from a single ripple
    if (
      (Number(stats.maxSingleRipplePetals) || 0) >= 2 ||
      (Number(stats.singleRipplePetals) || 0) >= 2 ||
      ctx.doubleWave === true
    ) {
      unlock('double_wave');
    }

    // 3. 风雪渡舟: win with 绝妙 during rain / snow / wind
    var stormy = state.weather === 'rain' || state.weather === 'snow' || state.weather === 'wind' ||
      ctx.weather === 'rain' || ctx.weather === 'snow' || ctx.weather === 'wind';
    var rank = ctx.rankText || ctx.rank || '';
    if ((ctx.event === 'win' || state.won) && stormy && rank === '绝妙') {
      unlock('storm_master');
    }

    // 4. 花间醉客: 5+ combo in Endless mode
    var maxCombo = Math.max(Number(endless.maxCombo) || 0, Number(endless.combo) || 0, Number(ctx.maxCombo) || 0);
    if ((state.endless || def.endless || ctx.event === 'endlessEnd' || ctx.event === 'petal' || ctx.event === 'golden') && maxCombo >= 5) {
      unlock('endless_combo');
    }

    // 5. 无尽寻芳: 1500+ score in Endless mode
    var score = Math.max(Number(endless.score) || 0, Number(ctx.score) || 0);
    if ((state.endless || def.endless || ctx.event === 'endlessEnd') && score >= 1500) {
      unlock('endless_master');
    }

    // 6. 日日新卷: clear a Daily level
    var isDaily = def.id === 'daily' || Boolean(def.dailyDate) || ctx.daily === true;
    if ((ctx.event === 'win' || state.won) && isDaily) {
      unlock('daily_clear');
    }

    // 7. 妙手丹青: export PNG or create & play a custom level
    if (
      ctx.event === 'export' ||
      ctx.event === 'customPlay' ||
      ctx.exported === true ||
      ctx.customPlayed === true ||
      def.custom === true
    ) {
      unlock('artist_export');
    }

    // 8. 十指琴心: 30+ ripples across sessions or single run
    if (meta.totalRipples >= 30 || (Number(state.rippleCount) || 0) >= 30) {
      unlock('melody_heart');
    }

    writeJSON(STORAGE_KEY_META, meta);
    if (newlyUnlocked.length > 0) {
      writeJSON(STORAGE_KEY_SEALS, unlocked);
    }

    return newlyUnlocked;
  }

  /* =========================================================
     2. 「知音题评」 Poetic Reviewer
     ========================================================= */

  function generateComment(state, rankText) {
    state = state || {};
    var def = state.def || {};
    var stats = state.stats || {};
    var weather = state.weather || 'calm';
    var ripples = Number(state.rippleCount) || 0;
    var par = Number(def.par) || 6;
    var endless = state.endlessData || null;

    if (state.endless || def.endless) {
      var score = endless ? (Number(endless.score) || 0) : 0;
      var maxCombo = endless ? (Number(endless.maxCombo) || 0) : 0;
      if (score >= 2200 || maxCombo >= 8) {
        return '落英满袖归，清韵留人间';
      }
      if (score >= 1200 || maxCombo >= 5) {
        return '花间独醉客，满塘皆诗行';
      }
      if (endless && (Number(endless.goldenCount) || 0) >= 2) {
        return '金莲入怀抱，清风识故人';
      }
      return '浮舟追落瓣，处处是春光';
    }

    if ((Number(stats.maxSingleRipplePetals) || 0) >= 2) {
      return '一浪引双花，收放尽从容';
    }
    if ((Number(stats.koiBoatHits) || 0) >= 2) {
      return '鱼戏孤舟斜，妙手借清波';
    }
    if (weather === 'snow') {
      return '孤舟蓑笠翁，独钓寒江雪';
    }
    if (weather === 'rain') {
      return '风雪满江寒，独舟不改途';
    }
    if (weather === 'wind') {
      return '乘风破墨浪，直挂云帆济沧海';
    }
    if (weather === 'petals') {
      return '落花人独立，微雨燕双飞';
    }
    if (weather === 'mist') {
      return '烟波江上使人愁，幸有孤灯渡';
    }
    if (ripples > 0 && ripples <= par - 1) {
      return '轻点破微澜，一苇渡清江';
    }
    if (rankText === '绝妙' || (ripples > 0 && ripples <= par)) {
      return '落笔生漪澜，收放恰成诗';
    }
    if (ripples >= par + 5) {
      return '十指落寒潭，满池尽琴声';
    }
    if (stats.usedHeavyCharge) {
      return '蓄势起千澜，碧波送客舟';
    }
    if (def.dailyDate) {
      return '日日展新卷，墨香不负君';
    }
    return '水墨自悠然，且听一曲终';
  }

  /* =========================================================
     3. 「妙手画卷」 Level Editor
     ========================================================= */

  var LEVEL_LIMITS = {
    petals: 10,
    rocks: 10,
    lotuses: 10,
    koi: 8,
    vortices: 4
  };

  function buildKoiSegs(x, y, angle, size) {
    var segSize = Math.max(12, Number(size) || 14);
    var spacing = segSize * 0.44;
    var backX = -Math.cos(angle);
    var backY = -Math.sin(angle);
    var perpX = -Math.sin(angle);
    var perpY = Math.cos(angle);
    var segs = [];
    for (var i = 0; i < 9; i++) {
      var dist = i * spacing;
      var curve = Math.sin(i * 0.72) * (i * 0.55);
      segs.push({
        x: x + backX * dist + perpX * curve,
        y: y + backY * dist + perpY * curve
      });
    }
    return segs;
  }

  function createEditorState() {
    var world = getWorldSize();
    var koiX = Math.round(world.w * 0.56);
    var koiY = Math.round(world.h * 0.28);
    var koiAngle = 0.8;
    var koiSize = 14;
    return {
      name: '自创画卷',
      poem: '落墨成山水，轻舟渡清波',
      par: 7,
      start: { x: Math.round(world.w * 0.16), y: Math.round(world.h * 0.52), angle: 0 },
      harbor: { x: Math.round(world.w * 0.84), y: Math.round(world.h * 0.48), r: 44 },
      petals: [
        { x: Math.round(world.w * 0.4), y: Math.round(world.h * 0.36) },
        { x: Math.round(world.w * 0.62), y: Math.round(world.h * 0.62) }
      ],
      rocks: [
        { x: Math.round(world.w * 0.5), y: Math.round(world.h * 0.46), r: 34, seed: 42 }
      ],
      lotuses: [
        { x: Math.round(world.w * 0.3), y: Math.round(world.h * 0.68), r: 28, angle: 0.4, movable: true }
      ],
      koi: [
        {
          x: koiX,
          y: koiY,
          angle: koiAngle,
          size: koiSize,
          variant: 0,
          segs: buildKoiSegs(koiX, koiY, koiAngle, koiSize)
        }
      ],
      vortices: [],
      seedSeq: 100
    };
  }

  function applyEditorTool(editorState, tool, x, y) {
    if (!editorState) return false;
    var world = getWorldSize();
    var px = clamp(roundInt(x), 30, world.w - 30);
    var py = clamp(roundInt(y), 30, world.h - 30);

    if (tool === 'boat') {
      editorState.start = {
        x: px,
        y: py,
        angle: Math.atan2(editorState.harbor.y - py, editorState.harbor.x - px)
      };
      return true;
    }

    if (tool === 'harbor') {
      editorState.harbor = { x: px, y: py, r: 44 };
      if (editorState.start) {
        editorState.start.angle = Math.atan2(py - editorState.start.y, px - editorState.start.x);
      }
      return true;
    }

    if (tool === 'petal') {
      if (editorState.petals.length >= LEVEL_LIMITS.petals) editorState.petals.shift();
      editorState.petals.push({ x: px, y: py });
      return true;
    }

    if (tool === 'rock') {
      if (editorState.rocks.length >= LEVEL_LIMITS.rocks) editorState.rocks.shift();
      editorState.seedSeq = (editorState.seedSeq || 100) + 19;
      editorState.rocks.push({ x: px, y: py, r: 32, seed: editorState.seedSeq });
      return true;
    }

    if (tool === 'lotus') {
      if (editorState.lotuses.length >= LEVEL_LIMITS.lotuses) editorState.lotuses.shift();
      editorState.lotuses.push({
        x: px,
        y: py,
        r: 26,
        angle: (editorState.lotuses.length * 1.15) % (Math.PI * 2),
        movable: true
      });
      return true;
    }

    if (tool === 'koi') {
      if (editorState.koi.length >= LEVEL_LIMITS.koi) editorState.koi.shift();
      var koiAngle = (editorState.koi.length * 1.7) % (Math.PI * 2);
      var koiSize = 13 + (editorState.koi.length % 4);
      editorState.koi.push({
        x: px,
        y: py,
        angle: koiAngle,
        size: koiSize,
        variant: editorState.koi.length % 5,
        segs: buildKoiSegs(px, py, koiAngle, koiSize)
      });
      return true;
    }

    if (tool === 'vortex') {
      if (editorState.vortices.length >= LEVEL_LIMITS.vortices) editorState.vortices.shift();
      editorState.vortices.push({
        x: px,
        y: py,
        r: 78,
        swirl: 65,
        pull: 26
      });
      return true;
    }

    if (tool === 'erase') {
      var eraseRadius = 42;
      var pools = ['petals', 'rocks', 'lotuses', 'koi', 'vortices'];
      var bestPool = null;
      var bestIdx = -1;
      var bestDist = eraseRadius;

      for (var p = 0; p < pools.length; p++) {
        var list = editorState[pools[p]];
        if (!Array.isArray(list)) continue;
        for (var i = 0; i < list.length; i++) {
          var item = list[i];
          var d = Math.hypot(item.x - x, item.y - y);
          var hitR = Math.max(eraseRadius, (item.r || 20) * 0.9);
          if (d <= hitR && d < bestDist) {
            bestDist = d;
            bestPool = list;
            bestIdx = i;
          }
        }
      }

      if (bestPool && bestIdx >= 0) {
        bestPool.splice(bestIdx, 1);
        return true;
      }
      return false;
    }

    return false;
  }

  function buildPlayableLevel(editorState) {
    var src = editorState || createEditorState();
    var name = String(src.name || '自创画卷').trim().slice(0, 18) || '自创画卷';
    var poem = String(src.poem || '落墨成山水，轻舟渡清波').trim().slice(0, 42) || '落墨成山水，轻舟渡清波';
    var petals = (src.petals || []).map(function (p) { return { x: p.x, y: p.y }; });
    var par = Math.max(4, Math.min(25, roundInt(src.par || (petals.length + 4))));

    return {
      id: 'custom',
      shortName: '自定义',
      name: name,
      custom: true,
      zen: false,
      par: par,
      scaleMode: 'yu',
      defaultTheme: 'paper',
      defaultWeather: 'calm',
      hint: '在自创画卷中拾尽落花，驶入灯火渡口',
      poem: poem,
      sealText: '画卷',
      start: {
        x: src.start.x,
        y: src.start.y,
        angle: Number(src.start.angle) || 0
      },
      harbor: {
        x: src.harbor.x,
        y: src.harbor.y,
        r: Number(src.harbor.r) || 44
      },
      petals: petals,
      rocks: (src.rocks || []).map(function (r) {
        return { x: r.x, y: r.y, r: r.r || 32, seed: r.seed || 1 };
      }),
      lotuses: (src.lotuses || []).map(function (l) {
        return { x: l.x, y: l.y, r: l.r || 26, angle: l.angle || 0, movable: Boolean(l.movable) };
      }),
      currents: [],
      vortices: (src.vortices || []).map(function (v) {
        return { x: v.x, y: v.y, r: v.r || 78, swirl: v.swirl || 65, pull: v.pull || 26 };
      }),
      koi: (src.koi || []).map(function (k, idx) {
        var angle = Number(k.angle) || 0;
        var size = Math.max(13, Number(k.size) || 14);
        var variant = clamp(roundInt(k.variant != null ? k.variant : idx), 0, 4);
        return {
          x: k.x,
          y: k.y,
          angle: angle,
          size: size,
          variant: variant,
          segs: (Array.isArray(k.segs) && k.segs.length >= 9)
            ? k.segs.map(function (s) { return { x: s.x, y: s.y }; })
            : buildKoiSegs(k.x, k.y, angle, size)
        };
      })
    };
  }

  var Workshop = {
    ACHIEVEMENTS: ACHIEVEMENTS,
    loadAchievements: loadAchievements,
    checkAchievements: checkAchievements,
    generateComment: generateComment,
    createEditorState: createEditorState,
    applyEditorTool: applyEditorTool,
    buildPlayableLevel: buildPlayableLevel
  };

  NS.Workshop = Workshop;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Workshop;
  }
})(typeof window !== 'undefined' ? window : globalThis);
