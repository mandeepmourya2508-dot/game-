import { GameSoundEvent, TimeOfDay } from '../scene/types';

export const SOUNDSCAPE_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning Birds & Breeze',
  golden: 'Golden Hour Chimes',
  twilight: 'Twilight Crickets',
};

interface LayerHandles {
  gain: GainNode;
  cleanup: () => void;
}

export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private layers: Record<TimeOfDay, LayerHandles> | null = null;
  private currentTimeOfDay: TimeOfDay = 'morning';
  private playing = false;
  private sfxMuted = false;
  private disposed = false;

  private aiAudioEl: HTMLAudioElement | null = null;
  private aiTrackLabel: string | null = null;
  private usingAiTrack = false;

  private chirpTimer: number | null = null;
  private chimeTimer: number | null = null;
  private cricketTimer: number | null = null;

  public isPlaying(): boolean {
    return this.playing;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public getAiTrackLabel(): string | null {
    return this.aiTrackLabel;
  }

  public isUsingAiTrack(): boolean {
    return this.usingAiTrack;
  }

  public setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(muted ? 0.0001 : 0.65, now, 0.02);
    }
  }

  public async setAiTrack(url: string, label: string): Promise<void> {
    if (this.disposed) return;
    if (this.aiAudioEl) {
      this.aiAudioEl.pause();
      this.aiAudioEl.src = '';
    }
    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.72;
    this.aiAudioEl = el;
    this.aiTrackLabel = label;
    this.usingAiTrack = true;

    // Pause procedural bed while AI track plays, then play AI track
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    this.stopSchedulers();

    try {
      await el.play();
      this.playing = true;
    } catch {
      this.playing = false;
    }
  }

  public clearAiTrack() {
    if (this.aiAudioEl) {
      this.aiAudioEl.pause();
      this.aiAudioEl.src = '';
      this.aiAudioEl = null;
    }
    this.aiTrackLabel = null;
    this.usingAiTrack = false;
  }

  public async setPlaying(nextPlaying: boolean): Promise<boolean> {
    if (this.disposed) return false;

    if (this.usingAiTrack && this.aiAudioEl) {
      if (nextPlaying) {
        try {
          await this.aiAudioEl.play();
          this.playing = true;
          return true;
        } catch {
          this.playing = false;
          return false;
        }
      } else {
        this.aiAudioEl.pause();
        this.playing = false;
        return false;
      }
    }

    if (nextPlaying) {
      this.ensureInitialized();
      if (!this.ctx || !this.masterGain) return false;

      if (this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch {
          return false;
        }
      }

      this.playing = true;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.75, now + 0.45);

      this.applyLayerMix(this.currentTimeOfDay, 0.6);
      this.startSchedulers();
      return true;
    } else {
      this.playing = false;
      this.stopSchedulers();

      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      }
      return false;
    }
  }

  public setTimeOfDay(tod: TimeOfDay) {
    this.currentTimeOfDay = tod;
    if (this.playing && !this.usingAiTrack && this.ctx && this.layers) {
      this.applyLayerMix(tod, 0.9);
    }
  }

  public playSfx(event: GameSoundEvent, combo = 1) {
    if (this.disposed || this.sfxMuted) return;
    this.ensureInitialized();
    if (!this.ctx || !this.sfxGain) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    const ctx = this.ctx;
    const now = ctx.currentTime + 0.005;

    if (event === 'collect') {
      const semitoneBoost = Math.min(combo - 1, 7);
      const baseFreq = 587.33 * Math.pow(1.059463, semitoneBoost);
      this.spawnTone(baseFreq, baseFreq * 1.25, 0.14, 'triangle', 0.22, now);
      this.spawnTone(baseFreq * 1.5, baseFreq * 2.0, 0.16, 'sine', 0.14, now + 0.045);
    } else if (event === 'bonus') {
      const notes = [659.25, 880, 1174.66];
      notes.forEach((f, idx) => {
        this.spawnTone(f, f * 1.04, 0.16, 'triangle', 0.2, now + idx * 0.055);
      });
    } else if (event === 'jump') {
      this.spawnTone(240, 520, 0.14, 'sine', 0.2, now);
    } else if (event === 'dash') {
      this.spawnTone(340, 740, 0.16, 'sawtooth', 0.09, now);
      this.spawnTone(480, 920, 0.14, 'triangle', 0.14, now + 0.03);
    } else if (event === 'hit') {
      this.spawnTone(190, 72, 0.24, 'sawtooth', 0.24, now);
      this.spawnTone(130, 54, 0.28, 'triangle', 0.25, now);
    } else if (event === 'victory') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, idx) => {
        this.spawnTone(f, f, 0.28, 'triangle', 0.24, now + idx * 0.09);
      });
    } else if (event === 'gameover') {
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((f, idx) => {
        this.spawnTone(f, f * 0.96, 0.26, 'triangle', 0.2, now + idx * 0.12);
      });
    }
  }

  private spawnTone(
    fStart: number,
    fEnd: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    startTime: number,
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), startTime + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private ensureInitialized() {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = masterGain;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = this.sfxMuted ? 0.0001 : 0.65;
    sfxGain.connect(compressor);
    this.sfxGain = sfxGain;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createImpulseResponse(ctx, 2.2, 2.8);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.34;
    reverb.connect(reverbReturn);
    reverbReturn.connect(masterGain);

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.45;
    reverbSend.connect(reverb);

    this.reverbNode = reverb;
    this.reverbSend = reverbSend;

    this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 4.0);

    this.layers = {
      morning: this.buildMorningLayer(ctx, masterGain, reverbSend),
      golden: this.buildGoldenLayer(ctx, masterGain, reverbSend),
      twilight: this.buildTwilightLayer(ctx, masterGain, reverbSend),
    };
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;

      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[i] = pink * 0.085;
      }

      const fadeSamples = Math.min(2048, Math.floor(length * 0.05));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }

    return buffer;
  }

  private createImpulseResponse(
    ctx: AudioContext,
    duration: number,
    decay: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const n = i / length;
        channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, decay);
      }
    }
    return impulse;
  }

  private buildMorningLayer(
    ctx: AudioContext,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): LayerHandles {
    const layerGain = ctx.createGain();
    layerGain.gain.value = 0.0001;
    layerGain.connect(dest);

    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = this.noiseBuffer;
    breezeSrc.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 460;
    breezeFilter.Q.value = 0.85;

    const breezeLfo = ctx.createOscillator();
    breezeLfo.frequency.value = 0.14;
    const breezeLfoGain = ctx.createGain();
    breezeLfoGain.gain.value = 180;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeFilter.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.28;

    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(layerGain);
    breezeGain.connect(reverbSend);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 680;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.055;
    padFilter.connect(padGain);
    padGain.connect(layerGain);
    padGain.connect(reverbSend);

    const freqs = [174.61, 220.0, 261.63, 329.63];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 3.5;
      osc.connect(padFilter);
      osc.start();
      return osc;
    });

    breezeSrc.start();
    breezeLfo.start();

    return {
      gain: layerGain,
      cleanup: () => {
        try {
          breezeSrc.stop();
          breezeLfo.stop();
          oscs.forEach((o) => o.stop());
        } catch {
          // ignore
        }
      },
    };
  }

  private buildGoldenLayer(
    ctx: AudioContext,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): LayerHandles {
    const layerGain = ctx.createGain();
    layerGain.gain.value = 0.0001;
    layerGain.connect(dest);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 390;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 140;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.34;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(layerGain);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.075;
    padFilter.connect(padGain);
    padGain.connect(layerGain);
    padGain.connect(reverbSend);

    const freqs = [146.83, 220.0, 277.18, 329.63];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4;
      osc.connect(padFilter);
      osc.start();
      return osc;
    });

    windSrc.start();
    windLfo.start();

    return {
      gain: layerGain,
      cleanup: () => {
        try {
          windSrc.stop();
          windLfo.stop();
          oscs.forEach((o) => o.stop());
        } catch {
          // ignore
        }
      },
    };
  }

  private buildTwilightLayer(
    ctx: AudioContext,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): LayerHandles {
    const layerGain = ctx.createGain();
    layerGain.gain.value = 0.0001;
    layerGain.connect(dest);

    const nightSrc = ctx.createBufferSource();
    nightSrc.buffer = this.noiseBuffer;
    nightSrc.loop = true;

    const nightFilter = ctx.createBiquadFilter();
    nightFilter.type = 'lowpass';
    nightFilter.frequency.value = 250;

    const nightGain = ctx.createGain();
    nightGain.gain.value = 0.32;
    nightSrc.connect(nightFilter);
    nightFilter.connect(nightGain);
    nightGain.connect(layerGain);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 340;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.065;
    padFilter.connect(padGain);
    padGain.connect(layerGain);
    padGain.connect(reverbSend);

    const freqs = [110.0, 164.81, 246.94];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 3;
      osc.connect(padFilter);
      osc.start();
      return osc;
    });

    nightSrc.start();

    return {
      gain: layerGain,
      cleanup: () => {
        try {
          nightSrc.stop();
          oscs.forEach((o) => o.stop());
        } catch {
          // ignore
        }
      },
    };
  }

  private applyLayerMix(active: TimeOfDay, fadeSeconds: number) {
    if (!this.ctx || !this.layers) return;
    const now = this.ctx.currentTime;
    const keys: TimeOfDay[] = ['morning', 'golden', 'twilight'];
    for (const key of keys) {
      const target = key === active ? 1.0 : 0.0001;
      const g = this.layers[key].gain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(target, now + fadeSeconds);
    }
  }

  private startSchedulers() {
    this.stopSchedulers();
    this.scheduleNextBirdChirp(350);
    this.scheduleNextGoldenChime(700);
    this.scheduleNextCricketBurst(450);
  }

  private stopSchedulers() {
    if (this.chirpTimer !== null) {
      window.clearTimeout(this.chirpTimer);
      this.chirpTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.cricketTimer !== null) {
      window.clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }
  }

  private scheduleNextBirdChirp(delayMs?: number) {
    if (!this.playing || this.usingAiTrack || this.disposed) return;
    const wait = delayMs ?? 1400 + Math.random() * 2600;
    this.chirpTimer = window.setTimeout(() => {
      if (this.playing && !this.usingAiTrack && this.currentTimeOfDay === 'morning') {
        this.triggerBirdPhrase();
      }
      this.scheduleNextBirdChirp();
    }, wait);
  }

  private triggerBirdPhrase() {
    if (!this.ctx || !this.layers || !this.reverbSend) return;
    const ctx = this.ctx;
    const dest = this.layers.morning.gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.3;
    pan.connect(dest);
    pan.connect(this.reverbSend);

    const notes = 2 + Math.floor(Math.random() * 3);
    const baseFreq = 2400 + Math.random() * 1400;
    const t0 = ctx.currentTime + 0.02;

    for (let i = 0; i < notes; i++) {
      const start = t0 + i * (0.09 + Math.random() * 0.06);
      const dur = 0.075 + Math.random() * 0.055;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const fStart = baseFreq + (Math.random() - 0.3) * 450;
      const fEnd = fStart * (Math.random() > 0.45 ? 1.24 : 0.82);

      osc.frequency.setValueAtTime(fStart, start);
      osc.frequency.exponentialRampToValueAtTime(fEnd, start + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.055, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(env);
      env.connect(pan);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  private scheduleNextGoldenChime(delayMs?: number) {
    if (!this.playing || this.usingAiTrack || this.disposed) return;
    const wait = delayMs ?? 2000 + Math.random() * 2800;
    this.chimeTimer = window.setTimeout(() => {
      if (this.playing && !this.usingAiTrack && this.currentTimeOfDay === 'golden') {
        this.triggerGoldenChime();
      }
      this.scheduleNextGoldenChime();
    }, wait);
  }

  private triggerGoldenChime() {
    if (!this.ctx || !this.layers || !this.reverbSend) return;
    const ctx = this.ctx;
    const dest = this.layers.golden.gain;

    const scale = [587.33, 659.25, 739.99, 880.0, 1174.66];
    const freq = scale[Math.floor(Math.random() * scale.length)];

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.1;
    pan.connect(dest);
    pan.connect(this.reverbSend);

    const now = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2.0, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.048, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.25;

    osc.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(pan);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.2);
    harmonic.stop(now + 2.2);
  }

  private scheduleNextCricketBurst(delayMs?: number) {
    if (!this.playing || this.usingAiTrack || this.disposed) return;
    const wait = delayMs ?? 650 + Math.random() * 850;
    this.cricketTimer = window.setTimeout(() => {
      if (this.playing && !this.usingAiTrack && this.currentTimeOfDay === 'twilight') {
        this.triggerCricketChirp();
      }
      this.scheduleNextCricketBurst();
    }, wait);
  }

  private triggerCricketChirp() {
    if (!this.ctx || !this.layers || !this.reverbSend) return;
    const ctx = this.ctx;
    const dest = this.layers.twilight.gain;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.6);
    pan.connect(dest);
    pan.connect(this.reverbSend);

    const carrierFreq = 4150 + Math.random() * 450;
    const pulses = 3 + Math.floor(Math.random() * 2);
    const t0 = ctx.currentTime + 0.02;

    for (let i = 0; i < pulses; i++) {
      const start = t0 + i * 0.048;
      const dur = 0.032;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(carrierFreq, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.032, start + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(env);
      env.connect(pan);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    }
  }

  public dispose() {
    this.disposed = true;
    this.playing = false;
    this.stopSchedulers();
    this.clearAiTrack();

    if (this.layers) {
      this.layers.morning.cleanup();
      this.layers.golden.cleanup();
      this.layers.twilight.cleanup();
      this.layers = null;
    }

    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.reverbNode = null;
    this.reverbSend = null;
    this.noiseBuffer = null;
  }
}
