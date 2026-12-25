/**
 * Web Audio API Sound Engine — zero external audio file dependencies.
 * Features 6 COMPLETELY DISTINCT engine, turbo boost, and horn sound profiles:
 *  - jeep  (Desert Viper):  Throaty off-road 4x4 rumble + dual-tone jeep horn
 *  - car   (Solaris GT):    Crisp high-revving twin-turbo GT purr + Euro horn
 *  - truck (Iron Colossus): Deep booming monster V8 thunder + air horn
 *  - f1    (Valkyrie F1):   Screaming high-RPM Formula whine + pit-lane beep
 *  - cyber (Phantom X):     Futuristic electric dual-motor turbine + synth chime
 *  - buggy (Sand Reaper):   Raw choppy V8 sand-rail bark + playful rally double-beep
 */

const SOUND_PROFILES = {
  jeep: {
    osc1Type: 'sawtooth',
    osc2Type: 'triangle',
    baseFreq: 52,
    freqSpan: 112,
    osc2Mult: 1.98,
    osc2Gain: 0.45,
    filterType: 'lowpass',
    filterBase: 200,
    filterSpan: 600,
    filterQ: 2.0,
    boostFreqBase: 520,
    boostFreqSpan: 900,
    boostQ: 0.85,
    boostVol: 0.16,
    gainBase: 0.045,
    gainSpan: 0.095,
    horn: { freqs: [392.0, 493.88], wave: 'sawtooth', filter: 1400, dur: 0.25, double: false },
  },
  car: {
    osc1Type: 'sawtooth',
    osc2Type: 'sawtooth',
    baseFreq: 78,
    freqSpan: 195,
    osc2Mult: 2.015,
    osc2Gain: 0.36,
    filterType: 'lowpass',
    filterBase: 320,
    filterSpan: 1150,
    filterQ: 2.6,
    boostFreqBase: 760,
    boostFreqSpan: 1450,
    boostQ: 1.15,
    boostVol: 0.18,
    gainBase: 0.04,
    gainSpan: 0.09,
    horn: { freqs: [349.23, 440.0], wave: 'sawtooth', filter: 1900, dur: 0.22, double: false },
  },
  truck: {
    osc1Type: 'sawtooth',
    osc2Type: 'square',
    baseFreq: 34,
    freqSpan: 68,
    osc2Mult: 2.0,
    osc2Gain: 0.32,
    filterType: 'lowpass',
    filterBase: 145,
    filterSpan: 420,
    filterQ: 2.4,
    boostFreqBase: 310,
    boostFreqSpan: 520,
    boostQ: 0.7,
    boostVol: 0.22,
    gainBase: 0.065,
    gainSpan: 0.115,
    horn: { freqs: [110.0, 138.59], wave: 'sawtooth', filter: 780, dur: 0.46, double: false },
  },
  f1: {
    osc1Type: 'sawtooth',
    osc2Type: 'triangle',
    baseFreq: 142,
    freqSpan: 390,
    osc2Mult: 2.0,
    osc2Gain: 0.55,
    filterType: 'lowpass',
    filterBase: 620,
    filterSpan: 2200,
    filterQ: 3.4,
    boostFreqBase: 1200,
    boostFreqSpan: 2100,
    boostQ: 1.8,
    boostVol: 0.19,
    gainBase: 0.036,
    gainSpan: 0.085,
    horn: { freqs: [880.0, 1174.66], wave: 'triangle', filter: 3200, dur: 0.12, double: true },
  },
  cyber: {
    osc1Type: 'sine',
    osc2Type: 'triangle',
    baseFreq: 96,
    freqSpan: 240,
    osc2Mult: 2.5,
    osc2Gain: 0.28,
    filterType: 'lowpass',
    filterBase: 340,
    filterSpan: 1450,
    filterQ: 1.4,
    boostFreqBase: 1100,
    boostFreqSpan: 1950,
    boostQ: 2.2,
    boostVol: 0.15,
    gainBase: 0.032,
    gainSpan: 0.075,
    horn: { freqs: [523.25, 659.25, 783.99], wave: 'sine', filter: 2800, dur: 0.24, double: false },
  },
  buggy: {
    osc1Type: 'square',
    osc2Type: 'sawtooth',
    baseFreq: 66,
    freqSpan: 148,
    osc2Mult: 1.5,
    osc2Gain: 0.42,
    filterType: 'lowpass',
    filterBase: 260,
    filterSpan: 920,
    filterQ: 3.1,
    boostFreqBase: 620,
    boostFreqSpan: 1180,
    boostQ: 1.0,
    boostVol: 0.17,
    gainBase: 0.042,
    gainSpan: 0.09,
    horn: { freqs: [523.25, 587.33], wave: 'square', filter: 1650, dur: 0.13, double: true },
  },
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineOsc2Gain = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.boostGain = null;
    this.boostFilter = null;
    this.noiseBuffer = null;

    this.currentVehicle = 'jeep';
    this.initialized = false;
    this.muted = false;
    this.lastImpactTime = 0;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this._setupEngine();
      this._setupBoost();
      this.setVehicleType(this.currentVehicle);

      this.initialized = true;
    } catch {
      // Silently ignore audio errors on restricted environments
    }
  }

  _setupEngine() {
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 200;
    this.engineFilter.Q.value = 2.0;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 52;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 104;

    this.engineOsc2Gain = this.ctx.createGain();
    this.engineOsc2Gain.gain.value = 0.45;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineOsc2Gain);
    this.engineOsc2Gain.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  _setupBoost() {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    this.boostFilter = this.ctx.createBiquadFilter();
    this.boostFilter.type = 'bandpass';
    this.boostFilter.frequency.value = 520;
    this.boostFilter.Q.value = 0.85;

    this.boostGain = this.ctx.createGain();
    this.boostGain.gain.value = 0.0;

    noise.connect(this.boostFilter);
    this.boostFilter.connect(this.boostGain);
    this.boostGain.connect(this.masterGain);
    noise.start();
  }

  setVehicleType(type) {
    if (!SOUND_PROFILES[type]) return;
    this.currentVehicle = type;
    if (!this.initialized || !this.ctx) return;

    const p = SOUND_PROFILES[type];
    const now = this.ctx.currentTime;
    this.engineOsc1.type = p.osc1Type;
    this.engineOsc2.type = p.osc2Type;
    this.engineOsc2Gain.gain.setTargetAtTime(p.osc2Gain, now, 0.05);
    this.engineFilter.type = p.filterType;
    this.engineFilter.Q.setTargetAtTime(p.filterQ, now, 0.05);
    this.boostFilter.Q.setTargetAtTime(p.boostQ, now, 0.05);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateCarSound(speed, isBoosting, isThrottle, vehicleType = null) {
    if (!this.initialized || !this.ctx) return;
    if (vehicleType && vehicleType !== this.currentVehicle) {
      this.setVehicleType(vehicleType);
    }

    const p = SOUND_PROFILES[this.currentVehicle] || SOUND_PROFILES.jeep;
    const now = this.ctx.currentTime;
    const absSpeed = Math.min(Math.abs(speed), 49);
    const ratio = absSpeed / 36;

    const baseFreq = p.baseFreq + ratio * p.freqSpan + (isBoosting ? p.baseFreq * 0.35 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.055);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * p.osc2Mult, now, 0.055);

    const targetCutoff =
      p.filterBase +
      ratio * p.filterSpan +
      (isThrottle ? p.filterBase * 0.55 : 0) +
      (isBoosting ? p.filterSpan * 0.32 : 0);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.06);

    const targetGain = p.gainBase + ratio * p.gainSpan + (isThrottle ? 0.032 : 0);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);

    const boostVol = isBoosting && absSpeed > 1.5 ? p.boostVol : 0.0;
    this.boostGain.gain.setTargetAtTime(boostVol, now, 0.07);
    this.boostFilter.frequency.setTargetAtTime(
      p.boostFreqBase + ratio * p.boostFreqSpan,
      now,
      0.07
    );
  }

  playHorn(vehicleType = null) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const p = SOUND_PROFILES[vehicleType || this.currentVehicle] || SOUND_PROFILES.jeep;
    const h = p.horn;
    const now = this.ctx.currentTime;
    const hits = h.double ? [0, h.dur + 0.06] : [0];

    for (const offset of hits) {
      const start = now + offset;
      for (const f of h.freqs) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = h.wave;
        osc.frequency.setValueAtTime(f, start);
        filter.type = 'lowpass';
        filter.frequency.value = h.filter;

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
        gain.gain.setValueAtTime(0.1, start + Math.max(0.04, h.dur - 0.06));
        gain.gain.exponentialRampToValueAtTime(0.001, start + h.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(start);
        osc.stop(start + h.dur + 0.02);
      }
    }
  }

  playImpact(strength = 0.5) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastImpactTime < 0.055) return;
    this.lastImpactTime = now;

    const s = Math.max(0.1, Math.min(strength, 1.0));

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 + s * 70, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    oscGain.gain.setValueAtTime(0.24 * s, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900 + s * 1100;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.12 * s, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.08);
    }
  }

  playPadChime() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playResetChime() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playStuntLaunch() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.26);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }
}
