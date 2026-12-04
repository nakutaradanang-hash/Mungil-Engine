import { AudioChannelPool } from './qolbuCore';
import type { AudioScaleId, CreativeLeadWaveform } from './types';

const SCALE_NOTES: Record<AudioScaleId, { explore: number[]; combat: number[] }> = {
  pentatonic: {
    explore: [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 261.63],
    combat: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 293.66, 220.0],
  },
  cyber_minor: {
    explore: [196.0, 233.08, 261.63, 293.66, 349.23, 293.66, 233.08, 174.61],
    combat: [196.0, 196.0, 261.63, 311.13, 392.0, 349.23, 311.13, 261.63],
  },
  heroic_major: {
    explore: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0],
    combat: [261.63, 329.63, 392.0, 523.25, 493.88, 392.0, 440.0, 523.25],
  },
  tension_phrygian: {
    explore: [164.81, 174.61, 207.65, 220.0, 246.94, 220.0, 174.61, 164.81],
    combat: [164.81, 174.61, 220.0, 261.63, 246.94, 207.65, 174.61, 164.81],
  },
};

export type QolbuSfxKind =
  | 'jump'
  | 'dash'
  | 'pickup'
  | 'hit'
  | 'parry'
  | 'step'
  | 'telegraph'
  | 'victory'
  | 'gameover'
  | 'dialog'
  | 'click';

export interface TrackerStepMetrics {
  clampedBpm: number;
  stepMs: number;
  stepSec: number;
  melodyEnvelopeSec: number;
  melodyStopSec: number;
  bassEnvelopeSec: number;
  bassStopSec: number;
}

/**
 * Computes BPM-clamped envelope durations (RUN58 pattern) so fast tempos (e.g. 180 BPM)
 * finish oscillator release cleanly inside the step budget without overlapping voice saturation.
 */
export function computeTrackerStepMetrics(tempoBpm: number): TrackerStepMetrics {
  const clampedBpm = Number.isFinite(tempoBpm) ? Math.min(180, Math.max(68, tempoBpm)) : 112;
  const stepMs = (60 / clampedBpm) * 500;
  const stepSec = stepMs / 1000;
  const melodyEnvelopeSec = Math.max(0.045, Math.min(0.24, stepSec * 0.85));
  const melodyStopSec = Number(Math.min(stepSec * 0.94, melodyEnvelopeSec + 0.015).toFixed(4));
  const bassEnvelopeSec = Math.max(0.055, Math.min(0.32, stepSec * 0.92));
  const bassStopSec = Number(Math.min(stepSec * 0.98, bassEnvelopeSec + 0.015).toFixed(4));
  return {
    clampedBpm,
    stepMs,
    stepSec,
    melodyEnvelopeSec,
    melodyStopSec,
    bassEnvelopeSec,
    bassStopSec,
  };
}

/**
 * Godfried Toussaint Bjorklund Euclidean rhythm generator:
 * Evenly distributes `pulses` across `steps` steps and optionally rotates the mask.
 */
export function computeEuclideanRhythm(
  pulses: number,
  steps = 16,
  rotation = 0
): number[] {
  const safeSteps = Math.max(4, Math.min(32, Math.round(steps)));
  const safePulses = Math.max(1, Math.min(safeSteps, Math.round(pulses)));
  const pattern: number[] = [];
  let bucket = 0;
  for (let i = 0; i < safeSteps; i++) {
    bucket += safePulses;
    if (bucket >= safeSteps) {
      bucket -= safeSteps;
      pattern.push(1);
    } else {
      pattern.push(0);
    }
  }
  const rot = ((Math.round(rotation) % safeSteps) + safeSteps) % safeSteps;
  if (rot === 0) return pattern;
  return pattern.map((_, idx) => pattern[(idx + rot) % safeSteps]);
}

/**
 * First-order Markov Chain scale degree melody generator favoring stepwise motion,
 * consonant 3rd/5th leaps, and tonic resolution on phrase boundaries.
 */
