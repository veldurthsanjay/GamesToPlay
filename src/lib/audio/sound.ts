/**
 * Lightweight Web Audio API sound effects synthesizer.
 * Zero external MP3/WAV requests; respects global sound toggle.
 */

let audioCtx: AudioContext | null = null;
let globalSoundEnabled = true;

export function setGlobalSoundEnabled(enabled: boolean): void {
  globalSoundEnabled = enabled;
}

export function isGlobalSoundEnabled(): boolean {
  return globalSoundEnabled;
}

function getContext(): AudioContext | null {
  if (!globalSoundEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  frequency: number,
  durationSec = 0.08,
  type: OscillatorType = 'sine',
  volume = 0.08
): void {
  const ctx = getContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Ignore Web Audio errors on restricted devices
  }
}

export const soundFX = {
  click: () => playTone(520, 0.045, 'triangle', 0.05),
  tick: () => playTone(680, 0.03, 'sine', 0.04),
  pop: () => playTone(420, 0.07, 'sine', 0.07),
  success: () => {
    playTone(587.33, 0.08, 'sine', 0.07);
    setTimeout(() => playTone(880, 0.14, 'sine', 0.07), 70);
  },
  error: () => playTone(195, 0.14, 'sawtooth', 0.055),
  victory: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      setTimeout(() => playTone(freq, 0.14, 'triangle', 0.075), i * 85);
    });
  },
  padNote: (index: number) => {
    // 9 pentatonic-friendly notes for Sequence Memory 3x3 grid
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    playTone(scale[index % scale.length], 0.18, 'sine', 0.09);
  },
};
