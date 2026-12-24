(function (global) {
  'use strict';

  var NS = (global.InkRipple = global.InkRipple || {});

  // Deterministic pseudo-random helper for organic rock & paper textures
  function mulberry32(seed) {
    var a = (seed >>> 0) || 1337;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // 5 Song-painting sumi-ink watercolor Koi palettes matched to intro.mp4 art direction
  var KOI_PALETTES = [
    // 0: Silvery Sumi Ink-Wash Koi (signature video look: pearl-mist body + soft charcoal sumi clouds)
    {
      name: 'sumi-pearl',
      body: '#dad6cc',
      bellyShade: 'rgba(92, 96, 98, 0.30)',
      primary: 'rgba(38, 42, 46, 0.80)',
      secondary: 'rgba(84, 90, 94, 0.52)',
      fin: 'rgba(218, 216, 210, 0.50)',
      finRay: 'rgba(64, 70, 74, 0.38)',
      dorsal: 'rgba(54, 60, 64, 0.42)',
      inkOutline: 'rgba(42, 46, 50, 0.42)',
      barbel: 'rgba(58, 62, 66, 0.58)'
    },
    // 1: Mist-Ink & Soft Cinnabar Accent Koi (sumi-silver with subtle mineral vermilion ink dot)
    {
      name: 'ink-cinnabar',
      body: '#e6e0d2',
      bellyShade: 'rgba(116, 110, 100, 0.26)',
      primary: 'rgba(176, 62, 50, 0.78)',
      secondary: 'rgba(42, 46, 50, 0.74)',
      fin: 'rgba(226, 222, 212, 0.52)',
      finRay: 'rgba(84, 80, 76, 0.36)',
      dorsal: 'rgba(96, 90, 84, 0.38)',
      inkOutline: 'rgba(48, 44, 40, 0.38)',
      barbel: 'rgba(72, 66, 60, 0.55)'
    },
    // 2: Deep Charcoal Sumi Koi (dark ink body + misty silver belly & delicate veil fins)
    {
      name: 'charcoal-sumi',
      body: '#3e4347',
      bellyShade: 'rgba(18, 20, 22, 0.44)',
      primary: 'rgba(22, 25, 28, 0.86)',
      secondary: '#d8d2c5',
      fin: 'rgba(142, 148, 152, 0.44)',
      finRay: 'rgba(212, 210, 204, 0.34)',
      dorsal: 'rgba(180, 184, 188, 0.30)',
      inkOutline: 'rgba(20, 22, 24, 0.50)',
      barbel: 'rgba(176, 174, 168, 0.52)'
    },
    // 3: Muted Antique-Gold & Ink Koi (champagne-ochre ink wash)
    {
      name: 'antique-ochre',
      body: '#dfd2b4',
      bellyShade: 'rgba(128, 108, 76, 0.28)',
      primary: 'rgba(168, 126, 58, 0.72)',
      secondary: 'rgba(54, 52, 48, 0.58)',
      fin: 'rgba(228, 218, 194, 0.50)',
      finRay: 'rgba(112, 92, 60, 0.36)',
      dorsal: 'rgba(146, 116, 68, 0.36)',
      inkOutline: 'rgba(66, 56, 42, 0.38)',
      barbel: 'rgba(92, 76, 52, 0.54)'
    },
    // 4: Pure Xuan-Mist Watercolor Koi (translucent silver-grey ink silhouette)
    {
      name: 'mist-ink',
      body: '#cfd0cb',
      bellyShade: 'rgba(98, 104, 106, 0.26)',
      primary: 'rgba(52, 58, 62, 0.76)',
      secondary: 'rgba(94, 102, 106, 0.46)',
      fin: 'rgba(208, 212, 212, 0.46)',
      finRay: 'rgba(66, 74, 78, 0.36)',
      dorsal: 'rgba(72, 80, 84, 0.38)',
      inkOutline: 'rgba(46, 52, 56, 0.40)',
      barbel: 'rgba(60, 66, 70, 0.54)'
    }
  ];

  // Theme color tokens
  var THEME_TOKENS = {
    paper: {
      isDark: false,
      ink: '36, 33, 30',
      inkSoft: '72, 68, 62',
      mist: '245, 240, 228',
      waterLine: '88, 96, 100',
      shadow: 'rgba(38, 34, 28, 0.14)',
      foam: 'rgba(255, 252, 244, 0.45)',
      poem: 'rgba(45, 40, 36, 0.56)',
      rain: 'rgba(68, 78, 86, 0.34)',
      wind: 'rgba(92, 102, 106, 0.24)'
    },
    mist: {
      isDark: false,
      ink: '32, 46, 52',
      inkSoft: '64, 84, 92',
      mist: '228, 238, 240',
      waterLine: '62, 88, 96',
      shadow: 'rgba(24, 38, 44, 0.16)',
      foam: 'rgba(235, 246, 248, 0.44)',
      poem: 'rgba(34, 52, 58, 0.58)',
      rain: 'rgba(54, 78, 88, 0.38)',
      wind: 'rgba(72, 98, 106, 0.26)'
    },
    moon: {
      isDark: true,
      ink: '198, 218, 238',
      inkSoft: '142, 174, 206',
      mist: '112, 152, 198',
      waterLine: '148, 186, 226',
      shadow: 'rgba(2, 6, 14, 0.42)',
      foam: 'rgba(182, 214, 248, 0.26)',
      poem: 'rgba(216, 230, 246, 0.58)',
      rain: 'rgba(186, 214, 246, 0.36)',
      wind: 'rgba(168, 204, 240, 0.24)'
    }
  };

  function Renderer(canvas, worldW, worldH) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = worldW || NS.WORLD_W || 960;
    this.H = worldH || NS.WORLD_H || 560;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.theme = 'paper';
    this.bgCache = {};
    this.rockCache = new WeakMap();
    this._boatWake = [];
    this._lastLevelId = null;
    this._transitionStart = -999;

    // Living micro-VFX pools (pre-allocated, zero per-frame allocation)
    this._weeds = [];
    this._dragonflies = [];
    this._fireflies = [];
    this._initLivingVFX();

    // Procedural fallback pools for weather if state arrays are absent
    this._fallbackRain = [];
    this._fallbackWind = [];
    this._fallbackPetals = [];
    this._fallbackSnow = [];
    this._fallbackMotes = [];
    this._fallbackMist = [];
    this._initFallbackWeather();
    this._syncCanvasResolution();
  }

  Renderer.prototype._syncCanvasResolution = function () {
    var targetW = Math.round(this.W * this.dpr);
    var targetH = Math.round(this.H * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  };

  Renderer.prototype._initFallbackWeather = function () {
    var rng = mulberry32(90210);
    for (var i = 0; i < 64; i++) {
      this._fallbackRain.push({
        x: rng() * this.W,
        y: rng() * this.H,
        len: 12 + rng() * 14,
        speed: 360 + rng() * 160,
        alpha: 0.25 + rng() * 0.45
      });
    }
    for (var j = 0; j < 14; j++) {
      this._fallbackWind.push({
        x: rng() * this.W,
        y: rng() * this.H,
        len: 65 + rng() * 95,
        speed: 85 + rng() * 70,
        phase: rng() * Math.PI * 2,
        amp: 6 + rng() * 10
      });
    }
    for (var k = 0; k < 28; k++) {
      this._fallbackPetals.push({
        x: rng() * this.W,
        y: rng() * this.H,
        speed: 42 + rng() * 58,
        drift: 16 + rng() * 24,
        phase: rng() * Math.PI * 2,
        size: 3.4 + rng() * 2.8,
        blush: rng() < 0.45
      });
    }
    for (var s = 0; s < 58; s++) {
      this._fallbackSnow.push({
        x: rng() * this.W,
        y: rng() * this.H,
        r: 1.4 + rng() * 2.6,
        speed: 22 + rng() * 28,
        sway: 14 + rng() * 22,
        phase: rng() * Math.PI * 2,
        alpha: 0.35 + rng() * 0.45
      });
    }
    for (var m = 0; m < 28; m++) {
      this._fallbackMotes.push({
        x: rng() * this.W,
        y: rng() * this.H,
        r: 1.2 + rng() * 2.2,
        phase: rng() * Math.PI * 2,
        speed: 0.8 + rng() * 1.4
      });
    }
    for (var b = 0; b < 6; b++) {
      this._fallbackMist.push({
        x: rng() * this.W,
        y: 80 + b * 82,
        rx: 185 + rng() * 120,
        ry: 38 + rng() * 26,
        speed: 8 + rng() * 9,
        phase: rng() * Math.PI * 2
      });
    }
  };

  Renderer.prototype.setTheme = function (theme) {
    if (THEME_TOKENS[theme]) {
      this.theme = theme;
    } else {
      this.theme = 'paper';
    }
    this._getBackground(this.theme);
  };

  Renderer.prototype.getTheme = function () {
    return this.theme;
  };

  // ============================================================
  // Offscreen Cached Theme Backgrounds (paper / mist / moon)
  // ============================================================
  Renderer.prototype._getBackground = function (theme) {
    if (this.bgCache[theme]) return this.bgCache[theme];

    var off = document.createElement('canvas');
    off.width = this.W;
    off.height = this.H;
    var c = off.getContext('2d');
    var W = this.W;
    var H = this.H;

    if (theme === 'paper') {
      this._paintPaperBg(c, W, H);
    } else if (theme === 'mist') {
      this._paintMistBg(c, W, H);
    } else {
      this._paintMoonBg(c, W, H);
    }

    this._paintScrollFrame(c, W, H, theme);
    this.bgCache[theme] = off;
    return off;
  };

  Renderer.prototype._paintPaperFibers = function (c, W, H, seed, darkAlpha, lightAlpha) {
    var rng = mulberry32(seed);
    c.save();
    // Fine Xuan-paper fibers
    for (var i = 0; i < 420; i++) {
      var x = rng() * W;
      var y = rng() * H;
      var len = 5 + rng() * 18;
      var ang = rng() * Math.PI * 2;
      c.strokeStyle = i % 2 === 0
        ? 'rgba(90, 74, 52, ' + (rng() * darkAlpha).toFixed(3) + ')'
        : 'rgba(255, 252, 245, ' + (rng() * lightAlpha).toFixed(3) + ')';
      c.lineWidth = 0.6 + rng() * 0.7;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      c.stroke();
    }
    // Mottled organic pigment washes
    for (var m = 0; m < 16; m++) {
      var mx = rng() * W;
      var my = rng() * H;
      var mr = 60 + rng() * 150;
      var g = c.createRadialGradient(mx, my, 4, mx, my, mr);
      g.addColorStop(0, 'rgba(138, 120, 92, ' + (0.02 + rng() * 0.025).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(138, 120, 92, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  Renderer.prototype._paintMountainRange = function (c, W, baseY, peakAmp, seed, colorTop, colorBot) {
    var rng = mulberry32(seed);
    var steps = 28;
    var dx = W / steps;
    c.save();
    c.beginPath();
    c.moveTo(0, baseY + 80);
    var prevY = baseY - rng() * peakAmp * 0.5;
    c.lineTo(0, prevY);
    for (var i = 1; i <= steps; i++) {
      var x = i * dx;
      var envelope = Math.sin((i / steps) * Math.PI);
      var targetY = baseY - (0.25 + 0.75 * envelope) * (peakAmp * (0.35 + rng() * 0.65));
      var midX = x - dx * 0.5;
      var midY = (prevY + targetY) * 0.5 - (rng() - 0.5) * 14;
      c.quadraticCurveTo(midX, midY, x, targetY);
      prevY = targetY;
    }
    c.lineTo(W, baseY + 90);
    c.closePath();

    var grad = c.createLinearGradient(0, baseY - peakAmp, 0, baseY + 65);
    grad.addColorStop(0, colorTop);
    grad.addColorStop(1, colorBot);
    c.fillStyle = grad;
    c.fill();
    c.restore();
  };

  Renderer.prototype._initLivingVFX = function () {
    var rng = mulberry32(202612);
    // 5 faint underwater aquatic weed clusters anchored away from exact center
    var weedSpots = [
      { x: 118, y: 472 }, { x: 245, y: 96 }, { x: 486, y: 506 },
      { x: 742, y: 114 }, { x: 856, y: 458 }
    ];
    for (var i = 0; i < weedSpots.length; i++) {
      var blades = [];
      var count = 4 + (i % 3);
      for (var b = 0; b < count; b++) {
        blades.push({
          angle: -Math.PI * 0.5 + (b - (count - 1) * 0.5) * 0.28 + (rng() - 0.5) * 0.14,
          len: 26 + rng() * 24,
          phase: rng() * Math.PI * 2,
          curve: (rng() - 0.5) * 14
        });
      }
      this._weeds.push({ x: weedSpots[i].x, y: weedSpots[i].y, blades: blades });
    }

    // 2 delicate cinnabar-winged ink dragonflies for calm/paper/petals moods
    for (var d = 0; d < 2; d++) {
      this._dragonflies.push({
        x: 160 + d * 560,
        y: 120 + d * 240,
        tx: 260 + d * 420,
        ty: 180 + d * 120,
        angle: rng() * Math.PI * 2,
        perched: false,
        perchTimer: 0,
        phase: rng() * Math.PI * 2,
        targetLotus: d
      });
    }

    // 8 warm golden fireflies for moon theme
    for (var f = 0; f < 8; f++) {
      this._fireflies.push({
        x: 140 + rng() * (this.W - 280),
        y: 90 + rng() * (this.H - 180),
        bx: 140 + rng() * (this.W - 280),
        by: 90 + rng() * (this.H - 180),
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 0.9,
        ox: 0,
        oy: 0
      });
    }
  };

  Renderer.prototype.triggerTransition = function () {
    this._transitionStart = performance.now() * 0.001;
  };

  Renderer.prototype._paintPaperBg = function (c, W, H) {
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#f4ecdc');
    g.addColorStop(0.5, '#efe5cf');
    g.addColorStop(1, '#e6d9bf');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Soft warm center vignette
    var rad = c.createRadialGradient(W * 0.48, H * 0.48, 60, W * 0.5, H * 0.5, W * 0.68);
    rad.addColorStop(0, 'rgba(255, 252, 244, 0.34)');
    rad.addColorStop(1, 'rgba(130, 112, 84, 0.14)');
    c.fillStyle = rad;
    c.fillRect(0, 0, W, H);

    // Distant Song-painting mountains with subtle mineral pigments (石青/石绿/淡赭)
    this._paintMountainRange(c, W, 146, 94, 101, 'rgba(92, 122, 120, 0.15)', 'rgba(238, 229, 208, 0)');
    this._paintMountainRange(c, W, 162, 72, 155, 'rgba(138, 124, 98, 0.09)', 'rgba(238, 229, 208, 0)');
    this._paintMountainRange(c, W, 170, 60, 202, 'rgba(66, 96, 94, 0.13)', 'rgba(238, 229, 208, 0)');

    // Ultra-subtle celadon/ochre atmospheric mineral pigment wash bands
    var mw1 = c.createRadialGradient(W * 0.24, 125, 10, W * 0.24, 125, 190);
    mw1.addColorStop(0, 'rgba(92, 134, 122, 0.065)');
    mw1.addColorStop(1, 'rgba(92, 134, 122, 0)');
    c.fillStyle = mw1;
    c.fillRect(0, 0, W * 0.55, 260);

    var mw2 = c.createRadialGradient(W * 0.78, 138, 10, W * 0.78, 138, 200);
    mw2.addColorStop(0, 'rgba(168, 136, 92, 0.06)');
    mw2.addColorStop(1, 'rgba(168, 136, 92, 0)');
    c.fillStyle = mw2;
    c.fillRect(W * 0.45, 0, W * 0.55, 270);

    this._paintPaperFibers(c, W, H, 777, 0.06, 0.14);
  };

  Renderer.prototype._paintMistBg = function (c, W, H) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d8e3e4');
    g.addColorStop(0.45, '#d1dfdf');
    g.addColorStop(1, '#c3d3d6');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Layered misty Song-painting mountain silhouettes with subtle mineral celadon (石青/石绿)
    this._paintMountainRange(c, W, 154, 106, 303, 'rgba(56, 94, 102, 0.19)', 'rgba(208, 222, 224, 0)');
    this._paintMountainRange(c, W, 178, 80, 355, 'rgba(72, 108, 104, 0.14)', 'rgba(205, 220, 222, 0)');
    this._paintMountainRange(c, W, 190, 68, 404, 'rgba(44, 72, 82, 0.17)', 'rgba(205, 220, 222, 0)');
    this._paintMountainRange(c, W, 212, 46, 505, 'rgba(116, 118, 98, 0.09)', 'rgba(205, 220, 222, 0)');

    // Atmospheric mist bands
    for (var i = 0; i < 4; i++) {
      var my = 120 + i * 115;
      var mg = c.createLinearGradient(0, my - 45, 0, my + 45);
      mg.addColorStop(0, 'rgba(236, 245, 246, 0)');
      mg.addColorStop(0.5, 'rgba(236, 245, 246, 0.24)');
      mg.addColorStop(1, 'rgba(236, 245, 246, 0)');
      c.fillStyle = mg;
      c.fillRect(0, my - 45, W, 90);
    }

    this._paintPaperFibers(c, W, H, 888, 0.045, 0.11);
  };

  Renderer.prototype._paintMoonBg = function (c, W, H) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c1728');
    g.addColorStop(0.5, '#0a1322');
    g.addColorStop(1, '#060c17');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Pale moon disc & lunar halo in upper-left/center sky
    var moonX = W * 0.22;
    var moonY = H * 0.19;
    var halo = c.createRadialGradient(moonX, moonY, 12, moonX, moonY, 190);
    halo.addColorStop(0, 'rgba(232, 242, 255, 0.34)');
    halo.addColorStop(0.35, 'rgba(150, 188, 232, 0.12)');
    halo.addColorStop(1, 'rgba(14, 26, 46, 0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(moonX, moonY, 190, 0, Math.PI * 2);
    c.fill();

    // Moon disc
    c.fillStyle = 'rgba(242, 248, 255, 0.86)';
    c.beginPath();
    c.arc(moonX, moonY, 24, 0, Math.PI * 2);
    c.fill();

    // Soft crater shading
    c.fillStyle = 'rgba(176, 198, 224, 0.22)';
    c.beginPath();
    c.arc(moonX + 6, moonY - 4, 9, 0, Math.PI * 2);
    c.arc(moonX - 7, moonY + 6, 6, 0, Math.PI * 2);
    c.fill();

    // Distant dark ink mountain silhouettes
    this._paintMountainRange(c, W, 172, 85, 606, 'rgba(16, 30, 52, 0.72)', 'rgba(8, 16, 30, 0)');
    this._paintMountainRange(c, W, 195, 52, 707, 'rgba(8, 17, 32, 0.78)', 'rgba(6, 12, 23, 0)');

    // Shimmering water reflection column under the moon
    var rng = mulberry32(999);
    for (var s = 0; s < 38; s++) {
      var sy = 205 + s * 9 + rng() * 4;
      var sw = (26 + rng() * 52) * (1 - s / 55);
      var sx = moonX + (rng() - 0.5) * 28;
      c.fillStyle = 'rgba(210, 232, 255, ' + (0.04 + (1 - s / 42) * 0.08).toFixed(3) + ')';
      c.fillRect(sx - sw * 0.5, sy, sw, 1.5);
    }

    // Subtle starry dust in upper sky
    for (var st = 0; st < 32; st++) {
      var rx = rng() * W;
      var ry = rng() * 140;
      c.fillStyle = 'rgba(220, 238, 255, ' + (0.15 + rng() * 0.35).toFixed(2) + ')';
      c.beginPath();
      c.arc(rx, ry, 0.7 + rng() * 0.9, 0, Math.PI * 2);
      c.fill();
    }
  };

  Renderer.prototype._paintScrollFrame = function (c, W, H, theme) {
    var dark = theme === 'moon';
    c.save();
    c.strokeStyle = dark ? 'rgba(168, 200, 235, 0.16)' : 'rgba(68, 56, 42, 0.18)';
    c.lineWidth = 1.2;
    c.strokeRect(12, 12, W - 24, H - 24);

    c.strokeStyle = dark ? 'rgba(168, 200, 235, 0.08)' : 'rgba(68, 56, 42, 0.09)';
    c.lineWidth = 1;
    c.strokeRect(17, 17, W - 34, H - 34);
    c.restore();
  };

  // ============================================================
  // Layer 1b: Slowly Drifting Ink-Mist / Cloud Veil
  // ============================================================
  Renderer.prototype._drawDriftingMist = function (ctx, tok, nowSec) {
    ctx.save();
    var count = this.theme === 'mist' ? 5 : 3;
    for (var i = 0; i < count; i++) {
      var speed = 7 + i * 3.5;
      var cx = ((nowSec * speed + i * 270) % (this.W + 380)) - 190;
      var cy = 95 + i * 115 + Math.sin(nowSec * 0.35 + i * 1.7) * 18;
      var rx = 170 + (i % 3) * 55;
      var ry = 36 + (i % 2) * 16;
      var alpha = this.theme === 'mist' ? 0.16 : (tok.isDark ? 0.055 : 0.11);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      var g = ctx.createRadialGradient(0, 0, 8, 0, 0, rx);
      g.addColorStop(0, 'rgba(' + tok.mist + ', ' + alpha + ')');
      g.addColorStop(1, 'rgba(' + tok.mist + ', 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  // ============================================================
  // Layer 2: Currents & Vortices
  // ============================================================
  Renderer.prototype._drawCurrentsAndVortices = function (ctx, state, tok, nowSec) {
    var currents = (state.def && state.def.currents) || state.currents || [];
    var vortices = (state.def && state.def.vortices) || state.vortices || [];

    // Currents: flowing ink-wash streamlines
    for (var i = 0; i < currents.length; i++) {
      var cur = currents[i];
      var vx = cur.vx || 0;
      var vy = cur.vy || 0;
      var spd = Math.hypot(vx, vy) || 1;
      var ux = vx / spd;
      var uy = vy / spd;
      var ang = Math.atan2(uy, ux);

      ctx.save();
      // Subtle translucent wash bed
      ctx.fillStyle = tok.isDark ? 'rgba(92, 148, 206, 0.07)' : 'rgba(74, 108, 118, 0.065)';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(cur.x, cur.y, cur.w, cur.h, 18);
      } else {
        ctx.rect(cur.x, cur.y, cur.w, cur.h);
      }
      ctx.fill();

      // Clip to current zone and draw animated streamlines
      ctx.clip();
      var cx = cur.x + cur.w * 0.5;
      var cy = cur.y + cur.h * 0.5;
      ctx.translate(cx, cy);
      ctx.rotate(ang);

      var spanL = Math.hypot(cur.w, cur.h) * 0.65;
      var spanW = Math.min(cur.w, cur.h) * 0.45;
      var lanes = Math.max(3, Math.floor(spanW / 14));
      var phase = (nowSec * Math.max(28, spd * 0.65)) % 76;

      ctx.strokeStyle = 'rgba(' + tok.waterLine + ', ' + (tok.isDark ? 0.28 : 0.24) + ')';
      ctx.lineCap = 'round';
      for (var l = -lanes; l <= lanes; l++) {
        var ly = (l / Math.max(1, lanes)) * spanW * 0.9;
        var offset = ((l * 29) % 76 + phase) % 76;
        for (var sx = -spanL - 76 + offset; sx < spanL + 40; sx += 76) {
          ctx.lineWidth = 1.1 + (Math.abs(l) % 2) * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, ly);
          ctx.quadraticCurveTo(sx + 20, ly + Math.sin(nowSec * 2 + l + sx * 0.03) * 3.5, sx + 40, ly);
          ctx.stroke();

          // Tiny arrow chevron at stream head
          ctx.beginPath();
          ctx.moveTo(sx + 35, ly - 3);
          ctx.lineTo(sx + 40, ly);
          ctx.lineTo(sx + 35, ly + 3);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Stream particles from physics.js if present
    if (state.streamParticles && state.streamParticles.length) {
      ctx.save();
      for (var sp = 0; sp < state.streamParticles.length; sp++) {
        var pt = state.streamParticles[sp];
        var a = pt.alpha !== undefined ? pt.alpha : 0.28;
        ctx.fillStyle = 'rgba(' + tok.waterLine + ', ' + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r || 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Vortices: spiraling sumi-e whirlpool strokes
    for (var v = 0; v < vortices.length; v++) {
      var vor = vortices[v];
      var vr = vor.r || 85;
      var dir = (vor.swirl !== undefined && vor.swirl < 0) ? -1 : 1;

      ctx.save();
      ctx.translate(vor.x, vor.y);

      // Center ink depth wash
      var vg = ctx.createRadialGradient(0, 0, 2, 0, 0, vr);
      vg.addColorStop(0, tok.isDark ? 'rgba(6, 12, 24, 0.55)' : 'rgba(38, 52, 58, 0.17)');
      vg.addColorStop(0.55, tok.isDark ? 'rgba(56, 98, 148, 0.12)' : 'rgba(64, 86, 94, 0.06)');
      vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(0, 0, vr, 0, Math.PI * 2);
      ctx.fill();

      // 3 organic rotating spiral arms
      ctx.rotate(nowSec * dir * 1.15);
      for (var arm = 0; arm < 3; arm++) {
        var baseA = (arm * Math.PI * 2) / 3;
        ctx.beginPath();
        for (var t = 0; t <= 26; t++) {
          var frac = t / 26;
          var rad = 6 + frac * (vr * 0.92);
          var theta = baseA + dir * frac * Math.PI * 2.15;
          var px = Math.cos(theta) * rad;
          var py = Math.sin(theta) * rad;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + (tok.isDark ? 0.24 : 0.22) + ')';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // ============================================================
  // Layer 3: Underwater Soft Shadows
  // ============================================================
  Renderer.prototype._drawUnderwaterShadows = function (ctx, state, tok) {
    ctx.save();
    ctx.fillStyle = tok.shadow;

    var rocks = state.rocks || [];
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      ctx.beginPath();
      ctx.ellipse(r.x + 5, r.y + 7, (r.r || 24) * 1.06, (r.r || 24) * 0.94, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    var lotuses = state.lotuses || [];
    for (var j = 0; j < lotuses.length; j++) {
      var l = lotuses[j];
      ctx.beginPath();
      ctx.arc(l.x + 4, l.y + 6, (l.r || 24) * 0.98, 0, Math.PI * 2);
      ctx.fill();
    }

    var koi = state.koi || [];
    for (var k = 0; k < koi.length; k++) {
      var f = koi[k];
      var fx = f.segs && f.segs[0] ? f.segs[0].x : f.x;
      var fy = f.segs && f.segs[0] ? f.segs[0].y : f.y;
      var sz = f.size || 16;
      ctx.save();
      ctx.translate(fx + 5, fy + 8);
      ctx.rotate(f.angle || 0);
      ctx.beginPath();
      ctx.ellipse(-sz * 0.2, 0, sz * 1.1, sz * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (state.boat) {
      var b = state.boat;
      ctx.save();
      ctx.translate(b.x + 4, b.y + 7);
      ctx.rotate(b.angle || 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (state.twinBoat) {
      var tb = state.twinBoat;
      ctx.save();
      ctx.translate(tb.x + 4, tb.y + 7);
      ctx.rotate(tb.angle || 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  // ============================================================
  // Layer 4: Authentic Ink-Wash Koi (锦鲤) with Graceful Anatomy
  // ============================================================
  Renderer.prototype._traceSmoothHull = function (ctx, leftPts, rightPts, snoutTip, tailTip) {
    var n = leftPts.length;
    ctx.beginPath();
    ctx.moveTo(snoutTip.x, snoutTip.y);

    // Left contour: smooth quadratic spline through midpoints
    for (var i = 0; i < n - 1; i++) {
      var mx = (leftPts[i].x + leftPts[i + 1].x) * 0.5;
      var my = (leftPts[i].y + leftPts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(leftPts[i].x, leftPts[i].y, mx, my);
    }
    ctx.quadraticCurveTo(leftPts[n - 1].x, leftPts[n - 1].y, tailTip.x, tailTip.y);

    // Right contour back to snout
    for (var j = n - 1; j > 0; j--) {
      var rmx = (rightPts[j].x + rightPts[j - 1].x) * 0.5;
      var rmy = (rightPts[j].y + rightPts[j - 1].y) * 0.5;
      ctx.quadraticCurveTo(rightPts[j].x, rightPts[j].y, rmx, rmy);
    }
    ctx.quadraticCurveTo(rightPts[0].x, rightPts[0].y, snoutTip.x, snoutTip.y);
    ctx.closePath();
  };

  Renderer.prototype._drawKoi = function (ctx, state, tok, nowSec) {
    var koiList = state.koi || [];
    for (var idx = 0; idx < koiList.length; idx++) {
      var k = koiList[idx];
      var variant = k.variant !== undefined ? k.variant : (k.style !== undefined ? k.style : idx);
      var pal = KOI_PALETTES[((variant | 0) % KOI_PALETTES.length + KOI_PALETTES.length) % KOI_PALETTES.length];
      var sz = Math.max(12, k.size || 14);

      // Build or read spine segments (9 smooth segments head -> tail peduncle)
      var segs = k.segs;
      var needSynth = !segs || segs.length < 9;
      if (!needSynth) {
        var span = Math.hypot(segs[0].x - segs[segs.length - 1].x, segs[0].y - segs[segs.length - 1].y);
        if (!Number.isFinite(span) || span < sz * 1.4) needSynth = true;
      }
      if (needSynth) {
        segs = [];
        var ang = k.angle || 0;
        var step = sz * 0.44;
        for (var s = 0; s < 9; s++) {
          var sway = Math.sin(nowSec * 2.0 - s * 0.52 + idx * 1.4) * (s * 0.34);
          segs.push({
            x: (k.x || 0) - Math.cos(ang) * s * step - Math.sin(ang) * sway,
            y: (k.y || 0) - Math.sin(ang) * s * step + Math.cos(ang) * sway
          });
        }
      }

      var n = segs.length;
      var head = segs[0];
      var neck = segs[1];
      var tail = segs[n - 1];
      var preTail = segs[n - 2];
      var headAngle = Math.atan2(head.y - neck.y, head.x - neck.x);
      var tailAngle = Math.atan2(tail.y - preTail.y, tail.x - preTail.x);

      // Subtle translucent wake ripple behind tail
      var speedEst = Math.hypot(k.vx || 0, k.vy || 0);
      if (speedEst > 10 || (k.speed && k.speed > 10)) {
        ctx.save();
        var wakeR = 4.5 + ((nowSec * 15 + idx * 6.5) % 13);
        var wakeA = (1 - (wakeR - 4.5) / 13) * (tok.isDark ? 0.16 : 0.13);
        ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + wakeA.toFixed(3) + ')';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(tail.x, tail.y, wakeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Compute graceful koi width profile along spine:
      // Smooth rounded snout -> wide plump shoulders (~22% from head) -> slender caudal peduncle
      var leftPts = [];
      var rightPts = [];
      var widthProfile = [];
      for (var i = 0; i < n; i++) {
        var p = segs[i];
        var prev = segs[Math.max(0, i - 1)];
        var next = segs[Math.min(n - 1, i + 1)];
        var tx = prev.x - next.x;
        var ty = prev.y - next.y;
        var tLen = Math.hypot(tx, ty) || 1;
        var nx = -ty / tLen;
        var ny = tx / tLen;

        var u = i / (n - 1);
        // Classic teardrop koi profile: ~0.48 at head, peaks ~0.58 near u=0.22, tapers cleanly to ~0.12 at tail
        var halfW;
        if (u < 0.22) {
          var t0 = u / 0.22;
          halfW = sz * (0.34 + 0.24 * Math.sin(t0 * Math.PI * 0.5));
        } else {
          var t1 = (u - 0.22) / 0.78;
          halfW = sz * (0.58 * Math.pow(1 - t1, 1.38) + 0.10 * t1);
        }
        widthProfile.push(halfW);
        leftPts.push({ x: p.x + nx * halfW, y: p.y + ny * halfW });
        rightPts.push({ x: p.x - nx * halfW, y: p.y - ny * halfW });
      }

      var snoutTip = {
        x: head.x + Math.cos(headAngle) * (sz * 0.44),
        y: head.y + Math.sin(headAngle) * (sz * 0.44)
      };
      var tailTip = {
        x: tail.x + Math.cos(tailAngle) * (sz * 0.14),
        y: tail.y + Math.sin(tailAngle) * (sz * 0.14)
      };

      ctx.save();

      // 1. Soft underwater drop shadow beneath whole koi
      ctx.save();
      ctx.translate(4, 6);
      this._traceSmoothHull(ctx, leftPts, rightPts, snoutTip, tailTip);
      ctx.fillStyle = tok.isDark ? 'rgba(2, 6, 14, 0.34)' : 'rgba(34, 30, 24, 0.12)';
      ctx.fill();
      ctx.restore();

      // 2. Sweeping fan-shaped pectoral fins (胸鳍) near shoulders
      var sh = segs[Math.min(2, n - 1)];
      var shAng = Math.atan2(segs[0].y - sh.y, segs[0].x - sh.x);
      var rowWave = Math.sin(nowSec * 2.4 + idx * 1.9) * 0.10;

      for (var side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(sh.x - Math.sin(shAng) * side * (sz * 0.28), sh.y + Math.cos(shAng) * side * (sz * 0.28));
        ctx.rotate(shAng + side * (1.28 + rowWave));

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(sz * 0.28, side * sz * 0.38, sz * 0.88, side * sz * 0.44, sz * 1.04, side * sz * 0.04);
        ctx.bezierCurveTo(sz * 0.72, -side * sz * 0.34, sz * 0.24, -side * sz * 0.22, 0, 0);
        ctx.closePath();
        ctx.fillStyle = pal.fin;
        ctx.fill();

        // Delicate pectoral fin rays
        ctx.strokeStyle = pal.finRay;
        ctx.lineWidth = 0.6;
        for (var r = -1; r <= 2; r++) {
          var rx = sz * 0.86;
          var ry = side * sz * (r * 0.12 - 0.02);
          ctx.beginPath();
          ctx.moveTo(sz * 0.06, 0);
          ctx.quadraticCurveTo(sz * 0.46, ry * 1.2, rx, ry);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Smaller pelvic / ventral fins tucked mid-body
      var mid = segs[Math.min(4, n - 1)];
      var midAng = Math.atan2(segs[2].y - mid.y, segs[2].x - mid.x);
      for (var ps = -1; ps <= 1; ps += 2) {
        ctx.save();
        ctx.translate(mid.x - Math.sin(midAng) * ps * (sz * 0.14), mid.y + Math.cos(midAng) * ps * (sz * 0.14));
        ctx.rotate(midAng + ps * (1.68 - rowWave * 0.6));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sz * 0.28, ps * sz * 0.22, sz * 0.56, ps * sz * 0.02);
        ctx.quadraticCurveTo(sz * 0.26, -ps * sz * 0.14, 0, 0);
        ctx.closePath();
        ctx.fillStyle = pal.fin;
        ctx.fill();
        ctx.restore();
      }

      // 4. Flowing gossamer bilobed fan tail fin (双叶薄纱大扇尾)
      var tailSway = Math.sin(nowSec * 2.6 + idx * 1.2) * 0.07;
      ctx.save();
      ctx.translate(tail.x, tail.y);
      ctx.rotate(tailAngle + tailSway);
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.08);
      ctx.bezierCurveTo(sz * 0.36, -sz * 0.34, sz * 0.86, -sz * 0.64, sz * 1.18, -sz * 0.46);
      ctx.bezierCurveTo(sz * 0.96, -sz * 0.18, sz * 0.72, -sz * 0.04, sz * 0.62, 0);
      ctx.bezierCurveTo(sz * 0.72, sz * 0.04, sz * 0.96, sz * 0.18, sz * 1.18, sz * 0.46);
      ctx.bezierCurveTo(sz * 0.86, sz * 0.64, sz * 0.36, sz * 0.34, 0, sz * 0.08);
      ctx.closePath();
      ctx.fillStyle = pal.fin;
      ctx.fill();

      // Gossamer tail fin rays
      ctx.strokeStyle = pal.finRay;
      ctx.lineWidth = 0.65;
      for (var tr = -3; tr <= 3; tr++) {
        var frac = tr / 3;
        var tipX = sz * (1.06 - Math.abs(frac) * 0.18) - (Math.abs(tr) === 0 ? sz * 0.46 : 0);
        var tipY = frac * sz * 0.42;
        ctx.beginPath();
        ctx.moveTo(sz * 0.04, frac * sz * 0.04);
        ctx.quadraticCurveTo(sz * 0.48, tipY * 0.68, tipX, tipY);
        ctx.stroke();
      }
      ctx.restore();

      // 5. Main plump fusiform body hull
      this._traceSmoothHull(ctx, leftPts, rightPts, snoutTip, tailTip);
      ctx.fillStyle = pal.body;
      ctx.fill();

      // 6. Clipped authentic traditional Koi markings + soft dorsal shading
      ctx.save();
      this._traceSmoothHull(ctx, leftPts, rightPts, snoutTip, tailTip);
      ctx.clip();

      // Subtle dorsal-to-flank shading for natural rounded depth
      var perpX = -Math.sin(headAngle);
      var perpY = Math.cos(headAngle);
      var sideGrad = ctx.createLinearGradient(
        head.x - perpX * sz * 0.6, head.y - perpY * sz * 0.6,
        head.x + perpX * sz * 0.6, head.y + perpY * sz * 0.6
      );
      sideGrad.addColorStop(0, pal.bellyShade);
      sideGrad.addColorStop(0.5, 'rgba(255,255,255,0)');
      sideGrad.addColorStop(1, pal.bellyShade);
      ctx.fillStyle = sideGrad;
      ctx.fillRect(head.x - sz * 4, head.y - sz * 4, sz * 8, sz * 8);

      if (pal.name === 'tancho') {
        // 丹顶红白: crisp circular cinnabar crown on forehead
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(
          segs[0].x + Math.cos(headAngle) * (sz * 0.02),
          segs[0].y + Math.sin(headAngle) * (sz * 0.02),
          sz * 0.25, sz * 0.22, headAngle, 0, Math.PI * 2
        );
        ctx.fill();
      } else if (pal.name === 'sanke') {
        // 大正三色: flowing cinnabar hi patches + crisp sumi ink spots
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(segs[1].x, segs[1].y, sz * 0.36, sz * 0.28, headAngle + 0.15, 0, Math.PI * 2);
        ctx.fill();
        if (n > 5) {
          ctx.beginPath();
          ctx.ellipse(segs[4].x + perpX * sz * 0.08, segs[4].y + perpY * sz * 0.08, sz * 0.34, sz * 0.24, headAngle - 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = pal.secondary;
        if (n > 3) {
          ctx.beginPath();
          ctx.ellipse(segs[2].x - perpX * sz * 0.22, segs[2].y - perpY * sz * 0.22, sz * 0.16, sz * 0.13, headAngle, 0, Math.PI * 2);
          ctx.fill();
        }
        if (n > 6) {
          ctx.beginPath();
          ctx.arc(segs[6].x + perpX * sz * 0.06, segs[6].y + perpY * sz * 0.06, sz * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pal.name === 'showa') {
        // 昭和三色: bold cinnabar bands & ivory snow highlights on sumi ink
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(segs[1].x - perpX * sz * 0.06, segs[1].y - perpY * sz * 0.06, sz * 0.42, sz * 0.30, headAngle - 0.2, 0, Math.PI * 2);
        ctx.fill();
        if (n > 5) {
          ctx.beginPath();
          ctx.ellipse(segs[5].x + perpX * sz * 0.06, segs[5].y + perpY * sz * 0.06, sz * 0.32, sz * 0.22, headAngle + 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = pal.secondary;
        if (n > 3) {
          ctx.beginPath();
          ctx.ellipse(segs[3].x + perpX * sz * 0.14, segs[3].y + perpY * sz * 0.14, sz * 0.24, sz * 0.18, headAngle, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pal.name === 'ogon') {
        // 黄金鲤: luminous pale champagne-gold dorsal sheen
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(segs[2].x, segs[2].y, sz * 0.62, sz * 0.22, headAngle, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.secondary;
        if (n > 5) {
          ctx.beginPath();
          ctx.ellipse(segs[4].x - perpX * sz * 0.12, segs[4].y - perpY * sz * 0.12, sz * 0.28, sz * 0.16, headAngle, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 水墨锦鲤: expressive watercolor sumi-ink clouds
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(segs[1].x + perpX * sz * 0.12, segs[1].y + perpY * sz * 0.12, sz * 0.38, sz * 0.26, headAngle + 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.secondary;
        if (n > 4) {
          ctx.beginPath();
          ctx.ellipse(segs[3].x - perpX * sz * 0.12, segs[3].y - perpY * sz * 0.12, sz * 0.42, sz * 0.28, headAngle - 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = pal.primary;
        if (n > 6) {
          ctx.beginPath();
          ctx.ellipse(segs[6].x, segs[6].y, sz * 0.26, sz * 0.18, headAngle, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft dorsal sheen highlight
      ctx.fillStyle = tok.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(segs[1].x, segs[1].y, sz * 0.34, sz * 0.14, headAngle, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Clean delicate body outline
      this._traceSmoothHull(ctx, leftPts, rightPts, snoutTip, tailTip);
      ctx.strokeStyle = pal.inkOutline;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 7. Subtle wavy dorsal fin ridge (背鳍) along middle spine
      if (n >= 7) {
        ctx.save();
        ctx.strokeStyle = pal.dorsal;
        ctx.lineWidth = sz * 0.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        var dStart = segs[2];
        ctx.moveTo(dStart.x, dStart.y);
        for (var d = 3; d <= Math.min(6, n - 2); d++) {
          var ds = segs[d];
          var dWave = Math.sin(nowSec * 2.4 - d * 0.8 + idx) * (sz * 0.025);
          ctx.lineTo(ds.x - Math.sin(headAngle) * dWave, ds.y + Math.cos(headAngle) * dWave);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 8. Fine curved koi barbels (须) near the mouth
      var mouthX = head.x + Math.cos(headAngle) * (sz * 0.34);
      var mouthY = head.y + Math.sin(headAngle) * (sz * 0.34);
      var barbelWave = Math.sin(nowSec * 2.1 + idx * 1.7) * 0.06;
      ctx.save();
      ctx.strokeStyle = pal.barbel;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      for (var bs = -1; bs <= 1; bs += 2) {
        var bx0 = mouthX - Math.sin(headAngle) * bs * (sz * 0.16);
        var by0 = mouthY + Math.cos(headAngle) * bs * (sz * 0.16);
        var bAng = headAngle + bs * (0.92 + barbelWave);
        var bLen = sz * 0.44;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.quadraticCurveTo(
          bx0 + Math.cos(bAng - bs * 0.25) * bLen * 0.58,
          by0 + Math.sin(bAng - bs * 0.25) * bLen * 0.58,
          bx0 + Math.cos(bAng) * bLen,
          by0 + Math.sin(bAng) * bLen
        );
        ctx.stroke();
      }
      ctx.restore();

      // 9. Delicate dark eyes on either side of the head with tiny gloss dot
      var eyePerpX = -Math.sin(headAngle) * (sz * 0.26);
      var eyePerpY = Math.cos(headAngle) * (sz * 0.26);
      var eyeFwdX = head.x + Math.cos(headAngle) * (sz * 0.14);
      var eyeFwdY = head.y + Math.sin(headAngle) * (sz * 0.14);
      var eyeR = Math.max(1.25, sz * 0.088);

      for (var es = -1; es <= 1; es += 2) {
        var ex = eyeFwdX + eyePerpX * es;
        var ey = eyeFwdY + eyePerpY * es;
        ctx.fillStyle = '#14171c';
        ctx.beginPath();
        ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(ex + Math.cos(headAngle) * eyeR * 0.28, ey + Math.sin(headAngle) * eyeR * 0.28, eyeR * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  };

  // ============================================================
  // Layer 5: Hand-Painted Ink Rocks with Dry-Brush Highlights
  // ============================================================
  Renderer.prototype._getRockPoly = function (r) {
    if (this.rockCache.has(r)) return this.rockCache.get(r);
    var pts = [];
    if (r.shape && r.shape.length >= 3) {
      for (var i = 0; i < r.shape.length; i++) {
        var s = r.shape[i];
        if (typeof s === 'number') {
          var a = (i / r.shape.length) * Math.PI * 2;
          pts.push({ x: Math.cos(a) * s, y: Math.sin(a) * s });
        } else if (s && typeof s.x === 'number' && typeof s.y === 'number') {
          pts.push({ x: s.x, y: s.y });
        } else if (s && typeof s.angle === 'number' && typeof s.r === 'number') {
          pts.push({ x: Math.cos(s.angle) * s.r, y: Math.sin(s.angle) * s.r });
        }
      }
    }
    if (pts.length < 3) {
      var rng = mulberry32((r.seed || Math.round(r.x * 13 + r.y * 7)) >>> 0);
      var count = 11;
      var baseR = r.r || 26;
      for (var j = 0; j < count; j++) {
        var ang = (j / count) * Math.PI * 2;
        var rad = baseR * (0.82 + rng() * 0.28);
        pts.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad });
      }
    }
    this.rockCache.set(r, pts);
    return pts;
  };

  Renderer.prototype._drawRocks = function (ctx, state, tok, nowSec) {
    var rocks = state.rocks || [];
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      var pts = this._getRockPoly(r);
      var rad = r.r || 26;

      ctx.save();
      ctx.translate(r.x, r.y);

      // Gentle animated water-edge foam ring
      var foamScale = 1.07 + 0.03 * Math.sin(nowSec * 1.9 + i * 1.4);
      ctx.beginPath();
      for (var f = 0; f < pts.length; f++) {
        var fp = pts[f];
        if (f === 0) ctx.moveTo(fp.x * foamScale, fp.y * foamScale);
        else ctx.lineTo(fp.x * foamScale, fp.y * foamScale);
      }
      ctx.closePath();
      ctx.strokeStyle = tok.foam;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Main ink-wash rock silhouette
      ctx.beginPath();
      for (var p = 0; p < pts.length; p++) {
        var cur = pts[p];
        var next = pts[(p + 1) % pts.length];
        var mx = (cur.x + next.x) * 0.5;
        var my = (cur.y + next.y) * 0.5;
        if (p === 0) {
          var prev = pts[pts.length - 1];
          ctx.moveTo((prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
        }
        ctx.quadraticCurveTo(cur.x, cur.y, mx, my);
      }
      ctx.closePath();

      var rg = ctx.createLinearGradient(-rad, -rad, rad, rad);
      if (tok.isDark) {
        rg.addColorStop(0, '#3a4b61');
        rg.addColorStop(0.55, '#1d2838');
        rg.addColorStop(1, '#101824');
      } else {
        rg.addColorStop(0, '#62686c');
        rg.addColorStop(0.5, '#3b4145');
        rg.addColorStop(1, '#23282b');
      }
      ctx.fillStyle = rg;
      ctx.fill();

      // Dry-brush (飞白 / 皴法) ridge highlight & texture inside rock
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = tok.isDark ? 'rgba(182, 210, 240, 0.24)' : 'rgba(244, 238, 224, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.65, -rad * 0.28);
      ctx.quadraticCurveTo(-rad * 0.15, -rad * 0.62, rad * 0.38, -rad * 0.32);
      ctx.stroke();

      ctx.strokeStyle = tok.isDark ? 'rgba(10, 16, 26, 0.45)' : 'rgba(20, 22, 24, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.4, rad * 0.15);
      ctx.quadraticCurveTo(rad * 0.1, rad * 0.42, rad * 0.62, rad * 0.1);
      ctx.stroke();

      // Subtle moss stippling on daytime themes
      if (!tok.isDark) {
        ctx.fillStyle = 'rgba(92, 118, 86, 0.32)';
        ctx.beginPath();
        ctx.arc(-rad * 0.22, -rad * 0.18, rad * 0.14, 0, Math.PI * 2);
        ctx.arc(rad * 0.14, -rad * 0.28, rad * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Hand-inked outer contour
      ctx.strokeStyle = tok.isDark ? 'rgba(160, 194, 228, 0.32)' : 'rgba(28, 30, 32, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
    }
  };

  // ============================================================
  // Layer 6: Lotus Leaves with Radial Veins & Dewdrops
  // ============================================================
  Renderer.prototype._drawLotuses = function (ctx, state, tok, nowSec) {
    var lotuses = state.lotuses || [];
    for (var i = 0; i < lotuses.length; i++) {
      var l = lotuses[i];
      var r = l.r || 24;
      var sway = Math.sin(nowSec * 1.4 + i * 2.1) * 0.06;
      var ang = (l.angle || 0) + sway;

      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(ang);

      // Notched lotus leaf silhouette
      var notch = 0.24;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      var steps = 28;
      for (var s = 0; s <= steps; s++) {
        var a = notch + (s / steps) * (Math.PI * 2 - notch * 2);
        var wobble = 1 + 0.035 * Math.sin(a * 7 + i);
        ctx.lineTo(Math.cos(a) * r * wobble, Math.sin(a) * r * wobble);
      }
      ctx.closePath();

      var lg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
      if (tok.isDark) {
        lg.addColorStop(0, l.movable ? '#3e7868' : '#2d5c52');
        lg.addColorStop(1, l.movable ? '#234c43' : '#183631');
      } else {
        lg.addColorStop(0, l.movable ? '#87b28f' : '#6c9678');
        lg.addColorStop(1, l.movable ? '#527e61' : '#446851');
      }
      ctx.fillStyle = lg;
      ctx.fill();

      ctx.strokeStyle = tok.isDark ? 'rgba(130, 204, 182, 0.32)' : 'rgba(42, 68, 50, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Radial pale jade veins
      ctx.strokeStyle = tok.isDark ? 'rgba(168, 224, 204, 0.24)' : 'rgba(222, 240, 218, 0.34)';
      ctx.lineWidth = 0.85;
      var veins = 8;
      for (var v = 0; v < veins; v++) {
        var va = notch + 0.35 + (v / (veins - 1)) * (Math.PI * 2 - notch * 2 - 0.7);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * r * 0.86, Math.sin(va) * r * 0.86);
        ctx.stroke();
      }

      // Center stem dimple
      ctx.fillStyle = tok.isDark ? 'rgba(182, 232, 210, 0.4)' : 'rgba(235, 244, 222, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny glistening dewdrop
      var dx = Math.cos(1.8 + i) * r * 0.42;
      var dy = Math.sin(1.8 + i) * r * 0.42;
      ctx.fillStyle = 'rgba(240, 252, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  // ============================================================
  // Layer 7: Floating Crimson & Golden Lotus Petals
  // ============================================================
  Renderer.prototype._drawPetals = function (ctx, state, tok, nowSec) {
    var petals = state.petals || [];
    for (var i = 0; i < petals.length; i++) {
      var p = petals[i];
      if (p.collected) continue;

      var isGolden = !!p.golden;
      var bobY = Math.sin(nowSec * 2.4 + i * 1.3) * 2.2;
      var spin = (p.angle || 0) + Math.sin(nowSec * 1.3 + i) * 0.25;

      ctx.save();
      ctx.translate(p.x, p.y + bobY);

      var pulse = 0.5 + 0.5 * Math.sin(nowSec * (isGolden ? 4.2 : 3.1) + i * 1.1);
      var haloR = (isGolden ? 20 : 14) + pulse * (isGolden ? 7 : 5);
      var hg = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      if (isGolden) {
        hg.addColorStop(0, 'rgba(255, 224, 118, 0.56)');
        hg.addColorStop(0.55, 'rgba(238, 178, 52, 0.22)');
        hg.addColorStop(1, 'rgba(238, 178, 52, 0)');
      } else {
        hg.addColorStop(0, tok.isDark ? 'rgba(244, 98, 92, 0.42)' : 'rgba(216, 66, 58, 0.22)');
        hg.addColorStop(1, 'rgba(216, 66, 58, 0)');
      }
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isGolden
        ? 'rgba(244, 194, 72, ' + (0.48 + pulse * 0.35).toFixed(2) + ')'
        : (tok.isDark ? 'rgba(255, 138, 128, 0.35)' : 'rgba(196, 58, 50, 0.26)');
      ctx.lineWidth = isGolden ? 1.4 : 1;
      ctx.beginPath();
      ctx.arc(0, 0, (isGolden ? 14 : 11) + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(spin);
      if (isGolden) {
        // Multi-petal luminous golden lotus
        for (var lp = 0; lp < 5; lp++) {
          ctx.save();
          ctx.rotate((lp * Math.PI * 2) / 5);
          ctx.fillStyle = lp % 2 === 0 ? '#f6c84c' : '#ffe27c';
          ctx.beginPath();
          ctx.moveTo(0, -1.5);
          ctx.bezierCurveTo(4.2, -5.5, 4.0, -9.8, 0, -10.5);
          ctx.bezierCurveTo(-4.0, -9.8, -4.2, -5.5, 0, -1.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Peach-blossom crimson petal shape
        ctx.fillStyle = tok.isDark ? '#ee5a52' : '#d13d36';
        ctx.beginPath();
        ctx.moveTo(0, -8.5);
        ctx.bezierCurveTo(6.5, -7, 7.5, 2.5, 0, 8);
        ctx.bezierCurveTo(-7.5, 2.5, -6.5, -7, 0, -8.5);
        ctx.closePath();
        ctx.fill();

        // Inner warm highlight
        ctx.fillStyle = 'rgba(255, 214, 196, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-1.2, -1.5, 2.2, 4.2, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  };

  // ============================================================
  // Layer 8: Harbor Dock & Warm Paper Lantern (progressive warmth)
  // ============================================================
  Renderer.prototype._drawHarbor = function (ctx, state, tok, nowSec) {
    var harbors = [];
    if (state.def && state.def.harbor) harbors.push(state.def.harbor);
    if (state.def && state.def.twinHarbor) harbors.push(state.def.twinHarbor);
    if (!harbors.length) return;
    for (var hi = 0; hi < harbors.length; hi++) {
      this._drawSingleHarbor(ctx, harbors[hi], state, tok, nowSec);
    }
  };

  Renderer.prototype._drawSingleHarbor = function (ctx, h, state, tok, nowSec) {
    if (!h) return;

    var petals = state.petals || [];
    var collected = 0;
    for (var i = 0; i < petals.length; i++) {
      if (petals[i].collected) collected++;
    }
    var ratio = petals.length > 0 ? collected / petals.length : 1;
    var allCollected = petals.length === 0 || collected === petals.length;

    var hr = h.r || 36;
    var pulse = 0.5 + 0.5 * Math.sin(nowSec * 3.0);

    ctx.save();
    ctx.translate(h.x, h.y);

    // Progressive golden lantern water reflection shimmer
    var glowR = hr * (1.2 + ratio * 0.72) + (allCollected ? pulse * 16 : pulse * 4);
    var glowA = tok.isDark
      ? (0.22 + ratio * 0.24)
      : (0.12 + ratio * 0.16);

    var lg = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
    lg.addColorStop(0, 'rgba(255, 214, 118, ' + glowA + ')');
    lg.addColorStop(0.5, 'rgba(232, 138, 62, ' + (glowA * 0.45).toFixed(3) + ')');
    lg.addColorStop(1, 'rgba(232, 138, 62, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Harbor arrival ring
    ctx.save();
    if (!allCollected) ctx.setLineDash([5, 5]);
    ctx.strokeStyle = allCollected
      ? (tok.isDark ? 'rgba(255, 218, 128, ' + (0.55 + pulse * 0.35).toFixed(2) + ')' : 'rgba(196, 86, 46, ' + (0.45 + pulse * 0.3).toFixed(2) + ')')
      : (tok.isDark ? 'rgba(168, 198, 228, 0.28)' : 'rgba(84, 74, 62, 0.28)');
    ctx.lineWidth = allCollected ? 2 : 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, hr + (allCollected ? pulse * 3 : 0), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Weathered dark-timber pier planks (matching intro.mp4 wooden harbor dock)
    var dockSide = h.x > this.W * 0.5 ? 1 : -1;
    var dx = dockSide * (hr * 0.62);

    // Subtle dark water shadow beneath timber pier
    ctx.fillStyle = tok.isDark ? 'rgba(2, 6, 12, 0.50)' : 'rgba(38, 30, 22, 0.18)';
    ctx.fillRect(dx - 13, -17, 28, 38);

    // Timber planks with warm walnut grain tones & iron nail dots
    ctx.strokeStyle = tok.isDark ? 'rgba(176, 148, 118, 0.28)' : 'rgba(32, 22, 15, 0.62)';
    ctx.lineWidth = 1.05;
    for (var pl = -2; pl <= 2; pl++) {
      ctx.fillStyle = (pl % 2 === 0)
        ? (tok.isDark ? '#322820' : '#584536')
        : (tok.isDark ? '#29201a' : '#4a392c');
      ctx.fillRect(dx - 12, pl * 7 - 2.8, 24, 5.6);
      ctx.strokeRect(dx - 12, pl * 7 - 2.8, 24, 5.6);
      // Tiny iron nail dots
      ctx.fillStyle = 'rgba(24, 18, 12, 0.55)';
      ctx.fillRect(dx - 9, pl * 7 - 0.6, 1.4, 1.4);
      ctx.fillRect(dx + 7.5, pl * 7 - 0.6, 1.4, 1.4);
    }

    // Two weathered vertical mooring bollards with coiled hemp rope
    var bollardX = dx - dockSide * 8;
    [-14, 14].forEach(function (by) {
      ctx.fillStyle = tok.isDark ? '#3a2d24' : '#4e3c2e';
      ctx.strokeStyle = 'rgba(28, 20, 14, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bollardX, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Coiled hemp rope highlight
      ctx.strokeStyle = 'rgba(196, 168, 122, 0.65)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(bollardX, by, 2.1, 0, Math.PI * 1.4);
      ctx.stroke();
    });

    // Tall braced L-shaped timber lantern post + ribbed warm amber paper lantern
    var lx = dx - dockSide * 10;
    var ly = -17 + Math.sin(nowSec * 2.1) * 1.4;
    ctx.strokeStyle = tok.isDark ? '#4c3c2e' : '#3a2b20';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dx + dockSide * 2, 16);
    ctx.lineTo(dx + dockSide * 2, -26);
    ctx.lineTo(lx, -26);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    // Diagonal wooden brace
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dx + dockSide * 2, -19);
    ctx.lineTo(dx - dockSide * 4, -26);
    ctx.stroke();

    // Ribbed cylindrical-oval warm paper lantern body (matching intro.mp4)
    var lantGrad = ctx.createRadialGradient(lx, ly - 1, 1.5, lx, ly, 10);
    lantGrad.addColorStop(0, '#fffbe0');
    lantGrad.addColorStop(0.55, allCollected ? '#f7c552' : '#e5a446');
    lantGrad.addColorStop(1, '#c66d26');
    ctx.fillStyle = lantGrad;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6.8, 9.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate horizontal bamboo lantern ribs + dark wood caps
    ctx.strokeStyle = 'rgba(128, 66, 20, 0.36)';
    ctx.lineWidth = 0.75;
    for (var rib = -2; rib <= 2; rib++) {
      var rY = ly + rib * 3.1;
      var rW = Math.sqrt(Math.max(0, 1 - Math.pow((rib * 3.1) / 9.2, 2))) * 6.5;
      ctx.beginPath();
      ctx.moveTo(lx - rW, rY);
      ctx.lineTo(lx + rW, rY);
      ctx.stroke();
    }
    ctx.fillStyle = '#32241a';
    ctx.fillRect(lx - 3.6, ly - 9.8, 7.2, 2.0);
    ctx.fillRect(lx - 3.2, ly + 8.0, 6.4, 2.0);

    // Rippling golden lantern water reflection (visible in paper, mist, and moon!)
    var reflCount = tok.isDark ? 6 : 4;
    for (var s = 0; s < reflCount; s++) {
      var ry = 10 + s * 5.2;
      var rw = (15 - s * 1.9) + Math.sin(nowSec * 3.6 + s) * 2.8;
      var ra = (tok.isDark ? 0.30 : 0.22) - s * 0.04;
      if (ra > 0.02) {
        ctx.fillStyle = 'rgba(252, 206, 108, ' + ra.toFixed(3) + ')';
        ctx.fillRect(lx - rw * 0.5, ry, rw, 1.8);
      }
    }

    ctx.restore();
  };

  // ============================================================
  // Layer 9: Origami Paper Boat(s), Ink Wake & Replay Ink Brush
  // ============================================================
  Renderer.prototype._drawSingleBoat = function (ctx, b, tok, nowSec, isTwin) {
    if (!b) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle || 0);

    // Tiny warm bow lantern glow in moon theme
    if (tok.isDark) {
      var bg = ctx.createRadialGradient(14, 0, 1, 12, 0, 34);
      bg.addColorStop(0, isTwin ? 'rgba(255, 184, 152, 0.56)' : 'rgba(255, 224, 148, 0.52)');
      bg.addColorStop(0.45, isTwin ? 'rgba(222, 92, 74, 0.18)' : 'rgba(240, 162, 74, 0.16)');
      bg.addColorStop(1, 'rgba(240, 162, 74, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(12, 0, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sculptural Xuan-paper origami boat (matched to intro.mp4 art style)
    var paperLit = isTwin
      ? (tok.isDark ? '#f2cbc2' : '#faf0ec')
      : (tok.isDark ? '#e6edf6' : '#f8f3e8');
    var paperMid = isTwin
      ? (tok.isDark ? '#d6978b' : '#e6c2b8')
      : (tok.isDark ? '#bcc8d8' : '#dcd4c4');
    var paperShade = isTwin
      ? (tok.isDark ? '#9e5d54' : '#be8a7e')
      : (tok.isDark ? '#8b9ab0' : '#b2aa9c');
    var paperDeep = isTwin
      ? (tok.isDark ? '#78443d' : '#9c6e64')
      : (tok.isDark ? '#68788e' : '#948c7f');
    var inkEdge = tok.isDark ? 'rgba(34, 46, 66, 0.72)' : 'rgba(62, 54, 44, 0.58)';

    // Soft watery mirror reflection slightly offset below hull
    ctx.save();
    ctx.translate(2, 5.5);
    ctx.fillStyle = tok.isDark ? 'rgba(6, 12, 22, 0.34)' : 'rgba(68, 62, 52, 0.14)';
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(7, 10.5);
    ctx.lineTo(-15, 8.5);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-15, -8.5);
    ctx.lineTo(7, -10.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Left lit hull side facet
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(7, -11);
    ctx.lineTo(-15, -8.8);
    ctx.lineTo(-21, 0);
    ctx.closePath();
    ctx.fillStyle = paperLit;
    ctx.fill();

    // Right shaded hull side facet
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(7, 11);
    ctx.lineTo(-15, 8.8);
    ctx.lineTo(-21, 0);
    ctx.closePath();
    ctx.fillStyle = paperMid;
    ctx.fill();

    // Outer ink-wash hull outline
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(7, 11);
    ctx.lineTo(-15, 8.8);
    ctx.lineTo(-21, 0);
    ctx.lineTo(-15, -8.8);
    ctx.lineTo(7, -11);
    ctx.closePath();
    ctx.strokeStyle = inkEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Recessed interior fold cavity
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(4, 5.8);
    ctx.lineTo(-13, 4.8);
    ctx.lineTo(-13, -4.8);
    ctx.lineTo(4, -5.8);
    ctx.closePath();
    ctx.fillStyle = paperDeep;
    ctx.fill();

    // Sculptural raised central origami triangular peak (two-tone light/shadow)
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-3, -5.6);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fillStyle = paperLit;
    ctx.fill();
    ctx.strokeStyle = inkEdge;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-3, 5.6);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fillStyle = paperShade;
    ctx.fill();
    ctx.stroke();

    // Center origami spine crease
    ctx.strokeStyle = inkEdge;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(-20, 0);
    ctx.stroke();

    if (tok.isDark) {
      var flicker = 0.85 + 0.15 * Math.sin(nowSec * 9);
      ctx.fillStyle = 'rgba(255, 232, 160, ' + flicker.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(15, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  Renderer.prototype._drawReplayStroke = function (ctx, pts, count, tok, isTwin) {
    if (!pts || count < 2) return;
    var limit = Math.min(pts.length, count);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 1; i < limit; i++) {
      var frac = i / limit;
      ctx.strokeStyle = isTwin
        ? (tok.isDark ? 'rgba(242, 146, 128, ' + (0.28 + frac * 0.48).toFixed(3) + ')' : 'rgba(186, 62, 48, ' + (0.25 + frac * 0.45).toFixed(3) + ')')
        : (tok.isDark ? 'rgba(186, 218, 248, ' + (0.28 + frac * 0.52).toFixed(3) + ')' : 'rgba(34, 38, 42, ' + (0.24 + frac * 0.50).toFixed(3) + ')');
      ctx.lineWidth = 2.0 + Math.sin(frac * Math.PI) * 2.8;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
      ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.restore();
  };

  Renderer.prototype._drawBoat = function (ctx, state, tok, nowSec) {
    // If Win Ink-Replay is running, draw the progressive brush trail and animated ghost boat(s)
    if (state.replay && state.replay.active) {
      var rp = state.replay;
      this._drawReplayStroke(ctx, rp.trail, rp.cursor, tok, false);
      if (rp.ghostBoat) this._drawSingleBoat(ctx, rp.ghostBoat, tok, nowSec, false);
      if (rp.twinTrail && rp.twinTrail.length > 1) {
        this._drawReplayStroke(ctx, rp.twinTrail, rp.twinCursor, tok, true);
        if (rp.ghostTwin) this._drawSingleBoat(ctx, rp.ghostTwin, tok, nowSec, true);
      }
      return;
    }

    var b = state.boat;
    if (!b) return;

    // Track wake trail internally if physics.js doesn't attach boat.trail
    var lvlId = state.def ? state.def.id : null;
    if (lvlId !== this._lastLevelId) {
      this._boatWake = [];
      this._lastLevelId = lvlId;
    }

    var trail = b.trail;
    if (!trail) {
      var last = this._boatWake[this._boatWake.length - 1];
      if (!last || Math.hypot(b.x - last.x, b.y - last.y) > 4.5) {
        if (last && Math.hypot(b.x - last.x, b.y - last.y) > 90) {
          this._boatWake = [];
        }
        this._boatWake.push({ x: b.x, y: b.y });
        if (this._boatWake.length > 26) this._boatWake.shift();
      }
      trail = this._boatWake;
    }

    // Soft ink-bleed wake trail for primary boat
    if (trail && trail.length > 2) {
      ctx.save();
      ctx.lineCap = 'round';
      for (var i = 1; i < trail.length; i++) {
        var frac = i / trail.length;
        ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + (frac * (tok.isDark ? 0.22 : 0.16)).toFixed(3) + ')';
        ctx.lineWidth = 1.5 + frac * 4.5;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    this._drawSingleBoat(ctx, b, tok, nowSec, false);

    // Optional Twin Boat & its soft wake
    if (state.twinBoat) {
      var tb = state.twinBoat;
      if (tb.fullTrail && tb.fullTrail.length > 2) {
        var startIdx = Math.max(1, tb.fullTrail.length - 18);
        ctx.save();
        ctx.lineCap = 'round';
        for (var j = startIdx; j < tb.fullTrail.length; j++) {
          var tf = (j - startIdx + 1) / (tb.fullTrail.length - startIdx + 1);
          ctx.strokeStyle = 'rgba(196, 82, 68, ' + (tf * 0.20).toFixed(3) + ')';
          ctx.lineWidth = 1.4 + tf * 3.8;
          ctx.beginPath();
          ctx.moveTo(tb.fullTrail[j - 1].x, tb.fullTrail[j - 1].y);
          ctx.lineTo(tb.fullTrail[j].x, tb.fullTrail[j].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      this._drawSingleBoat(ctx, tb, tok, nowSec, true);
    }
  };

  // ============================================================
  // Layer 10: Brushwork Dry-Brush (飞白) Ripples
  // ============================================================
  Renderer.prototype._drawRipples = function (ctx, state, tok) {
    var ripples = state.ripples || [];
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      var r = rp.r || 1;
      var maxR = rp.maxR || 200;
      var prog = clamp(r / maxR, 0, 1);
      var baseAlpha = rp.alpha !== undefined ? rp.alpha : (1 - prog);
      var alpha = clamp(baseAlpha * (1 - prog * 0.25), 0, 1);
      if (alpha <= 0.01) continue;

      var charge = rp.charge || 0;
      var isRain = rp.player === false && maxR <= 70;
      var colRgb = tok.ink;
      if (rp.color === 'echo') {
        colRgb = tok.isDark ? '112, 224, 214' : '46, 146, 138';
      } else if (rp.color === 'gold') {
        colRgb = tok.isDark ? '252, 214, 108' : '212, 148, 36';
      } else if (rp.color && typeof rp.color === 'string') {
        if (rp.color.indexOf('20') >= 0 || rp.color.indexOf('d') >= 0 || rp.color.indexOf('c') >= 0 || rp.color.indexOf('red') >= 0 || rp.color.indexOf('#d') === 0 || rp.color.indexOf('#c') === 0 || rp.color.indexOf('#e') === 0) {
          colRgb = tok.isDark ? '245, 118, 108' : '198, 56, 48';
        }
      }

      ctx.save();
      ctx.translate(rp.x, rp.y);

      // Organic ink-bleed core dot at birth
      if (prog < 0.22 && !isRain) {
        var coreA = (1 - prog / 0.22) * (0.38 + charge * 0.32);
        var coreR = (3.5 + charge * 6.5) * (1 + prog * 1.4);
        var cg = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
        cg.addColorStop(0, 'rgba(' + colRgb + ', ' + coreA.toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(' + colRgb + ', 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Concentric dry-brush rings
      var ringCount = isRain ? 1 : (charge > 0.45 ? 3 : 2);
      var seedPhase = (rp.x * 0.03 + rp.y * 0.05);

      for (var k = 0; k < ringCount; k++) {
        var rr = r - k * (9 + charge * 5);
        if (rr <= 2) continue;
        var ringAlpha = alpha * (k === 0 ? 0.78 : (k === 1 ? 0.42 : 0.24));
        if (isRain) ringAlpha *= 0.58;

        ctx.strokeStyle = 'rgba(' + colRgb + ', ' + ringAlpha.toFixed(3) + ')';
        ctx.lineWidth = (k === 0 ? (1.5 + charge * 2.2) : 1.0) * (1 - prog * 0.55);
        ctx.lineCap = 'round';

        // Slightly imperfect organic ring with subtle feibai (飞白) gaps
        var segs = isRain ? 24 : 36;
        ctx.beginPath();
        for (var s = 0; s <= segs; s++) {
          var a = (s / segs) * Math.PI * 2;
          var wob = 1 + 0.018 * Math.sin(a * 5 + seedPhase + k) + 0.012 * Math.cos(a * 3 - seedPhase);
          var px = Math.cos(a) * rr * wob;
          var py = Math.sin(a) * rr * wob;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Subtle dry-brush outer accent arcs on primary charged wave
        if (k === 0 && !isRain && prog < 0.78) {
          ctx.strokeStyle = 'rgba(' + colRgb + ', ' + (ringAlpha * 0.45).toFixed(3) + ')';
          ctx.lineWidth = (2.2 + charge * 2.4) * (1 - prog * 0.6);
          ctx.beginPath();
          ctx.arc(0, 0, rr + 1.2, seedPhase, seedPhase + 1.4);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rr - 1.2, seedPhase + Math.PI, seedPhase + Math.PI + 1.15);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  };

  // ============================================================
  // Layer 11: Live Hold-to-Charge Ink-Bloom Indicator
  // ============================================================
  Renderer.prototype._drawChargeIndicator = function (ctx, state, tok, nowSec) {
    var ch = state.charge;
    if (!ch) return;

    var power = clamp(ch.power !== undefined ? ch.power : 0, 0, 1);
    var r = 16 + power * 46;
    var reachR = 95 + power * 105;
    var tierLabel = power < 0.35 ? '微澜' : (power < 0.75 ? '清波' : '惊涛');
    var tierCol = power < 0.35
      ? (tok.isDark ? 'rgba(176, 210, 240, 0.78)' : 'rgba(56, 68, 76, 0.74)')
      : (power < 0.75
          ? (tok.isDark ? 'rgba(116, 218, 208, 0.86)' : 'rgba(42, 134, 126, 0.86)')
          : (tok.isDark ? 'rgba(248, 126, 108, 0.92)' : 'rgba(196, 56, 46, 0.92)'));

    ctx.save();
    ctx.translate(ch.x, ch.y);

    // Soft dashed estimated push-reach preview ring
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + (0.14 + power * 0.16).toFixed(3) + ')';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, reachR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Soft expanding ink pool
    var pg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.9);
    pg.addColorStop(0, 'rgba(' + tok.ink + ', ' + (0.14 + power * 0.24).toFixed(3) + ')');
    pg.addColorStop(1, 'rgba(' + tok.ink + ', 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Expanding organic ink ring
    ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + (0.35 + power * 0.5).toFixed(3) + ')';
    ctx.lineWidth = 1.4 + power * 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Tier progress arc
    if (power > 0.05) {
      ctx.strokeStyle = tierCol;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.5, -Math.PI * 0.5, -Math.PI * 0.5 + power * Math.PI * 2);
      ctx.stroke();
    }

    // Subtle radial brush ticks
    var ticks = 10;
    ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + (0.25 + power * 0.4).toFixed(3) + ')';
    ctx.lineWidth = 1.2;
    for (var i = 0; i < ticks; i++) {
      var a = (i / ticks) * Math.PI * 2 + nowSec * 0.9;
      var inner = r + 7;
      var outer = inner + 3 + power * 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Poetic 3-tier power calligraphy label
    if (power > 0.08) {
      ctx.font = 'bold 12px "Songti SC", "STSong", "KaiTi", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = tierCol;
      ctx.fillText(tierLabel, 0, -(r + 12));
    }

    ctx.restore();
  };

  // ============================================================
  // Layer 12: Particles & Splashes
  // ============================================================
  Renderer.prototype._drawParticles = function (ctx, state, tok) {
    var parts = state.particles || [];
    if (!parts.length) return;

    ctx.save();
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var lifeFrac = (p.life !== undefined && p.maxLife)
        ? clamp(p.life / p.maxLife, 0, 1)
        : (p.alpha !== undefined ? clamp(p.alpha, 0, 1) : 0.7);
      if (lifeFrac <= 0.01) continue;

      var rad = (p.r || p.size || 2.5) * (0.55 + 0.45 * lifeFrac);
      ctx.globalAlpha = lifeFrac;

      if (p.type === 'petal') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = p.color || (tok.isDark ? '#f0625a' : '#d13d36');
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 1.4, rad * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color || ('rgba(' + tok.ink + ', 0.75)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // ============================================================
  // Layer 13: Zero-Stutter 6 Dynamic Weather VFX (blended by weatherMix)
  // ============================================================
  Renderer.prototype._getWeatherMix = function (state, name) {
    if (state.weatherMix && typeof state.weatherMix[name] === 'number') {
      return clamp(state.weatherMix[name], 0, 1);
    }
    return (state.weather || 'calm') === name ? 1 : 0;
  };

  Renderer.prototype._drawWeather = function (ctx, state, tok, nowSec) {
    var calmW = this._getWeatherMix(state, 'calm');
    var rainW = this._getWeatherMix(state, 'rain');
    var windW = this._getWeatherMix(state, 'wind');
    var snowW = this._getWeatherMix(state, 'snow');
    var petalW = this._getWeatherMix(state, 'petals');
    var mistW = this._getWeatherMix(state, 'mist');

    var wind = state.wind || { angle: 0.2, strength: 1 };
    var wAng = wind.angle !== undefined ? wind.angle : 0.2;
    var ux = Math.cos(wAng);
    var uy = Math.sin(wAng);

    // 1. calm (晴澜): subtle shimmering water light motes
    if (calmW > 0.02) {
      ctx.save();
      for (var cm = 0; cm < this._fallbackMotes.length; cm++) {
        var mt = this._fallbackMotes[cm];
        var shimmer = 0.5 + 0.5 * Math.sin(nowSec * mt.speed * 1.4 + mt.phase);
        var ma = calmW * shimmer * (tok.isDark ? 0.22 : 0.36);
        if (ma < 0.01) continue;
        ctx.fillStyle = tok.isDark
          ? 'rgba(220, 238, 255, ' + ma.toFixed(3) + ')'
          : 'rgba(255, 252, 236, ' + ma.toFixed(3) + ')';
        var mx = (mt.x + Math.sin(nowSec * 0.4 + mt.phase) * 8 + this.W) % this.W;
        var my = (mt.y + Math.cos(nowSec * 0.35 + mt.phase) * 5 + this.H) % this.H;
        ctx.beginPath();
        ctx.arc(mx, my, mt.r * (0.7 + 0.5 * shimmer), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. mist (岚雾): slow drifting multi-layer translucent ink-mist bands
    if (mistW > 0.02) {
      var bands = (state.mistBands && state.mistBands.length) ? state.mistBands : this._fallbackMist;
      ctx.save();
      for (var mb = 0; mb < bands.length; mb++) {
        var b = bands[mb];
        var bSpeed = b.speed !== undefined ? b.speed : 10;
        var bx = (b.x !== undefined && state.mistBands)
          ? b.x
          : ((b.x + nowSec * bSpeed) % (this.W + 420)) - 210;
        var by = (b.y !== undefined ? b.y : 120 + mb * 80) + Math.sin(nowSec * 0.35 + (b.phase || mb)) * 12;
        var brx = b.rx || b.w || 220;
        var bry = b.ry || b.h || 48;
        var alpha = mistW * (b.alpha !== undefined ? b.alpha : (tok.isDark ? 0.14 : 0.24));

        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(1, bry / Math.max(1, brx));
        var mg = ctx.createRadialGradient(0, 0, 10, 0, 0, brx);
        mg.addColorStop(0, 'rgba(' + tok.mist + ', ' + alpha.toFixed(3) + ')');
        mg.addColorStop(0.6, 'rgba(' + tok.mist + ', ' + (alpha * 0.48).toFixed(3) + ')');
        mg.addColorStop(1, 'rgba(' + tok.mist + ', 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(0, 0, brx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. rain (烟雨): slanted ink-silver rain streaks + crisp surface splashes
    if (rainW > 0.02) {
      var drops = (state.rainDrops && state.rainDrops.length) ? state.rainDrops : null;
      ctx.save();
      ctx.strokeStyle = tok.rain;
      ctx.lineCap = 'round';

      if (drops) {
        for (var i = 0; i < drops.length; i++) {
          var d = drops[i];
          var len = d.len || 14;
          var dx = d.vx !== undefined ? d.vx * 0.025 : -3.2;
          var dy = d.vy !== undefined ? d.vy * 0.025 : len;
          ctx.lineWidth = d.width || 1.05;
          ctx.globalAlpha = rainW * (d.alpha !== undefined ? d.alpha : 0.55);
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + dx, d.y + dy);
          ctx.stroke();

          if (d.splash || (d.y > this.H * 0.18 && ((i + Math.floor(nowSec * 12)) % 17 === 0))) {
            ctx.beginPath();
            ctx.arc(d.x + dx, d.y + dy, 2.2, Math.PI, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else {
        for (var f = 0; f < this._fallbackRain.length; f++) {
          var fd = this._fallbackRain[f];
          var fy = (fd.y + nowSec * fd.speed) % this.H;
          var fx = (fd.x - nowSec * fd.speed * 0.16 + this.W * 10) % this.W;
          ctx.lineWidth = 1.05;
          ctx.globalAlpha = rainW * fd.alpha;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx - fd.len * 0.18, fy + fd.len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4. wind (清风): graceful curved ink-wind ribbons
    if (windW > 0.02) {
      var streaks = (state.windStreaks && state.windStreaks.length) ? state.windStreaks : null;
      ctx.save();
      ctx.strokeStyle = tok.wind;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.3;

      if (streaks) {
        for (var j = 0; j < streaks.length; j++) {
          var st = streaks[j];
          var slen = st.len || 75;
          ctx.globalAlpha = windW * (st.alpha !== undefined ? st.alpha : 0.55);
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          var wmx = st.x + ux * slen * 0.5 - uy * Math.sin(nowSec * 3 + j) * 7;
          var wmy = st.y + uy * slen * 0.5 + ux * Math.sin(nowSec * 3 + j) * 7;
          ctx.quadraticCurveTo(wmx, wmy, st.x + ux * slen, st.y + uy * slen);
          ctx.stroke();
        }
      } else {
        for (var fw = 0; fw < this._fallbackWind.length; fw++) {
          var ws = this._fallbackWind[fw];
          var sx = (ws.x + nowSec * ws.speed * ux + this.W * 20) % this.W;
          var sy = (ws.y + nowSec * ws.speed * uy + this.H * 20) % this.H;
          var curve = Math.sin(nowSec * 2.6 + ws.phase) * ws.amp;
          ctx.globalAlpha = windW * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(
            sx + ux * ws.len * 0.5 - uy * curve,
            sy + uy * ws.len * 0.5 + ux * curve,
            sx + ux * ws.len,
            sy + uy * ws.len
          );
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 5. snow (飞雪): soft layered drifting snowflakes
    if (snowW > 0.02) {
      var flakes = (state.snowFlakes && state.snowFlakes.length) ? state.snowFlakes : null;
      ctx.save();
      if (flakes) {
        for (var sf = 0; sf < flakes.length; sf++) {
          var fl = flakes[sf];
          var fa = snowW * (fl.alpha !== undefined ? fl.alpha : 0.65);
          if (fa < 0.01) continue;
          var fr = fl.r || fl.size || 2.4;
          ctx.globalAlpha = fa;
          if (this.theme === 'paper') {
            // Soft ink-rimmed pearl snow visible on warm Xuan paper
            ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
            ctx.strokeStyle = 'rgba(96, 108, 120, 0.36)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, fr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            // Luminous pearl-white snowflakes on mist / moon themes
            ctx.fillStyle = 'rgba(242, 248, 255, 0.92)';
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, fr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        for (var fs = 0; fs < this._fallbackSnow.length; fs++) {
          var ffl = this._fallbackSnow[fs];
          var fyS = (ffl.y + nowSec * ffl.speed) % this.H;
          var fxS = (ffl.x + Math.sin(nowSec * 1.1 + ffl.phase) * ffl.sway + this.W) % this.W;
          ctx.globalAlpha = snowW * ffl.alpha;
          if (this.theme === 'paper') {
            ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
            ctx.strokeStyle = 'rgba(96, 108, 120, 0.36)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.arc(fxS, fyS, ffl.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(242, 248, 255, 0.92)';
            ctx.beginPath();
            ctx.arc(fxS, fyS, ffl.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    // 6. Swirling blossom petals (strongest in 'petals' 花雨, light in 'wind' 清风)
    var totalPetalW = Math.max(petalW, windW * 0.45);
    if (totalPetalW > 0.02) {
      var amb = (state.ambientPetals && state.ambientPetals.length) ? state.ambientPetals : null;
      ctx.save();
      if (amb) {
        var drawCount = petalW > 0.2 ? amb.length : Math.ceil(amb.length * 0.42);
        for (var a = 0; a < drawCount; a++) {
          var ap = amb[a];
          var pAlpha = totalPetalW * (ap.alpha !== undefined ? ap.alpha : 0.72);
          ctx.save();
          ctx.translate(ap.x, ap.y);
          ctx.rotate(ap.angle !== undefined ? ap.angle : (nowSec * 2 + a));
          ctx.globalAlpha = pAlpha;
          var pSize = ap.size || 4.8;
          ctx.fillStyle = (a % 3 === 0)
            ? (tok.isDark ? '#f6b2b0' : '#efb0aa')
            : (tok.isDark ? '#e86862' : '#cf463e');
          ctx.beginPath();
          ctx.moveTo(0, -pSize);
          ctx.bezierCurveTo(pSize * 0.78, -pSize * 0.6, pSize * 0.75, pSize * 0.55, 0, pSize * 0.88);
          ctx.bezierCurveTo(-pSize * 0.75, pSize * 0.55, -pSize * 0.78, -pSize * 0.6, 0, -pSize);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        var fbCount = petalW > 0.2 ? this._fallbackPetals.length : 10;
        for (var fp = 0; fp < fbCount; fp++) {
          var pp = this._fallbackPetals[fp];
          var px = (pp.x + nowSec * pp.speed * (ux || 0.7) + this.W * 20) % this.W;
          var py = (pp.y + nowSec * pp.drift + Math.sin(nowSec * 1.9 + pp.phase) * 16 + this.H * 20) % this.H;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(nowSec * 2.1 + pp.phase);
          ctx.globalAlpha = totalPetalW * 0.68;
          ctx.fillStyle = pp.blush
            ? (tok.isDark ? '#f6b2b0' : '#efb0aa')
            : (tok.isDark ? '#e86862' : '#cf463e');
          ctx.beginPath();
          ctx.moveTo(0, -pp.size);
          ctx.bezierCurveTo(pp.size * 0.78, -pp.size * 0.6, pp.size * 0.75, pp.size * 0.55, 0, pp.size * 0.88);
          ctx.bezierCurveTo(-pp.size * 0.75, pp.size * 0.55, -pp.size * 0.78, -pp.size * 0.6, 0, -pp.size);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  };

  // ============================================================
  // Song-Painting Living Micro-VFX & Corner Botanicals
  // ============================================================
  Renderer.prototype._drawWaterWeeds = function (ctx, state, tok, nowSec) {
    var wind = state.wind || { vx: 0, vy: 0, strength: 0 };
    var swayBias = clamp((wind.vx || 0) * 0.015, -0.4, 0.4);
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < this._weeds.length; i++) {
      var cluster = this._weeds[i];
      for (var j = 0; j < cluster.blades.length; j++) {
        var b = cluster.blades[j];
        var sway = Math.sin(nowSec * 1.35 + b.phase + i) * 6 + swayBias * 14;
        var ex = cluster.x + Math.cos(b.angle) * b.len + sway;
        var ey = cluster.y + Math.sin(b.angle) * b.len * 0.72;
        var cx = cluster.x + (ex - cluster.x) * 0.45 + b.curve * 0.5;
        var cy = cluster.y + (ey - cluster.y) * 0.55;
        ctx.strokeStyle = tok.isDark
          ? 'rgba(82, 132, 138, 0.16)'
          : (this.theme === 'mist' ? 'rgba(64, 102, 92, 0.13)' : 'rgba(88, 108, 86, 0.11)');
        ctx.lineWidth = 2.0 - (j % 2) * 0.6;
        ctx.beginPath();
        ctx.moveTo(cluster.x, cluster.y);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  Renderer.prototype._drawMoonWaterReflection = function (ctx, state, tok, nowSec) {
    if (!tok.isDark) return;
    var mx = this.W * 0.52;
    var my = 122;
    var rBase = 28;
    var ripples = state.ripples || [];
    var boat = state.boat;

    // Check if any ripple or boat fractures the reflection
    var disturb = 0;
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      var d = Math.hypot(rp.x - mx, rp.y - my);
      if (Math.abs(d - (rp.r || 0)) < 42 || d < 58) {
        disturb = Math.max(disturb, 0.85 * (1 - clamp((rp.r || 0) / (rp.maxR || 200), 0, 1)));
      }
    }
    if (boat && Math.hypot(boat.x - mx, boat.y - my) < 76) {
      disturb = Math.max(disturb, 0.72);
    }

    ctx.save();
    // Soft moon halo on water
    var halo = ctx.createRadialGradient(mx, my, 4, mx, my, rBase * 2.8);
    halo.addColorStop(0, 'rgba(232, 242, 255, 0.22)');
    halo.addColorStop(0.5, 'rgba(148, 186, 232, 0.08)');
    halo.addColorStop(1, 'rgba(148, 186, 232, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, rBase * 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Sliced shimmering reflection disc
    var slices = 12;
    for (var s = 0; s < slices; s++) {
      var frac = (s / (slices - 1)) * 2 - 1;
      var sy = my + frac * rBase * 0.92;
      var halfW = Math.sqrt(Math.max(0, 1 - frac * frac)) * rBase * 1.15;
      var waveOff = Math.sin(nowSec * 2.6 + s * 1.3) * (1.8 + disturb * 9.5);
      var alpha = (0.16 + 0.12 * (1 - Math.abs(frac))) * (1 - disturb * 0.28);
      ctx.fillStyle = 'rgba(236, 244, 255, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(mx - halfW + waveOff, sy, halfW * 2, 2.2);
    }

    // Fractured silver-gold sparkles when disturbed
    if (disturb > 0.08) {
      for (var sp = 0; sp < 10; sp++) {
        var sa = (sp / 10) * Math.PI * 2 + nowSec * 1.4;
        var sr = 14 + ((sp * 19 + nowSec * 16) % (28 + disturb * 22));
        ctx.fillStyle = sp % 2 === 0
          ? 'rgba(255, 242, 198, ' + (disturb * 0.55).toFixed(3) + ')'
          : 'rgba(218, 238, 255, ' + (disturb * 0.6).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx + Math.cos(sa) * sr, my + Math.sin(sa) * sr * 0.72, 1.4 + disturb * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  Renderer.prototype._drawCornerBotanicals = function (ctx, state, tok, nowSec) {
    var wind = state.wind || { strength: 0, vx: 0 };
    var windW = this._getWeatherMix(state, 'wind');
    var petalW = this._getWeatherMix(state, 'petals');
    var rainW = this._getWeatherMix(state, 'rain');
    var swayAmp = 4 + (wind.strength || 0) * 0.35 + (windW + petalW) * 9;
    var sway = Math.sin(nowSec * 1.4) * swayAmp;

    // 1. Top-left overhanging ink bamboo twigs
    ctx.save();
    ctx.strokeStyle = tok.isDark ? 'rgba(130, 166, 178, 0.28)' : 'rgba(42, 58, 48, 0.32)';
    ctx.fillStyle = tok.isDark ? 'rgba(116, 158, 166, 0.26)' : 'rgba(54, 78, 58, 0.28)';
    ctx.lineCap = 'round';
    var stalks = [
      { x0: -8, y0: 44, cx: 48, cy: 52 + sway * 0.3, x1: 112 + sway * 0.6, y1: 88 + sway * 0.2 },
      { x0: 18, y0: -6, cx: 44, cy: 36, x1: 78 + sway * 0.5, y1: 72 + sway * 0.3 }
    ];
    for (var s = 0; s < stalks.length; s++) {
      var st = stalks[s];
      ctx.lineWidth = 2.0 - s * 0.5;
      ctx.beginPath();
      ctx.moveTo(st.x0, st.y0);
      ctx.quadraticCurveTo(st.cx, st.cy, st.x1, st.y1);
      ctx.stroke();

      // Bamboo leaf blades clustered near tip
      for (var l = 0; l < 4; l++) {
        var ang = 0.55 + l * 0.42 + Math.sin(nowSec * 2.1 + l + s) * 0.08;
        ctx.save();
        ctx.translate(st.x1 - l * 10, st.y1 - l * 6);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(14, -4, 28, 0);
        ctx.quadraticCurveTo(14, 4, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();

    // 2. Top-right slender weeping willow strands
    ctx.save();
    ctx.strokeStyle = tok.isDark ? 'rgba(134, 174, 162, 0.22)' : 'rgba(66, 88, 62, 0.24)';
    ctx.fillStyle = tok.isDark ? 'rgba(128, 172, 154, 0.22)' : 'rgba(84, 112, 74, 0.24)';
    var strands = 4;
    for (var w = 0; w < strands; w++) {
      var rx = this.W - 18 - w * 28;
      var len = 78 + (w % 2) * 38;
      var wSway = Math.sin(nowSec * 1.25 + w * 0.9) * swayAmp + (windW * 12);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.quadraticCurveTo(rx - 8 + wSway * 0.45, len * 0.55, rx - 14 + wSway, len);
      ctx.stroke();

      // Delicate willow leaf ticks
      for (var t = 0.22; t <= 0.92; t += 0.22) {
        var lx = rx - 14 * t + wSway * t;
        var ly = len * t;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(1.15 + Math.sin(nowSec * 2 + t * 5) * 0.12);
        ctx.beginPath();
        ctx.ellipse(6, 0, 6.5, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Occasional dewdrop dripping from leaf tip in rain weather
    if (rainW > 0.25) {
      var dropT = (nowSec * 1.35) % 1;
      var dx = 112 + sway * 0.6;
      var dy = 88 + dropT * 52;
      ctx.fillStyle = tok.isDark ? 'rgba(198, 224, 248, 0.62)' : 'rgba(88, 108, 122, 0.48)';
      ctx.globalAlpha = rainW * (1 - dropT);
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  Renderer.prototype._drawLivingCreatures = function (ctx, state, tok, nowSec) {
    if (tok.isDark) {
      // Moon theme: 8 warm golden fireflies around harbor & lotuses
      var ripples = state.ripples || [];
      ctx.save();
      for (var i = 0; i < this._fireflies.length; i++) {
        var ff = this._fireflies[i];
        ff.x = ff.bx + Math.sin(nowSec * ff.speed + ff.phase) * 28 + ff.ox;
        ff.y = ff.by + Math.cos(nowSec * ff.speed * 0.8 + ff.phase) * 18 + ff.oy;
        ff.ox *= 0.94;
        ff.oy *= 0.94;

        for (var r = 0; r < ripples.length; r++) {
          var rp = ripples[r];
          var d = Math.hypot(ff.x - rp.x, ff.y - rp.y);
          if (d < 85 && d > 1) {
            ff.ox += ((ff.x - rp.x) / d) * 1.4;
            ff.oy += ((ff.y - rp.y) / d) * 1.4;
          }
        }

        var glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nowSec * 2.8 + ff.phase * 2));
        var fg = ctx.createRadialGradient(ff.x, ff.y, 0.5, ff.x, ff.y, 11);
        fg.addColorStop(0, 'rgba(255, 240, 168, ' + (glow * 0.88).toFixed(3) + ')');
        fg.addColorStop(0.45, 'rgba(248, 198, 78, ' + (glow * 0.32).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(248, 198, 78, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Paper / mist / calm / petals: 2 delicate cinnabar-winged ink dragonflies
      var lotuses = state.lotuses || [];
      var ripples2 = state.ripples || [];
      ctx.save();
      for (var dIdx = 0; dIdx < this._dragonflies.length; dIdx++) {
        var df = this._dragonflies[dIdx];
        if (!df.perched) {
          var targetL = lotuses.length ? lotuses[df.targetLotus % lotuses.length] : null;
          if (targetL) {
            df.tx = targetL.x + Math.cos(nowSec * 0.2 + dIdx) * (targetL.r || 22) * 0.65;
            df.ty = targetL.y + Math.sin(nowSec * 0.2 + dIdx) * (targetL.r || 22) * 0.65;
          }
          var dx = df.tx - df.x;
          var dy = df.ty - df.y;
          var dist = Math.hypot(dx, dy);
          if (dist > 6) {
            df.angle = Math.atan2(dy, dx);
            df.x += (dx / dist) * 1.45;
            df.y += (dy / dist) * 1.45;
          } else {
            df.perched = true;
            df.perchTimer = 180;
          }
        } else {
          df.perchTimer--;
          if (df.perchTimer <= 0) {
            df.perched = false;
            df.targetLotus = (df.targetLotus + 1) % Math.max(1, lotuses.length);
          }
          // Startle if a ripple or boat nears
          var startled = state.boat && Math.hypot(state.boat.x - df.x, state.boat.y - df.y) < 72;
          for (var rr = 0; rr < ripples2.length && !startled; rr++) {
            if (Math.hypot(ripples2[rr].x - df.x, ripples2[rr].y - df.y) < 90) startled = true;
          }
          if (startled) {
            df.perched = false;
            df.targetLotus = (df.targetLotus + 1) % Math.max(1, lotuses.length);
          }
        }

        var wingFlutter = Math.sin(nowSec * (df.perched ? 14 : 38) + df.phase) * 0.24;
        ctx.save();
        ctx.translate(df.x, df.y);
        ctx.rotate(df.angle);
        // Translucent cinnabar-tinted wings
        ctx.fillStyle = 'rgba(218, 92, 74, 0.34)';
        for (var side = -1; side <= 1; side += 2) {
          ctx.save();
          ctx.rotate(side * (1.1 + wingFlutter));
          ctx.beginPath();
          ctx.ellipse(5, 0, 7.5, 2.0, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.save();
          ctx.rotate(side * (1.45 - wingFlutter * 0.7));
          ctx.beginPath();
          ctx.ellipse(4, 0, 6.2, 1.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Slender ink body
        ctx.strokeStyle = 'rgba(34, 40, 44, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.fillStyle = '#cf3b2e';
        ctx.beginPath();
        ctx.arc(4.5, 0, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  };

  Renderer.prototype._drawExtraStateVFX = function (ctx, state, tok) {
    // 1. Optional full boat ink trail (留墨成画)
    var b = state.boat;
    if (b && b.fullTrail && b.fullTrail.length > 2 && (state.showFullTrail || state.zen)) {
      ctx.save();
      ctx.strokeStyle = tok.isDark ? 'rgba(182, 212, 240, 0.22)' : 'rgba(42, 48, 52, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(b.fullTrail[0].x, b.fullTrail[0].y);
      for (var i = 1; i < b.fullTrail.length; i++) {
        ctx.lineTo(b.fullTrail[i].x, b.fullTrail[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Collected petal-to-harbor luminous wisps (state.petalGuides)
    var guides = state.petalGuides;
    if (guides && guides.length) {
      ctx.save();
      for (var g = 0; g < guides.length; g++) {
        var pg = guides[g];
        var alpha = pg.alpha !== undefined ? pg.alpha : (pg.life && pg.maxLife ? clamp(pg.life / pg.maxLife, 0, 1) : 0.85);
        var rad = pg.r || pg.size || 4.5;
        var col = pg.golden ? '255, 224, 112' : (tok.isDark ? '248, 126, 112' : '214, 68, 58');
        var grad = ctx.createRadialGradient(pg.x, pg.y, 0.5, pg.x, pg.y, rad * 3);
        grad.addColorStop(0, 'rgba(255, 248, 220, ' + alpha.toFixed(3) + ')');
        grad.addColorStop(0.45, 'rgba(' + col + ', ' + (alpha * 0.72).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + col + ', 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pg.x, pg.y, rad * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Rock-edge ripple foam splashes (state.rockSplashes)
    var splashes = state.rockSplashes;
    if (splashes && splashes.length) {
      ctx.save();
      for (var rs = 0; rs < splashes.length; rs++) {
        var sp = splashes[rs];
        var sa = sp.life && sp.maxLife ? clamp(sp.life / sp.maxLife, 0, 1) : (sp.alpha !== undefined ? sp.alpha : 0.55);
        ctx.fillStyle = tok.isDark
          ? 'rgba(218, 236, 255, ' + (sa * 0.65).toFixed(3) + ')'
          : 'rgba(255, 252, 245, ' + (sa * 0.75).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, (sp.r || 2.2) * (0.6 + 0.4 * sa), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Charge inward-drifting ink motes (state.chargeMotes)
    var motes = state.chargeMotes;
    if (motes && motes.length && state.charge) {
      ctx.save();
      for (var cm = 0; cm < motes.length; cm++) {
        var mt = motes[cm];
        var ma = mt.alpha !== undefined ? mt.alpha : 0.5;
        ctx.fillStyle = 'rgba(' + tok.ink + ', ' + ma.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mt.x, mt.y, mt.r || 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // ============================================================
  // Layer 14: Scroll Calligraphy Poem & Signature Seal #1 (茂池 × 王)
  // ============================================================
  Renderer.prototype.drawMaochiSeal = function (ctx, cx, cy, scale, themeKey) {
    var s = scale || 1;
    var isDark = (themeKey || this.theme) === 'moon';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Base layer: tilted antique cinnabar square seal with hidden geometric "王" motif
    ctx.save();
    ctx.rotate(-0.04);
    var box = 30;
    ctx.fillStyle = isDark ? 'rgba(206, 62, 50, 0.24)' : 'rgba(182, 42, 34, 0.19)';
    ctx.strokeStyle = isDark ? 'rgba(222, 82, 68, 0.72)' : 'rgba(180, 42, 34, 0.78)';
    ctx.lineWidth = 1.6;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(-box * 0.5, -box * 0.5, box, box, 2.5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(-box * 0.5, -box * 0.5, box, box);
      ctx.strokeRect(-box * 0.5, -box * 0.5, box, box);
    }

    // Stylized ancient bronze/seal-script "王" with subtle inward cloud-curled ends
    ctx.strokeStyle = isDark ? 'rgba(228, 92, 78, 0.52)' : 'rgba(176, 38, 30, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Vertical spine
    ctx.moveTo(0, -9.5);
    ctx.lineTo(0, 9.5);
    // Top bar with subtle downward curl
    ctx.moveTo(-8.5, -7.2);
    ctx.quadraticCurveTo(-8.5, -9.5, -5.5, -9.5);
    ctx.lineTo(5.5, -9.5);
    ctx.quadraticCurveTo(8.5, -9.5, 8.5, -7.2);
    // Middle bar
    ctx.moveTo(-6.2, 0);
    ctx.lineTo(6.2, 0);
    // Bottom bar with subtle upward curl
    ctx.moveTo(-9.2, 7.2);
    ctx.quadraticCurveTo(-9.2, 9.5, -6.2, 9.5);
    ctx.lineTo(6.2, 9.5);
    ctx.quadraticCurveTo(9.2, 9.5, 9.2, 7.2);
    ctx.stroke();

    // Subtle carved stone speckles
    ctx.fillStyle = isDark ? 'rgba(22, 30, 44, 0.45)' : 'rgba(244, 236, 220, 0.55)';
    ctx.beginPath();
    ctx.arc(-9, -2, 0.9, 0, Math.PI * 2);
    ctx.arc(8, 4, 0.85, 0, Math.PI * 2);
    ctx.arc(-4, 10, 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Foreground layer: staggered expressive calligraphy "茂池" overlapping the seal
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var inkCol = isDark ? '#f2ece0' : '#1f1c18';
    var bleedCol = isDark ? 'rgba(10, 18, 32, 0.68)' : 'rgba(245, 238, 224, 0.72)';

    // "茂" upper-left slightly larger, tilted -0.08
    ctx.save();
    ctx.translate(-5.5, -4.2);
    ctx.rotate(-0.08);
    ctx.font = 'italic bold 16.5px "STXingkai", "Xingkai SC", "FZShuTi", "STKaiti", "KaiTi", serif';
    ctx.strokeStyle = bleedCol;
    ctx.lineWidth = 2.6;
    ctx.strokeText('茂', 0, 0);
    ctx.fillStyle = inkCol;
    ctx.fillText('茂', 0, 0);
    ctx.restore();

    // "池" lower-right flowing, tilted -0.04
    ctx.save();
    ctx.translate(6.2, 5.5);
    ctx.rotate(-0.04);
    ctx.font = 'italic bold 15.2px "STXingkai", "Xingkai SC", "FZShuTi", "STKaiti", "KaiTi", serif';
    ctx.strokeStyle = bleedCol;
    ctx.lineWidth = 2.6;
    ctx.strokeText('池', 0, 0);
    ctx.fillStyle = inkCol;
    ctx.fillText('池', 0, 0);
    ctx.restore();

    ctx.restore();
  };

  Renderer.prototype._drawCalligraphyAndSeal = function (ctx, state, tok) {
    var def = state.def || {};
    var poem = def.poem || '';

    ctx.save();
    var startX = this.W - 38;
    var startY = 38;
    var colGap = 22;
    var charGap = 19;

    if (poem) {
      var lines = poem.split(/[，。；、\n]+/).filter(function (s) { return s.trim().length > 0; });
      ctx.font = '14px "Songti SC", "STSong", "KaiTi", "SimSun", Georgia, serif';
      ctx.fillStyle = tok.poem;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var maxRows = 0;
      for (var c = 0; c < lines.length; c++) {
        var line = lines[c].trim();
        if (line.length > maxRows) maxRows = line.length;
        var cx = startX - c * colGap;
        for (var ch = 0; ch < line.length; ch++) {
          ctx.fillText(line[ch], cx, startY + ch * charGap);
        }
      }

      // Stamp personal Maochi-Wang signature seal below poem column
      var sealX = startX - Math.max(0, lines.length - 1) * colGap;
      var sealY = startY + maxRows * charGap + 22;
      this.drawMaochiSeal(ctx, sealX, sealY, 1.0, this.theme);
    } else {
      this.drawMaochiSeal(ctx, startX - 6, startY + 20, 1.0, this.theme);
    }

    ctx.restore();
  };

  // Export current canvas as a framed scroll painting PNG with optional full boat trail & comment
  Renderer.prototype.exportPaintingPNG = function (state, meta) {
    var info = meta || {};
    var prevShow = state ? state.showFullTrail : false;
    if (state && info.showTrail !== false) state.showFullTrail = true;

    var out = document.createElement('canvas');
    var padX = 48;
    var padTop = 44;
    var padBot = 92;
    out.width = this.W + padX * 2;
    out.height = this.H + padTop + padBot;
    var oc = out.getContext('2d');
    var isDark = this.theme === 'moon';

    // Outer scroll mounting paper
    oc.fillStyle = isDark ? '#0b1424' : (this.theme === 'mist' ? '#cad7d9' : '#e7dcc5');
    oc.fillRect(0, 0, out.width, out.height);
    oc.strokeStyle = isDark ? 'rgba(182, 210, 240, 0.25)' : 'rgba(84, 68, 48, 0.28)';
    oc.lineWidth = 1.5;
    oc.strokeRect(14, 14, out.width - 28, out.height - 28);

    // Re-render current scene cleanly into live canvas & composite it
    if (state) this.render(state, performance.now() * 0.001);
    oc.drawImage(this.canvas, padX, padTop, this.W, this.H);

    // Footer title, poetic comment, and signature seal
    var footerY = padTop + this.H + 46;
    oc.fillStyle = isDark ? '#e6eef8' : '#2c2620';
    oc.font = 'bold 18px "Songti SC", "STSong", "KaiTi", serif';
    oc.textAlign = 'left';
    oc.textBaseline = 'middle';
    var title = (state && state.def && state.def.name) ? ('墨韵渡舟 · ' + state.def.name) : '墨韵渡舟';
    oc.fillText(title, padX, footerY - 10);

    if (info.comment) {
      oc.fillStyle = isDark ? 'rgba(216, 230, 246, 0.78)' : 'rgba(66, 56, 46, 0.78)';
      oc.font = '14px "KaiTi", "STKaiti", "Songti SC", serif';
      oc.fillText('「' + info.comment + '」', padX, footerY + 16);
    }

    this.drawMaochiSeal(oc, out.width - padX - 24, footerY + 2, 1.35, this.theme);

    if (state) state.showFullTrail = prevShow;
    return out.toDataURL('image/png');
  };

  // ============================================================
  // New Mechanics: Jade Echo Stones, Stone Lanterns & Bamboo Gates, Floating Texts
  // ============================================================
  Renderer.prototype._drawEchoStones = function (ctx, state, tok, nowSec) {
    var list = state.echoStones || [];
    if (!list.length) return;
    for (var i = 0; i < list.length; i++) {
      var es = list[i];
      var r = es.r || 24;
      var pulse = es.pulse || 0;
      var idleWave = 0.5 + 0.5 * Math.sin(nowSec * 2.4 + (es.phase || 0));

      ctx.save();
      ctx.translate(es.x, es.y);

      // Ambient jade resonance aura
      var auraR = r * (1.55 + pulse * 0.9 + idleWave * 0.14);
      var ag = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, auraR);
      ag.addColorStop(0, 'rgba(72, 182, 174, ' + (0.24 + pulse * 0.35).toFixed(3) + ')');
      ag.addColorStop(1, 'rgba(72, 182, 174, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Octagonal carved jade stone body
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
        var rad = r * (k % 2 === 0 ? 1.0 : 0.93);
        var px = Math.cos(ang) * rad;
        var py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      var sg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
      if (tok.isDark) {
        sg.addColorStop(0, '#6ed8cf');
        sg.addColorStop(0.55, '#2b6f72');
        sg.addColorStop(1, '#14333d');
      } else {
        sg.addColorStop(0, '#a6dfd6');
        sg.addColorStop(0.55, '#4b928c');
        sg.addColorStop(1, '#265252');
      }
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = tok.isDark ? 'rgba(156, 238, 228, 0.72)' : 'rgba(32, 68, 66, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner concentric resonance ring mark
      ctx.strokeStyle = 'rgba(244, 255, 252, ' + (0.45 + pulse * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.46 + pulse * 0.16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(248, 255, 252, ' + (0.65 + pulse * 0.35).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 + pulse * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  Renderer.prototype._drawLanternsAndGates = function (ctx, state, tok, nowSec) {
    var gates = state.gates || [];
    for (var g = 0; g < gates.length; g++) {
      var gt = gates[g];
      var alpha = 1 - (gt.openAnim || 0);
      if (alpha <= 0.02) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      var dx = gt.x2 - gt.x1;
      var dy = gt.y2 - gt.y1;
      var len = Math.hypot(dx, dy) || 1;
      var ux = dx / len;
      var uy = dy / len;

      // Soft ink-mist barrier glow behind bamboo gate
      ctx.strokeStyle = tok.isDark ? 'rgba(116, 178, 176, 0.24)' : 'rgba(46, 72, 68, 0.18)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gt.x1, gt.y1);
      ctx.lineTo(gt.x2, gt.y2);
      ctx.stroke();

      // Main bamboo rail
      ctx.strokeStyle = tok.isDark ? '#78b0a6' : '#35544d';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(gt.x1, gt.y1);
      ctx.lineTo(gt.x2, gt.y2);
      ctx.stroke();

      // Bamboo nodes + subtle rope seal
      var nodes = Math.max(3, Math.floor(len / 44));
      for (var n = 0; n <= nodes; n++) {
        var frac = n / nodes;
        var nx = gt.x1 + dx * frac;
        var ny = gt.y1 + dy * frac;
        ctx.fillStyle = tok.isDark ? '#bce0d8' : '#1e3530';
        ctx.beginPath();
        ctx.arc(nx, ny, n === 0 || n === nodes ? 5.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center talisman / lock seal
      var mx = (gt.x1 + gt.x2) * 0.5;
      var my = (gt.y1 + gt.y2) * 0.5;
      ctx.fillStyle = '#c24132';
      ctx.beginPath();
      ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e4';
      ctx.font = 'bold 10px "Songti SC", "KaiTi", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('锁', mx, my + 0.5);

      ctx.restore();
    }

    var lanterns = state.lanterns || [];
    for (var i = 0; i < lanterns.length; i++) {
      var lt = lanterns[i];
      var r = lt.r || 20;
      var flicker = 0.88 + 0.12 * Math.sin(nowSec * 6 + (lt.phase || 0));

      ctx.save();
      ctx.translate(lt.x, lt.y);

      // Warm golden aura when lit
      if (lt.lit) {
        var gr = r * 2.5;
        var lg = ctx.createRadialGradient(0, 0, 2, 0, 0, gr);
        lg.addColorStop(0, 'rgba(255, 226, 134, ' + (0.58 * flicker).toFixed(3) + ')');
        lg.addColorStop(0.5, 'rgba(244, 168, 56, ' + (0.22 * flicker).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(244, 168, 56, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle dashed ring hinting ripple interaction
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = tok.isDark ? 'rgba(242, 200, 114, 0.42)' : 'rgba(182, 118, 42, 0.44)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 5 + Math.sin(nowSec * 2.5 + i) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Stone pedestal ring
      ctx.fillStyle = tok.isDark ? '#273548' : '#6c685e';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tok.isDark ? 'rgba(186, 206, 228, 0.48)' : 'rgba(42, 38, 34, 0.52)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Inner flame core
      ctx.fillStyle = lt.lit ? '#ffe89c' : (tok.isDark ? '#4a5a6e' : '#a8a092');
      ctx.beginPath();
      ctx.arc(0, 0, lt.lit ? 6.5 * flicker : 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  };

  Renderer.prototype._drawChimes = function (ctx, state, tok, nowSec) {
    var chimes = state.chimes || [];
    if (!chimes.length) return;

    // Determine next expected order per gateId
    var struckCounts = {};
    for (var i = 0; i < chimes.length; i++) {
      var k = chimes[i].gateId || 'default';
      if (chimes[i].struck) struckCounts[k] = (struckCounts[k] || 0) + 1;
    }

    for (var j = 0; j < chimes.length; j++) {
      var ch = chimes[j];
      var r = ch.r || 22;
      var nextExpected = (struckCounts[ch.gateId || 'default'] || 0) + 1;
      var isNext = !ch.struck && ch.order === nextExpected;
      var pulse = ch.pulse || 0;
      var wrong = ch.wrongPulse || 0;
      var breathe = 0.5 + 0.5 * Math.sin(nowSec * 3.2 + j);

      ctx.save();
      ctx.translate(ch.x, ch.y);

      // Next-to-strike pulsing golden guide ring
      if (isNext) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = tok.isDark ? 'rgba(248, 210, 108, 0.72)' : 'rgba(186, 128, 30, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6 + breathe * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Luminous resonance glow when struck
      if (ch.struck || pulse > 0.05 || wrong > 0.05) {
        var gR = r * (2.1 + pulse * 0.7);
        var grad = ctx.createRadialGradient(0, 0, 2, 0, 0, gR);
        if (wrong > 0.05) {
          grad.addColorStop(0, 'rgba(218, 72, 62, ' + (0.45 * wrong).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(218, 72, 62, 0)');
        } else {
          grad.addColorStop(0, 'rgba(246, 206, 102, ' + (0.48 + pulse * 0.32).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(246, 206, 102, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, gR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bronze bell silhouette (trapezoid dome)
      var bg = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.85);
      if (ch.struck) {
        bg.addColorStop(0, '#fae08a');
        bg.addColorStop(0.55, '#c9932e');
        bg.addColorStop(1, '#7c5318');
      } else {
        bg.addColorStop(0, tok.isDark ? '#6f857e' : '#8b9c8e');
        bg.addColorStop(0.55, tok.isDark ? '#3d514c' : '#53685c');
        bg.addColorStop(1, tok.isDark ? '#23312e' : '#31423a');
      }
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.72);
      ctx.lineTo(r * 0.56, -r * 0.72);
      ctx.lineTo(r * 0.82, r * 0.68);
      ctx.quadraticCurveTo(0, r * 0.92, -r * 0.82, r * 0.68);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = ch.struck ? '#fff3c4' : (tok.isDark ? 'rgba(182, 208, 198, 0.55)' : 'rgba(30, 44, 38, 0.62)');
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bell note calligraphy ("宫" / "商" / "角")
      ctx.font = 'bold 13px "Songti SC", "STSong", "KaiTi", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ch.struck ? '#2a1a05' : '#f4efe2';
      ctx.fillText(ch.label || String(ch.order), 0, 0.5);

      // Tiny order superscript badge
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = ch.struck ? '#f6d472' : (tok.isDark ? '#cbd8e6' : '#5a5248');
      ctx.fillText(String(ch.order), 0, -(r + 8));

      ctx.restore();
    }
  };

  Renderer.prototype._drawFragment = function (ctx, state, tok, nowSec) {
    var fr = state.fragment;
    if (!fr || fr.collected) return;

    var bobY = Math.sin(nowSec * 2.2) * 3.5;
    var shimmer = 0.55 + 0.45 * Math.sin(nowSec * 3.8);

    ctx.save();
    ctx.translate(fr.x, fr.y + bobY);

    // Golden aura so player notices hidden poetic slip
    var gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    gg.addColorStop(0, 'rgba(255, 224, 128, ' + (0.42 * shimmer).toFixed(3) + ')');
    gg.addColorStop(1, 'rgba(255, 224, 128, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Tilted miniature scroll slip
    ctx.rotate(-0.18 + Math.sin(nowSec * 1.4) * 0.08);
    ctx.fillStyle = tok.isDark ? '#f6ebd2' : '#fffaf0';
    ctx.strokeStyle = '#c88c24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-10, -7, 20, 14);
    ctx.fill();
    ctx.stroke();

    // Miniature calligraphy stroke lines + tiny red seal dot
    ctx.strokeStyle = 'rgba(54, 46, 38, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -3.5); ctx.lineTo(-5, 3.5);
    ctx.moveTo(0, -3.5); ctx.lineTo(0, 2.5);
    ctx.moveTo(5, -3.5); ctx.lineTo(5, 1.5);
    ctx.stroke();
    ctx.fillStyle = '#c24132';
    ctx.fillRect(3.2, 2.2, 2.8, 2.8);

    ctx.restore();
  };

  Renderer.prototype._drawOnboardingHint = function (ctx, state, tok, nowSec) {
    if (!state.def || state.def.id !== 0 || state.rippleCount > 0 || !state.boat || state.won || (state.replay && state.replay.active)) {
      return;
    }
    var hx = Math.max(46, state.boat.x - 56);
    var hy = state.boat.y;
    var pulse = (nowSec * 0.9) % 1;

    ctx.save();
    ctx.translate(hx, hy);

    // Expanding soft ink hint rings
    ctx.strokeStyle = 'rgba(' + tok.ink + ', ' + ((1 - pulse) * 0.55).toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + pulse * 26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = tok.isDark ? 'rgba(248, 128, 112, 0.72)' : 'rgba(182, 54, 42, 0.68)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center ink dot
    ctx.fillStyle = tok.isDark ? 'rgba(248, 128, 112, 0.85)' : 'rgba(182, 54, 42, 0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle calligraphy label
    ctx.font = 'bold 12px "Songti SC", "STSong", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = tok.isDark ? '#f2d4c8' : '#8a2d22';
    ctx.fillText('点此推舟', 0, 24);

    ctx.restore();
  };

  Renderer.prototype._drawRandomEvents = function (ctx, state, tok, nowSec) {
    // 1. Timed Bonus Golden Lotus (奇遇金莲)
    var bl = state.bonusLotus;
    if (bl) {
      var frac = clamp(bl.life / (bl.maxLife || 11), 0, 1);
      var pulse = 0.5 + 0.5 * Math.sin(nowSec * 5.2);
      ctx.save();
      ctx.translate(bl.x, bl.y);

      // Golden radial aura
      var gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 32 + pulse * 6);
      gg.addColorStop(0, 'rgba(255, 232, 132, 0.58)');
      gg.addColorStop(1, 'rgba(248, 190, 64, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, 32 + pulse * 6, 0, Math.PI * 2);
      ctx.fill();

      // Countdown ring
      ctx.strokeStyle = 'rgba(232, 168, 42, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 20, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
      ctx.stroke();

      // 8-petal golden lotus bloom
      for (var i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2 + nowSec * 0.6);
        ctx.fillStyle = i % 2 === 0 ? '#fce186' : '#eab13d';
        ctx.beginPath();
        ctx.ellipse(7, 0, 7.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Crimson-Gold Ink Butterflies (墨蝶引路)
    var bfs = state.butterflies || [];
    for (var b = 0; b < bfs.length; b++) {
      var bf = bfs[b];
      var flap = Math.abs(Math.sin(bf.wingPhase || nowSec * 18));
      ctx.save();
      ctx.translate(bf.x, bf.y);
      ctx.rotate(bf.angle || 0);
      ctx.fillStyle = tok.isDark ? 'rgba(246, 134, 114, 0.85)' : 'rgba(196, 56, 46, 0.82)';
      ctx.beginPath();
      ctx.ellipse(-2, -4 * flap - 2, 7, 4.8 * (0.35 + flap * 0.65), -0.3, 0, Math.PI * 2);
      ctx.ellipse(-2, 4 * flap + 2, 7, 4.8 * (0.35 + flap * 0.65), 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#262422';
      ctx.fillRect(-5, -1, 10, 2);
      ctx.restore();
    }
  };

  Renderer.prototype._drawFloatingTexts = function (ctx, state, tok) {
    var list = state.floatingTexts || [];
    if (!list.length) return;
    ctx.save();
    ctx.font = 'bold 13px "Songti SC", "STSong", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < list.length; i++) {
      var ft = list[i];
      var frac = clamp(ft.life / (ft.maxLife || 1.1), 0, 1);
      var alpha = frac < 0.2 ? frac / 0.2 : (1 - (frac - 0.2) / 0.8);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.lineWidth = 3;
      ctx.strokeStyle = tok.isDark ? 'rgba(8, 16, 30, 0.75)' : 'rgba(248, 242, 228, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color || (tok.isDark ? '#f4d284' : '#c23f32');
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  };

  // ============================================================
  // Main Render Entry
  // ============================================================
  Renderer.prototype.render = function (state, nowSec) {
    if (!state) return;
    var t = typeof nowSec === 'number' ? nowSec : (performance.now() * 0.001);
    var ctx = this.ctx;
    var tok = THEME_TOKENS[this.theme] || THEME_TOKENS.paper;

    var sx = this.canvas.width / this.W;
    var sy = this.canvas.height / this.H;
    var shakeMag = state.shake || 0;
    var jx = shakeMag > 0.05 ? (Math.sin(t * 78) * shakeMag) : 0;
    var jy = shakeMag > 0.05 ? (Math.cos(t * 92) * shakeMag) : 0;
    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, jx * sx, jy * sy);

    // 1. Cached offscreen background + drifting mist veil + moon water reflection
    var bg = this._getBackground(this.theme);
    ctx.drawImage(bg, 0, 0, this.W, this.H);
    this._drawMoonWaterReflection(ctx, state, tok, t);
    this._drawDriftingMist(ctx, tok, t);

    // 2. Underwater weeds, currents & vortices
    this._drawWaterWeeds(ctx, state, tok, t);
    this._drawCurrentsAndVortices(ctx, state, tok, t);

    // 3. Underwater soft shadows
    this._drawUnderwaterShadows(ctx, state, tok);

    // 4. Koi fish
    this._drawKoi(ctx, state, tok, t);

    // 5. Hand-painted ink rocks, jade echo stones, lanterns, bronze chimes & bamboo gates
    this._drawRocks(ctx, state, tok, t);
    this._drawEchoStones(ctx, state, tok, t);
    this._drawLanternsAndGates(ctx, state, tok, t);
    this._drawChimes(ctx, state, tok, t);

    // 6. Lotus leaves
    this._drawLotuses(ctx, state, tok, t);

    // 7. Floating crimson & golden lotus petals + hidden scroll fragment + random water events
    this._drawPetals(ctx, state, tok, t);
    this._drawFragment(ctx, state, tok, t);
    this._drawRandomEvents(ctx, state, tok, t);

    // 8. Harbor lantern & dock
    this._drawHarbor(ctx, state, tok, t);

    // 9. Full boat trail, petal wisps, rock splashes, charge motes
    this._drawExtraStateVFX(ctx, state, tok);

    // 10. Origami paper boat(s), wake & Level 1 onboarding hint
    this._drawBoat(ctx, state, tok, t);
    this._drawOnboardingHint(ctx, state, tok, t);

    // 11. Brushwork ripples
    this._drawRipples(ctx, state, tok);

    // 12. Live hold-to-charge ink-bloom indicator
    this._drawChargeIndicator(ctx, state, tok, t);

    // 13. Particles, splashes & floating poetic texts
    this._drawParticles(ctx, state, tok);
    this._drawFloatingTexts(ctx, state, tok);

    // 14. Living creatures (dragonflies / fireflies)
    this._drawLivingCreatures(ctx, state, tok, t);

    // 15. Live weather VFX (6 dynamic weathers)
    this._drawWeather(ctx, state, tok, t);

    // 16. Corner swaying bamboo & weeping willow
    this._drawCornerBotanicals(ctx, state, tok, t);

    // 17. Scroll calligraphy poem & Maochi-Wang signature seal
    this._drawCalligraphyAndSeal(ctx, state, tok);

    // 18. Smooth 0.35s ink-wash level transition overlay
    var elapsed = t - this._transitionStart;
    if (elapsed >= 0 && elapsed < 0.36) {
      var ta = (1 - elapsed / 0.36);
      ctx.fillStyle = tok.isDark
        ? 'rgba(8, 16, 30, ' + (ta * 0.72).toFixed(3) + ')'
        : 'rgba(242, 234, 218, ' + (ta * 0.72).toFixed(3) + ')';
      ctx.fillRect(0, 0, this.W, this.H);
    }

    ctx.restore();
  };

  NS.Renderer = Renderer;
})(typeof window !== 'undefined' ? window : globalThis);
