// Cinematic 1980s Analog Synthwave & Supernatural Horror Audio Engine (Web Audio API)
// Studio-grade procedural synthesis: stereo hall ConvolverNode reverb, warm tape delay,
// Prophet-5/Juno detuned arpeggiators, lush polyphonic string/brass pads, Moog sub-bass,
// 80s gated drums, nocturnal ambience, and multi-layered foley SFX.

export type MusicMood = 'title' | 'hawkins' | 'emotional' | 'horror' | 'upside_down' | 'combat' | 'boss';

/** Original procedural soundtrack catalogue (80s synth atmosphere, no copied themes). */
export const MUSIC_TRACKS: Record<MusicMood, { title: string; context: string }> = {
  title: { title: 'Sinal de Hawkins', context: 'tela inicial' },
  hawkins: { title: 'Ruas de Hawkins', context: 'exploração na cidade' },
  emotional: { title: 'Âncoras', context: 'diálogos e momentos emocionais' },
  horror: { title: 'Algo na Floresta', context: 'áreas de tensão' },
  upside_down: { title: 'O Outro Lado', context: 'Mundo Invertido' },
  combat: { title: 'Fuga de Bicicleta', context: 'combate' },
  boss: { title: 'O Relógio de Creel', context: 'chefes' },
};

interface ChordBar {
  root: number;
  chord: number[];
  arp: number[];
}

