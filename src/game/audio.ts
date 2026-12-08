// Original 1980s Analog Synthwave & Supernatural Horror Audio Engine (Web Audio API)

export type MusicMood = 'hawkins' | 'horror' | 'upside_down' | 'combat';

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private paused = false;
  private mood: MusicMood = 'hawkins';
  private stepIndex = 0;
  private intervalId: number | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);

      this.startSequencer();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute || this.paused ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted || paused ? 0 : 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public setMood(nextMood: MusicMood): void {
    this.mood = nextMood;
  }

  private startSequencer(): void {
    if (this.intervalId !== null) return;
    if (!this.ctx || !this.musicGain) return;

    // Continuous subtle analog sub-drone
    const drone = this.ctx.createOscillator();
    const dFilter = this.ctx.createBiquadFilter();
    const dGain = this.ctx.createGain();
    drone.type = 'sawtooth';
    drone.frequency.value = 55;
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 140;
    dGain.gain.value = 0.08;
    drone.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(this.musicGain);
    drone.start();
    this.droneOsc = drone;
    this.droneGain = dGain;

    // 1980s analog arpeggio sequencer (original C-minor / E-minor suspense motifs)
    const hawkinsArp = [130.81, 164.81, 196.0, 246.94, 261.63, 246.94, 196.0, 164.81];
    const horrorArp = [110.0, 130.81, 155.56, 164.81, 110.0, 123.47, 146.83, 130.81];
    const upsideArp = [82.41, 98.0, 123.47, 130.81, 82.41, 87.31, 110.0, 98.0];
    const combatArp = [130.81, 130.81, 155.56, 196.0, 130.81, 174.61, 155.56, 233.08];

    this.intervalId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.paused || this.ctx.state !== 'running') {
        return;
      }

      const now = this.ctx.currentTime;
      const pattern =
        this.mood === 'combat'
          ? combatArp
          : this.mood === 'upside_down'
          ? upsideArp
          : this.mood === 'horror'
          ? horrorArp
          : hawkinsArp;

      const freq = pattern[this.stepIndex % pattern.length];

      // Analog synth arp voice
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = this.mood === 'combat' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      const cutoff =
        this.mood === 'combat'
          ? 1250 + Math.sin(this.stepIndex * 0.4) * 450
          : this.mood === 'hawkins'
          ? 820 + Math.sin(this.stepIndex * 0.25) * 340
          : 480 + Math.sin(this.stepIndex * 0.2) * 180;
      filter.frequency.setValueAtTime(cutoff, now);
      filter.Q.value = 3.5;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.mood === 'combat' ? 0.22 : 0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.24);

      // Combat synth kick on beats 0 & 4
      if (this.mood === 'combat' && this.stepIndex % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(110, now);
        kick.frequency.exponentialRampToValueAtTime(36, now + 0.12);
        kg.gain.setValueAtTime(0.28, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kick.connect(kg);
        kg.connect(this.musicGain);
        kick.start(now);
        kick.stop(now + 0.15);
      }

      // Update drone pitch to root
      if (this.droneOsc && this.droneGain) {
        const targetRoot = this.mood === 'upside_down' ? 41.2 : this.mood === 'horror' ? 55 : 65.41;
        this.droneOsc.frequency.setTargetAtTime(targetRoot, now, 0.4);
        this.droneGain.gain.setTargetAtTime(this.mood === 'upside_down' ? 0.16 : 0.08, now, 0.3);
      }

      this.stepIndex++;
    }, 220);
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
      | 'clock_chime'
      | 'puzzle_ok'
      | 'puzzle_fail'
      | 'level_up'
      | 'victory'
      | 'defeat'
      | 'telegraph'
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.paused) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === 'attack_melee') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.11);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'attack_psychic') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (kind === 'attack_shot') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'dodge') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.1);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'special') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.25);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (kind === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'player_hurt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'enemy_die') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.28);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (kind === 'telegraph') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(520, now + 0.24);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (kind === 'clock_chime') {
      // Haunting Creel House grandfather clock BONG
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(98, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 1.1);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.28);
    } else if (kind === 'pickup' || kind === 'puzzle_ok' || kind === 'level_up' || kind === 'victory') {
      const notes =
        kind === 'victory'
          ? [261.63, 329.63, 392.0, 523.25]
          : kind === 'level_up'
          ? [293.66, 369.99, 440.0, 587.33]
          : [392.0, 523.25];
      notes.forEach((n, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(n, now + idx * 0.08);
        g.gain.setValueAtTime(0.24, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.24);
        o.connect(g);
        g.connect(this.sfxGain);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.26);
      });
    } else {
      // puzzle_fail / defeat
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(75, now + 0.35);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }
}

export const synthAudio = new SynthAudioEngine();
