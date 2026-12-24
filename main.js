(function () {
  'use strict';

  var NS = (window.InkRipple = window.InkRipple || {});
  var WORLD_W = NS.WORLD_W || 960;
  var WORLD_H = NS.WORLD_H || 560;
  var LEVELS = NS.LEVELS || [];
  var THEMES = NS.THEMES || [
    { id: 'paper', label: '晴宣' },
    { id: 'mist', label: '烟雨' },
    { id: 'moon', label: '月夜' }
  ];
  var WEATHERS = NS.WEATHERS || [
    { id: 'calm', label: '晴澜' },
    { id: 'rain', label: '烟雨' },
    { id: 'wind', label: '清风' },
    { id: 'snow', label: '飞雪' },
    { id: 'petals', label: '花雨' },
    { id: 'mist', label: '岚雾' }
  ];
  var WEATHER_META = {
    calm: { label: '晴澜无波', icon: '≈', toast: '晴澜复明', compass: false },
    rain: { label: '烟雨霏霏', icon: '☔', toast: '烟雨渐起', compass: false },
    wind: { label: '清风', icon: '', toast: '清风徐来', compass: true },
    snow: { label: '飞雪漫江', icon: '❄', toast: '飞雪漫江', compass: false },
    petals: { label: '落英', icon: '', toast: '忽起花雨', compass: true },
    mist: { label: '岚雾缭绕', icon: '〰', toast: '岚雾渐生', compass: false }
  };
  var EDITOR_TOOLS = [
    { id: 'boat', label: '纸舟' },
    { id: 'harbor', label: '渡口' },
    { id: 'petal', label: '落花' },
    { id: 'rock', label: '墨石' },
    { id: 'lotus', label: '荷叶' },
    { id: 'koi', label: '锦鲤' },
    { id: 'vortex', label: '漩涡' },
    { id: 'erase', label: '橡皮' }
  ];

  var Physics = NS.Physics;
  var SoundEngine = NS.SoundEngine;
  var Renderer = NS.Renderer;
  var Workshop = NS.Workshop;
  var PoetCompanion = NS.PoetCompanion;

  var STORAGE_KEY = 'ink_ripple_progress_v1';
  var FRAGMENTS_KEY = 'ink_ripple_fragments_v1';
  var PREFS_KEY = 'ink_ripple_prefs_v1';
  var CHARGE_DURATION_MS = 650;

  // DOM references
  var canvas = document.getElementById('game-canvas');
  var levelBar = document.getElementById('level-bar');
  var levelBrushRail = document.getElementById('level-brush-rail');
  var levelBrushThumb = document.getElementById('level-brush-thumb');
  var btnDirectory = document.getElementById('btn-directory');
  var dirProgressPill = document.getElementById('dir-progress-pill');
  var directoryModal = document.getElementById('directory-modal');
  var directorySummary = document.getElementById('directory-summary');
  var directoryGrid = document.getElementById('directory-grid');
  var btnDirectoryClose = document.getElementById('btn-directory-close');
  var btnToggleProgressive = document.getElementById('btn-toggle-progressive');
  var progressiveLabel = document.getElementById('progressive-label');
  var replayBar = document.getElementById('replay-bar');
  var replayStatusText = document.getElementById('replay-status-text');
  var btnReplayBack = document.getElementById('btn-replay-back');
  var btnModalReplayTrail = document.getElementById('btn-modal-replay-trail');
  var tabSeals = document.getElementById('tab-seals');
  var tabFragments = document.getElementById('tab-fragments');
  var fragmentsGrid = document.getElementById('fragments-grid');
  var levelNameBadge = document.getElementById('level-name-badge');
  var brandSeal = document.getElementById('brand-seal');
  var themeSwitcher = document.getElementById('theme-switcher');
  var weatherSwitcher = document.getElementById('weather-switcher');
  var btnAutoWeather = document.getElementById('btn-auto-weather');
  var btnExport = document.getElementById('btn-export');
  var btnSeals = document.getElementById('btn-seals');
  var sealCountEl = document.getElementById('seal-count');
  var btnPoet = document.getElementById('btn-poet');
  var btnDrawerToggle = document.getElementById('btn-drawer-toggle');
  var envDrawer = document.getElementById('env-drawer');
  var btnReset = document.getElementById('btn-reset');
  var btnMute = document.getElementById('btn-mute');
  var muteGlyph = document.getElementById('mute-glyph');
  var muteLabel = document.getElementById('mute-label');

  var btnModeDaily = document.getElementById('btn-mode-daily');
  var btnModeReroll = document.getElementById('btn-mode-reroll');
  var btnModeEndless = document.getElementById('btn-mode-endless');
  var btnModeEditor = document.getElementById('btn-mode-editor');

  var editorBar = document.getElementById('editor-bar');
  var editorToolsEl = document.getElementById('editor-tools');
  var editorNameInput = document.getElementById('editor-name');
  var editorPoemInput = document.getElementById('editor-poem');
  var btnEditorClear = document.getElementById('btn-editor-clear');
  var btnEditorPlay = document.getElementById('btn-editor-play');

  var hudRipples = document.getElementById('hud-ripples');
  var valRipples = document.getElementById('val-ripples');
  var hudPetals = document.getElementById('hud-petals');
  var valPetals = document.getElementById('val-petals');
  var hudScore = document.getElementById('hud-score');
  var valScore = document.getElementById('val-score');
  var hudCombo = document.getElementById('hud-combo');
  var valCombo = document.getElementById('val-combo');
  var hudTimer = document.getElementById('hud-timer');
  var valTimer = document.getElementById('val-timer');
  var envIcon = document.getElementById('env-icon');
  var windCompass = document.getElementById('wind-compass');
  var valEnv = document.getElementById('val-env');
  var toastEl = document.getElementById('toast');
  var hintBar = document.getElementById('hint-bar');
  var hintTag = document.getElementById('hint-tag');
  var hintText = document.getElementById('hint-text');

  var winModal = document.getElementById('win-modal');
  var introScreen = document.getElementById('intro-screen');
  var introGate = document.getElementById('intro-gate');
  var btnIntroPlay = document.getElementById('btn-intro-play');
  var introCanvas = document.getElementById('intro-canvas');
  var introVideo = document.getElementById('intro-video');
  var introDot1 = document.getElementById('intro-dot-1');
  var introDot2 = document.getElementById('intro-dot-2');
  var introDot3 = document.getElementById('intro-dot-3');
  var btnIntroSkip = document.getElementById('btn-intro-skip');
  var introAct1 = document.getElementById('intro-act-1');
  var introAct2 = document.getElementById('intro-act-2');
  var introAct3 = document.getElementById('intro-act-3');
  var btnReplayIntro = document.getElementById('btn-replay-intro');
  var winRankSeal = document.getElementById('win-rank-seal');
  var winLevelName = document.getElementById('win-level-name');
  var winTitle = document.getElementById('win-title');
  var winPoem = document.getElementById('win-poem');
  var winComment = document.getElementById('win-comment');
  var statLabel1 = document.getElementById('stat-label-1');
  var statLabel2 = document.getElementById('stat-label-2');
  var statLabel3 = document.getElementById('stat-label-3');
  var winRipples = document.getElementById('win-ripples');
  var winPar = document.getElementById('win-par');
  var winBest = document.getElementById('win-best');
  var btnModalExport = document.getElementById('btn-modal-export');
  var btnModalReplay = document.getElementById('btn-modal-replay');
  var btnModalNext = document.getElementById('btn-modal-next');

  var sealsModal = document.getElementById('seals-modal');
  var sealsModalSub = document.getElementById('seals-modal-sub');
  var sealsGrid = document.getElementById('seals-grid');
  var btnSealsClose = document.getElementById('btn-seals-close');

  if (!canvas || !Physics || !Renderer || !LEVELS.length) {
    return;
  }

  var sound = SoundEngine ? new SoundEngine() : null;
  var renderer = new Renderer(canvas, WORLD_W, WORLD_H);
  var poet = PoetCompanion
    ? new PoetCompanion({
        onInteract: function (action) {
          if (sound && typeof sound.ensure === 'function') sound.ensure();
          if (sound && typeof sound.playPoetInteract === 'function') {
            sound.playPoetInteract(action);
          }
        }
      })
    : null;

  var progress = loadProgress();
  var collectedFragments = loadFragments();
  var prefs = loadPrefs();
  var currentMode = 'story'; // 'story' | 'daily' | 'random' | 'endless' | 'editor' | 'custom'
  var currentLevelIdx = 0;
  var currentLevelDef = null;
  var currentTheme = 'paper';
  var currentWeather = 'calm';
  var autoWeatherEnabled = true;
  var poetVisible = true;
  var isMuted = false;
  var state = null;
  var editorState = null;
  var editorTool = 'petal';
  var activePointerId = null;
  var toastTimer = null;
  var lastFrameTime = 0;
  var lastEnvKey = '';
  var lastWinComment = '';
  var lastStruggleMilestone = 0;
  var tutorialStep = 0; // 0 = inactive, 1 = click behind boat, 2 = collect petal, 3 = sail to harbor
  var tutorialEndTimer = 0;

  function worldToViewport(wx, wy) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (wx / WORLD_W) * (rect.width || WORLD_W),
      y: rect.top + (wy / WORLD_H) * (rect.height || WORLD_H)
    };
  }

  function clearLevel1Tutorial() {
    tutorialStep = 0;
    if (tutorialEndTimer) {
      window.clearTimeout(tutorialEndTimer);
      tutorialEndTimer = 0;
    }
    if (poet && typeof poet.endGuide === 'function') poet.endGuide();
  }

  function startLevel1Tutorial() {
    if (!poet || typeof poet.guideTo !== 'function' || !state || !state.def || state.def.id !== 0 || currentMode !== 'story') {
      clearLevel1Tutorial();
      return;
    }
    if (introPhase !== 'done') return;
    tutorialStep = 1;
    var bx = state.boat ? Math.max(76, state.boat.x + 24) : 140;
    var by = state.boat ? Math.min(WORLD_H - 36, state.boat.y + 135) : 410;
    var pt = worldToViewport(bx, by);
    poet.guideTo(pt.x, pt.y, '第一步：轻点小舟后方水面，荡起微澜推舟前行！', 'tutorial1');
  }

  function advanceLevel1Tutorial(trigger) {
    if (!poet || typeof poet.guideTo !== 'function' || !state || !state.def || state.def.id !== 0 || currentMode !== 'story') return;
    if (tutorialStep === 1 && trigger === 'ripple') {
      tutorialStep = 2;
      var p0 = state.petals && state.petals.find(function (p) { return !p.collected; });
      var pt = worldToViewport(p0 ? p0.x : 315, p0 ? p0.y + 42 : 270);
      poet.guideTo(pt.x, pt.y, '妙哉！第二步：试着长按水面蓄力，放出清波或惊涛，拾取这朵落花！');
    } else if (tutorialStep === 2 && trigger === 'petal') {
      tutorialStep = 3;
      var h = state.def.harbor || { x: 845, y: 280 };
      var pt2 = worldToViewport(h.x - 45, h.y + 48);
      poet.guideTo(pt2.x, pt2.y, '最后一步：收齐剩余落花，引轻舟泊入灯火渡口即算大功告成！');
      if (tutorialEndTimer) window.clearTimeout(tutorialEndTimer);
      tutorialEndTimer = window.setTimeout(function () {
        if (tutorialStep === 3) clearLevel1Tutorial();
      }, 6000);
    } else if (trigger === 'win') {
      clearLevel1Tutorial();
    }
  }

  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {
      // Ignore storage errors under restricted file:// contexts
    }
    return {};
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function loadFragments() {
    try {
      var raw = window.localStorage.getItem(FRAGMENTS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  function saveFragments() {
    try {
      window.localStorage.setItem(FRAGMENTS_KEY, JSON.stringify(collectedFragments));
    } catch (_) {}
  }

  function loadPrefs() {
    try {
      var raw = window.localStorage.getItem(PREFS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return { progressiveUnlock: false };
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function getStoryLevels() {
    return LEVELS.filter(function (lv) { return !lv.zen; });
  }

  function isLevelUnlocked(idx) {
    var lv = LEVELS[idx];
    if (!lv) return false;
    if (lv.zen || !prefs.progressiveUnlock || idx === 0) return true;
    var prev = LEVELS[idx - 1];
    return Boolean(prev && progress[prev.id] && progress[prev.id].cleared);
  }

  function countStoryStats() {
    var stories = getStoryLevels();
    var cleared = 0;
    var perfect = 0;
    var frags = 0;
    for (var i = 0; i < stories.length; i++) {
      var lv = stories[i];
      var rec = progress[lv.id];
      if (rec && rec.cleared) {
        cleared++;
        if (rec.rank === '绝妙') perfect++;
      }
      if (lv.fragment && collectedFragments[lv.fragment.id]) frags++;
    }
    return { total: stories.length, cleared: cleared, perfect: perfect, frags: frags };
  }

  function updateDirectorySummaryUI() {
    var s = countStoryStats();
    if (dirProgressPill) dirProgressPill.textContent = s.cleared + '/' + s.total;
    if (directorySummary) {
      directorySummary.textContent = '已渡 ' + s.cleared + '/' + s.total + ' 卷 · 拾得诗笺 ' + s.frags + '/' + s.total + ' · 绝妙 ' + s.perfect + ' 卷';
    }
    if (btnToggleProgressive) {
      btnToggleProgressive.classList.toggle('active', Boolean(prefs.progressiveUnlock));
      btnToggleProgressive.setAttribute('aria-pressed', String(Boolean(prefs.progressiveUnlock)));
    }
    if (progressiveLabel) {
      progressiveLabel.textContent = prefs.progressiveUnlock ? '顺序闯关：开' : '顺序闯关：关';
    }
  }

  function renderDirectoryModal() {
    updateDirectorySummaryUI();
    if (!directoryGrid) return;
    directoryGrid.innerHTML = '';

    var themeNames = { paper: '晴宣', mist: '烟雨', moon: '月夜' };
    LEVELS.forEach(function (lv, idx) {
      var unlocked = isLevelUnlocked(idx);
      var isCurrent = currentMode === 'story' && idx === currentLevelIdx;
      var rec = progress[lv.id];
      var hasFrag = Boolean(lv.fragment && collectedFragments[lv.fragment.id]);

      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'dir-card' + (isCurrent ? ' is-current' : '') + (unlocked ? '' : ' is-locked');
      card.disabled = !unlocked;

      var top = document.createElement('div');
      top.className = 'dir-card-top';
      var seal = document.createElement('span');
      seal.className = 'dir-seal';
      seal.textContent = unlocked ? (lv.sealText || '渡') : '未启';
      var tag = document.createElement('span');
      tag.className = 'dir-mech-tag';
      tag.textContent = lv.mechanicTag || (lv.zen ? '自由' : '谜题');
      top.appendChild(seal);
      top.appendChild(tag);

      var name = document.createElement('div');
      name.className = 'dir-card-name';
      name.textContent = lv.shortName || lv.name;

      var meta = document.createElement('div');
      meta.className = 'dir-card-meta';
      var leftInfo = document.createElement('span');
      if (lv.zen) {
        leftInfo.textContent = '画境/天象自由调';
      } else if (!unlocked) {
        leftInfo.textContent = '通关上一卷解锁';
      } else if (rec && rec.cleared) {
        leftInfo.textContent = (rec.rank || '已渡') + ' · 最佳 ' + rec.best + ' 波';
      } else {
        leftInfo.textContent = (themeNames[lv.defaultTheme] || '晴宣') + ' · 基准 ' + lv.par + ' 波';
      }
      meta.appendChild(leftInfo);

      if (lv.fragment) {
        var fragEl = document.createElement('span');
        fragEl.className = hasFrag ? 'dir-frag-tag' : '';
        fragEl.textContent = hasFrag ? '诗笺 ✓' : '诗笺 ·';
        meta.appendChild(fragEl);
      }

      card.appendChild(top);
      card.appendChild(name);
      card.appendChild(meta);

      card.addEventListener('click', function () {
        if (!unlocked) return;
        if (sound && typeof sound.ensure === 'function') sound.ensure();
        closeDirectoryModal();
        loadLevel(idx, false);
      });

      directoryGrid.appendChild(card);
    });
  }

  function openDirectoryModal() {
    renderDirectoryModal();
    if (directoryModal) {
      directoryModal.classList.add('open');
      directoryModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeDirectoryModal() {
    if (directoryModal) {
      directoryModal.classList.remove('open');
      directoryModal.setAttribute('aria-hidden', 'true');
    }
  }

  function renderFragmentsJournal() {
    if (!fragmentsGrid) return;
    fragmentsGrid.innerHTML = '';
    var stories = getStoryLevels();
    stories.forEach(function (lv) {
      if (!lv.fragment) return;
      var fr = lv.fragment;
      var unlocked = Boolean(collectedFragments[fr.id]);
      var item = document.createElement('div');
      item.className = 'frag-card' + (unlocked ? ' unlocked' : '');

      var head = document.createElement('div');
      head.className = 'frag-head';
      var title = document.createElement('span');
      title.className = 'frag-title';
      title.textContent = unlocked ? fr.title : '未拾残页';
      var lvlTag = document.createElement('span');
      lvlTag.className = 'frag-lvl';
      lvlTag.textContent = lv.shortName;
      head.appendChild(title);
      head.appendChild(lvlTag);

      var verse = document.createElement('p');
      verse.className = 'frag-verse';
      verse.textContent = unlocked ? ('「' + fr.verse + '」') : ('藏于「' + lv.shortName + '」偏僻水域，待轻舟寻访。');

      item.appendChild(head);
      item.appendChild(verse);
      fragmentsGrid.appendChild(item);
    });
  }

  function switchCollectionTab(which) {
    var showFrags = which === 'fragments';
    if (tabSeals) {
      tabSeals.classList.toggle('active', !showFrags);
      tabSeals.setAttribute('aria-selected', String(!showFrags));
    }
    if (tabFragments) {
      tabFragments.classList.toggle('active', showFrags);
      tabFragments.setAttribute('aria-selected', String(showFrags));
    }
    if (sealsGrid) sealsGrid.classList.toggle('is-hidden', showFrags);
    if (fragmentsGrid) fragmentsGrid.classList.toggle('is-hidden', !showFrags);
    if (showFrags) renderFragmentsJournal();
  }

  function stopInkReplay(reopenWin) {
    if (state && state.replay) {
      state.replay.active = false;
      state.replay = null;
    }
    if (replayBar) replayBar.classList.add('is-hidden');
    if (reopenWin && winModal && state && state.won) {
      winModal.classList.add('open');
      winModal.setAttribute('aria-hidden', 'false');
    }
  }

  function startInkReplay() {
    if (!state || !state.boat || !state.boat.fullTrail || state.boat.fullTrail.length < 2) {
      showToast('本局航迹过短，暂无回放');
      return;
    }
    closeWinModal();
    var t1 = state.boat.fullTrail.slice();
    var t2 = (state.twinBoat && state.twinBoat.fullTrail) ? state.twinBoat.fullTrail.slice() : null;
    state.replay = {
      active: true,
      trail: t1,
      twinTrail: t2,
      cursor: 1,
      twinCursor: 1,
      accum: 0,
      finished: false,
      ghostBoat: { x: t1[0].x, y: t1[0].y, angle: state.def && state.def.start ? (state.def.start.angle || 0) : 0 },
      ghostTwin: t2 && t2.length ? { x: t2[0].x, y: t2[0].y, angle: state.def && state.def.twinStart ? (state.def.twinStart.angle || 0) : 0 } : null
    };
    if (replayStatusText) replayStatusText.textContent = '墨迹重绘中（2×）…';
    if (replayBar) replayBar.classList.remove('is-hidden');
  }

  function stepInkReplay(dt) {
    if (!state || !state.replay || !state.replay.active || state.replay.finished) return;
    var rp = state.replay;
    rp.accum += dt * 42; // smooth 2x playback speed
    var steps = Math.floor(rp.accum);
    if (steps <= 0) return;
    rp.accum -= steps;

    rp.cursor = Math.min(rp.trail.length, rp.cursor + steps);
    var pt = rp.trail[Math.max(0, rp.cursor - 1)];
    var prev = rp.trail[Math.max(0, rp.cursor - 2)];
    if (pt && rp.ghostBoat) {
      rp.ghostBoat.x = pt.x;
      rp.ghostBoat.y = pt.y;
      if (prev && (pt.x !== prev.x || pt.y !== prev.y)) {
        rp.ghostBoat.angle = Math.atan2(pt.y - prev.y, pt.x - prev.x);
      }
    }

    if (rp.twinTrail && rp.twinTrail.length && rp.ghostTwin) {
      rp.twinCursor = Math.min(rp.twinTrail.length, rp.twinCursor + steps);
      var pt2 = rp.twinTrail[Math.max(0, rp.twinCursor - 1)];
      var prev2 = rp.twinTrail[Math.max(0, rp.twinCursor - 2)];
      if (pt2) {
        rp.ghostTwin.x = pt2.x;
        rp.ghostTwin.y = pt2.y;
        if (prev2 && (pt2.x !== prev2.x || pt2.y !== prev2.y)) {
          rp.ghostTwin.angle = Math.atan2(pt2.y - prev2.y, pt2.x - prev2.x);
        }
      }
    }

    var done1 = rp.cursor >= rp.trail.length;
    var done2 = !rp.twinTrail || rp.twinCursor >= rp.twinTrail.length;
    if (done1 && done2) {
      rp.finished = true;
      if (replayStatusText) replayStatusText.textContent = '墨迹重绘完成 · 可点「存画」收藏';
      showToast('墨迹重绘完成！');
    }
  }

  function computeRank(ripples, par) {
    if (!par || par <= 0) return '清雅';
    if (ripples <= par) return '绝妙';
    if (ripples <= par + 3) return '清雅';
    return '初成';
  }

  function showToast(message, isSeal) {
    if (!toastEl || !message) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('toast-seal', Boolean(isSeal));
    toastEl.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
    }, isSeal ? 3000 : 2200);
  }

  function triggerSceneTransition() {
    if (renderer && typeof renderer.triggerTransition === 'function') {
      renderer.triggerTransition();
    }
  }

  function formatWindDirection(angleRad) {
    if (typeof angleRad !== 'number' || !isFinite(angleRad)) return '微风';
    var deg = ((angleRad * 180) / Math.PI + 360) % 360;
    var dirs = ['东风', '东南风', '南风', '西南风', '西风', '西北风', '北风', '东北风'];
    var idx = Math.round(deg / 45) % 8;
    return dirs[idx];
  }

  function applyTheme(themeId, announce) {
    var valid = THEMES.some(function (t) { return t.id === themeId; });
    currentTheme = valid ? themeId : 'paper';
    document.body.setAttribute('data-theme', currentTheme);
    if (renderer && typeof renderer.setTheme === 'function') {
      renderer.setTheme(currentTheme);
    }
    if (poet && typeof poet.setTheme === 'function') {
      poet.setTheme(currentTheme);
    }
    updateSegmentedActive(themeSwitcher, currentTheme);
    if (announce) {
      var found = THEMES.find(function (t) { return t.id === currentTheme; });
      if (found) showToast('画境已切换：' + found.label);
    }
  }

  function applyWeather(weatherId, announce, fromPhysics) {
    var valid = WEATHERS.some(function (w) { return w.id === weatherId; });
    currentWeather = valid ? weatherId : 'calm';
    if (state && !fromPhysics && typeof Physics.setWeather === 'function') {
      Physics.setWeather(state, currentWeather);
    }
    if (sound && typeof sound.setWeather === 'function') {
      sound.setWeather(currentWeather);
    }
    updateSegmentedActive(weatherSwitcher, currentWeather);
    lastEnvKey = '';
    updateEnvBadge();
    if (announce) {
      var found = WEATHERS.find(function (w) { return w.id === currentWeather; });
      if (found) showToast('天象已切换：' + found.label);
    }
  }

  function syncAutoWeatherButton() {
    if (!btnAutoWeather) return;
    btnAutoWeather.classList.toggle('active', autoWeatherEnabled);
    btnAutoWeather.setAttribute('aria-pressed', String(autoWeatherEnabled));
  }

  function isFreeEnvMode() {
    return Boolean((state && state.zen) || currentMode === 'editor');
  }

  function syncEnvLockUI() {
    var allowed = isFreeEnvMode();
    if (envDrawer) {
      envDrawer.classList.toggle('is-locked', !allowed);
    }
    var containers = [themeSwitcher, weatherSwitcher];
    for (var c = 0; c < containers.length; c++) {
      if (!containers[c]) continue;
      var btns = containers[c].querySelectorAll('.seg-btn');
      for (var i = 0; i < btns.length; i++) {
        btns[i].disabled = !allowed;
      }
    }
    if (btnAutoWeather) {
      btnAutoWeather.disabled = !allowed;
    }
  }

  function toggleAutoWeather() {
    if (!isFreeEnvMode()) {
      showToast('主线与挑战关卡使用内置天象，进入「禅·自由戏水」可自由调节');
      return;
    }
    autoWeatherEnabled = !autoWeatherEnabled;
    if (state) {
      state.autoWeather = autoWeatherEnabled;
    }
    syncAutoWeatherButton();
    showToast(autoWeatherEnabled ? '已开启天时流转' : '已定格当前天象');
  }

  function updateSegmentedActive(container, activeId) {
    if (!container) return;
    var buttons = container.querySelectorAll('.seg-btn');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var match = btn.dataset.value === activeId;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', String(match));
    }
  }

  function buildSwitchers() {
    if (themeSwitcher) {
      themeSwitcher.innerHTML = '';
      THEMES.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seg-btn';
        btn.dataset.value = t.id;
        btn.textContent = t.label;
        btn.addEventListener('click', function () {
          if (!isFreeEnvMode()) {
            showToast('本关画境为内置设定，进入「禅·自由戏水」可自由切换');
            return;
          }
          if (sound && typeof sound.ensure === 'function') sound.ensure();
          applyTheme(t.id, true);
        });
        themeSwitcher.appendChild(btn);
      });
    }

    if (weatherSwitcher) {
      weatherSwitcher.innerHTML = '';
      WEATHERS.forEach(function (w) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seg-btn';
        btn.dataset.value = w.id;
        btn.textContent = w.label;
        btn.addEventListener('click', function () {
          if (!isFreeEnvMode()) {
            showToast('本关天象为内置设定，进入「禅·自由戏水」可自由切换');
            return;
          }
          if (sound && typeof sound.ensure === 'function') sound.ensure();
          applyWeather(w.id, true, false);
        });
        weatherSwitcher.appendChild(btn);
      });
    }

    if (btnAutoWeather) {
      btnAutoWeather.addEventListener('click', function () {
        if (sound && typeof sound.ensure === 'function') sound.ensure();
        toggleAutoWeather();
      });
      syncAutoWeatherButton();
    }
  }

  function buildEditorToolbar() {
    if (!editorToolsEl) return;
    editorToolsEl.innerHTML = '';
    EDITOR_TOOLS.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'editor-tool-btn' + (t.id === editorTool ? ' active' : '');
      btn.dataset.tool = t.id;
      btn.textContent = t.label;
      btn.addEventListener('click', function () {
        editorTool = t.id;
        var all = editorToolsEl.querySelectorAll('.editor-tool-btn');
        for (var i = 0; i < all.length; i++) {
          all[i].classList.toggle('active', all[i].dataset.tool === editorTool);
        }
      });
      editorToolsEl.appendChild(btn);
    });
  }

  function updateModeButtons() {
    if (btnModeDaily) btnModeDaily.classList.toggle('active', currentMode === 'daily' || currentMode === 'random');
    if (btnModeReroll) btnModeReroll.classList.toggle('is-hidden', currentMode !== 'daily' && currentMode !== 'random');
    if (btnModeEndless) btnModeEndless.classList.toggle('active', currentMode === 'endless');
    if (btnModeEditor) btnModeEditor.classList.toggle('active', currentMode === 'editor');
    if (editorBar) editorBar.classList.toggle('is-hidden', currentMode !== 'editor');
  }

  function buildLevelBar() {
    updateDirectorySummaryUI();
    if (!levelBar) return;
    levelBar.innerHTML = '';
    LEVELS.forEach(function (lvl, idx) {
      var isAct = currentMode === 'story' && idx === currentLevelIdx;
      var unlocked = isLevelUnlocked(idx);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-btn' + (isAct ? ' active' : '') + (unlocked ? '' : ' is-locked');
      btn.dataset.index = String(idx);
      btn.title = unlocked ? (lvl.name + (idx < 9 ? '（快捷键 ' + (idx + 1) + '）' : '')) : '通关上一卷后解锁';

      var rec = progress[lvl.id];
      if (!unlocked) {
        var lockSpan = document.createElement('span');
        lockSpan.textContent = '🔒 ';
        btn.appendChild(lockSpan);
      } else if (rec && rec.cleared) {
        var dot = document.createElement('span');
        dot.className = 'level-dot';
        dot.setAttribute('aria-label', '已通关');
        btn.appendChild(dot);
      }

      var label = document.createElement('span');
      label.textContent = lvl.shortName || lvl.name;
      btn.appendChild(label);

      if (rec && rec.rank && !lvl.zen) {
        var rankTag = document.createElement('span');
        rankTag.className = 'level-rank';
        rankTag.textContent = rec.rank;
        btn.appendChild(rankTag);
      }

      btn.addEventListener('click', function () {
        if (!unlocked) {
          showToast('当前为顺序闯关模式，请先通关上一卷（或到画卷目录解锁全卷）');
          return;
        }
        if (sound && typeof sound.ensure === 'function') sound.ensure();
        loadLevel(idx, false);
      });

      levelBar.appendChild(btn);
    });
  }

  function updateSealCountUI() {
    if (!Workshop || !sealCountEl) return;
    var unlockedMap = Workshop.loadAchievements();
    var all = Workshop.ACHIEVEMENTS || [];
    var count = 0;
    for (var i = 0; i < all.length; i++) {
      if (unlockedMap[all[i].id]) count++;
    }
    sealCountEl.textContent = count + '/' + all.length;
    if (sealsModalSub) {
      var fs = countStoryStats();
      sealsModalSub.textContent = '已获 ' + count + ' / ' + all.length + ' 方雅印 · 残页诗笺 ' + fs.frags + ' / ' + fs.total;
    }
  }

  function renderSealsModal() {
    if (!Workshop || !sealsGrid) return;
    var unlockedMap = Workshop.loadAchievements();
    var all = Workshop.ACHIEVEMENTS || [];
    sealsGrid.innerHTML = '';
    all.forEach(function (ach) {
      var isUnlocked = Boolean(unlockedMap[ach.id]);
      var item = document.createElement('div');
      item.className = 'seal-item' + (isUnlocked ? ' unlocked' : '');

      var stamp = document.createElement('div');
      stamp.className = 'seal-stamp';
      stamp.textContent = ach.seal || ach.name.slice(0, 2);

      var info = document.createElement('div');
      info.className = 'seal-info';
      var name = document.createElement('div');
      name.className = 'seal-name';
      name.textContent = ach.name;
      var desc = document.createElement('div');
      desc.className = 'seal-desc';
      desc.textContent = ach.desc;

      info.appendChild(name);
      info.appendChild(desc);
      item.appendChild(stamp);
      item.appendChild(info);
      sealsGrid.appendChild(item);
    });
    updateSealCountUI();
  }

  function runAchievementCheck(extraCtx) {
    if (!Workshop || typeof Workshop.checkAchievements !== 'function') return;
    var ctx = {
      state: state,
      stats: state && state.stats ? state.stats : null,
      mode: currentMode,
      weather: (state && state.weather) || currentWeather
    };
    if (extraCtx && typeof extraCtx === 'object') {
      Object.keys(extraCtx).forEach(function (k) {
        ctx[k] = extraCtx[k];
      });
    }

    var newly = Workshop.checkAchievements(ctx) || [];
    if (newly.length > 0) {
      updateSealCountUI();
      if (sound && typeof sound.playAchievement === 'function') {
        sound.playAchievement();
      }
      var first = newly[0];
      showToast('获印 · ' + first.name + (newly.length > 1 ? ' 等' + newly.length + '方' : ''), true);
      if (poet && typeof poet.react === 'function') {
        poet.react('achievement', first);
      }
      if (sealsModal && sealsModal.classList.contains('open')) {
        renderSealsModal();
      }
    }
  }

  function updateHud() {
    if (!state) return;
    var def = state.def || {};
    var ripples = state.rippleCount || 0;
    var totalPetals = state.petals ? state.petals.length : 0;
    var collected = state.collectedCount || 0;

    if (currentMode === 'endless' && state.endlessData) {
      var ed = state.endlessData;
      if (hudRipples) hudRipples.classList.add('is-hidden');
      if (hudPetals) hudPetals.classList.add('is-hidden');
      if (hudScore) hudScore.classList.remove('is-hidden');
      if (hudCombo) hudCombo.classList.remove('is-hidden');
      if (hudTimer) hudTimer.classList.remove('is-hidden');
      if (valScore) valScore.textContent = String(Math.floor(ed.score || 0));
      if (valCombo) valCombo.textContent = '×' + (ed.combo || 0);
      if (valTimer) valTimer.textContent = Math.max(0, Math.ceil(ed.timeLeft || 0)) + 's';
    } else {
      if (hudScore) hudScore.classList.add('is-hidden');
      if (hudCombo) hudCombo.classList.add('is-hidden');
      if (hudTimer) hudTimer.classList.add('is-hidden');
      if (hudRipples) hudRipples.classList.remove('is-hidden');

      if (def.zen) {
        if (valRipples) valRipples.textContent = String(ripples);
        if (hudPetals) hudPetals.classList.add('is-hidden');
      } else {
        if (valRipples) valRipples.textContent = ripples + ' / ' + (def.par || '-');
        if (hudPetals) hudPetals.classList.remove('is-hidden');
        if (valPetals) valPetals.textContent = collected + ' / ' + totalPetals;
      }
    }

    if (hintBar) {
      var shouldFade = currentMode !== 'editor' && ripples >= 2;
      hintBar.classList.toggle('faded', shouldFade);
    }
  }

  function updateEnvBadge() {
    if (!valEnv || !envIcon || !windCompass) return;
    var w = (state && state.weather) || currentWeather;
    var meta = WEATHER_META[w] || WEATHER_META.calm;

    if (meta.compass) {
      var angle = state && state.wind ? state.wind.angle : 0;
      var deg = ((angle * 180) / Math.PI) + 90;
      var dirText = formatWindDirection(angle);
      var key = w + ':' + Math.round(deg / 5) + ':' + dirText;
      if (key === lastEnvKey) return;
      lastEnvKey = key;

      envIcon.style.display = 'none';
      windCompass.classList.add('visible');
      windCompass.style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
      valEnv.textContent = meta.label + ' · ' + dirText;
    } else {
      if (w === lastEnvKey) return;
      lastEnvKey = w;

      envIcon.textContent = meta.icon;
      envIcon.style.display = 'inline';
      windCompass.classList.remove('visible');
      valEnv.textContent = meta.label;
    }
  }

  function closeWinModal() {
    if (!winModal) return;
    winModal.classList.remove('open');
    winModal.setAttribute('aria-hidden', 'true');
  }

  function openWinModal() {
    if (!winModal || !state) return;
    var def = state.def;
    var ripples = state.rippleCount || 0;
    var par = def.par || 0;
    var rank = computeRank(ripples, par);

    var prev = progress[def.id];
    var best = prev && typeof prev.best === 'number' ? Math.min(prev.best, ripples) : ripples;
    progress[def.id] = {
      cleared: true,
      best: best,
      rank: computeRank(best, par)
    };
    saveProgress();
    buildLevelBar();

    var comment = Workshop && typeof Workshop.generateComment === 'function'
      ? Workshop.generateComment(state, rank)
      : '轻点破微澜，一苇渡清江';
    lastWinComment = comment;

    if (winRankSeal) winRankSeal.textContent = rank;
    if (winLevelName) winLevelName.textContent = def.name || '';
    if (winTitle) winTitle.textContent = '轻舟已泊岸';
    if (winPoem) winPoem.textContent = def.poem || '一叶轻舟入画来，清波碎影落花开。';
    if (winComment) winComment.textContent = comment;

    if (statLabel1) statLabel1.textContent = '本局涟漪';
    if (statLabel2) statLabel2.textContent = '雅致基准';
    if (statLabel3) statLabel3.textContent = '历史最佳';
    if (winRipples) winRipples.textContent = String(ripples);
    if (winPar) winPar.textContent = par ? String(par) : '-';
    if (winBest) winBest.textContent = String(best);

    if (btnModalNext) {
      if (currentMode === 'story') {
        btnModalNext.textContent = currentLevelIdx < LEVELS.length - 1 ? '下一关 →' : '进入禅境 →';
      } else if (currentMode === 'daily' || currentMode === 'random') {
        btnModalNext.textContent = '换一卷 →';
      } else {
        btnModalNext.textContent = '返回主关 →';
      }
    }

    runAchievementCheck({
      won: true,
      rank: rank,
      daily: currentMode === 'daily'
    });

    if (poet && typeof poet.react === 'function') {
      poet.react('win', { rank: rank, level: def.name });
    }

    winModal.classList.add('open');
    winModal.setAttribute('aria-hidden', 'false');
  }

  function openEndlessModal(endlessData) {
    if (!winModal || !state || !endlessData) return;
    var score = Math.floor(endlessData.score || 0);
    var prev = progress.endless;
    var best = prev && typeof prev.bestScore === 'number' ? Math.max(prev.bestScore, score) : score;
    progress.endless = { bestScore: best };
    saveProgress();

    var rank = score >= 1500 ? '绝妙' : score >= 700 ? '清雅' : '初成';
    var comment = Workshop && typeof Workshop.generateComment === 'function'
      ? Workshop.generateComment(state, rank)
      : '落英满袖归，清韵留人间';
    lastWinComment = comment;

    if (winRankSeal) winRankSeal.textContent = rank;
    if (winLevelName) winLevelName.textContent = '无尽寻花 · 暮色收桨';
    if (winTitle) winTitle.textContent = '满载落英归';
    if (winPoem) winPoem.textContent = '落花人独立，微雨燕双飞。';
    if (winComment) winComment.textContent = comment;

    if (statLabel1) statLabel1.textContent = '本局雅分';
    if (statLabel2) statLabel2.textContent = '最高连击';
    if (statLabel3) statLabel3.textContent = '历史最高';
    if (winRipples) winRipples.textContent = String(score);
    if (winPar) winPar.textContent = '×' + (endlessData.maxCombo || 0);
    if (winBest) winBest.textContent = String(best);

    if (btnModalNext) btnModalNext.textContent = '再来一局 →';

    runAchievementCheck({
      endlessEnded: true,
      endlessData: endlessData
    });

    if (poet && typeof poet.react === 'function') {
      poet.react('win', { endless: true, score: score });
    }

    winModal.classList.add('open');
    winModal.setAttribute('aria-hidden', 'false');
  }

  function startStateFromDef(def, mode, keepTheme) {
    currentMode = mode;
    currentLevelDef = def;

    stopInkReplay(false);
    closeWinModal();
    activePointerId = null;
    lastStruggleMilestone = 0;

    var isFree = Boolean(def.zen || mode === 'editor');
    var targetTheme = (isFree && keepTheme) ? currentTheme : (def.defaultTheme || currentTheme || 'paper');
    var targetWeather = def.defaultWeather || 'calm';

    // Non-Zen levels lock to built-in level theme & weather; Zen free mode allows full customization
    state = mode === 'endless' && typeof Physics.createEndlessState === 'function'
      ? Physics.createEndlessState(targetWeather)
      : Physics.createLevelState(def, isFree ? currentWeather : targetWeather);
    state.autoWeather = isFree ? autoWeatherEnabled : false;
    state.charge = null;
    if (state.fragment && collectedFragments[state.fragment.id]) {
      state.fragment.collected = true;
    }
    currentWeather = state.weather || 'calm';

    if (levelNameBadge) levelNameBadge.textContent = def.name || '';
    if (brandSeal) brandSeal.textContent = '茂池';
    if (hintTag) hintTag.textContent = mode === 'editor' ? '妙手绘卷' : mode === 'endless' ? '无尽寻花' : '点水成澜';
    if (hintText) {
      if (mode === 'editor') {
        hintText.textContent = '选择上方工具并在画布中点击布置要素；完成后点击“下水试玩”。';
      } else if (mode === 'endless') {
        hintText.textContent = '60秒内尽可能多拾取落花与金色莲华，连击越高得分越丰！';
      } else {
        hintText.textContent = def.hint || '轻点水面荡起清波，长按蓄力推涌大浪；轻波引锦鲤，重浪惊鱼群。';
      }
    }
    if (hintBar) hintBar.classList.remove('faded');

    if (sound && typeof sound.setScale === 'function' && def.scaleMode) {
      sound.setScale(def.scaleMode);
    }

    applyTheme(targetTheme, false);
    applyWeather(currentWeather, false, true);
    syncAutoWeatherButton();
    syncEnvLockUI();
    updateModeButtons();
    buildLevelBar();
    updateHud();
    triggerSceneTransition();
    if (def.id === 0 && mode === 'story' && introPhase === 'done') {
      window.setTimeout(startLevel1Tutorial, 350);
    } else {
      clearLevel1Tutorial();
    }
  }

  function loadLevel(index, keepTheme) {
    if (index < 0 || index >= LEVELS.length) return;
    currentLevelIdx = index;
    startStateFromDef(LEVELS[currentLevelIdx], 'story', keepTheme);
  }

  function startDailyLevel(keepTheme) {
    if (typeof Physics.generateDailyLevel !== 'function') return;
    var def = Physics.generateDailyLevel();
    startStateFromDef(def, 'daily', keepTheme);
    showToast('已展卷：' + def.name);
  }

  function startRandomLevel(keepTheme) {
    if (typeof Physics.generateRandomLevel !== 'function') return;
    var seed = Date.now() ^ Math.floor(Math.random() * 1e9);
    var def = Physics.generateRandomLevel(seed);
    startStateFromDef(def, 'random', keepTheme);
    showToast('随缘一卷，祝君清渡');
  }

  function startEndlessMode(keepTheme) {
    var def = typeof Physics.createEndlessLevelDef === 'function'
      ? Physics.createEndlessLevelDef()
      : LEVELS[0];
    startStateFromDef(def, 'endless', keepTheme);
    showToast('无尽寻花开始！60秒采撷落英');
  }

  function ensurePreviewKoiSpine(previewState, sourceKoi) {
    if (!previewState) return;
    previewState.editorMode = true;
    var list = Array.isArray(previewState.koi) && previewState.koi.length
      ? previewState.koi
      : (Array.isArray(sourceKoi) ? sourceKoi : []);
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      if (!k) continue;
      var sz = Math.max(13, k.size || 14);
      var ang = typeof k.angle === 'number' ? k.angle : 0;
      k.size = sz;
      k.angle = ang;
      if (k.variant === undefined) k.variant = i % 5;
      if (!Array.isArray(k.segs) || k.segs.length < 9) {
        var segs = [];
        var step = sz * 0.44;
        for (var j = 0; j < 9; j++) {
          var curve = Math.sin(j * 0.68 + i * 1.1) * (sz * 0.14);
          segs.push({
            x: k.x - Math.cos(ang) * j * step - Math.sin(ang) * curve,
            y: k.y - Math.sin(ang) * j * step + Math.cos(ang) * curve
          });
        }
        k.segs = segs;
      }
    }
    previewState.koi = list;
  }

  function enterEditorMode() {
    if (!Workshop || typeof Workshop.createEditorState !== 'function') return;
    if (!editorState) {
      editorState = Workshop.createEditorState();
    }
    if (editorNameInput) editorNameInput.value = editorState.name || '';
    if (editorPoemInput) editorPoemInput.value = editorState.poem || '';
    var previewDef = Workshop.buildPlayableLevel(editorState);
    startStateFromDef(previewDef, 'editor', true);
    if (state) {
      state.autoWeather = false;
      ensurePreviewKoiSpine(state, editorState.koi);
    }
  }

  function refreshEditorPreview() {
    if (!Workshop || !editorState) return;
    if (editorNameInput) editorState.name = editorNameInput.value.trim() || '自绘孤舟';
    if (editorPoemInput) editorState.poem = editorPoemInput.value.trim();
    var previewDef = Workshop.buildPlayableLevel(editorState);
    currentLevelDef = previewDef;
    state = Physics.createLevelState(previewDef, currentWeather);
    state.autoWeather = false;
    ensurePreviewKoiSpine(state, editorState.koi);
    if (levelNameBadge) levelNameBadge.textContent = previewDef.name;
    updateHud();
  }

  function exportPainting() {
    if (!state || !renderer || typeof renderer.exportPaintingPNG !== 'function') {
      showToast('当前暂无法存画');
      return;
    }
    var comment = lastWinComment ||
      (Workshop && typeof Workshop.generateComment === 'function'
        ? Workshop.generateComment(state, computeRank(state.rippleCount || 0, state.def.par || 0))
        : '一叶轻舟入画来，清波碎影落花开');
    try {
      var dataUrl = renderer.exportPaintingPNG(state, {
        comment: comment,
        showTrail: true
      });
      if (!dataUrl) {
        showToast('拓印失败，请重试');
        return;
      }
      var link = document.createElement('a');
      link.download = '墨韵渡舟-茂池.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('已拓印保存：墨韵渡舟-茂池.png');
      runAchievementCheck({ exported: true });
      if (poet && typeof poet.react === 'function') {
        poet.react('export', {});
      }
    } catch (_) {
      showToast('浏览器限制了本地画作导出');
    }
  }

  function togglePoet() {
    poetVisible = !poetVisible;
    if (poet && typeof poet.setVisible === 'function') {
      poet.setVisible(poetVisible);
    } else if (poet && typeof poet.toggle === 'function') {
      poet.toggle();
    }
    if (btnPoet) {
      btnPoet.classList.toggle('active-soft', poetVisible);
      btnPoet.setAttribute('aria-pressed', String(poetVisible));
    }
    showToast(poetVisible ? '诗仙小生已入席' : '小生暂退幕后');
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (sound && typeof sound.ensure === 'function') sound.ensure();
    if (sound && typeof sound.setMuted === 'function') sound.setMuted(isMuted);
    if (poet && typeof poet.setMuted === 'function') poet.setMuted(isMuted);
    if (btnMute) {
      btnMute.classList.toggle('is-muted', isMuted);
      btnMute.setAttribute('aria-pressed', String(isMuted));
    }
    if (muteGlyph) muteGlyph.textContent = isMuted ? '✕' : '♪';
    if (muteLabel) muteLabel.textContent = isMuted ? '已静音' : '音效';
    showToast(isMuted ? '音效已静音' : '音效已开启');
  }

  function getWorldCoords(ev) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = WORLD_W / (rect.width || WORLD_W);
    var scaleY = WORLD_H / (rect.height || WORLD_H);
    var x = (ev.clientX - rect.left) * scaleX;
    var y = (ev.clientY - rect.top) * scaleY;
    return {
      x: Math.max(0, Math.min(WORLD_W, x)),
      y: Math.max(0, Math.min(WORLD_H, y))
    };
  }

  function startCharge(ev) {
    if (!state || state.won) return;
    if (ev.button !== undefined && ev.button !== 0) return;

    if (sound && typeof sound.ensure === 'function') {
      sound.ensure();
      if (typeof sound.setWeather === 'function') {
        sound.setWeather(state.weather || currentWeather);
      }
    }

    var pt = getWorldCoords(ev);

    // Editor mode: click places/erases object instead of spawning ripples
    if (currentMode === 'editor' && Workshop && typeof Workshop.applyEditorTool === 'function') {
      if (!editorState) editorState = Workshop.createEditorState();
      Workshop.applyEditorTool(editorState, editorTool, pt.x, pt.y);
      refreshEditorPreview();
      return;
    }

    if (currentMode === 'endless' && state.endlessData && state.endlessData.ended) return;

    activePointerId = ev.pointerId;
    state.charge = {
      x: pt.x,
      y: pt.y,
      startTime: performance.now(),
      power: 0
    };

    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (_) {
        // Ignore capture failure
      }
    }
  }

  function moveCharge(ev) {
    if (!state || !state.charge || ev.pointerId !== activePointerId) return;
    var pt = getWorldCoords(ev);
    state.charge.x = pt.x;
    state.charge.y = pt.y;
  }

  function releaseCharge(ev) {
    if (!state || !state.charge) return;
    if (activePointerId !== null && ev.pointerId !== undefined && ev.pointerId !== activePointerId) {
      return;
    }

    var now = performance.now();
    var elapsed = Math.max(0, now - state.charge.startTime);
    var power = Math.min(1, elapsed / CHARGE_DURATION_MS);
    var x = state.charge.x;
    var y = state.charge.y;

    state.charge = null;
    activePointerId = null;

    var res = Physics.spawnRipple(state, x, y, {
      player: true,
      charge: power
    });

    if (sound && typeof sound.playRipple === 'function') {
      var surface = (res && res.surface) || 'water';
      sound.playRipple(x / WORLD_W, y / WORLD_H, power, surface, Boolean(state.zen));
    }

    advanceLevel1Tutorial('ripple');

    // Subtle poetic teasing when player uses many ripples above par without finishing
    if (poet && typeof poet.react === 'function' && state && !state.zen && !state.endless && !state.won && state.def && state.def.par > 0) {
      var over = (state.rippleCount || 0) - state.def.par;
      if ((over === 3 || over === 6 || over === 10) && over > lastStruggleMilestone) {
        lastStruggleMilestone = over;
        poet.react('struggle', { over: over, ripples: state.rippleCount, par: state.def.par });
      }
    }

    runAchievementCheck();
    updateHud();
  }

  canvas.addEventListener('pointerdown', startCharge);
  canvas.addEventListener('pointermove', moveCharge);
  canvas.addEventListener('pointerup', releaseCharge);
  canvas.addEventListener('pointercancel', releaseCharge);
  canvas.addEventListener('pointerleave', function (ev) {
    if (state && state.charge && ev.pointerId === activePointerId) {
      releaseCharge(ev);
    }
  });
  canvas.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
  });

  // Topbar buttons
  if (btnExport) btnExport.addEventListener('click', exportPainting);
  if (btnPoet) btnPoet.addEventListener('click', togglePoet);
  if (btnMute) btnMute.addEventListener('click', toggleMute);

  if (btnDrawerToggle && envDrawer) {
    btnDrawerToggle.addEventListener('click', function () {
      var isOpen = envDrawer.classList.toggle('open');
      btnDrawerToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  if (btnSeals) {
    btnSeals.addEventListener('click', function () {
      renderSealsModal();
      renderFragmentsJournal();
      switchCollectionTab('seals');
      if (sealsModal) {
        sealsModal.classList.add('open');
        sealsModal.setAttribute('aria-hidden', 'false');
      }
    });
  }
  if (tabSeals) tabSeals.addEventListener('click', function () { switchCollectionTab('seals'); });
  if (tabFragments) tabFragments.addEventListener('click', function () { switchCollectionTab('fragments'); });
  if (btnDirectory) btnDirectory.addEventListener('click', openDirectoryModal);
  if (btnDirectoryClose) btnDirectoryClose.addEventListener('click', closeDirectoryModal);
  if (directoryModal) {
    directoryModal.addEventListener('click', function (ev) {
      if (ev.target === directoryModal) closeDirectoryModal();
    });
  }
  if (btnToggleProgressive) {
    btnToggleProgressive.addEventListener('click', function () {
      prefs.progressiveUnlock = !prefs.progressiveUnlock;
      savePrefs();
      renderDirectoryModal();
      buildLevelBar();
      showToast(prefs.progressiveUnlock ? '已开启顺序闯关模式' : '已解锁全部画卷，自由选关');
    });
  }
  if (btnModalReplayTrail) btnModalReplayTrail.addEventListener('click', startInkReplay);
  if (btnReplayBack) btnReplayBack.addEventListener('click', function () { stopInkReplay(true); });
  if (btnSealsClose) {
    btnSealsClose.addEventListener('click', function () {
      if (sealsModal) {
        sealsModal.classList.remove('open');
        sealsModal.setAttribute('aria-hidden', 'true');
      }
    });
  }
  if (sealsModal) {
    sealsModal.addEventListener('click', function (ev) {
      if (ev.target === sealsModal) {
        sealsModal.classList.remove('open');
        sealsModal.setAttribute('aria-hidden', 'true');
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', function () {
      if (sound && typeof sound.ensure === 'function') sound.ensure();
      if (currentMode === 'endless') startEndlessMode(true);
      else if (currentMode === 'daily') startDailyLevel(true);
      else if (currentMode === 'random') startRandomLevel(true);
      else if (currentMode === 'custom' && currentLevelDef) startStateFromDef(currentLevelDef, 'custom', true);
      else if (currentMode === 'editor') enterEditorMode();
      else loadLevel(currentLevelIdx, true);
    });
  }

  // Mode buttons
  if (btnModeDaily) btnModeDaily.addEventListener('click', function () { startDailyLevel(true); });
  if (btnModeReroll) btnModeReroll.addEventListener('click', function () { startRandomLevel(true); });
  if (btnModeEndless) btnModeEndless.addEventListener('click', function () { startEndlessMode(true); });
  if (btnModeEditor) {
    btnModeEditor.addEventListener('click', function () {
      if (currentMode === 'editor') {
        loadLevel(currentLevelIdx, true);
      } else {
        enterEditorMode();
      }
    });
  }

  // Editor buttons
  if (editorNameInput) {
    editorNameInput.addEventListener('input', function () {
      if (editorState) editorState.name = editorNameInput.value.trim() || '自绘孤舟';
      if (levelNameBadge && currentMode === 'editor') levelNameBadge.textContent = editorState.name;
    });
  }
  if (editorPoemInput) {
    editorPoemInput.addEventListener('input', function () {
      if (editorState) editorState.poem = editorPoemInput.value.trim();
    });
  }
  if (btnEditorClear) {
    btnEditorClear.addEventListener('click', function () {
      if (!Workshop) return;
      editorState = Workshop.createEditorState();
      if (editorNameInput) editorNameInput.value = '';
      if (editorPoemInput) editorPoemInput.value = '';
      refreshEditorPreview();
      showToast('已重置为空白画卷');
    });
  }
  if (btnEditorPlay) {
    btnEditorPlay.addEventListener('click', function () {
      if (!Workshop || !editorState) return;
      if (editorNameInput) editorState.name = editorNameInput.value.trim() || '自绘孤舟';
      if (editorPoemInput) editorState.poem = editorPoemInput.value.trim();
      var playable = Workshop.buildPlayableLevel(editorState);
      startStateFromDef(playable, 'custom', true);
      runAchievementCheck({ customPlayed: true });
      showToast('下水试玩：' + playable.name);
    });
  }

  // Modal controls
  if (btnModalExport) btnModalExport.addEventListener('click', exportPainting);
  if (btnModalReplay) {
    btnModalReplay.addEventListener('click', function () {
      if (sound && typeof sound.ensure === 'function') sound.ensure();
      if (currentMode === 'endless') startEndlessMode(true);
      else if (currentMode === 'daily') startDailyLevel(true);
      else if (currentMode === 'random') startRandomLevel(true);
      else if (currentMode === 'custom' && currentLevelDef) startStateFromDef(currentLevelDef, 'custom', true);
      else loadLevel(currentLevelIdx, true);
    });
  }
  if (btnModalNext) {
    btnModalNext.addEventListener('click', function () {
      if (sound && typeof sound.ensure === 'function') sound.ensure();
      if (currentMode === 'endless') {
        startEndlessMode(true);
      } else if (currentMode === 'daily' || currentMode === 'random') {
        startRandomLevel(true);
      } else if (currentMode === 'custom') {
        loadLevel(0, false);
      } else {
        var nextIdx = (currentLevelIdx + 1) % LEVELS.length;
        loadLevel(nextIdx, false);
      }
    });
  }

  var introPhase = 'waiting'; // 'waiting' | 'playing' | 'unrolling' | 'done'
  var introStartMs = 0;
  var introRafId = 0;
  var introUnrollTimer = 0;
  var introLastAct = 0;
  var INTRO_DURATION_MS = 9200;

  function resizeIntroCanvas() {
    if (!introCanvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, window.innerWidth || 960);
    var h = Math.max(240, window.innerHeight || 560);
    if (introCanvas.width !== Math.round(w * dpr) || introCanvas.height !== Math.round(h * dpr)) {
      introCanvas.width = Math.round(w * dpr);
      introCanvas.height = Math.round(h * dpr);
    }
  }

  function setIntroAct(actIndex) {
    if (introAct1) introAct1.classList.toggle('is-active', actIndex === 1);
    if (introAct2) introAct2.classList.toggle('is-active', actIndex === 2);
    if (introAct3) introAct3.classList.toggle('is-active', actIndex === 3);
    if (introDot1) introDot1.classList.toggle('is-active', actIndex === 1);
    if (introDot2) introDot2.classList.toggle('is-active', actIndex === 2);
    if (introDot3) introDot3.classList.toggle('is-active', actIndex === 3);

    if (actIndex !== introLastAct && actIndex > 0) {
      introLastAct = actIndex;
      if (sound && typeof sound.ensure === 'function') {
        sound.ensure();
        if (actIndex === 1 && typeof sound.playRipple === 'function') {
          sound.playRipple(0.5, 0.5, 0.35, 'water', false);
        } else if (actIndex === 2 && typeof sound.playEchoResonate === 'function') {
          sound.playEchoResonate(0.55, 0.5);
        } else if (actIndex === 3 && typeof sound.playLanternLit === 'function') {
          sound.playLanternLit();
        }
      }
    }
  }

  function renderIntroFrame(elapsedMs, isIdle) {
    if (!introCanvas) return;
    resizeIntroCanvas();
    var ctx = introCanvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = introCanvas.width / dpr;
    var H = introCanvas.height / dpr;
    var t = Math.max(0, elapsedMs) / 1000;
    var prog = isIdle ? 0 : Math.min(1, Math.max(0, elapsedMs) / INTRO_DURATION_MS);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Warm full-viewport Xuan paper base
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f5eedf');
    bg.addColorStop(0.55, '#ede2cb');
    bg.addColorStop(1, '#e1d3b5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Distant layered Song celadon mountains
    var mAlpha = isIdle ? 0.14 : Math.min(0.24, 0.1 + t * 0.06);
    ctx.fillStyle = 'rgba(68, 102, 100, ' + mAlpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.38);
    ctx.quadraticCurveTo(W * 0.2, H * 0.16, W * 0.42, H * 0.30);
    ctx.quadraticCurveTo(W * 0.66, H * 0.13, W * 0.86, H * 0.28);
    ctx.quadraticCurveTo(W * 0.94, H * 0.24, W, H * 0.32);
    ctx.lineTo(W, H * 0.48);
    ctx.lineTo(0, H * 0.48);
    ctx.closePath();
    ctx.fill();

    // Soft drifting mist bands
    for (var m = 0; m < 3; m++) {
      var mx = ((t * (14 + m * 5) + m * W * 0.38) % (W + 360)) - 180;
      var my = H * (0.28 + m * 0.22) + Math.sin(t * 0.6 + m) * 14;
      var mg = ctx.createRadialGradient(mx, my, 10, mx, my, 220);
      mg.addColorStop(0, 'rgba(255, 252, 244, 0.26)');
      mg.addColorStop(1, 'rgba(255, 252, 244, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 220, 0, Math.PI * 2);
      ctx.fill();
    }

    // Concentric ink-drop ripples
    var cx = W * 0.5;
    var cy = H * 0.54;
    var maxRad = Math.min(W, H) * 0.55;
    for (var i = 0; i < 4; i++) {
      var rpT = isIdle ? (t * 0.45 + i * 1.4) : (t - i * 0.82);
      if (rpT <= 0) continue;
      var rad = (rpT * 88) % maxRad;
      var alpha = Math.max(0, (1 - rad / maxRad) * (isIdle ? 0.16 : 0.36));
      ctx.strokeStyle = i === 2
        ? 'rgba(46, 138, 130, ' + alpha.toFixed(3) + ')'
        : 'rgba(38, 42, 46, ' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 2.2 * (1 - rad / (maxRad * 1.15));
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!isIdle) {
      // Act 1 ink bloom at center
      if (t < 3.4) {
        var bloomR = Math.max(2, Math.min(30, t * 16));
        var bloomA = Math.max(0, 0.48 * (1 - t / 3.4));
        var g = ctx.createRadialGradient(cx, cy, 1, cx, cy, bloomR * 2.6);
        g.addColorStop(0, 'rgba(32, 36, 40, ' + bloomA.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(32, 36, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, bloomR * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Act 2+: Origami paper boat gliding across the viewport
      if (t > 2.2) {
        var bt = Math.min(1, (t - 2.2) / 6.0);
        var bx = W * 0.12 + bt * W * 0.74;
        var by = H * 0.68 + Math.sin(t * 2.2) * 16;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.cos(t * 2.2) * 0.08);
        ctx.fillStyle = '#fcf8ee';
        ctx.strokeStyle = 'rgba(44, 40, 34, 0.68)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.lineTo(10, 14);
        ctx.lineTo(-20, 11);
        ctx.lineTo(-26, 0);
        ctx.lineTo(-20, -11);
        ctx.lineTo(10, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Act 3 warm harbor lantern glow on right
      if (t > 5.8) {
        var la = Math.min(1, (t - 5.8) / 1.8);
        var lg = ctx.createRadialGradient(W * 0.82, H * 0.52, 6, W * 0.82, H * 0.52, 200);
        lg.addColorStop(0, 'rgba(246, 178, 72, ' + (0.36 * la).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(246, 178, 72, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(W * 0.82, H * 0.52, 200, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting crimson blossom petals
    var petalCount = isIdle ? 8 : 16;
    for (var p = 0; p < petalCount; p++) {
      var px = ((p * 113 + t * (26 + (p % 3) * 12)) % (W + 40)) - 20;
      var py = ((p * 79 + t * (15 + (p % 4) * 6) + Math.sin(t * 1.6 + p) * 18) % (H + 20)) - 10;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.3 + p);
      ctx.fillStyle = p % 3 === 0 ? 'rgba(222, 118, 108, 0.52)' : 'rgba(194, 65, 52, 0.56)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  var introUsingVideo = false;

  function unrollIntoGame() {
    if (introPhase === 'unrolling' || introPhase === 'done') return;
    introPhase = 'unrolling';
    introUsingVideo = false;
    if (introVideo) {
      try { introVideo.pause(); } catch (_) {}
    }
    if (introRafId) {
      window.cancelAnimationFrame(introRafId);
      introRafId = 0;
    }
    setIntroAct(0);
    if (sound && typeof sound.playGateOpen === 'function') {
      sound.playGateOpen();
    }
    if (introScreen) {
      introScreen.classList.remove('is-waiting', 'is-playing', 'has-video');
      introScreen.classList.add('is-unrolling');
    }
    triggerSceneTransition();
    if (introUnrollTimer) window.clearTimeout(introUnrollTimer);
    introUnrollTimer = window.setTimeout(function () {
      introPhase = 'done';
      if (introScreen) {
        introScreen.classList.remove('is-unrolling');
        introScreen.classList.add('is-done');
        introScreen.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('intro-active');
      if (state && state.def && state.def.id === 0 && currentMode === 'story') {
        window.setTimeout(startLevel1Tutorial, 400);
      }
    }, 1160);
  }

  function beginIntroPlayback() {
    if (introPhase !== 'waiting') return;
    introPhase = 'playing';
    introLastAct = 0;
    introStartMs = performance.now();
    if (sound && typeof sound.ensure === 'function') sound.ensure();
    if (introScreen) {
      introScreen.classList.remove('is-waiting', 'is-unrolling', 'is-done');
      introScreen.classList.add('is-playing');
    }
    setIntroAct(1);

    // Prefer the real Song-painting intro video; seamlessly fall back to Canvas if unavailable
    if (introVideo) {
      introUsingVideo = false;
      try {
        introVideo.currentTime = 0;
        introVideo.muted = Boolean(isMuted);
        var playPromise = introVideo.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            if (introPhase === 'playing') {
              introUsingVideo = true;
              if (introScreen) introScreen.classList.add('has-video');
            }
          }).catch(function () {
            introUsingVideo = false;
            if (introScreen) introScreen.classList.remove('has-video');
          });
        } else {
          introUsingVideo = true;
          if (introScreen) introScreen.classList.add('has-video');
        }
      } catch (_) {
        introUsingVideo = false;
      }
    }
  }

  if (introVideo) {
    introVideo.addEventListener('ended', function () {
      if (introPhase === 'playing') {
        unrollIntoGame();
      }
    });
    introVideo.addEventListener('error', function () {
      introUsingVideo = false;
      if (introScreen) introScreen.classList.remove('has-video');
    });
  }

  function openIntroScreen(autoPlay) {
    if (!introScreen) {
      introPhase = 'done';
      document.body.classList.remove('intro-active');
      return;
    }
    if (introUnrollTimer) {
      window.clearTimeout(introUnrollTimer);
      introUnrollTimer = 0;
    }
    if (introRafId) {
      window.cancelAnimationFrame(introRafId);
      introRafId = 0;
    }
    introPhase = 'waiting';
    introLastAct = 0;
    introStartMs = performance.now();
    document.body.classList.add('intro-active');
    introScreen.classList.remove('is-playing', 'is-unrolling', 'is-done');
    introScreen.classList.add('is-waiting');
    introScreen.setAttribute('aria-hidden', 'false');
    setIntroAct(0);

    if (autoPlay) {
      beginIntroPlayback();
    }

    function stepIntro(nowMs) {
      if (introPhase === 'unrolling' || introPhase === 'done') return;
      var elapsed = Math.max(0, nowMs - introStartMs);
      if (introPhase === 'waiting') {
        renderIntroFrame(elapsed, true);
      } else if (introPhase === 'playing') {
        if (introUsingVideo && introVideo && introVideo.duration && isFinite(introVideo.duration)) {
          var vt = introVideo.currentTime || 0;
          var vd = introVideo.duration || 8;
          if (vt < vd * 0.34) setIntroAct(1);
          else if (vt < vd * 0.72) setIntroAct(2);
          else setIntroAct(3);
        } else {
          if (elapsed < 3000) setIntroAct(1);
          else if (elapsed < 6400) setIntroAct(2);
          else setIntroAct(3);

          renderIntroFrame(elapsed, false);

          if (elapsed >= INTRO_DURATION_MS) {
            unrollIntoGame();
            return;
          }
        }
      }
      introRafId = window.requestAnimationFrame(stepIntro);
    }

    introRafId = window.requestAnimationFrame(stepIntro);
  }

  if (btnIntroPlay) {
    btnIntroPlay.addEventListener('click', function (ev) {
      ev.stopPropagation();
      beginIntroPlayback();
    });
  }
  if (btnIntroSkip) {
    btnIntroSkip.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (sound && typeof sound.ensure === 'function') sound.ensure();
      unrollIntoGame();
    });
  }
  if (btnReplayIntro) {
    btnReplayIntro.addEventListener('click', function () {
      openIntroScreen(false);
    });
  }

  // Keyboard shortcuts
  window.addEventListener('keydown', function (ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var key = ev.key;
    if (introPhase === 'waiting') {
      if (key === 'Enter' || key === ' ') {
        ev.preventDefault();
        beginIntroPlayback();
      } else if (key === 'Escape') {
        ev.preventDefault();
        unrollIntoGame();
      }
      return;
    }
    if (introPhase === 'playing') {
      if (key === 'Enter' || key === ' ' || key === 'Escape') {
        ev.preventDefault();
        unrollIntoGame();
      }
      return;
    }
    if (introPhase === 'unrolling') return;
    if (key === 'Escape' && state && state.replay && state.replay.active) {
      ev.preventDefault();
      stopInkReplay(true);
      return;
    }
    if (key === 'Escape' && directoryModal && directoryModal.classList.contains('open')) {
      ev.preventDefault();
      closeDirectoryModal();
      return;
    }
    if (key === 'r' || key === 'R') {
      ev.preventDefault();
      if (currentMode === 'endless') startEndlessMode(true);
      else if (currentMode === 'daily') startDailyLevel(true);
      else if (currentMode === 'random') startRandomLevel(true);
      else if (currentMode === 'custom' && currentLevelDef) startStateFromDef(currentLevelDef, 'custom', true);
      else loadLevel(currentLevelIdx, true);
    } else if (key === 'm' || key === 'M') {
      ev.preventDefault();
      toggleMute();
    } else if (key >= '1' && key <= '9') {
      var idx = parseInt(key, 10) - 1;
      if (idx >= 0 && idx < LEVELS.length && isLevelUnlocked(idx)) {
        ev.preventDefault();
        loadLevel(idx, false);
      }
    } else if (key === '0' && LEVELS.length >= 1) {
      ev.preventDefault();
      loadLevel(LEVELS.length - 1, false);
    }
  });

  // Physics callbacks
  var stepCallbacks = {
    onPetal: function (collectedCount) {
      if (sound && typeof sound.playPetal === 'function') {
        sound.playPetal(Math.max(0, (collectedCount || 1) - 1));
      }
      advanceLevel1Tutorial('petal');
      runAchievementCheck();
      updateHud();
    },
    onRandomEvent: function (kind) {
      var msgs = {
        bonusLotus: '奇遇 · 金莲浮波！拾之可减一步涟漪',
        rogueWave: '奇遇 · 水面忽起无主清波',
        koiGift: '奇遇 · 锦鲤嬉水轻推落花',
        inkButterfly: '奇遇 · 朱砂墨蝶引路'
      };
      if (msgs[kind]) showToast(msgs[kind]);
      if (kind === 'bonusLotus' && sound && typeof sound.playFragmentCollect === 'function') {
        sound.playFragmentCollect();
      }
      if (poet && typeof poet.react === 'function' && kind === 'bonusLotus') {
        poet.react('golden', {});
      }
    },
    onGoldenPetal: function () {
      if (sound && typeof sound.playGoldenPetal === 'function') {
        sound.playGoldenPetal();
      } else if (sound && typeof sound.playPetal === 'function') {
        sound.playPetal(4);
      }
      showToast('拾得金色莲华！+300分 · +6秒');
      if (poet && typeof poet.react === 'function') {
        poet.react('golden', {});
      }
      runAchievementCheck();
      updateHud();
    },
    onEndlessEnd: function (endlessData) {
      if (sound && typeof sound.playWin === 'function') {
        sound.playWin();
      }
      updateHud();
      openEndlessModal(endlessData);
    },
    onRockHit: function (strength) {
      if (sound && typeof sound.playRockHit === 'function') {
        sound.playRockHit(strength);
      }
    },
    onEchoResonate: function (x, y, charge) {
      if (sound && typeof sound.playEchoResonate === 'function') {
        sound.playEchoResonate((x || WORLD_W * 0.5) / WORLD_W, charge || 0);
      }
    },
    onLanternLit: function () {
      if (sound && typeof sound.playLanternLit === 'function') {
        sound.playLanternLit();
      }
      showToast('引路石灯已点亮');
    },
    onGateOpen: function () {
      if (sound && typeof sound.playGateOpen === 'function') {
        sound.playGateOpen();
      }
      showToast('墨竹闸门已开，轻舟可渡！', true);
    },
    onChimeStrike: function (chime, isCorrect) {
      if (sound && typeof sound.playChimeStrike === 'function') {
        sound.playChimeStrike(chime && chime.order, isCorrect, ((chime && chime.x) || WORLD_W * 0.5) / WORLD_W);
      }
      if (isCorrect) {
        showToast('编钟鸣响 · ' + (chime && chime.label ? chime.label : '') + '音准');
      } else {
        showToast('音序未合，请依「宫→商→角」重鸣');
      }
    },
    onFragmentCollect: function (frag) {
      if (frag && frag.id) {
        collectedFragments[frag.id] = true;
        saveFragments();
        updateSealCountUI();
        updateDirectorySummaryUI();
      }
      if (sound && typeof sound.playFragmentCollect === 'function') {
        sound.playFragmentCollect();
      }
      showToast('拾得残页诗笺 · 「' + (frag ? frag.title : '') + '」', true);
    },
    onKoiBoatHit: function (strength) {
      if (sound && typeof sound.playKoiBoatHit === 'function') {
        sound.playKoiBoatHit(strength);
      }
      if (poet && typeof poet.react === 'function') {
        poet.react('koiHit', { strength: strength });
      }
    },
    onKoiPetalBump: function () {
      if (sound && typeof sound.playKoiPetalBump === 'function') {
        sound.playKoiPetalBump();
      }
    },
    onHarborLocked: function () {
      showToast('尚有落花未拾，请先收齐水面落花再泊岸');
    },
    onWin: function () {
      advanceLevel1Tutorial('win');
      if (sound && typeof sound.playWin === 'function') {
        sound.playWin();
      }
      updateHud();
      openWinModal();
    },
    onRainRipple: function () {
      if (sound && typeof sound.playRainDrop === 'function') {
        sound.playRainDrop();
      }
    },
    onWeatherChange: function (nextW) {
      applyWeather(nextW, false, true);
      var meta = WEATHER_META[nextW];
      showToast('天时流转 · ' + (meta ? meta.toast : nextW));
      if (poet && typeof poet.react === 'function') {
        poet.react('weather', { weather: nextW });
      }
    }
  };

  function tick(nowMs) {
    if (!lastFrameTime) lastFrameTime = nowMs;
    var dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) / 1000));
    lastFrameTime = nowMs;

    if (state) {
      if (state.charge) {
        state.charge.power = Math.min(1, Math.max(0, (nowMs - state.charge.startTime) / CHARGE_DURATION_MS));
      }

      if (state.replay && state.replay.active) {
        stepInkReplay(dt);
      } else if (currentMode !== 'editor') {
        Physics.step(state, dt, stepCallbacks);
      }

      if (state.weather === 'wind' || state.weather === 'petals') {
        updateEnvBadge();
      }
      if (currentMode === 'endless' && state.endlessData) {
        updateHud();
      }

      renderer.render(state, nowMs / 1000);
    }

    window.requestAnimationFrame(tick);
  }

  // Interactive Calligraphy Ink-Brush Horizontal Scrollbar + Wheel Scroll for Level Bar
  function syncLevelBrush() {
    if (!levelBar || !levelBrushRail || !levelBrushThumb) return;
    var maxScroll = levelBar.scrollWidth - levelBar.clientWidth;
    if (maxScroll <= 4) {
      levelBrushRail.classList.add('is-hidden');
      return;
    }
    levelBrushRail.classList.remove('is-hidden');
    var railW = levelBrushRail.clientWidth || 1;
    var thumbW = levelBrushThumb.offsetWidth || 116;
    var travel = Math.max(0, railW - thumbW);
    var ratio = Math.max(0, Math.min(1, levelBar.scrollLeft / maxScroll));
    levelBrushThumb.style.transform = 'translateX(' + (ratio * travel).toFixed(1) + 'px)';
  }

  if (levelBar) {
    levelBar.addEventListener('scroll', syncLevelBrush, { passive: true });
    levelBar.addEventListener('wheel', function (ev) {
      var maxScroll = levelBar.scrollWidth - levelBar.clientWidth;
      if (maxScroll <= 4) return;
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
        ev.preventDefault();
        levelBar.scrollLeft += ev.deltaY;
      }
    }, { passive: false });
  }

  if (levelBrushRail && levelBrushThumb && levelBar) {
    var brushDragging = false;
    var brushStartX = 0;
    var brushStartScroll = 0;

    function scrollToRailClientX(clientX) {
      var rect = levelBrushRail.getBoundingClientRect();
      var thumbW = levelBrushThumb.offsetWidth || 116;
      var travel = Math.max(1, rect.width - thumbW);
      var pos = Math.max(0, Math.min(travel, clientX - rect.left - thumbW * 0.5));
      var maxScroll = Math.max(0, levelBar.scrollWidth - levelBar.clientWidth);
      levelBar.scrollLeft = (pos / travel) * maxScroll;
      syncLevelBrush();
    }

    levelBrushThumb.addEventListener('pointerdown', function (ev) {
      ev.stopPropagation();
      brushDragging = true;
      brushStartX = ev.clientX;
      brushStartScroll = levelBar.scrollLeft;
      try { levelBrushThumb.setPointerCapture(ev.pointerId); } catch (_) {}
    });

    levelBrushThumb.addEventListener('pointermove', function (ev) {
      if (!brushDragging) return;
      var rect = levelBrushRail.getBoundingClientRect();
      var thumbW = levelBrushThumb.offsetWidth || 116;
      var travel = Math.max(1, rect.width - thumbW);
      var maxScroll = Math.max(0, levelBar.scrollWidth - levelBar.clientWidth);
      var dx = ev.clientX - brushStartX;
      levelBar.scrollLeft = Math.max(0, Math.min(maxScroll, brushStartScroll + (dx / travel) * maxScroll));
      syncLevelBrush();
    });

    function endBrushDrag() { brushDragging = false; }
    levelBrushThumb.addEventListener('pointerup', endBrushDrag);
    levelBrushThumb.addEventListener('pointercancel', endBrushDrag);

    levelBrushRail.addEventListener('pointerdown', function (ev) {
      scrollToRailClientX(ev.clientX);
    });

    window.addEventListener('resize', syncLevelBrush, { passive: true });
  }

  // Initialize
  buildSwitchers();
  buildEditorToolbar();
  updateSealCountUI();
  loadLevel(0, false);
  openIntroScreen(false);
  window.setTimeout(syncLevelBrush, 60);

  window.requestAnimationFrame(tick);
})();