// Original cinematic 1980s minor/dark-synth progressions (no copyrighted melodies)
const MOOD_SCORES: Record<MusicMood, { bpm: number; bars: ChordBar[] }> = {
  hawkins: {
    bpm: 102,
    bars: [
      {
        root: 65.41, // C2
        chord: [130.81, 196.0, 246.94, 329.63], // Cmaj7
        arp: [130.81, 164.81, 196.0, 246.94, 261.63, 246.94, 196.0, 164.81],
      },
      {
        root: 55.0, // A1
        chord: [110.0, 164.81, 220.0, 261.63], // Am7
        arp: [110.0, 130.81, 164.81, 220.0, 246.94, 220.0, 164.81, 130.81],
      },
      {
        root: 43.65, // F1
        chord: [87.31, 130.81, 174.61, 220.0], // Fmaj7
        arp: [130.81, 174.61, 220.0, 261.63, 220.0, 174.61, 164.81, 130.81],
      },
      {
        root: 49.0, // G1
        chord: [98.0, 146.83, 196.0, 246.94], // G6
        arp: [146.83, 196.0, 246.94, 293.66, 246.94, 196.0, 164.81, 146.83],
      },
    ],
  },
  horror: {
    bpm: 88,
    bars: [
      {
        root: 55.0, // A1
        chord: [110.0, 130.81, 164.81, 233.08], // Am(b9)
        arp: [110.0, 130.81, 164.81, 155.56, 110.0, 123.47, 130.81, 110.0],
      },
      {
        root: 43.65, // F1
        chord: [87.31, 130.81, 164.81, 207.65], // Fmaj7(#5)
        arp: [87.31, 130.81, 164.81, 174.61, 164.81, 130.81, 110.0, 87.31],
      },
      {
        root: 46.25, // F#1
        chord: [92.5, 130.81, 164.81, 220.0],
        arp: [92.5, 110.0, 130.81, 164.81, 146.83, 130.81, 110.0, 92.5],
      },
      {
        root: 41.2, // E1
        chord: [82.41, 123.47, 155.56, 196.0], // E7(#9)
        arp: [82.41, 110.0, 123.47, 155.56, 164.81, 155.56, 123.47, 110.0],
      },
    ],
  },
  upside_down: {
    bpm: 76,
    bars: [
      {
        root: 36.71, // D1
        chord: [73.42, 103.83, 146.83, 174.61], // Dim/dark cluster
        arp: [73.42, 87.31, 103.83, 110.0, 73.42, 82.41, 98.0, 73.42],
      },
      {
        root: 34.65, // C#1
        chord: [69.3, 103.83, 130.81, 164.81],
        arp: [69.3, 82.41, 103.83, 98.0, 69.3, 77.78, 92.5, 69.3],
      },
      {
        root: 41.2, // E1
        chord: [82.41, 116.54, 155.56, 196.0],
        arp: [82.41, 98.0, 116.54, 130.81, 98.0, 87.31, 82.41, 73.42],
      },
      {
        root: 32.7, // C1
        chord: [65.41, 98.0, 123.47, 155.56],
        arp: [65.41, 77.78, 98.0, 116.54, 98.0, 77.78, 73.42, 65.41],
      },
    ],
  },
  combat: {
    bpm: 124,
    bars: [
      {
        root: 65.41, // C2
        chord: [130.81, 155.56, 196.0, 261.63], // Cm
        arp: [130.81, 130.81, 155.56, 196.0, 233.08, 196.0, 155.56, 196.0],
      },
      {
        root: 51.91, // Ab1
        chord: [103.83, 155.56, 196.0, 261.63], // Abmaj7
        arp: [103.83, 130.81, 155.56, 207.65, 196.0, 155.56, 130.81, 155.56],
      },
      {
        root: 58.27, // Bb1
        chord: [116.54, 146.83, 174.61, 233.08], // Bb
        arp: [116.54, 146.83, 174.61, 233.08, 220.0, 174.61, 146.83, 174.61],
      },
      {
        root: 49.0, // G1
        chord: [98.0, 146.83, 185.0, 233.08], // G7alt
        arp: [98.0, 123.47, 146.83, 196.0, 233.08, 196.0, 146.83, 123.47],
      },
    ],
  },
  title: {
    bpm: 84,
    bars: [
      { root: 36.71, chord: [73.42, 110.0, 146.83, 174.61], arp: [146.83, 174.61, 220.0, 293.66, 261.63, 220.0, 174.61, 146.83] },
      { root: 29.14, chord: [58.27, 87.31, 116.54, 146.83], arp: [116.54, 146.83, 174.61, 233.08, 220.0, 174.61, 146.83, 116.54] },
      { root: 43.65, chord: [87.31, 130.81, 174.61, 220.0], arp: [174.61, 220.0, 261.63, 349.23, 329.63, 261.63, 220.0, 174.61] },
      { root: 41.2, chord: [82.41, 110.0, 138.59, 164.81], arp: [138.59, 164.81, 220.0, 277.18, 261.63, 220.0, 164.81, 138.59] },
    ],
  },
  emotional: {
    bpm: 72,
    bars: [
      { root: 43.65, chord: [87.31, 130.81, 174.61, 220.0], arp: [349.23, 261.63, 220.0, 261.63, 293.66, 220.0, 174.61, 220.0] },
      { root: 36.71, chord: [73.42, 110.0, 146.83, 174.61], arp: [293.66, 220.0, 174.61, 220.0, 261.63, 220.0, 146.83, 174.61] },
      { root: 29.14, chord: [58.27, 87.31, 116.54, 146.83], arp: [233.08, 174.61, 146.83, 174.61, 220.0, 174.61, 116.54, 146.83] },
      { root: 49.0, chord: [98.0, 146.83, 196.0, 246.94], arp: [246.94, 196.0, 146.83, 196.0, 293.66, 246.94, 196.0, 146.83] },
    ],
  },
  boss: {
    bpm: 132,
    bars: [
      { root: 36.71, chord: [73.42, 110.0, 146.83, 174.61], arp: [146.83, 146.83, 174.61, 220.0, 207.65, 174.61, 146.83, 130.81] },
      { root: 34.65, chord: [69.3, 103.83, 130.81, 164.81], arp: [138.59, 138.59, 164.81, 207.65, 196.0, 164.81, 138.59, 123.47] },
      { root: 29.14, chord: [58.27, 87.31, 116.54, 146.83], arp: [116.54, 116.54, 146.83, 174.61, 233.08, 174.61, 146.83, 130.81] },
      { root: 41.2, chord: [82.41, 110.0, 138.59, 164.81], arp: [164.81, 164.81, 207.65, 246.94, 277.18, 246.94, 207.65, 164.81] },
    ],
  },
};

function createHallReverbImpulse(ctx: AudioContext, durationSec = 2.5, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // Warm early reflections + damped dark hall tail
      const white = Math.random() * 2 - 1;
      lp = lp * 0.68 + white * 0.32;
      data[i] = lp * env;
    }
  }
  return buffer;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish noise curve for realistic rain, wind & gated drums
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  return buffer;
}