export function generateMarkovMelodySequence(
  scaleLength: number,
  seed: number,
  length = 16
): number[] {
  const len = Math.max(4, Math.min(32, Math.round(length)));
  const n = Math.max(4, Math.round(scaleLength));
  let s = (seed >>> 0) || 0x9e3779b9;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const seq: number[] = [0];
  let current = 0;
  for (let i = 1; i < len; i++) {
    if (i === len - 1) {
      current = rand() > 0.45 ? 0 : Math.min(n - 1, 2);
      seq.push(current);
      continue;
    }
    const r = rand();
    let delta = 0;
    if (r < 0.28) delta = 1;
    else if (r < 0.54) delta = -1;
    else if (r < 0.72) delta = 2;
    else if (r < 0.86) delta = -2;
    else if (r < 0.94) delta = 3;
    else delta = 0;

    current = ((current + delta) % n + n) % n;
    seq.push(current);
  }
  return seq;
}

class QolbuAudioSynth {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private muted = false;
  private bgmVolume = 0.75;
  private sfxVolume = 0.9;
  private bgmPlaying = false;
  private bgmTimer: number | null = null;
  private nextBeatAtMs = 0;
  private stepIdx = 0;
  private intensity: 'explore' | 'combat' = 'explore';
  private scaleId: AudioScaleId = 'pentatonic';
  private tempoBpm = 112;
  private euclideanPattern: number[] = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  private melodyMotif: number[] = [0, 1, 2, 4, 3, 2, 1, 0];
  private leadWaveform: CreativeLeadWaveform = 'triangle';
  private bassWaveform: 'sine' | 'triangle' = 'sine';
  private harmonicIntervalRatio = 1.5;
  private sfxPitchShift = 1.0;
  private activeVoices = 0;
  private readonly MAX_VOICES = 16;
  private readonly voicePool = new AudioChannelPool(16);
  private readonly releaseTimers = new Set<number>();
  private visibilityHooked = false;

