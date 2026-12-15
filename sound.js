// Original procedural Web Audio soundscape & synthesizer for a Shanghai night driving game.
// Zero external files, zero network calls, zero global event listeners.

const MASTER_GAIN = 0.42;
const RADIO_BPM = 94;
const STEP_SEC = 60 / RADIO_BPM / 2; // Eighth-note grid (~0.3191s)
const SWING_OFFSET = STEP_SEC * 0.11; // Subtle laid-back midnight city-pop pocket
const SCHEDULE_AHEAD_SEC = 0.28;
const SCHEDULER_INTERVAL_MS = 100;
const TOTAL_STEPS = 128; // 16 bars (2 evolving 8-bar phrases)

const UP_SHIFTS = [36, 72, 112, 148];
const DOWN_SHIFTS = [25, 58, 94, 128];
const GEAR_SLOPES = [135, 72, 46, 34, 28.5];

// 8-bar midnight neon jazz-pop progression (repeats across both 8-bar phrases)
// Keys: step index (0..63 within each 8-bar half) -> { chord: midi[], durSteps: number }
const CHORD_EVENTS = {
  0: { chord: [53, 57, 60, 64], dur: 8 }, // Dm9
  8: { chord: [53, 57, 58, 62], dur: 8 }, // Gm9
  16: { chord: [52, 55, 58, 62], dur: 8 }, // C9
  24: { chord: [52, 55, 57, 60], dur: 8 }, // Fmaj9
  32: { chord: [50, 53, 57, 60], dur: 8 }, // Bbmaj9
  40: { chord: [50, 55, 58, 62], dur: 4 }, // Em7b5
  44: { chord: [52, 55, 57, 61], dur: 4 }, // A7
  48: { chord: [53, 57, 60, 64], dur: 8 }, // Dm9
  56: { chord: [53, 57, 59, 64], dur: 4 }, // G13
  60: { chord: [55, 60, 62, 64], dur: 4 }, // A7sus4
};

// Cruising bass line per 8-bar cycle (step 0..63 -> [midi, durSteps, vel])
const BASS_EVENTS = {
  0: [38, 3, 0.85],
  3: [38, 2, 0.58],
  6: [50, 2, 0.52],
  8: [43, 3, 0.82],
  11: [43, 2, 0.55],
  14: [41, 2, 0.56],
  16: [36, 3, 0.85],
  19: [43, 2, 0.52],
  22: [36, 2, 0.6],
  24: [41, 3, 0.82],
  27: [41, 2, 0.52],
  30: [40, 2, 0.58],
  32: [46, 3, 0.8],
  35: [46, 2, 0.54],
  38: [41, 2, 0.58],
  40: [40, 3, 0.78],
  44: [45, 3, 0.82],
  47: [43, 1, 0.48],
  48: [38, 3, 0.85],
  51: [45, 2, 0.52],
  54: [38, 2, 0.58],
  56: [43, 3, 0.8],
  60: [45, 3, 0.82],
  63: [43, 1, 0.45],
};

// 16-bar melodic skyline motif (steps 0..127 -> [midi, durSteps, vel])
const MELODY_EVENTS = {
  // Phrase A (Bars 1-8): contemplative Bund midnight mood
  0: [69, 3, 0.62],
  3: [67, 2, 0.48],
  5: [65, 2, 0.52],
  7: [64, 2, 0.46],
  10: [62, 3, 0.56],
  13: [65, 2, 0.48],
  15: [69, 2, 0.55],
  17: [67, 3, 0.58],
  20: [64, 2, 0.46],
  22: [62, 2, 0.48],
  24: [60, 2, 0.5],
  26: [64, 2, 0.52],
  28: [67, 4, 0.6],
  32: [69, 3, 0.6],
  35: [67, 2, 0.48],
  37: [65, 3, 0.54],
  40: [67, 3, 0.54],
  44: [64, 2, 0.56],
  46: [67, 2, 0.5],
  48: [65, 4, 0.6],
  53: [64, 2, 0.46],
  55: [62, 2, 0.5],
  56: [64, 3, 0.54],
  60: [67, 2, 0.5],
  62: [69, 2, 0.46],

  // Phrase B (Bars 9-16): elevated expressway skyline lift
  64: [72, 3, 0.6],
  67: [69, 2, 0.5],
  69: [67, 2, 0.48],
  71: [69, 2, 0.52],
  74: [74, 3, 0.58],
  77: [72, 2, 0.5],
  79: [69, 2, 0.52],
  81: [70, 2, 0.54],
  83: [69, 2, 0.48],
  85: [67, 3, 0.52],
  88: [64, 2, 0.5],
  90: [67, 2, 0.52],
  92: [69, 2, 0.56],
  94: [72, 2, 0.56],
  96: [74, 3, 0.6],
  99: [72, 2, 0.52],
  101: [69, 3, 0.54],
  104: [70, 2, 0.54],
  106: [69, 2, 0.48],
  108: [67, 2, 0.52],
  110: [64, 2, 0.5],
  112: [69, 3, 0.58],
  115: [65, 2, 0.5],
  117: [64, 3, 0.48],
  120: [62, 3, 0.52],
  124: [64, 2, 0.48],
  126: [67, 2, 0.46],
};