function createWarmSaturationCurve(amount = 14): Float32Array<ArrayBuffer> {
  const samples = 512;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export const SFX_MIN_INTERVAL_SEC: Partial<Record<string, number>> = {
  footstep: 0.24,
  hit: 0.055,
  enemy_die: 0.075,
  pickup: 0.06,
  telegraph: 0.22,
  player_hurt: 0.14,
  heal: 0.12,
};

export function shouldThrottleSfx(
  kind: string,
  nowSec: number,
  lastPlayedSec: number | undefined
): boolean {
  const minInterval = SFX_MIN_INTERVAL_SEC[kind];
  if (!minInterval || lastPlayedSec === undefined) return false;
  return nowSec - lastPlayedSec < minInterval;
}

export interface AudioSchedulerState {
  hasContext: boolean;
  muted: boolean;
  paused: boolean;
  backgroundSuspended: boolean;
  musicVolume: number;
}

/**
 * Prevents background/paused/muted timer wakeups by stopping the 45ms lookahead
 * interval whenever no music should be scheduled.
 */
export function shouldRunAudioScheduler(state: AudioSchedulerState): boolean {
  return (
    state.hasContext &&
    !state.muted &&
    !state.paused &&
    !state.backgroundSuspended &&
    state.musicVolume > 0.005
  );
}

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private crossfadeGain: GainNode | null = null;
  private pendingMood: MusicMood | null = null;
  private reverbSend: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  private muted = false;
  private paused = false;
  private backgroundSuspended = false;
  private musicVolume = 0.75;
  private sfxVolume = 0.85;
  private lastSfxAt = new Map<string, number>();
  private mood: MusicMood = 'hawkins';
  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Studio analog master chain: Compressor -> Warm Tape Saturation -> Master Gain
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4.5;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.18;

      const tapeShaper = ctx.createWaveShaper();
      tapeShaper.curve = createWarmSaturationCurve(8);
      tapeShaper.oversample = '2x';

      const master = ctx.createGain();
      master.gain.value = this.muted || this.backgroundSuspended ? 0 : 0.48;

      compressor.connect(tapeShaper);
      tapeShaper.connect(master);
      master.connect(ctx.destination);
      this.masterGain = master;

      // Music bus (scaled independently by musicVolume and paused state)
      const musicActive = !this.paused && !this.backgroundSuspended ? this.musicVolume : 0;
      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.42 * musicActive;
      const crossfadeGain = ctx.createGain();
      crossfadeGain.gain.value = 1;
      musicBus.connect(crossfadeGain);
      crossfadeGain.connect(compressor);
      this.musicBus = musicBus;
      this.crossfadeGain = crossfadeGain;

      // Stereo Hall Reverb Bus (Lexicon 1980s dark cinema feel)
      const reverb = ctx.createConvolver();
      reverb.buffer = createHallReverbImpulse(ctx, 2.5, 2.7);
      const reverbReturn = ctx.createGain();
      reverbReturn.gain.value = 0.46;
      reverb.connect(reverbReturn);
      reverbReturn.connect(compressor);

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.55 * musicActive;
      reverbSend.connect(reverb);
      this.reverbSend = reverbSend;

      // Analog Tape Delay Bus (filtered echo tail for music)
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.34;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1650;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.36;
      const delayReturn = ctx.createGain();
      delayReturn.gain.value = 0.28;

      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(delayReturn);
      delayReturn.connect(compressor);

      const delaySend = ctx.createGain();
      delaySend.gain.value = 0.45 * musicActive;
      delaySend.connect(delay);
      this.delaySend = delaySend;

      // Dedicated SFX reverb send so muting music never silences SFX ambience
      const sfxReverbSend = ctx.createGain();
      sfxReverbSend.gain.value = 0.32;
      sfxReverbSend.connect(reverb);

      // SFX bus (dry + dedicated light hall reverb, scaled independently by sfxVolume)
      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.72 * this.sfxVolume;
      sfxGain.connect(compressor);
      sfxGain.connect(sfxReverbSend);
      this.sfxGain = sfxGain;

      this.noiseBuffer = createNoiseBuffer(ctx, 2.4);
      this.startAmbientBeds();
    }

    if (this.ctx && this.ctx.state === 'suspended' && !this.backgroundSuspended) {
      this.ctx.resume().catch((err) => {
        if (import.meta.env.DEV) {
          console.warn('[audio] Não foi possível retomar AudioContext:', err);
        }
      });
    }
    this.syncGainTargets();
    this.syncSchedulerState();
  }

  private syncGainTargets(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.muted || this.backgroundSuspended ? 0 : 0.48;
    const musicActive = !this.muted && !this.paused && !this.backgroundSuspended ? this.musicVolume : 0;
    const sfxActive = !this.muted && !this.backgroundSuspended ? this.sfxVolume : 0;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.045);
    }
    if (this.musicBus) {
      this.musicBus.gain.setTargetAtTime(0.42 * musicActive, now, 0.06);
    }
    if (this.reverbSend) {
      this.reverbSend.gain.setTargetAtTime(0.55 * musicActive, now, 0.06);
    }
    if (this.delaySend) {
      this.delaySend.gain.setTargetAtTime(0.45 * musicActive, now, 0.06);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(0.72 * sfxActive, now, 0.04);
    }
  }

  public applySettings(settings: {
    musicVolume: number;
    sfxVolume: number;
    muted: boolean;
  }): void {
    this.musicVolume = Math.max(0, Math.min(1, settings.musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    this.muted = settings.muted;
    this.syncGainTargets();
    this.syncSchedulerState();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.syncGainTargets();
    this.syncSchedulerState();
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.syncGainTargets();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.syncGainTargets();
    this.syncSchedulerState();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncGainTargets();
    this.syncSchedulerState();
  }

  public setBackgroundSuspended(suspended: boolean): void {
    this.backgroundSuspended = suspended;
    this.syncGainTargets();
    this.syncSchedulerState();
    if (!this.ctx) return;
    if (suspended && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {
        // Ignore browser autoplay/background suspend rejections
      });
    } else if (!suspended && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Will resume cleanly on next user interaction via unlock()
      });
    }
  }

  public setMood(nextMood: MusicMood): void {
    if (nextMood === this.mood) { this.pendingMood = null; return; }
    // Crossfade at the next bar boundary so loops never cut mid-phrase.
    if (!this.ctx || this.schedulerId === null) { this.mood = nextMood; this.pendingMood = null; return; }
    this.pendingMood = nextMood;
  }

  public getMood(): MusicMood { return this.pendingMood ?? this.mood; }

  /** Original victory/defeat/boss stingers, respecting mute + music volume. */
  public playStinger(kind: 'victory' | 'defeat' | 'boss'): void {
    if (!this.ctx || !this.musicBus || this.muted || this.backgroundSuspended || this.musicVolume <= 0.005) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.02;
    const notes: Record<string, Array<[number, number, number]>> = {
      victory: [[293.66, 0, 0.5], [349.23, 0.16, 0.5], [440.0, 0.32, 0.7], [587.33, 0.52, 1.1]],
      defeat: [[220.0, 0, 0.8], [207.65, 0.35, 0.8], [174.61, 0.7, 1.2], [146.83, 1.1, 1.6]],
      boss: [[73.42, 0, 1.0], [73.42, 0.28, 1.0], [87.31, 0.56, 1.3]],
    };
    for (const [freq, at, dur] of notes[kind]) this.triggerPianoNote(freq, now + at, dur, kind === 'boss' ? 0.22 : 0.16);
    if (kind === 'boss') this.triggerAnalogKick(now, 0.4, 90, 30, 0.6);
  }

  private triggerPianoNote(freq: number, time: number, dur: number, volume = 0.13): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle'; harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.frequency.setValueAtTime(freq * 2, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    const harmGain = ctx.createGain(); harmGain.gain.value = 0.32;
    osc.connect(gain); harm.connect(harmGain); harmGain.connect(gain);
    gain.connect(this.musicBus); gain.connect(this.reverbSend);
    osc.start(time); harm.start(time);
    osc.stop(time + dur + 0.05); harm.stop(time + dur + 0.05);
  }

  private startAmbientBeds(): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const ctx = this.ctx;

    // 1. Subtle atmospheric nocturnal rain / Upside Down hollow wind bed
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;

    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'bandpass';
    ambFilter.frequency.value = 460;
    ambFilter.Q.value = 0.8;

    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.045;

    noiseSrc.connect(ambFilter);
    ambFilter.connect(ambGain);
    ambGain.connect(this.musicBus);
    noiseSrc.start();

    this.ambientFilter = ambFilter;
    this.ambientGain = ambGain;

    // 2. Dual detuned analog sub-bass drone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const dFilter = ctx.createBiquadFilter();
    const dGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.value = 65.41;
    osc2.frequency.value = 65.41 * 1.004;
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 155;
    dFilter.Q.value = 1.6;
    dGain.gain.value = 0.1;

    osc1.connect(dFilter);
    osc2.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(this.musicBus);
    osc1.start();
    osc2.start();

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneGain = dGain;
  }

  private syncSchedulerState(): void {
    const active = shouldRunAudioScheduler({
      hasContext: Boolean(this.ctx),
      muted: this.muted,
      paused: this.paused,
      backgroundSuspended: this.backgroundSuspended,
      musicVolume: this.musicVolume,
    });
    if (active) {
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || !this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;

    // Sample-accurate lookahead scheduler (runs every 45ms only while music is active)
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (
        !shouldRunAudioScheduler({
          hasContext: true,
          muted: this.muted,
          paused: this.paused,
          backgroundSuspended: this.backgroundSuspended,
          musicVolume: this.musicVolume,
        })
      ) {
        this.stopScheduler();
        return;
      }

      let stepDur = 60 / MOOD_SCORES[this.mood].bpm / 2; // Crisp 8th-note grid

      if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
        if (this.pendingMood && this.stepIndex % 8 === 0) {
          this.mood = this.pendingMood;
          this.pendingMood = null;
          if (this.crossfadeGain) {
            const t = this.nextNoteTime;
            this.crossfadeGain.gain.cancelScheduledValues(t);
            this.crossfadeGain.gain.setValueAtTime(0.35, t);
            this.crossfadeGain.gain.linearRampToValueAtTime(1, t + 0.9);
          }
        }
        const scoreNow = MOOD_SCORES[this.mood];
        stepDur = 60 / scoreNow.bpm / 2;
        this.scheduleStep(this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex++;
      }
    }, 45);
  }

  private scheduleStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend || !this.delaySend) return;
    const score = MOOD_SCORES[this.mood];
    const barIdx = Math.floor(step / 8) % score.bars.length;
    const stepInBar = step % 8;
    const bar = score.bars[barIdx];

    // Smoothly shift ambient bed & sub-drone on bar downbeat
    if (stepInBar === 0) {
      if (this.droneOsc1 && this.droneOsc2 && this.droneGain) {
        this.droneOsc1.frequency.setTargetAtTime(bar.root, time, 0.35);
        this.droneOsc2.frequency.setTargetAtTime(bar.root * 1.004, time, 0.35);
        this.droneGain.gain.setTargetAtTime(
          this.mood === 'upside_down' ? 0.17 : this.mood === 'boss' ? 0.17 : this.mood === 'combat' ? 0.14 : 0.1,
          time,
          0.3
        );
      }
      if (this.ambientFilter && this.ambientGain) {
        const targetFreq =
          this.mood === 'upside_down' ? 230 : this.mood === 'horror' ? 320 : 620;
        const targetGain =
          this.mood === 'upside_down' ? 0.09 : this.mood === 'combat' ? 0.025 : 0.05;
        this.ambientFilter.frequency.setTargetAtTime(targetFreq, time, 0.5);
        this.ambientGain.gain.setTargetAtTime(targetGain, time, 0.5);
      }

      // Lush 4-voice Juno/Prophet analog string pad swelling across each bar
      this.triggerAnalogPad(bar.chord, time, stepDur * 7.8);
    }

    // 1. Analog synth arpeggio (sparse piano in emotional scenes)
    const arpFreq = bar.arp[stepInBar];
    if (this.mood === 'emotional') {
      if (stepInBar % 2 === 0) this.triggerPianoNote(arpFreq, time, stepDur * 3.2, 0.12);
    } else if (this.mood === 'title') {
      this.triggerAnalogArp(arpFreq, time, stepDur * 1.4, step);
      if (stepInBar === 0) this.triggerPianoNote(arpFreq * 2, time, stepDur * 6, 0.07);
    } else {
      this.triggerAnalogArp(arpFreq, time, stepDur, step);
    }

    // 2. Pulsing Moog bassline (driving 8ths in combat, heartbeat pulse in Hawkins/horror)
    if (
      this.mood === 'combat' || this.mood === 'boss' ||
      stepInBar === 0 ||
      stepInBar === 3 ||
      (this.mood === 'hawkins' && stepInBar === 6)
    ) {
      this.triggerMoogBass(bar.root, time, stepDur * (this.mood === 'combat' || this.mood === 'boss' ? 0.85 : 1.5));
    }

    // 3. Cinematic percussion (80s gated drums in combat, deep ominous pulse in horror/upside_down)
    if (this.mood === 'combat' || this.mood === 'boss') {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4 || (this.mood === 'boss' && stepInBar === 6)) {
        this.triggerAnalogKick(time, 0.34);
      }
      if (stepInBar === 2 || stepInBar === 6) {
        this.triggerGatedSnare(time, 0.22);
      }
      this.triggerHiHat(time, stepInBar % 2 === 0 ? 0.065 : 0.035);
    } else if (this.mood === 'hawkins' && (stepInBar === 0 || stepInBar === 4)) {
      // Soft muffled 1980s heartbeat pulse
      this.triggerAnalogKick(time, 0.13);
    } else if ((this.mood === 'horror' || this.mood === 'upside_down') && stepInBar === 0 && barIdx % 2 === 0) {
      // Distant dark cinematic boom
      this.triggerAnalogKick(time, 0.24, 62, 26, 0.45);
    }
  }

  private triggerAnalogArp(freq: number, time: number, dur: number, step: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend || !this.delaySend) return;
    const ctx = this.ctx;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = this.mood === 'upside_down' ? 'triangle' : 'sawtooth';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq * 1.0055, time); // Classic analog unison detune

    filter.type = 'lowpass';
    const sweepLfo = 0.5 + 0.5 * Math.sin(step * 0.18);
    const peakCutoff =
      this.mood === 'combat'
        ? 1950 + sweepLfo * 1100
        : this.mood === 'hawkins'
        ? 1150 + sweepLfo * 780
        : this.mood === 'horror'
        ? 760 + sweepLfo * 420
        : 540 + sweepLfo * 280;
    filter.frequency.setValueAtTime(peakCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, peakCutoff * 0.24), time + dur * 0.92);
    filter.Q.value = this.mood === 'combat' ? 4.2 : 2.8;

    const peakVol = this.mood === 'combat' ? 0.14 : this.mood === 'hawkins' ? 0.11 : 0.085;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakVol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur * 0.96);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.delaySend);
    gain.connect(this.reverbSend);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + dur + 0.03);
    oscB.stop(time + dur + 0.03);
  }

  private triggerAnalogPad(chordFreqs: number[], time: number, dur: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const baseCut = this.mood === 'combat' ? 980 : this.mood === 'upside_down' ? 440 : 720;
    filter.frequency.setValueAtTime(baseCut * 0.65, time);
    filter.frequency.linearRampToValueAtTime(baseCut * 1.35, time + dur * 0.55);
    filter.frequency.linearRampToValueAtTime(baseCut * 0.7, time + dur);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const vol = this.mood === 'upside_down' ? 0.055 : 0.048;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur + 0.25);

    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    for (let i = 0; i < chordFreqs.length; i++) {
      const f = chordFreqs[i];
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(f * (1 - 0.003), time);
      o2.frequency.setValueAtTime(f * (1 + 0.003), time);
      o1.connect(filter);
      o2.connect(filter);
      o1.start(time);
      o2.start(time);
      o1.stop(time + dur + 0.3);
      o2.stop(time + dur + 0.3);
    }
  }

  private triggerMoogBass(rootFreq: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(rootFreq, time);
    sub.frequency.setValueAtTime(rootFreq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.mood === 'combat' ? 520 : 280, time);
    filter.frequency.exponentialRampToValueAtTime(110, time + dur);
    filter.Q.value = 2.6;

    const peak = this.mood === 'combat' ? 0.22 : 0.14;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  private triggerAnalogKick(
    time: number,
    volume: number,
    startHz = 128,
    endHz = 36,
    dur = 0.18
  ): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + dur * 0.72);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(gain);
    gain.connect(this.musicBus);
    if (dur > 0.3) gain.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerGatedSnare(time: number, volume: number): void {
    if (!this.ctx || !this.musicBus || !this.reverbSend || !this.noiseBuffer) return;
    const ctx = this.ctx;
    // Noise snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(volume, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.musicBus);
    ng.connect(this.reverbSend);
    noise.start(time);
    noise.stop(time + 0.2);

    // Drum shell body
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(98, time + 0.08);
    bg.gain.setValueAtTime(volume * 0.7, time);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    body.connect(bg);
    bg.connect(this.musicBus);
    body.start(time);
    body.stop(time + 0.1);
  }

  private triggerHiHat(time: number, volume: number): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 0.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.055);
  }

  private playFilteredNoise(
    now: number,
    dur: number,
    startFreq: number,
    endFreq: number,
    vol: number,
    filterType: BiquadFilterType = 'bandpass'
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(startFreq, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  public playSfx(
    kind:
      | 'attack_melee'
      | 'attack_psychic'
      | 'attack_shot'
      | 'dodge'
      | 'special'
      | 'hit'
      | 'player_hurt'
      | 'enemy_die'
      | 'pickup'
      | 'heal'
      | 'clock_chime'
      | 'puzzle_ok'
      | 'puzzle_fail'
      | 'level_up'
      | 'victory'
      | 'defeat'
      | 'telegraph'
      | 'footstep'
      | 'portal'
      | 'interact'
      | 'menu_select'
  ): void {
    const allowWhilePaused = kind === 'menu_select' || kind === 'interact' || kind === 'heal';
    if (
      !this.ctx ||
      !this.sfxGain ||
      this.muted ||
      this.backgroundSuspended ||
      this.sfxVolume <= 0.005 ||
      (this.paused && !allowWhilePaused)
    ) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (shouldThrottleSfx(kind, now, this.lastSfxAt.get(kind))) {
      return;
    }
    this.lastSfxAt.set(kind, now);
    const jitter = 0.93 + Math.random() * 0.14;

    if (kind === 'footstep') {
      // Subtle grounded 1980s foley footstep (soft low thump + brief surface grit)
      this.playFilteredNoise(now, 0.045, 760 * jitter, 220, 0.065, 'bandpass');
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(98 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(46, now + 0.048);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.06);
      return;
    }

    if (kind === 'portal') {
      // Original dimensional rift whoosh + harmonic shimmer
      this.playFilteredNoise(now, 0.34, 340, 2100, 0.18, 'bandpass');
      for (const freq of [164.81, 246.94, 329.63]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq * 0.85, now);
        o.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.3);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.095, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now);
        o.stop(now + 0.38);
      }
      return;
    }

    if (kind === 'interact') {
      // Tactile retro analog switch/latch click + warm harmonic chime
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(340 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(520 * jitter, now + 0.075);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.12);
      return;
    }

    if (kind === 'menu_select') {
      // Crisp, subtle analog UI tick
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(680 * jitter, now + 0.045);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.065);
      return;
    }

    if (kind === 'attack_melee') {
      // Realistic air whoosh + wooden bat snap
      this.playFilteredNoise(now, 0.13, 1400 * jitter, 280, 0.3, 'bandpass');
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(210 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(68, now + 0.11);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.13);
    } else if (kind === 'attack_psychic') {
      // Deep telekinetic pressure wave + shimmer overtone
      const sub = ctx.createOscillator();
      const hi = ctx.createOscillator();
      const g = ctx.createGain();
      sub.type = 'sine';
      hi.type = 'triangle';
      sub.frequency.setValueAtTime(140 * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.24);
      hi.frequency.setValueAtTime(580 * jitter, now);
      hi.frequency.exponentialRampToValueAtTime(220, now + 0.22);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      sub.connect(g);
      hi.connect(g);
      g.connect(this.sfxGain);
      sub.start(now);
      hi.start(now);
      sub.stop(now + 0.26);
      hi.stop(now + 0.26);
      this.playFilteredNoise(now, 0.18, 2400, 620, 0.12, 'bandpass');
    } else if (kind === 'attack_shot') {
      // Punchy 1986 shotgun / slingshot crack + low-end boom
      this.playFilteredNoise(now, 0.2, 3200 * jitter, 180, 0.48, 'lowpass');
      const boom = ctx.createOscillator();
      const g = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(175 * jitter, now);
      boom.frequency.exponentialRampToValueAtTime(38, now + 0.16);
      g.gain.setValueAtTime(0.38, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      boom.connect(g);
      g.connect(this.sfxGain);
      boom.start(now);
      boom.stop(now + 0.19);
    } else if (kind === 'dodge') {
      this.playFilteredNoise(now, 0.14, 420, 1500, 0.22, 'bandpass');
    } else if (kind === 'special') {
      // Cinematic sub-drop + rising analog brass/psychic surge
      this.playFilteredNoise(now, 0.42, 480, 3400, 0.24, 'bandpass');
      for (const mult of [1, 1.5, 2.01]) {
        const o = ctx.createOscillator();
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(110 * mult, now);
        o.frequency.exponentialRampToValueAtTime(330 * mult, now + 0.36);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(2200, now);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        o.connect(f);
        f.connect(g);
        g.connect(this.sfxGain);
        o.start(now);
        o.stop(now + 0.47);
      }
    } else if (kind === 'hit') {
      this.playFilteredNoise(now, 0.08, 1200, 260, 0.32, 'lowpass');
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(145 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.11);
    } else if (kind === 'player_hurt') {
      this.playFilteredNoise(now, 0.2, 900, 140, 0.34, 'lowpass');
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(125, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.26);
      g.gain.setValueAtTime(0.34, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.29);
    } else if (kind === 'enemy_die') {
      // Guttural monster screech + organic collapse
      this.playFilteredNoise(now, 0.32, 2200, 220, 0.26, 'bandpass');
      const o = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(380 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(58, now + 0.34);
      f.type = 'bandpass';
      f.frequency.setValueAtTime(920, now);
      f.Q.value = 3.5;
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      o.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.38);
    } else if (kind === 'telegraph') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.25);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.3);
    } else if (kind === 'clock_chime') {
      // Authentic multi-partial Creel House Grandfather Clock BONG (inharmonic bronze bell)
      const partials = [
        { ratio: 1.0, amp: 0.36, dur: 2.3 },
        { ratio: 2.0, amp: 0.2, dur: 1.8 },
        { ratio: 2.756, amp: 0.14, dur: 1.4 },
        { ratio: 4.07, amp: 0.08, dur: 0.9 },
      ];
      const base = 92.5; // Dark F#2 bell
      for (const p of partials) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(base * p.ratio, now);
        o.frequency.exponentialRampToValueAtTime(base * p.ratio * 0.985, now + p.dur);
        g.gain.setValueAtTime(p.amp, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now);
        o.stop(now + p.dur + 0.05);
      }
    } else if (kind === 'heal') {
      // Warm 1980s restorative arpeggio chime (C5 -> E5 -> G5)
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.065);
        g.gain.setValueAtTime(0.001, now + idx * 0.065);
        g.gain.linearRampToValueAtTime(0.14, now + idx * 0.065 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.065 + 0.28);
        o.connect(g);
        g.connect(this.sfxGain!);
        o.start(now + idx * 0.065);
        o.stop(now + idx * 0.065 + 0.3);
      });
    } else if (
      kind === 'pickup' ||
      kind === 'puzzle_ok' ||
      kind === 'level_up' ||
      kind === 'victory'
    ) {
      const notes =
        kind === 'victory'
          ? [261.63, 329.63, 392.0, 523.25, 659.25]
          : kind === 'level_up'
          ? [293.66, 369.99, 440.0, 587.33]
          : [392.0, 523.25];
      notes.forEach((n, idx) => {
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(n, now + idx * 0.09);
        o2.frequency.setValueAtTime(n * 1.004, now + idx * 0.09);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(2100, now + idx * 0.09);
        g.gain.setValueAtTime(0.001, now + idx * 0.09);
        g.gain.linearRampToValueAtTime(0.16, now + idx * 0.09 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.09 + 0.36);
        o1.connect(f);
        o2.connect(f);
        f.connect(g);
        g.connect(this.sfxGain!);
        o1.start(now + idx * 0.09);
        o2.start(now + idx * 0.09);
        o1.stop(now + idx * 0.09 + 0.4);
        o2.stop(now + idx * 0.09 + 0.4);
      });
    } else {
      // puzzle_fail / defeat
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(146.83, now);
      o.frequency.exponentialRampToValueAtTime(65.41, now + 0.48);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.55);
    }
  }
}

export const synthAudio = new SynthAudioEngine();
