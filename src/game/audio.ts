import { VehicleKind, WeaponId } from '../types/game';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private radioInterval: number | null = null;
  private radioStep = 0;
  private lastSpeakMs = 0;

  public muted = false;
  public radioOn = false;

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.48;
    this.masterGain.connect(this.ctx.destination);

    // Pre-build 1.5s white noise buffer for gunshots, explosions, tire screeches
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * 1.5);
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous Engine hum
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();

    // Continuous Police Siren
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 620;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOsc.start();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.stopSpeech();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.48, this.ctx.currentTime, 0.04);
    }
  }

  public toggleRadio(): boolean {
    this.init();
    this.radioOn = !this.radioOn;
    if (this.radioOn) {
      this.startRadioLoop();
    } else {
      this.stopRadioLoop();
    }
    return this.radioOn;
  }

  private startRadioLoop(): void {
    this.stopRadioLoop();
    // Procedural Desi Hip-Hop / Tabla-Synth groove at ~108 BPM (138ms 16th-notes)
    const bassNotes = [55, 0, 55, 73.4, 65.4, 0, 82.4, 73.4]; // A1 - D2 - C2 - E2
    const sitarScale = [220, 246.9, 277.2, 329.6, 369.9, 440, 493.8];
    this.radioInterval = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || !this.radioOn) return;
      const t = this.ctx.currentTime;
      const step = this.radioStep % 16;
      this.radioStep++;

      // Tabla/Dholak low kick on beats 0, 6, 8, 14
      if (step === 0 || step === 6 || step === 8 || step === 14) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(step === 0 || step === 8 ? 145 : 175, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.17);
      }

      // Crisp tabla rim snap on 4, 12
      if (step === 4 || step === 12) {
        this.playNoiseBurst(0.07, 1900, 'bandpass', 0.13);
      }

      // Driving synth bass
      if (step % 2 === 0) {
        const freq = bassNotes[(step / 2) % bassNotes.length];
        if (freq > 0) {
          const osc = this.ctx.createOscillator();
          const f = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t);
          f.type = 'lowpass';
          f.frequency.setValueAtTime(420, t);
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(f);
          f.connect(g);
          g.connect(this.masterGain);
          osc.start(t);
          osc.stop(t + 0.23);
        }
      }

      // Syncopated Desi lead pluck
      if (step === 0 || step === 3 || step === 7 || step === 10 || step === 13) {
        const note = sitarScale[(this.radioStep * 3 + step) % sitarScale.length];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, t);
        osc.frequency.linearRampToValueAtTime(note * 1.015, t + 0.12);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.21);
      }
    }, 138);
  }

  private stopRadioLoop(): void {
    if (this.radioInterval !== null) {
      clearInterval(this.radioInterval);
      this.radioInterval = null;
    }
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    volume: number,
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + duration);
  }

  public updateEngine(active: boolean, speedAbs: number, kind?: VehicleKind): void {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const t = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    const baseFreq =
      kind === 'auto'
        ? 76
        : kind === 'bullet'
          ? 48
          : kind === 'helicopter'
            ? 34
            : kind === 'plane'
              ? 64
              : kind === 'boat'
                ? 44
                : kind === 'suv' || kind === 'police'
                  ? 42
                  : 56;
    const pitchScale =
      kind === 'auto' ? 3.2 : kind === 'plane' ? 2.6 : kind === 'helicopter' ? 1.4 : 2.3;
    const targetFreq = baseFreq + Math.min(speedAbs, 56) * pitchScale;
    this.engineOsc.type =
      kind === 'auto' || kind === 'helicopter' ? 'square' : 'sawtooth';
    this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.065 + Math.min(speedAbs / 38, 1) * 0.065, t, 0.08);
  }

  public updateSiren(wantedLevel: number, timeSec: number): void {
    if (!this.ctx || !this.sirenOsc || !this.sirenGain) return;
    const t = this.ctx.currentTime;
    if (wantedLevel <= 0) {
      this.sirenGain.gain.setTargetAtTime(0, t, 0.12);
      return;
    }
    const freq = 580 + Math.sin(timeSec * 6.5) * 190;
    this.sirenOsc.frequency.setTargetAtTime(freq, t, 0.03);
    this.sirenGain.gain.setTargetAtTime(0.038 + wantedLevel * 0.006, t, 0.12);
  }

  public playWeapon(weapon: WeaponId): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    if (weapon === 'lathi') {
      this.playNoiseBurst(0.11, 520, 'lowpass', 0.28);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(170, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.11);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
      return;
    }
    if (weapon === 'pistol') {
      this.playNoiseBurst(0.16, 1600, 'bandpass', 0.42);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.09);
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
      return;
    }
    if (weapon === 'ak47') {
      this.playNoiseBurst(0.13, 1300, 'bandpass', 0.36);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.08);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.1);
      return;
    }
    if (weapon === 'rpg') {
      this.playNoiseBurst(0.45, 700, 'bandpass', 0.38);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.linearRampToValueAtTime(340, t + 0.35);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.4);
    }
  }

  public playExplosion(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.playNoiseBurst(0.95, 340, 'lowpass', 0.72);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.65);
    g.gain.setValueAtTime(0.65, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.72);
  }

  public playIndianHorn(kind: VehicleKind): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    // Iconic dual-tone Indian street horn, deep marine boat horn, or aircraft radio chime
    const freqs =
      kind === 'auto'
        ? [520, 650]
        : kind === 'bullet'
          ? [480]
          : kind === 'boat'
            ? [185, 232]
            : kind === 'plane' || kind === 'helicopter'
              ? [660, 880]
              : [370, 466];
    freqs.forEach((f) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = kind === 'plane' || kind === 'helicopter' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      g.gain.setValueAtTime(0.14, t);
      g.gain.setValueAtTime(0.14, t + 0.13);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playCrash(intensity: number): void {
    if (!this.ctx || !this.masterGain) return;
    const vol = Math.min(0.55, Math.max(0.08, intensity * 0.45));
    this.playNoiseBurst(0.22, 650, 'lowpass', vol);
  }

  public playScreech(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playNoiseBurst(0.09, 2800, 'bandpass', 0.08);
  }

  public playPickup(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.05);
      g.gain.setValueAtTime(0.15, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.17);
    });
  }

  public stopSpeech(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speechSynthesis errors on restricted environments
    }
  }

  public speakNpcLine(
    text: string,
    role: 'pedestrian' | 'police',
    pitch = 1.0,
    priority = false,
  ): void {
    if (this.muted) return;
    const now = performance.now();
    if (!priority && now - this.lastSpeakMs < 2400) return;
    if (priority && now - this.lastSpeakMs < 350) return;
    this.lastSpeakMs = now;

    // Tactile vocal cadence blip via Web Audio
    if (this.ctx && this.masterGain) {
      const t = this.ctx.currentTime;
      const base = role === 'police' ? 165 : 220 * pitch;
      const notes = priority ? [base, base * 1.16, base * 1.05] : [base, base * 1.1];
      notes.forEach((f, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.055);
        g.gain.setValueAtTime(0.06, t + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.08);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t + idx * 0.055);
        osc.stop(t + idx * 0.055 + 0.09);
      });
    }

    // Native browser TTS with Indian English voice preference
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const synth = window.speechSynthesis;
        if (!priority && synth.speaking) return;
        if (priority) synth.cancel();

        const utter = new SpeechSynthesisUtterance(text);
        const voices = synth.getVoices?.() ?? [];
        const preferred =
          voices.find((v) => /en[-_]IN/i.test(v.lang)) ??
          voices.find((v) => /en[-_](GB|US)/i.test(v.lang)) ??
          voices.find((v) => v.lang.startsWith('en'));
        if (preferred) utter.voice = preferred;
        utter.lang = preferred?.lang ?? 'en-IN';
        utter.pitch = Math.max(0.75, Math.min(1.45, role === 'police' ? 0.92 : pitch));
        utter.rate = role === 'police' ? 1.12 : 1.05;
        utter.volume = 0.78;
        synth.speak(utter);
      }
    } catch {
      // Ignore if speechSynthesis is blocked by sandbox/autoplay
    }
  }

  public dispose(): void {
    this.stopRadioLoop();
    this.stopSpeech();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