// Soft neon shimmer chord-tone plucks during Phrase B (barStep 0..7)
const ARP_PATTERN = [0, -1, 2, 1, -1, 3, 2, -1];

const SFX_COOLDOWNS = {
  click: 0.025,
  cash: 0.06,
  mission: 0.18,
  door: 0.12,
  horn: 0.14,
  crash: 0.12,
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function getAudioContextCtor() {
  if (typeof globalThis === 'undefined') return null;
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

export class CitySound {
  constructor() {
    this._ctx = null;
    this._ready = false;
    this._muted = false;

    // Live driving & scene state
    this._speed = 0;
    this._lastSpeed = 0;
    this._driving = false;
    this._inside = false;
    this._gear = 0;
    this._load = 0;
    this._lastParamUpdate = -Infinity;
    this._lastAppliedKey = '';
    this._lastAppliedSpeed = -1;

    // Radio scheduler state
    this._step = 0;
    this._nextStepTime = 0;
    this._activeChord = CHORD_EVENTS[0].chord;
    this._schedulerTimer = null;

    // Per-key SFX debounce timestamps
    this._lastSfxTime = {
      click: -Infinity,
      cash: -Infinity,
      mission: -Infinity,
      door: -Infinity,
      horn: -Infinity,
      crash: -Infinity,
    };

    // Audio graph references (populated lazily on start())
    this._masterLimiter = null;
    this._masterMuteGain = null;
    this._radioBus = null;
    this._radioFilter = null;
    this._radioDelaySend = null;
    this._engineBus = null;
    this._engineFilter = null;
    this._engineSubOsc = null;
    this._engineSubGain = null;
    this._engineMainOsc = null;
    this._engineMainGain = null;
    this._engineHarmOsc = null;
    this._engineHarmGain = null;
    this._engineIdleLfo = null;
    this._engineIdleDepth = null;
    this._roadFilter = null;
    this._roadGain = null;
    this._ambienceBus = null;
    this._ambienceFilter = null;
    this._sfxBus = null;
    this._whiteNoise = null;
    this._warmNoise = null;
  }

  /**
   * Initialize or resume Web Audio inside a user gesture handler.
   * Safe to call repeatedly; degrades silently when Web Audio is disabled.
   */
  start() {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return false;

    try {
      let justCreated = false;
      if (!this._ctx || this._ctx.state === 'closed') {
        this._resetGraphRefs();
        this._ctx = new AudioCtx();
        this._initGraph();
        justCreated = true;
      }

      const now = this._now();
      this._applyMuteGain(now, justCreated);
      this._applyDriveState(justCreated);

      if (this._ctx.state === 'suspended' && typeof this._ctx.resume === 'function') {
        const promise = this._ctx.resume();
        if (promise && typeof promise.then === 'function') {
          promise
            .then(() => {
              if (!this._isReady()) return;
              const t = this._now();
              this._nextStepTime = Math.max(this._nextStepTime, t + 0.05);
              this._applyMuteGain(t, true);
              this._applyDriveState(true);
              this._scheduleRadio();
            })
            .catch(() => {});
        }
      }

      this._startScheduler();
      this._scheduleRadio();
      return true;
    } catch {
      this._cleanupFailedInit();
      return false;
    }
  }

  /**
   * Per-frame audio state update.
   * @param {number} speed 0..180 km/h
   * @param {boolean} driving whether player is driving a vehicle
   * @param {boolean} inside whether listener/player is inside an enclosed space or cabin
   */
  update(speed, driving, inside) {
    const nextSpeed = Number.isFinite(speed) ? clamp(speed, 0, 180) : 0;
    const nextDriving = Boolean(driving);
    const nextInside = Boolean(inside);

    const delta = nextSpeed - this._lastSpeed;
    this._lastSpeed = nextSpeed;
    this._speed = nextSpeed;
    this._driving = nextDriving;
    this._inside = nextInside;

    const targetLoad = nextDriving ? clamp(delta * 2.2, -0.5, 1) : 0;
    this._load += (targetLoad - this._load) * 0.16;

    if (!this._isReady()) return;

    this._applyDriveState(false);
    this._scheduleRadio();
  }

  /**
   * Play a synthesized event sound effect.
   * Supported keys: 'click', 'cash', 'mission', 'door', 'horn', 'crash'.
   * @param {string} key
   */
  play(key) {
    if (typeof key !== 'string') return;
    if (this._muted || !this._isReady() || this._ctx.state !== 'running') return;

    const name = key.trim().toLowerCase();
    const cooldown = SFX_COOLDOWNS[name];
    if (cooldown === undefined) return;

    const now = this._now();
    if (now - this._lastSfxTime[name] < cooldown) return;
    this._lastSfxTime[name] = now;

    try {
      switch (name) {
        case 'click':
          this._playClick(now);
          break;
        case 'cash':
          this._playCash(now);
          break;
        case 'mission':
          this._playMission(now);
          break;
        case 'door':
          this._playDoor(now);
          break;
        case 'horn':
          this._playHorn(now);
          break;
        case 'crash':
          this._playCrash(now);
          break;
        default:
          break;
      }
    } catch {
      // Ignore transient Web Audio scheduling errors safely.
    }
  }

  /**
   * Toggle global mute state cleanly without clicks.
   * @param {boolean} muted
   */
  mute(muted) {
    this._muted = Boolean(muted);
    if (!this._isReady()) return;

    const now = this._now();
    this._applyMuteGain(now, false);
    if (!this._muted && this._ctx.state === 'running') {
      this._nextStepTime = Math.max(this._nextStepTime, now + 0.04);
      this._scheduleRadio();
    }
  }

  // ---------------------------------------------------------------------------
  // Internal Audio Graph Setup
  // ---------------------------------------------------------------------------

  _now() {
    return this._ctx && Number.isFinite(this._ctx.currentTime) ? this._ctx.currentTime : 0;
  }

  _isReady() {
    return Boolean(this._ctx && this._ready && this._ctx.state !== 'closed');
  }

  _resetGraphRefs() {
    this._ready = false;
    this._masterLimiter = null;
    this._masterMuteGain = null;
    this._radioBus = null;
    this._radioFilter = null;
    this._radioDelaySend = null;
    this._engineBus = null;
    this._engineFilter = null;
    this._engineSubOsc = null;
    this._engineSubGain = null;
    this._engineMainOsc = null;
    this._engineMainGain = null;
    this._engineHarmOsc = null;
    this._engineHarmGain = null;
    this._engineIdleLfo = null;
    this._engineIdleDepth = null;
    this._roadFilter = null;
    this._roadGain = null;
    this._ambienceBus = null;
    this._ambienceFilter = null;
    this._sfxBus = null;
    this._whiteNoise = null;
    this._warmNoise = null;
  }

  _cleanupFailedInit() {
    if (this._schedulerTimer !== null) {
      clearInterval(this._schedulerTimer);
      this._schedulerTimer = null;
    }
    this._ctx = null;
    this._resetGraphRefs();
  }

  _initGraph() {
    const ctx = this._ctx;
    const now = this._now();

    // Master soft limiter + mute stage
    this._masterMuteGain = ctx.createGain();
    this._masterMuteGain.gain.setValueAtTime(this._muted ? 0 : MASTER_GAIN, now);
    this._masterMuteGain.connect(ctx.destination);

    if (typeof ctx.createDynamicsCompressor === 'function') {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, now);
      comp.knee.setValueAtTime(18, now);
      comp.ratio.setValueAtTime(4, now);
      comp.attack.setValueAtTime(0.008, now);
      comp.release.setValueAtTime(0.18, now);
      comp.connect(this._masterMuteGain);
      this._masterLimiter = comp;
    } else {
      const fallback = ctx.createGain();
      fallback.gain.setValueAtTime(1, now);
      fallback.connect(this._masterMuteGain);
      this._masterLimiter = fallback;
    }

    // Shared procedural noise buffers
    this._whiteNoise = this._createWhiteNoiseBuffer(ctx, 1.5);
    this._warmNoise = this._createSeamlessWarmNoiseBuffer(ctx, 3.0);

    // 1. Night City Radio Bus + warm tape-style echo send
    this._radioFilter = ctx.createBiquadFilter();
    this._radioFilter.type = 'lowpass';
    this._radioFilter.frequency.setValueAtTime(3400, now);
    this._radioFilter.Q.setValueAtTime(0.6, now);

    this._radioBus = ctx.createGain();
    this._radioBus.gain.setValueAtTime(0.22, now);
    this._radioBus.connect(this._radioFilter);
    this._radioFilter.connect(this._masterLimiter);

    this._radioDelaySend = ctx.createGain();
    this._radioDelaySend.gain.setValueAtTime(0.32, now);
    if (typeof ctx.createDelay === 'function') {
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(STEP_SEC * 1.5, now); // Dotted eighth-note glow
      const delayTone = ctx.createBiquadFilter();
      delayTone.type = 'lowpass';
      delayTone.frequency.setValueAtTime(1450, now);
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.26, now);

      this._radioDelaySend.connect(delay);
      delay.connect(delayTone);
      delayTone.connect(this._radioBus);
      delayTone.connect(delayFeedback);
      delayFeedback.connect(delay);
    } else {
      this._radioDelaySend.connect(this._radioBus);
    }

    // 2. Speed-Responsive Vehicle Engine + Road/Wind Bus
    this._engineFilter = ctx.createBiquadFilter();
    this._engineFilter.type = 'lowpass';
    this._engineFilter.frequency.setValueAtTime(320, now);
    this._engineFilter.Q.setValueAtTime(1.1, now);

    this._engineBus = ctx.createGain();
    this._engineBus.gain.setValueAtTime(0, now);
    this._engineBus.connect(this._engineFilter);
    this._engineFilter.connect(this._masterLimiter);

    this._engineSubOsc = ctx.createOscillator();
    this._engineSubOsc.type = 'triangle';
    this._engineSubOsc.frequency.setValueAtTime(36, now);
    this._engineSubGain = ctx.createGain();
    this._engineSubGain.gain.setValueAtTime(0.28, now);
    this._engineSubOsc.connect(this._engineSubGain);
    this._engineSubGain.connect(this._engineBus);

    this._engineMainOsc = ctx.createOscillator();
    this._engineMainOsc.type = 'sawtooth';
    this._engineMainOsc.frequency.setValueAtTime(72, now);
    this._engineMainGain = ctx.createGain();
    this._engineMainGain.gain.setValueAtTime(0.15, now);

    if (typeof ctx.createWaveShaper === 'function') {
      const shaper = ctx.createWaveShaper();
      shaper.curve = this._createSoftDriveCurve(1.45);
      shaper.oversample = '2x';
      this._engineMainOsc.connect(shaper);
      shaper.connect(this._engineMainGain);
    } else {
      this._engineMainOsc.connect(this._engineMainGain);
    }
    this._engineMainGain.connect(this._engineBus);

    this._engineHarmOsc = ctx.createOscillator();
    this._engineHarmOsc.type = 'sawtooth';
    this._engineHarmOsc.frequency.setValueAtTime(54.1, now);
    this._engineHarmGain = ctx.createGain();
    this._engineHarmGain.gain.setValueAtTime(0.06, now);
    this._engineHarmOsc.connect(this._engineHarmGain);
    this._engineHarmGain.connect(this._engineBus);

    // Subtle idle engine vibration LFO (modulated inside engineBus, silent when not driving)
    this._engineIdleLfo = ctx.createOscillator();
    this._engineIdleLfo.type = 'sine';
    this._engineIdleLfo.frequency.setValueAtTime(11.5, now);
    this._engineIdleDepth = ctx.createGain();
    this._engineIdleDepth.gain.setValueAtTime(0.025, now);
    this._engineIdleLfo.connect(this._engineIdleDepth);
    this._engineIdleDepth.connect(this._engineSubGain.gain);

    // Continuous looping tire/wind layer
    const roadSrc = ctx.createBufferSource();
    roadSrc.buffer = this._warmNoise;
    roadSrc.loop = true;
    this._roadFilter = ctx.createBiquadFilter();
    this._roadFilter.type = 'bandpass';
    this._roadFilter.frequency.setValueAtTime(420, now);
    this._roadFilter.Q.setValueAtTime(0.75, now);
    this._roadGain = ctx.createGain();
    this._roadGain.gain.setValueAtTime(0, now);
    roadSrc.connect(this._roadFilter);
    this._roadFilter.connect(this._roadGain);
    this._roadGain.connect(this._engineBus);

    this._engineSubOsc.start(now);
    this._engineMainOsc.start(now);
    this._engineHarmOsc.start(now);
    this._engineIdleLfo.start(now);
    roadSrc.start(now);

    // 3. Subtle Distant Shanghai Night City Air Ambience
    this._ambienceFilter = ctx.createBiquadFilter();
    this._ambienceFilter.type = 'lowpass';
    this._ambienceFilter.frequency.setValueAtTime(480, now);
    this._ambienceFilter.Q.setValueAtTime(0.5, now);

    this._ambienceBus = ctx.createGain();
    this._ambienceBus.gain.setValueAtTime(0.028, now);
    this._ambienceBus.connect(this._ambienceFilter);
    this._ambienceFilter.connect(this._masterLimiter);

    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this._warmNoise;
    airSrc.loop = true;
    airSrc.connect(this._ambienceBus);
    airSrc.start(now);

    // 4. Event SFX Bus
    this._sfxBus = ctx.createGain();
    this._sfxBus.gain.setValueAtTime(0.58, now);
    this._sfxBus.connect(this._masterLimiter);

    this._nextStepTime = now + 0.06;
    this._lastParamUpdate = -Infinity;
    this._lastAppliedKey = '';
    this._lastAppliedSpeed = -1;
    this._ready = true;
  }

  _createWhiteNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createSeamlessWarmNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(256, Math.floor(sampleRate * durationSec));
    const fade = Math.min(Math.floor(sampleRate * 0.08), Math.floor(length / 4));
    const raw = new Float32Array(length + fade);

    // Paul Kellet pink-tinted warm noise
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    // Cosine crossfade loop splice for click-free looping
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      if (i < fade) {
        const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
        out[i] = raw[i] * w + raw[length + i] * (1 - w);
      } else {
        out[i] = raw[i];
      }
    }
    return buffer;
  }

  _createSoftDriveCurve(amount) {
    const samples = 256;
    const curve = new Float32Array(samples);
    const norm = Math.tanh(amount);
    for (let i = 0; i < samples; i += 1) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * amount) / norm;
    }
    return curve;
  }

  _setTarget(param, value, now, tau) {
    if (!param || !Number.isFinite(value)) return;
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(value, now, tau);
    } else {
      param.value = value;
    }
  }

  _applyMuteGain(now, immediate) {
    if (!this._masterMuteGain) return;
    const target = this._muted ? 0 : MASTER_GAIN;
    if (immediate && typeof this._masterMuteGain.gain.setValueAtTime === 'function') {
      this._masterMuteGain.gain.setValueAtTime(target, now);
    } else {
      this._setTarget(this._masterMuteGain.gain, target, now, 0.028);
    }
  }

  // ---------------------------------------------------------------------------
  // Continuous Engine, Road, Ambience & Radio Mix Modulation
  // ---------------------------------------------------------------------------

  _applyDriveState(force) {
    const now = this._now();
    const stateKey = `${this._driving ? 1 : 0}:${this._inside ? 1 : 0}`;
    const stateChanged = stateKey !== this._lastAppliedKey;
    const speedJumped = Math.abs(this._speed - this._lastAppliedSpeed) >= 6;

    // Throttle smooth per-frame AudioParam updates to ~35 Hz unless state flipped or speed jumped
    if (!force && !stateChanged && !speedJumped && now - this._lastParamUpdate < 0.028) {
      return;
    }
    this._lastParamUpdate = now;
    this._lastAppliedKey = stateKey;
    this._lastAppliedSpeed = this._speed;

    const s = this._speed;
    const speedNorm = s / 180;
    const driving = this._driving;
    const inside = this._inside;

    // 5-speed automatic transmission with hysteresis
    let shifted = false;
    if (!driving) {
      this._gear = 0;
    } else {
      while (this._gear < 4 && s >= UP_SHIFTS[this._gear]) {
        this._gear += 1;
        shifted = true;
      }
      while (this._gear > 0 && s <= DOWN_SHIFTS[this._gear - 1]) {
        this._gear -= 1;
        shifted = true;
      }
    }

    const rpm = driving ? clamp(750 + s * GEAR_SLOPES[this._gear], 750, 6200) : 750;
    const rpmNorm = (rpm - 750) / (6200 - 750);
    const loadPos = Math.max(0, this._load);

    // Engine harmonic pitch & tone
    const baseHz = 34 + rpmNorm * 108;
    const pitchTau = shifted ? 0.11 : 0.055;
    this._setTarget(this._engineSubOsc.frequency, baseHz, now, pitchTau);
    this._setTarget(this._engineMainOsc.frequency, baseHz * 2.0, now, pitchTau);
    this._setTarget(this._engineHarmOsc.frequency, baseHz * 1.503, now, pitchTau);

    const idleFactor = driving ? clamp(1 - speedNorm * 4.5, 0, 1) : 0;
    this._setTarget(this._engineIdleLfo.frequency, 10.5 + rpmNorm * 8, now, 0.08);
    this._setTarget(this._engineIdleDepth.gain, idleFactor * 0.032, now, 0.08);

    const engineGain = driving
      ? (0.155 + rpmNorm * 0.125 + speedNorm * 0.065 + loadPos * 0.035) * (inside ? 0.86 : 1.0)
      : 0;
    const engineCutoff = inside
      ? 185 + rpmNorm * 660 + loadPos * 150
      : 270 + rpmNorm * 1380 + loadPos * 290;

    this._setTarget(this._engineBus.gain, engineGain, now, driving ? 0.08 : 0.11);
    this._setTarget(this._engineFilter.frequency, engineCutoff, now, 0.07);
    this._setTarget(this._engineMainGain.gain, 0.13 + rpmNorm * 0.08 + loadPos * 0.04, now, 0.07);
    this._setTarget(this._engineHarmGain.gain, 0.045 + rpmNorm * 0.055, now, 0.07);

    // Road / tire & night airflow layer
    const roadGain = driving
      ? Math.pow(speedNorm, 1.25) * (inside ? 0.08 : 0.165)
      : 0;
    const roadFreq = inside
      ? 230 + speedNorm * 520
      : 400 + speedNorm * 1550;
    this._setTarget(this._roadGain.gain, roadGain, now, 0.09);
    this._setTarget(this._roadFilter.frequency, roadFreq, now, 0.09);

    // Subtle Shanghai night air ambience
    const ambGain = inside ? (driving ? 0.01 : 0.014) : (driving ? 0.02 : 0.032);
    const ambFreq = inside ? 270 : 540;
    this._setTarget(this._ambienceBus.gain, ambGain, now, 0.18);
    this._setTarget(this._ambienceFilter.frequency, ambFreq, now, 0.18);

    // Night radio acoustic framing across (driving, inside)
    let radioGain = 0.22;
    let radioCutoff = 3400;
    if (driving && !inside) {
      radioGain = 0.30;
      radioCutoff = 5600;
    } else if (driving && inside) {
      radioGain = 0.285;
      radioCutoff = 4000;
    } else if (!driving && inside) {
      radioGain = 0.20;
      radioCutoff = 1750;
    }
    this._setTarget(this._radioBus.gain, radioGain, now, 0.16);
    this._setTarget(this._radioFilter.frequency, radioCutoff, now, 0.16);
  }

  // ---------------------------------------------------------------------------
  // Original Nocturnal Shanghai City Radio Loop Scheduler
  // ---------------------------------------------------------------------------

  _startScheduler() {
    if (this._schedulerTimer !== null) return;
    const timer = setInterval(() => {
      this._scheduleRadio();
    }, SCHEDULER_INTERVAL_MS);
    if (timer && typeof timer.unref === 'function') {
      timer.unref();
    }
    this._schedulerTimer = timer;
  }

  _scheduleRadio() {
    if (this._muted || !this._isReady() || this._ctx.state !== 'running') return;

    const now = this._now();
    // Prevent note burst after tab switch or pause
    if (this._nextStepTime < now - 0.18) {
      this._nextStepTime = now + 0.04;
    }

    let safetyCount = 0;
    while (this._nextStepTime < now + SCHEDULE_AHEAD_SEC && safetyCount < 12) {
      const step = this._step;
      const swing = (step & 1) === 1 ? SWING_OFFSET : 0;
      const time = Math.max(now + 0.005, this._nextStepTime + swing);

      this._triggerRadioStep(step, time);

      this._nextStepTime += STEP_SEC;
      this._step = (this._step + 1) % TOTAL_STEPS;
      safetyCount += 1;
    }
  }

  _triggerRadioStep(step, time) {
    const halfStep = step % 64;
    const barStep = step % 8;
    const inPhraseB = step >= 64;

    // 1. Lush nocturnal synth pad chords
    const chordEv = CHORD_EVENTS[halfStep];
    if (chordEv) {
      this._activeChord = chordEv.chord;
      this._playPadChord(chordEv.chord, time, chordEv.dur * STEP_SEC);
    }

    // 2. Smooth cruising bass
    const bassEv = BASS_EVENTS[halfStep];
    if (bassEv) {
      this._playBassNote(bassEv[0], time, bassEv[1] * STEP_SEC, bassEv[2]);
    }

    // 3. Dreamy FM Rhodes / neon skyline lead
    const melEv = MELODY_EVENTS[step];
    if (melEv) {
      this._playLeadNote(melEv[0], time, melEv[1] * STEP_SEC, melEv[2]);
    }

    // 4. Delicate neon off-beat shimmer arp in Phrase B
    if (inPhraseB) {
      const idx = ARP_PATTERN[barStep];
      if (idx >= 0 && this._activeChord && this._activeChord[idx] !== undefined) {
        this._playArpSparkle(this._activeChord[idx] + 12, time, STEP_SEC * 1.15);
      }
    }

    // 5. Soft lounge midnight drums
    if (barStep === 0 || (barStep === 5 && (halfStep % 16) < 8)) {
      this._playSoftKick(time, barStep === 0 ? 1.0 : 0.65);
    }
    if (barStep === 2 || barStep === 6) {
      this._playSoftRim(time, barStep === 6 ? 0.92 : 0.78);
    }
    if (barStep % 2 === 1 || inPhraseB) {
      const accent = barStep % 2 === 1 ? 0.65 : 0.35;
      this._playSoftHat(time, accent);
    }
  }

  _playPadChord(notes, time, dur) {
    const ctx = this._ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, time);
    filter.frequency.linearRampToValueAtTime(1250, time + dur * 0.38);
    filter.frequency.exponentialRampToValueAtTime(520, time + dur + 0.35);
    filter.Q.setValueAtTime(0.7, time);

    const env = ctx.createGain();
    const peak = 0.088 / Math.max(1, notes.length * 0.42);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.14);
    env.gain.linearRampToValueAtTime(peak * 0.85, time + Math.max(0.18, dur - 0.18));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.42);

    filter.connect(env);
    env.connect(this._radioBus);

    const end = time + dur + 0.46;
    for (let i = 0; i < notes.length; i += 1) {
      const freq = midiToFreq(notes[i]);
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((i % 2 === 0 ? -3.5 : 3.5), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(end);
    }
  }

  _playBassNote(midi, time, dur, vel) {
    const ctx = this._ctx;
    const freq = midiToFreq(midi);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + dur);
    filter.Q.setValueAtTime(1.1, time);

    const env = ctx.createGain();
    const peak = 0.16 * vel;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.018);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.45), time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.07);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq, time);

    const body = ctx.createOscillator();
    body.type = 'sawtooth';
    body.frequency.setValueAtTime(freq, time);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.32, time);

    sub.connect(filter);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(env);
    env.connect(this._radioBus);

    const end = time + dur + 0.1;
    sub.start(time);
    body.start(time);
    sub.stop(end);
    body.stop(end);
  }

  _playLeadNote(midi, time, dur, vel) {
    const ctx = this._ctx;
    const freq = midiToFreq(midi);

    // Warm electric-piano / FM Rhodes bell voice
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, time);

    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, time);

    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(freq * 0.55 * vel, time);
    modGain.gain.exponentialRampToValueAtTime(0.5, time + Math.min(0.28, dur));

    const env = ctx.createGain();
    const peak = 0.105 * vel;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.014);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.35), time + dur * 0.8);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.24);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(this._radioBus);
    env.connect(this._radioDelaySend);

    const end = time + dur + 0.28;
    carrier.start(time);
    mod.start(time);
    carrier.stop(end);
    mod.stop(end);
  }

  _playArpSparkle(midi, time, dur) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.032, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(env);
    env.connect(this._radioDelaySend);

    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  _playSoftKick(time, vel) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.16 * vel, time + 0.007);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);

    osc.connect(env);
    env.connect(this._radioBus);

    osc.start(time);
    osc.stop(time + 0.22);
  }

  _playSoftRim(time, vel) {
    const ctx = this._ctx;
    // Soft brush noise
    const noise = ctx.createBufferSource();
    noise.buffer = this._whiteNoise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, time);
    bp.Q.setValueAtTime(1.4, time);

    const nEnv = ctx.createGain();
    nEnv.gain.setValueAtTime(0.0001, time);
    nEnv.gain.linearRampToValueAtTime(0.055 * vel, time + 0.004);
    nEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    noise.connect(bp);
    bp.connect(nEnv);
    nEnv.connect(this._radioBus);
    noise.start(time);
    noise.stop(time + 0.1);

    // Subtle warm wood-rim click
    const rim = ctx.createOscillator();
    rim.type = 'triangle';
    rim.frequency.setValueAtTime(340, time);
    rim.frequency.exponentialRampToValueAtTime(190, time + 0.035);
    const rEnv = ctx.createGain();
    rEnv.gain.setValueAtTime(0.0001, time);
    rEnv.gain.linearRampToValueAtTime(0.045 * vel, time + 0.003);
    rEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.048);

    rim.connect(rEnv);
    rEnv.connect(this._radioBus);
    rim.start(time);
    rim.stop(time + 0.06);
  }

  _playSoftHat(time, vel) {
    const ctx = this._ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this._whiteNoise;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.024 * vel, time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    noise.connect(hp);
    hp.connect(env);
    env.connect(this._radioBus);

    noise.start(time);
    noise.stop(time + 0.055);
  }

  // ---------------------------------------------------------------------------
  // Event Sound Effects (click, cash, mission, door, horn, crash)
  // ---------------------------------------------------------------------------

  _playClick(now) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.024);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

    osc.connect(env);
    env.connect(this._sfxBus);
    osc.start(now);
    osc.stop(now + 0.042);

    // Crisp micro tactile transient
    const tick = ctx.createBufferSource();
    tick.buffer = this._whiteNoise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2900, now);
    bp.Q.setValueAtTime(2.0, now);
    const tEnv = ctx.createGain();
    tEnv.gain.setValueAtTime(0.0001, now);
    tEnv.gain.linearRampToValueAtTime(0.1, now + 0.002);
    tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

    tick.connect(bp);
    bp.connect(tEnv);
    tEnv.connect(this._sfxBus);
    tick.start(now);
    tick.stop(now + 0.02);
  }

  _playCash(now) {
    const ctx = this._ctx;
    // Harmonized with Dm9/Fmaj9: A5 -> D6 + subtle A6 sparkle
    const notes = [
      { freq: 880, offset: 0, dur: 0.22, peak: 0.24 },
      { freq: 1174.66, offset: 0.068, dur: 0.34, peak: 0.28 },
      { freq: 1760, offset: 0.072, dur: 0.24, peak: 0.08 },
    ];

    for (let i = 0; i < notes.length; i += 1) {
      const n = notes[i];
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(n.freq, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(n.peak, t + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

      osc.connect(env);
      env.connect(this._sfxBus);
      osc.start(t);
      osc.stop(t + n.dur + 0.03);
    }

    // Brief coin shimmer click
    const shimmer = ctx.createBufferSource();
    shimmer.buffer = this._whiteNoise;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5200, now);
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.0001, now);
    sEnv.gain.linearRampToValueAtTime(0.08, now + 0.004);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    shimmer.connect(hp);
    hp.connect(sEnv);
    sEnv.connect(this._sfxBus);
    shimmer.start(now);
    shimmer.stop(now + 0.045);
  }

  _playMission(now) {
    const ctx = this._ctx;
    // Atmospheric neo-noir ascending Dm9 arpeggio swell (D4 -> A4 -> C5 -> E5)
    const tones = [293.66, 440.0, 523.25, 659.25];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.linearRampToValueAtTime(2900, now + 0.28);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.95);
    filter.Q.setValueAtTime(0.9, now);
    filter.connect(this._sfxBus);

    for (let i = 0; i < tones.length; i += 1) {
      const t = now + i * 0.072;
      const dur = 0.62 - i * 0.04;
      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(tones[i], t);

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(tones[i], t);
      oscB.detune.setValueAtTime(5, t);
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.26, t);

      const env = ctx.createGain();
      const peak = i === tones.length - 1 ? 0.22 : 0.16;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.022);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      oscA.connect(env);
      oscB.connect(bGain);
      bGain.connect(env);
      env.connect(filter);

      oscA.start(t);
      oscB.start(t);
      oscA.stop(t + dur + 0.05);
      oscB.stop(t + dur + 0.05);
    }
  }

  _playDoor(now) {
    const ctx = this._ctx;

    // 1. Metallic latch click
    const latch = ctx.createBufferSource();
    latch.buffer = this._whiteNoise;
    const latchFilter = ctx.createBiquadFilter();
    latchFilter.type = 'bandpass';
    latchFilter.frequency.setValueAtTime(1950, now);
    latchFilter.Q.setValueAtTime(2.2, now);
    const latchEnv = ctx.createGain();
    latchEnv.gain.setValueAtTime(0.0001, now);
    latchEnv.gain.linearRampToValueAtTime(0.18, now + 0.003);
    latchEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    latch.connect(latchFilter);
    latchFilter.connect(latchEnv);
    latchEnv.connect(this._sfxBus);
    latch.start(now);
    latch.stop(now + 0.03);

    // 2. Heavy solid sedan door seal thud
    const thudStart = now + 0.026;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, thudStart);
    sub.frequency.exponentialRampToValueAtTime(42, thudStart + 0.095);

    const subEnv = ctx.createGain();
    subEnv.gain.setValueAtTime(0.0001, thudStart);
    subEnv.gain.linearRampToValueAtTime(0.42, thudStart + 0.008);
    subEnv.gain.exponentialRampToValueAtTime(0.0001, thudStart + 0.14);

    sub.connect(subEnv);
    subEnv.connect(this._sfxBus);
    sub.start(thudStart);
    sub.stop(thudStart + 0.16);

    const seal = ctx.createBufferSource();
    seal.buffer = this._warmNoise;
    const sealFilter = ctx.createBiquadFilter();
    sealFilter.type = 'lowpass';
    sealFilter.frequency.setValueAtTime(290, thudStart);
    const sealEnv = ctx.createGain();
    sealEnv.gain.setValueAtTime(0.0001, thudStart);
    sealEnv.gain.linearRampToValueAtTime(0.32, thudStart + 0.008);
    sealEnv.gain.exponentialRampToValueAtTime(0.0001, thudStart + 0.11);

    seal.connect(sealFilter);
    sealFilter.connect(sealEnv);
    sealEnv.connect(this._sfxBus);
    seal.start(thudStart);
    seal.stop(thudStart + 0.13);
  }

  _playHorn(now) {
    const ctx = this._ctx;
    // Dual-tone urban sedan horn (major third: ~398 Hz & ~501 Hz)
    const dur = 0.34;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1180, now);
    filter.Q.setValueAtTime(0.95, now);

    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = 'lowpass';
    bodyLp.frequency.setValueAtTime(2200, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.018);
    env.gain.linearRampToValueAtTime(0.26, now + dur - 0.075);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filter.connect(bodyLp);
    bodyLp.connect(env);
    env.connect(this._sfxBus);

    const freqs = [398, 501];
    for (let i = 0; i < freqs.length; i += 1) {
      const f = freqs[i];
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.985, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.02);
      osc.frequency.setValueAtTime(f, now + dur - 0.07);
      osc.frequency.linearRampToValueAtTime(f * 0.982, now + dur);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    // Warm lower resonance
    const low = ctx.createOscillator();
    low.type = 'triangle';
    low.frequency.setValueAtTime(199, now);
    const lowGain = ctx.createGain();
    lowGain.gain.setValueAtTime(0.18, now);
    low.connect(lowGain);
    lowGain.connect(env);
    low.start(now);
    low.stop(now + dur + 0.03);
  }

  _playCrash(now) {
    const ctx = this._ctx;

    // 1. Deep chassis impact punch
    const impact = ctx.createOscillator();
    impact.type = 'triangle';
    impact.frequency.setValueAtTime(118, now);
    impact.frequency.exponentialRampToValueAtTime(28, now + 0.19);
    const iEnv = ctx.createGain();
    iEnv.gain.setValueAtTime(0.0001, now);
    iEnv.gain.linearRampToValueAtTime(0.52, now + 0.006);
    iEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    impact.connect(iEnv);
    iEnv.connect(this._sfxBus);
    impact.start(now);
    impact.stop(now + 0.31);

    // 2. Low-mid metal crumple & road scrape
    const crunch = ctx.createBufferSource();
    crunch.buffer = this._whiteNoise;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'lowpass';
    cFilter.frequency.setValueAtTime(1850, now);
    cFilter.frequency.exponentialRampToValueAtTime(220, now + 0.36);
    cFilter.Q.setValueAtTime(1.2, now);

    const cEnv = ctx.createGain();
    cEnv.gain.setValueAtTime(0.0001, now);
    cEnv.gain.linearRampToValueAtTime(0.42, now + 0.008);
    cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    crunch.connect(cFilter);
    cFilter.connect(cEnv);
    cEnv.connect(this._sfxBus);
    crunch.start(now);
    crunch.stop(now + 0.45);

    // 3. High debris / glass scatter crackle
    const debris = ctx.createBufferSource();
    debris.buffer = this._whiteNoise;
    const dFilter = ctx.createBiquadFilter();
    dFilter.type = 'bandpass';
    dFilter.frequency.setValueAtTime(3400, now + 0.02);
    dFilter.Q.setValueAtTime(1.1, now + 0.02);
    const dEnv = ctx.createGain();
    dEnv.gain.setValueAtTime(0.0001, now + 0.015);
    dEnv.gain.linearRampToValueAtTime(0.17, now + 0.032);
    dEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    debris.connect(dFilter);
    dFilter.connect(dEnv);
    dEnv.connect(this._sfxBus);
    debris.start(now + 0.015);
    debris.stop(now + 0.27);

    // 4. Short inharmonic metallic panel pings
    const pings = [1380, 2140, 3090];
    for (let i = 0; i < pings.length; i += 1) {
      const t = now + 0.012 + i * 0.022;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pings[i], t);
      osc.frequency.exponentialRampToValueAtTime(pings[i] * 0.84, t + 0.11);

      const pEnv = ctx.createGain();
      pEnv.gain.setValueAtTime(0.0001, t);
      pEnv.gain.linearRampToValueAtTime(0.085, t + 0.004);
      pEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

      osc.connect(pEnv);
      pEnv.connect(this._sfxBus);
      osc.start(t);
      osc.stop(t + 0.14);
    }
  }
}

export default CitySound;
