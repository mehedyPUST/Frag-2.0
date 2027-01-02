import type { WeaponClass } from '../data/fraggoModels';

/**
 * Spatial procedural Web Audio engine for FRAGGO.
 * Supports weapon-class acoustic signatures, stereo panning, distance attenuation,
 * footsteps, impacts, reload mechanics, UI clicks, fanfares, and a subtle ambient music bed.
 */
class FraggoAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeVoices = 0;
  private readonly maxVoices = 14;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  public muted = false;
  public musicEnabled = true;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled && !this.muted ? 0.14 : 0;
      this.musicGain.connect(this.masterGain);

      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncMusicLoop();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
    this.syncMusicLoop();
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled && !this.muted ? 0.14 : 0, this.ctx.currentTime, 0.08);
    }
    this.syncMusicLoop();
  }

  private syncMusicLoop(): void {
    if (!this.ctx || !this.musicEnabled || this.muted) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }
    if (this.musicTimer !== null) return;
    // Subtle dark-synth tactical pulse loop (non-fatiguing ambient bed)
    const bassNotes = [55, 55, 65.41, 55, 49, 49, 58.27, 49];
    const arpNotes = [220, 261.63, 329.63, 293.66, 196, 246.94, 293.66, 392];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.musicStep++ % 8;

      const bass = this.ctx.createOscillator();
      const bFilter = this.ctx.createBiquadFilter();
      const bGain = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassNotes[step], now);
      bFilter.type = 'lowpass';
      bFilter.frequency.setValueAtTime(190, now);
      bFilter.frequency.exponentialRampToValueAtTime(95, now + 0.34);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      bass.connect(bFilter).connect(bGain).connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.44);

      if (step % 2 === 0) {
        const arp = this.ctx.createOscillator();
        const aGain = this.ctx.createGain();
        arp.type = 'triangle';
        arp.frequency.setValueAtTime(arpNotes[step], now);
        aGain.gain.setValueAtTime(0.001, now);
        aGain.gain.linearRampToValueAtTime(0.06, now + 0.02);
        aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        arp.connect(aGain).connect(this.musicGain);
        arp.start(now);
        arp.stop(now + 0.36);
      }
    }, 460);
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.6;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private playTone(opts: {
    freqStart: number;
    freqEnd: number;
    type?: OscillatorType;
    harmonic?: number;
    durationSec: number;
    noiseMix?: number;
    volume: number;
    delaySec?: number;
    pan?: number;
    filterFreq?: number;
  }): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    if (this.activeVoices >= this.maxVoices) return;

    const {
      freqStart,
      freqEnd,
      type = 'sine',
      harmonic = 1.5,
      durationSec,
      noiseMix = 0,
      volume,
      delaySec = 0,
      pan = 0,
      filterFreq = 2600,
    } = opts;

    this.activeVoices++;
    const now = this.ctx.currentTime + delaySec;
    const end = now + durationSec;

    const outGain = this.ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, now);
    outGain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, durationSec * 0.14));
    outGain.gain.exponentialRampToValueAtTime(0.0001, end);

    let dest: AudioNode = outGain;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      outGain.connect(panner).connect(this.masterGain);
    } else {
      outGain.connect(this.masterGain);
    }

    const osc1 = this.ctx.createOscillator();
    osc1.type = type;
    osc1.frequency.setValueAtTime(Math.max(25, freqStart), now);
    osc1.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), end);
    const osc1Gain = this.ctx.createGain();
    osc1Gain.gain.value = (1 - noiseMix) * 0.72;
    osc1.connect(osc1Gain).connect(dest);
    osc1.start(now);
    osc1.stop(end + 0.01);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(Math.max(25, freqStart * harmonic), now);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd * harmonic), end);
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = (1 - noiseMix) * 0.28;
    osc2.connect(osc2Gain).connect(dest);
    osc2.start(now);
    osc2.stop(end + 0.01);

    if (noiseMix > 0.01 && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, filterFreq * 0.28), end);
      filter.Q.value = 0.85;
      const nGain = this.ctx.createGain();
      nGain.gain.value = noiseMix;
      noise.connect(filter).connect(nGain).connect(dest);
      noise.start(now);
      noise.stop(end + 0.01);
    }

    osc1.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
  }

  public playUiClick(): void {
    this.unlock();
    this.playTone({ freqStart: 640, freqEnd: 920, durationSec: 0.048, noiseMix: 0.06, volume: 0.14 });
  }

  public playSwitch(): void {
    this.unlock();
    this.playTone({ freqStart: 390, freqEnd: 820, harmonic: 2.0, durationSec: 0.095, noiseMix: 0.08, volume: 0.17 });
  }

  public playReload(): void {
    this.playTone({ freqStart: 280, freqEnd: 460, type: 'square', durationSec: 0.075, noiseMix: 0.4, volume: 0.14, filterFreq: 1800 });
    this.playTone({ freqStart: 420, freqEnd: 680, type: 'triangle', durationSec: 0.085, noiseMix: 0.25, volume: 0.15, delaySec: 0.12, filterFreq: 2400 });
  }

  public playFootstep(sprinting: boolean, pan = 0, gainScale = 1): void {
    this.playTone({
      freqStart: sprinting ? 145 : 115,
      freqEnd: 55,
      durationSec: 0.065,
      noiseMix: 0.72,
      volume: (sprinting ? 0.09 : 0.055) * gainScale,
      pan,
      filterFreq: sprinting ? 950 : 620,
    });
  }

  public playImpact(metal: boolean, pan = 0, gainScale = 1): void {
    this.playTone({
      freqStart: metal ? 1850 : 420,
      freqEnd: metal ? 820 : 120,
      type: metal ? 'square' : 'triangle',
      durationSec: metal ? 0.07 : 0.055,
      noiseMix: 0.45,
      volume: 0.11 * gainScale,
      pan,
      filterFreq: metal ? 3800 : 1400,
    });
  }

  public playShoot(weaponClass: WeaponClass | boolean = 'ASSAULT_RIFLE', isHeavyLegacy = false, pan = 0, gainScale = 1): void {
    let wc: WeaponClass = 'ASSAULT_RIFLE';
    if (typeof weaponClass === 'boolean') {
      wc = weaponClass ? 'SNIPER' : isHeavyLegacy ? 'SHOTGUN' : 'ASSAULT_RIFLE';
    } else {
      wc = weaponClass;
    }

    switch (wc) {
      case 'SNIPER':
        this.playTone({
          freqStart: 1250, freqEnd: 88, type: 'sawtooth', harmonic: 0.5,
          durationSec: 0.18, noiseMix: 0.55, volume: 0.28 * gainScale, pan, filterFreq: 3200,
        });
        this.playTone({
          freqStart: 165, freqEnd: 46, durationSec: 0.22, noiseMix: 0.3,
          volume: 0.22 * gainScale, pan, filterFreq: 680,
        });
        break;
      case 'SHOTGUN':
        this.playTone({
          freqStart: 240, freqEnd: 48, type: 'sawtooth', harmonic: 0.5,
          durationSec: 0.16, noiseMix: 0.64, volume: 0.27 * gainScale, pan, filterFreq: 1600,
        });
        break;
      case 'SMG':
        this.playTone({
          freqStart: 640, freqEnd: 175, type: 'square', harmonic: 0.8,
          durationSec: 0.06, noiseMix: 0.46, volume: 0.16 * gainScale, pan, filterFreq: 2800,
        });
        break;
      case 'PISTOL':
        this.playTone({
          freqStart: 780, freqEnd: 190, type: 'triangle', harmonic: 1.2,
          durationSec: 0.075, noiseMix: 0.38, volume: 0.17 * gainScale, pan, filterFreq: 3000,
        });
        break;
      case 'BLADE':
        this.playTone({
          freqStart: 520, freqEnd: 1450, type: 'sine', harmonic: 1.6,
          durationSec: 0.11, noiseMix: 0.52, volume: 0.19 * gainScale, pan, filterFreq: 4200,
        });
        break;
      case 'ASSAULT_RIFLE':
      default:
        this.playTone({
          freqStart: 540, freqEnd: 118, type: 'sawtooth', harmonic: 0.65,
          durationSec: 0.088, noiseMix: 0.48, volume: 0.19 * gainScale, pan, filterFreq: 2400,
        });
        break;
    }
  }

  public playHit(crit: boolean): void {
    this.playTone({
      freqStart: crit ? 1380 : 920,
      freqEnd: crit ? 2040 : 640,
      harmonic: crit ? 1.5 : 1.2,
      durationSec: crit ? 0.085 : 0.045,
      noiseMix: crit ? 0.14 : 0.05,
      volume: crit ? 0.25 : 0.15,
    });
  }

  public playElim(): void {
    this.playTone({ freqStart: 320, freqEnd: 960, harmonic: 1.5, durationSec: 0.21, noiseMix: 0.14, volume: 0.25 });
    this.playTone({ freqStart: 523, freqEnd: 1046, harmonic: 1.25, durationSec: 0.25, volume: 0.19, delaySec: 0.06 });
  }

  public playAbility(): void {
    this.playTone({ freqStart: 320, freqEnd: 1220, harmonic: 1.5, durationSec: 0.22, noiseMix: 0.18, volume: 0.22 });
  }

  public playUltimate(): void {
    this.playTone({ freqStart: 180, freqEnd: 1380, type: 'sawtooth', harmonic: 1.5, durationSec: 0.36, noiseMix: 0.22, volume: 0.28 });
    this.playTone({ freqStart: 440, freqEnd: 880, harmonic: 1.25, durationSec: 0.32, volume: 0.16, delaySec: 0.08 });
  }

  public playExplosion(pan = 0, gainScale = 1): void {
    this.playTone({
      freqStart: 175, freqEnd: 34, type: 'sawtooth', harmonic: 0.5,
      durationSec: 0.34, noiseMix: 0.78, volume: 0.31 * gainScale, pan, filterFreq: 780,
    });
  }

  public playJump(): void {
    this.playTone({ freqStart: 240, freqEnd: 680, harmonic: 1.3, durationSec: 0.11, noiseMix: 0.08, volume: 0.16 });
  }

  public playVictory(): void {
    this.playTone({ freqStart: 523, freqEnd: 523, harmonic: 1.5, durationSec: 0.16, volume: 0.21, delaySec: 0 });
    this.playTone({ freqStart: 659, freqEnd: 659, harmonic: 1.5, durationSec: 0.16, volume: 0.21, delaySec: 0.12 });
    this.playTone({ freqStart: 784, freqEnd: 1046, harmonic: 1.25, durationSec: 0.38, volume: 0.25, delaySec: 0.24 });
  }

  public playDefeat(): void {
    this.playTone({ freqStart: 392, freqEnd: 294, harmonic: 0.5, durationSec: 0.23, noiseMix: 0.05, volume: 0.2, delaySec: 0 });
    this.playTone({ freqStart: 262, freqEnd: 174, harmonic: 0.5, durationSec: 0.4, noiseMix: 0.08, volume: 0.22, delaySec: 0.19 });
  }

  public playCountdown(go: boolean): void {
    this.playTone({
      freqStart: go ? 880 : 440,
      freqEnd: go ? 1320 : 440,
      harmonic: go ? 1.5 : 1.0,
      durationSec: go ? 0.27 : 0.11,
      noiseMix: go ? 0.08 : 0,
      volume: 0.22,
    });
  }
}

export const fraggoAudio = new FraggoAudioEngine();
