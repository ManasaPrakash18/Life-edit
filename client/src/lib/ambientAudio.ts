export type AmbientSoundType = 'off' | 'rain' | 'brown' | 'hum';

/**
 * Lightweight browser-native Web Audio API noise generator.
 * Zero external audio assets or network calls; starts only after explicit user action.
 */
class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private activeType: AmbientSoundType = 'off';

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  play(type: AmbientSoundType, volume = 0.25): void {
    this.stop();
    if (type === 'off') return;
    const ctx = this.ensureContext();
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.22;
    gain.connect(ctx.destination);
    this.gainNode = gain;
    this.activeType = type;

    if (type === 'hum') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 174; // Warm low calm tone
      osc.connect(gain);
      osc.start();
      this.sourceNode = osc;
      return;
    }

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      }
    } else {
      // Soft rain (filtered pink-ish noise)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.7;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'rain' ? 1100 : 420;
    this.filterNode = filter;

    noise.connect(filter);
    filter.connect(gain);
    noise.start();
    this.sourceNode = noise;
  }

  setVolume(volume: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(1, volume)) * 0.22;
    }
  }

  stop(): void {
    try {
      if (this.sourceNode && 'stop' in this.sourceNode) {
        (this.sourceNode as OscillatorNode | AudioBufferSourceNode).stop();
      }
      this.sourceNode?.disconnect();
      this.filterNode?.disconnect();
      this.gainNode?.disconnect();
    } catch {
      // Node already stopped
    }
    this.sourceNode = null;
    this.filterNode = null;
    this.gainNode = null;
    this.activeType = 'off';
  }

  getActive(): AmbientSoundType {
    return this.activeType;
  }
}

export const ambientAudio = new AmbientSoundEngine();
