import type { WhiteNoiseType } from '@/types';

let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let gainNode: GainNode | null = null;
let filterNode: BiquadFilterNode | null = null;
let lfo: OscillatorNode | null = null;
let lfoGain: GainNode | null = null;
let currentType: WhiteNoiseType | null = null;

function makeNoiseBuffer(context: AudioContext, type: WhiteNoiseType): AudioBuffer {
  const seconds = 3;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (type === 'cafe') {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else if (type === 'ocean') {
      last = (last + 0.05 * white) / 1.05;
      data[i] = last * 2.2 + white * 0.08;
    } else if (type === 'forest') {
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 1.6 + white * 0.25;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

function filterConfig(type: WhiteNoiseType): { type: BiquadFilterType; freq: number; q: number } {
  switch (type) {
    case 'rain': return { type: 'highpass', freq: 900, q: 0.4 };
    case 'ocean': return { type: 'lowpass', freq: 520, q: 0.6 };
    case 'forest': return { type: 'bandpass', freq: 720, q: 0.5 };
    case 'cafe': return { type: 'lowpass', freq: 1100, q: 0.3 };
  }
}

export function startWhiteNoise(type: WhiteNoiseType, volume: number): void {
  stopWhiteNoise();
  try {
    ctx = new AudioContext();
    const buffer = makeNoiseBuffer(ctx, type);
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const cfg = filterConfig(type);
    filterNode = ctx.createBiquadFilter();
    filterNode.type = cfg.type;
    filterNode.frequency.value = cfg.freq;
    filterNode.Q.value = cfg.q;

    gainNode = ctx.createGain();
    gainNode.gain.value = volume * 0.5;

    // ocean / rain 的缓慢起伏
    if (type === 'ocean' || type === 'rain') {
      lfo = ctx.createOscillator();
      lfo.frequency.value = type === 'ocean' ? 0.09 : 0.22;
      lfoGain = ctx.createGain();
      lfoGain.gain.value = type === 'ocean' ? volume * 0.22 : volume * 0.06;
      lfo.connect(lfoGain);
      lfoGain.connect(gainNode.gain);
      lfo.start();
    }

    source.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start();
    currentType = type;
  } catch (err) {
    console.warn('[audio] white noise unavailable', err);
  }
}

export function stopWhiteNoise(): void {
  try {
    source?.stop();
    lfo?.stop();
  } catch { /* ignore */ }
  source = null;
  lfo = null;
  lfoGain = null;
  filterNode = null;
  gainNode = null;
  currentType = null;
}

export function setWhiteNoiseVolume(volume: number): void {
  if (gainNode && ctx) {
    gainNode.gain.setTargetAtTime(volume * 0.5, ctx.currentTime, 0.1);
  }
}

export function isWhiteNoiseRunning(): boolean {
  return currentType !== null;
}

export function breathingPhase(elapsedSec: number): { phase: string; label: string; progress: number } {
  // 4-4-6 呼吸法：吸气 4s → 屏息 4s → 呼气 6s
  const cycle = 14;
  const t = elapsedSec % cycle;
  if (t < 4) return { phase: 'inhale', label: '吸气', progress: t / 4 };
  if (t < 8) return { phase: 'hold', label: '屏息', progress: (t - 4) / 4 };
  return { phase: 'exhale', label: '呼气', progress: (t - 8) / 6 };
}
