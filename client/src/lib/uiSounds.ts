/**
 * Subtle, muteable Web Audio UI sound effects — zero external audio files required.
 * Includes a realistic graphite pencil-strike scratch when ticking off tasks,
 * soft tactile click on buttons/tabs, warm chime on sprint finish, and unlock pop.
 */

let audioCtx: AudioContext | null = null;
const MUTE_KEY = 'life-edit-sounds-muted';

export function isSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // ignore storage errors
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isSoundMuted()) return null;
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/** Realistic graphite pencil-on-paper strike-through sound when ticking off a task */
export function playPencilStrike(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const duration = 0.22;

  // Generate short white noise buffer for paper grain friction
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    // Slight uneven grit mimics graphite texture on paper
    const env = Math.sin((i / sampleCount) * Math.PI);
    const grit = i % 19 < 3 ? 1.35 : 0.8;
    data[i] = (Math.random() * 2 - 1) * env * grit * 0.55;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  // Bandpass sweep mimics brisk horizontal stroke across paper
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.8, now);
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(1150, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.08, now + duration * 0.72);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration + 0.02);

  // Soft crisp end-tick when pencil lifts off the paper
  const lift = ctx.createOscillator();
  const liftGain = ctx.createGain();
  lift.type = 'triangle';
  lift.frequency.setValueAtTime(620, now + duration - 0.03);
  lift.frequency.exponentialRampToValueAtTime(240, now + duration + 0.01);
  liftGain.gain.setValueAtTime(0.05, now + duration - 0.03);
  liftGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.015);
  lift.connect(liftGain);
  liftGain.connect(ctx.destination);
  lift.start(now + duration - 0.03);
  lift.stop(now + duration + 0.02);
}

/** Crisp, gentle tactile click for buttons, pills & nav taps */
export function playPaperClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(540, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.038);
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

/** Playful soft pop for unlocking a badge, sticker, or reward */
export function playUnlockPop(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 554.37, 659.25].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.065;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.07, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

/** Warm, gentle bell chime when a Focus sprint or 5-minute launcher finishes */
export function playWarmChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.14;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.085, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.75);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.78);
  });
}
