(function (global) {
  'use strict';

  const NS = global.InkRipple = global.InkRipple || {};

  // =========================================================================
  // Dual-Form Transparent Sprite Sets
  //   Form A: Q版日常态 (Version A)
  //   Form B: 诗仙高光态 (Version B — 竹纹白袍少年李白)
  // =========================================================================
  const SPRITE_SETS = {
    A: {
      walk:      'assets/libai-walk.png',
      run:       'assets/libai-sprint.png',
      idle:      'assets/libai-recite.png',
      drink:     'assets/libai-drink.png',
      dance:     'assets/libai-sword.png',
      sword:     'assets/libai-sword.png',
      recite:    'assets/libai-recite.png',
      picked:    'assets/libai-picked.png',
      jumpscare: 'assets/libai-jumpscare.png'
    },
    B: {
      walk:      'assets/libai-b-walk.png',
      run:       'assets/libai-sprint.png',
      idle:      'assets/libai-b-recite.png',
      drink:     'assets/libai-b-drink.png',
      dance:     'assets/libai-b-dance.png',
      sword:     'assets/libai-sword.png',
      recite:    'assets/libai-b-recite.png',
      picked:    'assets/libai-b-walk.png',
      jumpscare: 'assets/libai-jumpscare.png'
    }
  };

  const VOICE_CLIPS = {
    jumpscare: 'assets/voice/libai-jumpscare.wav',
    struggle:  'assets/voice/libai-struggle.wav',
    tease:     'assets/voice/libai-tease.wav',
    win:       'assets/voice/libai-win.wav',
    tutorial1: 'assets/voice/libai-tutorial1.wav'
  };

  // Backward-compatible flat export map
  const SPRITE_URLS = SPRITE_SETS.A;

  // =========================================================================
  // Authentic Li Bai (李白) Poems & Playful Contextual Reactions
  // =========================================================================
  const RECITE_POEMS = [
    '天生我材必有用，千金散尽还复来。',
    '长风破浪会有时，直挂云帆济沧海。',
    '仰天大笑出门去，我辈岂是蓬蒿人。',
    '飞流直下三千尺，疑是银河落九天。',
    '两岸猿声啼不住，轻舟已过万重山。',
    '桃花潭水深千尺，不及汪伦送我情。',
    '孤帆远影碧空尽，唯见长江天际流。',
    '朝辞白帝彩云间，千里江陵一日还。',
    '俱怀逸兴壮思飞，欲上青天揽明月。',
    '抽刀断水水更流，举杯消愁愁更愁。'
  ];

  const DRINK_POEMS = [
    '花间一壶酒，独酌无相亲。',
    '人生得意须尽欢，莫使金樽空对月。',
    '烹羊宰牛且为乐，会须一饮三百杯。',
    '两人对酌山花开，一杯一杯复一杯。',
    '古来圣贤皆寂寞，惟有饮者留其名。',
    '呼儿将出换美酒，与尔同销万古愁。'
  ];

  const MOON_POEMS = [
    '举杯邀明月，对影成三人。',
    '床前明月光，疑是地上霜。',
    '青天有月来几时？我今停杯一问之。',
    '小时不识月，呼作白玉盘。'
  ];

  const DANCE_POEMS = [
    '长风破浪会有时，直挂云帆济沧海！',
    '十步杀一人，千里不留行！',
    '大鹏一日同风起，扶摇直上九万里。',
    '我歌月徘徊，我舞影零乱。'
  ];

  const RUN_QUIPS = [
    '哎呀别挠啦，且去那边赏荷！',
    '仰天大笑出门去——溜也！',
    '好一阵风，吹得太白小跑起来喽！',
    '君且慢追，容我先浮一大白！'
  ];

  const PICKED_QUIPS = [
    '哎呀呀！君子动口不动手，快放某家下来！',
    '莫拎衣领，腰间美酒要洒啦！',
    '御剑乘风……诶，怎是被拎着飞？！',
    '好家伙，且放我落地再饮三百杯！',
    '轻点轻点，发髻飘带都歪喽！'
  ];

  const LAND_QUIPS = [
    '呼——总算脚踏实地啦！',
    '好险好险，酒葫芦没摔碎！',
    '君子好身手，差点把太白当纸船放喽～',
    '待我整整衣襟，继续逍遥！'
  ];

  const TEASE_QUIPS = [
    '兄台且慢！让太白瞧瞧你要点哪儿～',
    '哈哈，挡你一笔，先陪太白浮一大白！',
    '鼠标停在这儿作甚？且看太白舞剑！',
    '嘿嘿，被我拦住啦！点我我就让开～'
  ];

  const JUMPSCARE_QUIPS = [
    '喂——兄台睡着了不成？！酒都温凉啦，快点水面推舟呀！',
    '发什么呆呢！太白凑近瞧瞧你还在不在——！',
    '半晌不动一笔，莫非在等太白替你划船？快醒醒！'
  ];

  const STRUGGLE_LINES = {
    mild: [
      '兄台这水波荡得倒挺匀称，只是……渡口好像还在那头哩～',
      '千金散尽还复来，只是这涟漪步数，怕是要破雅致基准啦～',
      '莫急莫急，轻舟虽慢，胜在游山玩水好不自在！'
    ],
    medium: [
      '哈哈，兄台莫非是贪恋这江上风景，故意绕着池塘划圈赏荷？',
      '轻舟虽未过万重山，倒是在这池里画出了一幅好山水！',
      '兄台这手法，莫非是在池里练太极画圆不成？'
    ],
    heavy: [
      '太白一壶酒都快饮尽了，要不……咱们点个重开，从头再来一局？',
      '长风破浪会有时——兄台别急，大不了把这池水都拍干便是！',
      '佩服佩服，连池底的锦鲤都被兄台晃晕啦！'
    ]
  };

  const CLICK_POEMS_BY_ACTION = {
    recite: RECITE_POEMS,
    drink:  DRINK_POEMS,
    dance:  DANCE_POEMS,
    run:    RUN_QUIPS
  };

  const EVENT_LINES = {
    win: [
      '两岸猿声啼不住，轻舟已过万重山！',
      '长风破浪会有时，直挂云帆济沧海！',
      '人生得意须尽欢，此一渡当浮一大白！'
    ],
    golden: [
      '清水出芙蓉，天然去雕饰——金莲浮波啦！',
      '五花马，千金裘，换不得这瓣金莲！',
      '花间一壶酒，得此金莲更添香！'
    ],
    koiHit: [
      '孤帆远影碧空尽，忽见锦鲤撞舟来！',
      '鱼戏孤舟斜，此鱼比太白还顽皮！',
      '借鱼之力，恰似大鹏乘风起～'
    ],
    achievement: [
      '天生我材必有用，又得一枚朱砂印！',
      '仰天大笑出门去，此印堪耀太白集！',
      '千金散尽还复来，雅印满册更难得！'
    ],
    export: [
      '孤帆远影碧空尽，唯见墨香留画卷！',
      '画成堪换十坛酒，茂池一印妙哉！',
      '此卷真可谓：清水出芙蓉，天然去雕饰！'
    ],
    weather: {
      calm:   ['晴日照碧波，孤帆远影碧空尽。', '相看两不厌，只有敬亭山。'],
      rain:   ['且听这江上烟雨吧，独酌赋新诗。', '烟雨朦胧处，最宜轻舟慢行。'],
      wind:   ['长风万里送秋雁，对此可以酣高楼！', '长风破浪会有时，直挂云帆济沧海！'],
      snow:   ['燕山雪花大如席，片片吹落轩辕台！', '应是天仙狂醉，乱把白云揉碎。'],
      petals: ['落花踏尽游何处，笑入胡姬酒肆中。', '杨花落尽子规啼，闻道龙标过五溪。'],
      mist:   ['天姥连天向天横，烟波浩渺入画来。', '岚雾锁清江，疑是银河落九天。']
    }
  };

  function pick(arr, last) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    let choice = arr[Math.floor(Math.random() * arr.length)];
    let tries = 0;
    while (choice === last && tries < 5) {
      choice = arr[Math.floor(Math.random() * arr.length)];
      tries++;
    }
    return choice;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  // =========================================================================
  // Theme Palettes for Speech Bubble & Motes
  // =========================================================================
  const THEME_STYLES = {
    paper: {
      bubbleBg: 'rgba(250, 245, 232, 0.95)',
      bubbleBorder: 'rgba(92, 74, 52, 0.42)',
      bubbleText: '#2c241b',
      bubbleShadow: '0 6px 18px rgba(46, 34, 20, 0.16)',
      cinnabar: '#b83c32',
      inkCloud: 'rgba(42, 36, 32, 0.34)',
      dust: 'rgba(90, 78, 62, 0.28)',
      petal: '#d15a52',
      sweat: '#5da6cf',
      shadow: 'rgba(32, 26, 20, 0.16)',
      dropFilter: 'drop-shadow(0 3px 6px rgba(26, 20, 14, 0.16))'
    },
    mist: {
      bubbleBg: 'rgba(232, 240, 240, 0.93)',
      bubbleBorder: 'rgba(64, 90, 94, 0.42)',
      bubbleText: '#1e2c2e',
      bubbleShadow: '0 6px 18px rgba(24, 40, 44, 0.18)',
      cinnabar: '#a8423a',
      inkCloud: 'rgba(44, 66, 70, 0.32)',
      dust: 'rgba(58, 82, 86, 0.26)',
      petal: '#c96b64',
      sweat: '#5a9ec2',
      shadow: 'rgba(22, 36, 40, 0.16)',
      dropFilter: 'drop-shadow(0 3px 6px rgba(20, 34, 38, 0.18))'
    },
    moon: {
      bubbleBg: 'rgba(21, 29, 44, 0.93)',
      bubbleBorder: 'rgba(232, 205, 146, 0.48)',
      bubbleText: '#f4ecd8',
      bubbleShadow: '0 8px 22px rgba(2, 6, 16, 0.54)',
      cinnabar: '#f2d38e',
      inkCloud: 'rgba(218, 226, 242, 0.30)',
      dust: 'rgba(214, 224, 240, 0.24)',
      petal: '#f0a69c',
      sweat: '#8fd4ff',
      shadow: 'rgba(0, 0, 0, 0.36)',
      dropFilter: 'drop-shadow(0 3px 10px rgba(0, 0, 0, 0.42)) drop-shadow(0 0 6px rgba(245, 226, 178, 0.18))'
    }
  };

  // =========================================================================
  // PoetCompanion Class — Dual-Form Li Bai (A+B) + Pick-Up Drag Physics
  // =========================================================================
  class PoetCompanion {
    constructor(options) {
      const opts = options || {};
      this.onInteract = typeof opts.onInteract === 'function' ? opts.onInteract : null;
      this.theme = 'paper';
      this.visible = true;

      // Sprite box size in logical CSS px (larger, clearer character presence)
      this.spriteW = 128;
      this.spriteH = 130;
      this.muted = false;
      this._lastVoiceAt = 0;

      // Dual form: 'A' (Q版日常) | 'B' (诗仙高光)
      this.form = 'A';
      this.morphPop = 0; // brief bouncy scale pulse on A <-> B transition

      // Document-coordinate position (full-page roaming + scroll-aware)
      this.docX = 120;
      this.docY = 480;
      this.targetX = 480;
      this.targetY = 480;
      this.facing = 1; // 1 = right, -1 = left

      // Animation state
      this.state = 'walk'; // 'walk' | 'run' | 'drink' | 'dance' | 'recite' | 'idle' | 'picked'
      this.stateTimer = 4.2;
      this.animTime = 0;

      // Long-press / drag pick-up & pendulum physics
      this.pointerDown = false;
      this.pointerId = null;
      this.pointerStartTime = 0;
      this.pointerStartX = 0;
      this.pointerStartY = 0;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.holdTimer = null;
      this.isPicked = false;
      this.swingAngle = 0; // radians (pendulum sway while dangling)
      this.swingVel = 0;
      this.dragVx = 0;
      this.bounceTimer = 0; // short squash/bounce on release landing
      this.bounceHeight = 0;

      // Speech & throttling
      this.bubbleTimer = 0;
      this.lastLine = '';
      this.lastReactAt = 0;
      this.lastScrollReactAt = 0;
      this.clickTimestamps = [];

      // Proactive interaction: cursor teasing, idle giant jumpscare, and Level 1 guided tutorial
      this.mouseX = 0;
      this.mouseY = 0;
      this.hasMouse = false;
      this.lastActivityAt = Date.now();
      this.teaseCooldown = 14 + Math.random() * 6;
      this.isTeasing = false;
      this.isJumpscare = false;
      this.idleThresholdMs = 26000;
      this.tutorialActive = false;

      // Floating motes (dust/wine/poem/petals/ink-cloud)
      this.motes = [];
      this.moteSpawnCd = 0;

      this.rafId = null;
      this.lastFrame = 0;

      this._onScrollBound = this._handleScroll.bind(this);
      this._onResizeBound = this._handleResize.bind(this);
      this._onPointerMoveBound = this._handlePointerMove.bind(this);
      this._onPointerUpBound = this._handlePointerUp.bind(this);
      this._onGlobalMoveBound = this._handleGlobalActivity.bind(this);
      this._onGlobalKeyBound = this._handleGlobalKey.bind(this);

      if (typeof document !== 'undefined' && document.body) {
        this._buildDOM();
        this._initPosition();
        this.setTheme(this.theme);
        this._applySprite(this.state, false);
        this._updatePositionDOM();

        global.addEventListener('scroll', this._onScrollBound, { passive: true });
        global.addEventListener('resize', this._onResizeBound, { passive: true });
        global.addEventListener('pointermove', this._onGlobalMoveBound, { passive: true });
        global.addEventListener('pointerdown', this._onGlobalMoveBound, { passive: true });
        global.addEventListener('keydown', this._onGlobalKeyBound, { passive: true });

        this.lastFrame = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this._loop(this.lastFrame);
      }
    }

    _getMetrics() {
      const vw = Math.max(320, global.innerWidth || 1024);
      const vh = Math.max(320, global.innerHeight || 720);
      const sx = global.scrollX || global.pageXOffset || 0;
      const sy = global.scrollY || global.pageYOffset || 0;
      const docEl = typeof document !== 'undefined' ? document.documentElement : null;
      const docW = Math.max(vw, (docEl && docEl.scrollWidth) || vw);
      const docH = Math.max(vh, (docEl && docEl.scrollHeight) || vh);
      return { vw, vh, sx, sy, docW, docH };
    }

    _initPosition() {
      const m = this._getMetrics();
      this.docX = clamp(m.sx + m.vw * 0.14, 52, Math.max(60, m.docW - 52));
      this.docY = clamp(m.sy + m.vh - 64, 96, Math.max(100, m.docH - 12));
      this._pickRoamingTarget(false);
    }

    _buildDOM() {
      // Preload all 8 transparent PNG sprites (4 Form A + 4 Form B)
      this._preloaded = [];
      const seen = {};
      ['A', 'B'].forEach((f) => {
        Object.keys(SPRITE_SETS[f]).forEach((k) => {
          const url = SPRITE_SETS[f][k];
          if (!seen[url] && typeof Image !== 'undefined') {
            seen[url] = true;
            const im = new Image();
            im.src = url;
            this._preloaded.push(im);
          }
        });
      });

      if (!document.getElementById('ink-poet-style')) {
        const style = document.createElement('style');
        style.id = 'ink-poet-style';
        style.textContent = `
          .ink-poet-stage {
            position: fixed;
            inset: 0;
            z-index: 35;
            pointer-events: none;
            overflow: hidden;
            user-select: none;
            -webkit-user-select: none;
            transition: opacity 0.28s ease;
          }
          .ink-poet-stage.is-hidden {
            opacity: 0;
          }
          .ink-poet-actor {
            position: fixed;
            left: 0;
            top: 0;
            width: 128px;
            height: 130px;
            margin-left: -64px;
            margin-top: -120px;
            pointer-events: auto;
            cursor: grab;
            touch-action: none;
            will-change: transform;
            outline: none;
          }
          .ink-poet-actor.is-picked {
            cursor: grabbing;
          }
          .ink-poet-stage.is-hidden .ink-poet-actor {
            pointer-events: none;
          }
          .ink-poet-shadow {
            position: absolute;
            left: 50%;
            bottom: 4px;
            width: 62px;
            height: 12px;
            margin-left: -31px;
            border-radius: 50%;
            pointer-events: none;
            transition: opacity 0.2s ease;
          }
          .ink-poet-sprite-wrap {
            position: absolute;
            inset: 0;
            transform-origin: 50% 90%;
            will-change: transform;
            pointer-events: none;
          }
          .ink-poet-actor.is-picked .ink-poet-sprite-wrap {
            /* Hang right from the pinched white collar peak (47.6%, 3.2%)! */
            transform-origin: 48% 4%;
          }
          .ink-poet-sprite {
            display: block;
            width: 128px;
            height: 130px;
            object-fit: contain;
            pointer-events: none;
            user-select: none;
            -webkit-user-drag: none;
          }
          .ink-poet-fluster {
            position: absolute;
            inset: 0;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.16s ease;
          }
          .ink-poet-actor.is-picked .ink-poet-fluster {
            opacity: 1;
          }
          .ink-poet-sweat {
            position: absolute;
            right: 12px;
            top: 12px;
            width: 9px;
            height: 13px;
            border-radius: 50% 50% 50% 50% / 65% 65% 35% 35%;
            background: #5da6cf;
            box-shadow: 0 1px 4px rgba(0,0,0,0.22);
            transform: rotate(18deg);
            animation: inkPoetSweat 0.7s ease-in-out infinite alternate;
          }
          @keyframes inkPoetSweat {
            from { transform: rotate(16deg) translateY(0); }
            to   { transform: rotate(24deg) translateY(4px); }
          }
          .ink-poet-motes {
            position: absolute;
            left: -36px;
            top: -40px;
            width: 166px;
            height: 152px;
            pointer-events: none;
            overflow: visible;
          }
          .ink-poet-mote {
            position: absolute;
            pointer-events: none;
            font-family: "STKaiti", "Kaiti SC", "KaiTi", serif;
            font-weight: bold;
            line-height: 1;
            will-change: transform, opacity;
          }
          .ink-poet-bubble {
            position: absolute;
            left: 50%;
            bottom: 134px;
            transform: translateX(-50%) translateY(6px) scale(0.94);
            max-width: min(264px, 76vw);
            min-width: 120px;
            padding: 8px 13px;
            border-radius: 12px;
            border: 1px solid rgba(92, 74, 52, 0.42);
            font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", "PingFang SC", serif;
            font-size: 13.5px;
            line-height: 1.48;
            letter-spacing: 0.03em;
            text-align: center;
            white-space: normal;
            pointer-events: auto;
            opacity: 0;
            transition: opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.35s ease, color 0.35s ease, border-color 0.35s ease;
          }
          .ink-poet-bubble.is-open {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
          }
          .ink-poet-bubble.is-below {
            bottom: auto;
            top: 136px;
          }
          .ink-poet-bubble::after {
            content: "";
            position: absolute;
            left: 50%;
            bottom: -6px;
            width: 10px;
            height: 10px;
            margin-left: -5px;
            transform: rotate(45deg);
            background: inherit;
            border-right: inherit;
            border-bottom: inherit;
          }
          .ink-poet-bubble.is-below::after {
            bottom: auto;
            top: -6px;
            border-right: none;
            border-bottom: none;
            border-left: inherit;
            border-top: inherit;
          }
          .ink-poet-jumpscare {
            position: fixed;
            inset: 0;
            z-index: 8800;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-end;
            padding: 24px 16px 0;
            background: radial-gradient(circle at 50% 62%, rgba(28, 22, 16, 0.25), rgba(16, 12, 8, 0.56));
            backdrop-filter: blur(3px);
            -webkit-backdrop-filter: blur(3px);
            opacity: 0;
            pointer-events: none;
            cursor: pointer;
            transition: opacity 0.28s ease;
          }
          .ink-poet-jumpscare.is-open {
            opacity: 1;
            pointer-events: auto;
          }
          .ink-poet-jumpscare-bubble {
            max-width: min(560px, 90vw);
            padding: 14px 22px;
            margin-bottom: 12px;
            border-radius: 18px;
            background: rgba(252, 247, 236, 0.96);
            border: 2px solid #b53a2d;
            color: #241e18;
            font-family: "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", serif;
            font-size: clamp(18px, 3vw, 24px);
            font-weight: 700;
            text-align: center;
            line-height: 1.5;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.34);
            transform: scale(0.84) translateY(24px);
            transition: transform 0.38s cubic-bezier(0.22, 1.38, 0.36, 1);
          }
          .ink-poet-jumpscare.is-open .ink-poet-jumpscare-bubble {
            transform: scale(1) translateY(0);
          }
          .ink-poet-jumpscare-img {
            height: min(68vh, 560px);
            width: auto;
            max-width: 92vw;
            object-fit: contain;
            filter: drop-shadow(0 14px 36px rgba(0, 0, 0, 0.45));
            transform: translateY(115%) scale(0.75);
            transition: transform 0.42s cubic-bezier(0.22, 1.32, 0.36, 1);
          }
          .ink-poet-jumpscare.is-open .ink-poet-jumpscare-img {
            transform: translateY(6%) scale(1.04);
          }
          @media (max-width: 640px) {
            .ink-poet-actor { width: 84px; height: 86px; margin-left: -42px; margin-top: -78px; }
            .ink-poet-sprite { width: 84px; height: 86px; }
            .ink-poet-shadow { width: 40px; margin-left: -20px; height: 9px; }
            .ink-poet-motes { left: -40px; top: -44px; }
            .ink-poet-bubble { bottom: 90px; max-width: min(210px, 68vw); min-width: 96px; font-size: 12px; padding: 6px 10px; }
            .ink-poet-bubble.is-below { top: 92px; }
          }
        `;
        document.head.appendChild(style);
      }

      const stage = document.createElement('div');
      stage.className = 'ink-poet-stage';
      stage.setAttribute('aria-label', '李白水墨双态伴游');

      const actor = document.createElement('div');
      actor.className = 'ink-poet-actor';
      actor.setAttribute('role', 'button');
      actor.setAttribute('tabindex', '0');
      actor.setAttribute('title', '轻点吟诗 · 长按拎起');

      const shadow = document.createElement('div');
      shadow.className = 'ink-poet-shadow';

      const spriteWrap = document.createElement('div');
      spriteWrap.className = 'ink-poet-sprite-wrap';

      const spriteImg = document.createElement('img');
      spriteImg.className = 'ink-poet-sprite';
      spriteImg.alt = '李白';
      spriteImg.decoding = 'async';
      spriteImg.draggable = false;

      const fluster = document.createElement('div');
      fluster.className = 'ink-poet-fluster';
      const sweat = document.createElement('div');
      sweat.className = 'ink-poet-sweat';
      fluster.appendChild(sweat);

      const motesLayer = document.createElement('div');
      motesLayer.className = 'ink-poet-motes';

      const bubble = document.createElement('div');
      bubble.className = 'ink-poet-bubble';

      spriteWrap.appendChild(spriteImg);
      spriteWrap.appendChild(fluster);
      actor.appendChild(bubble);
      actor.appendChild(shadow);
      actor.appendChild(spriteWrap);
      actor.appendChild(motesLayer);
      stage.appendChild(actor);

      // Idle Giant Jumpscare Overlay
      const jumpscare = document.createElement('div');
      jumpscare.className = 'ink-poet-jumpscare';
      jumpscare.setAttribute('role', 'dialog');
      jumpscare.setAttribute('aria-label', '李白催促互动');
      const jBubble = document.createElement('div');
      jBubble.className = 'ink-poet-jumpscare-bubble';
      const jImg = document.createElement('img');
      jImg.className = 'ink-poet-jumpscare-img';
      jImg.alt = '李白突脸';
      jImg.src = SPRITE_SETS.A.jumpscare;
      jumpscare.appendChild(jBubble);
      jumpscare.appendChild(jImg);
      stage.appendChild(jumpscare);
      jumpscare.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.dismissJumpscare(true);
      });

      document.body.appendChild(stage);

      this.stageEl = stage;
      this.jumpscareEl = jumpscare;
      this.jumpscareBubbleEl = jBubble;
      this.jumpscareImgEl = jImg;
      this.actorEl = actor;
      this.shadowEl = shadow;
      this.spriteWrapEl = spriteWrap;
      this.spriteImgEl = spriteImg;
      this.sweatEl = sweat;
      this.motesLayerEl = motesLayer;
      this.bubbleEl = bubble;

      // Pointer Events: Quick tap = poem/action, Long-press (>=220ms) or Drag (>=8px) = pick up!
      actor.addEventListener('pointerdown', (e) => {
        if (!this.visible) return;
        e.stopPropagation();
        this.pointerDown = true;
        this.pointerId = e.pointerId;
        this.pointerStartTime = Date.now();
        this.pointerStartX = e.clientX;
        this.pointerStartY = e.clientY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragVx = 0;

        try { actor.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }

        if (this.holdTimer) clearTimeout(this.holdTimer);
        this.holdTimer = setTimeout(() => {
          if (this.pointerDown && !this.isPicked) {
            this._startPicked();
          }
        }, 220);

        global.addEventListener('pointermove', this._onPointerMoveBound, { passive: false });
        global.addEventListener('pointerup', this._onPointerUpBound);
        global.addEventListener('pointercancel', this._onPointerUpBound);
      });

      actor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.handleClick();
        }
      });
    }

    _handlePointerMove(e) {
      if (!this.pointerDown || (this.pointerId !== null && e.pointerId !== this.pointerId)) return;
      const dist = Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY);

      if (!this.isPicked && dist >= 8) {
        if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
        this._startPicked();
      }

      if (this.isPicked) {
        e.preventDefault();
        const m = this._getMetrics();
        const dx = e.clientX - this.lastPointerX;
        this.dragVx = this.dragVx * 0.55 + dx * 0.45;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;

        // Hang right from the pinched white collar peak under the cursor/finger
        const collarOffset = m.vw <= 640 ? 78 : 114;
        this.docX = clamp(m.sx + e.clientX, 34, Math.max(42, m.docW - 34));
        this.docY = clamp(m.sy + e.clientY + collarOffset, 68, Math.max(80, m.docH - 6));

        // Drive pendulum velocity from drag motion
        this.swingVel += clamp(-dx * 0.045, -0.55, 0.55);
        this._updatePositionDOM();
      }
    }

    _handlePointerUp(e) {
      if (!this.pointerDown) return;
      if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
      global.removeEventListener('pointermove', this._onPointerMoveBound);
      global.removeEventListener('pointerup', this._onPointerUpBound);
      global.removeEventListener('pointercancel', this._onPointerUpBound);

      if (this.actorEl && this.pointerId !== null) {
        try { this.actorEl.releasePointerCapture(this.pointerId); } catch (_) { /* ignore */ }
      }

      const elapsed = Date.now() - this.pointerStartTime;
      const moved = Math.hypot(
        (e.clientX != null ? e.clientX : this.lastPointerX) - this.pointerStartX,
        (e.clientY != null ? e.clientY : this.lastPointerY) - this.pointerStartY
      );

      this.pointerDown = false;
      this.pointerId = null;

      if (this.isPicked) {
        this._releasePicked();
      } else if (elapsed < 220 && moved < 8) {
        this.handleClick();
      }
    }

    _startPicked() {
      this.isPicked = true;
      this.state = 'picked';
      this.stateTimer = 999;
      this.bounceTimer = 0;
      this.bounceHeight = 0;
      this.swingAngle = 0.08 * (this.facing || 1);
      this.swingVel = 0;

      // Always drop into adorable Q版 Form A when picked up!
      this.setForm('A', this.form !== 'A');
      this._applySprite('picked', false);

      if (this.actorEl) this.actorEl.classList.add('is-picked');
      if (this.shadowEl) this.shadowEl.style.opacity = '0.28';

      this._say(pick(PICKED_QUIPS, this.lastLine), 4.0);
      if (this.onInteract) {
        try { this.onInteract('run'); } catch (_) { /* silent */ }
      }
    }

    _releasePicked() {
      this.isPicked = false;
      if (this.actorEl) this.actorEl.classList.remove('is-picked');
      if (this.shadowEl) this.shadowEl.style.opacity = '1';

      this.swingAngle = 0;
      this.swingVel = 0;
      this.bounceTimer = 0.48;
      this.bounceHeight = 14;

      // Dust puff at landing spot
      const p = THEME_STYLES[this.theme];
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        this._spawnMote('dust', 82 + dir * (10 + Math.random() * 14), 124, dir * (28 + Math.random() * 26), -12 - Math.random() * 14, 0.56, p.dust, '');
      }

      this._enterState('idle', 'A');
      this.stateTimer = 3.2;
      this._say(pick(LAND_QUIPS, this.lastLine), 3.6);
    }

    // =========================================================================
    // Dual-Form Management + Swirling Ink-Cloud Puff (变身墨云)
    // =========================================================================
    setForm(nextForm, withPuff) {
      const target = nextForm === 'B' ? 'B' : 'A';
      if (this.form === target) return;
      this.form = target;
      this.morphPop = 1.0;
      if (withPuff !== false) {
        this._spawnTransformPuff();
      }
    }

    _spawnTransformPuff() {
      if (!this.motesLayerEl) return;
      const p = THEME_STYLES[this.theme];
      const count = 12;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const spd = 28 + Math.random() * 34;
        const isPetal = i % 3 === 0;
        this._spawnMote(
          isPetal ? 'petal' : 'cloud',
          83 + Math.cos(ang) * 14,
          82 + Math.sin(ang) * 16,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 8,
          isPetal ? 0.85 : 0.62,
          isPetal ? p.petal : p.inkCloud,
          ''
        );
      }
    }

    _applySprite(stateName, autoForm) {
      if (autoForm) {
        if (stateName === 'dance' || stateName === 'sword') {
          this.setForm(Math.random() < 0.55 ? 'A' : 'B', true);
        } else if (stateName === 'drink') {
          this.setForm((this.theme === 'moon' || Math.random() < 0.45) ? 'B' : 'A', true);
        } else if (stateName === 'recite') {
          this.setForm((this.theme === 'moon' || Math.random() < 0.55) ? 'B' : 'A', true);
        } else if (stateName === 'walk' || stateName === 'idle' || stateName === 'run' || stateName === 'picked') {
          this.setForm('A', true);
        }
      }
      if (!this.spriteImgEl) return;
      const set = SPRITE_SETS[this.form] || SPRITE_SETS.A;
      const url = set[stateName] || set.walk;
      if (this._currentUrl !== url) {
        this._currentUrl = url;
        this.spriteImgEl.src = url;
      }
    }

    // =========================================================================
    // Public API
    // =========================================================================
    setTheme(theme) {
      this.theme = THEME_STYLES[theme] ? theme : 'paper';
      if (!this.bubbleEl) return;
      const p = THEME_STYLES[this.theme];
      this.bubbleEl.style.backgroundColor = p.bubbleBg;
      this.bubbleEl.style.borderColor = p.bubbleBorder;
      this.bubbleEl.style.color = p.bubbleText;
      this.bubbleEl.style.boxShadow = p.bubbleShadow;
      if (this.shadowEl) {
        this.shadowEl.style.background = `radial-gradient(ellipse at center, ${p.shadow} 0%, transparent 72%)`;
      }
      if (this.sweatEl) {
        this.sweatEl.style.background = p.sweat;
      }
      if (this.spriteImgEl) {
        this.spriteImgEl.style.filter = p.dropFilter;
      }
    }

    setVisible(bool) {
      this.visible = !!bool;
      if (this.stageEl) {
        this.stageEl.classList.toggle('is-hidden', !this.visible);
      }
      if (!this.visible) {
        this.bubbleTimer = 0;
        if (this.bubbleEl) this.bubbleEl.classList.remove('is-open');
      }
    }

    toggle() {
      this.setVisible(!this.visible);
      if (this.visible) {
        this._ensureInViewport(false);
        this._say('仰天大笑出门去，太白又回来喽！', 3.4);
      }
      return this.visible;
    }

    say(text, duration) {
      this._say(text, duration || 4.0);
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      if (this.muted && this._activeAudio) {
        try { this._activeAudio.pause(); } catch (_) {}
      }
    }

    playVoiceClip(key) {
      if (this.muted || !key || !VOICE_CLIPS[key] || typeof Audio === 'undefined') return;
      try {
        if (this._activeAudio) {
          this._activeAudio.pause();
          this._activeAudio.currentTime = 0;
        }
        const audio = new Audio(VOICE_CLIPS[key]);
        audio.volume = 0.92;
        this._activeAudio = audio;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }

    _speakQuote(text, clipKey) {
      if (this.muted || !text) return;
      if (clipKey) this.playVoiceClip(clipKey);
    }

    // Guided Tutorial API for Level 1 step-by-step coaching
    guideTo(viewportX, viewportY, text, clipKey) {
      if (!this.visible) return;
      this.tutorialActive = true;
      this.isTeasing = false;
      this.dismissJumpscare(false);
      const m = this._getMetrics();
      this.targetX = clamp(m.sx + viewportX, 54, Math.max(60, m.docW - 54));
      this.targetY = clamp(m.sy + viewportY, 108, Math.max(112, m.docH - 14));
      this.facing = this.targetX >= this.docX ? 1 : -1;
      this.state = 'run';
      this.stateTimer = 999;
      this.setForm('A', false);
      this._applySprite('run', false);
      if (text) this._say(text, 999, clipKey);
    }

    endGuide() {
      if (!this.tutorialActive) return;
      this.tutorialActive = false;
      this.teaseCooldown = 14 + Math.random() * 6;
      this._enterState('walk', 'A');
    }

    triggerJumpscare() {
      if (this.isJumpscare || !this.visible || !this.jumpscareEl) return;
      this.isJumpscare = true;
      this.isTeasing = false;
      const line = pick(JUMPSCARE_QUIPS, this.lastLine);
      if (this.jumpscareBubbleEl) this.jumpscareBubbleEl.textContent = line;
      if (this.jumpscareImgEl) {
        this.jumpscareImgEl.src = SPRITE_SETS.A.jumpscare;
      }
      this.jumpscareEl.classList.add('is-open');
      this._speakQuote(line, 'jumpscare');
      if (this.onInteract) {
        try { this.onInteract('run'); } catch (_) {}
      }
    }

    dismissJumpscare(withQuip) {
      if (!this.isJumpscare) return;
      this.isJumpscare = false;
      this.lastActivityAt = Date.now();
      if (this.jumpscareEl) this.jumpscareEl.classList.remove('is-open');
      if (withQuip) {
        this._enterState('run', 'A');
        this._say('嘿嘿，吓着兄台了吧，这就回去！', 3.4);
      }
    }

    _handleGlobalActivity(e) {
      this.lastActivityAt = Date.now();
      if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
        this.hasMouse = true;
      }
    }

    _handleGlobalKey() {
      this.lastActivityAt = Date.now();
      if (this.isJumpscare) {
        this.dismissJumpscare(true);
      }
    }

    react(eventName, detail) {
      if (!this.visible || this.isPicked) return;
      const now = Date.now();
      const minGap = (eventName === 'win' || eventName === 'achievement') ? 1200 : 3200;
      if (now - this.lastReactAt < minGap) return;
      this.lastReactAt = now;

      let line = '';
      let action = 'recite';
      let forceForm = null;

      if (eventName === 'struggle') {
        const over = (detail && typeof detail.over === 'number') ? detail.over : 3;
        const bucket = over >= 10 ? STRUGGLE_LINES.heavy : (over >= 6 ? STRUGGLE_LINES.medium : STRUGGLE_LINES.mild);
        line = pick(bucket, this.lastLine);
        action = over >= 10 ? 'drink' : 'recite';
        forceForm = 'A';
      } else if (eventName === 'weather') {
        const wList = EVENT_LINES.weather[detail] || EVENT_LINES.weather.calm;
        line = (this.theme === 'moon' && detail === 'calm')
          ? pick(MOON_POEMS, this.lastLine)
          : pick(wList, this.lastLine);
        action = (detail === 'petals' || detail === 'wind')
          ? 'dance'
          : ((detail === 'snow' || detail === 'rain') ? 'drink' : 'recite');
        if (this.theme === 'moon') forceForm = 'B';
      } else if (EVENT_LINES[eventName]) {
        line = pick(EVENT_LINES[eventName], this.lastLine);
        if (eventName === 'win' || eventName === 'golden') {
          action = 'dance';
          forceForm = 'B';
        } else if (eventName === 'koiHit') {
          action = 'run';
          forceForm = 'A';
        } else if (eventName === 'achievement' || eventName === 'export') {
          action = 'recite';
          forceForm = 'B';
        }
      } else {
        return;
      }

      this._enterState(action, forceForm);
      const clipMap = { struggle: 'struggle', win: 'win' };
      this._say(line, 4.4, clipMap[eventName]);
    }

    handleClick() {
      if (!this.visible || this.isPicked) return;
      const now = Date.now();
      this.clickTimestamps.push(now);
      this.clickTimestamps = this.clickTimestamps.filter(t => now - t < 3000);

      let action;
      let line;
      let forceForm = null;
      if (this.clickTimestamps.length >= 3) {
        this.clickTimestamps = [];
        action = 'run';
        forceForm = 'A';
        line = '哎呀别挠啦，仰天大笑溜也！';
      } else {
        const pool = ['drink', 'dance', 'recite', 'run'];
        action = pick(pool, this.state);
        if (this.theme === 'moon' && action === 'drink' && Math.random() < 0.55) {
          line = pick(MOON_POEMS, this.lastLine);
          forceForm = 'B';
        } else {
          line = pick(CLICK_POEMS_BY_ACTION[action] || RECITE_POEMS, this.lastLine);
        }
      }

      this._enterState(action, forceForm);
      this._say(line, 4.3);
      this.lastReactAt = now;

      if (this.onInteract) {
        try { this.onInteract(action); } catch (_) { /* silent */ }
      }
    }

    destroy() {
      if (this.holdTimer) clearTimeout(this.holdTimer);
      if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (typeof global.removeEventListener === 'function') {
        global.removeEventListener('scroll', this._onScrollBound);
        global.removeEventListener('resize', this._onResizeBound);
        global.removeEventListener('pointermove', this._onPointerMoveBound);
        global.removeEventListener('pointerup', this._onPointerUpBound);
        global.removeEventListener('pointercancel', this._onPointerUpBound);
        global.removeEventListener('pointermove', this._onGlobalMoveBound);
        global.removeEventListener('pointerdown', this._onGlobalMoveBound);
        global.removeEventListener('keydown', this._onGlobalKeyBound);
      }
      if (this.stageEl && this.stageEl.parentNode) {
        this.stageEl.parentNode.removeChild(this.stageEl);
      }
    }

    // =========================================================================
    // Scroll-Aware Viewport Following & Full-Page Roaming Targets
    // =========================================================================
    _handleScroll() {
      if (!this.visible || this.isPicked) return;
      this._ensureInViewport(true);
    }

    _handleResize() {
      if (!this.visible || this.isPicked) return;
      this._ensureInViewport(false);
    }

    _ensureInViewport(announce) {
      const m = this._getMetrics();
      const visTop = m.sy + 56;
      const visBot = m.sy + m.vh - 108;
      const visLeft = m.sx + 52;
      const visRight = m.sx + m.vw - 52;

      const outY = this.docY < visTop || this.docY > Math.max(visTop + 40, visBot + 80);
      const outX = this.docX < visLeft || this.docX > Math.max(visLeft + 40, visRight);

      if (outY || outX) {
        this.targetX = clamp(
          m.sx + (Math.random() < 0.5 ? (64 + Math.random() * 140) : (m.vw - 204 + Math.random() * 140)),
          52, Math.max(60, m.docW - 52)
        );
        const safeMinY = m.sy + 110;
        const safeMaxY = m.sy + m.vh - 16;
        this.targetY = clamp(safeMinY + (safeMaxY - safeMinY) * (0.72 + Math.random() * 0.24), 96, Math.max(100, m.docH - 12));
        this.facing = this.targetX >= this.docX ? 1 : -1;
        this.state = 'run';
        this.stateTimer = 3.2;
        this._applySprite('run', true);

        if (announce && Date.now() - this.lastScrollReactAt > 7500) {
          this.lastScrollReactAt = Date.now();
          this._say('等我等我，且随君同游！', 2.8);
        }
      }
    }

    _pickRoamingTarget(far) {
      const m = this._getMetrics();
      const minX = m.sx + 54;
      const maxX = Math.max(minX + 40, m.sx + m.vw - 54);
      const minY = m.sy + 112;
      const maxY = Math.max(minY + 40, m.sy + m.vh - 14);

      const zone = Math.random();
      if (far) {
        this.targetX = this.docX < m.sx + m.vw * 0.5
          ? clamp(maxX - Math.random() * Math.min(200, m.vw * 0.28), minX, maxX)
          : clamp(minX + Math.random() * Math.min(200, m.vw * 0.28), minX, maxX);
        this.targetY = Math.random() < 0.38
          ? clamp(minY + Math.random() * 90, minY, maxY)
          : clamp(maxY - Math.random() * Math.min(110, m.vh * 0.24), minY, maxY);
      } else if (zone < 0.45) {
        this.targetX = minX + Math.random() * (maxX - minX);
        this.targetY = maxY - Math.random() * 26;
      } else if (zone < 0.72) {
        this.targetX = Math.random() < 0.5 ? minX + Math.random() * 34 : maxX - Math.random() * 34;
        this.targetY = minY + Math.random() * (maxY - minY);
      } else {
        this.targetX = minX + Math.random() * (maxX - minX);
        this.targetY = minY + Math.random() * 44;
      }

      this.facing = this.targetX >= this.docX ? 1 : -1;
    }

    // =========================================================================
    // Internal State Machine & Speech Bubble
    // =========================================================================
    _say(text, duration, clipKey) {
      if (!text || !this.bubbleEl) return;
      this.lastLine = text;
      this.bubbleEl.textContent = text;
      this.bubbleEl.classList.add('is-open');
      this.bubbleTimer = duration || 4.0;
      this._speakQuote(text, clipKey);
      this._updatePositionDOM();
    }

    _enterState(nextState, forceForm) {
      this.state = nextState;
      this.moteSpawnCd = 0;

      if (forceForm === 'A' || forceForm === 'B') {
        this.setForm(forceForm, true);
        this._applySprite(nextState, false);
      } else {
        this._applySprite(nextState, true);
      }

      if (nextState === 'walk') {
        this._pickRoamingTarget(false);
        this.stateTimer = 4.2 + Math.random() * 4.2;
      } else if (nextState === 'run') {
        this._pickRoamingTarget(true);
        this.stateTimer = 2.8;
      } else if (nextState === 'drink') {
        this.stateTimer = 3.2;
      } else if (nextState === 'dance') {
        this.stateTimer = 3.6;
      } else if (nextState === 'recite') {
        this.stateTimer = 3.8;
      } else {
        this.state = 'idle';
        this.stateTimer = 2.8 + Math.random() * 2.6;
      }
    }

    _updatePositionDOM() {
      if (!this.actorEl) return;
      const m = this._getMetrics();
      const vx = this.docX - m.sx;
      const vy = this.docY - m.sy;

      this.actorEl.style.transform = `translate3d(${vx.toFixed(1)}px, ${vy.toFixed(1)}px, 0)`;

      if (this.bubbleEl) {
        this.bubbleEl.classList.toggle('is-below', vy < (m.vw <= 640 ? 150 : 195));
        const isMobile = m.vw <= 640;
        const actorHalfW = isMobile ? 42 : 64;
        const estHalfBubble = Math.max(
          isMobile ? 54 : 68,
          Math.min(
            isMobile ? Math.min(100, m.vw * 0.33) : 123,
            (this.bubbleEl.offsetWidth || (isMobile ? 168 : 210)) * 0.5
          )
        );
        const edgePad = 10;
        const desiredCenterX = vx;
        const clampedCenterX = clamp(desiredCenterX, edgePad + estHalfBubble, Math.max(edgePad + estHalfBubble, m.vw - edgePad - estHalfBubble));
        const shiftX = clampedCenterX - desiredCenterX;
        this.bubbleEl.style.left = (actorHalfW + shiftX).toFixed(1) + 'px';
      }
    }

    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;

      if (this.visible) {
        this._update(dt);
        this._renderFrame();
      }

      if (typeof requestAnimationFrame !== 'undefined') {
        this.rafId = requestAnimationFrame((t) => this._loop(t));
      }
    }

    _update(dt) {
      this.animTime += dt;
      if (this.morphPop > 0) this.morphPop = Math.max(0, this.morphPop - dt * 3.8);
      if (this.bounceTimer > 0) this.bounceTimer = Math.max(0, this.bounceTimer - dt);

      // Speech bubble timer
      if (this.bubbleTimer > 0) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0 && this.bubbleEl) {
          this.bubbleEl.classList.remove('is-open');
        }
      }

      // Pendulum physics when dangling ('picked')
      if (this.isPicked) {
        const k = 22.0; // restoring spring
        const damp = 4.6;
        const acc = -k * this.swingAngle - damp * this.swingVel;
        this.swingVel += acc * dt;
        this.swingAngle = clamp(this.swingAngle + this.swingVel * dt, -0.58, 0.58);
        this.dragVx *= 0.85;
      } else if (this.state === 'walk' || this.state === 'run') {
        // Movement in document space
        const dx = this.targetX - this.docX;
        const dy = this.targetY - this.docY;
        const dist = Math.hypot(dx, dy);
        const speed = this.state === 'run' ? 290 : 78;

        if (dist < 10) {
          if (this.tutorialActive) {
            this.state = 'recite';
            this.stateTimer = 999;
            this._applySprite('recite', false);
          } else if (this.isTeasing) {
            this.isTeasing = false;
            const pose = Math.random() < 0.5 ? 'drink' : 'dance';
            this._enterState(pose, 'A');
            this.stateTimer = 3.6;
            this._say(pick(TEASE_QUIPS, this.lastLine), 3.6, 'tease');
          } else {
            const nextAfter = this.state === 'run'
              ? pick(['idle', 'recite', 'drink'], this.state)
              : pick(['idle', 'recite', 'drink', 'dance'], this.state);
            this._enterState(nextAfter);
          }
        } else {
          const step = Math.min(dist, speed * dt);
          this.docX += (dx / dist) * step;
          this.docY += (dy / dist) * step;
          if (Math.abs(dx) > 1.5) this.facing = dx > 0 ? 1 : -1;
        }
      }

      this._updatePositionDOM();

      // Proactive behaviors (paused during intro, modals, pickup, or tutorial)
      const inIntro = typeof document !== 'undefined' && document.body && document.body.classList.contains('intro-active');
      const hasOpenModal = typeof document !== 'undefined' && Boolean(document.querySelector('.modal-backdrop.open'));

      if (!this.isPicked && !this.tutorialActive && !inIntro && !hasOpenModal) {
        // 1. Idle giant jumpscare after 26s of zero activity
        if (!this.isJumpscare && Date.now() - this.lastActivityAt >= this.idleThresholdMs) {
          this.triggerJumpscare();
        }

        // 2. Playful cursor-chasing nudge every 15-22s
        if (!this.isJumpscare && !this.isTeasing && this.hasMouse) {
          this.teaseCooldown -= dt;
          if (this.teaseCooldown <= 0) {
            this.teaseCooldown = 16 + Math.random() * 8;
            const m = this._getMetrics();
            this.isTeasing = true;
            this.targetX = clamp(m.sx + this.mouseX, 54, Math.max(60, m.docW - 54));
            this.targetY = clamp(m.sy + this.mouseY + 34, 108, Math.max(112, m.docH - 14));
            this.facing = this.targetX >= this.docX ? 1 : -1;
            this.state = 'run';
            this.stateTimer = 4.2;
            this._applySprite('run', true);
          }
        }

        // 3. Autonomous state transitions
        if (!this.isJumpscare) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.isTeasing = false;
            const choices = ['walk', 'walk', 'walk', 'idle', 'recite', 'drink', 'dance'];
            this._enterState(pick(choices, this.state));
          }
        }
      }

      // Spawn delicate floating ink/wine/poetry/petal motes
      this.moteSpawnCd -= dt;
      if (this.moteSpawnCd <= 0 && this.motesLayerEl && this.motes.length < 18) {
        const p = THEME_STYLES[this.theme];
        if (this.state === 'run') {
          this.moteSpawnCd = 0.14;
          this._spawnMote('dust', 83 - this.facing * 20, 120, -this.facing * (24 + Math.random() * 18), -8 - Math.random() * 14, 0.58, p.dust, '');
        } else if (this.state === 'drink') {
          this.moteSpawnCd = 0.6;
          this._spawnMote('glyph', 83 + this.facing * 22, 44, this.facing * 6, -24, 1.15, p.cinnabar, Math.random() < 0.65 ? '酒' : '醉');
        } else if (this.state === 'recite') {
          this.moteSpawnCd = 0.72;
          this._spawnMote('glyph', 83 + (Math.random() - 0.5) * 34, 38, (Math.random() - 0.5) * 14, -22, 1.25, p.cinnabar, pick(['诗', '韵', '月', '♪'], ''));
        } else if (this.state === 'dance') {
          this.moteSpawnCd = 0.22;
          this._spawnMote('petal', 83 + (Math.random() - 0.5) * 64, 66 + (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 36, -14 + Math.random() * 18, 0.95, p.petal, '');
        } else {
          this.moteSpawnCd = 0.55;
        }
      }

      // Update motes
      for (let i = this.motes.length - 1; i >= 0; i--) {
        const mt = this.motes[i];
        mt.x += mt.vx * dt;
        mt.y += mt.vy * dt;
        mt.life -= dt;
        if (mt.life <= 0) {
          if (mt.el && mt.el.parentNode) mt.el.parentNode.removeChild(mt.el);
          this.motes.splice(i, 1);
        } else {
          const alpha = clamp(mt.life / mt.maxLife, 0, 1);
          mt.el.style.opacity = alpha.toFixed(2);
          if (mt.kind === 'dust' || mt.kind === 'cloud') {
            const sc = mt.kind === 'cloud' ? (0.85 + (1 - alpha) * 1.1) : (1.15 - alpha * 0.45);
            mt.el.style.transform = `translate3d(${mt.x.toFixed(1)}px, ${mt.y.toFixed(1)}px, 0) scale(${sc.toFixed(2)})`;
          } else if (mt.kind === 'petal') {
            const rot = (this.animTime * 220 + i * 40).toFixed(0);
            mt.el.style.transform = `translate3d(${mt.x.toFixed(1)}px, ${mt.y.toFixed(1)}px, 0) rotate(${rot}deg)`;
          } else {
            mt.el.style.transform = `translate3d(${mt.x.toFixed(1)}px, ${mt.y.toFixed(1)}px, 0)`;
          }
        }
      }
    }

    _spawnMote(kind, x, y, vx, vy, maxLife, color, text) {
      if (!this.motesLayerEl || typeof document === 'undefined') return;
      const el = document.createElement('span');
      el.className = 'ink-poet-mote';
      if (kind === 'dust') {
        el.style.width = '7px';
        el.style.height = '7px';
        el.style.borderRadius = '50%';
        el.style.background = color;
      } else if (kind === 'cloud') {
        const sz = (12 + Math.random() * 10).toFixed(0) + 'px';
        el.style.width = sz;
        el.style.height = sz;
        el.style.borderRadius = '50%';
        el.style.background = color;
        el.style.filter = 'blur(2px)';
      } else if (kind === 'petal') {
        el.style.width = '8px';
        el.style.height = '5px';
        el.style.borderRadius = '60% 40% 60% 40%';
        el.style.background = color;
      } else {
        el.textContent = text;
        el.style.color = color;
        el.style.fontSize = '13px';
      }
      el.style.left = '0';
      el.style.top = '0';
      this.motesLayerEl.appendChild(el);
      this.motes.push({ kind, x, y, vx, vy, life: maxLife, maxLife, el });
    }

    _renderFrame() {
      if (!this.spriteWrapEl) return;
      const t = this.animTime;
      const s = this.state;

      let bobY = 0;
      let tilt = 0;
      let scaleY = 1;
      let scaleX = this.facing;
      const pop = this.morphPop > 0 ? Math.sin(this.morphPop * Math.PI) * 0.16 : 0;

      if (this.isPicked) {
        // Pendulum dangle tilt + frantic tiny kick wobble
        tilt = (this.swingAngle * 180) / Math.PI;
        bobY = -6 + Math.sin(t * 14) * 1.6;
        scaleY = 1.04;
      } else if (this.bounceTimer > 0) {
        const bt = 1 - this.bounceTimer / 0.48;
        bobY = -Math.abs(Math.sin(bt * Math.PI * 2.2)) * this.bounceHeight * (1 - bt);
        scaleY = 0.88 + Math.sin(bt * Math.PI * 2.2) * 0.14 * (1 - bt);
      } else if (s === 'walk') {
        bobY = Math.abs(Math.sin(t * 6.2)) * -4.2;
        tilt = Math.sin(t * 3.1) * 3.5;
        scaleY = 1 + Math.sin(t * 6.2) * 0.02;
      } else if (s === 'run') {
        bobY = Math.abs(Math.sin(t * 14.0)) * -7.5;
        tilt = 9 + Math.sin(t * 14.0) * 4.5;
        scaleY = 1 + Math.sin(t * 14.0) * 0.035;
      } else if (s === 'drink') {
        bobY = Math.sin(t * 2.8) * 1.5;
        tilt = -3.5 + Math.sin(t * 3.8) * 2.2;
        scaleY = 1 + Math.sin(t * 2.8) * 0.015;
      } else if (s === 'dance') {
        bobY = Math.abs(Math.sin(t * 6.8)) * -7.2;
        tilt = Math.sin(t * 4.8) * 7.5;
        scaleY = 1 + Math.sin(t * 6.8) * 0.025;
      } else if (s === 'recite') {
        bobY = Math.sin(t * 2.3) * 1.5;
        tilt = Math.sin(t * 2.5) * 4.2;
      } else {
        bobY = Math.sin(t * 2.1) * 1.4;
        scaleY = 1 + Math.sin(t * 2.1) * 0.015;
      }

      const sx = scaleX * (1 + pop);
      const sy = scaleY * (1 + pop);

      this.spriteWrapEl.style.transform =
        `translate3d(0, ${bobY.toFixed(1)}px, 0) scaleX(${sx.toFixed(3)}) scaleY(${sy.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;

      if (this.shadowEl && !this.isPicked) {
        const sh = clamp(1 - Math.abs(bobY) / 26, 0.7, 1);
        this.shadowEl.style.transform = `scale(${sh.toFixed(2)})`;
      }
    }
  }

  NS.PoetCompanion = PoetCompanion;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PoetCompanion, SPRITE_URLS, SPRITE_SETS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
