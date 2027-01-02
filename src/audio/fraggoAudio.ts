/**
 * Procedural Web Audio API sound engine for FRAGGO.
 * Includes combat SFX plus dramatic Box Opening crack / burst / legendary fanfare audio.
 */
class FraggoAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delaySec = 0,
    noiseMix = 0,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, durationSec * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);

    if (noiseMix > 0) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * noiseMix;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.connect(gain);
      noise.start(now);
      noise.stop(now + durationSec);
    }
  }

  playUiClick() {
    this.playTone(640, 920, 0.048, 'triangle', 0.08);
  }

  playSwitch() {
    this.playTone(390, 820, 0.095, 'triangle', 0.11);
  }

  playReload() {
    this.playTone(280, 520, 0.11, 'sawtooth', 0.09, 0, 0.25);
  }

  playShoot(isSniper = false, isHeavy = false) {
    if (isSniper) {
      this.playTone(1150, 110, 0.16, 'sawtooth', 0.16, 0, 0.4);
    } else if (isHeavy) {
      this.playTone(220, 52, 0.13, 'square', 0.18, 0, 0.45);
    } else {
      this.playTone(580, 125, 0.075, 'triangle', 0.11, 0, 0.35);
    }
  }

  playHit(crit: boolean) {
    if (crit) {
      this.playTone(1380, 1960, 0.08, 'sine', 0.15);
    } else {
      this.playTone(920, 660, 0.045, 'triangle', 0.09);
    }
  }

  playElim() {
    this.playTone(320, 960, 0.21, 'triangle', 0.16, 0, 0.12);
    this.playTone(523, 1046, 0.24, 'sine', 0.14, 0.06);
  }

  playAbility() {
    this.playTone(320, 1220, 0.21, 'sawtooth', 0.12, 0, 0.12);
  }

  playUltimate() {
    this.playTone(180, 1380, 0.36, 'sawtooth', 0.16, 0, 0.15);
    this.playTone(440, 880, 0.32, 'sine', 0.12, 0.08);
  }

  playExplosion() {
    this.playTone(175, 36, 0.29, 'sawtooth', 0.2, 0, 0.65);
  }

  playJump() {
    this.playTone(240, 680, 0.11, 'sine', 0.1);
  }

  playVictory() {
    this.playTone(523, 523, 0.15, 'triangle', 0.14, 0);
    this.playTone(659, 659, 0.15, 'triangle', 0.14, 0.11);
    this.playTone(784, 1046, 0.34, 'triangle', 0.17, 0.22);
  }

  playDefeat() {
    this.playTone(392, 294, 0.22, 'sawtooth', 0.11, 0);
    this.playTone(262, 174, 0.38, 'sawtooth', 0.12, 0.18);
  }

  playCountdown(go: boolean) {
    this.playTone(go ? 880 : 440, go ? 1320 : 440, go ? 0.26 : 0.11, 'triangle', 0.13);
  }

  // Dramatic Box Opening SFX
  playBoxTap(stage: number) {
    const base = 240 + stage * 180;
    this.playTone(base, base * 1.45, 0.14, 'sawtooth', 0.14, 0, 0.3);
    this.playTone(base * 1.5, base * 2.1, 0.12, 'triangle', 0.11, 0.03);
  }

  playBoxBurst(tier: 'COMMON' | 'RARE' | 'LEGENDARY') {
    this.playTone(140, 48, 0.35, 'sawtooth', 0.22, 0, 0.55);
    if (tier === 'LEGENDARY') {
      this.playTone(523, 523, 0.18, 'triangle', 0.16, 0.05);
      this.playTone(659, 659, 0.18, 'triangle', 0.16, 0.15);
      this.playTone(784, 784, 0.18, 'triangle', 0.18, 0.25);
      this.playTone(1046, 1568, 0.45, 'sine', 0.2, 0.35);
    } else if (tier === 'RARE') {
      this.playTone(440, 554, 0.16, 'triangle', 0.15, 0.06);
      this.playTone(659, 880, 0.32, 'sine', 0.16, 0.18);
    } else {
      this.playTone(392, 523, 0.22, 'triangle', 0.14, 0.06);
    }
  }

  playCardReveal(rarity: string) {
    const pitch = rarity === 'LEGENDARY' ? 1046 : rarity === 'EPIC' ? 880 : rarity === 'RARE' ? 659 : 523;
    this.playTone(pitch * 0.75, pitch, 0.18, 'triangle', 0.14);
    if (rarity === 'LEGENDARY') {
      this.playTone(pitch * 1.25, pitch * 1.5, 0.28, 'sine', 0.14, 0.08);
    }
  }
}

export const fraggoAudio = new FraggoAudioEngine();
