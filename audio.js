/* ==========================================================================
 * Ink & Ripple — Eastern Acoustic Web Audio Synthesizer (audio.js)
 * Pure Web Audio API, zero external assets, offline file:// compatible.
 * Zero-stutter 6-weather ambient bus + curated pentatonic melodic phrase engine.
 * Global namespace: window.InkRipple.SoundEngine
 * ========================================================================== */
(function (root) {
  'use strict';

  var InkRipple = (root.InkRipple = root.InkRipple || {});

  // Traditional Chinese pentatonic modes across 3 octaves (15 notes: index 0..14)
  // Gong (宫调): D Major Pentatonic — bright, open, pastoral
  // Yu   (羽调): A Minor Pentatonic — serene, nocturnal, contemplative
  // Zhi  (徵调): G Major Pentatonic — lively, flowing, buoyant
  var SCALES = {
    gong: [
      146.83, 164.81, 185.00, 220.00, 246.94, // 0..4  D3 E3 F#3 A3 B3
      293.66, 329.63, 369.99, 440.00, 493.88, // 5..9  D4 E4 F#4 A4 B4
      587.33, 659.25, 739.99, 880.00, 987.77  // 10..14 D5 E5 F#5 A5 B5
    ],
    yu: [
      110.00, 130.81, 146.83, 164.81, 196.00, // 0..4  A2 C3 D3 E3 G3
      220.00, 261.63, 293.66, 329.63, 392.00, // 5..9  A3 C4 D4 E4 G4
      440.00, 523.25, 587.33, 659.25, 783.99  // 10..14 A4 C5 D5 E5 G5
    ],
    zhi: [
      196.00, 220.00, 246.94, 293.66, 329.63, // 0..4  G3 A3 B3 D4 E4
      392.00, 440.00, 493.88, 587.33, 659.25, // 5..9  G4 A4 B4 D5 E5
      783.99, 880.00, 987.77, 1174.66, 1318.51 // 10..14 G5 A5 B5 D6 E6
    ]
  };

  // Curated traditional-style Chinese pentatonic melodic phrases (18–22 notes each).
  // Each note entry: { d: scaleIndex(0..14), g?: graceOffset, a?: accent(0..1), v?: voice }
  var PHRASES = [
    {
      name: '渔舟韵', // Evening Boat — gentle rocking contour, serene cadence
      notes: [
        { d: 5, a: 1 }, { d: 6 }, { d: 8 }, { d: 9, g: -1 },
        { d: 8 }, { d: 6 }, { d: 5, a: 1 }, { d: 7 },
        { d: 8 }, { d: 10, g: -1 }, { d: 11 }, { d: 10 },
        { d: 8, a: 1 }, { d: 9 }, { d: 8 }, { d: 6 },
        { d: 7, g: 1 }, { d: 6 }, { d: 5, a: 1 }, { d: 3 }
      ]
    },
    {
      name: '流水韵', // Flowing Water — cascading arpeggios, shimmering peaks
      notes: [
        { d: 5, a: 1 }, { d: 7 }, { d: 8 }, { d: 10 },
        { d: 12, g: -1 }, { d: 11 }, { d: 10 }, { d: 8 },
        { d: 9, a: 1 }, { d: 10 }, { d: 12 }, { d: 13 },
        { d: 14, g: -2 }, { d: 12 }, { d: 10 }, { d: 11 },
        { d: 9, a: 1 }, { d: 8 }, { d: 6 }, { d: 7 },
        { d: 6 }, { d: 5, a: 1 }
      ]
    },
    {
      name: '春江韵', // Spring River — broad lyrical arcs, rising fifths
      notes: [
        { d: 5, a: 1 }, { d: 9 }, { d: 8 }, { d: 6 },
        { d: 7, g: -1 }, { d: 8 }, { d: 10, a: 1 }, { d: 11 },
        { d: 10 }, { d: 8 }, { d: 9 }, { d: 7 },
        { d: 6, a: 1 }, { d: 5 }, { d: 8 }, { d: 10 },
        { d: 12, g: -1 }, { d: 10 }, { d: 8 }, { d: 5, a: 1 }
      ]
    },
    {
      name: '梅花韵', // Plum Blossom — poised crystalline leaps & delicate ornaments
      notes: [
        { d: 10, a: 1 }, { d: 8 }, { d: 11, g: -1 }, { d: 10 },
        { d: 9 }, { d: 7 }, { d: 8, a: 1 }, { d: 12 },
        { d: 13 }, { d: 11 }, { d: 10, g: 1 }, { d: 8 },
        { d: 6, a: 1 }, { d: 8 }, { d: 9 }, { d: 7 },
        { d: 6 }, { d: 5, a: 1 }
      ]
    }
  ];

  // Weather acoustic presets — applied solely via AudioParam setTargetAtTime (zero rebuild!)
  var WEATHER_PROFILES = {
    calm:   { patterGain: 0.0001, patterHP: 600,  patterLP: 2200, airGain: 0.0001, airFreq: 360, airQ: 1.8, lfoDepth: 80  },
    rain:   { patterGain: 0.072,  patterHP: 540,  patterLP: 3400, airGain: 0.018,  airFreq: 260, airQ: 1.1, lfoDepth: 50  },
    wind:   { patterGain: 0.012,  patterHP: 780,  patterLP: 2400, airGain: 0.082,  airFreq: 430, airQ: 2.7, lfoDepth: 190 },
    snow:   { patterGain: 0.008,  patterHP: 1400, patterLP: 4600, airGain: 0.028,  airFreq: 980, airQ: 1.6, lfoDepth: 120 },
    petals: { patterGain: 0.006,  patterHP: 900,  patterLP: 2800, airGain: 0.044,  airFreq: 560, airQ: 2.1, lfoDepth: 140 },
    mist:   { patterGain: 0.0001, patterHP: 480,  patterLP: 1500, airGain: 0.052,  airFreq: 195, airQ: 2.2, lfoDepth: 45  }
  };

  var VALID_WEATHERS = { calm: 1, rain: 1, wind: 1, snow: 1, petals: 1, mist: 1 };

  function clamp(v, lo, hi) {
    if (typeof v !== 'number' || !isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function SoundEngine() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbSend = null;
    this.reverbNode = null;
    this.noiseBuf = null; // ONE lightweight seamless 1.8s noise buffer shared everywhere

    // Persistent ambient weather bus nodes (never recreated on setWeather!)
    this.ambientBus = null;
    this.patterHP = null;
    this.patterLP = null;
    this.patterGain = null;
    this.airBP = null;
    this.airLfoDepth = null;
    this.airGain = null;
    this.snowChimeTimer = null;

    this.muted = false;
    this.scaleMode = 'gong';
    this.weather = 'calm';

    // Curated melodic phrase engine state
    this.phraseIndex = 0;
    this.phraseStep = 0;
    this.variationCycle = 0;
    this.timbreCounter = 0;

    // Throttling state
    this.lastKoiBoatTime = 0;
    this.lastKoiPetalTime = 0;
    this.lastRainDropTime = 0;
    this.lastRockHitTime = 0;
    this.lastSnowChimeTime = 0;
  }

  SoundEngine.prototype.ensure = function () {
    if (!this.ctx) {
      var AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
      this._initGraph();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch (e) {
        // Ignore resume errors prior to user gesture
      }
    }
    return this.ctx;
  };

  SoundEngine.prototype._initGraph = function () {
    var c = this.ctx;
    var now = c.currentTime;

    this.compressor = c.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-16, now);
    this.compressor.knee.setValueAtTime(20, now);
    this.compressor.ratio.setValueAtTime(5, now);
    this.compressor.attack.setValueAtTime(0.004, now);
    this.compressor.release.setValueAtTime(0.2, now);

    this.masterGain = c.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 0.85, now);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(c.destination);

    // Lightweight courtyard-pond convolution reverb (short 0.85s IR generated once)
    this.reverbSend = c.createGain();
    this.reverbSend.gain.setValueAtTime(0.26, now);
    this.reverbNode = c.createConvolver();
    this.reverbNode.buffer = this._createReverbIR(0.85, 2.5);
    var reverbLP = c.createBiquadFilter();
    reverbLP.type = 'lowpass';
    reverbLP.frequency.setValueAtTime(2600, now);

    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(reverbLP);
    reverbLP.connect(this.compressor);

    // ONE lightweight 1.8s seamless loopable pink-tinted noise buffer for all FX & weather
    this.noiseBuf = this._createSeamlessPinkNoise(1.8);

    // Setup single persistent ambient weather bus
    this._initAmbientWeather();
    this._applyWeatherParams(0.45);
  };

  // Single 1.8s seamless pink noise buffer with head/tail crossfade to avoid loop clicks
  SoundEngine.prototype._createSeamlessPinkNoise = function (seconds) {
    var c = this.ctx;
    var len = Math.max(4096, Math.floor(c.sampleRate * seconds));
    var fadeLen = Math.min(2048, Math.floor(len * 0.08));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);

    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    // Equal-power crossfade tail into head for click-free looping
    for (var k = 0; k < fadeLen; k++) {
      var t = k / fadeLen;
      var tailIdx = len - fadeLen + k;
      data[k] = data[k] * t + data[tailIdx] * (1 - t);
    }
    return buf;
  };

  SoundEngine.prototype._createReverbIR = function (duration, decay) {
    var c = this.ctx;
    var length = Math.max(2048, Math.floor(c.sampleRate * duration));
    var impulse = c.createBuffer(2, length, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = impulse.getChannelData(ch);
      for (var i = 0; i < length; i++) {
        var env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    return impulse;
  };

  SoundEngine.prototype._initAmbientWeather = function () {
    var c = this.ctx;
    var now = c.currentTime;

    this.ambientBus = c.createGain();
    this.ambientBus.gain.setValueAtTime(1.0, now);
    this.ambientBus.connect(this.compressor);

    // One persistent looping noise source shared by both weather filter lanes
    var src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    // Lane 1: Patter / crisp high texture (rain, gentle snow hiss, petal rustle)
    this.patterHP = c.createBiquadFilter();
    this.patterHP.type = 'highpass';
    this.patterHP.frequency.setValueAtTime(600, now);

    this.patterLP = c.createBiquadFilter();
    this.patterLP.type = 'lowpass';
    this.patterLP.frequency.setValueAtTime(2200, now);

    this.patterGain = c.createGain();
    this.patterGain.gain.setValueAtTime(0.0001, now);

    src.connect(this.patterHP);
    this.patterHP.connect(this.patterLP);
    this.patterLP.connect(this.patterGain);
    this.patterGain.connect(this.ambientBus);

    // Lane 2: Breathing air / breeze / valley mist hum
    this.airBP = c.createBiquadFilter();
    this.airBP.type = 'bandpass';
    this.airBP.frequency.setValueAtTime(360, now);
    this.airBP.Q.setValueAtTime(1.8, now);

    var airLfo = c.createOscillator();
    airLfo.type = 'sine';
    airLfo.frequency.setValueAtTime(0.14, now);
    this.airLfoDepth = c.createGain();
    this.airLfoDepth.gain.setValueAtTime(80, now);
    airLfo.connect(this.airLfoDepth);
    this.airLfoDepth.connect(this.airBP.frequency);
    airLfo.start(now);

    var airBreathGain = c.createGain();
    airBreathGain.gain.setValueAtTime(0.78, now);
    var ampLfo = c.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.setValueAtTime(0.10, now);
    var ampDepth = c.createGain();
    ampDepth.gain.setValueAtTime(0.24, now);
    ampLfo.connect(ampDepth);
    ampDepth.connect(airBreathGain.gain);
    ampLfo.start(now);

    this.airGain = c.createGain();
    this.airGain.gain.setValueAtTime(0.0001, now);

    src.connect(this.airBP);
    this.airBP.connect(airBreathGain);
    airBreathGain.connect(this.airGain);
    this.airGain.connect(this.ambientBus);

    src.start(now);
  };

  SoundEngine.prototype._applyWeatherParams = function (timeConst) {
    if (!this.ctx || !this.patterGain || !this.airGain) return;
    var now = this.ctx.currentTime;
    var tc = timeConst || 0.45;
    var p = WEATHER_PROFILES[this.weather] || WEATHER_PROFILES.calm;

    this.patterHP.frequency.setTargetAtTime(p.patterHP, now, tc);
    this.patterLP.frequency.setTargetAtTime(p.patterLP, now, tc);
    this.patterGain.gain.setTargetAtTime(p.patterGain, now, tc);

    this.airBP.frequency.setTargetAtTime(p.airFreq, now, tc);
    this.airBP.Q.setTargetAtTime(p.airQ, now, tc);
    this.airLfoDepth.gain.setTargetAtTime(p.lfoDepth, now, tc);
    this.airGain.gain.setTargetAtTime(p.airGain, now, tc);

    this._syncSnowChimeTimer();
  };

  // Gentle occasional distant chime only during 'snow' weather
  SoundEngine.prototype._syncSnowChimeTimer = function () {
    if (this.weather === 'snow' && this.ctx && !this.muted) {
      if (!this.snowChimeTimer && typeof setInterval === 'function') {
        var self = this;
        this.snowChimeTimer = setInterval(function () {
          if (self.weather !== 'snow' || self.muted || !self.ctx || self.ctx.state !== 'running') return;
          if (Math.random() < 0.55) {
            self._playDistantSnowChime();
          }
        }, 3200);
      }
    } else if (this.snowChimeTimer) {
      clearInterval(this.snowChimeTimer);
      this.snowChimeTimer = null;
    }
  };

  SoundEngine.prototype._playDistantSnowChime = function () {
    var c = this.ctx;
    if (!c || this.muted) return;
    var now = c.currentTime;
    if (now - this.lastSnowChimeTime < 2.2) return;
    this.lastSnowChimeTime = now;

    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var freq = scale[clamp(10 + Math.floor(Math.random() * 5), 0, scale.length - 1)] * 2;
    var pan = (Math.random() - 0.5) * 1.4;

    var osc = c.createOscillator();
    var env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.032, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    osc.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(now);
    osc.stop(now + 1.5);
  };

  SoundEngine.prototype.setMuted = function (bool) {
    this.muted = Boolean(bool);
    if (this.ctx && this.masterGain) {
      var now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.85, now, 0.035);
    }
    this._syncSnowChimeTimer();
  };

  SoundEngine.prototype.setScale = function (mode) {
    if (SCALES[mode]) {
      this.scaleMode = mode;
    } else {
      this.scaleMode = 'gong';
    }
  };

  // Zero-stutter weather switch: ONLY smooth AudioParam ramps on persistent bus!
  SoundEngine.prototype.setWeather = function (weather) {
    var next = VALID_WEATHERS[weather] ? weather : 'calm';
    if (next === this.weather && this.ctx) return;
    this.weather = next;
    this._applyWeatherParams(0.45);
  };

  SoundEngine.prototype._routeOutput = function (node, panValue, sendReverb) {
    var c = this.ctx;
    var target = node;
    if (typeof c.createStereoPanner === 'function') {
      var panner = c.createStereoPanner();
      panner.pan.setValueAtTime(clamp(panValue || 0, -0.85, 0.85), c.currentTime);
      node.connect(panner);
      target = panner;
    }
    target.connect(this.compressor);
    if (sendReverb && this.reverbSend) {
      target.connect(this.reverbSend);
    }
  };

  /* -----------------------------------------------------------------------
   * Curated Pentatonic Melodic Phrase Engine
   * Consecutive clicks advance through expressive traditional melodies!
   * ----------------------------------------------------------------------- */

  SoundEngine.prototype._advancePhraseNote = function () {
    var phrase = PHRASES[this.phraseIndex % PHRASES.length];
    var step = this.phraseStep;
    var note = phrase.notes[step];
    var scale = SCALES[this.scaleMode] || SCALES.gong;

    // Advance pointer; smoothly cycle phrases when finished
    this.phraseStep++;
    if (this.phraseStep >= phrase.notes.length) {
      this.phraseStep = 0;
      this.phraseIndex = (this.phraseIndex + 1) % PHRASES.length;
      if (this.phraseIndex === 0) {
        this.variationCycle = (this.variationCycle + 1) % 3;
      }
    }

    // Subtle register variation across repeat cycles so music stays fresh
    var degOffset = 0;
    if (this.variationCycle === 1 && step % 4 === 0 && note.d < 10) degOffset = 1;
    else if (this.variationCycle === 2 && note.d > 7) degOffset = -1;

    var idx = clamp(note.d + degOffset, 0, scale.length - 1);
    var freq = scale[idx];
    var graceFreq = note.g ? scale[clamp(idx + note.g, 0, scale.length - 1)] : null;
    var fifthIdx = clamp(idx - 3, 0, scale.length - 1);
    var bassIdx = clamp(idx - 5, 0, scale.length - 1);

    return {
      idx: idx,
      freq: freq,
      graceFreq: graceFreq,
      bassFreq: scale[bassIdx],
      fifthFreq: scale[fifthIdx],
      isAccent: Boolean(note.a),
      step: step,
      phraseName: phrase.name
    };
  };

  SoundEngine.prototype.playRipple = function (normX, normY, charge01, surface, gentle) {
    var c = this.ensure();
    if (!c || this.muted) return;

    var nx = clamp(normX !== undefined ? normX : 0.5, 0, 1);
    var ny = clamp(normY !== undefined ? normY : 0.5, 0, 1);
    var ch = clamp(charge01 !== undefined ? charge01 : 0, 0, 1);
    var surf = surface || 'water';
    var gainScale = gentle ? 0.72 : 1.0;
    var pan = (nx - 0.5) * 1.25;
    var now = c.currentTime;

    // Advance the melodic phrase on every click so consecutive clicks form real music
    var m = this._advancePhraseNote();
    this.timbreCounter = (this.timbreCounter + 1) % 6;

    // Subtle spatial register bias: top/bottom gently colors harmonic sheen
    var brightBias = 1.0 + (0.5 - ny) * 0.35;

    if (surf === 'lotus') {
      this._voiceLotusDew(m, ch, pan, gainScale, now);
    } else if (surf === 'rock') {
      this._voiceStoneChime(m, ch, pan, gainScale, now);
    } else {
      if (ch < 0.25) {
        this._voiceWaterLight(m, nx, brightBias, pan, gainScale, now);
      } else if (ch < 0.65) {
        this._voiceWaterGuqin(m, ch, nx, brightBias, pan, gainScale, now);
      } else {
        this._voiceWaterDeepWave(m, ch, brightBias, pan, gainScale, now);
      }
    }

    // Spatial harmonic accompaniment so clicks feel alive & orchestrated
    if (surf === 'water') {
      if (nx < 0.36 || (m.isAccent && ch >= 0.2)) {
        // Soft lower bass/fifth pluck underpinning the melody
        this._playCompanionPluck(m.bassFreq, now + 0.015, 0.11 * gainScale, 1.15, pan * 0.5 - 0.18);
      } else if (nx > 0.64) {
        // Delicate crystalline upper overtone shimmer on right side
        this._playCompanionShimmer(m.freq * 2, now + 0.045, 0.055 * gainScale, 0.65, pan * 0.6 + 0.2);
      }
    }
  };

  SoundEngine.prototype._playCompanionPluck = function (freq, t, vol, dur, pan) {
    var c = this.ctx;
    var osc = c.createOscillator();
    var filter = c.createBiquadFilter();
    var env = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(1800, freq * 3.8), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(140, freq * 1.1), t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter);
    filter.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  SoundEngine.prototype._playCompanionShimmer = function (freq, t, vol, dur, pan) {
    var c = this.ctx;
    var osc = c.createOscillator();
    var env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  // Lotus: "珠落玉盘" harmonized to the active melodic phrase note
  SoundEngine.prototype._voiceLotusDew = function (m, ch, pan, gainScale, now) {
    var c = this.ctx;
    var freq = m.freq * (m.idx < 7 ? 2.0 : 1.0);

    var dropOsc = c.createOscillator();
    var dropEnv = c.createGain();
    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(freq * 0.8, now);
    dropOsc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.05);
    dropOsc.frequency.exponentialRampToValueAtTime(freq, now + 0.13);

    dropEnv.gain.setValueAtTime(0.0001, now);
    dropEnv.gain.linearRampToValueAtTime(0.22 * gainScale, now + 0.006);
    dropEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    dropOsc.connect(dropEnv);
    this._routeOutput(dropEnv, pan, true);
    dropOsc.start(now);
    dropOsc.stop(now + 0.38);

    // Jade harmonic sparkle
    this._playCompanionShimmer(freq * 2, now + 0.004, 0.08 * gainScale, 0.22, pan);

    // Soft leaf thump
    var thump = c.createOscillator();
    var thumpEnv = c.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(205 + ch * 35, now);
    thump.frequency.exponentialRampToValueAtTime(112, now + 0.07);
    thumpEnv.gain.setValueAtTime(0.0001, now);
    thumpEnv.gain.linearRampToValueAtTime(0.13 * gainScale, now + 0.004);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    thump.connect(thumpEnv);
    this._routeOutput(thumpEnv, pan, false);
    thump.start(now);
    thump.stop(now + 0.1);
  };

  // Rock: "石磬" harmonized to the active melodic phrase note
  SoundEngine.prototype._voiceStoneChime = function (m, ch, pan, gainScale, now) {
    var c = this.ctx;
    var baseFreq = m.freq * (m.idx > 10 ? 0.5 : 1.0);
    var partials = [
      { ratio: 1.0,   amp: 0.19, dur: 0.65 + ch * 0.32 },
      { ratio: 2.756, amp: 0.08, dur: 0.34 + ch * 0.18 },
      { ratio: 4.18,  amp: 0.04, dur: 0.17 }
    ];

    for (var i = 0; i < partials.length; i++) {
      var p = partials[i];
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(p.amp * gainScale, now + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
      osc.connect(env);
      this._routeOutput(env, pan, true);
      osc.start(now);
      osc.stop(now + p.dur + 0.03);
    }

    this._triggerNoiseBurst(now, 0.024, 2150, 1.8, 0.075 * gainScale, pan, false, false);
  };

  // Water (Light tap, charge < 0.25): delicate jade/harmonic pluck (泛音/轻挑)
  SoundEngine.prototype._voiceWaterLight = function (m, nx, brightBias, pan, gainScale, now) {
    var c = this.ctx;
    var freq = m.freq;

    // Optional graceful ornament grace note from the phrase
    if (m.graceFreq) {
      this._playCompanionShimmer(m.graceFreq, now, 0.095 * gainScale, 0.16, pan);
    }

    var startT = m.graceFreq ? now + 0.048 : now;

    // Alternating subtle voicing: crystalline jade chime vs airy guzheng harmonic
    var isHarmonic = (this.timbreCounter % 2 === 0);
    var osc = c.createOscillator();
    var over = c.createOscillator();
    var overGain = c.createGain();
    var env = c.createGain();

    osc.type = isHarmonic ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, startT);

    over.type = 'sine';
    over.frequency.setValueAtTime(freq * (isHarmonic ? 2.0 : 3.0), startT);
    overGain.gain.setValueAtTime(isHarmonic ? 0.26 * brightBias : 0.11 * brightBias, startT);

    env.gain.setValueAtTime(0.0001, startT);
    env.gain.linearRampToValueAtTime((m.isAccent ? 0.22 : 0.17) * gainScale, startT + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, startT + 0.78);

    osc.connect(env);
    over.connect(overGain);
    overGain.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(startT);
    over.start(startT);
    osc.stop(startT + 0.82);
    over.stop(startT + 0.82);

    // Subtle soft water droplet bubble at click onset
    var drop = c.createOscillator();
    var dropEnv = c.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(freq * 0.68, now);
    drop.frequency.exponentialRampToValueAtTime(freq, now + 0.042);
    dropEnv.gain.setValueAtTime(0.0001, now);
    dropEnv.gain.linearRampToValueAtTime(0.11 * gainScale, now + 0.005);
    dropEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    drop.connect(dropEnv);
    this._routeOutput(dropEnv, pan, true);
    drop.start(now);
    drop.stop(now + 0.18);
  };

  // Water (Medium tap, 0.25 <= charge < 0.65): rich guqin / guzheng pluck with 吟猱 vibrato
  SoundEngine.prototype._voiceWaterGuqin = function (m, ch, nx, brightBias, pan, gainScale, now) {
    var c = this.ctx;
    var freq = m.freq;
    var dur = 1.05 + ch * 0.42;

    if (m.graceFreq) {
      this._playCompanionPluck(m.graceFreq, now, 0.095 * gainScale, 0.28, pan);
    }

    var startT = m.graceFreq ? now + 0.055 : now;
    var isGuzheng = (this.timbreCounter % 3 === 1);

    var osc1 = c.createOscillator();
    var osc2 = c.createOscillator();
    var osc2Gain = c.createGain();
    var filter = c.createBiquadFilter();
    var env = c.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';

    // Subtle Eastern guqin "吟猱" pitch slide into target note
    var slideRatio = isGuzheng ? 0.992 : (this.timbreCounter % 2 === 0 ? 0.968 : 1.024);
    osc1.frequency.setValueAtTime(freq * slideRatio, startT);
    osc1.frequency.exponentialRampToValueAtTime(freq, startT + 0.082);
    osc2.frequency.setValueAtTime(freq * slideRatio, startT);
    osc2.frequency.exponentialRampToValueAtTime(freq, startT + 0.082);

    // Delicate expressive vibrato
    var vib = c.createOscillator();
    var vibDepth = c.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(isGuzheng ? 5.2 : 4.3, startT);
    vibDepth.gain.setValueAtTime(0.0001, startT);
    vibDepth.gain.linearRampToValueAtTime(freq * (isGuzheng ? 0.0045 : 0.0078), startT + 0.26);
    vibDepth.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    vib.connect(vibDepth);
    vibDepth.connect(osc1.frequency);
    vibDepth.connect(osc2.frequency);

    var cutoff = Math.min(4800, freq * (isGuzheng ? 5.0 : 3.4) * brightBias + ch * 420);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(isGuzheng ? 1.8 : 1.3, startT);
    filter.frequency.setValueAtTime(cutoff, startT);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.15), startT + dur * 0.85);

    osc2Gain.gain.setValueAtTime(isGuzheng ? 0.28 : 0.21, startT);

    env.gain.setValueAtTime(0.0001, startT);
    env.gain.linearRampToValueAtTime((m.isAccent ? 0.27 : 0.23) * gainScale, startT + (isGuzheng ? 0.008 : 0.014));
    env.gain.exponentialRampToValueAtTime(0.0001, startT + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    this._routeOutput(env, pan, true);

    osc1.start(startT);
    osc2.start(startT);
    vib.start(startT);
    osc1.stop(startT + dur + 0.04);
    osc2.stop(startT + dur + 0.04);
    vib.stop(startT + dur + 0.04);
  };

  // Water (Heavy charged wave, charge >= 0.65): deep root+fifth chord + bronze chime bloom + water swell
  SoundEngine.prototype._voiceWaterDeepWave = function (m, ch, brightBias, pan, gainScale, now) {
    var c = this.ctx;
    var rootFreq = m.freq * 0.5;
    var fifthFreq = m.fifthFreq;
    var dur = 1.6 + ch * 0.45;

    // 1. Deep root+fifth guqin bass chord
    var chordNotes = [
      { f: rootFreq,  vol: 0.28, wave: 'triangle' },
      { f: fifthFreq, vol: 0.14, wave: 'sine' }
    ];
    for (var k = 0; k < chordNotes.length; k++) {
      var cn = chordNotes[k];
      var bass = c.createOscillator();
      var bFilter = c.createBiquadFilter();
      var bEnv = c.createGain();
      bass.type = cn.wave;
      bass.frequency.setValueAtTime(cn.f * 0.985, now);
      bass.frequency.exponentialRampToValueAtTime(cn.f, now + 0.11);

      bFilter.type = 'lowpass';
      bFilter.frequency.setValueAtTime(Math.min(2400, cn.f * 5.8 * brightBias), now);
      bFilter.frequency.exponentialRampToValueAtTime(Math.max(150, cn.f * 1.3), now + dur);

      bEnv.gain.setValueAtTime(0.0001, now);
      bEnv.gain.linearRampToValueAtTime(cn.vol * gainScale, now + 0.016);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      bass.connect(bFilter);
      bFilter.connect(bEnv);
      this._routeOutput(bEnv, pan * 0.7, true);
      bass.start(now);
      bass.stop(now + dur + 0.05);
    }

    // 2. Bronze bianzhong bell bloom on the melody note
    var bellRatios = [1.0, 1.502, 2.018, 2.98];
    var bellAmps = [0.14, 0.075, 0.05, 0.028];
    for (var i = 0; i < bellRatios.length; i++) {
      var bOsc = c.createOscillator();
      var bellEnv = c.createGain();
      var bDur = dur * (0.85 - i * 0.15);
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(m.freq * bellRatios[i], now);
      bellEnv.gain.setValueAtTime(0.0001, now);
      bellEnv.gain.linearRampToValueAtTime(bellAmps[i] * gainScale, now + 0.009);
      bellEnv.gain.exponentialRampToValueAtTime(0.0001, now + bDur);
      bOsc.connect(bellEnv);
      this._routeOutput(bellEnv, pan, true);
      bOsc.start(now);
      bOsc.stop(now + bDur + 0.04);
    }

    // 3. Soft water-swell noise burst using the single pre-built buffer
    this._triggerNoiseBurst(now, 0.40, 580, 0.9, 0.12 * gainScale, pan, true, true);
  };

  SoundEngine.prototype._triggerNoiseBurst = function (now, dur, freq, q, vol, pan, sendReverb, softSwell) {
    var c = this.ctx;
    if (!this.noiseBuf) return;
    var src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    // Start at a varied offset inside the buffer so bursts sound natural
    var offset = Math.random() * 0.8;

    var bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, now);
    bp.Q.setValueAtTime(q || 1.2, now);
    if (softSwell) {
      bp.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 0.45), now + dur);
    }

    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + (softSwell ? 0.055 : 0.005));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(env);
    this._routeOutput(env, pan || 0, sendReverb);
    src.start(now, offset);
    src.stop(now + dur + 0.03);
  };

  /* -----------------------------------------------------------------------
   * Gameplay Event Voices
   * ----------------------------------------------------------------------- */

  SoundEngine.prototype.playPetal = function (stepIndex) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var step = Math.max(0, Math.floor(stepIndex || 0));
    var idx = clamp(5 + (step % 7), 0, scale.length - 1);
    var rootFreq = scale[idx];
    var harmIdx = clamp(idx + 2, 0, scale.length - 1);
    var harmFreq = scale[harmIdx];
    var now = c.currentTime;

    var notes = [
      { f: rootFreq,     delay: 0,     vol: 0.21, dur: 0.85 },
      { f: harmFreq,     delay: 0.065, vol: 0.15, dur: 0.95 },
      { f: rootFreq * 2, delay: 0.125, vol: 0.09, dur: 0.75 }
    ];

    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var t = now + n.delay;
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(n.f, t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(n.vol, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

      osc.connect(env);
      this._routeOutput(env, (i - 1) * 0.25, true);
      osc.start(t);
      osc.stop(t + n.dur + 0.03);
    }
  };

  SoundEngine.prototype.playRockHit = function (strength) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var now = c.currentTime;
    if (now - this.lastRockHitTime < 0.09) return;
    this.lastRockHitTime = now;

    var s = clamp(strength !== undefined ? strength : 0.5, 0.1, 1.0);
    var osc = c.createOscillator();
    var filter = c.createBiquadFilter();
    var env = c.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165 + s * 65, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.11);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420 + s * 380, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24 * s, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(filter);
    filter.connect(env);
    this._routeOutput(env, 0, false);
    osc.start(now);
    osc.stop(now + 0.16);
  };

  SoundEngine.prototype.playKoiBoatHit = function (strength) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var now = c.currentTime;
    if (now - this.lastKoiBoatTime < 0.18) return;
    this.lastKoiBoatTime = now;

    var s = clamp(strength !== undefined ? strength : 0.6, 0.15, 1.0);
    var pan = (Math.random() - 0.5) * 0.6;

    this._triggerNoiseBurst(now, 0.22 + s * 0.1, 1150 + s * 450, 1.1, 0.15 * s, pan, true, true);

    var glug = c.createOscillator();
    var glugEnv = c.createGain();
    var rise = Math.random() < 0.6;
    var f0 = rise ? (260 + Math.random() * 80) : (480 + Math.random() * 90);
    var f1 = rise ? (f0 * 1.62) : (f0 * 0.62);

    glug.type = 'sine';
    glug.frequency.setValueAtTime(f0, now);
    glug.frequency.exponentialRampToValueAtTime(f1, now + 0.11);

    glugEnv.gain.setValueAtTime(0.0001, now);
    glugEnv.gain.linearRampToValueAtTime(0.21 * s, now + 0.007);
    glugEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    glug.connect(glugEnv);
    this._routeOutput(glugEnv, pan, true);
    glug.start(now);
    glug.stop(now + 0.2);
  };

  SoundEngine.prototype.playKoiPetalBump = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var now = c.currentTime;
    if (now - this.lastKoiPetalTime < 0.18) return;
    this.lastKoiPetalTime = now;

    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var freq = scale[clamp(9 + Math.floor(Math.random() * 5), 0, scale.length - 1)];
    var pan = (Math.random() - 0.5) * 0.9;

    var osc = c.createOscillator();
    var env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.09);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(now);
    osc.stop(now + 0.24);
  };

  SoundEngine.prototype.playRainDrop = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var now = c.currentTime;
    if (now - this.lastRainDropTime < 0.14) return;
    this.lastRainDropTime = now;

    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var freq = scale[clamp(8 + Math.floor(Math.random() * 7), 0, scale.length - 1)] * 1.5;
    var pan = (Math.random() - 0.5) * 1.3;

    var osc = c.createOscillator();
    var env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.86, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.036, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(now);
    osc.stop(now + 0.13);
  };

  SoundEngine.prototype.playWin = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;

    var indices = [5, 6, 7, 9, 10];
    for (var i = 0; i < indices.length; i++) {
      var freq = scale[clamp(indices[i], 0, scale.length - 1)];
      var t = now + i * 0.135;
      var isLast = i === indices.length - 1;
      var dur = isLast ? 1.85 : 0.95;
      var pan = (i - 2) * 0.22;

      var gOsc = c.createOscillator();
      var gFilter = c.createBiquadFilter();
      var gEnv = c.createGain();
      gOsc.type = 'triangle';
      gOsc.frequency.setValueAtTime(freq * 0.985, t);
      gOsc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);

      gFilter.type = 'lowpass';
      gFilter.frequency.setValueAtTime(freq * 4.2, t);
      gFilter.frequency.exponentialRampToValueAtTime(freq * 1.3, t + dur);

      gEnv.gain.setValueAtTime(0.0001, t);
      gEnv.gain.linearRampToValueAtTime(isLast ? 0.24 : 0.18, t + 0.012);
      gEnv.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      gOsc.connect(gFilter);
      gFilter.connect(gEnv);
      this._routeOutput(gEnv, pan, true);
      gOsc.start(t);
      gOsc.stop(t + dur + 0.04);

      var cOsc = c.createOscillator();
      var cEnv = c.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(freq * 2.0, t + 0.015);
      cEnv.gain.setValueAtTime(0.0001, t + 0.015);
      cEnv.gain.linearRampToValueAtTime(isLast ? 0.11 : 0.065, t + 0.025);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.85);
      cOsc.connect(cEnv);
      this._routeOutput(cEnv, -pan * 0.6, true);
      cOsc.start(t + 0.015);
      cOsc.stop(t + dur + 0.04);
    }
  };

  // Shimmering radiant pentatonic 3-note ascending chime + airy bell overtone
  SoundEngine.prototype.playGoldenPetal = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;

    var notes = [
      { idx: 8,  delay: 0.0,   vol: 0.22, dur: 1.15, pan: -0.25 },
      { idx: 10, delay: 0.075, vol: 0.20, dur: 1.25, pan:  0.0  },
      { idx: 13, delay: 0.155, vol: 0.22, dur: 1.45, pan:  0.25 }
    ];

    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var f = scale[clamp(n.idx, 0, scale.length - 1)];
      var t = now + n.delay;

      // Pure radiant chime fundamental
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(n.vol, t + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
      osc.connect(env);
      this._routeOutput(env, n.pan, true);
      osc.start(t);
      osc.stop(t + n.dur + 0.04);

      // Airy upper bell overtone shimmer
      var bell = c.createOscillator();
      var bEnv = c.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(f * 2.008, t);
      bEnv.gain.setValueAtTime(0.0001, t);
      bEnv.gain.linearRampToValueAtTime(n.vol * 0.42, t + 0.006);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, t + n.dur * 0.9);
      bell.connect(bEnv);
      this._routeOutput(bEnv, -n.pan * 0.6, true);
      bell.start(t);
      bell.stop(t + n.dur + 0.04);
    }

    // Final sparkling octave crown note
    var topFreq = scale[clamp(14, 0, scale.length - 1)] * 2;
    this._playCompanionShimmer(topFreq, now + 0.22, 0.075, 1.35, 0.12);
  };

  // Crisp ceremonial jade-chime + warm deep wooden seal-stamp thud ("盖章清韵")
  SoundEngine.prototype.playAchievement = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;

    // 1. Warm deep wooden seal-stamp thud
    var thud = c.createOscillator();
    var thudFilter = c.createBiquadFilter();
    var thudEnv = c.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    thudFilter.type = 'lowpass';
    thudFilter.frequency.setValueAtTime(340, now);
    thudEnv.gain.setValueAtTime(0.0001, now);
    thudEnv.gain.linearRampToValueAtTime(0.28, now + 0.004);
    thudEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thud.connect(thudFilter);
    thudFilter.connect(thudEnv);
    this._routeOutput(thudEnv, 0, false);
    thud.start(now);
    thud.stop(now + 0.2);

    // Subtle crisp paper/seal press texture
    this._triggerNoiseBurst(now, 0.032, 920, 1.5, 0.07, 0, false, false);

    // 2. Crisp ceremonial jade-chime interval (root + fifth)
    var f1 = scale[clamp(10, 0, scale.length - 1)];
    var f2 = scale[clamp(13, 0, scale.length - 1)];
    var chimes = [
      { f: f1, delay: 0.04, vol: 0.17, dur: 1.15, pan: -0.18 },
      { f: f2, delay: 0.12, vol: 0.19, dur: 1.4,  pan:  0.18 }
    ];
    for (var i = 0; i < chimes.length; i++) {
      var ch = chimes[i];
      var t = now + ch.delay;
      var osc = c.createOscillator();
      var ov = c.createOscillator();
      var ovG = c.createGain();
      var env = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(ch.f, t);
      ov.type = 'sine';
      ov.frequency.setValueAtTime(ch.f * 2.756, t);
      ovG.gain.setValueAtTime(0.18, t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(ch.vol, t + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, t + ch.dur);
      osc.connect(env);
      ov.connect(ovG);
      ovG.connect(env);
      this._routeOutput(env, ch.pan, true);
      osc.start(t);
      ov.start(t);
      osc.stop(t + ch.dur + 0.04);
      ov.stop(t + ch.dur + 0.04);
    }
  };

  // Playful short bamboo-flute / lighthearted guqin grace-note chirp for Li Bai companion
  SoundEngine.prototype.playPoetInteract = function (action) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var act = action || 'idle';

    var i0 = 8, i1 = 10, dur = 0.16, vol = 0.095, breathy = true;
    if (act === 'drink') {
      i0 = 6; i1 = 9; dur = 0.18; vol = 0.10; breathy = false;
    } else if (act === 'dance') {
      i0 = 9; i1 = 12; dur = 0.17; vol = 0.095; breathy = true;
    } else if (act === 'recite') {
      i0 = 7; i1 = 8; dur = 0.22; vol = 0.088; breathy = true;
    } else if (act === 'run') {
      i0 = 10; i1 = 13; dur = 0.11; vol = 0.09; breathy = true;
    }

    var f0 = scale[clamp(i0, 0, scale.length - 1)];
    var f1 = scale[clamp(i1, 0, scale.length - 1)];
    var pan = (Math.random() - 0.5) * 0.5;

    var osc = c.createOscillator();
    var env = c.createGain();
    osc.type = breathy ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + dur * 0.55);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.08);

    osc.connect(env);
    this._routeOutput(env, pan, true);
    osc.start(now);
    osc.stop(now + dur + 0.11);

    // Subtle airy flute grace puff
    if (breathy) {
      this._triggerNoiseBurst(now, 0.06, f1 * 2.2, 3.0, 0.025, pan, true, false);
    }
  };

  // Jade Echo Stone resonance: crystalline twin-harmonic chime
  SoundEngine.prototype.playEchoResonate = function (normX, charge01) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var pan = (clamp(normX !== undefined ? normX : 0.5, 0, 1) - 0.5) * 1.1;
    var ch = clamp(charge01 || 0, 0, 1);
    var base = scale[clamp(9 + Math.round(ch * 3), 0, scale.length - 1)];

    [1, 2.0, 3.0].forEach(function (ratio, idx) {
      var osc = c.createOscillator();
      var env = c.createGain();
      var dur = (0.75 - idx * 0.18) + ch * 0.25;
      var vol = (idx === 0 ? 0.14 : idx === 1 ? 0.06 : 0.025);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now + idx * 0.012);
      env.gain.setValueAtTime(0.0001, now + idx * 0.012);
      env.gain.linearRampToValueAtTime(vol, now + idx * 0.012 + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.012 + dur);
      osc.connect(env);
      this._routeOutput(env, pan, true);
      osc.start(now + idx * 0.012);
      osc.stop(now + idx * 0.012 + dur + 0.03);
    }, this);
  };

  // Stone Lantern lit: warm rising pentatonic fifth glow
  SoundEngine.prototype.playLanternLit = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var notes = [scale[7], scale[10], scale[12]];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.065;
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.11, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(env);
      this._routeOutput(env, (i - 1) * 0.2, true);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  };

  // Ink Bamboo Gate dissolving open: deep gong + soft rising arpeggio
  SoundEngine.prototype.playGateOpen = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var notes = [scale[4], scale[7], scale[9], scale[12]];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.07;
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.095, t + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(env);
      this._routeOutput(env, (i - 1.5) * 0.18, true);
      osc.start(t);
      osc.stop(t + 1.0);
    }
  };

  // Bronze Pentatonic Chime (编钟) — ordered pure bell or muted dissonant reset
  SoundEngine.prototype.playChimeStrike = function (order, isCorrect, normX) {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var pan = (clamp(normX !== undefined ? normX : 0.5, 0, 1) - 0.5) * 1.1;

    if (isCorrect) {
      var idx = clamp(5 + ((order || 1) - 1) * 2, 0, scale.length - 1);
      var base = scale[idx];
      [1, 2.0, 2.98].forEach(function (ratio, i) {
        var osc = c.createOscillator();
        var env = c.createGain();
        var dur = i === 0 ? 1.1 : (i === 1 ? 0.65 : 0.35);
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(base * ratio, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.06 / i, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(env);
        this._routeOutput(env, pan, true);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }, this);
    } else {
      // Muted wooden-bronze dissonance for out-of-order reset
      [215, 232].forEach(function (freq) {
        var osc = c.createOscillator();
        var env = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.86, now + 0.24);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.09, now + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(env);
        this._routeOutput(env, pan, false);
        osc.start(now);
        osc.stop(now + 0.32);
      }, this);
    }
  };

  // Hidden Scroll Fragment collected: shimmering ascending pentatonic gliss
  SoundEngine.prototype.playFragmentCollect = function () {
    var c = this.ensure();
    if (!c || this.muted) return;
    var scale = SCALES[this.scaleMode] || SCALES.gong;
    var now = c.currentTime;
    var seq = [8, 10, 12, 14];
    for (var i = 0; i < seq.length; i++) {
      var t = now + i * 0.055;
      var osc = c.createOscillator();
      var env = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(scale[clamp(seq[i], 0, scale.length - 1)], t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.095, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(env);
      this._routeOutput(env, (i - 1.5) * 0.22, true);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  };

  InkRipple.SoundEngine = SoundEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SoundEngine: SoundEngine, PHRASES: PHRASES, WEATHER_PROFILES: WEATHER_PROFILES };
  }
})(typeof window !== 'undefined' ? window : globalThis);