  private nowMonotonicMs(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  private ensureVisibilityListener() {
    if (this.visibilityHooked || typeof document === 'undefined') return;
    this.visibilityHooked = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.bgmPlaying) {
        this.stopMusic();
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.ensureVisibilityListener();
    if (!this.ctx || this.ctx.state === 'closed') {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);
      this.compressor.connect(this.ctx.destination);

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
      this.bgmBus.connect(this.compressor);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxBus.connect(this.compressor);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Binds an idempotent voice cleanup + fallback release timeout (RUN57 pattern) so active
   * voice counters and AudioChannelPool slots never leak when mobile browsers suspend audio.
   */
  private attachVoiceRelease(osc: OscillatorNode, gain: GainNode, soundTag: number, stopOffsetSec: number): boolean {
    const slot = this.voicePool.acquire(soundTag);
    if (slot < 0) return false;
    this.activeVoices += 1;
    let released = false;
    let fallbackTimer: number | null = null;

    const release = () => {
      if (released) return;
      released = true;
      if (fallbackTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(fallbackTimer);
        this.releaseTimers.delete(fallbackTimer);
        fallbackTimer = null;
      }
      this.voicePool.release(slot);
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc.disconnect();
      } catch {
        // already disconnected
      }
      try {
        gain.disconnect();
      } catch {
        // already disconnected
      }
    };

    osc.onended = release;
    if (typeof window !== 'undefined') {
      fallbackTimer = window.setTimeout(release, Math.round((stopOffsetSec + 0.14) * 1000));
      this.releaseTimers.add(fallbackTimer);
    }
    return true;
  }

  configureAudio(opts: {
    tempoBpm?: number;
    scale?: AudioScaleId;
    euclideanPattern?: number[];
    melodyMotif?: number[];
    leadWaveform?: CreativeLeadWaveform;
    bassWaveform?: 'sine' | 'triangle';
    harmonicIntervalRatio?: number;
    sfxPitchShift?: number;
  }) {
    const nextBpm = Number.isFinite(opts.tempoBpm)
      ? Math.min(180, Math.max(68, Number(opts.tempoBpm)))
      : this.tempoBpm;
    const nextScale = opts.scale ?? this.scaleId;
    if (Array.isArray(opts.euclideanPattern) && opts.euclideanPattern.length > 0) {
      this.euclideanPattern = opts.euclideanPattern.slice(0, 32);
    }
    if (Array.isArray(opts.melodyMotif) && opts.melodyMotif.length > 0) {
      this.melodyMotif = opts.melodyMotif.slice(0, 32);
    }
    if (opts.leadWaveform) this.leadWaveform = opts.leadWaveform;
    if (opts.bassWaveform) this.bassWaveform = opts.bassWaveform;
    if (typeof opts.harmonicIntervalRatio === 'number' && Number.isFinite(opts.harmonicIntervalRatio)) {
      this.harmonicIntervalRatio = Math.min(2.0, Math.max(1.12, opts.harmonicIntervalRatio));
    }
    if (typeof opts.sfxPitchShift === 'number' && Number.isFinite(opts.sfxPitchShift)) {
      this.sfxPitchShift = Math.min(1.35, Math.max(0.75, opts.sfxPitchShift));
    }
    const changed = nextBpm !== this.tempoBpm || nextScale !== this.scaleId;
    this.tempoBpm = nextBpm;
    this.scaleId = nextScale;
    if (changed && this.bgmPlaying) {
      this.stopMusic();
      this.startMusic();
    }
  }

  setVolumes(opts: { bgm?: number; sfx?: number }) {
    if (typeof opts.bgm === 'number' && Number.isFinite(opts.bgm)) {
      this.bgmVolume = Math.min(1, Math.max(0, opts.bgm));
      if (this.bgmBus && this.ctx && this.ctx.state !== 'closed') {
        this.bgmBus.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
      }
    }
    if (typeof opts.sfx === 'number' && Number.isFinite(opts.sfx)) {
      this.sfxVolume = Math.min(1, Math.max(0, opts.sfx));
      if (this.sfxBus && this.ctx && this.ctx.state !== 'closed') {
        this.sfxBus.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      }
    }
  }

  getVolumes(): { bgm: number; sfx: number } {
    return { bgm: this.bgmVolume, sfx: this.sfxVolume };
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopMusic();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setIntensity(mode: 'explore' | 'combat') {
    this.intensity = mode;
  }

  getActiveVoiceCount(): number {
    return this.activeVoices;
  }

  playSfx(kind: QolbuSfxKind) {
    if (this.muted || this.sfxVolume <= 0.01 || this.activeVoices >= this.MAX_VOICES) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || ctx.state === 'suspended') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = (0.94 + Math.random() * 0.12) * this.sfxPitchShift;
    let stopOffset = 0.06;

    if (kind === 'pickup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(1040 * jitter, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      stopOffset = 0.18;
    } else if (kind === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(480 * jitter, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      stopOffset = 0.15;
    } else if (kind === 'dash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      stopOffset = 0.13;
    } else if (kind === 'parry') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(740 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      stopOffset = 0.25;
    } else if (kind === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(145 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      stopOffset = 0.19;
    } else if (kind === 'step') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.045);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      stopOffset = 0.055;
    } else if (kind === 'telegraph') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      stopOffset = 0.2;
    } else if (kind === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
      osc.frequency.setValueAtTime(659.25, now + 0.2);
      osc.frequency.setValueAtTime(880, now + 0.3);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      stopOffset = 0.56;
    } else if (kind === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(174.61, now + 0.14);
      osc.frequency.setValueAtTime(130.81, now + 0.28);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      stopOffset = 0.52;
    } else if (kind === 'dialog') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540 * jitter, now);
      osc.frequency.setValueAtTime(680 * jitter, now + 0.04);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      stopOffset = 0.1;
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      stopOffset = 0.06;
    }

    if (!this.attachVoiceRelease(osc, gain, 1, stopOffset)) {
      return;
    }
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + stopOffset);
  }

  private scheduleNextStep() {
    if (!this.bgmPlaying || typeof window === 'undefined') return;
    const metrics = computeTrackerStepMetrics(this.tempoBpm);
    const delayMs = Math.max(8, Math.min(metrics.stepMs, this.nextBeatAtMs - this.nowMonotonicMs()));
    this.bgmTimer = window.setTimeout(() => {
      if (!this.bgmPlaying) return;
      const nowMs = this.nowMonotonicMs();
      this.emitMusicStep();
      if (nowMs - this.nextBeatAtMs > metrics.stepMs * 2) {
        this.nextBeatAtMs = nowMs + metrics.stepMs;
      } else {
        this.nextBeatAtMs += metrics.stepMs;
      }
      this.scheduleNextStep();
    }, delayMs);
  }

  private emitMusicStep() {
    if (
      this.muted ||
      this.bgmVolume <= 0.01 ||
      !this.bgmPlaying ||
      !this.ctx ||
      !this.bgmBus ||
      this.ctx.state !== 'running' ||
      this.activeVoices >= this.MAX_VOICES
    ) {
      return;
    }

    const metrics = computeTrackerStepMetrics(this.tempoBpm);
    const bank = SCALE_NOTES[this.scaleId] ?? SCALE_NOTES.pentatonic;
    const scale = this.intensity === 'combat' ? bank.combat : bank.explore;
    const curStep = this.stepIdx;
    this.stepIdx += 1;

    const pulseActive =
      this.euclideanPattern.length === 0 ||
      this.euclideanPattern[curStep % this.euclideanPattern.length] === 1;
    const motifIdx =
      this.melodyMotif.length > 0
        ? this.melodyMotif[curStep % this.melodyMotif.length]
        : curStep;
    const freq = scale[Math.abs(motifIdx) % scale.length];
    const isDownbeat = curStep % 4 === 0;
    const now = this.ctx.currentTime;

    if (pulseActive) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type =
        this.intensity === 'combat'
          ? this.leadWaveform === 'sine'
            ? 'triangle'
            : this.leadWaveform
          : this.leadWaveform === 'square'
            ? 'triangle'
            : this.leadWaveform;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(this.intensity === 'combat' ? 0.046 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + metrics.melodyEnvelopeSec);

      if (this.attachVoiceRelease(osc, gain, 2, metrics.melodyStopSec)) {
        osc.connect(gain);
        gain.connect(this.bgmBus);
        osc.start(now);
        osc.stop(now + metrics.melodyStopSec);
      }
    }

    if (isDownbeat && this.activeVoices < this.MAX_VOICES - 2) {
      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = this.bassWaveform;
      bass.frequency.setValueAtTime((freq * 0.5) * (this.harmonicIntervalRatio >= 1.5 ? 1 : 0.99), now);
      bassGain.gain.setValueAtTime(this.intensity === 'combat' ? 0.062 : 0.04, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + metrics.bassEnvelopeSec);

      if (this.attachVoiceRelease(bass, bassGain, 3, metrics.bassStopSec)) {
        bass.connect(bassGain);
        bassGain.connect(this.bgmBus);
        bass.start(now);
        bass.stop(now + metrics.bassStopSec);
      }
    }
  }

  startMusic() {
    if (this.muted || this.bgmPlaying || typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmBus) return;
    this.bgmPlaying = true;
    const metrics = computeTrackerStepMetrics(this.tempoBpm);
    this.nextBeatAtMs = this.nowMonotonicMs() + metrics.stepMs;
    this.scheduleNextStep();
  }

  stopMusic() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose() {
    this.stopMusic();
    if (typeof window !== 'undefined') {
      for (const timer of this.releaseTimers) {
        window.clearTimeout(timer);
      }
    }
    this.releaseTimers.clear();
    if (this.compressor) {
      this.compressor.disconnect();
      this.compressor = null;
    }
    this.bgmBus = null;
    this.sfxBus = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
    this.activeVoices = 0;
  }
}

export const qolbuAudio = new QolbuAudioSynth();

