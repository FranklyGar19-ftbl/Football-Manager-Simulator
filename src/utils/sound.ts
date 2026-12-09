class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private chantIntervalId: number | null = null;
  private whistleIntervalId: number | null = null;
  private isAmbienceActive = false;

  public matchContext: {
    isUserHome: boolean;
    homeName: string;
    awayName: string;
  } = { isUserHome: true, homeName: 'Local', awayName: 'Visitante' };

  public currentPossessionSide: 'home' | 'away' = 'home';

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => {
        this.resumeIfSuspended();
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('touchstart', unlockHandler, { passive: true });
      window.addEventListener('click', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
    }
  }

  public ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public resumeIfSuspended() {
    if (!this.ctx) {
      this.ensureCtx();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.isAmbienceActive && !this.ambientSource) {
          this.startCrowdAmbience();
        }
      }).catch(() => {});
    }
  }

  public setMatchContext(isUserHome: boolean, homeName: string, awayName: string) {
    this.matchContext = { isUserHome, homeName, awayName };
  }

  public setPossessionSide(side: 'home' | 'away') {
    this.currentPossessionSide = side;
  }

  // Authentic stadium background ambience with crowd roar, rhythmic chants, drums and hostile whistles
  public startCrowdAmbience() {
    this.isAmbienceActive = true;
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (this.isAmbienceActive && !this.ambientSource) {
          this.initAmbienceNodes(ctx);
        }
      }).catch(() => {});
      return;
    }

    if (!this.ambientSource) {
      this.initAmbienceNodes(ctx);
    }
  }

  private initAmbienceNodes(ctx: AudioContext) {
    if (this.ambientSource) return;
    try {
      // 1. Continuous deep stadium roar loop (stadium grandstand acoustic profile)
      const sampleRate = ctx.sampleRate;
      const duration = 4.0;
      const frameCount = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(2, frameCount, sampleRate);
      const ch0 = buffer.getChannelData(0);
      const ch1 = buffer.getChannelData(1);

      // Pink-tinted random noise for deep stadium murmur
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        const pink = (b0 + b1 + b2 + white * 0.5362) * 0.2;
        ch0[i] = pink;
        ch1[i] = pink * 0.92 + (Math.random() * 2 - 1) * 0.02;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Resonant bandpass filter mimicking stadium grandstands
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(440, ctx.currentTime);
      filter.Q.setValueAtTime(0.85, ctx.currentTime);

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.setValueAtTime(1600, ctx.currentTime);
      highShelf.gain.setValueAtTime(-5, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.26, ctx.currentTime);

      source.connect(filter);
      filter.connect(highShelf);
      highShelf.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.ambientSource = source;
      this.ambientGain = gain;

      // 2. Schedule rhythmic stadium chants & authentic bass drums / snare rolls
      this.scheduleStadiumAudioAtmosphere();
    } catch (e) {
      // Audio context fallback
    }
  }

  // Periodic stadium chants with bass drum (bombo de tribuna), snare cadences (redoblante) & whistles
  private scheduleStadiumAudioAtmosphere() {
    if (this.chantIntervalId !== null) {
      clearInterval(this.chantIntervalId);
      this.chantIntervalId = null;
    }

    const triggerRhythmicAtmosphere = () => {
      if (!this.isAmbienceActive || this.muted || !this.ctx) return;
      const ctx = this.ensureCtx();
      if (!ctx || ctx.state === 'suspended') return;

      const now = ctx.currentTime;
      const isHomeTeamPossession = this.currentPossessionSide === 'home';
      const isHostileToUser = !this.matchContext.isUserHome && isHomeTeamPossession;
      const isUserUnderPressure = !this.matchContext.isUserHome && !isHomeTeamPossession;

      // When the visiting team (user when away, or opponent when at user's home) has the ball in dangerous areas:
      // Trigger hostile whistles from the crowd!
      const shouldWhistleAtOpponent = this.matchContext.isUserHome
        ? !isHomeTeamPossession // user is home, rival has ball -> home fans whistle!
        : !isHomeTeamPossession; // user is away, user has ball -> rival home fans whistle loudly at user!

      if (shouldWhistleAtOpponent && Math.random() < 0.45) {
        this.playHostileCrowdWhistleSweep(ctx, now);
      }

      // Cadence patterns of world football ultras (e.g. Bombo: pum... pum... pum-pum-pum!)
      const drumBeats = [0.0, 0.42, 0.84, 1.08, 1.34, 1.76, 2.18];

      drumBeats.forEach((offset, idx) => {
        // Deep stadium bass drum (Bombo)
        this.playBombo(ctx, now + offset, idx % 2 === 0 ? 0.32 : 0.24);

        // Snare / repique syncopation
        if (idx === 3 || idx === 4 || idx === 6) {
          this.playRedoblante(ctx, now + offset + 0.12, 0.14);
        }

        // Synchronized crowd vocal chant & clapping burst
        this.playCrowdBurst(ctx, 0.24, 0.22, 850, offset);
      });

      // Harmonic choral chant wave simulating thousands of voices singing
      this.playChantHarmonics(ctx, now + 0.1, isHostileToUser ? 380 : 440);
    };

    setTimeout(() => {
      triggerRhythmicAtmosphere();
    }, 450);

    this.chantIntervalId = window.setInterval(() => {
      triggerRhythmicAtmosphere();
    }, 4200);
  }

  // Realistic Stadium Bass Drum (Bombo de Hinchada con subgrave resonante)
  public playBombo(ctx: AudioContext, startTime: number, volume = 0.28) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(96, startTime);
      osc.frequency.exponentialRampToValueAtTime(34, startTime + 0.2);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.26);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.28);
    } catch (e) {
      // ignore
    }
  }

  // Snare Drum (Redoblante de Tribuna)
  public playRedoblante(ctx: AudioContext, startTime: number, volume = 0.16) {
    try {
      const sampleRate = ctx.sampleRate;
      const duration = 0.12;
      const frameCount = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1100, startTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(startTime);
      noise.stop(startTime + duration + 0.02);
    } catch (e) {
      // ignore
    }
  }

  // Harmonic choral chant waves (Voces de la afición coreando)
  private playChantHarmonics(ctx: AudioContext, startTime: number, baseFreq = 440) {
    try {
      const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5]; // Major triad chord
      notes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.frequency.linearRampToValueAtTime(freq * 1.02, startTime + 0.7);
        osc.frequency.linearRampToValueAtTime(freq, startTime + 1.4);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, startTime);
        filter.Q.setValueAtTime(2.0, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.05, startTime + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.04, startTime + 1.1);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.6);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 1.65);
      });
    } catch (e) {
      // ignore
    }
  }

  // Hostile crowd whistles (Silbidos ensordecedores de la hinchada rival o local metiendo presión)
  public playHostileCrowdWhistleSweep(ctx: AudioContext, startTime: number) {
    try {
      const whistleCount = 3;
      for (let i = 0; i < whistleCount; i++) {
        const offset = startTime + i * 0.18;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        const baseF = 2800 + i * 140;
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(baseF, offset);
        osc2.frequency.setValueAtTime(baseF + 25, offset);
        osc1.frequency.linearRampToValueAtTime(baseF + 120, offset + 0.35);

        gain.gain.setValueAtTime(0.001, offset);
        gain.gain.exponentialRampToValueAtTime(0.07, offset + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, offset + 0.55);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(offset);
        osc2.start(offset);
        osc1.stop(offset + 0.6);
        osc2.stop(offset + 0.6);
      }
    } catch (e) {
      // ignore
    }
  }

  public surgeCrowd(intensity = 0.5) {
    if (!this.ambientGain || !this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const targetGain = 0.16 + Math.min(0.24, intensity * 0.24);
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(targetGain, now + 0.22);
      this.ambientGain.gain.linearRampToValueAtTime(0.14, now + 2.4);
    } catch (e) {
      // ignore
    }
  }

  // "Uuyyy!" Crowd gasp when a shot barely misses or strikes the crossbar
  public stadiumGasp() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.playCrowdBurst(ctx, 1.1, 0.18, 520);
  }

  // Tense atmosphere sound before penalty execution
  public penaltyTensionSound() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 1.8);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.95);
    } catch (e) {
      // ignore
    }
  }

  // VAR alert sound (Double whistle & electronic ping)
  public varAlertSound() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.whistle(true);
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + 0.3);
      osc.frequency.setValueAtTime(1760, now + 0.45);
      gain.gain.setValueAtTime(0.001, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.3);
      osc.stop(now + 0.8);
    } catch (e) {
      // ignore
    }
  }

  public stopCrowdAmbience() {
    this.isAmbienceActive = false;
    if (this.chantIntervalId !== null) {
      clearInterval(this.chantIntervalId);
      this.chantIntervalId = null;
    }
    if (this.whistleIntervalId !== null) {
      clearInterval(this.whistleIntervalId);
      this.whistleIntervalId = null;
    }
    try {
      if (this.ambientSource) {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
        this.ambientSource = null;
      }
      this.ambientGain = null;
    } catch (e) {
      // ignore
    }
  }

  private playCrowdBurst(ctx: AudioContext, duration: number, peakGain: number, filterFreq: number, delay = 0) {
    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const now = ctx.currentTime + delay;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(peakGain * 0.5, now + duration * 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + duration + 0.02);
    } catch (e) {
      // ignore
    }
  }

  public whistle(double = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const playBlast = (startOffset: number, duration: number) => {
      try {
        const now = ctx.currentTime + startOffset;
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc2.type = 'sine';
        osc.frequency.setValueAtTime(2850, now);
        osc2.frequency.setValueAtTime(2920, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc2.start(now);
        osc.stop(now + duration + 0.02);
        osc2.stop(now + duration + 0.02);
      } catch (e) {
        // ignore
      }
    };

    playBlast(0, 0.22);
    if (double) playBlast(0.28, 0.34);
  }

  public kick(power = 0.5) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140 + power * 40, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.08);
      gain.gain.setValueAtTime(0.08 * Math.min(1, power + 0.3), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {
      // ignore
    }
  }

  // Celebratory goal roar + brass fanfare
  public goalFor() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      this.playCrowdBurst(ctx, 2.5, 0.24, 950);
      this.surgeCrowd(1.0);

      const freqs = [261.63, 329.63, 392.0, 523.25, 659.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 2 ? 'sawtooth' : 'triangle';
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.07, start + 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.0);
      });
    } catch (e) {
      // ignore
    }
  }

  // Tense crowd groan when opponent scores
  public goalAgainst() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      this.playCrowdBurst(ctx, 1.4, 0.12, 420);

      const notes = [246.94, 220.0, 174.61];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, now);

        const start = now + idx * 0.14;
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.055, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.5);
      });
    } catch (e) {
      // ignore
    }
  }

  public redCard() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.whistle(true);
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(196, now + 0.72);
      gain.gain.setValueAtTime(0.001, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.12);
      osc.stop(now + 0.78);
    } catch (e) {
      // ignore
    }
  }

  public offsideWhistle() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const playChirp = (offset: number, dur: number, freq: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + offset + dur * 0.6);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.075, now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      };

      playChirp(0, 0.14, 3050);
      playChirp(0.18, 0.24, 3180);
    } catch (e) {
      // ignore
    }
  }

  public goalCheer() {
    this.goalFor();
  }
}

export const soundFX = new SoundFX();
