import { AudioSettings, MusicMood } from '../types/game';

/**
 * 100% procedural Web Audio API engine:
 * - Lo-fi noir detective soundtrack (muffled electric piano minor-9th/dim7 chords,
 *   warm upright bass pulse, vinyl crackle / rain hiss, sparse vibraphone melody,
 *   subtle pocket-watch tick).
 * - Retro CRT terminal sound effects (keyclicks, return thud, discovery chime,
 *   error buzz, dramatic brass sting, boot degauss chirp).
 */
class DetectiveAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private schedulerId: number | null = null;
  private step = 0;
  private settings: AudioSettings = {
    musicOn: true,
    musicVolume: 55,
    musicMood: 'noir',
    sfxOn: true,
  };
  private unlocked = false;

  public configure(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.musicGain && this.ctx) {
      const target = next.musicOn ? (next.musicVolume / 100) * 0.38 : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
    if (this.rainGain && this.ctx) {
      const rainLevel =
        next.musicOn && next.musicMood !== 'sunyi'
          ? (next.musicVolume / 100) * (next.musicMood === 'tegang' ? 0.14 : 0.085)
          : 0;
      this.rainGain.gain.setTargetAtTime(rainLevel, this.ctx.currentTime, 0.2);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(next.sfxOn ? 0.42 : 0, this.ctx.currentTime, 0.04);
    }
    if (next.musicOn && this.unlocked && this.schedulerId === null) {
      this.startLoop();
    }
    if (!next.musicOn && this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.9;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.settings.musicOn
      ? (this.settings.musicVolume / 100) * 0.38
      : 0;

    // Warm lo-fi lowpass bus for detective mood
    const musicFilter = this.ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 1450;
    musicFilter.Q.value = 0.8;
    this.musicGain.connect(musicFilter);
    musicFilter.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.settings.sfxOn ? 0.42 : 0;
    this.sfxGain.connect(this.masterGain);

    this.startRainTexture();
    this.unlocked = true;
    this.configure(this.settings);
  }

  private startRainTexture(): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brown noise + rare vinyl pop
      lastOut = (lastOut + 0.035 * white) / 1.035;
      const crackle = Math.random() > 0.9994 ? (Math.random() - 0.5) * 0.9 : 0;
      data[i] = lastOut * 2.2 + crackle;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 0.65;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    src.start();

    this.rainNode = src;
    this.rainGain = gain;
  }

  private startLoop(): void {
    if (this.schedulerId !== null) return;
    // 1 beat = ~880ms (~68 BPM slow detective swing)
    const tickMs = 880;
    this.playMusicalStep();
    this.schedulerId = window.setInterval(() => {
      if (!this.settings.musicOn || !this.ctx || this.ctx.state !== 'running') return;
      this.playMusicalStep();
    }, tickMs);
  }

  private playMusicalStep(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const mood: MusicMood = this.settings.musicMood;
    if (mood === 'sunyi') return;

    const bar = Math.floor(this.step / 4) % 4;
    const beat = this.step % 4;

    // Classic Sherlock / Noir minor progression (Dm9 -> Gm9 -> Em7b5 -> A7b9)
    const chordSets: Record<'noir' | 'tegang', number[][]> = {
      noir: [
        [220.0, 261.63, 329.63, 392.0], // Dm9 upper voicing
        [196.0, 233.08, 293.66, 349.23], // Gm9
        [196.0, 233.08, 277.18, 329.63], // Em7b5
        [185.0, 220.0, 277.18, 311.13], // A7b9 tension
      ],
      tegang: [
        [146.83, 174.61, 207.65, 246.94], // D dim7
        [164.81, 196.0, 233.08, 261.63], // Em7b5
        [138.59, 164.81, 207.65, 246.94], // C# dim
        [146.83, 185.0, 220.0, 261.63], // D/A suspense
      ],
    };
    const bassRoots: Record<'noir' | 'tegang', number[][]> = {
      noir: [
        [73.42, 0, 82.41, 0],
        [98.0, 0, 87.31, 0],
        [82.41, 0, 92.5, 0],
        [55.0, 0, 65.41, 0],
      ],
      tegang: [
        [73.42, 73.42, 0, 77.78],
        [82.41, 0, 73.42, 0],
        [69.3, 69.3, 0, 73.42],
        [55.0, 0, 61.74, 0],
      ],
    };

    const chords = chordSets[mood];
    const roots = bassRoots[mood];

    // Muffled electric piano chord on beat 0
    if (beat === 0) {
      const freqs = chords[bar];
      freqs.forEach((f, idx) => {
        this.playWarmKey(f, now + idx * 0.045, 2.9, mood === 'tegang' ? 0.08 : 0.095);
      });
    }

    // Subtle upright bass pulse
    const bassFreq = roots[bar][beat];
    if (bassFreq > 0) {
      this.playBassPulse(bassFreq, now, 0.72, mood === 'tegang' ? 0.2 : 0.16);
    }

    // Sparse nostalgic vibraphone detective motif
    const motifNotes: Array<number | null> =
      mood === 'noir'
        ? [null, 587.33, null, 523.25, null, null, 466.16, null, null, 554.37, null, 493.88, null, null, 440.0, null]
        : [659.25, null, 622.25, null, null, 554.37, null, null, 587.33, null, 466.16, null, 440.0, null, null, null];
    const mNote = motifNotes[this.step % 16];
    if (mNote) {
      this.playVibeTone(mNote, now + 0.08, 1.85, 0.065);
    }

    // Soft pocket-watch tick on every beat (gives Sherlock tension)
    this.playWatchTick(now, beat % 2 === 0 ? 0.042 : 0.025);
    if (mood === 'tegang') {
      this.playWatchTick(now + 0.44, 0.022);
    }

    this.step++;
  }

  private playWarmKey(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    // Slight analog tape detune
    osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.004), time);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.05);
    osc2.stop(time + dur + 0.05);
  }

  private playBassPulse(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playVibeTone(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playWatchTick(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1600, time);
    osc.frequency.exponentialRampToValueAtTime(680, time + 0.014);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.025);
  }

  // ---- Retro SFX ----

  private lastTypeTick = 0;

  public playTypewriterTick(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTypeTick < 38) return;
    this.lastTypeTick = nowMs;

    const now = this.ctx.currentTime;
    // Short filtered mechanical strike transient
    const bufLen = Math.floor(this.ctx.sampleRate * 0.018);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850 + Math.random() * 650;
    bp.Q.value = 1.4;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);

    // Subtle keybar body thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290 + Math.random() * 70, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.018);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.09, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  public playKeyClick(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const pitch = 780 + Math.random() * 240;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.016);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.024);
  }

  public playReturn(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playBoot(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(60, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.34);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playError(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.setValueAtTime(125, now + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playDiscovery(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.07;
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playHiddenClue(): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 622.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.09;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playSting(success: boolean): void {
    if (!this.settings.sfxOn || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const chord = success ? [293.66, 369.99, 440, 587.33] : [146.83, 155.56, 207.65, 293.66];
    chord.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      osc.type = success ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = success ? 1800 : 760;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.55);
    });
  }

  public dispose(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    try {
      this.rainNode?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.unlocked = false;
  }
}

export const audioEngine = new DetectiveAudioEngine();
